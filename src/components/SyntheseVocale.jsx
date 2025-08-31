import React from 'react';
import useTTS from '../hooks/useTTS';
import VoiceSelect from './VoiceSelect';

export default function SyntheseVocale({ questionText }) {
  const { ready, speak, pause, resume, stop, playing, paused } = useTTS();

  const lire = () => {
    // idéalement déclenché par un geste utilisateur (click) pour éviter l’autoplay block
    speak(questionText, {
      rate: 0.95,
      pitch: 1.0,
      volume: 1.0,
    });
  };

  return (
    <div style={{ padding: 16, borderRadius: 12, background: 'black' }}>
      <h3>{questionText}</h3>

      <div style={{ display: 'flex', gap: 8, margin: '12px 0' }}>
        <button onClick={lire} disabled={!ready}>▶️ Lire</button>
        <button onClick={pause} disabled={!playing || paused}>⏸️ Pause</button>
        <button onClick={resume} disabled={!paused}>▶️ Reprendre</button>
        <button onClick={stop} disabled={!playing && !paused}>⏹️ Arrêter</button>
      </div>

      <VoiceSelect />
    </div>
  );
}
