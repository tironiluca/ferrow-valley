import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve, join } from 'node:path';
import { ILLUSTRATED_SIZE, ILLUSTRATED_FOOT, ILLUSTRATED_FRAMES } from '../src/art/illustrationFrames.ts';
import { SPECIES } from '../src/data/creatures.ts';

export interface Rect { x: number; y: number; width: number; height: number }
const SOFT = 13;
const SOLID = 128;

function magick(args: string[]): Buffer {
  const result = spawnSync('magick', args, { maxBuffer: 32 * 1024 * 1024 });
  if (result.status !== 0) throw new Error(`ImageMagick 7 with WebP support required: ${result.error ?? result.stderr.toString()}`);
  return result.stdout;
}
function dimensions(file: string): [number, number] {
  const [w, h] = magick(['identify', '-format', '%w %h', file]).toString().split(' ').map(Number);
  if (!w || !h || !Number.isInteger(w) || !Number.isInteger(h)) throw new Error('Expected one image');
  return [w, h];
}
function alpha(file: string): Uint8Array {
  return magick([file, '-alpha', 'extract', '-depth', '8', 'gray:-']);
}
export function alphaBounds(pixels: Uint8Array, width: number, region: Rect, threshold = SOLID): Rect {
  let left = region.x + region.width, top = region.y + region.height, right = -1, bottom = -1;
  for (let y = region.y; y < region.y + region.height; y++) {
    for (let x = region.x; x < region.x + region.width; x++) {
      if (pixels[y * width + x]! < threshold) continue;
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
  }
  if (right < left || bottom < top) throw new Error('Empty pose');
  return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

/** A five-pixel transparent gutter near an expected division. Reject touching drawings rather than clip the art. */
export function findGutter(projection: readonly number[], near: number, radius: number): number {
  let best = -1, distance = Infinity;
  for (let k = Math.max(2, Math.floor(near - radius)); k < Math.min(projection.length - 2, Math.ceil(near + radius)); k++) {
    const score = projection.slice(k - 2, k + 3).reduce((a, b) => a + b, 0);
    if (score === 0 && Math.abs(k - near) < distance) { best = k; distance = Math.abs(k - near); }
  }
  if (best < 0) throw new Error('No clear alpha gutter near expected grid division; inspect or regenerate the sheet');
  return best;
}
export function sheetCells(pixels: Uint8Array, width: number, height: number): Rect[] {
  if (pixels.length !== width * height) throw new Error('Unexpected alpha dimensions');
  const rows = Array.from({ length: height }, (_, y) => pixels.subarray(y * width, (y + 1) * width).reduce((sum, a) => sum + Number(a >= SOLID), 0));
  const ys = [0, findGutter(rows, height / 3, height * .1), findGutter(rows, 2 * height / 3, height * .1), height];
  const cells: Rect[] = [];
  for (let row = 0; row < 3; row++) {
    const y = ys[row]!, h = ys[row + 1]! - y;
    const cols = Array.from({ length: width }, (_, x) => {
      let count = 0;
      for (let j = y; j < y + h; j++) if (pixels[j * width + x]! >= SOLID) count++;
      return count;
    });
    const xs = [0, findGutter(cols, width / 3, width * .065), findGutter(cols, 2 * width / 3, width * .065), width];
    for (let col = 0; col < 3; col++) cells.push({ x: xs[col]!, y, width: xs[col + 1]! - xs[col]!, height: h });
  }
  return cells;
}
const crop = (r: Rect) => `${r.width}x${r.height}+${r.x}+${r.y}`;
function expanded(r: Rect, cell: Rect): Rect {
  const x = Math.max(cell.x, r.x - 2), y = Math.max(cell.y, r.y - 2);
  return { x, y, width: Math.min(cell.x + cell.width, r.x + r.width + 2) - x, height: Math.min(cell.y + cell.height, r.y + r.height + 2) - y };
}
const signed = (n: number) => n >= 0 ? '+' + n : String(n);

/** Register the artist's nine finished drawings; only crop, scale and translate the whole drawing. */
export function registerAtlas(input: string, output: string): Rect[] {
  if (existsSync(output)) throw new Error('Atlas already exists; preserve the approved drawing and review changes first');
  const [w, h] = dimensions(input);
  const a = alpha(input), cells = sheetCells(a, w, h);
  const solid = cells.map(cell => alphaBounds(a, w, cell));
  const soft = cells.map(cell => expanded(alphaBounds(a, w, cell, SOFT), cell));
  const neutral = solid[0]!;
  // One scale for all locomotion and blink cells. Broad strike/guard drawings may be fit slightly to avoid clipping props.
  const walking = [0, 4, 5, 6, 7, 8].map(i => solid[i]!);
  const scale = Math.min(264 / neutral.height, 278 / neutral.width, 286 / Math.max(...walking.map(r => r.width)), 274 / Math.max(...walking.map(r => r.height)));
  const temp = mkdtempSync(resolve('.atlas-register-'));
  const registered: Rect[] = [];
  try {
    const frames = cells.map((_, i) => {
      const area = soft[i]!, body = solid[i]!;
      if (body.width < 20 || body.height < 20) throw new Error(`Tiny drawing in ${ILLUSTRATED_FRAMES[i]}`);
      const ratio = Math.min(scale, 286 / body.width, 274 / body.height);
      const thumb = join(temp, 'thumb.png'), target = join(temp, `frame-${i}.png`);
      magick([input, '-crop', crop(area), '+repage', '-resize', `${Math.round(area.width * ratio)}x`, thumb]);
      const [rw, rh] = dimensions(thumb);
      const bounds = alphaBounds(alpha(thumb), rw, { x: 0, y: 0, width: rw, height: rh });
      const x = Math.floor((ILLUSTRATED_SIZE - bounds.width) / 2) - bounds.x;
      const y = ILLUSTRATED_FOOT - bounds.height - bounds.y;
      magick(['-size', `${ILLUSTRATED_SIZE}x${ILLUSTRATED_SIZE}`, 'canvas:none', thumb, '-geometry', signed(x) + signed(y), '-composite', target]);
      const result = alphaBounds(alpha(target), ILLUSTRATED_SIZE, { x: 0, y: 0, width: ILLUSTRATED_SIZE, height: ILLUSTRATED_SIZE });
      if (result.x < 4 || result.x + result.width > ILLUSTRATED_SIZE - 4 || result.y < 4 || result.y + result.height !== ILLUSTRATED_FOOT) throw new Error(`Bad registration in ${ILLUSTRATED_FRAMES[i]}`);
      registered.push(result);
      return target;
    });
    magick(['montage', ...frames, '-background', 'none', '-tile', '3x3', '-geometry', `${ILLUSTRATED_SIZE}x${ILLUSTRATED_SIZE}+0+0`, '-define', 'webp:alpha-quality=100', '-define', 'webp:method=6', '-quality', '91', output]);
    return registered;
  } finally { rmSync(temp, { recursive: true, force: true }); }
}

if (import.meta.main ?? process.argv[1]?.endsWith('register-atlas.ts')) {
  const [, , input, species] = process.argv;
  if (!input || !species || !Object.hasOwn(SPECIES, species)) throw new Error('Usage: npm run bestiary:register -- <transparent-3x3-sheet.png> <species-id>');
  const output = resolve('src/art/illustrated', species + '.webp');
  console.log(JSON.stringify({ species, output, frames: registerAtlas(resolve(input), output) }, null, 2));
}
