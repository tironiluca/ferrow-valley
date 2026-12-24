import { blob, cut, INK, limb, mark, WHITE, type Solid } from '../sculpt.ts';

/* Small things that many creatures need. If two of them start to look alike because of something in here, draw it by hand instead. */

export const fang = (x: number, y: number, length: number, width = 1.6): Solid =>
  cut(WHITE, [[x - width / 2, y], [x + width / 2, y], [x - width * 0.2, y + length]], { flat: true, soft: true });

export const claws = (x: number, y: number, count: number, length = 3, colour = '#e9e2d2'): Solid[] =>
  Array.from({ length: count }, (_, i) => cut(colour, [[x + i * 2.4, y - 1.4], [x + i * 2.4 + 1.9, y - 1.4], [x + i * 2.4 - length * 0.45, y + length * 0.6]], { soft: true }));

/** Drawn onto what is there: mouths, scars, stripes, cracks. */
export const line = (points: readonly (readonly [number, number, number])[], colour = INK): Solid => mark(limb(colour, points, { flat: true }));
/** A line that shines: hot metal, magic, whatever is inside and wants out. */
export const crack = (points: readonly (readonly [number, number, number])[], colour: string): Solid => mark(limb(colour, points, { glow: true }));

/** Stands on (x, y). The core is what makes it look hot. */
export const flame = (x: number, y: number, w: number, h: number, lean = 0, outer = '#ff7a1e', inner = '#ffe27a'): Solid[] => [
  blob(outer, [[x + lean, y - h], [x + w * 0.5 + lean * 0.4, y - h * 0.5], [x + w * 0.5, y - h * 0.15], [x, y], [x - w * 0.5, y - h * 0.15], [x - w * 0.42 + lean * 0.4, y - h * 0.45]], { glow: true }),
  blob(inner, [[x + lean * 0.6, y - h * 0.62], [x + w * 0.24, y - h * 0.3], [x, y - h * 0.04], [x - w * 0.24, y - h * 0.3]], { glow: true, soft: true }),
];
