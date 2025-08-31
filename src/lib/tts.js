// src/lib/tts.js
// Module TTS local basé sur l’API Web Speech, avec sélection “intelligente” des voix.
// Utilisation rapide :
//   import tts from '@/lib/tts'
//   await tts.ready; tts.speak('Bonjour !')

const QUALITY_HINTS = ['Google', 'Microsoft', 'Neural', 'Wavenet', 'Premium', 'Enhanced', 'Studio', 'Natural'];

function isQualityVoice(v) {
  const name = `${v.name || ''} ${v.voiceURI || ''}`;
  return QUALITY_HINTS.some(h => name.includes(h));
}

function byBest(frLang = 'fr') {
  return (a, b) => {
    const aFR = (a.lang || '').toLowerCase().includes(frLang);
    const bFR = (b.lang || '').toLowerCase().includes(frLang);
    if (aFR && !bFR) return -1;
    if (!aFR && bFR) return 1;

    const aQ = isQualityVoice(a);
    const bQ = isQualityVoice(b);
    if (aQ && !bQ) return -1;
    if (!aQ && bQ) return 1;

    return (a.name || '').localeCompare(b.name || '');
  };
}

function waitForVoices(synth) {
  // iOS/Safari chargent souvent les voix tard → on “attend”.
  return new Promise(resolve => {
    const voicesNow = synth.getVoices();
    if (voicesNow && voicesNow.length) return resolve(voicesNow);

    let tries = 0;
    const maxTries = 40; // ~4s
    const t = setInterval(() => {
      const v = synth.getVoices();
      if ((v && v.length) || tries++ >= maxTries) {
        clearInterval(t);
        resolve(v || []);
      }
    }, 100);

    // Event moderne si dispo
    if ('onvoiceschanged' in synth) {
      synth.addEventListener('voiceschanged', () => {
        const v = synth.getVoices();
        if (v && v.length) {
          clearInterval(t);
          resolve(v);
        }
      }, { once: true });
    }
  });
}

class LocalTTS {
  constructor() {
    this.synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    this.voices = [];
    this.voice = null;
    this.utterance = null;
    this.isPlaying = false;
    this.isPaused = false;

    this.ready = this.init(); // Promise
  }

  async init() {
    if (!this.synth) return;

    const voices = await waitForVoices(this.synth);
    this.voices = [...voices].sort(byBest('fr')); // priorité FR + qualité
    // Restaure la voix choisie si sauvegardée
    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('tts:voiceURI') : null;
    if (saved) {
      this.voice = this.voices.find(v => v.voiceURI === saved) || this.voices[0] || null;
    } else {
      this.voice = this.voices[0] || null;
    }

    if ('onvoiceschanged' in this.synth) {
      this.synth.addEventListener('voiceschanged', () => {
        this.voices = [...this.synth.getVoices()].sort(byBest('fr'));
        if (this.voice) {
          // Si la voix a disparu, re-sélectionne la meilleure
          const stillThere = this.voices.find(v => v.voiceURI === this.voice.voiceURI);
          if (!stillThere) this.voice = this.voices[0] || null;
        } else {
          this.voice = this.voices[0] || null;
        }
      });
    }
  }

  setVoiceByURI(voiceURI) {
    if (!this.voices.length) return;
    const v = this.voices.find(x => x.voiceURI === voiceURI);
    if (v) {
      this.voice = v;
      try { localStorage.setItem('tts:voiceURI', voiceURI); } catch {}
    }
  }

  setVoiceByName(name) {
    if (!this.voices.length) return;
    const v = this.voices.find(x => x.name === name);
    if (v) {
      this.voice = v;
      try { localStorage.setItem('tts:voiceURI', v.voiceURI); } catch {}
    }
  }

  getAvailableVoices() {
    return this.voices.map(v => ({
      name: v.name,
      lang: v.lang,
      voiceURI: v.voiceURI,
      quality: isQualityVoice(v),
    }));
  }

  stop() {
    if (!this.synth) return;
    this.synth.cancel();
    this.utterance = null;
    this.isPlaying = false;
    this.isPaused = false;
  }

  pause() {
    if (!this.synth) return;
    if (this.isPlaying && !this.isPaused) {
      this.synth.pause();
      this.isPaused = true;
    }
  }

  resume() {
    if (!this.synth) return;
    if (this.isPaused) {
      this.synth.resume();
      this.isPaused = false;
    }
  }

  speak(text, opts = {}) {
    if (!this.synth) {
      console.warn('SpeechSynthesis non disponible dans ce navigateur.');
      return;
    }
    const t = String(text || '').trim();
    if (!t) return;

    // Pour respecter les politiques autoplay, appelle speak suite à un geste utilisateur (click, etc.)
    this.stop(); // reset avant nouvelle lecture

    const {
      rate = 1.0,        // 0.1–10
      pitch = 1.0,       // 0–2
      volume = 1.0,      // 0–1
      voiceURI,          // force une voix si besoin
      onStart, onEnd, onError,
    } = opts;

    const u = new SpeechSynthesisUtterance(t);
    const chosen = voiceURI
      ? this.voices.find(v => v.voiceURI === voiceURI) || this.voice
      : this.voice;

    if (chosen) u.voice = chosen;
    u.rate = rate;
    u.pitch = pitch;
    u.volume = volume;

    u.onstart = () => {
      this.isPlaying = true;
      this.isPaused = false;
      onStart && onStart();
    };
    u.onend = () => {
      this.isPlaying = false;
      this.isPaused = false;
      onEnd && onEnd();
    };
    u.onerror = (e) => {
      this.isPlaying = false;
      this.isPaused = false;
      onError && onError(e);
    };

    this.utterance = u;
    this.synth.speak(u);
  }
}

const tts = new LocalTTS();
export default tts;
