import { EMBER } from './battlers/ember.ts';
import { LEGENDS } from './battlers/legends.ts';
import { MOSS } from './battlers/moss.ts';
import { PLAIN } from './battlers/plain.ts';
import { TIDE } from './battlers/tide.ts';
import type { SpeciesId } from '../core/types.ts';
import { SPECIES, stageOf } from '../data/creatures.ts';
import type { Sculpture } from './sculpt.ts';

/** The compiler notices if anybody is missing. */
const DRAWN: Record<SpeciesId, Sculpture> = { ...EMBER, ...MOSS, ...TIDE, ...PLAIN, ...LEGENDS };

/**
 * Small ones look at you, grown ones look down at you. All of them were drawn with the stare of a final form, and this takes some of it
 * back: wider eyes, less of a frown, and a round pupil instead of a slit. So the same three pictures go from sweet to magnificent.
 */
const FROWN = [0.4, 0.75, 1] as const;
/** A legend was never small. */
const FINAL = 2;
function atAge(sculpture: Sculpture, stage: number): Sculpture {
  if (stage === 2) return sculpture;
  const small = stage === 0;
  return {
    ...sculpture,
    parts: sculpture.parts.map((part) => {
      if (!('glare' in part)) return part;
      const { glare } = part;
      const { w, h, tilt, lid, pupil } = glare;
      return { ...part, glare: { ...glare, tilt: tilt * FROWN[stage]!, lid: lid * FROWN[stage]!, ...(small && { w: w * 1.02, h: Math.max(h, Math.min(h * 1.1, w * 0.95)), pupil: pupil === 'slit' ? 'dot' : pupil }) } };
    }),
  };
}
export const BATTLERS = Object.fromEntries((Object.keys(DRAWN) as SpeciesId[]).map((id) => [id, atAge(DRAWN[id], SPECIES[id].legendary ? FINAL : stageOf(id))])) as Record<SpeciesId, Sculpture>;
