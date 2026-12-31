import { afterEach, describe, expect, it } from 'vitest';
import { canDo, isDuel, startBattle, step } from '../src/core/battle.ts';
import { bestOf, createCreature, peakOf, recruitChance, strengthOf } from '../src/core/formulas.ts';
import { evenGifts, gradeOf, MOST, rollGifts } from '../src/core/gifts.ts';
import { movesOf, repertoire } from '../src/core/moves.ts';
import { NO_MODIFIERS } from '../src/core/modifiers.ts';
import { pick, seededRng } from '../src/core/rng.ts';
import { simulateTeams } from '../src/core/simulate.ts';
import { aweOf, canLeave, teamOf } from '../src/core/team.ts';
import { DIRECTIONS, neighbour } from '../src/core/world.ts';
import { WANTS, type SpeciesId } from '../src/core/types.ts';
import { arrivalsAt } from '../src/data/arrivals.ts';
import { challenger, KEEPERS, won, type KeeperId } from '../src/data/challengers.ts';
import { mortalBest, SPECIES, totalOf } from '../src/data/creatures.ts';
import { AWE, beast, BEAST_IDS, BEASTS, heard, isBeast, joined, solved } from '../src/data/legends.ts';
import { hauntsOf, LEGENDARY, LEGENDARY_TALENT, MAPS, type MapId } from '../src/data/map.ts';
import { FLAGS, isAwake, objective, type Flag } from '../src/data/story.ts';
import { talkTo } from '../src/data/talks.ts';
import { whereIs } from '../src/data/whereabouts.ts';
import { migrate, newSession, type Session } from '../src/state.ts';
import { LANGUAGES, setLanguage, t, type Language } from '../src/text/index.ts';
import { EVERY_LOCK, flood, isAside, key, teach, NEW_PLACES, SEVENTH } from './explore.ts';

/** Four beasts, far above everybody else, and a crown on whatever has their name on it. */

afterEach(() => setLanguage('en'));

const ALL = Object.keys(SPECIES) as SpeciesId[];
const EVERY_LANGUAGE = Object.keys(LANGUAGES) as Language[];

/** Spring, and this many trials passed. */
const ordinary = (laurels: number, ...more: Flag[]): Session => {
  const session = newSession();
  for (const flag of FLAGS) session.flags[flag] = !/^(heard|joined|beat)/.test(flag) && !SEVENTH.includes(flag);
  for (const flag of ['beatTobin', 'beatTollwether', ...KEEPERS.slice(0, laurels).map(won), ...(more.includes('wayDownDone') ? SEVENTH : []), ...more] as Flag[]) session.flags[flag] = true;
  session.flags.catLeft = false;
  return session;
};
const spring = ordinary;
/** Six who have grown up. No legends, and no particular plan. */
const SIX: readonly SpeciesId[] = ['quetzalcoatlas', 'mansaurd', 'cathedracula', 'fenriver', 'leviatap', 'swinferno'];
const gifted = (seed: number) => rollGifts(seededRng(seed), LEGENDARY_TALENT);

describe('the legends', () => {
  it('are the Ballotross and five beasts, and none of them grows into anything, or out of anything', () => {
    expect(ALL.filter((id) => SPECIES[id].legendary)).toEqual([LEGENDARY.species, ...BEAST_IDS]);
    for (const id of BEAST_IDS) {
      expect(SPECIES[id].evolution, id).toBeUndefined();
      expect(ALL.filter((other) => SPECIES[other].evolution?.into === id), id).toEqual([]);
    }
  });

  it('have far more than anybody else can grow into, and the last one has the most', () => {
    for (const id of BEAST_IDS) expect(totalOf(id), id).toBeGreaterThan(mortalBest() * 1.28);
    expect(BEAST_IDS.map(totalOf)).toEqual(BEAST_IDS.map(totalOf).sort((a, b) => a - b));
    // Not one record, but no hole either: nothing about them is below what a grown-up usually has.
    const grown = ALL.filter((id) => !SPECIES[id].legendary && !SPECIES[id].evolution);
    for (const id of BEAST_IDS) {
      for (const stat of Object.keys(evenGifts()) as (keyof ReturnType<typeof evenGifts>)[]) {
        const usual = grown.reduce((sum, other) => sum + SPECIES[other].stats[stat], 0) / grown.length;
        expect(SPECIES[id].stats[stat], `${id}, ${stat}`).toBeGreaterThan(usual * 0.75);
      }
    }
  });

  it('are above everybody else, all five of them. She takes until level 40, or there would be no chapter two', () => {
    const [mortal, hers] = [mortalBest(), totalOf(LEGENDARY.species)];
    expect(hers).toBeGreaterThan(mortal * 1.2);
    for (const id of BEAST_IDS) expect(totalOf(id), id).toBeGreaterThan(hers);
    const strongest = (level: number) => Math.max(...ALL.filter((id) => !SPECIES[id].legendary).map((id) => strengthOf(createCreature(id, level))));
    expect(strengthOf(createCreature(LEGENDARY.species, 8))).toBeLessThan(strongest(8));
    expect(strengthOf(createCreature(LEGENDARY.species, 40))).toBeGreaterThan(strongest(40) * 1.2);
    // Whoever has had her for longer finds it in the list of moves.
    expect([39, 40, 60].map((level) => repertoire(createCreature(LEGENDARY.species, level)).includes('unanimous'))).toEqual([false, true, true]);
  });

  it('don’t make everybody else’s bars look short', () => {
    for (const stat of ['attack', 'spirit'] as const) expect(bestOf(stat, 5), stat).toBeLessThan(peakOf(createCreature('ragnarook', 5, 'rest', { ...evenGifts(), [stat]: MOST }))[stat]);
  });

  it('come with three moves that nobody else has, and know all of them when you meet', () => {
    for (const id of BEAST_IDS) {
      const own = SPECIES[id].moves.map((known) => known.id).filter((move) => ALL.every((other) => other === id || SPECIES[other].moves.every((known) => known.id !== move)));
      expect(own, id).toHaveLength(3);
      const ready = movesOf(createCreature(id, beast(id).level)).map((move) => move.id);
      for (const move of own) expect(ready, `${id}, ${move}`).toContain(move);
    }
  });

  it('are never below a B, and never leave', () => {
    for (const id of BEAST_IDS) {
      const all = Array.from({ length: 100 }, (_, i) => createCreature(id, beast(id).level, 'rest', gifted(i)));
      expect(all.every((c) => ['B', 'A', 'S', 'S+'].includes(gradeOf(c))), id).toBe(true);
      expect(all.some(canLeave), id).toBe(false);
    }
  });
});

describe('where the beasts wait', () => {
  it('nobody sees them before spring, or before you have the laurels', () => {
    for (const id of BEAST_IDS) {
      const { laurels, since } = beast(id);
      const spring = (count: number, ...flags: Flag[]) => ordinary(count, ...flags, ...(since ? [since] : []));
      // One of them has a job, and doesn't leave the gate until nobody is standing in front of it any more.
      if (since) expect([isAwake(id, ordinary(10)), whereIs(id, ordinary(10))], id).toEqual([false, undefined]);
      // One of them has never heard of the Waterfall. It asks for something else.
      if (laurels) expect([isAwake(id, spring(laurels - 1)), whereIs(id, spring(laurels - 1))], id).toEqual([false, undefined]);
      expect(isAwake(id, spring(laurels)), id).toBe(true);
      expect(whereIs(id, spring(laurels)), id).toMatchObject({ map: beast(id).map, creature: id });
      const winter = spring(laurels);
      winter.flags.damMended = false;
      expect(whereIs(id, winter), id).toBeUndefined();
      expect(whereIs(id, spring(laurels, joined(id))), id).toBeUndefined();
    }
  });

  it('you can stand in front of every one of them, with friends who can swim', () => {
    const session = { ...teach(spring(10, 'wayDownDone')), opened: EVERY_LOCK };
    const reach = flood(session);
    for (const id of BEAST_IDS) {
      const { map, cell, size: [wide, deep] } = beast(id);
      const cells = Array.from({ length: wide * deep }, (_, i) => ({ x: cell.x + (i % wide), y: cell.y + Math.floor(i / wide) }));
      expect(cells.some((at) => DIRECTIONS.some((dir) => reach.get(map)!.has(key(neighbour(at, dir))))), id).toBe(true);
      // And nobody is locked in or out because something this big has sat down.
      const without = flood({ ...teach(spring(10, 'wayDownDone', ...BEAST_IDS.map(joined))), opened: EVERY_LOCK });
      for (const place of without.keys()) expect(reach.has(place), `${place}, ${id}`).toBe(true);
    }
  });

  it('the valley tells you once when one wakes up, wherever you are outside, and never in winter', () => {
    const said = (session: Session, map: MapId) => arrivalsAt(map, session).flatMap(({ sets }) => (sets && /^heard/.test(sets) ? [sets] : []));
    for (const id of BEAST_IDS) {
      const { laurels, since } = beast(id);
      const spring = (count: number, ...flags: Flag[]) => ordinary(count, ...flags, ...(since ? [since] : []));
      const before = BEAST_IDS.filter((other) => beast(other).laurels < laurels).map(heard);
      for (const map of ['village', 'commons', 'dam'] as const) {
        expect(said(spring(laurels, ...before), map), map).toContain(heard(id));
        expect(said(spring(laurels, ...before, heard(id)), map), map).not.toContain(heard(id));
        if (laurels) expect(said(spring(laurels - 1, ...before), map), map).not.toContain(heard(id));
      }
      expect(MAPS.guild.indoor && said(spring(laurels), 'guild')).toEqual([]);
    }
  });

  it('after the Labours, the way leads to one after the other, and then it is over', () => {
    const session = spring(10, 'wayDownDone');
    for (const id of BEAST_IDS) {
      expect(objective(session)).toMatchObject({ npc: id });
      session.flags[joined(id)] = true;
    }
    expect(objective(session).npc).toBeUndefined();
  });

  it('it is your idea to step forward, and you know the level before you do', () => {
    for (const language of EVERY_LANGUAGE) {
      setLanguage(language);
      for (const id of BEAST_IDS) {
        const [yes, no] = talkTo(id, spring(10)).choice!.options;
        expect(yes).toMatchObject({ then: 'beast' });
        expect(yes!.detail).toContain(String(beast(id).level));
        expect(no!.then).toBeUndefined();
        // The Roll of Honour knows the way as well.
        expect(hauntsOf(id)).toEqual([id]);
        if (beast(id).laurels) expect(t().book.where[id]).toContain(String(beast(id).laurels));
      }
    }
  });
});

describe('facing a beast', () => {
  const fight = (id: (typeof BEAST_IDS)[number], level: number, player: 'careful' | 'careless') => {
    const rates = [1, 2, 3, 4].map((seed) => simulateTeams(SIX.map((species) => ({ species, level })), [{ species: id, level: beast(id).level, gifts: gifted(seed) }], { foe: 'legend' }, 25, player).winRate);
    return rates.reduce((a, b) => a + b, 0) / rates.length;
  };

  it('takes a whole team that knows what it is doing. Pressing buttons gets you nowhere', () => {
    for (const id of BEAST_IDS) {
      const { level } = beast(id);
      expect(fight(id, level, 'careful'), id).toBeGreaterThan(0.12);
      expect(fight(id, level, 'careful'), id).toBeLessThan(0.97);
      expect(fight(id, level, 'careless'), id).toBeLessThan(0.3);
    }
  });

  it('nobody beats one alone', () => {
    for (const id of BEAST_IDS) {
      const { level } = beast(id);
      for (const species of SIX) expect(simulateTeams([{ species, level }], [{ species: id, level }], { foe: 'legend' }, 60).winRate, `${species} against ${id}`).toBeLessThan(0.35);
    }
  });

  it('saves up like a rival, but it listens like somebody in the grass', () => {
    const party = SIX.map((species) => createCreature(species, 45));
    const state = startBattle(party, createCreature('fafnirvana', 45, 'rest'), { foe: 'legend', vows: { plain: 5, solemn: 1, gold: 1 }, items: { ...newSession().items, apple: 1 } });
    expect(isDuel(state)).toBe(false);
    expect(state.foeGlory).toBeGreaterThan(0);
    expect(canDo(state, { type: 'offer', offer: 'rest' })).toBe(true);
    const fed = step(state, { type: 'item', item: 'apple' }, () => 0.99).state;
    expect(step(fed, { type: 'offer', offer: 'meal' }, () => 0.99).state.phase).toBe('recruited');
  });

  it('is hard to win over, and not a matter of luck once you have done everything right', () => {
    for (const id of BEAST_IDS) {
      const wild = createCreature(id, beast(id).level, pick(WANTS, seededRng(1)));
      const tired = { ...wild, hp: 1 };
      const mine = createCreature('dreadnoodle', beast(id).level);
      expect(recruitChance(mine, wild, wild.want), `${id}, fresh`).toBeLessThan(0.05);
      // The best vow there is, on its last legs, with glory. A biscuit doubles that.
      expect(recruitChance(mine, tired, wild.want, 3, NO_MODIFIERS, 'gold'), `${id}, everything right`).toBeGreaterThan(0.3);
    }
  });
});

describe('a beast on your side', () => {
  const LATE = KEEPERS.slice(4) as readonly KeeperId[];
  const best = (id: KeeperId) => Math.max(...challenger(id).team.map(({ level }) => level));
  const rate = (id: KeeperId, below: number, beasts: number) => {
    const level = best(id) - below;
    const have = BEAST_IDS.filter((b) => beast(b).laurels <= KEEPERS.indexOf(id)).slice(0, beasts);
    const party = SIX.map((species, i) => (have[i] ? createCreature(have[i]!, Math.max(level, beast(have[i]!).level), 'rest', gifted(i)) : createCreature(species, level)));
    return simulateTeams(party, teamOf(id, party), { foe: 'rival' }, 120).winRate;
  };
  const average = (all: readonly number[]) => all.reduce((a, b) => a + b, 0) / all.length;

  it('makes the keepers stop holding back, by the same for each of them. Nobody else cares', () => {
    const plain = SIX.map((species) => createCreature(species, 50));
    const one = [createCreature('fafnirvana', 50), ...plain.slice(1)];
    const two = [createCreature('fafnirvana', 50), createCreature('krakendelabra', 50), ...plain.slice(2)];
    const gifts = (party: typeof plain) => teamOf('cyclops', party).map((c) => c.gifts.attack);
    expect([plain, one, two].map((party) => aweOf('cyclops', party))).toEqual([0, 1, 2]);
    expect(gifts(one)).toEqual(gifts(plain).map((gift) => gift + AWE));
    expect(gifts(two)).toEqual(gifts(plain).map((gift) => gift + 2 * AWE));
    expect(teamOf('cyclops', one).map((c) => c.level)).toEqual(teamOf('cyclops', plain).map((c) => c.level));
    expect(teamOf('gableback', one)).toEqual(teamOf('gableback', plain));
    // She has to finish counting first.
    expect([30, 40, 50].map((level) => aweOf('cyclops', [createCreature(LEGENDARY.species, level)]))).toEqual([0, 1, 1]);
  });

  it('is a great help in the Labours, and you still have to be there yourself', () => {
    const [alone, together] = [0, 1].map((beasts) => average(LATE.map((id) => rate(id, 4, beasts))));
    // Not more than that, because the keepers stop holding back. Over many fights it is 61% instead of 57%.
    expect(together!).toBeGreaterThan(alone! + 0.02);
    expect(average(LATE.map((id) => rate(id, 12, 1)))).toBeLessThan(0.75);
  });
});

describe('an old save', () => {
  it('from version 12 finds out that there is more in the valley than it thought', () => {
    const { flags, ...rest } = spring(10);
    const old = Object.fromEntries(Object.entries(flags).filter(([flag]) => !isAside(flag as Flag) && !NEW_PLACES.includes(flag as Flag) && flag !== 'beatJaguar'));
    const now = migrate({ ...rest, version: 12, flags: old })!;
    expect(Object.keys(now.flags).sort()).toEqual(Object.keys(newSession().flags).sort());
    expect(now).toMatchObject({ version: 25, flags: { ...old, ...Object.fromEntries(BEAST_IDS.flatMap((id) => [[heard(id), false], [solved(id), false], [joined(id), false]])) } });
    // There is something left on Josper's shelf, and that comes before any legend.
    expect(objective(now)).toMatchObject({ npc: 'josper' });
    now.flags.wayDownDone = true;
    expect(objective(now)).toMatchObject({ npc: 'fafnirvana' });
  });
});

describe('what it says on the card', () => {
  it('is a title of its own, in every language, and numbers that are true', () => {
    for (const language of EVERY_LANGUAGE) {
      setLanguage(language);
      const { titles, total, guide } = t().legends;
      expect(Object.keys(titles).sort()).toEqual([LEGENDARY.species, ...BEAST_IDS].sort());
      expect(new Set(Object.values(titles)).size).toBe(6);
      expect(total(185, 147)).toMatch(/185.*147/);
      expect(guide.about(4)).toContain('4');
      for (const id of BEAST_IDS) expect(isBeast(id) && BEASTS[id].sky).toBeTruthy();
    }
  });
});
