import { useState } from 'react';

type Props = {
  initialName?: string;
  initialColor?: string;
  onChange?: (name: string, color: string) => void;
};

export default function Properties({ initialName = 'Part', initialColor = '#a3a2a5', onChange }: Props) {
  const [name, setName] = useState(initialName);
  const [color, setColor] = useState(initialColor);
  const [anchored, setAnchored] = useState(true);
  const update = (n: string, c: string) => { setName(n); setColor(c); onChange?.(n, c); };
  const label = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '6px 8px', borderBottom: '1px solid #444' } as const;
  return (
    <aside style={{ background: '#2b2b2b', color: '#ddd', fontFamily: 'sans-serif', minWidth: 220 }}>
      <header style={{ padding: 8, background: '#3a3a3a' }}><strong>Properties</strong></header>
      <label style={label}>Name
        <input value={name} onChange={(e) => update(e.target.value, color)} style={{ flex: 1 }} />
      </label>
      <label style={label}>Color
        <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <input type="color" value={color} onChange={(e) => update(name, e.target.value)} />
          <code>{color}</code>
        </span>
      </label>
      <label style={label}>Anchored
        <input type="checkbox" checked={anchored} onChange={(e) => setAnchored(e.target.checked)} />
      </label>
      <div style={{ margin: 8, height: 48, borderRadius: 4, background: color }} title={name} />
    </aside>
  );
}
