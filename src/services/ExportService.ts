export type StudioObject = {
  name: string;
  className: string;
  color?: string;
  children?: StudioObject[];
};

const DEFAULT_OBJECTS: StudioObject[] = [
  { name: 'Baseplate', className: 'Part', color: '#5b9b47' },
  { name: 'SpawnLocation', className: 'SpawnLocation', color: '#c8c8c8' },
];

const escapeXml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function itemToXml(obj: StudioObject, indent: string): string {
  const children = (obj.children ?? []).map((c) => itemToXml(c, indent + '  ')).join('\n');
  return [
    `${indent}<Item class="${escapeXml(obj.className)}">`,
    `${indent}  <Properties>`,
    `${indent}    <string name="Name">${escapeXml(obj.name)}</string>`,
    ...(obj.color ? [`${indent}    <Color3 name="Color">${escapeXml(obj.color)}</Color3>`] : []),
    `${indent}  </Properties>`,
    ...(children ? [children] : []),
    `${indent}</Item>`,
  ].join('\n');
}

export function buildRbxlx(objects: StudioObject[] = DEFAULT_OBJECTS): string {
  const items = objects.map((o) => itemToXml(o, '    ')).join('\n');
  return [
    '<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" version="4">',
    '  <Item class="Workspace">',
    '    <Properties><string name="Name">Workspace</string></Properties>',
    items,
    '  </Item>',
    '</roblox>',
    '',
  ].join('\n');
}

export function exportToRbxlx(filename = 'place.rbxlx', objects?: StudioObject[]): void {
  const blob = new Blob([buildRbxlx(objects)], { type: 'application/xml' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.rbxlx') ? filename : `${filename}.rbxlx`;
  link.click();
  URL.revokeObjectURL(url);
}

export default { buildRbxlx, exportToRbxlx };
