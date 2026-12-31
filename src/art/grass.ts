import type { Season } from '../data/map.ts';
import { hash } from './colour.ts';
import type { Tuft } from './figures.ts';

/*
 * Whatever you wade through. A clump is a handful of blades in three layers: dark ones at the back, light ones in front, and each of them wide at the foot,
 * pointed at the tip, and bent by its own weight. Where a patch ends, the clumps are lower and lean outwards, so that no meadow ends in a straight line.
 *
 * Sizes are in the pixels of the ground, like everything else that stands on it. It is painted finer than that, like everybody who walks through it.
 */

export const CLUMP = { width: 54, height: 42, foot: 37 } as const;
/** How many different ones there are, and how many for the edge of a patch. */
export const FULL = 6;
export const FRINGE = 4;
export const GRASS_FINER = 3;

export interface Blade {
  /** 0 is at the back. */
  layer: 0 | 1 | 2;
  foot: number;
  /** How far the tip is to the side of the foot. */
  bend: number;
  tall: number;
  wide: number;
  /** What it carries: a cattail, an ear, or a plume. */
  head?: true;
}

const COUNTS: Record<Tuft, readonly [number, number, number]> = { tall: [8, 8, 6], reeds: [5, 5, 4], wheat: [6, 6, 5] };
const HEIGHT: Record<Tuft, number> = { tall: 21, reeds: 25, wheat: 23 };
const WIDTH: Record<Tuft, number> = { tall: 3.1, reeds: 2.5, wheat: 1.5 };

/** From the back to the front, and within a layer from the outside to the middle. */
export function clump(kind: Tuft, variant: number, fringe: boolean): Blade[] {
  const salt = variant * 13 + (fringe ? 7 : 0) + { tall: 0, reeds: 300, wheat: 600 }[kind];
  return COUNTS[kind].flatMap((full, layer) => {
    const count = fringe ? Math.ceil(full * 0.7) : full;
    return Array.from({ length: count }, (_, i): Blade => {
      const luck = (n: number) => hash(i + layer * 20, salt, 400 + n);
      const aside = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      const share = [1, 0.86, 0.62][layer]! * (0.78 + luck(1) * 0.34) * (1 - Math.abs(aside) * 0.22) * (fringe ? 0.62 : 1);
      return {
        layer: layer as Blade['layer'],
        foot: aside * (10.5 - layer) + (luck(2) - 0.5) * 3,
        bend: aside * (fringe ? 6.5 : 4.5) + (luck(3) - 0.5) * (kind === 'tall' ? 8 : 5),
        tall: HEIGHT[kind] * share,
        wide: WIDTH[kind] * (0.8 + luck(4) * 0.4),
        ...((kind === 'wheat' ? luck(5) > 0.25 : layer < 2 && !fringe && luck(5) > (kind === 'reeds' ? 0.45 : 0.86)) && { head: true as const }),
      };
    }).sort((a, b) => Math.abs(b.foot) - Math.abs(a.foot));
  });
}

interface Paint {
  root: string;
  /** One for each layer. */
  body: readonly [string, string, string];
  tip: string;
  head: string;
}
const DRIED: Paint = { root: '#6b6a58', body: ['#8a866a', '#aaa37f', '#cbc3a0'], tip: '#ffffff', head: '#8d6f56' };
export const PAINTS: Record<Tuft, Record<Season, Paint>> = {
  tall: {
    summer: { root: '#2b6236', body: ['#397a3e', '#539947', '#76b654'], tip: '#bfe283', head: '#d8d08c' },
    spring: { root: '#33713a', body: ['#458c43', '#64ac4d', '#8bca5d'], tip: '#d3ee96', head: '#f6d3dc' },
    autumn: { root: '#4d5128', body: ['#6a6a2e', '#8d8038', '#b39a45'], tip: '#ecd384', head: '#b0603a' },
    winter: DRIED,
  },
  reeds: {
    summer: { root: '#425c36', body: ['#5c7a45', '#7c9a51', '#a2b867'], tip: '#d3dc92', head: '#7c4a2e' },
    spring: { root: '#46683a', body: ['#628a4a', '#84aa56', '#aac96d'], tip: '#dcea9c', head: '#8a5a38' },
    autumn: { root: '#5a5230', body: ['#7c703c', '#a08f4a', '#c2ad5e'], tip: '#ead693', head: '#6e3f28' },
    winter: DRIED,
  },
  wheat: {
    summer: { root: '#8a6428', body: ['#a97c30', '#cb9d40', '#e6bd58'], tip: '#fbe4a0', head: '#eec566' },
    spring: { root: '#5f7a34', body: ['#7a963e', '#9db24c', '#c2cc62'], tip: '#eeeca0', head: '#d9d479' },
    autumn: { root: '#7d5726', body: ['#9b6d2e', '#bf8c3b', '#dcac50'], tip: '#f6d991', head: '#e2b45a' },
    winter: { ...DRIED, head: '#c9b98a' },
  },
};

/** One blade, from the ground to the tip. The light comes from the left, as it does for everybody else. */
function paintBlade(ctx: CanvasRenderingContext2D, { layer, foot, bend, tall, wide, head }: Blade, kind: Tuft, { root, body, tip, head: crown }: Paint): void {
  const half = wide / 2;
  const [tx, ty] = [foot + bend, -tall];
  const [cx, cy] = [foot + bend * 0.18, -tall * 0.62];
  const colour = ctx.createLinearGradient(0, 0, 0, ty);
  colour.addColorStop(0, root);
  colour.addColorStop(0.34, body[layer]);
  colour.addColorStop(0.8, body[layer]);
  colour.addColorStop(1, layer === 0 ? body[1] : tip);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(foot - half, 0);
  ctx.quadraticCurveTo(cx - half, cy, tx, ty);
  ctx.quadraticCurveTo(cx + half, cy, foot + half, 0);
  ctx.fill();
  if (layer > 0 && kind !== 'wheat') {
    ctx.strokeStyle = `${tip}${layer === 2 ? '9a' : '55'}`;
    ctx.lineWidth = 0.45;
    ctx.beginPath();
    ctx.moveTo(foot - half * 0.5, -tall * 0.22);
    ctx.quadraticCurveTo(cx - half * 0.7, cy, tx, ty);
    ctx.stroke();
  }
  if (!head) return;
  // Along the end of the blade, and in the direction in which it is falling.
  const [dx, dy] = [tx - cx, ty - cy];
  const long = Math.hypot(dx, dy);
  const along = (s: number): readonly [number, number] => [tx - (dx / long) * s, ty - (dy / long) * s];
  const tilt = Math.atan2(dy, dx);
  const grain = (s: number, side: number, rx: number, ry: number, fill: string) => {
    const [x, y] = along(s);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x - Math.sin(tilt) * side, y + Math.cos(tilt) * side, rx, ry, tilt + side * 0.3, 0, Math.PI * 2);
    ctx.fill();
  };
  if (kind === 'reeds') {
    grain(4.4, 0, 3.6, 1.5, crown);
    grain(4.7, -0.5, 2.7, 0.5, '#ffffff40');
  } else if (kind === 'wheat') {
    for (let s = 7; s >= 0; s -= 1.75) for (const side of [1, -1]) grain(s, side * 1.05, 1.35, 0.85, side < 0 ? tip : crown);
  } else {
    for (let s = 5; s >= 0; s -= 1.4) grain(s, ((s * 5) % 3) - 1, 1, 0.7, crown);
  }
}

/** All the clumps of one kind on one sheet, first the full ones and then the ones for the edge. A meadow is only one texture that way. */
export function paintGrass(kind: Tuft, season: Season): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [CLUMP.width * (FULL + FRINGE) * GRASS_FINER, CLUMP.height * GRASS_FINER];
  const ctx = canvas.getContext('2d')!;
  const paint = PAINTS[kind][season];
  for (let i = 0; i < FULL + FRINGE; i++) {
    const fringe = i >= FULL;
    ctx.setTransform(GRASS_FINER, 0, 0, GRASS_FINER, (i + 0.5) * CLUMP.width * GRASS_FINER, CLUMP.foot * GRASS_FINER);
    // Where it comes out of the ground it is dark, and that is what ties it to whatever is underneath.
    ctx.save();
    ctx.scale(1, 0.3);
    const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, fringe ? 13 : 16);
    shade.addColorStop(0, `${paint.root}${season === 'winter' ? '66' : 'a6'}`);
    shade.addColorStop(1, `${paint.root}00`);
    ctx.fillStyle = shade;
    ctx.fillRect(-17, -17, 34, 34);
    ctx.restore();
    const blades = clump(kind, fringe ? i - FULL : i, fringe);
    for (const blade of blades) paintBlade(ctx, blade, kind, paint);
    if (season !== 'winter') continue;
    // It has snowed on it, too. Most of it has slid down.
    ctx.fillStyle = '#f4f7fb';
    for (let k = 0; k < (fringe ? 3 : 4); k++) {
      ctx.beginPath();
      ctx.ellipse((k - 1.5) * 6 + hash(k, i, 431) * 3, 0.6 + hash(k, i, 432), 3.6 + hash(k, i, 433) * 1.6, 1.7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return canvas;
}
