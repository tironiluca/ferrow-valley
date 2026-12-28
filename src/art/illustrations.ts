import type { SpeciesId } from '../core/types.ts';
import { frameCell, illustratedEyeRegion, isIllustratedSpecies, ILLUSTRATED_SPECIES, ILLUSTRATED_SIZE, type IllustrationPose } from './illustrationFrames.ts';
import type { Picture } from './sculpt.ts';
// Vite embeds every registered atlas in the self-contained HTML; no extra import list per batch.
const sources = import.meta.glob<string>('./illustrated/*.webp', { query: '?inline', import: 'default', eager: true });
const sheets = new Map<SpeciesId, HTMLImageElement>();
let loading: Promise<void> | undefined;

/** Bound concurrent atlas decodes as the bestiary grows, keeping synchronous texture consumers unchanged. */
export function prepareIllustrations(): Promise<void> {
  loading ??= (async () => {
    const concurrency = 4;
    for (let i = 0; i < ILLUSTRATED_SPECIES.length; i += concurrency) {
      await Promise.all(ILLUSTRATED_SPECIES.slice(i, i + concurrency).map(async (species) => {
        try {
          const image = new Image();
          const source = sources[`./illustrated/${species}.webp`];
          if (!source) throw new Error('Registered atlas is missing');
          image.src = source;
          await image.decode();
          if (image.naturalWidth !== ILLUSTRATED_SIZE * 3 || image.naturalHeight !== ILLUSTRATED_SIZE * 3) throw new Error('Unexpected artwork atlas dimensions');
          sheets.set(species, image);
        } catch (error) {
          // The original procedural artwork remains a complete fallback, including offline play.
          console.warn(`Illustration for ${species} unavailable; using its procedural portrait.`, error);
        }
      }));
    }
  })();
  return loading;
}

export const hasIllustration = (species: SpeciesId): boolean => sheets.has(species);

/** Every full-body drawing is a single frame, never a set of independently transformed limbs. */
export function illustrationCanvas(species: SpeciesId, pose: IllustrationPose, mirrored: boolean, detail: number): HTMLCanvasElement | undefined {
  const sheet = sheets.get(species);
  if (!sheet) return undefined;
  const source = frameCell(pose);
  const size = Math.round(ILLUSTRATED_SIZE * detail / 4);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  if (mirrored) { ctx.translate(size, 0); ctx.scale(-1, 1); }
  ctx.drawImage(sheet, source.x, source.y, source.size, source.size, 0, 0, size, size);
  return canvas;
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
