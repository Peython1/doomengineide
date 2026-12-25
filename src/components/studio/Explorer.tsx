import { useState } from 'react';

type Node = { name: string; className: string; children?: Node[] };

const TREE: Node[] = [
  {
    name: 'Workspace',
    className: 'Workspace',
    children: [
      { name: 'Baseplate', className: 'Part' },
      { name: 'SpawnLocation', className: 'SpawnLocation' },
      { name: 'Camera', className: 'Camera' },
      { name: 'Terrain', className: 'Terrain' },
    ],
  },
  { name: 'Players', className: 'Players' },
  { name: 'Lighting', className: 'Lighting' },
  { name: 'ReplicatedStorage', className: 'ReplicatedStorage' },
  { name: 'ServerScriptService', className: 'ServerScriptService' },
  { name: 'StarterGui', className: 'StarterGui' },
];

export default function Explorer({ onSelect }: { onSelect?: (name: string) => void }) {
  const [selected, setSelected] = useState('Workspace');
  const [open, setOpen] = useState(true);
  const pick = (name: string) => { setSelected(name); onSelect?.(name); };
  const row = (node: Node, depth: number) => (
    <div key={node.name}>
      <button onClick={() => pick(node.name)} style={{ display: 'block', width: '100%', textAlign: 'left', border: 0, cursor: 'pointer', padding: '4px 8px', paddingLeft: 8 + depth * 16, background: selected === node.name ? '#0b5cad' : 'transparent', color: selected === node.name ? '#fff' : '#ddd' }}>
        {node.children ? (open ? '▾ ' : '▸ ') : '· '}{node.name} <small style={{ opacity: 0.6 }}>{node.className}</small>
      </button>
      {node.children && open && node.children.map((c) => row(c, depth + 1))}
    </div>
  );
  return (
    <aside style={{ background: '#2b2b2b', color: '#ddd', fontFamily: 'sans-serif', minWidth: 200 }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', padding: 8, background: '#3a3a3a' }}>
        <strong>Explorer</strong>
        <button onClick={() => setOpen(!open)}>{open ? '−' : '+'}</button>
      </header>
      {TREE.map((n) => row(n, 0))}
    </aside>
  );
}
