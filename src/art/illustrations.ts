import type { SpeciesId } from '../core/types.ts';
import { frameCell, illustratedEyeRegion, isIllustratedSpecies, ILLUSTRATED_SPECIES, ILLUSTRATED_SIZE, type IllustratedSpecies, type IllustrationPose } from './illustrationFrames.ts';
import type { Picture } from './sculpt.ts';
import lancelynx from './illustrated/lancelynx.webp?inline';

import thatchling from './illustrated/thatchling.webp?inline';
import peatchick from './illustrated/peatchick.webp?inline';
import weirling from './illustrated/weirling.webp?inline';

const sources: Record<IllustratedSpecies, string> = { lancelynx, thatchling, peatchick, weirling };
const sheets = new Map<SpeciesId, HTMLImageElement>();
let loading: Promise<void> | undefined;

/** Bundled local WebPs decode in parallel before building synchronous menus/textures. */
export function prepareIllustrations(): Promise<void> {
  loading ??= Promise.all(ILLUSTRATED_SPECIES.map(async (species) => {
    try {
      const image = new Image();
      image.src = sources[species];
      await image.decode();
      if (image.naturalWidth !== ILLUSTRATED_SIZE * 3 || image.naturalHeight !== ILLUSTRATED_SIZE * 3) throw new Error('Unexpected artwork atlas dimensions');
      sheets.set(species, image);
    } catch (error) {
      // The original procedural artwork remains a complete fallback, including offline play.
      console.warn(`Illustration for ${species} unavailable; using its procedural portrait.`, error);
    }
  })).then(() => undefined);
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
