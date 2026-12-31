import { describe, expect, it, vi } from 'vitest';
import { createCreature } from '../src/core/formulas.ts';
import { NO_MODIFIERS } from '../src/core/modifiers.ts';
import { seededRng } from '../src/core/rng.ts';
import { DIRECTIONS, directionTo, neighbour, type Cell } from '../src/core/world.ts';
import { KEEPERS, won } from '../src/data/challengers.ts';
import { rootOf, SPECIES } from '../src/data/creatures.ts';
import { examine } from '../src/data/finds.ts';
import { exitAt, habitatAt, hauntsOf, lampId, lampsOf, landingOf, ledgeAt, LEGENDARY, locals, MAPS, tileAt, tilesOf, wildlifeSites, type MapId } from '../src/data/map.ts';
import { doneAt } from '../src/data/obstacles.ts';
import { FLAGS, wildLimit, type Flag } from '../src/data/story.ts';
import { treasureAt } from '../src/data/treasures.ts';
import { canInspectWildlife, SIGN_SEARCH_STEPS, signInReach, visibleWildlife, wildlifeAt, wildlifeMeetingAt, wildlifeSearch, wildMeetingAt } from '../src/data/wildEncounters.ts';
import { asText, migrate, newSession, type Session } from '../src/state.ts';
import { en } from '../src/text/en.ts';
import { it as italian } from '../src/text/it.ts';
import { crowded, key } from './explore.ts';

const MAP_IDS = Object.keys(MAPS) as MapId[];
const SAFE: MapId[] = ['guild', 'mill', 'cellar', 'tallow', 'jospers', 'firstGlass', 'secondGlass', 'lords', 'counting', 'roof',
  'landing', 'asphodel', 'hill', 'hilltop', 'loom', 'lethe', 'farBank', 'stairs', 'lastStairs'];
const NATURAL: MapId[] = ['village', 'commons', 'further', 'road', 'echoCave', 'pool', 'highMeadow', 'waterfall', 'dam', 'gorge', 'icefall'];
const FIRST_DAY = newSession().flags;
const allLamps = (map: MapId) => lampsOf(map).map((cell) => lampId(map, cell));
const until = (flag?: Flag) => {
  const s = newSession();
  if (flag) for (const id of FLAGS.slice(0, FLAGS.indexOf(flag) + 1)) s.flags[id] = true;
  return s;
};
const finalFlags = () => until(FLAGS.at(-1)).flags;
const atMap = (map: MapId, flag?: Flag) => {
  const s = until(flag);
  s.map = map;
  s.lamps = allLamps(map);
  return s;
};

/** All places accessible on solid ground from an arrival. Never walk into another map or solve a puzzle automatically. */
function reachableFrom(s: Session, origins: readonly Cell[]): Set<string> {
  const field = crowded(s, s.map);
  const known = new Set<string>();
  const queue = [...origins];
  for (let cell = queue.pop(); cell; cell = queue.pop()) {
    if (known.has(key(cell))) continue;
    if (field.ground(cell) !== 'land' || field.thing(cell) || !field.isFree(cell)) continue;
    known.add(key(cell));
    for (const direction of DIRECTIONS) {
      const next = neighbour(cell, direction);
      if (!exitAt(s.map, next, s.flags)) queue.push(next);
    }
  }
  return known;
}

describe('wildlife habitat audit', () => {
  it('covers every natural map while settlements, puzzle rooms and the underworld stay completely safe', () => {
    const flags = finalFlags();
    expect(MAP_IDS.filter((map) => wildlifeSites(map, flags).length > 0).sort()).toEqual([...NATURAL].sort());
    expect(NATURAL.flatMap((map) => wildlifeSites(map, flags))).toHaveLength(24);
    for (const map of SAFE) {
      expect(wildlifeSites(map, flags)).toEqual([]);
      for (const [y, row] of tilesOf(map, flags).entries()) for (const x of [...row].keys()) {
        expect(habitatAt(map, { x, y }, [], flags), map).toBeUndefined();
      }
    }
    for (const map of ['highMeadow', 'waterfall', 'dam', 'gorge', 'icefall', 'pool'] as const) {
      for (const [y, row] of tilesOf(map, flags).entries()) for (const x of [...row].keys()) {
        expect(habitatAt(map, { x, y }, [], flags), map).toBeUndefined();
      }
    }
  });

  it('keeps new signs off paths, exits, occupied cells, treasures and active puzzles in every story edition', () => {
    for (const flag of [undefined, ...FLAGS]) {
      for (const map of NATURAL) {
        const s = atMap(map, flag);
        const sites = wildlifeSites(map, s.flags, s.lamps);
        if (!sites.length) continue;
        const field = crowded(s, map);
        expect(visibleWildlife(s, field), `${map} at ${flag}`).toEqual(sites);
        const cells = new Set<string>();
        const marks = new Set<string>();
        for (const { cell, mark, sign } of sites) {
          const label = `${map} at ${flag}, ${key(cell)}`;
          expect(cells.has(key(cell)), label).toBe(false);
          cells.add(key(cell));
          expect(marks.has(key(mark)), label).toBe(false);
          marks.add(key(mark));
          const tile = tileAt(map, cell, s.flags);
          const reedyBank = sign === 'ripples' && tile === 'r';
          expect('.,_'.includes(tile) || reedyBank, label).toBe(true);
          if (sign === 'ripples') {
            expect(tileAt(map, mark, s.flags), label).toBe('~');
            expect(field.ground(mark), label).toBe('water');
            expect(directionTo(cell, mark), label).toBeTruthy();
            expect(field.thing(mark), label).toBeUndefined();
          } else if (sign === 'tree') {
            expect(tileAt(map, mark, s.flags), label).toBe('T');
            expect(field.ground(mark), label).toBe('none');
            expect(directionTo(cell, mark), label).toBeTruthy();
          } else expect(mark, label).toEqual(cell);
          expect(field.ground(cell), label).toBe('land');
          expect(exitAt(map, cell, s.flags), label).toBeUndefined();
          expect(treasureAt(map, cell, s), label).toBeUndefined();
          expect(examine(map, cell, s), label).toBeUndefined();
          expect(doneAt(s, cell), label).toBeUndefined();
          if (!reedyBank) expect(habitatAt(map, cell, s.lamps, s.flags), label).toBeUndefined();
          else expect(['commons', 'further'], label).toContain(map);
        }
      }
    }
  });

  it('keeps each sign reachable on foot in its cleared habitat without crossing a puzzle or riding across water', () => {
    const flags = finalFlags();
    for (const map of NATURAL) {
      const s = atMap(map, FLAGS.at(-1));
      const origins = MAP_IDS.flatMap((from) => MAPS[from].exits.filter((exit) => exit.to === map && (!exit.needs || flags[exit.needs])).map((exit) => exit.arrive));
      for (const site of wildlifeSites(map, flags, s.lamps)) {
        const reachable = reachableFrom(s, map === 'waterfall' ? [landingOf(ledgeAt(site.cell))] : origins);
        expect(reachable.has(key(site.cell)), `${map} ${key(site.cell)}`).toBe(true);
      }
    }
    for (const map of ['village', 'commons', 'further'] as const) {
      const s = atMap(map);
      const origins = MAP_IDS.flatMap((from) => MAPS[from].exits.filter((exit) => exit.to === map && !exit.needs).map((exit) => exit.arrive));
      const reachable = reachableFrom(s, origins);
      for (const site of wildlifeSites(map, FIRST_DAY)) expect(reachable.has(key(site.cell)), `${map} ${key(site.cell)}`).toBe(true);
    }
  });

  it('unlocks signs only when the appropriate story, light or trial is finished', () => {
    const s = newSession();
    expect(wildlifeSites('village', s.flags).some(({ habitat }) => habitat.haunt === 'villageBank')).toBe(false);
    s.flags.millRunning = true;
    expect(wildlifeSites('village', s.flags)).toHaveLength(2);
    expect(wildlifeSites('road', s.flags, [])).toEqual([]);
    expect(wildlifeSites('road', s.flags, allLamps('road'))).toHaveLength(2);
    for (const map of ['echoCave', 'pool', 'highMeadow', 'waterfall', 'gorge', 'icefall', 'dam'] as const) expect(wildlifeSites(map, s.flags)).toEqual([]);
    s.flags.highSeen = true;
    expect(wildlifeSites('echoCave', s.flags)).toHaveLength(2);
    expect(wildlifeSites('pool', s.flags)).toHaveLength(1);
    expect(wildlifeSites('highMeadow', s.flags)).toEqual([]);
    s.flags.laboursSeen = true;
    expect(wildlifeSites('highMeadow', s.flags)).toHaveLength(2);
    for (const keeper of KEEPERS) {
      s.flags[won(keeper)] = true;
      for (const site of wildlifeSites('waterfall', s.flags)) expect(s.flags[won(KEEPERS[ledgeAt(site.cell)]!)]).toBe(true);
    }
    expect(wildlifeSites('waterfall', s.flags)).toHaveLength(5);
    s.flags.damSeen = s.flags.damMended = true;
    for (const map of ['gorge', 'icefall', 'dam'] as const) expect(wildlifeSites(map, s.flags).length).toBeGreaterThan(0);
  });

  it('has real weighted regional species, complete translated hints and preload lists', () => {
    const flags = finalFlags();
    const signatures = new Set<string>();
    for (const map of NATURAL) {
      for (const { habitat } of wildlifeSites(map, flags)) {
        const { rows, haunt } = habitat;
        expect(rows.length).toBeGreaterThanOrEqual(3);
        expect(rows.reduce((sum, row) => sum + row.weight, 0)).toBe(100);
        expect(new Set(rows.map(({ species }) => species)).size).toBe(rows.length);
        signatures.add(rows.map(({ species, weight }) => `${species}:${weight}`).join(','));
        for (const { species, min, max, weight } of rows) {
          expect(SPECIES[species]).toBeDefined();
          expect(SPECIES[species].legendary).toBeFalsy();
          expect(rootOf(species)).not.toBe('sootkit');
          expect(min).toBeGreaterThanOrEqual(1);
          expect(max).toBeGreaterThanOrEqual(min);
          expect(max).toBeLessThanOrEqual(100);
          expect(weight).toBeGreaterThan(0);
          expect(locals(map, flags)).toContain(species);
          expect(hauntsOf(species)).toContain(haunt);
          expect(en.book.where[haunt]).toBeTruthy();
          expect(italian.book.where[haunt]).toBeTruthy();
        }
        expect(Math.max(...rows.map(({ weight }) => weight))).toBeGreaterThan(Math.min(...rows.map(({ weight }) => weight)));
      }
    }
    expect(signatures.size).toBeGreaterThanOrEqual(15);
  });
});

describe('deliberately searching wildlife', () => {
  const setup = () => {
    const s = atMap('village', 'millRunning');
    s.stepsSinceBattle = SIGN_SEARCH_STEPS;
    s.missedLegendary = 8;
    const site = wildlifeSites(s.map, s.flags)[0]!;
    s.cell = site.cell;
    return { s, site, field: crowded(s, s.map) };
  };

  it('does not ambush the player when walking onto signs or consume RNG outside an eligible search', () => {
    const { s, site, field } = setup();
    const rng = vi.fn(() => 0);
    expect(wildMeetingAt(s, { cell: site.cell, ground: 'land', hidden: false }, NO_MODIFIERS, rng)).toBeUndefined();
    s.stepsSinceBattle = SIGN_SEARCH_STEPS - 1;
    expect(wildlifeSearch(s, field, site.cell).kind).toBe('quiet');
    expect(wildlifeMeetingAt(s, field, site.cell, NO_MODIFIERS, rng)).toBeUndefined();
    s.stepsSinceBattle = SIGN_SEARCH_STEPS;
    s.unseen = 1;
    expect(wildlifeSearch(s, field, site.cell).kind).toBe('hidden');
    expect(wildlifeMeetingAt(s, field, site.cell, NO_MODIFIERS, rng)).toBeUndefined();
    s.unseen = 0;
    s.cell = { x: 11, y: 12 };
    expect(wildlifeMeetingAt(s, field, site.cell, NO_MODIFIERS, rng)).toBeUndefined();
    expect(rng).not.toHaveBeenCalled();
  });

  it('requires solid ground and an unoccupied site', () => {
    const { s, site, field } = setup();
    expect(wildlifeSearch(s, field, site.cell).kind).toBe('ready');
    expect(wildlifeSearch(s, field, site.mark).kind).toBe('ready');
    expect(wildlifeSearch(s, { ...field, ground: (cell) => key(cell) === key(s.cell) ? 'water' : field.ground(cell) }, site.cell).kind).toBe('unavailable');
    expect(wildlifeSearch(s, { ...field, isFree: (cell) => key(cell) !== key(site.cell) }, site.cell).kind).toBe('unavailable');
    expect(wildlifeSearch(s, { ...field, thing: (cell) => key(cell) === key(site.cell) ? 'boulder' : undefined }, site.cell).kind).toBe('unavailable');
  });

  it('investigates aquatic signs from the adjacent bank by either target, never from water or distant land', () => {
    const s = atMap('village', 'millRunning');
    s.stepsSinceBattle = SIGN_SEARCH_STEPS;
    const site = wildlifeSites(s.map, s.flags).find(({ sign }) => sign === 'ripples')!;
    const field = crowded(s, s.map);
    s.cell = site.cell;
    expect(wildlifeAt(visibleWildlife(s, field), site.mark)).toEqual(site);
    expect(canInspectWildlife(field, s.cell, site)).toBe(true);
    expect(wildlifeSearch(s, field, site.cell)).toEqual({ kind: 'ready', site });
    expect(wildlifeSearch(s, field, site.mark)).toEqual({ kind: 'ready', site });
    expect(wildlifeMeetingAt(s, field, site.mark, NO_MODIFIERS, () => 0)?.wild.species).toBe('canoodle');
    const changed = { ...field, ground: (cell: Cell) => key(cell) === key(site.mark) ? 'land' as const : field.ground(cell) };
    expect(visibleWildlife(s, changed)).not.toContainEqual(site);
    s.cell = site.mark;
    expect(wildlifeSearch(s, field, site.mark).kind).toBe('unavailable');
    s.cell = neighbour(site.cell, 'left');
    expect(wildlifeSearch(s, field, site.mark).kind).toBe('unavailable');
  });

  it('keeps Ballotross odds and miss counter on the original encounter system; native signs are deterministic and save-compatible', () => {
    const { s, site, field } = setup();
    const before = structuredClone(s);
    const meeting = wildlifeMeetingAt(s, field, site.cell, NO_MODIFIERS, () => 0)!;
    expect(meeting).toMatchObject({ wild: { species: 'thatchling', level: 3 }, foe: 'calm', missedLegendary: 8 });
    expect(wildMeetingAt(s, { cell: { x: 5, y: 3 }, ground: 'land', hidden: false }, NO_MODIFIERS, () => 0)?.wild.species).toBe(LEGENDARY.species);
    expect(s).toEqual(before);
    expect(migrate(JSON.parse(asText(s)))).toEqual(before);
    expect(wildlifeMeetingAt(s, field, site.cell, NO_MODIFIERS, seededRng(12))).toEqual(wildlifeMeetingAt(s, field, site.cell, NO_MODIFIERS, seededRng(12)));
  });

  it('uses the existing adaptive cap and encounter style and rewards rare-species skill after joining the legend', () => {
    const s = atMap('further', 'millRunning');
    s.stepsSinceBattle = SIGN_SEARCH_STEPS;
    s.party = [createCreature('thatchling', 99)];
    const site = wildlifeSites(s.map, s.flags).find(({ habitat }) => habitat.haunt === 'furtherBank')!;
    s.cell = site.cell;
    const meeting = wildlifeMeetingAt(s, crowded(s, s.map), site.cell, NO_MODIFIERS, () => 0)!;
    expect(meeting.wild.level).toBe(wildLimit(s));
    expect(meeting.foe).toBe('saving');

    const { s: early, site: tracks, field } = setup();
    early.met.push(LEGENDARY.species);
    const countRare = (rate: number) => {
      const rng = seededRng(22);
      return Array.from({ length: 600 }, () => wildlifeMeetingAt(early, field, tracks.cell, { ...NO_MODIFIERS, legendaryRate: rate }, rng)!.wild.species)
        .filter((species) => species === 'wickit').length;
    };
    expect(countRare(3)).toBeGreaterThan(countRare(1) * 2);
  });
});

describe('what the action button is for, on a bank with ripples', () => {
  const bank = () => {
    const s = atMap('village', 'millRunning');
    const field = crowded(s, 'village');
    const site = visibleWildlife(s, field).find(({ sign }) => sign === 'ripples')!;
    s.cell = site.cell;
    return { s, field, site };
  };
  const elsewhere = ({ cell, mark }: { cell: Cell; mark: Cell }) => DIRECTIONS.map((d) => neighbour(cell, d)).find((c) => key(c) !== key(mark))!;

  it('takes you across as long as the wildlife is quiet or cannot see you', () => {
    const { s, field, site } = bank();
    s.stepsSinceBattle = 0;
    expect(signInReach(s, field, site.mark, true)).toBeUndefined();
    s.stepsSinceBattle = SIGN_SEARCH_STEPS;
    s.unseen = 5;
    expect(signInReach(s, field, site.mark, true)).toBeUndefined();
  });

  it('shows you fresh ripples first, but only the ones that you are looking at', () => {
    const { s, field, site } = bank();
    s.stepsSinceBattle = SIGN_SEARCH_STEPS;
    expect(signInReach(s, field, site.mark, true)).toBe(site);
    expect(signInReach(s, field, elsewhere(site), true)).toBeUndefined();
  });

  it('tells you about any sign in reach if there is nothing else to do', () => {
    const { s, field, site } = bank();
    s.stepsSinceBattle = 0;
    expect(signInReach(s, field, site.mark, false)).toBe(site);
    expect(signInReach(s, field, elsewhere(site), false)).toBe(site);
  });
});

describe('where the Roll of Honour sends you', () => {
  it('still says that somebody grows into this, if all you could find of them otherwise are tracks', () => {
    expect(hauntsOf('weirwolf')[0]).toBe('grown');
    expect(hauntsOf('belfright')[0]).toBe('grown');
    expect(hauntsOf('weirwolf')).toContain('highBank');
    expect(hauntsOf('weirling')).not.toContain('grown');
  });

  it('never leaves a page without a place to look, and never names one twice', () => {
    for (const id of Object.keys(SPECIES) as (keyof typeof SPECIES)[]) {
      const haunts = hauntsOf(id);
      expect(haunts.length, id).toBeGreaterThan(0);
      expect(new Set(haunts).size, id).toBe(haunts.length);
    }
  });
});
