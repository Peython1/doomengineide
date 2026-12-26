import type { Piece } from './types';

interface PropertiesProps {
  piece: Piece | null;
  onChange: (piece: Piece) => void;
}

const label = { display: 'block', marginTop: 10, marginBottom: 4 } as const;
const input = { width: '100%', boxSizing: 'border-box', background: '#3c3c3c', color: '#fff', border: '1px solid #555', padding: 4 } as const;

export default function Properties({ piece, onChange, className = '' }: PropertiesProps & { className?: string }) {
  return (
    <aside className={className} style={{ background: '#252526', color: '#ddd', fontFamily: 'sans-serif', fontSize: 13, padding: 8, overflowY: 'auto' }}>
      <div style={{ fontWeight: 700 }}>Properties</div>
      {!piece ? (
        <p>Nenhuma peca selecionada</p>
      ) : (
        <>
          <label style={label}>Name</label>
          <input style={input} maxLength={80} value={piece.name} onChange={(e) => onChange({ ...piece, name: e.target.value })} />
          <label style={label}>Color</label>
          <div style={{ display: 'flex', gap: 6 }}>
            <input type="color" value={piece.color} onChange={(e) => onChange({ ...piece, color: e.target.value })} />
            <input style={input} value={piece.color} onChange={(e) => onChange({ ...piece, color: e.target.value })} />
          </div>
          <label style={label}>Posição X</label>
        <input style={input} type="number" aria-label="Posição X" value={Math.round(piece.x)} onChange={(e)=>onChange({...piece,x:Number(e.target.value)||0})} />
        <label style={label}>Posição Y</label>
        <input style={input} type="number" aria-label="Posição Y" value={Math.round(piece.y)} onChange={(e)=>onChange({...piece,y:Number(e.target.value)||0})} />
        <label style={label}>Escala — Largura</label>
        <input style={input} type="number" min={16} aria-label="Escala Largura" value={Math.round(piece.width)} onChange={(e)=>onChange({...piece,width:Math.max(16,Number(e.target.value)||16)})} />
        <label style={label}>Escala — Altura</label>
        <input style={input} type="number" min={16} aria-label="Escala Altura" value={Math.round(piece.height)} onChange={(e)=>onChange({...piece,height:Math.max(16,Number(e.target.value)||16)})} />
        <label style={label}>Rotação (graus)</label>
        <input style={input} type="number" aria-label="Rotação" value={Math.round(piece.rotation??0)} onChange={(e)=>onChange({...piece,rotation:Number(e.target.value)||0})} />
        <label style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 12 }}>
            <input type="checkbox" checked={piece.anchored} onChange={(e) => onChange({ ...piece, anchored: e.target.checked })} />
            Anchored
          </label>
          {piece.kind === 'Script' && (<><label style={label}>Script (print)</label><textarea aria-label="Script" maxLength={20000} rows={6} value={piece.script ?? ''} onChange={(e) => onChange({ ...piece, script: e.target.value })} placeholder={'print("Ola do Script!")'} style={{ ...input, fontFamily: 'monospace', resize: 'vertical' }} /></>)}
<p style={{ color: '#999' }}>{piece.kind} - {piece.width}x{piece.height}</p>
        </>
      )}
    </aside>
  );
}
