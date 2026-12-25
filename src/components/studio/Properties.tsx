import type { Piece } from './types';

interface PropertiesProps {
  piece: Piece | null;
  onChange: (piece: Piece) => void;
}

const label = { display: 'block', marginTop: 10, marginBottom: 4 } as const;
const input = { width: '100%', boxSizing: 'border-box', background: '#3c3c3c', color: '#fff', border: '1px solid #555', padding: 4 } as const;

export default function Properties({ piece, onChange }: PropertiesProps) {
  return (
    <aside style={{ background: '#252526', color: '#ddd', fontFamily: 'sans-serif', fontSize: 13, padding: 8, minWidth: 200, overflowY: 'auto' }}>
      <div style={{ fontWeight: 700 }}>Properties</div>
      {!piece ? (
        <p>Nenhuma peca selecionada</p>
      ) : (
        <>
          <label style={label}>Name</label>
          <input style={input} value={piece.name} onChange={(e) => onChange({ ...piece, name: e.target.value })} />
          <label style={label}>Color</label>
          <div style={{ display: 'flex', gap: 6 }}>
            <input type="color" value={piece.color} onChange={(e) => onChange({ ...piece, color: e.target.value })} />
            <input style={input} value={piece.color} onChange={(e) => onChange({ ...piece, color: e.target.value })} />
          </div>
          <label style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 12 }}>
            <input type="checkbox" checked={piece.anchored} onChange={(e) => onChange({ ...piece, anchored: e.target.checked })} />
            Anchored
          </label>
          <p style={{ color: '#999' }}>{piece.kind} - {piece.width}x{piece.height}</p>
        </>
      )}
    </aside>
  );
}
