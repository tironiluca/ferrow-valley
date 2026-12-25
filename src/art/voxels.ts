import { TILE, type View } from '../core/projection.ts';
import { blend, hills, int, shaded, snow, times } from './colour.ts';

/*
 * Buildings, described once and seen from two sides. A model answers one question: "is there anything at this point in space, and what?"
 * For every pixel of the picture we walk along the line of sight, from the sky down to the ground, until the answer is yes.
 * That is all there is to it. Roofs that stick out, windows that go in and stairs that go up need no extra code.
 */

/** Pixels of art per unit of the map. The rules and the camera still think a tile is 16 wide; the pictures have 32. */
export const ART = 2;
/** One tile, in pixels of art. Models use these too, in all three directions. */
export const T = TILE * ART;

export type Face = 'top' | 'south' | 'east';
export interface Model {
  /** The ground it stands on, in tiles. */
  size: readonly [wide: number, deep: number];
  /** Nothing is higher than this. */
  high: number;
  /** How far it sticks out over its tiles. */
  margin: number;
  /** What it is made of here. 0 is air. x goes east, y goes south, z goes up. */
  solid: (x: number, y: number, z: number) => number;
  paint: (what: number, x: number, y: number, z: number, face: Face) => number;
  /** These bring their own light: roofs, fire, lamps. */
  bright?: ReadonlySet<number>;
  /** More of the same stands right next to it, so it gets no outline of its own. */
  joins?: boolean;
}
export interface Shot {
  width: number;
  height: number;
  pixels: Uint32Array;
  /** The middle of its north-west tile, on the ground. */
  anchor: { x: number; y: number };
}

/** The sun is in the top left, so whatever faces east is in the shade. */
const LIGHT: Record<View, Record<Face, number>> = {
  topdown: { top: 1, south: 0.9, east: 0.7 },
  iso: { top: 1.02, south: 0.92, east: 0.68 },
};
const LINE = int('#241c2e');

/** `snowy`: it lies wherever nothing is above it, except where it would slide off. */
export function shoot({ size: [wide, deep], high, margin, solid, paint, bright, joins }: Model, view: View, snowy = false): Shot {
  const [W, D] = [wide * T, deep * T];
  const iso = view === 'iso';
  const width = iso ? W + D + 4 * margin : W + 2 * margin;
  const height = (iso ? (W + D) / 2 + 2 * margin : D + 2 * margin) + high;
  const [ox, oy] = iso ? [D + 2 * margin, high + margin] : [margin, high + margin];
  const pixels = new Uint32Array(width * height);
  /** How close to the camera each pixel is. A jump means one thing ends in front of another, and that is where lines go. */
  const near = new Float32Array(width * height).fill(-1e4);
  const flat = new Uint8Array(width * height);

  const white = (x: number, y: number, z: number): boolean => {
    if (hills(x, y, 6, 143) > 0.8 || solid(x, y + 3, Math.max(0, z - 5)) === 0 || solid(x + 3, y, Math.max(0, z - 5)) === 0) return false;
    for (let up = z + 2; up <= high; up += 3) if (solid(x, y, up) !== 0) return false;
    return true;
  };

  for (let sy = 0; sy < height; sy++) {
    for (let sx = 0; sx < width; sx++) {
      const across = iso ? (sx + 0.5 - ox) / 2 : sx - ox;
      const down = sy - oy;
      // Only the part of the line that is above the building's own ground.
      const reach = iso ? Math.min(W + margin - across, D + margin + across) - down : D + margin - down;
      const from = iso ? Math.max(-margin - across, -margin + across) - down : -margin - down;
      for (let z = Math.min(high, Math.ceil(reach)); z >= Math.max(0, Math.floor(from)); z--) {
        const x = Math.floor(iso ? down + z + across : across);
        const y = Math.floor(iso ? down + z - across : down + z);
        const what = solid(x, y, z);
        if (what === 0) continue;
        const face: Face = solid(x, y, z + 1) === 0 ? 'top' : !iso || solid(x, y + 1, z) === 0 ? 'south' : 'east';
        const at = sy * width + sx;
        const lit = bright?.has(what);
        // A slope is a lot of small steps, and it lies on the front of those as well.
        const covered = snowy && z > 0 && (face === 'top' || solid(x, y, z + 2) === 0) && white(x, y, z);
        const colour = covered ? snow(x, y + z * 0.4, -0.06) : paint(what, x, y, z, face);
        // Everything gets a little darker near the ground.
        pixels[at] = lit ? colour : times(z < 4 && face !== 'top' ? shaded(colour, 0.3 - z * 0.07) : colour, LIGHT[view][face]);
        near[at] = (iso ? x + y : y) + z;
        flat[at] = lit ? 1 : 0;
        break;
      }
    }
  }

  const drawn = pixels.slice();
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = y * width + x;
      if (pixels[at] === 0) continue;
      const jump = (other: number, outside: boolean) => (outside ? 1e4 : near[at]! - near[other]!);
      const most = Math.max(jump(at - 1, x === 0), jump(at + 1, x === width - 1), jump(at - width, y === 0), jump(at + width, y === height - 1));
      if (joins) continue;
      if (most > 5e3) drawn[at] = blend(pixels[at]!, LINE, 0.72);
      else if (most > 9) drawn[at] = blend(pixels[at]!, LINE, 0.42);
      // The edge towards the light catches some of it.
      else if (!flat[at] && y > 0 && near[at - width]! < near[at]! - 1.9 && near[at - width]! > near[at]! - 9) drawn[at] = times(pixels[at]!, 1.1);
    }
  }
  return { width, height, pixels: drawn, anchor: { x: ox + (iso ? 0 : T / 2), y: oy + T / 2 } };
}
