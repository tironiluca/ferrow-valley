import { SPECIES } from './creatures.ts';
import type { Creature, ElementId } from '../core/types.ts';
import type { Flag, StoryState } from './story.ts';

/*
 * What creatures can do outside of a fight, if somebody asks them properly. Four of these you have to learn, from steles that somebody
 * put up long ago. The other two just happen when the right creature is with you.
 *
 * None of them takes up one of the five moves. In the games that invented this, it did, and everybody ended up with one creature
 * that did all the gardening and never fought. Here it is a reason to have a mixed party: every element is good for something on the
 * map, and always two of them for the same thing, so nobody has to go looking for one particular creature.
 */

/** The ones on the steles. */
export type TaughtId = 'knot' | 'boulder' | 'ferry' | 'leap';
export type WonderId = TaughtId | 'light' | 'doubt';

export interface Wonder {
  /** Whoever is one of these can do it. Light is the exception: for that, you have to glow. */
  by: readonly ElementId[];
  /** Raised by reading the stele. Without one, nobody has to teach you. */
  flag?: Flag;
}

export const WONDERS: Record<WonderId, Wonder> = {
  /** Prometheus. A road in the dark. */
  light: { by: [] },
  /** The Gordian Knot. Thorns. One burns them, the other doesn't even slow down. */
  knot: { by: ['ember', 'iron'], flag: 'knowsKnot' },
  /** Sisyphus. Boulders. One was a boulder, the other grows under them. */
  boulder: { by: ['stone', 'moss'], flag: 'knowsBoulder' },
  /** Charon. Quiet water. */
  ferry: { by: ['tide', 'brew'], flag: 'knowsFerry' },
  /** Icarus. Gaps, but not wide ones. That was the whole point of the story. */
  leap: { by: ['gale', 'plain'], flag: 'knowsLeap' },
  /** Cassandra. Knows when something is wrong, and for once somebody listens. */
  doubt: { by: ['lore', 'dusk'] },
};
export const WONDER_IDS = Object.keys(WONDERS) as WonderId[];
export const TAUGHT = WONDER_IDS.filter((id): id is TaughtId => !!WONDERS[id].flag);

/** Being tired doesn't matter, as with light: nobody should have to stay on an island because of a headache. */
export function helpersFor(id: WonderId, creatures: readonly Creature[]): Creature[] {
  return creatures.filter(({ species }) => {
    const { element, glow } = SPECIES[species];
    return id === 'light' ? !!glow : WONDERS[id].by.includes(element);
  });
}
export const knows = (id: WonderId, { flags }: Pick<StoryState, 'flags'>): boolean => !WONDERS[id].flag || flags[WONDERS[id].flag];
export const canDo = (id: WonderId, s: Pick<StoryState, 'flags' | 'party'>): boolean => knows(id, s) && helpersFor(id, s.party).length > 0;
