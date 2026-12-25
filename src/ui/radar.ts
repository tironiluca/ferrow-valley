/** One direction of the chart. Both numbers go from 0 to 1. */
export interface Spoke {
  name: string;
  now: number;
  peak: number;
}

const SVG = 'http://www.w3.org/2000/svg';
const [WIDTH, HEIGHT, REACH] = [300, 206, 74];

function shape<K extends keyof SVGElementTagNameMap>(tag: K, className: string, attributes: Record<string, string | number>): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG, tag);
  node.setAttribute('class', className);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
  return node;
}

/**
 * Somebody's shape: what they are, inside of what they could be. It is for seeing at a glance who is a wall and who is an arrow.
 * It is no good for reading numbers, so those are right below it, one line each. `light(i)` points at one of them.
 */
export function radar(spokes: readonly Spoke[], label: string): { chart: SVGSVGElement; light: (index: number) => void } {
  const chart = shape('svg', 'radar', { viewBox: `0 0 ${WIDTH} ${HEIGHT}`, role: 'img', 'aria-label': label });
  const at = (i: number, far: number): [number, number] => {
    const turn = (i / spokes.length) * Math.PI * 2 - Math.PI / 2;
    return [WIDTH / 2 + Math.cos(turn) * REACH * far, HEIGHT / 2 + Math.sin(turn) * REACH * far];
  };
  const around = (far: (spoke: Spoke) => number): string => spokes.map((spoke, i) => at(i, Math.min(1, far(spoke))).map((n) => n.toFixed(1)).join(',')).join(' ');

  for (const ring of [0.25, 0.5, 0.75, 1]) chart.append(shape('polygon', 'ring', { points: around(() => ring) }));
  spokes.forEach((_, i) => {
    const [x2, y2] = at(i, 1);
    chart.append(shape('line', 'ring', { x1: WIDTH / 2, y1: HEIGHT / 2, x2, y2 }));
  });
  chart.append(shape('polygon', 'peak', { points: around(({ peak }) => peak) }), shape('polygon', 'now', { points: around(({ now }) => now) }));

  const names = spokes.map(({ name, now }, i) => {
    const [cx, cy] = at(i, Math.min(1, now));
    const dot = shape('circle', 'dot', { cx, cy, r: 3 });
    const [x, y] = at(i, 1.12);
    const side = Math.round(x - WIDTH / 2);
    const text = shape('text', 'name', { x, y: y + 4 + Math.sign(Math.round(y - HEIGHT / 2)) * 3, 'text-anchor': side > 0 ? 'start' : side < 0 ? 'end' : 'middle' });
    text.textContent = name;
    chart.append(dot, text);
    return [dot, text];
  });
  return { chart, light: (index) => names.forEach((nodes, i) => nodes.forEach((node) => node.classList.toggle('lit', i === index))) };
}
