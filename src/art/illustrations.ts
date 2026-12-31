import type { SpeciesId } from '../core/types.ts';
import { cellSizeOf, frameCell, framedEyes, framingOf, isIllustratedSpecies, STAMP_DETAIL, STAMPS, type Framing, type IllustrationPose } from './illustrationFrames.ts';
import { ACTION_ATLAS_LIMIT, IllustrationCache } from './illustrationCache.ts';
import type { Picture } from './sculpt.ts';
import stampSheet from './stamps.webp?inline';

/*
 * Everybody is here as a stamp from the first moment: the stamps are part of the page. The big sheets with all nine poses are files of
 * their own, a quarter of a megabyte each, and are only fetched for whoever is about to fight. `npm run build:offline` puts those into
 * the page as well. This file can't tell the difference, because then their addresses are data.
 */
const sheets = import.meta.glob<string>('./illustrated/*.webp', { query: '?url', import: 'default', eager: true });
const sheetOf = (species: SpeciesId): string | undefined => sheets[`./illustrated/${species}.webp`];

interface Decoded { image: ImageBitmap | HTMLImageElement; dispose(): void }
let stamps: Decoded | undefined;
const actions = new IllustrationCache<SpeciesId, Decoded>(ACTION_ATLAS_LIMIT, (sheet) => sheet.dispose());
const pending = new Map<SpeciesId, Promise<void>>();
/** Closed eyes, for whoever stands on a map. A room full of creatures must not push the two that fight out of `actions`. */
const blinks = new Map<SpeciesId, HTMLCanvasElement>();
let opening: Promise<void> | undefined;

/** A sheet has its contents in its name, so a copy never gets old. While you are drawing, it does. */
const COPY: RequestCache = import.meta.env.DEV ? 'default' : 'force-cache';
/** Whoever didn't arrive in one piece is asked for again, and not looked up again. */
const broken = new Set<string>();

/** What is in the page already is unpacked by hand. A host with strict rules for its pages doesn't let them fetch a data address. */
function unpack(source: string): Blob {
  const comma = source.indexOf(','), text = atob(source.slice(comma + 1));
  const bytes = new Uint8Array(text.length);
  for (let at = 0; at < text.length; at++) bytes[at] = text.charCodeAt(at);
  return new Blob([bytes], { type: source.slice('data:'.length, source.indexOf(';')) });
}

async function download(source: string, priority: RequestPriority = 'auto'): Promise<Blob> {
  if (source.startsWith('data:')) return unpack(source);
  const response = await fetch(source, { cache: broken.has(source) ? 'reload' : COPY, priority });
  if (!response.ok) throw new Error(`${response.status} for ${source}`);
  return response.blob();
}

async function decode(source: string | undefined, width: number, height: number, priority?: RequestPriority): Promise<Decoded> {
  if (!source) throw new Error('Registered artwork is missing');
  try {
    const decoded = await decodeBlob(await download(source, priority));
    const { image } = decoded;
    const [w, h] = image instanceof HTMLImageElement ? [image.naturalWidth, image.naturalHeight] : [image.width, image.height];
    if (w === width && h === height) {
      broken.delete(source);
      return decoded;
    }
    decoded.dispose();
    throw new Error(`Unexpected artwork dimensions: ${w} × ${h}`);
  } catch (error) {
    broken.add(source);
    throw error;
  }
}

/** Bitmap.close gives mobile browsers a definite lifetime for decoded pixels. Older ones can still use a normal image. */
async function decodeBlob(blob: Blob): Promise<Decoded> {
  if (typeof createImageBitmap === 'function') {
    try {
      const image = await createImageBitmap(blob);
      return { image, dispose: () => image.close() };
    } catch { /* Not for this kind of picture, then. */ }
  }
  const image = new Image(), address = URL.createObjectURL(blob);
  const dispose = () => { image.removeAttribute('src'); URL.revokeObjectURL(address); };
  image.src = address;
  try {
    await image.decode();
    return { image, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}

/** The stamps, before anything is drawn. They come with the page, so there is nothing to wait for but the decoder. */
export function prepareIllustrations(): Promise<void> {
  opening ??= decode(stampSheet, STAMPS.width, STAMPS.height).then(
    (sheet) => { stamps = sheet; },
    // Broken artwork cannot prevent the entire game from opening.
    (error: unknown) => console.warn('Illustrations unavailable; using the procedural portraits.', error),
  );
  return opening;
}

export const hasIllustration = (species: SpeciesId): boolean => stamps !== undefined && isIllustratedSpecies(species);
/** Whether the big sheet is here right now. If not, there is only the stamp, and that is blurred at the size of a fight. */
export const isSharp = (species: SpeciesId): boolean => actions.get(species) !== undefined;

const decodeSheet = (species: SpeciesId, priority?: RequestPriority): Promise<Decoded> =>
  decode(sheetOf(species), 3 * cellSizeOf(species), 3 * cellSizeOf(species), priority);

/** Fetches one big sheet, however long that takes. Never fails: without it, the stamp stays. */
export async function loadIllustration(species: SpeciesId): Promise<void> {
  await prepareIllustrations();
  if (!hasIllustration(species) || isSharp(species)) return;
  let task = pending.get(species);
  if (!task) {
    task = decodeSheet(species)
      .then((sheet) => actions.set(species, sheet), (error: unknown) => console.warn(`The big drawing of ${species} is unavailable; holding its stamp.`, error))
      .finally(() => pending.delete(species));
    pending.set(species, task);
  }
  await task;
}

/** On a bad line, a fight begins with blurred creatures. That is better than a fight that doesn't begin. */
const PATIENCE = 5000;
/** Await before showing a fighter or a working dam creature, never during a tween. The six latest sheets are kept rather than all 107. */
export async function prepareIllustrationActions(species: readonly SpeciesId[]): Promise<void> {
  let clock: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    Promise.all([...new Set(species)].map(loadIllustration)),
    new Promise((resolve) => (clock = setTimeout(resolve, PATIENCE))),
  ]);
  clearTimeout(clock);
}

/** One after the other, behind everything that somebody is waiting for. */
let errands: Promise<unknown> = Promise.resolve();
const later = (errand: () => Promise<unknown>): Promise<unknown> => (errands = errands.then(errand).catch(() => undefined));

const warmed = new Set<SpeciesId>();
/**
 * Whoever could be in the next fight is downloaded while you walk, and not unpacked. So most fights begin at once. If somebody has
 * asked their browser to save data, they get what they need and not what they might need.
 */
export function warmIllustrations(species: readonly SpeciesId[]): void {
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  for (const id of species) {
    const source = sheetOf(id);
    if (!source || source.startsWith('data:') || warmed.has(id)) continue;
    warmed.add(id);
    void later(() => download(source, 'low').catch(() => warmed.delete(id)));
  }
}

const asked = new Set<SpeciesId>();
/** Closed eyes for a creature on a map: true once they are here. Until then it keeps them open, and nobody notices. */
export function hasBlink(species: SpeciesId): boolean {
  if (blinks.has(species)) return true;
  if (!asked.has(species)) {
    asked.add(species);
    void later(async () => {
      const known = actions.get(species), sheet = known ?? await decodeSheet(species, 'low');
      blinks.set(species, cut(sheet, species, 'blink', STAMP_DETAIL));
      if (!known) sheet.dispose();
    }).then(() => asked.delete(species));
  }
  return false;
}

/** Explicit decoded-pixel budget; excludes temporary decodes and Phaser's separate texture cache. */
export function illustrationMemoryStats() {
  const pixels = ({ image }: Decoded) => image.width * image.height;
  const closed = [...blinks.values()].reduce((sum, { width, height }) => sum + width * height, 0);
  const retained = (stamps ? pixels(stamps) : 0) + closed + actions.values().reduce((sum, sheet) => sum + pixels(sheet), 0);
  return { stamps: stamps ? STAMPS.at.size : 0, blinks: blinks.size, actionAtlases: actions.size, actionLimit: ACTION_ATLAS_LIMIT, retainedBytes: retained * 4 };
}

function paint(image: CanvasImageSource, from: { x: number; y: number; size: number }, { size, left, top, span }: Framing, mirrored = false): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  if (mirrored) { ctx.translate(size, 0); ctx.scale(-1, 1); }
  ctx.drawImage(image, from.x, from.y, from.size, from.size, left, top, span, span);
  // Whoever paints on this canvas later would be mirrored as well.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  return canvas;
}
const cut = (sheet: Decoded, species: SpeciesId, pose: IllustrationPose, detail: number, mirrored = false): HTMLCanvasElement =>
  paint(sheet.image, frameCell(pose, cellSizeOf(species)), framingOf(species, detail), mirrored);

/** Every full-body drawing is a single frame, never a set of independently transformed limbs.
 *  The neutral art is always available, if need be as an enlarged stamp. Every other pose may be missing. */
export function illustrationCanvas(species: SpeciesId, pose: IllustrationPose, mirrored: boolean, detail: number): HTMLCanvasElement | undefined {
  if (!stamps || !hasIllustration(species)) return undefined;
  const { size } = framingOf(species, detail);
  const whole = { size, left: 0, top: 0, span: size };
  if (pose === 'rest' && detail <= STAMP_DETAIL) return paint(stamps.image, STAMPS.at.get(species)!, whole, mirrored);
  const sheet = actions.get(species);
  if (sheet) return cut(sheet, species, pose, detail, mirrored);
  if (pose === 'rest') return paint(stamps.image, STAMPS.at.get(species)!, whole, mirrored);
  const closed = pose === 'blink' && detail <= STAMP_DETAIL ? blinks.get(species) : undefined;
  return closed && paint(closed, { x: 0, y: 0, size: closed.width }, whole, mirrored);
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
  return framedEyes(species, mirrored);
}
