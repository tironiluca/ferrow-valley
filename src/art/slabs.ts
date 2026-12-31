import { grain, hills, int, times } from './colour.ts';
import { T, type Model } from './voxels.ts';

/*
 * The slabs on the old path. Each of them has a sign on it that is as large as the slab allows: you have to be able to read it from two steps
 * away, in the shade, and without knowing what colour it is.
 */

const PICTURES: Record<1 | 2 | 3, readonly string[]> = {
  1: [
    '....#..#.....',
    '....#..#..#..',
    '.#..#..#..#..',
    '.#..#..#..#..',
    '.#..#..#..#..',
    '.#..#######..',
    '.##########.#',
    '..#########.#',
    '..##########.',
    '..#########..',
    '...#######...',
    '....#####....',
  ],
  2: [
    '...##...##...',
    '..###...###..',
    '..####.####..',
    '.#####.#####.',
    '.#####.#####.',
    '.#####.#####.',
    '.#####.#####.',
    '.#####.#####.',
    '..####.####..',
    '..###...###..',
    '.............',
    '...##...##...',
  ],
  3: [
    '...#...#.....',
    '....#...#....',
    '...#...#.....',
    '.............',
    '#########....',
    '###########..',
    '#########.##.',
    '#########..#.',
    '#########.##.',
    '###########..',
    '#########....',
    '.#######.....',
  ],
};
const BLOCK = int('#b3aa9c');
const CUT = int('#3d3530');
const FOAM = int('#dff4ee');

const slab = (sign: 1 | 2 | 3): Model => {
  const picture = PICTURES[sign];
  const cut = (x: number, y: number) => picture[Math.floor((y - 6) / 1.7)]?.[Math.floor((x - 5) / 1.7)] === '#';
  const rough = (x: number, y: number) => (hills(x, y, 5, 250 + sign) > 0.55 ? 1 : 0);
  return {
    size: [1, 1], high: 6, margin: 0, bright: new Set([2]),
    solid: (x, y, z) => {
      const rim = Math.min(x, y, T - 1 - x, T - 1 - y);
      const corner = Math.min(x, T - 1 - x) + Math.min(y, T - 1 - y);
      if (rim > rough(x, y) && corner > 4) return z < 5 ? 1 : 0;
      return z === 0 && hills(x * 2, y * 2, 4, 260) > 0.42 ? 2 : 0;
    },
    paint: (what, x, y, z, face) => {
      if (what === 2) return FOAM;
      if (face !== 'top') return times(BLOCK, 0.56 + z * 0.05);
      if (cut(x, y)) return CUT;
      // The lower edge of every line catches the light.
      if (cut(x - 1, y - 1)) return times(BLOCK, 1.2);
      const rim = Math.min(x, y, T - 1 - x, T - 1 - y);
      return times(BLOCK, (rim < 3 ? 0.84 : 1) * (0.94 + grain(x, y) * 0.1));
    },
  };
};
export const SLAB_MODELS = { slab1: slab(1), slab2: slab(2), slab3: slab(3) };
