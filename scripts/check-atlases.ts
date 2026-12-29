import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { SpeciesId } from '../src/core/types.ts';
import { frameCell, ILLUSTRATED_FOOT, ILLUSTRATED_FRAMES, ILLUSTRATED_SIZE, ILLUSTRATED_SPECIES, illustrationPath, isIllustratedSpecies } from '../src/art/illustrationFrames.ts';
import { alphaBounds, type Rect } from './register-atlas.ts';

const SPAN = ILLUSTRATED_SIZE * 3;
const ALPHA_THRESHOLD = 128;
const SOFT_THRESHOLD = 13;

export interface AtlasCellQuality {
  pose: (typeof ILLUSTRATED_FRAMES)[number];
  bounds: Rect;
  opaque: number;
}

/** Check the final encoded WebP alpha, not just the input or the uncompressed registration result. */
export function validateAtlasAlpha(alpha: Uint8Array): AtlasCellQuality[] {
  if (alpha.length !== SPAN * SPAN) throw new Error(`Expected ${SPAN} × ${SPAN} alpha pixels`);
  return ILLUSTRATED_FRAMES.map(pose => {
    const cell = frameCell(pose);
    const bbox = alphaBounds(alpha, SPAN, { x: cell.x, y: cell.y, width: cell.size, height: cell.size }, ALPHA_THRESHOLD);
    const bounds = { ...bbox, x: bbox.x - cell.x, y: bbox.y - cell.y };
    let opaque = 0, soft = 0, distant = 0;
    for (let y = cell.y; y < cell.y + cell.size; y++) {
      for (let x = cell.x; x < cell.x + cell.size; x++) {
        const a = alpha[y * SPAN + x]!;
        if (a >= ALPHA_THRESHOLD) opaque++;
        else if (a >= SOFT_THRESHOLD) {
          soft++;
          if (x < bbox.x - 4 || x >= bbox.x + bbox.width + 4 || y < bbox.y - 4 || y >= bbox.y + bbox.height + 4) distant++;
        }
      }
    }
    if (opaque < 1000 || bounds.width < 20 || bounds.height < 20) throw new Error(`${pose}: tiny or empty drawing`);
    if (bounds.x < 3 || bounds.x + bounds.width > ILLUSTRATED_SIZE - 3 || bounds.y < 3) throw new Error(`${pose}: clipped or outside safe cell margins`);
    if (bounds.y + bounds.height !== ILLUSTRATED_FOOT) throw new Error(`${pose}: expected ground/waterline ${ILLUSTRATED_FOOT}, found ${bounds.y + bounds.height}`);
    // Permit antialiasing and the existing magical glows, but reject a broad translucent
    // matte: it may pass the solid bounds check and look like a rectangle in-game.
    if (soft > opaque * 1.5 || distant > opaque * .5) throw new Error(`${pose}: excessive translucent background; inspect over dark terrain`);
    return { pose, bounds, opaque };
  });
}

function magick(args: string[]): Buffer {
  const result = spawnSync('magick', args, { maxBuffer: 8 * 1024 * 1024 });
  if (result.status !== 0) throw new Error(`ImageMagick 7 with WebP support required: ${result.error ?? result.stderr.toString()}`);
  return result.stdout;
}

export function inspectAtlas(path: string): AtlasCellQuality[] {
  const size = magick(['identify', '-format', '%w %h', path]).toString();
  if (size !== `${SPAN} ${SPAN}`) throw new Error(`Unexpected atlas size: ${size}`);
  const alpha = magick([path, '-alpha', 'extract', '-depth', '8', 'gray:-']);
  return validateAtlasAlpha(alpha);
}

export function checkAtlases(ids: readonly SpeciesId[] = ILLUSTRATED_SPECIES): void {
  // Detect orphaned sheets as well as missing registry entries.
  const directory = 'src/art/illustrated';
  const files = readdirSync(directory).filter(name => name.endsWith('.webp')).sort();
  const expected = ILLUSTRATED_SPECIES.map(id => id + '.webp').sort();
  if (files.join('\n') !== expected.join('\n')) throw new Error('Registered species and illustrated WebP files differ');
  for (const id of ids) {
    if (!isIllustratedSpecies(id)) throw new Error(`Not illustrated: ${id}`);
    const path = illustrationPath(id) ?? join(directory, id + '.webp');
    try {
      const result = inspectAtlas(path);
      console.log(`${id}: ${result.length} nonempty registered frames`);
    } catch (error) {
      throw new Error(`${id}: ${error instanceof Error ? error.message : error}`);
    }
  }
  console.log(`Verified ${ids.length * ILLUSTRATED_FRAMES.length} encoded frames across ${ids.length} species.`);
}

if (import.meta.main ?? process.argv[1]?.endsWith('check-atlases.ts')) {
  const ids = process.argv.slice(2) as SpeciesId[];
  checkAtlases(ids.length ? ids : undefined);
}
