import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { SpeciesId } from '../src/core/types.ts';
import { cellSizeOf, frameCell, growthOf, ILLUSTRATED_FOOT, ILLUSTRATED_FRAMES, ILLUSTRATED_SIZE, ILLUSTRATED_SPECIES, illustrationPath, isIllustratedSpecies } from '../src/art/illustrationFrames.ts';
import { alphaBounds, type Rect } from './register-atlas.ts';

const ALPHA_THRESHOLD = 128;
const SOFT_THRESHOLD = 13;

/** How much of the outline has to stay where it is while the eyes are closed. */
export const STEADY = 0.99;

export interface AtlasCellQuality {
  pose: (typeof ILLUSTRATED_FRAMES)[number];
  bounds: Rect;
  opaque: number;
}

/** The share of the outline that the neutral and the blink drawing have in common. Anything below 1 is a creature that moves when it blinks. */
export function blinkOverlap(alpha: Uint8Array, size = ILLUSTRATED_SIZE): number {
  const rest = frameCell('rest', size), blink = frameCell('blink', size), span = size * 3;
  let both = 0, either = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const a = alpha[(rest.y + y) * span + rest.x + x]! >= ALPHA_THRESHOLD, b = alpha[(blink.y + y) * span + blink.x + x]! >= ALPHA_THRESHOLD;
      both += Number(a && b);
      either += Number(a || b);
    }
  }
  return either ? both / either : 0;
}

/** Check the final encoded WebP alpha, not just the input or the uncompressed registration result. `margin` is what has to stay empty at the sides. */
export function validateAtlasAlpha(alpha: Uint8Array, size = ILLUSTRATED_SIZE, margin = 3): AtlasCellQuality[] {
  const span = size * 3, fine = size / ILLUSTRATED_SIZE;
  if (alpha.length !== span * span) throw new Error(`Expected ${span} × ${span} alpha pixels`);
  const cells = ILLUSTRATED_FRAMES.map(pose => {
    const cell = frameCell(pose, size);
    const bbox = alphaBounds(alpha, span, { x: cell.x, y: cell.y, width: cell.size, height: cell.size }, ALPHA_THRESHOLD);
    const bounds = { ...bbox, x: bbox.x - cell.x, y: bbox.y - cell.y };
    let opaque = 0, soft = 0, distant = 0;
    for (let y = cell.y; y < cell.y + cell.size; y++) {
      for (let x = cell.x; x < cell.x + cell.size; x++) {
        const a = alpha[y * span + x]!;
        if (a >= ALPHA_THRESHOLD) opaque++;
        else if (a >= SOFT_THRESHOLD) {
          soft++;
          if (x < bbox.x - 4 * fine || x >= bbox.x + bbox.width + 4 * fine || y < bbox.y - 4 * fine || y >= bbox.y + bbox.height + 4 * fine) distant++;
        }
      }
    }
    if (opaque < 1000 * fine ** 2 || bounds.width < 20 * fine || bounds.height < 20 * fine) throw new Error(`${pose}: tiny or empty drawing`);
    if (bounds.x < margin * fine || bounds.x + bounds.width > size - margin * fine || bounds.y < 3 * fine) throw new Error(`${pose}: clipped or outside safe cell margins`);
    if (bounds.y + bounds.height !== ILLUSTRATED_FOOT * fine) throw new Error(`${pose}: expected ground/waterline ${ILLUSTRATED_FOOT * fine}, found ${bounds.y + bounds.height}`);
    // Permit antialiasing and the existing magical glows, but reject a broad translucent
    // matte: it may pass the solid bounds check and look like a rectangle in-game.
    if (soft > opaque * 1.5 || distant > opaque * .5) throw new Error(`${pose}: excessive translucent background; inspect over dark terrain`);
    return { pose, bounds, opaque };
  });
  const overlap = blinkOverlap(alpha, size);
  if (overlap < STEADY) throw new Error(`blink: the body moves with the eyes (${(overlap * 100).toFixed(1)}% of the outline stays); run npm run bestiary:blink`);
  return cells;
}

function magick(args: string[]): Buffer {
  const result = spawnSync('magick', args, { maxBuffer: 32 * 1024 * 1024 });
  if (result.status !== 0) throw new Error(`ImageMagick 7 with WebP support required: ${result.error ?? result.stderr.toString()}`);
  return result.stdout;
}

export function inspectAtlas(path: string, species: SpeciesId): AtlasCellQuality[] {
  const cell = cellSizeOf(species), span = cell * 3, growth = growthOf(species);
  const size = magick(['identify', '-format', '%w %h', path]).toString();
  if (size !== `${span} ${span}`) throw new Error(`Unexpected atlas size: ${size}`);
  const alpha = magick([path, '-alpha', 'extract', '-depth', '8', 'gray:-']);
  // A legend is cropped a little at the sides, see framingOf().
  return validateAtlasAlpha(alpha, cell, Math.max(3, (ILLUSTRATED_SIZE - ILLUSTRATED_FOOT) / 2 * (growth - 1) / growth));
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
      const result = inspectAtlas(path, id);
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
