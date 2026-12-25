import { describe, expect, it } from 'vitest';
import { startBattle, step } from '../src/core/battle.ts';
import { createCreature, MAX_LEVEL, peakOf, promiseOf, statsOf, strengthOf, usualStrength } from '../src/core/formulas.ts';
import { gradeOf } from '../src/core/gifts.ts';
import { leapChances, leapsAt, leapsOf, learnFrom, LESSONS_FOR_A_LEAP, MOST_TRAINING, practise, seasoned, teaches, untrained } from '../src/core/practice.ts';
import { seededRng } from '../src/core/rng.ts';
import { sorted } from '../src/core/team.ts';
import { TRAINED_STATS, type Creature, type Gifts, type SpeciesId } from '../src/core/types.ts';
import { SPECIES } from '../src/data/creatures.ts';
import { asText, migrate, newSession } from '../src/state.ts';

const gifts = (n: number): Gifts => ({ hp: n, attack: n, defence: n, spirit: n, resolve: n, speed: n, luck: n, charm: n });
/** On time with every leap, so that lessons only count for the next one. */
const grown = (id: SpeciesId, level: number, seed = 1): Creature => practise(createCreature(id, level), leapsAt(level), seededRng(seed)).creature;

describe('strength', () => {
  it('knows about leaps and levels, and the grade doesn’t', () => {
    const star = createCreature('beamoth', 36, 'company', gifts(109));
    const veteran = { ...createCreature('beamoth', 39, 'company', gifts(104)), training: { ...untrained(), spirit: 12, defence: 5, attack: 4 } };
    expect([gradeOf(star), gradeOf(veteran)]).toEqual(['S', 'B']);
    expect(strengthOf(veteran)).toBeGreaterThan(strengthOf(star));
    expect(sorted([star, veteran], 'grade')[0]).toBe(star);
    expect(sorted([star, veteran], 'strength')[0]).toBe(veteran);
  });

  it('is about what is usual for somebody average who missed nothing', () => {
    for (const id of ['mansaurd', 'beamoth', 'owlmighty', 'lancelynx'] as const) {
      const mean = Array.from({ length: 60 }, (_, i) => strengthOf(grown(id, 48, i))).reduce((a, b) => a + b) / 60;
      expect(mean / usualStrength(id, 48), id).toBeCloseTo(1, 1);
    }
  });

  it('never gets past what the chart says is possible', () => {
    const everything = practise(createCreature('wickit', 50), 999, seededRng(1)).creature;
    expect(statsOf(everything)).toEqual(peakOf(createCreature('wickit', 50)));
    expect(leapChances(everything)).toEqual([]);
  });
});

describe('lessons', () => {
  it('has a teacher for everything', () => {
    expect(new Set((Object.keys(SPECIES) as SpeciesId[]).map(teaches))).toEqual(new Set(TRAINED_STATS));
    expect([teaches('dingbat'), teaches('mansaurd'), teaches('owlmighty')]).toEqual(['speed', 'defence', 'spirit']);
  });

  it('moves the next leap towards whoever you fight, and then forgets', () => {
    const rng = seededRng(3);
    let owl = grown('owlmighty', 30);
    const before = leapChances(owl).find(({ stat }) => stat === 'speed')!.weight;
    for (let i = 0; i < 10; i++) owl = learnFrom(owl, 'dingbat', rng).creature;
    expect(leapsOf(owl)).toBe(leapsAt(30));
    expect(leapChances(owl).find(({ stat }) => stat === 'speed')!.weight).toBeGreaterThan(before * 2);
    expect(practise(owl, 1, rng).creature.lessons).toEqual(untrained());
  });

  it('lets somebody who joined late catch up, and no further than that', () => {
    const rng = seededRng(4);
    let stray = seasoned(createCreature('beamoth', 45), seededRng(2));
    const missing = leapsAt(45) - leapsOf(stray);
    expect(missing).toBeGreaterThan(8);
    for (let i = 0; i < missing * LESSONS_FOR_A_LEAP; i++) stray = learnFrom(stray, 'mansaurd', rng).creature;
    expect(leapsOf(stray)).toBe(leapsAt(45));
    for (let i = 0; i < 50; i++) stray = learnFrom(stray, 'mansaurd', rng).creature;
    expect(leapsOf(stray)).toBe(leapsAt(45));
    expect(stray.training.defence).toBeLessThanOrEqual(MOST_TRAINING);
  });

  it('is only for whoever stood in front', () => {
    const party = [grown('mansaurd', 40), grown('beamoth', 40)];
    const { state, events } = step(startBattle(party, { ...createCreature('dingbat', 12), hp: 1 }), { type: 'move', index: 0, glory: 0 }, () => 0.5);
    expect(events.some(({ type }) => type === 'xp')).toBe(true);
    expect(state.party[0]!.lessons.speed + leapsOf(state.party[0]!)).toBeGreaterThan(leapsOf(party[0]!));
    expect(state.party[1]!.lessons).toEqual(untrained());
  });
});

it('gives everybody from an old save a clean slate, also whoever is away', () => {
  const plain = ({ lessons: _, ...rest }: Creature) => rest;
  const session = newSession();
  const old = { ...session, version: 13, party: [plain(grown('beamoth', 39))], lodge: [plain(createCreature('sootkit', 10))], away: plain(createCreature('lancelynx', 20)) };
  const now = migrate(JSON.parse(JSON.stringify(old)))!;
  for (const creature of [...now.party, ...now.lodge, now.away!]) expect(creature.lessons).toEqual(untrained());
  expect(strengthOf(now.party[0]!)).toBe(strengthOf(grown('beamoth', 39)));
  expect(migrate(JSON.parse(asText(now)))).toEqual(now);
});

describe('strength without the level', () => {
  const raised = (species: SpeciesId, level: number, gift: number, seed: number) => {
    const young = createCreature(species, 5, 'rest', gifts(gift));
    return practise({ ...young, level }, leapsAt(level), seededRng(seed)).creature;
  };

  it('is about the same number at every level, for the same creature', () => {
    for (const level of [5, 20, 50, 80, 100]) {
      const all = Array.from({ length: 20 }, (_, i) => promiseOf(raised('beamoth', level, 100, i + 1)));
      const mean = all.reduce((a, b) => a + b, 0) / all.length;
      expect(Math.abs(mean / usualStrength('beamoth', MAX_LEVEL) - 1), `level ${level}`).toBeLessThan(0.02);
    }
  });

  it('is where a gifted beginner beats a plain veteran', () => {
    const [beginner, veteran] = [raised('dreadnoodle', 30, 112, 1), raised('dreadnoodle', 60, 98, 2)];
    expect(strengthOf(beginner)).toBeLessThan(strengthOf(veteran));
    expect(promiseOf(beginner)).toBeGreaterThan(promiseOf(veteran));
  });

  it('counts whoever they are going to be, and is nothing but the strength once they are at the top', () => {
    expect(promiseOf(createCreature('wickit', 5))).toBe(promiseOf(createCreature('beamoth', 5)));
    const done = raised('beamoth', MAX_LEVEL, 105, 3);
    expect(promiseOf(done)).toBe(strengthOf(done));
  });
});
