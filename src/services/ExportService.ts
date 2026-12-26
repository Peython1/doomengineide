export type StudioObject = {
  name: string;
  className: string;
  color?: string;
  anchored?: boolean;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  rotation?: number;
  script?: string;
  children?: StudioObject[];
};

const DEFAULT_OBJECTS: StudioObject[] = [
  { name: 'Baseplate', className: 'Part', color: '#5b9b47', anchored: true, x: 0, y: 0, width: 300, height: 50 },
  { name: 'SpawnLocation', className: 'SpawnLocation', color: '#c8c8c8', anchored: true, x: 110, y: 60, width: 80, height: 60 },
];

const escapeXml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const num = (value: number | undefined, fallback: number) =>
  Number.isFinite(value) ? (value as number) : fallback;

function colorXml(hex: string | undefined): string | null {
  const match = /^#([0-9a-fA-F]{6})$/.exec(hex ?? '');
  if (!match) return null;
  const int = parseInt(match[1], 16);
  const r = ((int >> 16) & 255) / 255;
  const g = ((int >> 8) & 255) / 255;
  const b = (int & 255) / 255;
  return `<Color3 name="Color"><R>${r}</R><G>${g}</G><B>${b}</B></Color3>`;
}

function itemToXml(obj: StudioObject, indent: string): string {
  const children = (obj.children ?? []).map((c) => itemToXml(c, indent + '  ')).join('\n');
  const props: string[] = [`<string name="Name">${escapeXml(obj.name)}</string>`];

  if (obj.className === 'Script') {
    props.push(`<ProtectedString name="Source">${escapeXml(obj.script ?? '')}</ProtectedString>`);
  } else if (obj.className !== 'Model') {
    // A viewport e 2D (pixels); exporta em studs dividindo por 10, com profundidade fixa.
    const width = Math.max(1, num(obj.width, 80) / 10);
    const height = Math.max(1, num(obj.height, 50) / 10);
    const cx = (num(obj.x, 0) + num(obj.width, 80) / 2) / 10;
    const cy = height / 2;
    const cz = (num(obj.y, 0) + num(obj.height, 50) / 2) / 10;
    const angle = (num(obj.rotation, 0) * Math.PI) / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    props.push(
      `<Vector3 name="Size"><X>${width}</X><Y>${height}</Y><Z>${Math.max(1, width / 2)}</Z></Vector3>`,
      `<CoordinateFrame name="CFrame"><X>${cx}</X><Y>${cy}</Y><Z>${cz}</Z>` +
        `<R00>${cos}</R00><R01>0</R01><R02>${sin}</R02>` +
        `<R10>0</R10><R11>1</R11><R12>0</R12>` +
        `<R20>${-sin}</R20><R21>0</R21><R22>${cos}</R22></CoordinateFrame>`,
      `<bool name="Anchored">${obj.anchored ? 'true' : 'false'}</bool>`,
    );
    const color = colorXml(obj.color);
    if (color) props.push(color);
  }

  return [
    `${indent}<Item class="${escapeXml(obj.className)}">`,
    `${indent}  <Properties>`,
    ...props.map((prop) => `${indent}    ${prop}`),
    `${indent}  </Properties>`,
    ...(children ? [children] : []),
    `${indent}</Item>`,
  ].join('\n');
}

export function buildRbxlx(objects: StudioObject[] = DEFAULT_OBJECTS): string {
  const items = objects.map((o) => itemToXml(o, '    ')).join('\n');
  return [
    '<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="http://www.roblox.com/roblox.xsd" version="4">',
    '  <External>null</External>',
    '  <External>nil</External>',
    '  <Item class="Workspace">',
    '    <Properties><string name="Name">Workspace</string></Properties>',
    items,
    '  </Item>',
    '</roblox>',
    '',
  ].join('\n');
}

export function exportToRbxlx(filename = 'place.rbxlx', objects?: StudioObject[]): void {
  const safeName = filename.replace(/[^\w.-]+/g, '_').replace(/^\.+/, '') || 'place';
  const blob = new Blob([buildRbxlx(objects)], { type: 'application/xml' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeName.endsWith('.rbxlx') ? safeName : `${safeName}.rbxlx`;
  link.click();
  URL.revokeObjectURL(url);
}

export default { buildRbxlx, exportToRbxlx };
