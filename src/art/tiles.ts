import { TILE, type View } from '../core/projection.ts';

/*
 * Ground is a function: (u, v) inside the tile -> colour. Each view samples the same function,
 * so one description gives both a square top-down tile and an isometric diamond.
 */

type Paint = (x: number, y: number) => string | undefined;
export type Ground = (u: number, v: number) => string;

export function paint(width: number, height: number, colour: Paint): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const c = colour(x, y);
      if (!c) continue;
      ctx.fillStyle = c;
      ctx.fillRect(x, y, 1, 1);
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
const FLOWERS = [[3, 4, '#fdf9f0'], [11, 3, '#f7cf5e'], [7, 10, '#f2a0a0'], [13, 12, '#fdf9f0'], [2, 13, '#f7cf5e']] as const;

export const GROUNDS = {
  grass0: grass(1),
  grass1: grass(2),
  grass2: grass(3),
  flowers: (u, v) => FLOWERS.find(([x, y]) => Math.abs(x - u) + Math.abs(y - v) <= 1)?.[2] ?? grass(4)(u, v),
  tall: speckle('#5a9a4c', '#4c8a44', '#6cab53', 0.16, 5),
  reeds: speckle('#8fb068', '#7a9c5c', '#a5c27a', 0.16, 6),
  path: speckle('#e2c48d', '#d2b07a', '#eed6a6', 0.08, 7),
  bridge: (u, v) => (u % 5 === 0 ? '#7a5238' : v < 2 || v > 13 ? '#8f6244' : u % 5 === 1 ? '#c99a6b' : '#b58458'),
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

function wallWith(height: number, plaster: string, feature: 'window' | 'door') {
  return (along: number, down: number): string => {
    if (down < 2) return shade(plaster, 0.72);
    if (down >= height - 2) return '#8d8577';
    if (feature === 'door' && along >= 4 && along <= 11 && down >= height - 13) {
      if (along === 4 || along === 11 || down === height - 13) return BEAM;
      return along === 9 && down === height - 7 ? '#f7cf5e' : '#5c3a2c';
    }
    if (feature === 'window' && along >= 5 && along <= 10 && down >= 5 && down <= 10) {
      if (along === 5 || along === 10 || down === 5 || down === 10) return BEAM;
      return along + down < 14 ? '#cfeaf0' : '#8fc4d6';
    }
    return along === 0 ? shade(plaster, 0.88) : plaster;
  };
}

export const BLOCKS = {
  hut: { height: 17, roof: tiles('#d3524a'), wall: wallWith(17, '#f3e6cc', 'window') },
  hutDoor: { height: 17, roof: tiles('#d3524a'), wall: wallWith(17, '#f3e6cc', 'door') },
  mill: { height: 28, roof: tiles('#4f6f9e'), wall: wallWith(28, '#d9d3c6', 'window') },
  millDoor: { height: 28, roof: tiles('#4f6f9e'), wall: wallWith(28, '#d9d3c6', 'door') },
  gate: {
    height: 13,
    roof: (_u, v) => (v < 6 || v > 9 ? '#8f6244' : '#a9764f'),
    wall: (along, down) => (down === 3 || down === 9 ? '#5c3a2c' : along % 5 === 0 ? '#7a5238' : '#b58458'),
  },
} satisfies Record<string, Block>;

/** Trees are flat cut-outs that always face the camera ("billboards"), so one image works in both views. */
export function tree(variant: number): HTMLCanvasElement {
  const blobs = variant === 0 ? [[10, 9, 8], [6, 14, 6], [14, 14, 6]] : [[10, 7, 6], [10, 12, 8], [10, 17, 8]];
  const lit = (x: number, y: number) => blobs.some(([bx, by, r]) => (x - bx! + 2) ** 2 + (y - by! + 3) ** 2 < (r! - 2.5) ** 2);
  const inside = (x: number, y: number) => blobs.some(([bx, by, r]) => (x - bx!) ** 2 + (y - by!) ** 2 < r! ** 2);
  return paint(20, 28, (x, y) => {
    if (inside(x, y)) {
      const edge = !inside(x + 1, y) || !inside(x - 1, y) || !inside(x, y + 1) || !inside(x, y - 1);
      if (edge) return '#214a3c';
      if (lit(x, y)) return hash(x, y, variant) > 0.8 ? '#7dc06a' : '#59a35a';
      return hash(x, y, variant + 9) > 0.86 ? '#59a35a' : '#3b8250';
    }
    if (y > 18 && y < 27 && x >= 8 && x <= 11) return x === 8 || x === 11 ? '#4b3226' : '#7a5238';
    return undefined;
  });
}

/** Tufts are drawn in front of your feet, which is what makes you look like you are *in* the grass. */
export function tuft(kind: 'tall' | 'reeds'): HTMLCanvasElement {
  const [dark, light, tip] = kind === 'tall' ? ['#3f7d3f', '#6fb556', '#a6dc78'] : ['#5f8146', '#a8c070', '#8a5a3a'];
  const blades = [[1, 3], [3, 0], [5, 2], [7, 1], [9, 4]] as const;
  return paint(11, 10, (x, y) => {
    for (const [bx, top] of blades) {
      if (y < top) continue;
      if (x === bx) return y <= top + (kind === 'reeds' ? 2 : 1) ? tip : light;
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
