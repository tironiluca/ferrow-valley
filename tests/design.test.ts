import { describe, expect, it } from 'vitest';
import { isOver, MAX_SPEND, startBattle, step } from '../src/core/battle.ts';
import { favourRare, legendaryChance, rollWild } from '../src/core/encounter.ts';
import { attention, battleXp, createCreature, evolve, gainXp, MAX_LEVEL, nailsFor, xpToNext, recruitChance, statsOf, xpReward } from '../src/core/formulas.ts';
import { leapsAt, MOST_TRAINING, practise, seasoned } from '../src/core/practice.ts';
import { canForget, decline, MOVE_SLOTS, movesOf, remember, repertoire } from '../src/core/moves.ts';
import { NO_MODIFIERS } from '../src/core/modifiers.ts';
import { BEATS, DESK_VOWS, MOVES, rootOf, SCHOOLS, SPECIES, stageOf } from '../src/data/creatures.ts';
import { GESTURES, gestureOf } from '../src/data/strikes.ts';
import { KETTLE_TEA, nothing } from '../src/data/items.ts';
import { battlesToReach, encountersUntilLegendary, simulate, simulateTeams, trainingWorth } from '../src/core/simulate.ts';
import { findPath, followStep, neighbour, same, type Cell } from '../src/core/world.ts';
import { PROJECTIONS } from '../src/core/projection.ts';
import { catCell, habitatAt, isPitchDark, isWalkable, lampId, lampsOf, LEGENDARY, LEGENDARY_TALENT, MAPS, SAFE_SPOT, START, tileAt, type MapId } from '../src/data/map.ts';
import { seededRng } from '../src/core/rng.ts';
import { OFFERINGS, skillsIn, afterFight, canImprove, improve, maxRank, modifiersOf, priceOf, SKILL_IDS, SKILLS, SLOTS, toggle, WINS_PER_POINT, type Ranks, type SkillBook, type SkillId } from '../src/data/skills.ts';
import { buy, forge, GEAR_IDS, improvements, priceOfItem, priceOfGear, refusal, wearing, type Till } from '../src/data/smithy.ts';
import { BATTLERS } from '../src/art/battlers.ts';
import { auraOf, render } from '../src/art/sculpt.ts';
import { COMMON, evenGifts, gradeOf, GRADES, LEAST, MOST, powerOf, rollGifts, type Grade } from '../src/core/gifts.ts';
import { CHALLENGERS, KEEPERS, won } from '../src/data/challengers.ts';
import { BEAST_IDS } from '../src/data/legends.ts';
import { examine } from '../src/data/finds.ts';
import { FLAGS, objective, wildLimit, type Flag } from '../src/data/story.ts';
import { talkTo } from '../src/data/talks.ts';
import { NPCS, whereIs } from '../src/data/whereabouts.ts';
import { asText, migrate, newSession } from '../src/state.ts';
import { canLeave, glowOf, levelOf, partyReadiness, PARTY_LIMIT, sorted, teamOf } from '../src/core/team.ts';
import { ELEMENTS, TRAINED_STATS, type Gifts, type MoveId, type SpeciesId } from '../src/core/types.ts';
import { EVERY_LOCK, flood, key, onFoot, teach } from './explore.ts';

/*
 * These tests pin down design intent, not code. If one fails after you edited the data,
 * the question is "did I mean to change the game like this?"
 */

const ALL = Object.keys(SPECIES) as SpeciesId[];
/** The first morning, before anything has happened. */
const FIRST_DAY = newSession().flags;
const withFlags = (flags: Partial<Record<Flag, boolean>>) => ({ ...FIRST_DAY, ...flags });
/** Everything that can walk out of the grass somewhere, with the levels it does that at. */
const FOUND = (Object.entries(MAPS) as [MapId, (typeof MAPS)[MapId]][]).flatMap(([map, { tiles }]) =>
  tiles.flatMap((row, y) => [...row].flatMap((_, x) => habitatAt(map, { x, y }, [], FIRST_DAY)?.rows ?? [])),
);
const FURTHER_GRASS = MAPS.further.tiles.flatMap((row, y) => [...row].map((_, x) => ({ x, y }))).find((cell) => habitatAt('further', cell, [], FIRST_DAY))!;
/** Skills at a certain rank, already in use. */
const using = (ranks: Ranks) => modifiersOf({ ranks, equipped: Object.keys(ranks) as SkillId[] });

describe('balance', () => {
  const rate = (a: Parameters<typeof simulate>[0], b: Parameters<typeof simulate>[1]) => simulate(a, b).winRate;

  it('makes the first meadow safe for the starter', () => {
    for (const row of habitatAt('village', { x: 6, y: 5 }, [], FIRST_DAY)!.rows) {
      expect(rate({ species: 'lancelynx', level: 5 }, { species: row.species, level: row.max })).toBeGreaterThan(0.9);
    }
  });

  it('makes the reeds a wall for the starter alone, and a door for a fresh Thatchling', () => {
    expect(rate({ species: 'lancelynx', level: 5 }, { species: 'weirling', level: 7 })).toBeLessThan(0.25);
    expect(rate({ species: 'thatchling', level: 3 }, { species: 'weirling', level: 7 })).toBeGreaterThan(0.8);
  });

  it('leaves an underdog some hope in an even match', () => {
    expect(rate({ species: 'lancelynx', level: 4 }, { species: 'lancelynx', level: 5 })).toBeGreaterThan(0.2);
  });

  it('keeps fights between 3 and 7 turns', () => {
    for (const species of ['lancelynx', 'thatchling', 'weirling'] as const) {
      const { turns } = simulate({ species, level: 5 }, { species, level: 5 });
      expect(turns).toBeGreaterThan(3);
      expect(turns).toBeLessThan(7);
    }
  });
});

describe('gifts', () => {
  const rolled = (count: number, talent?: number) => {
    const rng = seededRng(3);
    return Array.from({ length: count }, () => ({ gifts: rollGifts(rng, talent) }));
  };

  it('stay between 80% and 120% of what is normal, and average out', () => {
    expect(Object.values(rollGifts(() => 0)).every((gift) => gift === LEAST)).toBe(true);
    expect(Object.values(rollGifts(() => 1)).every((gift) => gift === MOST)).toBe(true);
    const all = rolled(4000);
    expect(all.every(({ gifts }) => Object.values(gifts).every((gift) => Number.isInteger(gift) && gift >= LEAST && gift <= MOST))).toBe(true);
    expect(all.reduce((sum, c) => sum + powerOf(c), 0) / all.length).toBeCloseTo(1, 2);
  });

  it('make an S+ something to talk about, and every other grade something you meet', () => {
    const grades = rolled(8000).map(gradeOf);
    const share = (grade: Grade) => grades.filter((g) => g === grade).length / grades.length;
    expect(share('S+')).toBeGreaterThan(0.004);
    expect(share('S+')).toBeLessThan(0.02);
    for (const grade of GRADES.slice(0, -1)) expect(share(grade), grade).toBeGreaterThan(0.025);
    expect(share('C')).toBe(Math.max(...GRADES.map(share)));
  });

  it('show as light: the better the grade, the more of it', () => {
    const picture = render(BATTLERS.wickit);
    const light = GRADES.map((grade) => auraOf(picture, '#ff8800', 0, grade).pixels.filter((_, i) => i % 4 === 3).reduce((sum, alpha) => sum + alpha, 0));
    expect(light[0]).toBe(0);
    light.slice(1).forEach((now, i) => expect(now, GRADES[i + 1]).toBeGreaterThan(light[i]!));
  });

  it('count for every stat, for the whole life of a creature, and nobody is born twice', () => {
    const gifts = rollGifts(seededRng(8));
    const mine = createCreature('thatchling', 9, 'rest', gifts);
    const [is, normal] = [statsOf(mine), statsOf(createCreature('thatchling', 9))];
    for (const stat of TRAINED_STATS) expect(is[stat] / normal[stat]).toBeCloseTo(gifts[stat] / 100, 5);
    expect(evolve(mine, 'gableback').gifts).toEqual(gifts);
    expect(gainXp(mine, 9999, seededRng(1)).creature.gifts).toEqual(gifts);
    expect(gradeOf(evolve(mine, 'gableback'))).toBe(gradeOf(mine));
  });

  it('leave legends with nothing below a B', () => {
    expect(rolled(1000, LEGENDARY_TALENT).every((c) => ['B', 'A', 'S', 'S+'].includes(gradeOf(c)))).toBe(true);
  });

  it('do not make the first meadow unfair, whoever comes out of it', () => {
    const rng = seededRng(4);
    const cat = newSession().party[0]!;
    expect(powerOf(cat)).toBe(1);
    for (const row of habitatAt('village', { x: 6, y: 5 }, [], FIRST_DAY)!.rows) {
      const wins = Array.from({ length: 60 }, () => simulateTeams([cat], [{ species: row.species, level: row.max, gifts: rollGifts(rng) }], {}, 20).winRate);
      expect(wins.reduce((a, b) => a + b, 0) / wins.length, row.species).toBeGreaterThan(0.85);
    }
  });

  it('teach you more when you beat somebody better', () => {
    const [weak, strong] = [80, 120].map((gift) => createCreature('wickit', 8, 'rest', Object.fromEntries(Object.keys(evenGifts()).map((stat) => [stat, gift])) as Gifts));
    expect(xpReward(strong!)).toBeGreaterThan(xpReward(weak!));
  });
});

describe('the smith', () => {
  const till: Till = { nails: 60, items: { ...nothing(), tea: 8 }, gear: {} };

  it('takes nails for everything, and never more than you have', () => {
    const bought = buy(till, 'tea', NO_MODIFIERS.bag);
    expect(bought).toMatchObject({ nails: 54, items: { tea: 9 } });
    expect(refusal(bought, 'tea', NO_MODIFIERS.bag)).toBe('bag');
    expect(buy(bought, 'tea', NO_MODIFIERS.bag)).toBe(bought);
    expect(refusal({ ...till, nails: 5 }, 'tea', NO_MODIFIERS.bag)).toBe('nails');
    let mine: Till = { ...till, nails: 5000 };
    for (const id of GEAR_IDS) for (let i = 0; i < 10; i++) mine = forge(mine, id);
    expect(mine.gear).toEqual(Object.fromEntries(GEAR_IDS.map((id) => [id, improvements(id)])));
    expect(forge({ ...till, nails: 0 }, 'sword').gear).toEqual({});
  });

  it('changes something with every single improvement', () => {
    for (const id of GEAR_IDS) {
      let last = JSON.stringify(wearing(NO_MODIFIERS, {}));
      for (let rank = 1; rank <= improvements(id); rank++) {
        const now = JSON.stringify(wearing(NO_MODIFIERS, { [id]: rank }));
        expect(now, `${id} ${rank}`).not.toBe(last);
        last = now;
      }
    }
  });

  it('helps, but does not fight your fights for you', () => {
    const full = wearing(NO_MODIFIERS, { sword: 3, shield: 3, helmet: 3, boots: 3 });
    const [without, withIt] = [NO_MODIFIERS, full].map((m) => simulate({ species: 'wickit', level: 9 }, { species: 'wickit', level: 10 }, m).winRate);
    expect(withIt!).toBeGreaterThan(without! + 0.1);
    // Three levels are still worth more than everything in the shop.
    expect(simulate({ species: 'wickit', level: 13 }, { species: 'wickit', level: 10 }).winRate).toBeGreaterThan(withIt! - 0.05);
  });

  it('can sell you something after two or three fights, and never everything at once', () => {
    const fight = nailsFor(createCreature('thatchling', 6));
    expect(priceOfItem('tea')).toBeLessThanOrEqual(fight * 2);
    expect(priceOfGear({}, 'sword')).toBeLessThanOrEqual(fight * 3);
    const all = GEAR_IDS.flatMap((id) => Array.from({ length: improvements(id) }, (_, rank) => priceOfGear({ [id]: rank }, id)!)).reduce((a, b) => a + b, 0);
    expect(all).toBeGreaterThan(fight * 40);
  });

  it('is standing where you can walk up to her, and opens the shop every time', () => {
    const s = newSession();
    expect(talkTo('smith', s)).toMatchObject({ sets: 'metSmith', then: 'shop' });
    s.flags.metSmith = true;
    expect(talkTo('smith', s).then).toBe('shop');
  });
});

describe('growth', () => {
  const young = (Object.keys(SPECIES) as SpeciesId[]).filter((id) => SPECIES[id].evolution?.into);

  it('makes evolving a clear step up, but never a reason to ignore elements', () => {
    for (const id of young) {
      const { into, level } = SPECIES[id].evolution!;
      expect(simulate({ species: into!, level }, { species: id, level }, undefined, 150).winRate, id).toBeGreaterThan(0.8);
    }
    expect(simulate({ species: 'lampyre', level: 8 }, { species: 'gableback', level: 8 }).winRate).toBeGreaterThan(0.85);
    expect(simulate({ species: 'gableback', level: 8 }, { species: 'weirwolf', level: 8 }).winRate).toBeGreaterThan(0.85);
    expect(simulate({ species: 'weirwolf', level: 8 }, { species: 'lampyre', level: 8 }).winRate).toBeGreaterThan(0.85);
  });

  it('gives everybody a family of three, except the squire who won’t, the legends who needn’t, and an old ram', () => {
    expect(ALL.length).toBeGreaterThan(90);
    for (const root of new Set(ALL.map(rootOf))) expect(ALL.filter((id) => rootOf(id) === root).map(stageOf), root).toEqual(['lancelynx', 'tollwether'].includes(root) || SPECIES[root].legendary ? [0] : [0, 1, 2]);
    for (const id of ALL) {
      const next = SPECIES[id].evolution;
      if (next?.into && SPECIES[next.into].evolution) expect(SPECIES[next.into].evolution!.level, id).toBeGreaterThan(next.level + 2);
    }
  });

  it('lets you find every family somewhere, or meet it in the story', () => {
    const wild = new Set(FOUND.map((row) => rootOf(row.species)));
    const missing = [...new Set(ALL.map(rootOf))].filter((id) => !wild.has(id));
    expect(missing.sort()).toEqual([LEGENDARY.species, ...BEAST_IDS, 'lancelynx', 'sootkit', 'tollwether'].sort());
  });

  it('gives you the first evolution within chapter one, without grinding', () => {
    expect(battlesToReach(4, SPECIES.thatchling.evolution!.level, 5)).toBeLessThanOrEqual(6);
    expect(battlesToReach(4, SPECIES.thatchling.evolution!.level, 5, true)).toBeLessThanOrEqual(12);
  });

  it('has something new to teach all the way up, and never leaves anybody without an attack', () => {
    for (const id of ALL) {
      const { name, moves, evolution } = SPECIES[id];
      if (!evolution) expect(repertoire({ species: id, level: MAX_LEVEL }).length, name).toBeGreaterThanOrEqual(10);
      const levels = [...new Set(moves.map((move) => move.level))];
      expect(levels, name).toEqual([...levels].sort((a, b) => a - b));
      levels.slice(1).forEach((level, i) => expect(level - levels[i]!, name).toBeLessThanOrEqual(15));
      for (let level = 1; level <= MAX_LEVEL; level++) {
        const ready = movesOf(createCreature(id, level));
        expect(ready.length, `${name} ${level}`).toBeLessThanOrEqual(MOVE_SLOTS);
        expect(ready.some((move) => move.power > 0), `${name} ${level}`).toBe(true);
      }
    }
    const taught = new Set(ALL.flatMap((id) => SPECIES[id].moves.map((move) => move.id)));
    expect((Object.keys(MOVES) as MoveId[]).filter((id) => !taught.has(id))).toEqual([]);
  });

  it('asks before it forgets, and never forgets for good', () => {
    const grown = gainXp(createCreature('thatchling', 9), 9999, seededRng(1)).creature;
    expect(grown.level).toBeGreaterThan(18);
    expect(grown.moves).toHaveLength(MOVE_SLOTS);
    expect(grown.offered.length).toBeGreaterThan(0);
    const [wish] = grown.offered;
    const [first, last] = [grown.moves[0]!, grown.moves.at(-1)!];
    const swapped = remember(grown, wish!, last);
    expect(swapped.moves).toEqual([...grown.moves.slice(0, -1), wish]);
    expect(swapped.offered).not.toContain(wish);
    expect(repertoire(swapped)).toContain(last);
    expect(decline(grown, wish!)).toMatchObject({ moves: grown.moves, offered: grown.offered.slice(1) });
    // Six is too many, and nothing at all is not enough.
    expect(remember(grown, wish!)).toBe(grown);
    let bare = grown;
    for (const id of [...grown.moves].reverse()) bare = remember(bare, id);
    expect(bare.moves).toEqual([first]);
    expect(canForget(bare, first)).toBe(false);
  });

  it('keeps every move through a change, except that the trade becomes the grown-up one', () => {
    const before = createCreature('thatchling', 9);
    const after = evolve(before, 'gableback');
    expect(after.moves[0]).toBe('roofSlam');
    expect(after.moves.slice(1)).toEqual(before.moves.slice(1));
  });

  it('goes on to level 100, and gets longer without ever becoming a wall', () => {
    const fights = (level: number) => Math.ceil(xpToNext(level) / xpReward(createCreature('gableback', level)));
    expect([5, 25, 50, 99].map(fights)).toEqual([2, 4, 4, 4]);
    for (let level = 2; level < MAX_LEVEL; level++) expect(fights(level), String(level)).toBeGreaterThanOrEqual(fights(level - 1));
    for (const species of ['mansaurd', 'beamoth', 'fenriver'] as const) {
      const { turns } = simulate({ species, level: MAX_LEVEL }, { species, level: MAX_LEVEL }, undefined, 200);
      expect(turns, species).toBeGreaterThan(2);
      expect(turns, species).toBeLessThan(8);
    }
  });

  it('has enough leaps on the way up for a direction, and not for everything', () => {
    expect(leapsAt(1)).toBe(0);
    expect(leapsAt(MAX_LEVEL) / MOST_TRAINING).toBeGreaterThan(3);
    expect(leapsAt(MAX_LEVEL) / MOST_TRAINING).toBeLessThan(TRAINED_STATS.length - 1);
    // Even with far too many there is an end to every stat.
    const everything = practise(createCreature('wickit', 50), 999, seededRng(1));
    expect(everything.leaps).toHaveLength(TRAINED_STATS.length * MOST_TRAINING);
    expect(new Set(Object.values(everything.creature.training))).toEqual(new Set([MOST_TRAINING]));
    expect(seasoned(createCreature('wickit', 8), seededRng(1)).training).toEqual(createCreature('wickit', 8).training);
    expect(statsOf(seasoned(createCreature('wickit', 40), seededRng(1))).spirit).toBeGreaterThan(statsOf(createCreature('wickit', 40)).spirit);
  });

  it('rolls dice that know what somebody is good at, but are still dice', () => {
    const rng = seededRng(4);
    const all = Array.from({ length: 200 }, () => practise(createCreature('owlmanac', 40), 26, rng).creature.training);
    const mean = (stat: 'spirit' | 'attack') => all.reduce((sum, training) => sum + training[stat], 0) / all.length;
    expect(mean('spirit')).toBeGreaterThan(mean('attack') * 1.5);
    expect(mean('attack')).toBeGreaterThan(0.5);
    const totals = all.map((training) => training.spirit);
    expect(Math.max(...totals) - Math.min(...totals)).toBeGreaterThan(4);
  });

  it('lets old places keep up with you, up to a point, and never the first meadow', () => {
    const rows = habitatAt('further', FURTHER_GRASS, [], FIRST_DAY)!.rows;
    const upTo = MAPS.further.keepsUp!;
    const levels = (best: number) => {
      const rng = seededRng(6);
      return Array.from({ length: 200 }, () => rollWild(rows, undefined, NO_MODIFIERS, rng, { ready: best, upTo }).level);
    };
    const mean = (best: number) => levels(best).reduce((a, b) => a + b, 0) / 200;
    expect(mean(40)).toBeGreaterThan(mean(10) + 15);
    expect(mean(40)).toBeLessThan(41);
    expect(Math.max(...levels(MAX_LEVEL))).toBeLessThanOrEqual(MAX_LEVEL);
    expect(MAPS.village.keepsUp).toBeUndefined();
  });

  it('never breaks the quest: a grown Weirling still counts, and so does one who stayed at home', () => {
    expect(rootOf('weirwolf')).toBe('weirling');
    const session = newSession();
    session.flags.metOdda = true;
    session.lodge = [createCreature('weirwolf', 8)];
    expect(talkTo('odda', session).sets).toBe('millRunning');
  });

  it('lets a whole team travel, and no more than that', () => {
    expect(PARTY_LIMIT).toBe(6);
  });

  it('never leaves you without vows', () => {
    expect(DESK_VOWS).toBeGreaterThan(newSession().vows.plain);
  });
});

describe('elements', () => {
  it('each beat two others and lose to two others, and nobody beats anybody back', () => {
    for (const id of ELEMENTS) {
      const fears = ELEMENTS.filter((other) => BEATS[other].includes(id));
      expect([BEATS[id].length, fears.length], id).toEqual(id === 'plain' ? [0, 0] : [2, 2]);
      expect(BEATS[id].some((other) => other === id || BEATS[other].includes(id)), id).toBe(false);
    }
  });

  it('all have families, and every family is good at its own element', () => {
    const roots = [...new Set(ALL.map(rootOf))];
    for (const id of ELEMENTS) expect(roots.filter((root) => SPECIES[root].element === id).length, id).toBeGreaterThanOrEqual(2);
    for (const id of ALL) expect(MOVES[SPECIES[id].moves[0]!.id].element, id).toBe(SPECIES[id].element);
  });

  it('never leave anybody without an answer to whoever resists them', () => {
    for (const root of ALL.filter((id) => rootOf(id) === id && id !== 'lancelynx' && id !== LEGENDARY.species)) {
      const { element } = SPECIES[root];
      const known = repertoire({ species: root, level: 12 }).map((id) => MOVES[id]).filter((move) => move.power > 0);
      for (const wall of ELEMENTS.filter((other) => BEATS[other].includes(element))) {
        expect(known.some((move) => !BEATS[wall].includes(move.element)), `${root} against ${wall}`).toBe(true);
      }
    }
  });
});

describe('attacks', () => {
  it('all look like something, and like one thing only', () => {
    const drawn = Object.values(GESTURES).flat() as MoveId[];
    const hurting = (Object.keys(MOVES) as MoveId[]).filter((id) => MOVES[id].power > 0);
    expect([...drawn].sort()).toEqual([...hurting].sort());
  });

  it('of one element never repeat themselves: what it teaches gets a new look every time', () => {
    for (const element of ELEMENTS) {
      const looks = SCHOOLS[element].filter((id) => MOVES[id].power > 0).map(gestureOf);
      expect(looks.filter((look, i) => looks.indexOf(look) !== i), element).toEqual([]);
    }
  });
});

describe('the Guild', () => {
  it('takes in as many of a kind as you like, puts them in order, and lets them go again', () => {
    const [low, high] = [90, 110].map((gift, i) => createCreature('wickit', 9 - i, 'rest', Object.fromEntries(Object.keys(evenGifts()).map((stat) => [stat, gift])) as Gifts));
    const rock = createCreature('potmole', 7);
    const lodge = [low!, high!, rock];
    expect(sorted(lodge, 'level')).toEqual([low, high, rock]);
    expect(sorted(lodge, 'grade')).toEqual([high, rock, low]);
    expect(sorted(lodge, 'element')).toEqual([low, high, rock]);
    expect(sorted(lodge, 'newest')).toEqual([rock, high, low]);
    expect(canLeave(rock)).toBe(true);
    for (const species of ['lancelynx', LEGENDARY.species] as const) expect(canLeave(createCreature(species, 9)), species).toBe(false);
  });
});

describe('skills', () => {
  const DIVINE_FIRST = SKILLS.goldenEye.prices[0]! + 1;
  const full = Object.fromEntries(SKILL_IDS.map((id) => [id, maxRank(id)])) as Ranks;

  it('every rank of every skill changes something, and more than the one before', () => {
    for (const id of SKILL_IDS) {
      const steps = Array.from({ length: maxRank(id) + 1 }, (_, rank) => using({ [id]: rank }));
      for (let rank = 1; rank < steps.length; rank++) {
        const changed = (Object.keys(NO_MODIFIERS) as (keyof typeof NO_MODIFIERS)[]).filter((key) => steps[rank]![key] !== NO_MODIFIERS[key]);
        expect(changed, `${id} ${rank}`).toHaveLength(1);
        const size = (r: number) => Math.abs(steps[r]![changed[0]!] - NO_MODIFIERS[changed[0]!]);
        expect(size(rank), `${id} ${rank}`).toBeGreaterThan(size(rank - 1));
      }
    }
  });

  it('do nothing while they are not in use', () => {
    expect(modifiersOf({ ranks: full, equipped: [] })).toEqual(NO_MODIFIERS);
  });

  it('give the same result in any order', () => {
    const forward = modifiersOf({ ranks: full, equipped: SKILL_IDS });
    const backward = modifiersOf({ ranks: full, equipped: [...SKILL_IDS].reverse() });
    for (const key of Object.keys(forward) as (keyof typeof forward)[]) expect(forward[key]).toBeCloseTo(backward[key]);
  });

  it('help, without any combination ending even fights in one turn', () => {
    const plain = simulate({ species: 'lancelynx', level: 5 }, { species: 'lancelynx', level: 5 });
    const built = using({ steadyHand: 3, luckyCape: 3, stiffUpperLip: 3, earlyBird: 1 });
    expect(simulate({ species: 'lancelynx', level: 5 }, { species: 'lancelynx', level: 5 }, built).winRate).toBeGreaterThan(plain.winRate);
    for (const species of ALL) {
      const { turns } = simulate({ species, level: 12 }, { species, level: 12 }, built, 60);
      expect(turns, species).toBeGreaterThan(1.8);
    }
  });

  it('cost far more than one adventure pays, so you have to choose', () => {
    const everything = Object.values(SKILLS).flatMap((skill) => [...skill.prices]).reduce((a, b) => a + b, 0);
    // One point for the start, one per creature you befriend or raise, and the story: nobody meets more than half of them by chapter two.
    expect(everything).toBeGreaterThan(ALL.length);
    for (const { prices } of Object.values(SKILLS)) expect([...prices].sort((a, b) => a - b)).toEqual([...prices]);
  });

  it('keep a few for later, and when even those are learned a point is still worth something', () => {
    const early = newSession().flags;
    const late = { ...early, damMended: true };
    expect(skillsIn(early).length).toBeLessThan(SKILL_IDS.length);
    expect(skillsIn(late)).toEqual(SKILL_IDS);
    const cost = (ids: readonly SkillId[]) => ids.reduce((sum, id) => sum + SKILLS[id].prices.reduce<number>((a, b) => a + b, 0), 0);
    // Somebody had bought all the early ones with the last keeper still far away.
    expect(cost(SKILL_IDS) - cost(skillsIn(early))).toBeGreaterThan(cost(skillsIn(early)) * 0.8);
    for (const { price, gives } of OFFERINGS) {
      expect(price).toBeLessThan(DIVINE_FIRST);
      expect(Object.keys({ ...gives.items, ...gives.vows })).toHaveLength(1);
    }
  });

  it('an S is as much more likely as the label says', () => {
    const rng = seededRng(3);
    const often = (rank: number) => Array.from({ length: 20000 }, () => gradeOf({ gifts: rollGifts(rng, COMMON + using({ goldenEye: rank }).talent) })).filter((grade) => grade.startsWith('S')).length;
    const [never, ...ranks] = [0, 1, 2, 3].map(often);
    ranks.forEach((times, i) => expect(Math.round(times / never!), `rank ${i + 1}`).toBe([2, 3, 5][i]));
  });

  it('are bought rank by rank, used in a few slots, and swapped for free', () => {
    let book: SkillBook = { points: 999, ranks: {}, equipped: [], wins: 0 };
    for (const id of SKILL_IDS) while (priceOf(book, id)) book = improve(book, id);
    expect(book.ranks).toEqual(full);
    expect(book.equipped).toEqual(SKILL_IDS.slice(0, SLOTS));
    const { points } = book;
    const [first, last] = [SKILL_IDS[0]!, SKILL_IDS.at(-1)!];
    expect(toggle(book, last)).toBe(book);
    book = toggle(toggle(book, first), last);
    expect(book.equipped).toEqual([...SKILL_IDS.slice(1, SLOTS), last]);
    expect(book.points).toBe(points);
  });

  it('cannot be bought on credit, or used before they are learned', () => {
    const poor: SkillBook = { points: 0, ranks: {}, equipped: [], wins: 0 };
    expect(canImprove(poor, 'softShoes')).toBe(false);
    expect(improve(poor, 'softShoes')).toBe(poor);
    expect(toggle(poor, 'softShoes')).toBe(poor);
  });
});

describe('the brakes', () => {
  /** Everybody is busy with the same field for an hour. A fight takes about forty seconds, with the walking and the boxes. */
  const anHourIn = (flags: readonly Flag[], minutes: number, ranks: Ranks = {}) => {
    const session = newSession();
    for (const flag of flags) session.flags[flag] = true;
    const rows = habitatAt('further', FURTHER_GRASS, [], session.flags)!.rows;
    const upTo = Math.min(MAPS.further.keepsUp!, wildLimit(session));
    const [rng, m] = [seededRng(7), using(ranks)];
    let party = (['lancelynx', 'wickit', 'weirling'] as const).map((species) => createCreature(species, 5));
    for (let i = 0; i < minutes * 1.5; i++) {
      const ready = partyReadiness(party);
      const { species, level } = rollWild(rows, undefined, m, rng, { ready, upTo });
      party = party.map((c, k) => gainXp(c, battleXp(c.level, createCreature(species, level), k === i % 3, m), rng).creature);
    }
    return Math.max(...party.map((c) => c.level));
  };

  it('keep the first evening the first evening, whatever you buy', () => {
    // It used to be level 49 after half an hour. Somebody measured that by playing, which is the only way to find out what a curve feels like.
    expect(anHourIn([], 30)).toBeLessThan(18);
    expect(anHourIn([], 30, { nightSchool: 3, goodExample: 3, loudWhistle: 3 })).toBeLessThan(20);
    expect(anHourIn([], 30)).toBeGreaterThan(10);
  });

  it('are let go by the story, a chapter and a laurel at a time', () => {
    const { flags } = newSession();
    let last = wildLimit({ flags });
    for (const flag of [...FLAGS.filter((one) => !KEEPERS.map(won).some((laurel) => laurel === one)), ...KEEPERS.map(won)]) {
      flags[flag] = true;
      expect(wildLimit({ flags }), flag).toBeGreaterThanOrEqual(last);
      last = wildLimit({ flags });
    }
    expect(last).toBe(MAX_LEVEL);
    expect(anHourIn(['beatOracle', 'beatSphinx', 'beatNorn'], 90)).toBeGreaterThan(anHourIn([], 90) + 5);
  });

  it('make you look up: somebody bigger teaches more, somebody smaller next to nothing', () => {
    expect(attention(20, 20)).toBe(1);
    expect(attention(20, 10)).toBeLessThan(0.45);
    expect(attention(10, 20)).toBe(1.5);
  });

  it('pay for what is new, and only now and then for what isn’t', () => {
    let book = newSession().skills;
    const before = book.points;
    for (let i = 0; i < WINS_PER_POINT * 2; i++) book = afterFight(book, false);
    expect(book).toMatchObject({ points: before + 2, wins: 0 });
    expect(afterFight(book, true)).toMatchObject({ points: before + 3, wins: 1 });
  });

  it('are on both sides: whoever waits for you trains as well, but you stay ahead', () => {
    const party = (level: number) => [createCreature('lancelynx', level)];
    expect(teamOf('oracle', party(18))).toEqual(teamOf('oracle'));
    for (const id of ['wilmot', 'oracle', 'cyclops'] as const) {
      for (const best of [30, 55, 90]) {
        const level = levelOf(id, party(best));
        expect(level).toBeGreaterThanOrEqual(levelOf(id, []));
        if (best > levelOf(id, []) + 6) expect(level).toBeLessThan(best - 3);
        expect(Math.max(...teamOf(id, party(best)).map((c) => c.level))).toBe(level);
      }
    }
    expect(teamOf('wilmot', party(60)).map((c) => stageOf(c.species))).toEqual([2, 2]);
    // Some people are who they are.
    expect(teamOf('tobin', party(60)).at(-1)!.species).toBe('sootkit');
  });
});

describe('training', () => {
  const foes: SpeciesId[] = ['gableback', 'lampyre', 'weirwolf', 'tarmole', 'bruinoche', 'crackaw', 'belfright', 'oboa'];
  const sample: SpeciesId[] = ['lancelynx', 'lampyre', 'weirwolf', 'compostrich', 'tinkerrier', 'quetzalcoat'];
  const worth = sample.map((id) => TRAINED_STATS.map((stat) => trainingWorth(id, stat, 5, 9, foes, 150)));

  it('has no stat that is best for everybody, and none that is best for nobody but useless too', () => {
    const best = worth.map((row) => TRAINED_STATS[row.indexOf(Math.max(...row.filter((_, i) => TRAINED_STATS[i] !== 'charm')))]);
    expect(new Set(best).size).toBeGreaterThan(1);
    TRAINED_STATS.forEach((stat, i) => expect(Math.max(...worth.map((row) => row[i]!)), stat).toBeGreaterThan(1));
  });
});

describe('legendary', () => {
  it('is a hunt, but one that always ends', () => {
    expect(legendaryChance(0, NO_MODIFIERS)).toBeLessThan(0.05);
    expect(encountersUntilLegendary(0.5)).toBeGreaterThan(6);
    expect(encountersUntilLegendary(0.99)).toBeLessThan(35);
    expect(encountersUntilLegendary(0.5, using({ oldStories: 3 }))).toBeLessThan(7);
  });

  it('needs the right offer, glory and skills together to be a safe bet', () => {
    const tired = { ...createCreature('ballotross', 8, 'company'), hp: 5 };
    const chance = (...rest: Parameters<typeof recruitChance> extends [unknown, unknown, ...infer Rest] ? Rest : never) => recruitChance(createCreature('lancelynx', 8), tired, ...rest);
    expect(chance('company')).toBeLessThan(0.45);
    expect(chance('company', 3, using({ silverTongue: 3 }))).toBeGreaterThan(0.7);
    expect(chance('rest', 3, using({ silverTongue: 3 }))).toBeLessThan(0.4);
  });

  /** Every list of creatures there is, early and late, and each one once. */
  const everywhere = [...new Set([FIRST_DAY, Object.fromEntries(Object.keys(FIRST_DAY).map((flag) => [flag, true])) as typeof FIRST_DAY].flatMap((flags) =>
    (Object.keys(MAPS) as MapId[]).flatMap((map) => MAPS[map].tiles.flatMap((row, y) => [...row].flatMap((_, x) => {
      const rows = habitatAt(map, { x, y }, [], flags)?.rows;
      return rows ? [rows] : [];
    }))),
  ))];
  const total = (rows: readonly { weight: number }[]) => rows.reduce((sum, { weight }) => sum + weight, 0);
  const rarestOf = (rows: (typeof everywhere)[number]) => rows.filter(({ weight }) => weight === Math.min(...rows.map((row) => row.weight))).map(({ species }) => species);

  it.each([1, 2, 3])('leaves the sagas something to do once she has joined, at rank %i', (rank) => {
    expect(everywhere.length).toBeGreaterThan(10);
    const rate = using({ oldStories: rank }).legendaryRate;
    for (const rows of everywhere) {
      const [rare, after] = [rarestOf(rows), favourRare(rows, rate)];
      const share = (list: typeof rows) => total(list.filter(({ species }) => rare.includes(species))) / total(list);
      // "Twice as likely" is twice, and the others are still about.
      expect(share(after), rare.join()).toBeCloseTo(share(rows) * rate, 6);
      expect(share(after), rare.join()).toBeLessThan(0.7);
      expect(total(after)).toBeCloseTo(total(rows), 6);
    }
  });

  it('changes nothing for anybody who has never heard a saga', () => {
    for (const rows of everywhere) expect(favourRare(rows, NO_MODIFIERS.legendaryRate)).toBe(rows);
    const alike = everywhere[0]!.map((row) => ({ ...row, weight: 5 }));
    expect(favourRare(alike, 4)).toBe(alike);
  });
});

describe('map', () => {
  const people = Object.values(NPCS).filter((npc) => npc.map === 'village').map((npc) => npc.cell);
  const MAP = MAPS.village.tiles;
  const DOORSTEP = MAPS.guild.exits[0]!.arrive;
  const open = (gateOpen: boolean) => (c: Cell) =>
    isWalkable('village', c, withFlags({ gateOpen })) && !people.some((p) => p.x === c.x && p.y === c.y);
  const find = (tile: string): Cell => {
    const y = MAP.findIndex((row) => row.includes(tile));
    return { x: MAP[y]!.indexOf(tile), y };
  };

  it('is a clean rectangle', () => {
    for (const { tiles } of Object.values(MAPS)) expect(new Set(tiles.map((row) => row.length)).size).toBe(1);
  });

  it('puts people and spawn points on walkable ground', () => {
    for (const cell of [SAFE_SPOT, ...people]) expect(isWalkable('village', cell, FIRST_DAY), JSON.stringify(cell)).toBe(true);
    for (const cell of [START.cell, START.cat]) expect(isWalkable(START.map, cell, FIRST_DAY)).toBe(true);
  });

  it('has doors that lead somewhere you can stand, and back again', () => {
    for (const [id, map] of Object.entries(MAPS) as [MapId, (typeof MAPS)[MapId]][]) {
      for (const exit of map.exits) {
        if (exit.rest) expect(isWalkable(exit.rest.map, exit.rest.cell, FIRST_DAY)).toBe(true);
        expect(isWalkable(exit.to, exit.arrive, FIRST_DAY)).toBe(true);
        // Except on top of the pyramid, where there is a lift up and stairs down, and behind the pool: nobody goes in that way twice. What is past the top of a hill, or past a river, leads back to the meadow. From the dam you take the path, and not the ice.
        expect(id === 'roof' || exit.to === 'roof' || (id === 'pool' && exit.to === 'highMeadow') || (id === 'icefall' && exit.to === 'dam') || (['hilltop', 'farBank'].includes(id) && exit.to === 'asphodel') || MAPS[exit.to].exits.some((back) => back.to === id), `${id} to ${exit.to}`).toBe(true);
      }
    }
  });

  it('has nothing to look at that you cannot walk up to', () => {
    const flags = withFlags({ gateOpen: true, orderRead: true });
    for (const [id, map] of Object.entries(MAPS) as [MapId, (typeof MAPS)[MapId]][]) {
      const from = Object.values(MAPS).flatMap((m) => m.exits).find((exit) => exit.to === id)!.arrive;
      const cells = map.tiles.flatMap((row, y) => [...row].map((_, x) => ({ x, y })));
      const guest = teach(newSession());
      for (const keeper of KEEPERS) guest.flags[won(keeper)] = true;
      const known = flood({ ...guest, flags: { ...guest.flags, gateOpen: true, orderRead: true }, opened: EVERY_LOCK }, { map: id, cell: from }).get(id)!;
      const reached = cells.filter((c) => isWalkable(id, c, flags) && known.has(key(c)));
      const beside = new Set(reached.flatMap((c) => [c, ...(['up', 'down', 'left', 'right'] as const).map((dir) => neighbour(c, dir))]).map((c) => tileAt(id, c, flags)));
      for (const c of cells) if (examine(id, c, { ...newSession(), flags })) expect([...beside], `${tileAt(id, c, flags)} in ${id}`).toContain(tileAt(id, c, flags));
    }
  });

  it('can be finished, but not before the gate opens', () => {
    for (const goal of [...people, find('o'), find('r'), find('k')]) {
      expect(findPath(DOORSTEP, goal, open(false)), JSON.stringify(goal)).toBeDefined();
    }
    expect(tileAt('village', { x: 11, y: 0 }, FIRST_DAY)).toBe(':');
    expect(findPath(DOORSTEP, { x: 11, y: 0 }, open(false))).toBeUndefined();
    expect(findPath(DOORSTEP, { x: 11, y: 0 }, open(true))).toBeDefined();
  });
});

describe('clues in chapter one', () => {
  const inRoom = (c: Cell) => isWalkable('guild', c, FIRST_DAY);
  const rug = (c: Cell) => tileAt('guild', c, FIRST_DAY) === 'R';

  it('sends everybody over the rug on the way out', () => {
    const door = MAPS.guild.exits[0]!.at;
    let cell: Cell = START.cell;
    const crossed = findPath(cell, door, inRoom)!.map((dir) => (cell = neighbour(cell, dir))).some(rug);
    expect(crossed).toBe(true);
  });

  it('never lets the cat step on it, wherever you go, and never loses the cat', () => {
    const cells = MAPS.guild.tiles.flatMap((row, y) => [...row].map((_, x) => ({ x, y }))).filter(inRoom);
    let cat: Cell = START.cat;
    for (const you of cells) {
      for (let i = 0; i < 40; i++) {
        const dir = followStep(cat, you, (c) => inRoom(c) && !rug(c));
        if (!dir) break;
        cat = neighbour(cat, dir);
        expect(rug(cat)).toBe(false);
      }
      expect(Math.abs(cat.x - you.x) + Math.abs(cat.y - you.y), JSON.stringify(you)).toBe(1);
      expect(same(cat, you)).toBe(false);
    }
  });

  it('keeps the cat off the rug even if you save and load while standing on it', () => {
    expect(rug(catCell('guild', { x: 4, y: 4 }, FIRST_DAY))).toBe(false);
    expect(catCell('guild', { x: 4, y: 2 }, FIRST_DAY)).toEqual({ x: 4, y: 2 });
  });

  it('let you refuse the call without closing the story', () => {
    const talk = talkTo('odda', newSession());
    expect(talk.choice!.options.map((o) => o.sets)).toContain('tookCart');
    expect(talk.sets).toBe('metOdda');
  });
});

describe('chapter two', () => {
  /** Once the bridge is mended. How to do that is in wonders.test.ts. */
  const at = (map: MapId, flags: Partial<Record<Flag, boolean>> = {}) => onFoot({ flags: withFlags(flags), opened: EVERY_LOCK }, map);
  const walk = (from: Cell, to: Cell, open: (c: Cell) => boolean): Cell[] => {
    let cell = from;
    return (findPath(from, to, open) ?? []).map((dir) => (cell = neighbour(cell, dir)));
  };
  const [toVillage, toTallow] = MAPS.road.exits;
  const start = MAPS.village.exits.find((e) => e.to === 'road')!.arrive;
  const everyLamp = lampsOf('road').map((c) => lampId('road', c));

  it('leads from the village to the last gate, and everybody on the way can be reached', () => {
    expect(findPath(start, toTallow!.at, at('road'))).toBeDefined();
    expect(findPath(start, toVillage!.at, at('road'))).toBeDefined();
    const square = toTallow!.arrive;
    for (const npc of Object.values(NPCS).filter((n) => n.map === 'tallow')) expect(findPath(square, npc.cell, at('tallow')), npc.name).toBeDefined();
    for (const lamp of lampsOf('tallow')) expect(findPath(square, lamp, at('tallow'))).toBeDefined();
    expect(findPath(MAPS.tallow.exits[1]!.arrive, NPCS.josper.cell, at('jospers'))).toBeDefined();
    expect(findPath(square, { x: 18, y: 0 }, at('tallow'))).toBeUndefined();
    expect(findPath(square, { x: 18, y: 0 }, at('tallow', { orderRead: true }))).toBeDefined();
  });

  it('puts a light within reach of somebody who arrives without one', () => {
    const grass = MAPS.road.tiles.flatMap((row, y) => [...row].flatMap((tile, x) => (tile === 'o' ? [{ x, y }] : [])));
    const inTheLight = (c: Cell) => at('road')(c) && !isPitchDark('road', c, []);
    for (const cell of grass) expect(findPath(start, cell, inTheLight), JSON.stringify(cell)).toBeDefined();
    expect(habitatAt('road', grass[0]!, [], FIRST_DAY)!.rows[0]!.species).toBe('wickit');
    expect(findPath(start, toTallow!.at, inTheLight)).toBeUndefined();
  });

  it('makes every lamp worth lighting: the way back is almost safe', () => {
    const steps = walk(start, toTallow!.at, at('road'));
    const dark = (lamps: string[]) => steps.filter((c) => isPitchDark('road', c, lamps)).length;
    expect(dark([])).toBeGreaterThan(25);
    expect(dark(everyLamp)).toBeLessThan(8);
    for (const lamp of everyLamp) expect(dark([lamp]), lamp).toBeLessThan(dark([]) - 4);
    // Lit ground is safe, whatever it is made of.
    for (const c of steps) expect(!!habitatAt('road', c, everyLamp, FIRST_DAY)).toBe(isPitchDark('road', c, everyLamp));
  });

  it('gives Wickits, small and grown, a job nobody else can do', () => {
    const glowing = (Object.keys(SPECIES) as SpeciesId[]).filter((id) => SPECIES[id].glow);
    expect(new Set(glowing.map(rootOf))).toEqual(new Set(['wickit']));
    expect(glowOf([{ ...createCreature('wickit', 5), hp: 0 }])).toBeGreaterThan(0);
  });

  it('makes creatures that save up a real threat, but only in an even fight', () => {
    const fight = (foe: 'saving' | 'calm', ally: SpeciesId, wild: SpeciesId) => simulateTeams([{ species: ally, level: 8 }], [{ species: wild, level: 8 }], { foe }).winRate;
    expect(fight('calm', 'lancelynx', 'wickit') - fight('saving', 'lancelynx', 'wickit')).toBeGreaterThan(0.15);
    expect(fight('saving', 'lancelynx', 'potmole')).toBeGreaterThan(0.9);
  });

  it('rewards digging in at the right moment, and only then', () => {
    const brace = movesOf(createCreature('potmole', 8)).findIndex((move) => move.id === 'digIn');
    const play = (digs: (foeGlory: number, glory: number) => boolean) => {
      const rng = seededRng(9);
      let won = 0;
      for (let i = 0; i < 800; i++) {
        let state = startBattle([createCreature('potmole', 8)], createCreature('potmole', 8), { foe: 'saving' });
        while (!isOver(state)) {
          const move = digs(state.foeGlory, state.glory)
            ? { type: 'move' as const, index: brace }
            : { type: 'move' as const, index: 0, glory: state.glory >= MAX_SPEND ? MAX_SPEND : 0 };
          state = step(state, move, rng).state;
        }
        if (state.phase === 'won') won += 1;
      }
      return won / 800;
    };
    const never = play(() => false);
    expect(play((foe) => foe >= MAX_SPEND)).toBeGreaterThan(never + 0.08);
    expect(play((foe) => foe === 1)).toBeLessThan(never - 0.08);
    // Hiding until you have three glory yourself is not a strategy.
    expect(play((_, own) => own < MAX_SPEND)).toBeLessThan(0.4);
  });

  it('has a rival you beat by thinking, not by pressing buttons', () => {
    const team = [['lancelynx', 8], ['gableback', 8], ['weirling', 7], ['wickit', 7]].map(([species, level]) => ({ species: species as SpeciesId, level: level as number }));
    expect(simulateTeams(team, CHALLENGERS.tobin.team, { foe: 'pact' }).winRate).toBeGreaterThan(0.8);
    const careless = simulateTeams(team, CHALLENGERS.tobin.team, { foe: 'pact' }, 1000, 'careless').winRate;
    expect(careless).toBeGreaterThan(0.3);
    expect(careless).toBeLessThan(0.8);
  });

  it('can always be finished, in any order, and never without meeting Josper', () => {
    const s = { ...newSession(), flags: { ...newSession().flags, chapterDone: true, roadSeen: true, inTallow: true } };
    expect(objective(s).npc).toBe('josper');
    expect(talkTo('adela', s).sets).toBeUndefined();
    s.flags.beatTobin = true;
    expect(talkTo('adela', s).sets).toBeUndefined();
    s.flags.metJosper = true;
    expect(objective(s).npc).toBe('adela');
    expect(talkTo('adela', s).sets).toBe('orderRead');
  });

  it('lets you lose the Sootkit by assuming, but never by accident', () => {
    const s = newSession();
    expect(talkTo('sootkit', s).choice).toBeUndefined();
    s.flags.beatTobin = true;
    const { options } = talkTo('sootkit', s).choice!;
    expect(options[0]!.sets).toBeUndefined();
    expect(options.filter((o) => o.sets === 'sootkitLeft')).toHaveLength(2);
    expect(options.filter((o) => o.then === 'sootkitJoins')).toHaveLength(1);
    expect(whereIs('sootkit', { flags: { ...s.flags, sootkitLeft: true } })).toBeUndefined();
    // Nobody else in the game can replace it, or losing it would mean nothing.
    for (const [map, { tiles }] of Object.entries(MAPS) as [MapId, (typeof MAPS)[MapId]][]) {
      tiles.forEach((row, y) => [...row].forEach((_, x) => {
        for (const { species } of habitatAt(map, { x, y }, [], FIRST_DAY)?.rows ?? []) expect(rootOf(species)).not.toBe('sootkit');
      }));
    }
  });
});

describe('saves', () => {
  /** What version 4 saved, when the hero was still a courier. */
  const courierSave = () => {
    const { vows: _vows, items: _items, nails: _nails, gear: _gear, flags: { lancelynxRefused: _refused, statsExplained: _stats, furtherSeen: _further, metSmith: _smith, ...flags }, ...same } = newSession();
    return {
      ...same,
      version: 4,
      skills: { points: 1, learned: [], equipped: [] },
      party: [{ ...createCreature('lancelynx', 9), species: 'parcelot' }],
      lodge: [createCreature('wickit', 6)],
      seen: ['parcelot', 'wickit'],
      met: ['parcelot', 'wickit'],
      map: 'postOffice',
      letters: { plain: 2, express: 3, gold: 1 },
      flags: { ...flags, parcelotRefused: true },
    };
  };

  it('keeps the progress of a version 1 save', () => {
    // Written out by hand on purpose: this is what version 1 really saved.
    const creature = (species: string, level: number) => ({ species, level, xp: 3, hp: 20, want: 'rest' });
    const next = migrate({
      version: 1,
      party: ['parcelot', 'thatchling', 'wickit', 'weirling', 'ballotross'].map((id) => creature(id, 7)),
      flags: { introSeen: true, metOdda: false, millRunning: true, gateOpen: false, chapterDone: false, boostExplained: true },
      cell: { x: 6, y: 5 },
      view: 'iso',
      stepsSinceBattle: 2,
      skills: { points: 1, learned: ['softShoes'], equipped: [] },
      missedLegendary: 4,
    })!;
    expect(next).toMatchObject({ version: 23, map: 'village', cell: { x: 6, y: 5 }, missedLegendary: 4, skills: { points: 1, ranks: { softShoes: 2 }, equipped: [] } });
    expect(next.flags).toMatchObject({ steppedOut: true, tookCart: false, millRunning: true, metOdda: true, lancelynxRefused: false });
    expect(next.party.map((c) => c.species)).toEqual(['lancelynx', 'thatchling', 'wickit', 'weirling']);
    expect(next.lodge.map((c) => c.species)).toEqual(['ballotross']);
    expect(statsOf(next.party[0]!).attack).toBeGreaterThan(0);
    expect(Object.keys(next).sort()).toEqual(Object.keys(newSession()).sort());
    expect(Object.keys(next.flags).sort()).toEqual(Object.keys(newSession().flags).sort());
  });

  it('lets somebody who finished chapter one walk straight on', () => {
    const { rest: _rest, lamps: _lamps, ...old } = courierSave();
    const chapterOne = ['introSeen', 'steppedOut', 'tookCart', 'metOdda', 'millRunning', 'gateOpen', 'chapterDone', 'boostExplained', 'parcelotRefused'];
    const next = migrate({ ...old, version: 3, map: 'village', cell: { x: 11, y: 2 }, flags: Object.fromEntries(chapterOne.map((f) => [f, true])) })!;
    expect(Object.keys(next).sort()).toEqual(Object.keys(newSession()).sort());
    expect(Object.keys(next.flags).sort()).toEqual(Object.keys(newSession().flags).sort());
    expect(objective(next).text).toMatch(/north road/);
  });

  it('pays back training and skills from before there were seven stats and three ranks', () => {
    const { items: _items, nails: _nails, gear: _gear, flags: { statsExplained: _stats, furtherSeen: _further, metSmith: _smith, ...flags }, ...now } = newSession();
    const next = migrate({
      ...now,
      version: 5,
      flags,
      party: [{ ...createCreature('lancelynx', 9), points: 1, training: { attack: 2, defence: 1, speed: 0 } }],
      skills: { points: 8, learned: ['steadyHand', 'softShoes', 'earlyBird'], equipped: ['steadyHand'] },
    })!;
    // Four points: three it had used, and one it hadn't. Nobody has points any more, so they were rolled.
    expect(Object.values(next.party[0]!.training).reduce((a, b) => a + b, 0)).toBe(4);
    expect(next.party[0]).not.toHaveProperty('points');
    expect(Object.keys(next.party[0]!.training).sort()).toEqual([...TRAINED_STATS].sort());
    expect(next.skills).toEqual({ points: 8, ranks: { steadyHand: 3, softShoes: 2, earlyBird: 1 }, equipped: ['steadyHand'], wins: 0 });
    expect(next.items.tea).toBe(KETTLE_TEA);
    expect(next.flags.statsExplained).toBe(false);
  });

  it('turns a courier into a hero, with everything they were carrying', () => {
    const next = migrate(courierSave())!;
    expect(next).toMatchObject({ version: 23, map: 'guild', vows: { plain: 2, solemn: 3, gold: 1 }, seen: ['lancelynx', 'wickit'], met: ['lancelynx', 'wickit'] });
    expect(next.party[0]).toMatchObject({ species: 'lancelynx', level: 9 });
    expect(next.lodge[0]).toMatchObject({ species: 'wickit' });
    expect(next.flags.lancelynxRefused).toBe(true);
    expect(JSON.stringify(next)).not.toMatch(/parcelot|postOffice|letters|express/);
    expect(Object.keys(next).sort()).toEqual(Object.keys(newSession()).sort());
    expect(Object.keys(next.flags).sort()).toEqual(Object.keys(newSession().flags).sort());
  });

  it('gives everybody you already had gifts of their own, and never makes them weaker', () => {
    const { nails: _nails, gear: _gear, flags: { metSmith: _smith, ...flags }, ...now } = newSession();
    const old = (['lancelynx', 'gableback', 'wickit', 'weirling'] as const).map((id, i) => {
      const { gifts: _gifts, moves: _moves, offered: _offered, ...creature } = createCreature(id, 9 + i);
      return creature;
    });
    const before = old.map((c) => ({ ...c, gifts: evenGifts(), moves: [], offered: [] }));
    const save = { ...now, version: 6, flags, party: old.slice(0, 2), lodge: old.slice(2) };
    const next = migrate(save)!;
    [...next.party, ...next.lodge].forEach((creature, i) => {
      const [is, was] = [statsOf(creature), statsOf(before[i]!)];
      for (const stat of Object.keys(was) as (keyof typeof was)[]) expect(is[stat], stat).toBeGreaterThanOrEqual(was[stat]);
      expect(creature.hp).toBeGreaterThan(0);
      expect(creature.hp).toBeLessThanOrEqual(is.hp);
      expect(creature).toMatchObject({ moves: createCreature(creature.species, creature.level).moves, offered: [] });
      expect(Object.values(creature.gifts).every((gift) => gift >= 100 && gift <= 110)).toBe(true);
    });
    expect(migrate(save)).toEqual(next);
    expect(next).toMatchObject({ version: 23, nails: 20, gear: {} });
    expect(next.flags.metSmith).toBe(false);
  });

  it('explains vows to everybody once, however far they are', () => {
    const { vowsExplained: _, ...flags } = newSession().flags;
    expect(migrate({ ...newSession(), version: 11, flags })).toMatchObject({ version: 23, flags: { ...flags, vowsExplained: false } });
  });

  it('comes back the same from the text you can copy', () => {
    const session = { ...newSession(), nails: 7, lodge: [createCreature('beamoth', 45)] };
    expect(migrate(JSON.parse(asText(session)))).toEqual(session);
  });

  it('starts over instead of crashing on nonsense', () => {
    for (const junk of [null, 'hello', 7, {}, { version: 99 }]) expect(migrate(junk)).toBeUndefined();
  });
});

describe('projection', () => {
  it('round-trips every cell in both views, so a tap always hits the right tile', () => {
    for (const projection of Object.values(PROJECTIONS)) {
      for (const { tiles } of Object.values(MAPS)) tiles.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) expect(projection.toGrid(projection.toScreen({ x, y }))).toEqual({ x, y });
      });
    }
  });
});
