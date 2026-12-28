import type { SpeciesId } from '../core/types.ts';
import type { ActionPose, CreaturePose } from './creatureActions.ts';

/** Drawn frame sheet. Cells share the scale and 20px ground inset of the procedural battle portraits. */
export const ILLUSTRATED_SIZE = 308;
export const ILLUSTRATED_FOOT = 288;
export const ILLUSTRATED_FRAMES = ['rest', 'ready', 'strike', 'guard', 'recoil', 'step-left', 'step-right', 'passing', 'blink'] as const;
export type IllustrationPose = (typeof ILLUSTRATED_FRAMES)[number];
interface EyeRegion { x: number; y: number; width: number; height: number }
/** Single registry of illustrated species and the centre/span of their actual neutral eyes, in atlas pixels. */
const EYES = {
  lancelynx: { x: 117, y: 104, width: 76, height: 27 },
  thatchling: { x: 138, y: 172, width: 78, height: 28 },
  gableback: { x: 93, y: 200, width: 65, height: 23 },
  mansaurd: { x: 78, y: 103, width: 35, height: 19 },
  peatchick: { x: 139, y: 108, width: 119, height: 46 },
  compostrich: { x: 138, y: 81, width: 36, height: 21 },
  mulchiraptor: { x: 98, y: 70, width: 40, height: 24 },
  weirling: { x: 116, y: 69, width: 81, height: 28 },
  weirwolf: { x: 113, y: 97, width: 45, height: 24 },
  fenriver: { x: 107, y: 156, width: 65, height: 24 },
  wickit: { x: 94, y: 181, width: 46, height: 48 },
  lampyre: { x: 80, y: 135, width: 66, height: 24 },
  beamoth: { x: 92, y: 117, width: 51, height: 23 },
  tickadee: { x: 78, y: 109, width: 72, height: 36 },
  clockatoo: { x: 125, y: 113, width: 37, height: 34 },
  grandfeather: { x: 122, y: 114, width: 49, height: 23 },
} satisfies Partial<Record<SpeciesId, EyeRegion>>;

// Kept separate from the browser loader so the documentation exporter and tests can use the same coordinates.
export type IllustratedSpecies = keyof typeof EYES;
export const ILLUSTRATED_SPECIES = Object.keys(EYES) as IllustratedSpecies[];
export const isIllustratedSpecies = (species: SpeciesId): species is IllustratedSpecies =>
  Object.hasOwn(EYES, species);
export const illustrationPath = (species: SpeciesId): string | undefined =>
  isIllustratedSpecies(species) ? `src/art/illustrated/${species}.webp` : undefined;

export function illustratedEyeRegion(species: IllustratedSpecies, mirrored: boolean): EyeRegion {
  const eyes = EYES[species];
  return { ...eyes, x: mirrored ? ILLUSTRATED_SIZE - eyes.x : eyes.x };
}

export function frameCell(pose: IllustrationPose): { x: number; y: number; size: number } {
  const frame = ILLUSTRATED_FRAMES.indexOf(pose);
  return { x: frame % 3 * ILLUSTRATED_SIZE, y: Math.floor(frame / 3) * ILLUSTRATED_SIZE, size: ILLUSTRATED_SIZE };
}

/** A continuous contact/passing/contact/passing cycle (swim strokes for water-bound creatures), neutral at the ends. */
export function illustratedWalkPose(progress: number, reverse = false, cycles = 1): CreaturePose {
  if (progress <= 0 || progress >= 1) return 'rest';
  const phase = Math.floor(progress * cycles * 4) % 4;
  if (phase % 2) return 'passing';
  return (phase === 0) !== reverse ? 'step-left' : 'step-right';
}

export function needsPassing(poses: readonly ActionPose[]): boolean {
  return poses.includes('step-left') || poses.includes('step-right');
}
