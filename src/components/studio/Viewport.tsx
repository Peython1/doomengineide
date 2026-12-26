import { useEffect, useRef } from 'react';
import type { Piece, Tool } from './types';

interface ViewportProps {
  pieces: Piece[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  playing: boolean;
  tool?: Tool;
  onChange?: (piece: Piece) => void;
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

export default function Viewport({ pieces, selectedId, onSelect, playing, tool = 'Selecionar', onChange }: ViewportProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ piece: Piece; startX: number; startY: number } | null>(null);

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
        ctx.save();
      ctx.translate(piece.x + piece.width / 2, piece.y + piece.height / 2);
      ctx.rotate(((piece.rotation ?? 0) * Math.PI) / 180);
      ctx.translate(-(piece.x + piece.width / 2), -(piece.y + piece.height / 2));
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
      ctx.restore();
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

  const pointFromEvent = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };
  const hitPiece = (x: number, y: number) => [...pieces].reverse().find((piece) => {
    const cx = piece.x + piece.width / 2;
    const cy = piece.y + piece.height / 2;
    const angle = -((piece.rotation ?? 0) * Math.PI) / 180;
    const dx = x - cx;
    const dy = y - cy;
    const localX = cx + dx * Math.cos(angle) - dy * Math.sin(angle);
    const localY = cy + dx * Math.sin(angle) + dy * Math.cos(angle);
    return localX >= piece.x && localX <= piece.x + piece.width && localY >= piece.y && localY <= piece.y + piece.height;
  });
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = pointFromEvent(e);
    const hit = hitPiece(x, y);
    if (!hit) return;
    onSelect(hit.id);
    if (tool !== 'Selecionar' && onChange) {
      dragRef.current = { piece: { ...hit }, startX: x, startY: y };
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };
  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag || !onChange) return;
    const { x, y } = pointFromEvent(e);
    const dx = x - drag.startX;
    const dy = y - drag.startY;
    const orig = drag.piece;
    if (tool === 'Mover') onChange({ ...orig, x: Math.max(0, orig.x + dx), y: Math.max(0, orig.y + dy) });
    else if (tool === 'Escalar') onChange({ ...orig, width: Math.max(16, orig.width + dx), height: Math.max(16, orig.height + dy) });
    else if (tool === 'Girar') {
      const cx = orig.x + orig.width / 2;
      const cy = orig.y + orig.height / 2;
      const delta = ((Math.atan2(y - cy, x - cx) - Math.atan2(drag.startY - cy, drag.startX - cx)) * 180) / Math.PI;
      onChange({ ...orig, rotation: Math.round(((orig.rotation ?? 0) + delta) % 360) });
    }
  };
  const endDrag = () => { dragRef.current = null; };
  return (
    <section style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#1e1e1e', color: '#ddd', fontFamily: 'sans-serif', minWidth: 0 }}>
      <div style={{ padding: 6, fontSize: 13, fontWeight: 700 }}>Viewport{playing ? ' - Playing' : ''}</div>
      <canvas ref={canvasRef} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={endDrag} onPointerCancel={endDrag} style={{ flex: 1, width: '100%', minHeight: 320, display: 'block', cursor: tool === 'Selecionar' ? 'pointer' : 'grab', touchAction: 'none' }} />
    </section>
  );
}
