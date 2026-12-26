import { grain, hash, hills, int, times } from './colour.ts';
import type { Model } from './voxels.ts';

/*
 * The furniture of the underworld. There isn't much of it: a boat, a loom, and a staircase that only exists where somebody is standing.
 */

/** Three wide and five high. Nobody has ever needed more than that to write a number. */
const DIGITS = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
const digit = (n: number, x: number, y: number): boolean => x >= 0 && x < 3 && y >= 0 && y < 5 && DIGITS[n]![y * 3 + x] === '1';

/** One square of a cloth that isn't there yet: only the threads that go up and down. A bead has a number on it, because people kept asking. */
const warp = (bead: number): Model => ({
  size: [1, 1], high: bead ? 5 : 2, margin: 0, bright: new Set([2, 3]),
  solid: (x, y, z) => {
    if (x < 1 || x > 30 || y < 1 || y > 30) return 0;
    if (z === 0) return 1;
    if (bead) {
      const r = Math.hypot(x + 0.5 - 16, y + 0.5 - 16);
      if (r < 12.4 - (z === 4 ? 1.4 : 0)) return digit(bead, Math.floor((x - 11.5) / 3), Math.floor((y - 8.5) / 3)) ? 3 : 2;
    }
    return z === 1 && x % 4 === 1 ? 4 : 0;
  },
  paint: (what, x, y, _z, face) => {
    if (what === 3) return int('#4a2f5e');
    if (what === 2) return times(int('#ffd976'), (face === 'top' ? 1 : 0.74) * (0.97 + grain(x, y) * 0.06));
    if (what === 4) return times(int('#e9e0f2'), 0.92 + hash(x, y >> 3, 301) * 0.12);
    return times(int('#8c82ab'), (0.9 + hills(x, y, 9, 302) * 0.16) * (x < 3 || y < 3 || x > 28 || y > 28 ? 0.82 : 1));
  },
});

/** One slab of nothing in particular, floating. With the candle on it, it is also a deadline. */
const slab = (candle?: 'out' | 'lit'): Model => ({
  size: [1, 1], high: candle ? 24 : 7, margin: 0, bright: new Set([3, 4]),
  solid: (x, y, z) => {
    const [dx, dy] = [Math.abs(x + 0.5 - 16), Math.abs(y + 0.5 - 16)];
    // Broken off below, a bit further in each time.
    if (z < 6) return Math.max(dx, dy) < 13.6 - (5 - z) * (0.7 + hash(x >> 2, y >> 2, 311) * 1.1) && dx + dy < 25 ? 1 : 0;
    if (!candle) return 0;
    // Off to the side. Somebody has to get past it.
    const r = Math.hypot(x + 0.5 - 24, y + 0.5 - 9);
    if (z < 15) return r < 2.9 ? 2 : z === 6 && r < 4.6 ? 2 : 0;
    if (candle === 'out') return z < 17 && r < 0.9 ? 5 : 0;
    const flame = [2, 2.7, 2.8, 2.4, 1.9, 1.4, 0.9, 0.6][z - 15] ?? 0;
    return r < flame ? (r < flame * 0.5 && z < 20 ? 4 : 3) : 0;
  },
  paint: (what, x, y, z, face) => {
    if (what === 5) return int('#3a3142');
    if (what === 4) return int('#fff6d8');
    if (what === 3) return int('#ffb84a');
    if (what === 2) return times(int('#f3ead6'), 0.84 + z * 0.012 + grain(x, z) * 0.06);
    const lit = candle === 'lit' ? 1.16 : 1;
    if (face !== 'top') return times(int('#5a5478'), 0.7 + z * 0.06);
    const rim = Math.max(Math.abs(x - 15.5), Math.abs(y - 15.5)) > 11.6;
    return times(int(candle === 'lit' ? '#b9a88f' : '#a29cc0'), lit * (rim ? 0.84 : 0.98) * (0.94 + hills(x, y, 8, 312) * 0.1 + grain(x, y) * 0.05));
  },
});

/** Clinker-built, out of what people had in their pockets. It is for the end of the world, and until then it does the crossing. */
const boat: Model = {
  size: [1, 1], high: 26, margin: 5, bright: new Set([4]),
  solid: (x, y, z) => {
    const [dx, dy] = [(x + 0.5 - 16) / 20, (y + 0.5 - 17) / 12.5];
    const lift = Math.abs(dx) ** 3 * 9;
    const r = Math.hypot(dx * (1 + Math.abs(dy) * 0.25), dy);
    if (z < 10 + lift && z >= lift * 0.5 && r < 0.78 + z * 0.022) {
      if (r > 0.62 + z * 0.022 || z < 3) return r > 0.7 + z * 0.02 && z % 4 === 2 && (x + (z >> 2) * 2) % 5 < 2 ? 2 : 1;
      // A bench for the passengers. Most of them stand.
      if (z > 5 && z < 8 && Math.abs(x - 13) < 3) return 1;
    }
    // A lantern at the front, for other people.
    if (Math.hypot(x - 33, y - 17) < 1.2 && z > 12 && z < 22) return 1;
    return Math.hypot(x - 33, y - 17, (z - 22) * 1.1) < 2.9 ? 4 : 0;
  },
  paint: (what, x, y, z, face) => {
    if (what === 4) return int('#ffe2a0');
    if (what === 2) return int(hash(x, z, 321) > 0.4 ? '#cfd3e0' : '#a4a9bd');
    return times(int('#6b5a5e'), (face === 'top' ? 1.1 : 0.88) * (0.86 + (z % 4) * 0.05 + grain(x + y, z >> 1) * 0.14));
  },
};

export const BELOW_MODELS = {
  warp0: warp(0), warp1: warp(1), warp2: warp(2), warp3: warp(3), warp4: warp(4), warp5: warp(5), warp6: warp(6), warp7: warp(7),
  step: slab(), candleOut: slab('out'), candleLit: slab('lit'), boat,
};
