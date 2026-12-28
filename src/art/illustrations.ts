import type { SpeciesId } from '../core/types.ts';
import { frameCell, illustratedEyeRegion, isIllustratedSpecies, ILLUSTRATED_SPECIES, ILLUSTRATED_SIZE, type IllustrationPose } from './illustrationFrames.ts';
import { ACTION_ATLAS_LIMIT, IllustrationCache } from './illustrationCache.ts';
import type { Picture } from './sculpt.ts';

// Vite embeds every registered atlas in the self-contained HTML; no extra import list per batch.
const sources = import.meta.glob<string>('./illustrated/*.webp', { query: '?inline', import: 'default', eager: true });
interface DecodedAtlas { image: ImageBitmap | HTMLImageElement; dispose(): void }
interface Portraits { rest: HTMLCanvasElement; blink: HTMLCanvasElement }
const portraits = new Map<SpeciesId, Portraits>();
const actions = new IllustrationCache<SpeciesId, DecodedAtlas>(ACTION_ATLAS_LIMIT, atlas => atlas.dispose());
const pending = new Map<SpeciesId, Promise<void>>();
const DECODE_CONCURRENCY = 4;
const STAMP_SIZE = ILLUSTRATED_SIZE / 2;
let loading: Promise<void> | undefined;

async function decodeAtlas(species: SpeciesId): Promise<DecodedAtlas> {
  const source = sources[`./illustrated/${species}.webp`];
  if (!source) throw new Error('Registered atlas is missing');
  const expected = ILLUSTRATED_SIZE * 3;
  // Decode the embedded data URI locally. Bitmap.close gives mobile browsers a definite
  // lifetime for decoded pixels; use a normal image element on older implementations.
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(await (await fetch(source)).blob());
      if (bitmap.width !== expected || bitmap.height !== expected) {
        bitmap.close();
        throw new Error('Unexpected artwork atlas dimensions');
      }
      return { image: bitmap, dispose: () => bitmap.close() };
    } catch { /* Older WebP/bitmap implementations can still use the image decoder. */ }
  }
  const image = new Image();
  image.src = source;
  try {
    await image.decode();
    if (image.naturalWidth !== expected || image.naturalHeight !== expected) throw new Error('Unexpected artwork atlas dimensions');
    return { image, dispose: () => image.removeAttribute('src') };
  } catch (error) {
    image.removeAttribute('src');
    throw error;
  }
}

function paint(source: CanvasImageSource, x: number, y: number, span: number, size: number, mirrored = false): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  if (mirrored) { ctx.translate(size, 0); ctx.scale(-1, 1); }
  ctx.drawImage(source, x, y, span, span, 0, 0, size, size);
  return canvas;
}

function copyFrame(atlas: DecodedAtlas, pose: IllustrationPose, size: number, mirrored = false): HTMLCanvasElement {
  const cell = frameCell(pose);
  return paint(atlas.image, cell.x, cell.y, cell.size, size, mirrored);
}

/** Keep only a neutral portrait and a stamp-size blink for the entire catalogue.
 *  Decoding is bounded and full nine-frame sheets are immediately released. */
export function prepareIllustrations(): Promise<void> {
  loading ??= (async () => {
    for (let i = 0; i < ILLUSTRATED_SPECIES.length; i += DECODE_CONCURRENCY) {
      await Promise.all(ILLUSTRATED_SPECIES.slice(i, i + DECODE_CONCURRENCY).map(async (species) => {
        let atlas: DecodedAtlas | undefined;
        try {
          atlas = await decodeAtlas(species);
          portraits.set(species, { rest: copyFrame(atlas, 'rest', ILLUSTRATED_SIZE), blink: copyFrame(atlas, 'blink', STAMP_SIZE) });
        } catch (error) {
          // A broken atlas cannot prevent the entire game from opening.
          console.warn(`Illustration for ${species} unavailable; using its procedural portrait.`, error);
        } finally { atlas?.dispose(); }
      }));
    }
  })();
  return loading;
}

export const hasIllustration = (species: SpeciesId): boolean => portraits.has(species);

async function prepareActionAtlas(species: SpeciesId): Promise<void> {
  if (!hasIllustration(species) || actions.get(species)) return;
  let task = pending.get(species);
  if (!task) {
    task = (async () => {
      try { actions.set(species, await decodeAtlas(species)); }
      catch (error) { console.warn(`Action atlas for ${species} unavailable; holding its painted neutral pose.`, error); }
      finally { pending.delete(species); }
    })();
    pending.set(species, task);
  }
  await task;
}

/** Await before showing a fighter or a working dam creature, never during a tween.
 *  The LRU holds six active/recent full sheets rather than all 107. */
export async function prepareIllustrationActions(species: readonly SpeciesId[]): Promise<void> {
  await prepareIllustrations();
  const ids = [...new Set(species)];
  for (let i = 0; i < ids.length; i += DECODE_CONCURRENCY) {
    await Promise.all(ids.slice(i, i + DECODE_CONCURRENCY).map(prepareActionAtlas));
  }
}

/** Explicit decoded-pixel budget; excludes temporary decodes and Phaser's separate texture cache. */
export function illustrationMemoryStats() {
  const portraitPixels = portraits.size * (ILLUSTRATED_SIZE ** 2 + STAMP_SIZE ** 2);
  const actionPixels = actions.size * (3 * ILLUSTRATED_SIZE) ** 2;
  return { portraits: portraits.size, actionAtlases: actions.size, actionLimit: ACTION_ATLAS_LIMIT, retainedBytes: (portraitPixels + actionPixels) * 4 };
}

/** Every full-body drawing is a single frame, never a set of independently transformed limbs.
 *  The neutral art always remains available even if a later action decode fails. */
export function illustrationCanvas(species: SpeciesId, pose: IllustrationPose, mirrored: boolean, detail: number): HTMLCanvasElement | undefined {
  const preview = portraits.get(species);
  if (!preview) return undefined;
  const size = Math.round(ILLUSTRATED_SIZE * detail / 4);
  if (pose === 'rest') return paint(preview.rest, 0, 0, preview.rest.width, size, mirrored);
  const sheet = actions.get(species);
  if (sheet) return copyFrame(sheet, pose, size, mirrored);
  if (pose === 'blink') return paint(preview.blink, 0, 0, preview.blink.width, size, mirrored);
  return undefined;
}

/** Aura and silhouettes use the actual illustrated alpha, not the shape of the discarded procedural sprite. */
export function illustrationPicture(canvas: HTMLCanvasElement): Picture {
  const size = canvas.width;
  const { data: pixels } = canvas.getContext('2d')!.getImageData(0, 0, size, size);
  const body = Uint8Array.from({ length: size * size }, (_, at) => pixels[at * 4 + 3]! >= 128 ? 1 : 0);
  return { size, pixels, body };
}

/** Each illustrated neutral drawing has its own eye region. */
export function illustrationEyes(species: SpeciesId, mirrored: boolean) {
  if (!hasIllustration(species) || !isIllustratedSpecies(species)) return undefined;
  return illustratedEyeRegion(species, mirrored);
}
