import type { SpeciesId } from '../core/types.ts';
import type { ActionPose, CreaturePose } from './creatureActions.ts';

/** Drawn frame sheet. Cells share the scale and 20px ground inset of the procedural battle portraits. */
export const ILLUSTRATED_SIZE = 308;
export const ILLUSTRATED_FOOT = 288;
export const LANCELYNX_FRAMES = ['rest', 'ready', 'strike', 'guard', 'recoil', 'step-left', 'step-right', 'passing', 'blink'] as const;
export type IllustrationPose = (typeof LANCELYNX_FRAMES)[number];
// Kept separate from the browser loader so the documentation exporter and tests can use the same coordinates.
export const illustrationPath = (species: SpeciesId): string | undefined => species === 'lancelynx' ? 'src/art/illustrated/lancelynx.webp' : undefined;

export function frameCell(pose: IllustrationPose): { x: number; y: number; size: number } {
  const frame = LANCELYNX_FRAMES.indexOf(pose);
  return { x: frame % 3 * ILLUSTRATED_SIZE, y: Math.floor(frame / 3) * ILLUSTRATED_SIZE, size: ILLUSTRATED_SIZE };
}

/** A continuous contact/passing/contact/passing cycle, and explicit neutral frames at the ends. */
export function illustratedWalkPose(progress: number, reverse = false, cycles = 1): CreaturePose {
  if (progress <= 0 || progress >= 1) return 'rest';
  const phase = Math.floor(progress * cycles * 4) % 4;
  if (phase % 2) return 'passing';
  return (phase === 0) !== reverse ? 'step-left' : 'step-right';
}

export function needsPassing(poses: readonly ActionPose[]): boolean {
  return poses.includes('step-left') || poses.includes('step-right');
}
