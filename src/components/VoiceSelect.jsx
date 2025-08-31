import React from 'react';
import useTTS from '../hooks/useTTS';

export default function VoiceSelect({ className }) {
  const { voices, currentVoiceURI, setVoiceURI, ready } = useTTS();

  if (!ready) return <div className={className}>Chargement des voix…</div>;
  if (!voices.length) return <div className={className}>Aucune voix disponible</div>;

  return (
    <div className={className} style={{ display: 'grid', gap: 8 }}>
      <label style={{ fontWeight: 600 }}>Voix</label>
      <select
        value={currentVoiceURI || ''}
        onChange={(e) => setVoiceURI(e.target.value)}
        style={{ padding: 10, borderRadius: 8, border: '1px solid #ccc' }}
      >
        {voices.map(v => (
          <option key={v.voiceURI} value={v.voiceURI}>
            {v.name} ({v.lang}){v.quality ? ' ⭐' : ''}
          </option>
        ))}
      </select>
    </div>
  );
}
