import { useEffect, useRef } from 'react';
import type { Piece } from './types';

interface ViewportProps {
  pieces: Piece[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  playing: boolean;
}

function drawCharacter(ctx: CanvasRenderingContext2D, cx: number, feetY: number) {
  ctx.fillStyle = '#f5cd30';
  ctx.beginPath();
  ctx.arc(cx, feetY - 62, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - 14, feetY - 48, 28, 30);
  ctx.fillRect(cx - 26, feetY - 48, 10, 28);
  ctx.fillRect(cx + 16, feetY - 48, 10, 28);
  ctx.fillStyle = '#2b7a2b';
  ctx.fillRect(cx - 13, feetY - 18, 11, 18);
  ctx.fillRect(cx + 2, feetY - 18, 11, 18);
  ctx.fillStyle = '#111';
  ctx.fillRect(cx - 6, feetY - 66, 3, 3);
  ctx.fillRect(cx + 3, feetY - 66, 3, 3);
  ctx.fillRect(cx - 4, feetY - 56, 8, 2);
}

export default function Viewport({ pieces, selectedId, onSelect, playing }: ViewportProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      const sky = ctx.createLinearGradient(0, 0, 0, rect.height);
      sky.addColorStop(0, '#87ceeb');
      sky.addColorStop(1, '#dff3fb');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, rect.width, rect.height);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      for (let x = 0; x < rect.width; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, rect.height); ctx.stroke(); }
      for (let y = 0; y < rect.height; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(rect.width, y); ctx.stroke(); }
      for (const piece of pieces) {
        ctx.fillStyle = piece.color;
        ctx.fillRect(piece.x, piece.y, piece.width, piece.height);
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx.strokeRect(piece.x, piece.y, piece.width, piece.height);
        if (piece.kind === 'SpawnLocation') {
          ctx.beginPath();
          ctx.arc(piece.x + piece.width / 2, piece.y + piece.height / 2, Math.min(piece.width, piece.height) / 3, 0, Math.PI * 2);
          ctx.strokeStyle = '#333';
          ctx.stroke();
        }
        if (piece.id === selectedId) {
          ctx.strokeStyle = '#ffd60a';
          ctx.lineWidth = 3;
          ctx.setLineDash([6, 4]);
          ctx.strokeRect(piece.x - 3, piece.y - 3, piece.width + 6, piece.height + 6);
          ctx.setLineDash([]);
          ctx.lineWidth = 1;
        }
        ctx.fillStyle = '#111';
        ctx.font = '12px sans-serif';
        ctx.fillText(piece.name, piece.x + 6, piece.y + 16);
      }
      if (playing) {
        const spawn = pieces.find((p) => p.kind === 'SpawnLocation');
        const cx = spawn ? spawn.x + spawn.width / 2 : rect.width / 2;
        const feetY = spawn ? spawn.y : rect.height / 2;
        drawCharacter(ctx, cx, feetY);
      }
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [pieces, selectedId, playing]);

  const handleClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const hit = [...pieces].reverse().find((p) => x >= p.x && x <= p.x + p.width && y >= p.y && y <= p.y + p.height);
    onSelect(hit ? hit.id : null);
  };

  return (
    <section style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#1e1e1e', color: '#ddd', fontFamily: 'sans-serif', minWidth: 0 }}>
      <div style={{ padding: 6, fontSize: 13, fontWeight: 700 }}>Viewport{playing ? ' - Playing' : ''}</div>
      <canvas ref={canvasRef} onClick={handleClick} style={{ flex: 1, width: '100%', minHeight: 320, display: 'block', cursor: 'pointer' }} />
    </section>
  );
}
