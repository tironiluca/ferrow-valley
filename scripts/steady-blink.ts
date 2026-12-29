import { spawnSync } from 'node:child_process';
import type { SpeciesId } from '../src/core/types.ts';
import { cellSizeOf, frameCell, illustratedEyeRegion, ILLUSTRATED_SIZE, ILLUSTRATED_SPECIES, illustrationPath, isIllustratedSpecies, type IllustrationPose } from '../src/art/illustrationFrames.ts';
import { blinkOverlap, STEADY } from './check-atlases.ts';

/*
 * A blink is the neutral drawing with its eyes closed. The artist's ninth cell is a drawing of its own, a little bigger here and
 * a little to the left there, and swapping the two for an eighth of a second makes the whole creature twitch. This finds out where
 * the face of the ninth cell belongs on the first, and brings over the eyelids and nothing else.
 */
export interface Eyes { x: number; y: number; width: number; height: number }
/** Where a point of the neutral drawing is on the blink drawing: turned and scaled around the eyes, then moved. */
export interface Placement { dx: number; dy: number; scale: number; turn: number }
type Cell = Uint8ClampedArray;

const clamp = (n: number, low: number, high: number): number => Math.max(low, Math.min(high, n));
const smooth = (n: number): number => { const t = clamp(n, 0, 1); return t * t * (3 - 2 * t); };

/** Colour weighted with alpha, so that whatever hides in the transparent parts doesn't count. */
function premultiplied(cell: Cell): Float32Array {
  const out = new Float32Array(cell.length);
  for (let i = 0; i < cell.length; i += 4) {
    const a = cell[i + 3]! / 255;
    for (let k = 0; k < 3; k++) out[i + k] = cell[i + k]! * a;
    out[i + 3] = cell[i + 3]!;
  }
  return out;
}

/** A box blur, for looking from further away first. */
function blurred(source: Float32Array, size: number, radius: number): Float32Array {
  let from = source;
  for (const step of [4, size * 4]) {
    const to = new Float32Array(from.length);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const at = (y * size + x) * 4, along = step === 4 ? x : y;
      const first = Math.max(-radius, -along), last = Math.min(radius, size - 1 - along);
      for (let k = 0; k < 4; k++) {
        let sum = 0;
        for (let j = first; j <= last; j++) sum += from[at + j * step + k]!;
        to[at + k] = sum / (last - first + 1);
      }
    }
    from = to;
  }
  return from;
}

function sample(cell: Float32Array, size: number, x: number, y: number, into: Float32Array): void {
  const left = Math.floor(x), top = Math.floor(y), fx = x - left, fy = y - top;
  into.fill(0);
  for (const [px, py, weight] of [[left, top, (1 - fx) * (1 - fy)], [left + 1, top, fx * (1 - fy)], [left, top + 1, (1 - fx) * fy], [left + 1, top + 1, fx * fy]] as const) {
    if (weight === 0 || px < 0 || py < 0 || px >= size || py >= size) continue;
    const at = (py * size + px) * 4;
    for (let k = 0; k < 4; k++) into[k]! += cell[at + k]! * weight;
  }
}

function mover(eyes: Eyes, { dx, dy, scale, turn }: Placement) {
  const c = Math.cos(turn) * scale, s = Math.sin(turn) * scale;
  return (x: number, y: number): [number, number] => {
    const u = x - eyes.x, v = y - eyes.y;
    return [eyes.x + u * c - v * s + dx, eyes.y + u * s + v * c + dy];
  };
}

/** How far around the eyes the face still has to match, and how much of the middle is the eyes themselves. */
const AROUND = { x: 24, y: 30 };
const inEyes = (eyes: Eyes, x: number, y: number, fine: number): boolean => Math.abs(x - eyes.x) < eyes.width / 2 + 3 * fine && Math.abs(y - eyes.y) < eyes.height / 2 + 4 * fine;

/** Compares the face around the eyes, never the eyes. Those are supposed to be different. `fine` is 2 for a sheet with twice the pixels. */
export function placeBlink(rest: Cell, blink: Cell, eyes: Eyes, size = ILLUSTRATED_SIZE, fine = 1): Placement {
  const pair = [premultiplied(rest), premultiplied(blink)] as const;
  const colour = new Float32Array(4);
  const differ = (detail: readonly [Float32Array, Float32Array], step: number) => {
    const points: [number, number][] = [];
    const half = { x: eyes.width / 2 + AROUND.x * fine, y: eyes.height / 2 + AROUND.y * fine };
    for (let y = Math.max(0, Math.ceil(eyes.y - half.y)); y < Math.min(size, eyes.y + half.y); y += step) {
      for (let x = Math.max(0, Math.ceil(eyes.x - half.x)); x < Math.min(size, eyes.x + half.x); x += step) if (!inEyes(eyes, x, y, fine)) points.push([x, y]);
    }
    return (placement: Placement): number => {
      const move = mover(eyes, placement);
      let sum = 0;
      for (const [x, y] of points) {
        sample(detail[1], size, ...move(x, y), colour);
        const at = (y * size + x) * 4;
        // One wisp of hair in another place must not outweigh the whole face.
        for (let k = 0; k < 4; k++) sum += Math.min(70, Math.abs(detail[0][at + k]! - colour[k]!));
      }
      return sum / points.length;
    };
  };
  const refine = (cost: (p: Placement) => number, from: Placement, steps: Placement, rounds: number): { at: Placement; cost: number } => {
    let at = from, best = cost(from);
    for (let round = 0; round < rounds; round++) {
      let moved = false;
      for (const key of ['dx', 'dy', 'scale', 'turn'] as const) for (const sign of [-1, 1]) {
        const next = { ...at, [key]: at[key] + sign * steps[key] / 2 ** round };
        const value = cost(next);
        if (value < best) { at = next; best = value; moved = true; }
      }
      if (moved) round--;
    }
    return { at, cost: best };
  };
  const far = differ([blurred(pair[0], size, 4 * fine), blurred(pair[1], size, 4 * fine)], 5 * fine);
  const starts: { at: Placement; cost: number }[] = [];
  for (const scale of [0.9, 1, 1.1]) for (const turn of [-0.12, 0, 0.12]) {
    for (let dy = -24; dy <= 24; dy += 6) for (let dx = -24; dx <= 24; dx += 6) {
      const at = { dx: dx * fine, dy: dy * fine, scale, turn };
      starts.push({ at, cost: far(at) });
    }
  }
  const near = differ(pair, 2 * fine);
  return starts.sort((a, b) => a.cost - b.cost).slice(0, 6)
    .map(({ at }) => refine(near, refine(far, at, { dx: 3 * fine, dy: 3 * fine, scale: 0.03, turn: 0.03 }, 3).at, { dx: fine, dy: fine, scale: 0.01, turn: 0.01 }, 4))
    .reduce((a, b) => (b.cost < a.cost ? b : a)).at;
}

/** Fully closed over the eyes, and gone a finger's breadth further out. An eyebrow moves with its eye, so there is more room above. */
const EDGE = { over: 4, brow: 11, fade: 9 };
function lidWeight(eyes: Eyes, x: number, y: number, fine: number): number {
  const over = (y < eyes.y ? EDGE.brow : EDGE.over) * fine;
  const beyond = Math.hypot(Math.max(0, Math.abs(x - eyes.x) - eyes.width / 2 - EDGE.over * fine), Math.max(0, Math.abs(y - eyes.y) - eyes.height / 2 - over));
  return smooth(1 - beyond / (EDGE.fade * fine));
}

/** The colour of the blink drawing. Closed eyes bulge less than open ones, so past its edge the nearest skin carries on. */
function skin(cell: Float32Array, size: number, fine: number) {
  const layers = [cell, ...[2, 5, 10].map((radius) => blurred(cell, size, radius * fine))], layer = new Float32Array(4);
  return (x: number, y: number, into: Float32Array): boolean => {
    into.fill(0);
    // Each wider layer only fills what the ones before it left open, so there is no line where one takes over from another.
    for (const [i, from] of layers.entries()) {
      sample(from, size, x, y, layer);
      const alpha = layer[3]!, share = (1 - into[3]!) * Math.min(1, alpha / 255 * (i ? 4 : 1));
      if (share > 0) for (let k = 0; k < 4; k++) into[k]! += (k < 3 ? layer[k]! * 255 / alpha : 1) * share;
    }
    if (into[3]! < 0.03) return false;
    for (let k = 0; k < 3; k++) into[k]! /= into[3]!;
    return true;
  };
}

/** The neutral drawing with the eyelids of the blink drawing. The outline is the neutral one, pixel for pixel. */
export function steadyBlink(rest: Cell, blink: Cell, eyes: Eyes, size = ILLUSTRATED_SIZE, fine = 1): Uint8ClampedArray<ArrayBuffer> {
  const move = mover(eyes, placeBlink(rest, blink, eyes, size, fine));
  const paint = skin(premultiplied(blink), size, fine), colour = new Float32Array(4);
  const out = new Uint8ClampedArray(rest);
  // The two were not always painted with the same light. The skin where they meet says how different it is.
  const light = [0, 0, 0];
  let count = 0;
  const each = (visit: (x: number, y: number, at: number, weight: number) => void) => {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const weight = lidWeight(eyes, x, y, fine);
      if (weight > 0) visit(x, y, (y * size + x) * 4, weight);
    }
  };
  each((x, y, at, weight) => {
    if (weight === 1 || rest[at + 3]! < 250 || !paint(...move(x, y), colour)) return;
    for (let k = 0; k < 3; k++) light[k]! += rest[at + k]! - colour[k]!;
    count++;
  });
  each((x, y, at, weight) => {
    if (!paint(...move(x, y), colour)) return;
    for (let k = 0; k < 3; k++) {
      const lid = colour[k]! + (count ? clamp(light[k]! / count, -16, 16) : 0);
      out[at + k] = rest[at + k]! * (1 - weight) + lid * weight;
    }
  });
  return out;
}

const spanOf = (atlas: Uint8ClampedArray): number => Math.sqrt(atlas.length / 4);
export function cellOf(atlas: Uint8ClampedArray, pose: IllustrationPose): Cell {
  const span = spanOf(atlas), { x, y, size } = frameCell(pose, span / 3);
  const cell = new Uint8ClampedArray(size * size * 4);
  for (let row = 0; row < size; row++) cell.set(atlas.subarray(((y + row) * span + x) * 4, ((y + row) * span + x + size) * 4), row * size * 4);
  return cell;
}
export function putCell(atlas: Uint8ClampedArray, pose: IllustrationPose, cell: Cell): void {
  const span = spanOf(atlas), { x, y, size } = frameCell(pose, span / 3);
  for (let row = 0; row < size; row++) atlas.set(cell.subarray(row * size * 4, (row + 1) * size * 4), ((y + row) * span + x) * 4);
}

function magick(args: string[], input?: Uint8Array): Buffer {
  const result = spawnSync('magick', args, { maxBuffer: 64 * 1024 * 1024, ...(input && { input }) });
  if (result.status !== 0) throw new Error(`ImageMagick 7 with WebP support required: ${result.error ?? result.stderr.toString()}`);
  return result.stdout;
}
export function readAtlas(path: string, cell = ILLUSTRATED_SIZE): Uint8ClampedArray {
  const pixels = new Uint8ClampedArray(magick([path, '-depth', '8', 'rgba:-']));
  if (pixels.length !== (cell * 3) ** 2 * 4) throw new Error(`Unexpected atlas size: ${path}`);
  return pixels;
}
/** The same encoding as a newly registered sheet. */
export const writeAtlas = (path: string, atlas: Uint8ClampedArray): void =>
  void magick(['-size', `${spanOf(atlas)}x${spanOf(atlas)}`, '-depth', '8', 'rgba:-', '-define', 'webp:alpha-quality=100', '-define', 'webp:method=6', '-quality', '91', path], new Uint8Array(atlas));

const alphaOf = (atlas: Uint8ClampedArray): Uint8Array => Uint8Array.from({ length: atlas.length / 4 }, (_, i) => atlas[i * 4 + 3]!);

if (import.meta.main ?? process.argv[1]?.endsWith('steady-blink.ts')) {
  const wanted = process.argv.slice(2) as SpeciesId[];
  for (const id of wanted.length ? wanted : ILLUSTRATED_SPECIES) {
    if (!isIllustratedSpecies(id)) throw new Error(`Not illustrated: ${id}. Add its eye region first.`);
    const path = illustrationPath(id)!, size = cellSizeOf(id), fine = size / ILLUSTRATED_SIZE, atlas = readAtlas(path, size);
    // Encoding costs a little every time, so whoever is steady already stays as they are.
    if (blinkOverlap(alphaOf(atlas), size) >= STEADY) { console.log(`${id}: steady`); continue; }
    const { x, y, width, height } = illustratedEyeRegion(id, false), eyes = { x: x * fine, y: y * fine, width: width * fine, height: height * fine };
    putCell(atlas, 'blink', steadyBlink(cellOf(atlas, 'rest'), cellOf(atlas, 'blink'), eyes, size, fine));
    writeAtlas(path, atlas);
    console.log(`${id}: only the eyes close now`);
  }
}
