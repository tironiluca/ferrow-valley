/*
 * Colours as whole numbers (0xAABBGGRR, the way ImageData stores them) and the noise that everything outdoors is made of.
 * No canvas in here, so the tests can use it too.
 */

import type { ElementId } from '../core/types.ts';

/** One colour per element, for the menus and for the light that flies around in a fight. Bright, because both are dark behind it. */
export const ELEMENT_COLOURS: Record<ElementId, string> = {
  plain: '#d9dce8',
  ember: '#ff8748',
  moss: '#86d672',
  tide: '#58bdf5',
  gale: '#a9f0dc',
  stone: '#d9a873',
  iron: '#9fb4d0',
  dusk: '#b08cf5',
  lore: '#f7d560',
  brew: '#f08fb8',
};

/** Stable pseudo-random 0..1 for a position, so everything is random but identical on every load. */
export function hash(x: number, y: number, salt = 0): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

const SIDE = 64;
const LATTICE = Float32Array.from({ length: SIDE * SIDE }, (_, i) => hash(i % SIDE, Math.floor(i / SIDE), 90));
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Random numbers in a grid, and smooth hills in between. Slow changes over a meadow are what hides the tiles. */
export function hills(x: number, y: number, size: number, salt = 0): number {
  const fx = x / size + salt * 7.31;
  const fy = y / size + salt * 3.77;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const sx = smooth(fx - x0);
  const [row, next] = [(y0 & (SIDE - 1)) * SIDE, ((y0 + 1) & (SIDE - 1)) * SIDE];
  const [left, right] = [x0 & (SIDE - 1), (x0 + 1) & (SIDE - 1)];
  const top = LATTICE[row + left]! + (LATTICE[row + right]! - LATTICE[row + left]!) * sx;
  const bottom = LATTICE[next + left]! + (LATTICE[next + right]! - LATTICE[next + left]!) * sx;
  return top + (bottom - top) * smooth(fy - y0);
}
/** One random number per pixel, looked up instead of worked out. It repeats, but so far apart that nobody has noticed. */
export const grain = (x: number, y: number, salt = 0): number => LATTICE[((y * 7 + (x >> 6) + salt * 11) & (SIDE - 1)) * SIDE + ((x + y * 13 + salt * 29) & (SIDE - 1))]!;

/** Whole numbers for hex colours. Each one is worked out once. */
const known = new Map<string, number>();
export function int(hex: string): number {
  let found = known.get(hex);
  if (found === undefined) {
    const at = (i: number) => parseInt(hex.slice(i, i + 2), 16);
    known.set(hex, (found = (((hex.length > 7 ? at(7) : 255) << 24) | (at(5) << 16) | (at(3) << 8) | at(1)) >>> 0));
  }
  return found;
}
export const palette = (...hexes: string[]): readonly number[] => hexes.map(int);
export const tone = (tones: readonly number[], value: number): number => tones[Math.max(0, Math.min(tones.length - 1, Math.floor(value * tones.length)))]!;

export function times(colour: number, factor: number): number {
  const red = Math.min(255, (colour & 255) * factor);
  const green = Math.min(255, ((colour >>> 8) & 255) * factor);
  const blue = Math.min(255, ((colour >>> 16) & 255) * factor);
  return ((colour & 0xff000000) | (blue << 16) | (green << 8) | red) >>> 0;
}
export function blend(a: number, b: number, share: number): number {
  const part = (shift: number) => ((((a >>> shift) & 255) * (1 - share) + ((b >>> shift) & 255) * share) & 255) << shift;
  return ((a & 0xff000000) | part(16) | part(8) | part(0)) >>> 0;
}
const SNOW = palette('#b7c6e0', '#cfdbee', '#e2eaf6', '#f1f5fb', '#ffffff');
/** Never quite white. There is always a bit of sky in it. */
export const snow = (x: number, y: number, light = 0): number => tone(SNOW, 0.42 + light + hills(x, y, 21, 141) * 0.34 + (grain(x, y, 5) - 0.5) * 0.14);
const DUSK = int('#1a2642');
/** Shadows lean towards blue. Plain black ones look like dirt. */
export const shaded = (colour: number, amount: number): number => blend(colour, DUSK, amount);
