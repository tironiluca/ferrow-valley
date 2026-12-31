import { SPECIES } from '../data/creatures.ts';
import { BEASTS, isBeast } from '../data/legends.ts';
import { lampId, lampsOf, MAPS, type MapId } from '../data/map.ts';
import type { Flag } from '../data/story.ts';
import { treasureId, TREASURES } from '../data/treasures.ts';
import type { Session } from '../state.ts';
import type { SpeciesId } from './types.ts';

/*
 * What is left, and where. As long as there is a story, this would only be a list of errands, so it turns up in spring, when nobody needs saving
 * any more and "did I miss something?" is a fair question. A game that lets you look for something has to be able to say that there is nothing left.
 *
 * It says which map and never which corner. Whoever comes along because you kept coming by isn't on here at all: see secrets.ts.
 */

const ENDS = ['legends', 'detours', 'treasures', 'lamps'] as const;
export type EndId = (typeof ENDS)[number];

export interface Left {
  map: MapId;
  count: number;
  /** How many of them you can't see. */
  buried: number;
}
export interface LooseEnd {
  id: EndId;
  done: number;
  of: number;
  left: readonly Left[];
}

/** Places that the story goes around if you do. */
const DETOURS: readonly (readonly [map: MapId, until: Flag])[] = [['mill', 'millDrained'], ['gorge', 'gorgeCrossed'], ['roof', 'roofSeen'], ['slipway', 'hildAsked']];

/** The one in the tall grass isn't in any particular place. She was seen on the Commons. */
const LEGENDS = (Object.keys(SPECIES) as SpeciesId[]).filter((id) => SPECIES[id].legendary);
const homeOf = (id: SpeciesId): MapId => (isBeast(id) ? BEASTS[id].map : 'commons');

export function looseEnds({ flags, found, lamps, met }: Pick<Session, 'flags' | 'found' | 'lamps' | 'met'>): LooseEnd[] {
  if (!flags.damMended) return [];
  const here = TREASURES.filter(({ since }) => !since || flags[since]);
  const all: Record<EndId, readonly { map: MapId; done: boolean; buried?: true }[]> = {
    legends: LEGENDS.map((id) => ({ map: homeOf(id), done: met.includes(id) })),
    detours: DETOURS.map(([map, until]) => ({ map, done: flags[until] })),
    treasures: here.map((one) => ({ map: one.map, done: found.includes(treasureId(one)), ...(one.buried && { buried: one.buried }) })),
    lamps: (Object.keys(MAPS) as MapId[]).flatMap((map) => lampsOf(map).map((cell) => ({ map, done: lamps.includes(lampId(map, cell)) }))),
  };
  return ENDS.map((id) => {
    const open = all[id].filter(({ done }) => !done);
    const left = [...new Set(open.map(({ map }) => map))].map((map) => {
      const there = open.filter((one) => one.map === map);
      return { map, count: there.length, buried: there.filter(({ buried }) => buried).length };
    });
    return { id, done: all[id].length - open.length, of: all[id].length, left };
  });
}
