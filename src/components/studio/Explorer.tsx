import type { Piece } from './types';

interface ExplorerProps {
  pieces: Piece[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export default function Explorer({ pieces, selectedId, onSelect, className = '' }: ExplorerProps & { className?: string }) {
  return (
    <aside className={className} style={{ background: '#252526', color: '#ddd', fontFamily: 'sans-serif', fontSize: 13, padding: 8, overflowY: 'auto' }}>
      <div style={{ fontWeight: 700, marginBottom: 8 }}>Explorer</div>
      <div>▾ Workspace</div>
      {pieces.map((piece) => (
        <button
          key={piece.id}
          onClick={() => onSelect(piece.id)}
          style={{
            display: 'flex', alignItems: 'center', gap: 6, width: '100%', textAlign: 'left',
            marginLeft: 16, padding: '3px 6px', border: 'none', cursor: 'pointer',
            background: piece.id === selectedId ? '#094771' : 'transparent', color: '#ddd',
          }}
        >
          <span style={{ width: 10, height: 10, background: piece.color, display: 'inline-block', flexShrink: 0 }} />
          {piece.name}
        </button>
      ))}
    </aside>
  );
}
