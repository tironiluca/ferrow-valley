import type { Maneuver } from '../core/maneuvers.ts';
import type { Way } from '../core/types.ts';
import { ELEMENT_SIGNS } from '../ui/signs.ts';

/*
 * What somebody is up to, on a small board next to them. Every board has a shape of its own and dark lines on something light, so it works
 * without any colour, without any sound, and when nothing moves. The words are on the card.
 */

/** Attack and Spirit, sixteen by sixteen: a sword and a star. */
export const WAY_SIGNS: Record<Way, string> = {
  body: 'M13 0h3v3L8 11l2 2-1.500 1.500L6 12l-3.500 3.500-2-2L4 10 1.500 7.500 3 6l2 2z',
  spirit: 'M8 0l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',
};
/** Two arrows, and both of them are pointing at you. */
const RUSH = 'M9 1L2 8l7 7v-4L6 8l3-3zM16 1L9 8l7 7v-4l-3-3 3-3z';

const SIZE = 96;
const INK = '#231a33';
const PAPER = '#fff3d6';

export type Omen = { shape: 'burst' | 'shield' | 'bubble'; sign: string; crossed?: boolean; asks?: boolean };

/** Nothing to see means nothing to warn you about. */
export function omenOf(maneuver: Maneuver | undefined): Omen | undefined {
  if (maneuver?.kind === 'charge' && maneuver.ready) return { shape: 'burst', sign: RUSH };
  if (maneuver?.kind === 'guard') return { shape: 'shield', sign: WAY_SIGNS[maneuver.closed], crossed: true };
  if (maneuver?.kind === 'riddle' && maneuver.shows) return { shape: 'bubble', sign: ELEMENT_SIGNS[maneuver.shows], asks: true };
  return undefined;
}

const outline = (shape: Omen['shape']): Path2D => {
  const path = new Path2D();
  if (shape === 'shield') path.addPath(new Path2D('M8 8h80v42c0 22-22 34-40 42C30 84 8 72 8 50z'));
  else if (shape === 'bubble') path.addPath(new Path2D('M48 6c24 0 42 14 42 33S72 72 48 72c-3 0-6 0-9-.6L22 90l3-23C13 61 6 51 6 39 6 20 24 6 48 6z'));
  else {
    for (let i = 0; i < 24; i++) {
      const [far, turn] = [i % 2 ? 34 : 46, (i / 24) * Math.PI * 2];
      path[i ? 'lineTo' : 'moveTo'](48 + Math.cos(turn) * far, 48 + Math.sin(turn) * far);
    }
    path.closePath();
  }
  return path;
};

export function paintOmen({ shape, sign, crossed, asks }: Omen): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d')!;
  const board = outline(shape);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 9;
  ctx.strokeStyle = INK;
  ctx.stroke(board);
  ctx.fillStyle = PAPER;
  ctx.fill(board);
  // Everything on a board is sixteen by sixteen. With a question mark after it, it moves over.
  const [left, top, scale] = asks ? [18, 21, 2.2] : crossed ? [20, 15, 3.5] : [30, 30, 2.2];
  ctx.save();
  ctx.translate(left, top);
  ctx.scale(scale, scale);
  ctx.fillStyle = INK;
  ctx.fill(new Path2D(sign));
  ctx.restore();
  if (asks) {
    ctx.fillStyle = INK;
    ctx.font = '900 40px sans-serif';
    ctx.fillText('?', 58, 54);
  }
  if (crossed) {
    // Thin enough to see what it is that doesn't get in.
    const bar = new Path2D('M18 18L78 72');
    for (const [width, colour] of [[12, PAPER], [6, '#a5202c']] as const) {
      ctx.lineWidth = width;
      ctx.strokeStyle = colour;
      ctx.stroke(bar);
    }
  }
  return canvas;
}
