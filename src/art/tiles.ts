import { TILE, type View } from '../core/projection.ts';

/*
 * Ground is a function: (u, v) inside the tile -> colour. Each view samples the same function,
 * so one description gives both a square top-down tile and an isometric diamond.
 */

const WALL_TOP = '#4b3a36';

type Paint = (x: number, y: number) => string | undefined;
export type Ground = (u: number, v: number) => string;

export function paint(width: number, height: number, colour: Paint): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  for (let y = 0; y < height; y++) {
    // One rectangle per run of equal pixels. A battle backdrop has a hundred thousand of them.
    let start = 0;
    let run = colour(0, y);
    for (let x = 1; x <= width; x++) {
      const next = x < width ? colour(x, y) : undefined;
      if (next === run && x < width) continue;
      if (run) {
        ctx.fillStyle = run;
        ctx.fillRect(start, y, x - start, 1);
      }
      [start, run] = [x, next];
    }
  }
  return canvas;
}

/** Stable pseudo-random 0..1 for a position, so the texture is noisy but identical on every load. */
export function hash(x: number, y: number, salt = 0): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

const speckle =
  (base: string, dark: string, light: string, amount: number, salt: number): Ground =>
  (u, v) => {
    const n = hash(u, v, salt);
    return n < amount ? dark : n > 1 - amount ? light : base;
  };

const grass = (salt: number) => speckle('#7dbb5e', '#6cab53', '#92cb6c', 0.09, salt);
const dryGrass = (salt: number) => speckle('#a3a659', '#8f944d', '#bdb868', 0.1, salt);
const FLOWERS = [[3, 4, '#fdf9f0'], [11, 3, '#f7cf5e'], [7, 10, '#f2a0a0'], [13, 12, '#fdf9f0'], [2, 13, '#f7cf5e']] as const;

export const GROUNDS = {
  grass0: grass(1),
  grass1: grass(2),
  grass2: grass(3),
  dry0: dryGrass(11),
  dry1: dryGrass(12),
  dry2: dryGrass(13),
  flowers: (u, v) => FLOWERS.find(([x, y]) => Math.abs(x - u) + Math.abs(y - v) <= 1)?.[2] ?? grass(4)(u, v),
  tall: speckle('#5a9a4c', '#4c8a44', '#6cab53', 0.16, 5),
  reeds: speckle('#8fb068', '#7a9c5c', '#a5c27a', 0.16, 6),
  wheat: speckle('#d3ad55', '#bb933f', '#e6c878', 0.16, 12),
  path: speckle('#e2c48d', '#d2b07a', '#eed6a6', 0.08, 7),
  bridge: (u, v) => (u % 5 === 0 ? '#7a5238' : v < 2 || v > 13 ? '#8f6244' : u % 5 === 1 ? '#c99a6b' : '#b58458'),
  floor: (u, v) => (v % 5 === 4 || (u === (Math.floor(v / 5) * 6 + 2) % 16 && v % 5 < 4) ? '#8a5f42' : hash(u, v, 9) > 0.93 ? '#a97a55' : '#b58660'),
  rug: (u, v) => ((u + v) % 8 < 2 || (u - v + 16) % 8 < 2 ? '#e0a94f' : (u + v) % 8 === 5 && (u - v + 16) % 8 === 5 ? '#fdf9f0' : '#9c3b46'),
  wallTop: () => WALL_TOP,
  mat: (u, v) => (u < 2 || u > 13 || v < 3 || v > 12 ? '#8a5f42' : (u + v) % 2 ? '#5b7a52' : '#4a6844'),
  dirt: speckle('#4c7a46', '#416c3e', '#578850', 0.1, 8),
} satisfies Record<string, Ground>;

/** Banks are drawn on the far sides (north and west), which are the ones you can see in both views. */
export function water(frame: number, northBank: boolean, westBank: boolean): Ground {
  return (u, v) => {
    if ((northBank && v < 3) || (westBank && u < 3)) return '#5c7f54';
    if ((northBank && v < 4) || (westBank && u < 4)) return '#c9edea';
    const wave = (v * 3 + Math.floor(u / 5) * 7 + frame * 4) % 16;
    return wave === 0 && hash(Math.floor(u / 5), v) > 0.35 ? '#8fd6dc' : wave < 4 ? '#48a0bf' : '#4fabc8';
  };
}

/** Which (u, v) of the ground does this pixel of a diamond show? Undefined outside the tile. */
function diamond(px: number, py: number): [number, number] | undefined {
  const sx = (px + 0.5 - TILE) / TILE;
  const sy = (py + 0.5 - TILE / 2) / (TILE / 2);
  const u = (sx + sy) / 2 + 0.5;
  const v = (sy - sx) / 2 + 0.5;
  return u >= 0 && u < 1 && v >= 0 && v < 1 ? [Math.floor(u * TILE), Math.floor(v * TILE)] : undefined;
}

export function groundTile(view: View, ground: Ground): HTMLCanvasElement {
  if (view === 'topdown') return paint(TILE, TILE, ground);
  return paint(TILE * 2, TILE, (x, y) => {
    const uv = diamond(x, y);
    return uv && ground(...uv);
  });
}

export function shade(hex: string, factor: number): string {
  const channel = (i: number) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * factor));
  return `rgb(${channel(1)}, ${channel(3)}, ${channel(5)})`;
}

export interface Block {
  height: number;
  roof: (u: number, v: number) => string;
  /** `along` runs across the wall, `down` from the roof to the ground. */
  wall: (along: number, down: number) => string;
}

/** A tile with height. The ground centre is always 8px above the bottom edge, in both views. */
export function blockTile(view: View, { height, roof, wall }: Block): HTMLCanvasElement {
  if (view === 'topdown') {
    return paint(TILE, TILE + height, (x, y) => (y < TILE ? roof(x, y) : wall(x, y - TILE)));
  }
  return paint(TILE * 2, TILE + height, (x, y) => {
    const uv = diamond(x, y);
    if (uv) return roof(...uv);
    // Below the roof's lower edges: the south face on the left, the east face on the right (in shade).
    const edge = TILE / 2 + Math.floor((x < TILE ? x : TILE * 2 - 1 - x) / 2);
    const down = y - edge - 1;
    if (down < 0 || down >= height) return undefined;
    return x < TILE ? wall(x, down) : shadeCss(wall(TILE * 2 - 1 - x, down));
  });
}

const shadeCss = (colour: string): string => (colour.startsWith('#') ? shade(colour, 0.78) : colour);

const tiles = (base: string) => (u: number, v: number) =>
  v % 4 === 3 ? shade(base, 0.8) : (u + (Math.floor(v / 4) % 2) * 3) % 6 === 0 ? shade(base, 0.9) : base;

const BEAM = '#7a5238';

const DAYLIGHT = ['#cfeaf0', '#8fc4d6'] as const;
const UNLIT = ['#3d465e', '#2b3247'] as const;
const LAMPLIGHT = ['#ffe9a8', '#ffb84a'] as const;

function wallWith(height: number, plaster: string, feature: 'window' | 'door', glass: readonly [string, string] = DAYLIGHT) {
  return (along: number, down: number): string => {
    if (down < 2) return shade(plaster, 0.72);
    if (down >= height - 2) return '#8d8577';
    if (feature === 'door' && along >= 4 && along <= 11 && down >= height - 13) {
      if (along === 4 || along === 11 || down === height - 13) return BEAM;
      return along === 9 && down === height - 7 ? '#f7cf5e' : '#5c3a2c';
    }
    if (feature === 'window' && along >= 5 && along <= 10 && down >= 5 && down <= 10) {
      if (along === 5 || along === 10 || down === 5 || down === 10) return BEAM;
      return glass[along + down < 14 ? 0 : 1];
    }
    return along === 0 ? shade(plaster, 0.88) : plaster;
  };
}

/** Plaster above, wooden panels below. */
function room(along: number, down: number): string {
  if (down > 14) return down === 15 ? '#6b4631' : along % 4 === 0 ? '#7f573d' : '#96694a';
  return down < 2 ? '#c9b994' : '#e9dcc0';
}

/** Old limestone, with a bit of green in the cracks. */
const slab = (salt: number) => (u: number, v: number): string => {
  const n = hash(u, v, salt);
  return u === 0 || v === 0 ? '#e6dabb' : n > 0.95 ? '#8fa565' : n < 0.07 ? '#b8a987' : '#cfc19d';
};
const masonry = (height: number) => (along: number, down: number): string => {
  if (down === 0) return '#efe5c8';
  if (down > height - 2) return '#7d7156';
  const course = Math.floor(down / 4);
  if (down % 4 === 0 || (along + course * 4) % 8 === 0) return '#93866a';
  return hash(along, down, 43) > 0.93 ? '#7f9459' : hash(along >> 1, course, 44) > 0.6 ? '#bdae8a' : '#b0a17e';
};

/** Layers of rock, with a soft edge so a cliff doesn't look like a stack of crates. */
const rock = (salt: number): Block => ({
  height: 11,
  roof: (u, v) => {
    const n = hash(u >> 1, v >> 1, salt);
    return n < 0.12 ? '#5f5a66' : n > 0.93 ? '#8a8590' : n > 0.86 ? '#6d7a58' : '#736e7a';
  },
  wall: (along, down) => (down === 0 ? '#8a8590' : (down + Math.floor(hash(along >> 2, salt) * 3)) % 4 === 0 ? '#48434f' : hash(along, down, salt) > 0.9 ? '#66616d' : '#57525e'),
});

export const BLOCKS = {
  rock0: rock(21),
  rock1: rock(22),
  town: { height: 20, roof: tiles('#5f6a82'), wall: wallWith(20, '#cbc2b4', 'window', UNLIT) },
  townDoor: { height: 20, roof: tiles('#5f6a82'), wall: wallWith(20, '#cbc2b4', 'door') },
  warm: { height: 20, roof: tiles('#5f6a82'), wall: wallWith(20, '#d9cdb8', 'window', LAMPLIGHT) },
  warmDoor: { height: 20, roof: tiles('#5f6a82'), wall: wallWith(20, '#d9cdb8', 'door') },
  hall: { height: 34, roof: tiles('#46516b'), wall: wallWith(34, '#b5ac9d', 'window', UNLIT) },
  hallDoor: { height: 34, roof: tiles('#46516b'), wall: wallWith(34, '#b5ac9d', 'door') },
  hut: { height: 17, roof: tiles('#d3524a'), wall: wallWith(17, '#f3e6cc', 'window') },
  hutDoor: { height: 17, roof: tiles('#d3524a'), wall: wallWith(17, '#f3e6cc', 'door') },
  mill: { height: 28, roof: tiles('#4f6f9e'), wall: wallWith(28, '#d9d3c6', 'window') },
  millDoor: { height: 28, roof: tiles('#4f6f9e'), wall: wallWith(28, '#d9d3c6', 'door') },
  wall: { height: 22, roof: () => WALL_TOP, wall: room },
  // A corner seen from above: as tall as the wall beside it, but with no face to show.
  corner: { height: 22, roof: () => WALL_TOP, wall: () => WALL_TOP },
  // Crooked letters and a smudge. The smudge is a paw print, for anyone who goes back to look at it after the ending.
  advert: {
    height: 22,
    roof: () => WALL_TOP,
    wall: (along, down) => {
      if (along < 3 || along > 12 || down < 3 || down > 15) return room(along, down);
      if (along === 3 || along === 12 || down === 3 || down === 15) return '#d8cfbd';
      if ((along === 10 && down === 13) || (along === 11 && down === 12) || (along === 9 && down === 12)) return '#c9622a';
      const crooked = along % 3 === 0 ? 1 : 0;
      return [6, 9].includes(down - crooked) && along > 4 && along < 11 && along % 2 === 0 ? '#23263a' : '#fdf9f0';
    },
  },
  // A pale patch where something used to hang, narrow at the shoulders and wide at the hem.
  hook: {
    height: 22,
    roof: () => WALL_TOP,
    wall: (along, down) => {
      if ((along === 7 || along === 8) && (down === 3 || down === 4)) return '#5c3a2c';
      return down > 4 && down < 15 && Math.abs(along - 7.5) < 1.6 + (down - 4) * 0.35 ? '#f9f3e3' : room(along, down);
    },
  },
  table: {
    height: 9,
    roof: (u, v) => {
      const cup = (x: number, y: number) => (u - x) ** 2 + (v - y) ** 2;
      const nearest = Math.min(cup(4, 9), cup(11, 5));
      return nearest < 2 ? '#c9812e' : nearest < 6 ? '#fdf9f0' : v % 5 === 4 ? '#8a5f42' : '#a9764f';
    },
    wall: (along, down) => (down < 2 ? '#7a5238' : along < 2 || along > 13 ? '#6b4631' : '#3b2a24'),
  },
  stove: {
    height: 15,
    roof: (u, v) => ((u - 7.5) ** 2 + (v - 7.5) ** 2 < 12 ? '#8fa3b5' : (u - 7.5) ** 2 + (v - 7.5) ** 2 < 20 ? '#23263a' : '#3a3e4f'),
    wall: (along, down) => (along > 3 && along < 12 && down > 4 && down < 12 ? (down > 9 || (along + down) % 3 === 0 ? '#ffd75a' : '#f08a3a') : '#2f3240'),
  },
  ballads: {
    height: 21,
    roof: () => '#7a5238',
    wall: (along, down) => {
      if (along === 0 || along === 15 || down % 7 === 0 || down > 19) return '#7a5238';
      const book = along >> 1;
      const shelf = Math.floor(down / 7);
      // Not every ballad is the same length.
      if (down % 7 === 1 && hash(book, shelf, 31) > 0.5) return '#4b3226';
      const spine = ['#9c3b46', '#3f6b8c', '#5b7a52', '#c98a3a', '#7a5a8c'][Math.floor(hash(book, shelf, 32) * 5)]!;
      return along % 2 === 0 ? shade(spine, 0.72) : down % 7 === 3 ? '#f7cf5e' : spine;
    },
  },
  shelves: {
    height: 21,
    roof: () => '#7a5238',
    wall: (along, down) => (along % 5 === 0 || down % 5 === 0 || down > 19 ? '#7a5238' : '#4b3226'),
  },
  desk: {
    height: 10,
    roof: (u, v) => (u > 3 && u < 9 && v > 4 && v < 11 ? '#fdf9f0' : u === 12 && v < 9 ? '#d3423a' : '#9a6a47'),
    wall: (along, down) => {
      if (along % 5 === 0 || down < 2 || down > 8) return '#6b4631';
      const second = along > 5 && along < 10;
      return second ? (down < 5 ? '#2c1f1a' : '#ee8a3c') : down === 5 && along % 5 === 2 ? '#f7cf5e' : '#8f6244';
    },
  },
  // A stepped pyramid: three storeys, a staircase, and a small house on top. The Hero has already been told not to climb it.
  terrace1: { height: 9, roof: slab(41), wall: masonry(9) },
  terrace2: { height: 18, roof: slab(42), wall: masonry(18) },
  temple: {
    height: 32,
    roof: (u, v) => (u < 2 || u > 13 || v < 2 || v > 13 ? '#b5563f' : (u + v) % 4 === 0 ? '#c9b894' : '#dccfae'),
    wall: (along, down) => {
      if (down < 4) return along % 4 === 1 && down === 2 ? '#e8c25a' : '#b5563f';
      if (down < 15 && along > 4 && along < 11) return along === 5 || along === 10 || down === 4 ? '#8d7f62' : '#2b2a35';
      return masonry(32)(along, down);
    },
  },
  stairs: {
    height: 9,
    roof: (u, v) => (u < 3 || u > 12 ? slab(41)(u, v) : v % 4 === 3 ? '#8d7f62' : v % 4 === 0 ? '#efe5c8' : '#d6c8a5'),
    wall: (along, down) => (along < 3 || along > 12 ? masonry(9)(along, down) : down % 3 === 2 ? '#8d7f62' : down % 3 === 0 ? '#efe5c8' : '#d6c8a5'),
  },
  gate: {
    height: 13,
    roof: (_u, v) => (v < 6 || v > 9 ? '#8f6244' : '#a9764f'),
    wall: (along, down) => (down === 3 || down === 9 ? '#5c3a2c' : along % 5 === 0 ? '#7a5238' : '#b58458'),
  },
} satisfies Record<string, Block>;

/** Trees are flat cut-outs that always face the camera ("billboards"), so one image works in both views. */
export function tree(variant: number): HTMLCanvasElement {
  const [edgeOf, light, mid, dark] = variant < 2 ? ['#214a3c', '#7dc06a', '#59a35a', '#3b8250'] : ['#5a3020', '#f0b85a', '#d98a3a', '#b5622c'];
  const blobs = variant % 2 === 0 ? [[10, 9, 8], [6, 14, 6], [14, 14, 6]] : [[10, 7, 6], [10, 12, 8], [10, 17, 8]];
  const lit = (x: number, y: number) => blobs.some(([bx, by, r]) => (x - bx! + 2) ** 2 + (y - by! + 3) ** 2 < (r! - 2.5) ** 2);
  const inside = (x: number, y: number) => blobs.some(([bx, by, r]) => (x - bx!) ** 2 + (y - by!) ** 2 < r! ** 2);
  return paint(20, 28, (x, y) => {
    if (inside(x, y)) {
      const edge = !inside(x + 1, y) || !inside(x - 1, y) || !inside(x, y + 1) || !inside(x, y - 1);
      if (edge) return edgeOf;
      if (lit(x, y)) return hash(x, y, variant) > 0.8 ? light : mid;
      return hash(x, y, variant + 9) > 0.86 ? mid : dark;
    }
    if (y > 18 && y < 27 && x >= 8 && x <= 11) return x === 8 || x === 11 ? '#4b3226' : '#7a5238';
    return undefined;
  });
}

/** Tufts are drawn in front of your feet, which is what makes you look like you are *in* the grass. */
export type Tuft = 'tall' | 'reeds' | 'wheat';
const TUFTS: Record<Tuft, readonly [dark: string, light: string, tip: string]> = {
  tall: ['#3f7d3f', '#6fb556', '#a6dc78'],
  reeds: ['#5f8146', '#a8c070', '#8a5a3a'],
  wheat: ['#9a7430', '#d9b04e', '#fbe7a4'],
};

export function tuft(kind: Tuft): HTMLCanvasElement {
  const [dark, light, tip] = TUFTS[kind];
  const blades = [[1, 3], [3, 0], [5, 2], [7, 1], [9, 4]] as const;
  return paint(11, 10, (x, y) => {
    for (const [bx, top] of blades) {
      if (y < top) continue;
      if (x === bx) return y <= top + (kind === 'tall' ? 1 : kind === 'reeds' ? 2 : 3) ? tip : light;
      if (x === bx + 1 && y > top + 2) return dark;
    }
    return undefined;
  });
}

export function wheel(): HTMLCanvasElement {
  const c = 13.5;
  return paint(28, 28, (x, y) => {
    const dx = x - c;
    const dy = y - c;
    const r = Math.hypot(dx, dy);
    if (r > 13.8) return undefined;
    const angle = ((Math.atan2(dy, dx) / Math.PI) * 4 + 8) % 1;
    const spoke = Math.min(angle, 1 - angle) * r * 0.78 < 1;
    if (r > 12.6) return spoke ? '#5c3a2c' : undefined;
    if (r > 9.5) return r > 11.6 || r < 10.4 ? '#5c3a2c' : '#a9764f';
    if (r < 2.6) return '#5c3a2c';
    return spoke ? '#8f6244' : undefined;
  });
}
