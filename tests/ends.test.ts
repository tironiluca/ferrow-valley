import { afterEach, describe, expect, it } from 'vitest';
import { looseEnds, type EndId } from '../src/core/ends.ts';
import { progressOf } from '../src/core/progress.ts';
import { SPECIES } from '../src/data/creatures.ts';
import { lampId, lampsOf, MAPS, type MapId } from '../src/data/map.ts';
import { FLAGS } from '../src/data/story.ts';
import { treasureId, TREASURES } from '../src/data/treasures.ts';
import type { SpeciesId } from '../src/core/types.ts';
import { newSession, type Session } from '../src/state.ts';
import { LANGUAGES, setLanguage, t, type Language } from '../src/text/index.ts';

/** "Did I miss something?" is a question the game has to be able to answer. */

afterEach(() => setLanguage('en'));

const spring = (): Session => {
  const session = newSession();
  for (const flag of FLAGS) session.flags[flag] = true;
  return session;
};
const end = (s: Session, id: EndId) => looseEnds(s).find((one) => one.id === id)!;
const MAP_IDS = Object.keys(MAPS) as MapId[];

describe('loose ends', () => {
  it('stay out of the way until there is nobody left to save', () => {
    expect(looseEnds(newSession())).toEqual([]);
  });

  it('count every legend there is, and know where the next one is', () => {
    const s = spring();
    const legends = (Object.keys(SPECIES) as SpeciesId[]).filter((id) => SPECIES[id].legendary);
    s.met = legends.filter((id) => id !== 'krakendelabra');
    expect(end(s, 'legends')).toMatchObject({ done: legends.length - 1, of: legends.length, left: [{ map: 'further', count: 1 }] });
    s.met = legends;
    expect(end(s, 'legends').left).toEqual([]);
  });

  it('say which lamps are still dark, and those are the ones that Progress counts', () => {
    const s = spring();
    const village = lampsOf('village').map((cell) => lampId('village', cell));
    s.lamps = MAP_IDS.flatMap((map) => lampsOf(map).map((cell) => lampId(map, cell))).filter((id) => !village.includes(id));
    expect(end(s, 'lamps').left).toEqual([{ map: 'village', count: village.length, buried: 0 }]);
    s.lamps.push(...village);
    expect(end(s, 'lamps').left).toEqual([]);
    const { points, worth } = progressOf(s).steps.find(({ id }) => id === 'lamps')!;
    expect(points).toBe(worth);
  });

  it('say how many treasures are buried, and stop when everything has been found', () => {
    const s = spring();
    const total = (of: 'count' | 'buried') => end(s, 'treasures').left.reduce((sum, one) => sum + one[of], 0);
    expect(total('count')).toBe(TREASURES.length);
    expect(total('buried')).toBe(TREASURES.filter(({ buried }) => buried).length);
    s.found = TREASURES.map(treasureId);
    expect(end(s, 'treasures')).toMatchObject({ done: TREASURES.length, left: [] });
  });

  it.each(Object.keys(LANGUAGES) as Language[])('have a name for every place in %s', (language) => {
    setLanguage(language);
    for (const map of MAP_IDS) {
      expect(t().ends.left({ map, count: 1, buried: 0 })).not.toMatch(/undefined|\(/);
      expect(t().ends.left({ map, count: 3, buried: 1 })).toMatch(/\(3, .*1/);
    }
  });
});
