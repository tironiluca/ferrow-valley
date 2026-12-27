import type { SpeciesId } from '../core/types.ts';
import type { ActionPose, CreaturePose } from './creatureActions.ts';

/** Drawn frame sheet. Cells share the scale and 20px ground inset of the procedural battle portraits. */
export const ILLUSTRATED_SIZE = 308;
export const ILLUSTRATED_FOOT = 288;
export const ILLUSTRATED_FRAMES = ['rest', 'ready', 'strike', 'guard', 'recoil', 'step-left', 'step-right', 'passing', 'blink'] as const;
export type IllustrationPose = (typeof ILLUSTRATED_FRAMES)[number];
// Kept separate from the browser loader so the documentation exporter and tests can use the same coordinates.
export const ILLUSTRATED_SPECIES = ['lancelynx', 'thatchling', 'peatchick', 'weirling'] as const satisfies readonly SpeciesId[];
export type IllustratedSpecies = (typeof ILLUSTRATED_SPECIES)[number];
export const isIllustratedSpecies = (species: SpeciesId): species is IllustratedSpecies =>
  (ILLUSTRATED_SPECIES as readonly SpeciesId[]).includes(species);
export const illustrationPath = (species: SpeciesId): string | undefined =>
  isIllustratedSpecies(species) ? `src/art/illustrated/${species}.webp` : undefined;

interface EyeRegion { x: number; y: number; width: number; height: number }
/** Centre and span of the actual neutral eyes, in atlas pixels. */
const EYES: Record<IllustratedSpecies, EyeRegion> = {
  lancelynx: { x: 117, y: 104, width: 76, height: 27 },
  thatchling: { x: 138, y: 172, width: 78, height: 28 },
  peatchick: { x: 139, y: 108, width: 119, height: 46 },
  weirling: { x: 116, y: 69, width: 81, height: 28 },
};
export function illustratedEyeRegion(species: IllustratedSpecies, mirrored: boolean): EyeRegion {
  const eyes = EYES[species];
  return { ...eyes, x: mirrored ? ILLUSTRATED_SIZE - eyes.x : eyes.x };
}

export function frameCell(pose: IllustrationPose): { x: number; y: number; size: number } {
  const frame = ILLUSTRATED_FRAMES.indexOf(pose);
  return { x: frame % 3 * ILLUSTRATED_SIZE, y: Math.floor(frame / 3) * ILLUSTRATED_SIZE, size: ILLUSTRATED_SIZE };
}

/** A continuous contact/passing/contact/passing cycle (swim strokes for Weirling), neutral at the ends. */
export function illustratedWalkPose(progress: number, reverse = false, cycles = 1): CreaturePose {
  if (progress <= 0 || progress >= 1) return 'rest';
  const phase = Math.floor(progress * cycles * 4) % 4;
  if (phase % 2) return 'passing';
  return (phase === 0) !== reverse ? 'step-left' : 'step-right';
}

export function needsPassing(poses: readonly ActionPose[]): boolean {
  return poses.includes('step-left') || poses.includes('step-right');
}
