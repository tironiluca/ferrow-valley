import { grain, hash, hills, int, times } from './colour.ts';
import type { Model } from './voxels.ts';

/*
 * Things that are in the way. They have to say so from far away and from both sides, so each of them has a shape that nothing else in
 * the valley has: a ball, a tangle, a slab, and a flat disc with foam around it.
 */

const ROCK = int('#a39a92');
const MOSS = int('#7d9a55');

/** Round, because of all the rolling. Two spots are quite smooth, at about the height of somebody's hands. */
const ball = (up: number, high: number): Model => ({
  size: [1, 1], high, margin: 0,
  solid: (x, y, z) => {
    const [dx, dy, dz] = [x + 0.5 - 16, y + 0.5 - 16, z + 0.5 - up];
    const bump = hills(x + z, y * 1.3 + z, 7, 201) * 1.6;
    // Seen from above you see its top and its front at once, so a real ball would look like an egg.
    return Math.hypot(dx, dy * 1.34, dz * 1.14) < 12.4 + bump ? 1 : 0;
  },
  paint: (_, x, y, z, face) => {
    const hands = Math.min(Math.hypot(x - 11, z - 15), Math.hypot(x - 21, z - 15));
    if (face === 'south' && hands < 2.6) return times(ROCK, 1.22);
    if (hills(x * 1.2, y + z, 6, 203) > 0.66 && z > up) return times(MOSS, 0.86 + grain(x, y + z) * 0.3);
    const crack = Math.abs(hills(x, z + y, 11, 205) - 0.5) < 0.018 ? 0.72 : 1;
    // A ball only looks round if it gets darker towards the ground.
    return times(ROCK, crack * (0.74 + (Math.min(z, up + 10) / (up + 10)) * 0.34) * (0.93 + grain(x + y, z) * 0.14));
  },
});
const boulder = ball(10, 24);
/** What you see of it once it is in the river. */
const filled = ball(-4, 9);

const disc = (cracked: boolean): Model => {
  const high = cracked ? 3 : 5;
  const edge = (x: number, y: number) => 11.6 + hills(x, y, 8, cracked ? 211 : 212) * 2.4;
  const away = (x: number, y: number) => Math.hypot(x + 0.5 - 16, (y + 0.5 - 16) * 1.12);
  return {
    size: [1, 1], high: high + 1, margin: 1, bright: new Set([2]),
    solid: (x, y, z) => {
      const r = away(x, y);
      if (r < edge(x, y) - (z >= high - 1 ? 1 : 0)) return z < high ? 1 : 0;
      return z === 0 && r < edge(x, y) + 1.8 && hash(x >> 2, y >> 2, 213) > 0.25 ? 2 : 0;
    },
    paint: (what, x, y, _z, face) => {
      if (what === 2) return int('#dff4ee');
      const wet = face === 'top' ? 1 : 0.7;
      if (!cracked) return times(ROCK, wet * (Math.abs(away(x, y) - 7.4) < 0.7 ? 0.84 : 1.04) * (0.94 + grain(x, y) * 0.12));
      // Three cracks that meet in the middle. If you can see them, so can the river.
      const angle = Math.atan2(y - 16, x - 16) + hills(x, y, 5, 214) * 0.7;
      const split = Math.abs(((angle / ((Math.PI * 2) / 5) + 20) % 1) - 0.5) * away(x, y) < 0.85;
      if (split) return int('#4f5f68');
      return times(hills(x, y, 6, 215) > 0.6 ? MOSS : int('#8f9a94'), wet * (0.9 + grain(x, y) * 0.16));
    },
  };
};

/** Loops of something that has had a long time to think about how to get in your way. A few of them are in bloom. */
const loops = Array.from({ length: 13 }, (_, i) => {
  const turn = i * 2.4;
  return { x: 16 + Math.cos(turn * 1.7) * 6.5, y: 16 + Math.sin(turn * 1.7) * 6, across: [Math.cos(turn), Math.sin(turn)] as const, r: 6.5 + hash(i, 1, 221) * 5.5 };
});
const thorns: Model = {
  size: [1, 1], high: 23, margin: 2,
  solid: (x, y, z) => {
    for (const { x: cx, y: cy, across: [ax, ay], r } of loops) {
      const [dx, dy] = [x + 0.5 - cx, y + 0.5 - cy];
      const [along, off] = [dx * ax + dy * ay, dy * ax - dx * ay];
      const from = Math.abs(Math.hypot(along, z + 0.5) - r);
      const spike = Math.abs((Math.atan2(z, along) * r) % 6) < 1.1;
      if (Math.hypot(from, off) < (spike ? 2.9 : 1.55)) return spike && Math.hypot(from, off) > 1.7 ? 2 : 1;
      if (z > 5 && Math.hypot(along, z - r, off) < 2.7 && r > 9.4) return 3;
    }
    return z < 4 && Math.hypot(x - 16, y - 16) < 13 && hash(x >> 1, y >> 1, 222) > 0.55 ? 4 : 0;
  },
  paint: (what, x, y, z) => {
    if (what === 3) return times(int(z % 3 === 0 ? '#b8323c' : '#d9505a'), 0.92 + grain(x, z) * 0.16);
    if (what === 2) return int('#d9c6a0');
    if (what === 4) return times(int('#5f8a4a'), 0.8 + grain(x, y) * 0.4);
    return times(hills(x * 2, y + z * 2, 6, 223) > 0.62 ? int('#5a7a45') : int('#6b4a44'), 0.8 + z / 60 + grain(x, y + z) * 0.14);
  },
};

/** What is carved into each stele. `u` goes right and `v` goes up, from the middle. Somebody took their time over these. */
const SIGNS = {
  knot: (u: number, v: number) => Math.abs(Math.hypot(u - 2.2, v) - 3.4) < 0.75 || Math.abs(Math.hypot(u + 2.2, v) - 3.4) < 0.75 || (Math.abs(u) < 0.6 && Math.abs(v) < 6),
  boulder: (u: number, v: number) => Math.hypot(u - 1, v - 2) < 3.2 || Math.abs(v + 5 - (u + 6) * 0.42) < 0.75,
  ferry: (u: number, v: number) => (v > -2 && v < 0.6 && Math.abs(u) < 5.6 + v) || (Math.abs(u) < 0.6 && v > 0 && v < 6) || Math.abs(v + 4.4 - Math.sin(u * 1.1)) < 0.7,
  leap: (u: number, v: number) => [0, 2.4, 4.8].some((down, i) => u < 6 - i * 1.6 && u > -5.5 && Math.abs(v - 4 + down - ((u + 5.5) ** 2) * 0.035) < 0.75),
};
const stele = (sign: (u: number, v: number) => boolean): Model => ({
  size: [1, 1], high: 40, margin: 1, bright: new Set([2]),
  solid: (x, y, z) => {
    if (z < 4) return x > 3 && x < 28 && y > 8 && y < 23 ? 1 : 0;
    const top = 30 + Math.sqrt(Math.max(0, 81 - (x - 15.5) ** 2)) - 1;
    if (x < 7 || x > 24 || y < 12 || y > 18 || z > top) return 0;
    if (y === 18 && x > 8 && x < 23 && sign(x - 15.5, z - 25)) return 2;
    // The writing below it. Nobody can read it, and everybody nods.
    if (y === 18 && z < 16 && z > 5 && z % 3 === 0 && x > 9 && x < 22 && hash(x, z, 231) > 0.28) return 3;
    return 1;
  },
  paint: (what, x, y, z, face) => {
    if (what === 2) return int(face === 'south' ? '#ffd976' : '#e0b04a');
    if (what === 3) return times(ROCK, 0.58);
    if (z < 9 && hills(x, y + z, 6, 232) > 0.56) return times(MOSS, 0.85 + grain(x, z) * 0.3);
    return times(int('#b3aca6'), (0.86 + z / 260 + grain(x + y, z) * 0.1) * (hash(x >> 2, z >> 3, 233) > 0.93 ? 0.88 : 1));
  },
});

/** Two posts, a rope, and a piece of paper. It would stop nobody, and it stops everybody. */
const rope: Model = {
  size: [1, 1], high: 24, margin: 0,
  solid: (x, y, z) => {
    if ((x < 4 || x > 27) && y > 13 && y < 18) return z < 23 ? 1 : 0;
    if (x > 9 && x < 22 && y === 17 && z > 4 && z < 14) return 3;
    return Math.hypot(y - 15.5, z - (13 + ((x - 15.5) / 11) ** 2 * 4)) < 1.5 ? 2 : 0;
  },
  paint: (what, x, y, z) => {
    if (what === 3) return z % 3 === 0 && x > 11 && x < 20 ? int('#8a7f74') : int('#fdf6e6');
    if (what === 2) return times(int('#d8b878'), (x + z) % 3 === 0 ? 0.76 : 1);
    return times(int('#8a5f42'), 0.86 + grain(x + y, z >> 1) * 0.24);
  },
};

/** A sheet of water that has forgotten to fall down. Low enough to see over, because who is behind it is the whole point. */
const glass = (across: boolean): Model => ({
  size: [1, 1], high: 17, margin: 0, joins: true, bright: new Set([1]),
  solid: (x, y, z) => {
    const off = Math.abs((across ? y : x) + 0.5 - 16);
    return off < 3 && z < 14 + hills((across ? x : y) * 1.4, 3, 8, 241) * 3 ? 1 : 0;
  },
  paint: (_what, x, y, z, face) => {
    const along = across ? x : y;
    if (face === 'top') return int('#f2fffb');
    const streak = hills(along * 2.4, z * 0.5, 7, 242);
    return times(int(streak > 0.62 ? '#e6fbf6' : streak < 0.3 ? '#7cc3d6' : '#a9dfe6'), 0.9 + z / 90);
  },
});
/** Two footprints in a ring. Somebody has been expecting two people. */
const markModel: Model = {
  size: [1, 1], high: 2, margin: 0, bright: new Set([2]),
  solid: (x, y, z) => {
    if (z > 0) return 0;
    const [dx, dy] = [x + 0.5 - 16, y + 0.5 - 16];
    const r = Math.hypot(dx, dy);
    if (r > 12.5) return 0;
    const foot = Math.hypot((Math.abs(dx) - 3.4) * 1.5, dy * 0.8 + 0.6) < 3.1 || Math.hypot((Math.abs(dx) - 3.2) * 1.4, dy - 5.4) < 1.9;
    return r > 10 || foot ? 2 : 1;
  },
  paint: (what, x, y) => (what === 2 ? times(int('#ffd976'), 0.94 + grain(x, y) * 0.1) : times(int('#5a5a7c'), 0.94 + grain(x, y) * 0.12)),
};
/** Very round, and nobody has ever heard the bottom. */
const pit: Model = {
  size: [1, 1], high: 1, margin: 0,
  solid: (x, y) => (Math.hypot(x + 0.5 - 16, (y + 0.5 - 16) * 1.12) < 12.2 + hills(x, y, 6, 243) * 2 ? 1 : 0),
  paint: (_what, x, y) => {
    const [r, down] = [Math.hypot(x + 0.5 - 16, (y + 0.5 - 16) * 1.12), y - 16];
    // The far side catches a little light, and the near side is already gone.
    if (r > 9.6) return times(int('#6c6580'), down < 0 ? 0.62 - down * 0.006 : 1.16);
    return times(int('#1a1626'), 1 + Math.max(0, -down - 3) * 0.13);
  },
};

export const OBSTACLE_MODELS = {
  glassAcross: glass(true), glassAlong: glass(false), mark: markModel, pit,
  boulder, filled, stone: disc(false), sinking: disc(true), thorns, rope,
  steleKnot: stele(SIGNS.knot), steleBoulder: stele(SIGNS.boulder), steleFerry: stele(SIGNS.ferry), steleLeap: stele(SIGNS.leap),
};
