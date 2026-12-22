export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K, className = '', text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function button(text: string, className = 'button'): HTMLButtonElement {
  const node = element('button', className, text);
  node.type = 'button';
  return node;
}

const icons = {
  wave: 'M2 12h2m3-5v10m5-14v18m5-14v10m3-5h2',
  play: 'm8 5 12 7-12 7z',
  stop: 'M7 7h10v10H7z',
  check: 'm5 12 4 4L19 6',
  cross: 'm6 6 12 12M18 6 6 18',
  left: 'm14 6-6 6 6 6',
  right: 'm10 6 6 6-6 6',
  up: 'M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4',
  down: 'm6 9 6 6 6-6',
  table: 'M3 5h18v14H3zm0 5h18M9 10v9',
} as const;

export const svg = <K extends keyof SVGElementTagNameMap>(name: K): SVGElementTagNameMap[K] =>
  document.createElementNS('http://www.w3.org/2000/svg', name);

export function icon(name: keyof typeof icons): SVGSVGElement {
  const node = svg('svg');
  node.setAttribute('class', `icon icon-${name}`);
  node.setAttribute('aria-hidden', 'true');
  node.setAttribute('viewBox', '0 0 24 24');
  const path = svg('path');
  path.setAttribute('d', icons[name]);
  node.append(path);
  return node;
}
