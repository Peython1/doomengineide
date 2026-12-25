import { useState } from 'react';

type Props = {
  playing?: boolean;
  onPlay?: () => void;
  onStop?: () => void;
};

export default function PlayControls({ playing: playingProp, onPlay, onStop }: Props) {
  const [internalPlaying, setPlaying] = useState(false);
  const playing = playingProp ?? internalPlaying;
  const play = () => { setPlaying(true); onPlay?.(); };
  const stop = () => { setPlaying(false); onStop?.(); };
  const btn = (disabled: boolean, bg: string) => ({
    padding: '6px 16px',
    border: 0,
    borderRadius: 4,
    cursor: disabled ? 'not-allowed' : 'pointer',
    background: disabled ? '#555' : bg,
    color: '#fff',
    fontWeight: 600,
  } as const);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 8, background: '#2b2b2b', fontFamily: 'sans-serif' }}>
      <button onClick={play} disabled={playing} style={btn(playing, '#2e9e44')}>▶ Play</button>
      <button onClick={stop} disabled={!playing} style={btn(!playing, '#c92a2a')}>⏹ Stop</button>
      <span style={{ color: playing ? '#69db7c' : '#aaa', fontSize: 13 }}>
        {playing ? 'Playing…' : 'Edit mode'}
      </span>
    </div>
  );
}
