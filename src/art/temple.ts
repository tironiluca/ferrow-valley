import { grain, hash, hills, int, shaded, times } from './colour.ts';
import { T, type Face, type Model } from './voxels.ts';

/*
 * What the inside of the pyramid is made of. Everything here was carved by somebody, and most of it is a number.
 */

const LIME = int('#d8c79c');
const SHADE = int('#8c7a58');
const RED = int('#b04a36');
const JADE = int('#3f9a7c');
const GOLD = int('#e8b84a');

/** One block of writing: a frame with rounded corners, and in it a face, a hand or a turkey. From this distance nobody can tell. */
function glyph(u: number, v: number, seed: number): number {
  const [x, y] = [Math.abs(u - 5.5), Math.abs(v - 4.5)];
  if (x > 5 || y > 4 || x + y > 7.6) return 0;
  if (x > 4 || y > 3 || x + y > 6.6) return 1;
  const kind = Math.floor(hash(seed, 1, 301) * 5);
  const [a, b] = [u - 5.5, v - 4.5];
  if (kind === 0) return Math.abs(Math.hypot(a - 0.5, b) - 2) < 0.8 ? 1 : 0;
  if (kind === 1) return Math.abs(b) < 0.7 || (Math.abs(a - 2) < 0.8 && b > 0) ? 1 : 0;
  if (kind === 2) return Math.hypot(a + 1.6, b - 0.8) < 1.1 || Math.hypot(a - 1.8, b - 0.8) < 1.1 || (Math.abs(b + 1.8) < 0.6 && Math.abs(a) < 2.6) ? 1 : 0;
  if (kind === 3) return Math.abs(a - b * 0.8) < 0.7 || (Math.abs(a + 2) < 0.7 && b < 1) ? 1 : 0;
  return (u + v * 2) % 4 === 0 ? 1 : 0;
}
const INDOORS = 44;
const CAPS = int('#6e5c42');
/** Big blocks that fit, a red band, and a line of writing at the height at which you would hang a picture. */
const carved = (a: number, z: number): number => {
  if (z > 38) return times(RED, (z === 39 || z === 43 ? 0.72 : 1) * (0.94 + grain(a, z) * 0.12));
  if (z > 36) return times(LIME, 0.78);
  if (z > 23 && z < 34) {
    const seed = Math.floor(a / 12);
    return times(LIME, glyph(a % 12, z - 24, seed) ? 0.52 : 0.94 + grain(a, z) * 0.08);
  }
  const row = z < 12 ? 0 : 1;
  const from = a + row * 11;
  const edge = z % 12 === 0 || from % 22 === 0;
  const tone = (edge ? 0.68 : 0.88 + hash(Math.floor(from / 22), row, 302) * 0.14) * (0.97 + grain(a, z) * 0.07);
  return hills(a, z, 7, 303) > 0.8 && z < 14 ? times(int('#8fa060'), 0.9) : times(LIME, z < 3 ? tone * 0.8 : tone);
};
const temple: Model = {
  size: [1, 1], high: INDOORS, margin: 0, joins: true,
  solid: (x, y) => (x >= 0 && y >= 0 && x < T && y < T ? 1 : 0),
  paint: (_what, x, y, z, face) => (face === 'top' ? times(CAPS, 0.94 + hills(x, y * 4, 20, 64) * 0.16) : carved(face === 'east' ? y : x, z)),
};
/** Six small lords, and no handle. */
const templeDoor: Model = {
  ...temple,
  paint: (what, x, y, z, face) => {
    if (face !== 'south') return temple.paint(what, x, y, z, face);
    const [u, up] = [Math.abs(x - 15.5), z];
    if (u > 13 || up > 38) return times(LIME, up > 38 ? 0.7 : 0.8);
    if (u > 12 || up > 37) return times(SHADE, 0.6);
    const [column, row] = [Math.floor((x - 4) / 12), Math.floor(up / 12)];
    const [a, b] = [(x - 4) % 12 - 5.5, (up % 12) - 5];
    const lord = Math.hypot(a, b - 2) < 2.4 || (b < 1 && b > -4 && Math.abs(a) < 3.4 - b * 0.1) || (b > 3 && b < 6 && Math.abs(a) < 3.6 && (x + z) % 2 === 0);
    const known = column === 1 && row === 1;
    if (lord && column < 2 && row < 3) return known ? times(GOLD, 0.95) : times(SHADE, 0.72);
    return times(int('#b9a679'), 0.9 + grain(x, z) * 0.12);
  },
};

const box = (x: number, y: number, z: number, [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], [z0, z1]: readonly [number, number]) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && z >= z0 && z <= z1;
/** Sits, and has been sitting for a while. One of them has feathers instead of rings, and eyes that somebody is keeping open on purpose. */
const lord = (awake: boolean): Model => ({
  size: [1, 1], high: 58, margin: 1, bright: awake ? new Set([6]) : new Set(),
  solid: (x, y, z) => {
    if (box(x, y, z, [2, 29], [8, 27], [0, 9])) return 1;
    const [dx, dy] = [x - 15.5, y - 16];
    // Crossed legs, a round belly, folded arms, and a head that is too big for all of it.
    if (z < 17 && Math.hypot(dx / 12.4, (dy - 3) / 8.4, (z - 12) / 5) < 1) return 2;
    if (z < 31 && Math.hypot(dx / 9.4, dy / 7, (z - 21) / 10.4) < 1) return 2;
    if (Math.hypot(dx / 10.6, (dy - 4) / 4.6, (z - 21) / 3.2) < 1) return 3;
    if (Math.hypot(dx / 8.4, (dy - 1) / 7.4, (z - 34) / 8) < 1) {
      if (dy > 3.4 && z > 32 && z < 38 && Math.abs(Math.abs(dx) - 3.8) < (awake ? 2.7 : 1.7) && Math.hypot(Math.abs(dx) - 3.8, z - 35) < (awake ? 2.8 : 1.7)) return awake ? 6 : 5;
      if (dy > 3 && Math.abs(z - 29.4) < 0.9 && Math.abs(dx) < 4) return 5;
      return 4;
    }
    if (dy > 6 && dy < 10 && Math.abs(dx) < 1.8 && z > 30 && z < 35) return awake ? 8 : 4;
    if (Math.abs(dx) > 7 && Math.abs(dx) < 10.6 && Math.abs(dy - 1) < 3 && Math.abs(z - 33) < 2.6) return 8;
    if (z > 39 && z < 44 && Math.hypot(dx / 9.6, dy / 7.6) < 1) return 8;
    // A hat of feathers. The feathers on the wooden ones are made of wood as well.
    const angle = Math.atan2(z - 40, dx);
    const long = 15.5 - Math.abs(Math.sin(angle * 9)) * 2.6;
    return z > 42 && Math.abs(dy + 2) < 2.2 && Math.hypot(dx * 1.05, z - 40) < long ? 7 : 0;
  },
  paint: (what, x, y, z, face) => {
    const a = face === 'east' ? y : x;
    // Round things are all corners from the side. Without this they look like a pile of plates.
    const round = face === 'east' ? 1.3 : face === 'top' ? 0.9 : 1;
    if (what === 1) return face === 'top' ? times(LIME, 1.05) : z > 6 ? times(RED, 0.94) : times(LIME, glyph((a - 1) % 9, z + 1, a >> 3) ? 0.6 : 0.86);
    if (what === 8) return times(z > 38 ? GOLD : JADE, 0.92 + grain(x, z) * 0.14);
    if (what === 5) return int('#3a2418');
    if (what === 6) return int(Math.hypot(Math.abs(x - 15.5) - 3.8, z - 35) < 1.3 ? '#1c1a2a' : '#ffe27a');
    if (what === 7) {
      const feather = Math.floor(((Math.atan2(z - 40, x - 15.5) + 4) * 9) / Math.PI);
      if (!awake) return times(int('#a56f45'), feather % 2 ? 0.86 : 1.02);
      return times(feather % 3 === 0 ? int('#d9583f') : feather % 3 === 1 ? int('#2f9d7c') : int('#46b9a0'), 0.92 + grain(x, z) * 0.14);
    }
    if (awake) return times(what === 4 ? int('#c8a878') : what === 3 ? int('#8a6a4e') : (z + (x >> 2) * 3) % 5 === 0 ? int('#6d543f') : int('#a78662'), round * (0.92 + grain(x, z) * 0.14));
    // Rings, because it used to be a tree. Two of them have had a woodpecker.
    const rings = Math.abs((Math.hypot((x - 15.5) * 0.7, z * 0.32) + hills(x, z, 9, 304) * 2) % 3) < 0.7;
    return times(int(what === 3 ? '#94603a' : '#ad7549'), round * (rings ? 0.8 : 1) * (0.94 + grain(x + y, z) * 0.12));
  },
});

/** A block of stone with something important on it. */
const tablet: Model = {
  size: [1, 1], high: 26, margin: 0,
  solid: (x, y, z) => (box(x, y, z, [3, 28], [9, 25], [0, 3]) || (box(x, y, z, [5, 26], [12, 23], [4, 24]) && !(z > 22 && (x < 7 || x > 24))) ? 1 : 0),
  paint: (_what, x, y, z, face) => {
    if (face === 'south' && z > 5 && z < 24 && x > 6 && x < 25) {
      const cut = glyph((x - 7) % 9, (z - 6) % 9, (Math.floor((x - 7) / 9) + Math.floor((z - 6) / 9) * 2) * 3 + 1);
      return cut ? times(RED, 0.86) : times(LIME, 0.96 + grain(x, z) * 0.08);
    }
    return times(face === 'top' ? times(LIME, 1.06) : LIME, (z < 4 ? 0.8 : 0.92) * (hills(x, y + z, 6, 305) > 0.74 ? 0.86 : 1) * (0.96 + grain(x + y, z) * 0.08));
  },
};

// ---------------------------------------------------------------- numbers

const near = (value: number, to: number, by: number) => Math.abs(value - to) < by;
/** A number below twenty, in a strip as wide as a plate. `up` is measured from its lower edge. Returns how high it is if you ask for nothing. */
const TALL = (n: number): number => (n === 0 ? 8 : Math.floor(n / 5) * 5 + (n % 5 ? 6 : 0));
function digit(n: number, across: number, up: number): boolean {
  if (n === 0) {
    // The shell. It has a shape, which is a lot for something that is nothing.
    const far = Math.hypot(across / 7.4, (up - 4) / 3.8);
    return far < 1 && (far > 0.74 || near((across * 1.1 + 40) % 4, 2, 0.7));
  }
  const [bars, dots] = [Math.floor(n / 5), n % 5];
  const bar = Math.floor(up / 5);
  if (bar < bars) return Math.abs(across) < 10.5 && up % 5 >= 0.6 && up % 5 < 3.8;
  const middle = up - bars * 5 - 2.8;
  return Array.from({ length: dots }, (_, i) => (i - (dots - 1) / 2) * 6).some((at) => Math.hypot(across - at, middle) < 2.5);
}
/** From twenty on there are two of them, one above the other: how many twenties, and what is left. */
export function inscription(n: number, across: number, down: number): boolean {
  if (n < 20) return digit(n, across, TALL(n) / 2 - down);
  const [high, low] = [TALL(Math.floor(n / 20)), TALL(n % 20)];
  const all = high + low + 4;
  const up = all / 2 - down;
  return up < low ? digit(n % 20, across, up) : up > low + 4 && digit(Math.floor(n / 20), across, up - low - 4);
}
const INK = int('#7c2f22');
const plate = (n: number): Model => ({
  size: [1, 1], high: 6, margin: 0,
  solid: (x, y, z) => (z < 6 && x > 0 && y > 0 && x < T - 1 && y < T - 1 && !((x < 3 || x > T - 4) && (y < 3 || y > T - 4)) ? 1 : 0),
  paint: (_what, x, y, z, face) => {
    if (face !== 'top') return times(SHADE, 0.62 + z * 0.05);
    const [across, down] = [x - 15.5, y - 15.5];
    if (inscription(n, across, down)) return INK;
    // Cut in from the top left, so the lower edge of every line catches the light.
    if (inscription(n, across - 1, down - 1)) return times(LIME, 1.18);
    const rim = Math.min(x, y, T - 1 - x, T - 1 - y);
    return times(LIME, (rim < 3 ? 0.84 : 0.98) * (0.95 + grain(x, y) * 0.08) * (hills(x, y, 9, 306 + n) > 0.78 ? 0.92 : 1));
  },
});
/** As far as the floor counts. */
export const NUMBERS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22] as const;
export type Plate = `plate${(typeof NUMBERS)[number]}`;
const PLATES = Object.fromEntries(NUMBERS.map((n) => [`plate${n}`, plate(n)])) as Record<Plate, Model>;

// ---------------------------------------------------------------- the way in

/** In spring the shadow of the edge falls on the wall beside the stairs, and it looks like a snake. The head is made of stone, and has been waiting for it. */
export function withDoor(pyramid: Model): Model {
  const S = 5 * T;
  const middle = S / 2;
  const [deep, wide] = [34, 17];
  const isHead = (x: number, y: number, z: number): number => {
    const dx = Math.abs(x + 0.5 - middle);
    if (y < S - deep || y >= S || dx > wide) return 0;
    // An open mouth: that is the door. Two rows of teeth, so that nobody goes in without having thought about it.
    const mouth = dx < 8.5 && z < 25 - Math.max(0, dx - 6) * 1.6;
    if (mouth && y > S - 7) return y === S - 1 && z > 19 && dx % 4 < 2.4 && z > 20 + (dx % 4) * 1.5 ? 13 : 0;
    if (mouth) return 12;
    const brow = 41 - Math.max(0, dx - 9) ** 2 * 0.16 - Math.max(0, S - 12 - y) * 0.3;
    if (z > brow) return 0;
    if (y > S - 4 && Math.hypot(dx - 11.6, z - 31) < 3.6) return Math.hypot(dx - 11.2, z - 30.6) < 1.7 ? 12 : 14;
    return 11;
  };
  return {
    ...pyramid,
    bright: new Set([...(pyramid.bright ?? []), 14]),
    solid: (x, y, z) => {
      const head = isHead(x, y, z);
      if (head) return head;
      const dx = Math.abs(x + 0.5 - middle);
      if (dx < 8.5 && y >= S - deep && y < S && z < 25) return 0;
      return pyramid.solid(x, y, z);
    },
    paint: (what, x, y, z, face: Face) => {
      if (what === 12) return int('#17131f');
      if (what === 13) return int('#fdf6e0');
      if (what === 14) return int('#ffd34a');
      if (what === 11) {
        const scale = (Math.floor((x + (Math.floor(z / 5) % 2) * 3) / 6) + Math.floor(z / 5)) % 2;
        return times(z > 36 ? RED : JADE, (scale ? 0.9 : 1.06) * (0.94 + grain(x, z) * 0.12) * (face === 'top' ? 1.1 : 1));
      }
      const own = pyramid.paint(what, x, y, z, face);
      // Seven triangles of light on the low wall, and between them the snake.
      if (what === 3 && x > middle) return (y % 13) * 0.9 < 19 - (x + 0.5 - middle) + 3 ? shaded(own, 0.42) : times(own, 1.12);
      return own;
    },
  };
}

export const TEMPLE_MODELS = { temple, templeDoor, lord: lord(false), lordAwake: lord(true), tablet, ...PLATES };
