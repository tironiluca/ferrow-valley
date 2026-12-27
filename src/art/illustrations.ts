import type { SpeciesId } from '../core/types.ts';
import { frameCell, ILLUSTRATED_SIZE, type IllustrationPose } from './illustrationFrames.ts';
import type { Picture } from './sculpt.ts';
import lancelynx from './illustrated/lancelynx.webp?inline';

let sheet: HTMLImageElement | undefined;
let loading: Promise<void> | undefined;

/** The small local WebP is bundled in the offline HTML. Decode once before building synchronous menus/textures. */
export function prepareIllustrations(): Promise<void> {
  loading ??= (async () => {
    try {
      const image = new Image();
      image.src = lancelynx;
      await image.decode();
      if (image.naturalWidth !== ILLUSTRATED_SIZE * 3 || image.naturalHeight !== ILLUSTRATED_SIZE * 3) throw new Error('Unexpected artwork atlas dimensions');
      sheet = image;
    } catch (error) {
      // The original procedural artwork remains a complete fallback, including offline play.
      console.warn('Illustrated portraits unavailable; using procedural portraits.', error);
    }
  })();
  return loading;
}

export const hasIllustration = (species: SpeciesId): boolean => species === 'lancelynx' && !!sheet;

/** Every full-body drawing is a single frame, never a set of independently transformed limbs. */
export function illustrationCanvas(species: SpeciesId, pose: IllustrationPose, mirrored: boolean, detail: number): HTMLCanvasElement | undefined {
  if (!hasIllustration(species) || !sheet) return undefined;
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

/** The approved neutral drawing's eye region, in 308px canvas coordinates. */
export function illustrationEyes(species: SpeciesId, mirrored: boolean) {
  if (!hasIllustration(species)) return undefined;
  return { x: mirrored ? ILLUSTRATED_SIZE - 117 : 117, y: 104, width: 76, height: 27 };
}
