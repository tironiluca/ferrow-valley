import { grain, hash, hills, int, times } from './colour.ts';
import { T, type Model } from './voxels.ts';

/*
 * One boat, seen twice: on trestles, where it has been for nine years, and on the water. And the next one, which is only an idea so far.
 */

const LONG = 3 * T;
const MIDDLE = LONG / 2;
const HULL = 1, RAIL = 2, SEAT = 3, COVER = 4, WOOD = 5, STRIPE = 6, INSIDE = 7;
const VARNISH = int('#b8703a');

/** The hull, from the keel up: pointed at both ends, and it lifts its nose a little. Zero is the lowest plank, and `floor` is where you put your feet. */
function hull(x: number, y: number, z: number, floor = 3): number {
  const along = (x + 0.5 - MIDDLE) / 45;
  if (Math.abs(along) >= 1) return 0;
  const lift = Math.abs(along) ** 3 * 9;
  const h = z - lift;
  if (h < 0 || h >= 17) return 0;
  const wide = 14.5 * (1 - Math.abs(along) ** 2.4) * (0.62 + Math.min(1, h / 11) * 0.38);
  const off = Math.abs(y + 0.5 - T / 2);
  if (off > wide) return 0;
  if (off > wide - 2 || h < 2) return h > 14.5 ? RAIL : h > 10.5 && h < 13 ? STRIPE : HULL;
  // Two seats, and only one of them has ever been sat on.
  if (h > 8 && h < 11 && Math.abs(x - MIDDLE + 17) < 5) return SEAT;
  if (h > 8 && h < 12 && Math.abs(x - MIDDLE - 17) < 6) return COVER;
  return h < floor ? INSIDE : 0;
}
const paintBoat = (what: number, x: number, y: number, z: number, top: boolean): number => {
  switch (what) {
    case RAIL: return times(int('#f0dcae'), top ? 1.04 : 0.88);
    case STRIPE: return times(int('#3f8590'), 0.94 + grain(x, z) * 0.1);
    case SEAT: return times(int('#c99a63'), 0.86 + hills(x * 3, y, 8, 402) * 0.2);
    // Blue cloth, tied down at the corners.
    case COVER: return times(int('#8fb4d8'), 0.86 + hills(x, y, 7, 403) * 0.24);
    case INSIDE: return times(int('#8a5a36'), 0.8 + (y % 4 === 0 ? -0.14 : 0) + grain(x >> 2, y) * 0.12);
    case WOOD: return times(int('#8d6a4a'), 0.84 + hash(x >> 1, z >> 2, 404) * 0.22);
    // Nine coats. You can see yourself in it, if you want to.
    default: return times(VARNISH, (top ? 1.12 : 0.9) * (z % 4 === 0 ? 0.76 : 1) + hills(x * 0.6, z * 3, 9, 401) * 0.16);
  }
};

const TRESTLE = 9;
const legs = (x: number, y: number, z: number): boolean =>
  [22, LONG - 23].some((at) => Math.abs(x - at) < 3 && y > 3 && y < 28 && (z >= TRESTLE - 3 || Math.abs(y - 6) < 2 || Math.abs(y - 25) < 2));

export const boatDry: Model = {
  size: [3, 1], high: 40, margin: 4,
  solid: (x, y, z) => (z < TRESTLE ? (legs(x, y, z) ? WOOD : 0) : hull(x, y, z - TRESTLE)),
  paint: (what, x, y, z, face) => paintBoat(what, x, y, z - TRESTLE, face === 'top'),
};
/** Four planks deeper, and a rope to the slip, because she has thought of that, too. */
const DEPTH = 4;
export const boatAfloat: Model = {
  size: [3, 1], high: 26, margin: 6,
  solid: (x, y, z) => (Math.abs(x - MIDDLE + 24) < 1.2 && y < 4 && z < 13 && Math.abs(z - (12 - (3 - y) * 1.4)) < 1.6 ? COVER : hull(x, y, z + DEPTH, DEPTH + 2)),
  paint: (what, x, y, z, face) => (what === COVER && y < 4 ? int('#e6d3a6') : paintBoat(what, x, y, z + DEPTH, face === 'top')),
};

/** A long piece of wood, and the first ribs. */
export const keel: Model = {
  size: [3, 1], high: 34, margin: 2,
  solid: (x, y, z) => {
    if (z < TRESTLE) return legs(x, y, z) ? WOOD : 0;
    const along = Math.abs(x + 0.5 - MIDDLE);
    const [off, h] = [Math.abs(y + 0.5 - T / 2), z - TRESTLE];
    if (along < 44 && off < 2 && h < 4 + Math.max(0, along - 34)) return HULL;
    // Ribs, on one half of it. The other half is for tomorrow.
    if (x < 14 || x > 56 || x % 9 > 2) return 0;
    const bow = 4 + Math.sqrt(Math.max(0, h)) * 2.6;
    return h < 17 && Math.abs(off - bow) < 1.6 ? SEAT : 0;
  },
  paint: (what, x, y, z, face) => (what === HULL ? times(int('#c08a55'), (face === 'top' ? 1.1 : 0.9) + grain(x >> 2, z) * 0.1) : paintBoat(what, x, y, z, face === 'top')),
};

/** For whatever is standing in the shed when its front is open. */
export const inTheShed = { hull, paintBoat };
