import { grain, hills, int, times } from './colour.ts';
import type { Model } from './voxels.ts';

/*
 * What is under the mill: channels, rafts, levers and low walls. Every channel has a colour and a number of strokes, and never only one of
 * the two, because not everybody can tell amber from green, and nobody can count strokes under a boot.
 */

const PAINT = ['#d9d2c4', '#f2b233', '#58d08a', '#ef7fb4'] as const;
const STONE = '#8d8698';
const WOOD = '#8a5f3c';

/** One, two or three strokes in the middle of a tile. `along` is the way you walk, so you always see them upright. */
const strokes = (n: number, x: number, y: number, thick = 3, long = 6.5): boolean => {
  const [dx, dy] = [x + 0.5 - 16, y + 0.5 - 16];
  if (Math.abs(dy) > long) return false;
  return Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * 6).some((at) => Math.abs(dx - at) < thick / 2 + 0.01);
};

/**
 * Two kerbs, and a river between them or not. `down`: the water runs from north to south, and you walk across it from the side.
 * Empty, you see the wet stones, and the number is on the bottom. Full, it is on the kerbs, and there is a lot of foam.
 */
const race = (n: number, down: boolean, full: boolean): Model => ({
  size: [1, 1], high: 6, margin: 0, joins: true, bright: new Set([2, 3]),
  solid: (x, y, z) => {
    const across = down ? x : y;
    if (across < 4 || across >= 28) return z < 4 ? 1 : 0;
    if (full) {
      const wave = hills(across * 1.4, (down ? y : x) * 0.7, 7, 301 + n) * 3;
      return z < 1.5 + wave ? 2 : 0;
    }
    return z < 1 ? (strokes(n, x, y) ? 3 : 4) : 0;
  },
  paint: (what, x, y, z, face) => {
    const [across, along] = down ? [x, y] : [y, x];
    // The kerb is painted, so that you know which one it is when the number is under water.
    if (what === 1) return times(int(face === 'top' && (across < 3 || across >= 29) ? PAINT[n]! : STONE), 0.86 + grain(x, y, z) * 0.2);
    if (what === 3) return times(int(PAINT[n]!), 0.92 + grain(x, y) * 0.12);
    if (what === 4) return times(int('#5b6076'), 0.78 + hills(x, y, 6, 311) * 0.4 + (grain(x, y) - 0.5) * 0.1);
    if (strokes(n, x, y, 3.4)) return times(int(PAINT[n]!), 1.02);
    const streak = hills(across * 2.6, along * 0.5, 7, 312 + n);
    return times(int(streak > 0.6 ? '#eafaf4' : streak < 0.34 ? '#2f86a8' : '#58b3c6'), 0.9 + grain(x, y) * 0.12);
  },
});

/** Four planks and some rope. Up on the water, down on the bottom, or nailed on, once nobody needs it to float any more. */
const raft = (n: number, state: 'up' | 'down' | 'nailed'): Model => ({
  size: [1, 1], high: 5, margin: 0, joins: true, bright: new Set([2, 3]),
  solid: (x, y, z) => {
    if (state === 'down') return z < 1 ? 5 : 0;
    const planks = Math.abs(x + 0.5 - 16) < 13 && Math.abs(y + 0.5 - 16) < 13;
    if (planks) return z < 4 ? (z === 3 && strokes(n, x, y) ? 3 : 1) : 0;
    return z < 1 ? (state === 'up' ? 2 : 4) : 0;
  },
  paint: (what, x, y) => {
    const [dx, dy] = [Math.abs(x + 0.5 - 16), Math.abs(y + 0.5 - 16)];
    if (what === 5) {
      // The same raft, a good deal further away.
      const edge = Math.max(dx, dy);
      if (edge > 14.6) return times(int(PAINT[n]!), 0.8 + grain(x, y) * 0.1);
      if (dx < 9 && dy < 9) return strokes(n, (x - 16) * 1.4 + 16, (y - 16) * 1.4 + 16) ? times(int(PAINT[n]!), 0.62) : times(int('#4c3a32'), Math.floor(y / 5) % 2 ? 0.72 : 0.6);
      return times(int('#191524'), 1 + (edge - 9) * 0.05);
    }
    if (what === 2) return times(int(hills(x * 1.6, y * 0.8, 6, 321) > 0.58 ? '#dff5ee' : '#3f97b4'), 0.92 + grain(x, y) * 0.12);
    if (what === 3) return times(int(PAINT[n]!), 0.94 + grain(x, y) * 0.1);
    if (what === 4) return times(int('#3a3446'), 0.8 + grain(x, y) * 0.2);
    if (dy > 9 && dy < 11) return times(int('#cbb27c'), (x + y) % 3 ? 1 : 0.8);
    return times(int(WOOD), (y % 7 === 0 ? 0.66 : 0.95) + (grain(x, Math.floor(y / 7)) - 0.5) * 0.16 + (grain(x, y) - 0.5) * 0.08);
  },
});

/** A box, a handle, and an opinion. `pulled`: this is where the water is now. The drain gets a wheel instead, because it means it. */
const lever = (n: number, pulled: boolean): Model => ({
  size: [1, 1], high: 30, margin: 0, bright: new Set([3]),
  solid: (x, y, z) => {
    const [dx, dy] = [x + 0.5 - 16, y + 0.5 - 16];
    if (Math.abs(dx) < 11 && Math.abs(dy) < 7 && z < 11) return z >= 2 && z < 10 && dy > 6 && strokes(n, x, 16 + (z - 6) * 1.8, 3) ? 3 : 1;
    const lean = pulled ? (z - 10) * 0.72 : (z - 10) * -0.42;
    if (z >= 11 && z < 24 && Math.abs(dx - lean) < 1.7 && Math.abs(dy) < 1.7) return 2;
    const [kx, kz] = [dx - (pulled ? 10 : -6), z - 25];
    return Math.hypot(kx, dy, kz) < 3.9 ? 3 : 0;
  },
  paint: (what, x, y, z, face) => {
    if (what === 3) return times(int(PAINT[n]!), 0.92 + grain(x, y, z) * 0.12);
    if (what === 2) return times(int('#6c6a78'), 0.9 + grain(x, y, z) * 0.2);
    if (face === 'top' && Math.abs(y + 0.5 - 16) < 1.6) return int('#2c2230');
    return times(int(WOOD), (z % 6 === 5 ? 0.7 : 0.96) + (grain(x, y, z) - 0.5) * 0.14);
  },
});
/** It hangs on the wall, over a hole with bars in front of it. */
const drain: Model = {
  size: [1, 1], high: 32, margin: 8, bright: new Set([3]),
  solid: (x, y, z) => {
    const [dx, out] = [x + 0.5 - 16, y - 31];
    if (out < 0 || out > 6) return 0;
    const r = Math.hypot(dx, z - 19);
    if (out > 3 && (Math.abs(r - 9.5) < 1.9 || (r < 9 && (Math.abs(dx) < 1.3 || Math.abs(z - 19) < 1.3)) || r < 3)) return 3;
    if (out < 2 && z < 9 && Math.abs(dx) < 11) return Math.round(dx + 16) % 5 === 0 || z > 7 || Math.abs(dx) > 9.5 ? 1 : 2;
    return r < 2.5 ? 1 : 0;
  },
  paint: (what, x, y, z) => (what === 2 ? int('#15121f') : times(int(what === 3 ? '#e0604f' : '#7b7888'), 0.88 + grain(x, y, z) * 0.2)),
};

/** Boards, knee-high and tarred. Whoever built this wanted to be able to see where the water had got to. */
const kerb: Model = {
  size: [1, 1], high: 13, margin: 0, joins: true,
  solid: (_x, _y, z) => (z < 12 ? 1 : 0),
  paint: (_what, x, y, z, face) => {
    if (face === 'top') return times(int('#4a3038'), 0.9 + hills(x, y, 7, 331) * 0.2 + (grain(x, y) - 0.5) * 0.12);
    return times(int('#7a4c38'), (z % 6 === 5 ? 0.6 : 0.9 + grain(Math.floor((face === 'south' ? x : y) / 16), Math.floor(z / 6), 332) * 0.16) + (grain(x + y, z) - 0.5) * 0.1);
  },
};

type N = 1 | 2 | 3;
export type Waterwork = `race${N}${'Down' | 'Over'}${'Full' | 'Dry'}` | `raft${N}${'Up' | 'Low' | 'Nailed'}` | `lever${N}${'Up' | 'Pulled'}` | 'drain' | 'kerb';
const all = ([1, 2, 3] as const).flatMap((n): [Waterwork, Model][] => [
  [`race${n}DownFull`, race(n, true, true)], [`race${n}DownDry`, race(n, true, false)], [`race${n}OverFull`, race(n, false, true)], [`race${n}OverDry`, race(n, false, false)],
  [`raft${n}Up`, raft(n, 'up')], [`raft${n}Low`, raft(n, 'down')], [`raft${n}Nailed`, raft(n, 'nailed')], [`lever${n}Up`, lever(n, false)], [`lever${n}Pulled`, lever(n, true)],
]);
export const WATERWORKS = { ...Object.fromEntries(all), drain, kerb } as Record<Waterwork, Model>;
