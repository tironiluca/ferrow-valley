const SVG = 'http://www.w3.org/2000/svg';

export type Attributes = Readonly<Record<string, string | number>>;
export function svg<K extends keyof SVGElementTagNameMap>(name: K, attributes: Attributes = {}, ...children: readonly SVGElement[]): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  node.append(...children);
  return node;
}
/** Words in the middle of `x`, `y`. The size is in the units of the picture. */
export function words(text: string, x: number, y: number, size: number, kind = 'bench-label'): SVGTextElement {
  const node = svg('text', { class: kind, 'font-size': size, x, y: y + size * 0.35 });
  node.textContent = text;
  return node;
}
