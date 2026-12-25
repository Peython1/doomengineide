import { useEffect, useRef } from 'react';

export default function Viewport({ playing = false }: { playing?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { width: w, height: h } = canvas;
    ctx.fillStyle = '#87ceeb';
    ctx.fillRect(0, 0, w, h);
    // Baseplate com grade, em perspectiva simples
    ctx.fillStyle = '#5b9b47';
    ctx.beginPath();
    ctx.moveTo(w * 0.05, h * 0.95);
    ctx.lineTo(w * 0.3, h * 0.45);
    ctx.lineTo(w * 0.7, h * 0.45);
    ctx.lineTo(w * 0.95, h * 0.95);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      ctx.beginPath();
      ctx.moveTo(w * (0.05 + 0.9 * t), h * 0.95);
      ctx.lineTo(w * (0.3 + 0.4 * t), h * 0.45);
      ctx.stroke();
      const y = h * (0.45 + 0.5 * t);
      ctx.beginPath();
      ctx.moveTo(w * (0.3 - 0.25 * t), y);
      ctx.lineTo(w * (0.7 + 0.25 * t), y);
      ctx.stroke();
    }
    // SpawnLocation no centro da baseplate
    ctx.fillStyle = '#c8c8c8';
    ctx.fillRect(w * 0.44, h * 0.68, w * 0.12, h * 0.06);
    ctx.strokeStyle = '#333';
    ctx.strokeRect(w * 0.44, h * 0.68, w * 0.12, h * 0.06);
    ctx.fillStyle = '#222';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(playing ? '▶ Playing' : 'SpawnLocation', w / 2, h * 0.72);
  }, [playing]);
  return (
    <section style={{ background: '#1e1e1e', fontFamily: 'sans-serif', flex: 1 }}>
      <header style={{ padding: 8, background: '#3a3a3a', color: '#ddd' }}><strong>Viewport</strong> — Workspace</header>
      <canvas ref={canvasRef} width={800} height={500} style={{ width: '100%', display: 'block' }} />
    </section>
  );
}
