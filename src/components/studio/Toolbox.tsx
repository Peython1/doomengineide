import { useState } from 'react';

export type ToolboxItem = 'Part' | 'Spawn' | 'Script' | 'Model';

const ITEMS: { type: ToolboxItem; icon: string; className: string }[] = [
  { type: 'Part', icon: '⬛', className: 'Part' },
  { type: 'Spawn', icon: '⬜', className: 'SpawnLocation' },
  { type: 'Script', icon: '📜', className: 'Script' },
  { type: 'Model', icon: '📦', className: 'Model' },
];

export default function Toolbox({ onAdd, className = '' }: { onAdd?: (type: ToolboxItem) => void; className?: string }) {
  const [added, setAdded] = useState<ToolboxItem[]>([]);
  const add = (type: ToolboxItem) => { setAdded((a) => [...a, type]); onAdd?.(type); };
  return (
    <aside className={className} style={{ background: '#2b2b2b', color: '#ddd', fontFamily: 'sans-serif' }}>
      <header style={{ padding: 8, background: '#3a3a3a' }}><strong>Toolbox</strong></header>
      <div className="grid grid-cols-4 lg:grid-cols-2 gap-2 p-2">
        {ITEMS.map((item) => (
          <button key={item.type} onClick={() => add(item.type)} title={`Insert ${item.className}`} style={{ padding: 12, border: '1px solid #555', borderRadius: 6, background: '#3a3a3a', color: '#fff', cursor: 'pointer' }}>
            <div style={{ fontSize: 22 }}>{item.icon}</div>
            {item.type}
          </button>
        ))}
      </div>
      {added.length > 0 && (
        <ul style={{ margin: 0, padding: '0 8px 8px 24px', fontSize: 13 }}>
          {added.map((type, i) => <li key={i}>{type}{i > 0 ? ` (${i + 1})` : ''}</li>)}
        </ul>
      )}
    </aside>
  );
}
