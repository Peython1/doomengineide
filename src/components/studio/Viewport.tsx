import { useEffect, useRef, useState } from 'react';
import type { Piece, Tool } from './types';

interface ViewportProps {
  pieces: Piece[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  playing: boolean;
  tool?: Tool;
  onChange?: (piece: Piece) => void;
  onTouch?: (pieceId: string) => void;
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

export default function Viewport({ pieces, selectedId, onSelect, playing, tool = 'Selecionar', onChange, onTouch, className = '' }: ViewportProps & { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ piece: Piece; startX: number; startY: number } | null>(null);

  const keysRef = useRef<Set<string>>(new Set()); const piecesRef = useRef(pieces); piecesRef.current = pieces; const onTouchRef = useRef(onTouch); onTouchRef.current = onTouch; const touchingRef = useRef<Set<string>>(new Set()); const playerRef = useRef({ x: 120, y: 120, z: 0, vz: 0, grounded: true }); const [pos, setPos] = useState({ x: 120, y: 120, z: 0 }); const jump = () => { if (playing && playerRef.current.grounded) { playerRef.current.vz = 9; playerRef.current.grounded = false; } }; const touchBtn: React.CSSProperties = { pointerEvents: 'auto', width: 44, height: 44, borderRadius: 999, border: '1px solid #555', background: 'rgba(0,0,0,0.55)', color: '#fff', fontSize: 18, touchAction: 'none', userSelect: 'none' }; const press = (dir: string) => ({ onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); keysRef.current.add(dir); }, onPointerUp: () => keysRef.current.delete(dir), onPointerLeave: () => keysRef.current.delete(dir), onPointerCancel: () => keysRef.current.delete(dir) }); useEffect(() => { if (!playing) { keysRef.current.clear(); return; } const spawn = pieces.find((piece) => piece.kind === 'SpawnLocation'); playerRef.current = { x: spawn ? spawn.x + spawn.width / 2 : 120, y: spawn ? spawn.y + spawn.height / 2 : 120, z: 0, vz: 0, grounded: true }; setPos({ x: Math.round(playerRef.current.x), y: Math.round(playerRef.current.y), z: 0 }); const dirs: Record<string,string> = { w:'up', arrowup:'up', s:'down', arrowdown:'down', a:'left', arrowleft:'left', d:'right', arrowright:'right' }; const down = (e: KeyboardEvent) => { const t = e.target as HTMLElement | null; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return; const dir = dirs[e.key.toLowerCase()]; if (dir) { keysRef.current.add(dir); e.preventDefault(); } if (e.key === ' ' || e.code === 'Space') { if (playerRef.current.grounded) { playerRef.current.vz = 9; playerRef.current.grounded = false; } e.preventDefault(); } }; const up = (e: KeyboardEvent) => { const dir = dirs[e.key.toLowerCase()]; if (dir) keysRef.current.delete(dir); }; window.addEventListener('keydown', down); window.addEventListener('keyup', up); let raf = 0; const tick = () => { const p = playerRef.current; let mx = 0; let my = 0; if (keysRef.current.has('left')) mx -= 3; if (keysRef.current.has('right')) mx += 3; if (keysRef.current.has('up')) my -= 3; if (keysRef.current.has('down')) my += 3; const solids = piecesRef.current.filter((piece) => (piece.kind === 'Part' || piece.kind === 'Model') && piece.name !== 'Baseplate');
const TOP = 24; const R = 10;
const groundAt = (x: number, y: number) => solids.some((piece) => x >= piece.x && x <= piece.x + piece.width && y >= piece.y && y <= piece.y + piece.height) ? TOP : 0;
const blocked = (x: number, y: number) => p.z < TOP - 6 && solids.some((piece) => x + R > piece.x && x - R < piece.x + piece.width && y + R > piece.y && y - R < piece.y + piece.height);
if (mx || my) { const n = Math.hypot(mx, my); const dx = (mx / n) * 3; const dy = (my / n) * 3; if (!blocked(p.x + dx, p.y)) p.x += dx; if (!blocked(p.x, p.y + dy)) p.y += dy; }
const ground = groundAt(p.x, p.y);
if (p.vz !== 0 || p.z > ground) { p.z += p.vz; p.vz -= 0.55; if (p.z <= ground && p.vz <= 0) { p.z = ground; p.vz = 0; p.grounded = true; } else { p.grounded = false; } } else if (p.z < ground) { p.z = ground; p.grounded = true; } else { p.grounded = p.z === ground; } setPos((prev) => { const next = { x: Math.round(p.x), y: Math.round(p.y), z: Math.round(p.z) }; return prev.x === next.x && prev.y === next.y && prev.z === next.z ? prev : next; }); const nowTouching = new Set<string>(); for (const piece of piecesRef.current) { if (piece.kind === 'Script') continue; if (p.x >= piece.x && p.x <= piece.x + piece.width && p.y >= piece.y && p.y <= piece.y + piece.height) { nowTouching.add(piece.id); if (!touchingRef.current.has(piece.id)) onTouchRef.current?.(piece.id); } } touchingRef.current = nowTouching; raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); cancelAnimationFrame(raf); keysRef.current.clear(); }; }, [playing]); useEffect(() => {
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
      const camX = playing ? pos.x - rect.width / 2 : 0; const camY = playing ? pos.y - rect.height / 2 : 0; ctx.save(); ctx.translate(-camX, -camY); for (let x = Math.floor(camX / 40) * 40; x < camX + rect.width; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, rect.height); ctx.stroke(); }
      for (let y = Math.floor(camY / 40) * 40; y < camY + rect.height; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(rect.width, y); ctx.stroke(); }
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
        const cx = pos.x;
        const feetY = pos.y - pos.z;
        drawCharacter(ctx, cx, feetY); ctx.fillStyle = "#fff"; ctx.font = "11px sans-serif"; ctx.textAlign = "center"; ctx.fillText("Personagem", cx, feetY - 86);
      }
      ctx.restore();
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [pieces, selectedId, playing, pos]);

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
    <section className={className} style={{ position: 'relative', display: 'flex', flexDirection: 'column', background: '#1e1e1e', color: '#ddd', fontFamily: 'sans-serif', minWidth: 0 }}>
      <div style={{ padding: 6, fontSize: 13, fontWeight: 700 }}>Viewport{playing ? ' - Playing' : ''}</div>
      <canvas ref={canvasRef} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={endDrag} onPointerCancel={endDrag} style={{ flex: 1, width: '100%', minHeight: 320, display: 'block', cursor: tool === 'Selecionar' ? 'pointer' : 'grab', touchAction: 'none' }} />
    {playing && (<div style={{ position: 'absolute', left: 8, right: 8, bottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', pointerEvents: 'none' }}><div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 44px)', gap: 4 }}><span /><button type="button" aria-label="Mover para cima" style={touchBtn} {...press('up')}>▲</button><span /><button type="button" aria-label="Mover para esquerda" style={touchBtn} {...press('left')}>◀</button><button type="button" aria-label="Mover para baixo" style={touchBtn} {...press('down')}>▼</button><button type="button" aria-label="Mover para direita" style={touchBtn} {...press('right')}>▶</button></div><button type="button" aria-label="Pular" style={{ ...touchBtn, width: 60, height: 60, fontSize: 12, fontWeight: 700 }} onPointerDown={(e) => { e.preventDefault(); jump(); }}>Pular</button></div>)}</section>
  );
}
