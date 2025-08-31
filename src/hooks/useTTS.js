// src/hooks/useTTS.js
import { useEffect, useMemo, useState } from 'react';
import tts from '../lib/tts';

export default function useTTS() {
  const [ready, setReady] = useState(false);
  const [voices, setVoices] = useState([]);
  const [currentVoiceURI, setCurrentVoiceURI] = useState(null);
  const [state, setState] = useState({ playing: false, paused: false });

  useEffect(() => {
    let mounted = true;
    tts.ready.then(() => {
      if (!mounted) return;
      setVoices(tts.getAvailableVoices());
      setCurrentVoiceURI(tts.voice?.voiceURI ?? null);
      setReady(true);
    });

    // écoute passive des changements de voix
    const poll = setInterval(() => {
      if (!mounted) return;
      const list = tts.getAvailableVoices();
      setVoices(list);
      if (tts.voice && tts.voice.voiceURI !== currentVoiceURI) {
        setCurrentVoiceURI(tts.voice.voiceURI);
      }
      setState({ playing: tts.isPlaying, paused: tts.isPaused });
    }, 400);

    return () => { mounted = false; clearInterval(poll); };
  }, [currentVoiceURI]);

  const api = useMemo(() => ({
    ready,
    voices,
    currentVoiceURI,
    setVoiceURI: (uri) => tts.setVoiceByURI(uri),
    speak: (text, opts) => tts.speak(text, opts),
    pause: () => tts.pause(),
    resume: () => tts.resume(),
    stop: () => tts.stop(),
    playing: state.playing,
    paused: state.paused,
  }), [ready, voices, currentVoiceURI, state]);

  return api;
}
