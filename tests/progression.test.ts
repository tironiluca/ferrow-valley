import { describe, expect, it } from 'vitest';
import { attention, battleXp, benchRate, createCreature, gainXp, lateRewardMultiplier, MAX_LEVEL, xpReward, xpToNext } from '../src/core/formulas.ts';
import { powerOf } from '../src/core/gifts.ts';
import { NO_MODIFIERS } from '../src/core/modifiers.ts';
import { seededRng } from '../src/core/rng.ts';
import { battlesToReach } from '../src/core/simulate.ts';
import { rollWild } from '../src/core/encounter.ts';
import { aweOf, levelOf, partyReadiness, teamOf } from '../src/core/team.ts';
import { LEGENDARY, habitatAt, MAPS } from '../src/data/map.ts';
import { wildLimit } from '../src/data/story.ts';
import { asText, migrate, newSession } from '../src/state.ts';

describe('experience progression', () => {
  const wild = (level: number) => createCreature('thatchling', level);
  const oldReward = (level: number) => Math.round(8 * level * powerOf(wild(level)));
  it('keeps early XP, first evolutions and saved thresholds unchanged', () => {
    for (let level = 1; level <= 20; level++) {
      expect(xpReward(wild(level))).toBe(oldReward(level));
      expect(xpToNext(level)).toBe(Math.round(8 * level * 0.8 * Math.sqrt(level)));
      expect(battleXp(level, wild(level), false)).toBe(Math.max(1, Math.round(oldReward(level) * 0.5)));
    }
    expect(battlesToReach(4, 7, 5)).toBeLessThanOrEqual(6);
    expect(battlesToReach(4, 7, 5, true)).toBeLessThanOrEqual(12);
  });

  it('cuts theoretical same-level battles substantially without changing the level cap', () => {
    let old = 0, now = 0;
    for (let level = 20; level < 96; level++) {
      old += xpToNext(level) / oldReward(level);
      now += xpToNext(level) / xpReward(wild(level));
      expect(lateRewardMultiplier(level)).toBeGreaterThanOrEqual(1);
      expect(xpToNext(level)).toBe(Math.round(8 * level * 0.8 * Math.sqrt(level)));
    }
    expect(now).toBeLessThan(old * 0.65);
    expect(gainXp(wild(99), 100_000, seededRng(1)).creature).toMatchObject({ level: MAX_LEVEL, xp: 0 });
  });

  it('does not make farming weaker foes valuable', () => {
    expect(battleXp(80, wild(10), true)).toBe(Math.max(1, Math.round(oldReward(10) * attention(80, 10))));
    expect(battleXp(80, wild(40), true)).toBeLessThan(battleXp(80, wild(80), true) / 3);
  });

  it('helps underlevelled reserves mature without replacing the lead or the XP skill', () => {
    expect(benchRate(5, 15, 0.5)).toBe(0.5);
    expect(benchRate(25, 27, 0.5)).toBe(0.5);
    expect(benchRate(20, 40, 0.5)).toBe(0.75);
    expect(benchRate(20, 40, 0.8)).toBe(1);
    expect(battleXp(20, wild(40), false)).toBeLessThan(battleXp(20, wild(40), true));
    expect(battleXp(20, wild(40), false, { ...NO_MODIFIERS, benchShare: 0.8 })).toBeGreaterThan(battleXp(20, wild(40), false));
  });

  it('keeps existing saves byte-for-byte compatible: levels, progress, gifts and flags', () => {
    const s = newSession();
    s.party = [{ ...wild(60), xp: xpToNext(60) - 1 }];
    s.lodge = [wild(80)];
    s.flags.damMended = true;
    expect(migrate(JSON.parse(asText(s)))).toEqual(s);
  });
});

describe('party-aware adaptive difficulty', () => {
  const party = (...levels: number[]) => levels.map((level) => createCreature('thatchling', level));
  it('uses the top three in a 2:1:1 ratio, without counting fainted status or party order', () => {
    expect(partyReadiness([])).toBe(0);
    expect(partyReadiness(party(22))).toBe(22);
    expect(partyReadiness(party(20, 40))).toBe(30);
    expect(partyReadiness(party(80, 26, 24, 20, 20, 20))).toBe(53);
    expect(partyReadiness(party(20, 26, 20, 80, 24, 20))).toBe(53);
    expect(partyReadiness(party(50, 50, 50, 50))).toBe(50);
    const crew = party(80, 26, 24);
    crew[0]!.hp = 0;
    expect(partyReadiness(crew)).toBe(53);
  });

  it('moderates an uneven team without making a late keeper lower than its intended floor', () => {
    expect(levelOf('cyclops', party(80, 26, 24))).toBe(50);
    expect(levelOf('cyclops', party(80, 80, 80))).toBeGreaterThan(50);
    expect(levelOf('atlas', party(100, 20, 20))).toBe(96);
    expect(levelOf('oracle', party(18))).toBe(15);
    expect(teamOf('atlas', party(100, 20, 20)).map((c) => c.level)).toEqual(teamOf('atlas').map((c) => c.level));
    expect(aweOf('atlas', [createCreature('fafnirvana', 100), ...party(20, 20)])).toBe(1);
  });

  it('scales wild encounters to the travelling party, never a high-level resident', () => {
    const s = newSession();
    s.party = party(15, 13, 12);
    s.lodge = party(99);
    s.flags.damMended = true;
    const field = MAPS.further.tiles.flatMap((row, y) => [...row].map((_, x) => ({ x, y }))).find((cell) => habitatAt('further', cell, [], s.flags))!;
    const rows = habitatAt('further', field, [], s.flags)!.rows;
    const upTo = Math.min(MAPS.further.keepsUp!, wildLimit(s));
    const measured = (ready: number) => {
      const rng = seededRng(7);
      return Array.from({ length: 60 }, () => rollWild(rows, undefined, NO_MODIFIERS, rng, { ready, upTo }).level);
    };
    expect(Math.max(...measured(partyReadiness(s.party)))).toBeLessThan(16);
    expect(Math.max(...measured(99))).toBe(upTo);
    expect(MAPS.village.keepsUp).toBeUndefined();
  });

  it('keeps the legendary hunt and native level floors while capping adaptive growth', () => {
    const hunt = { ...LEGENDARY, missed: 100 };
    const rows = [{ species: 'wickit', min: 5, max: 6, weight: 1 }] as const;
    expect(rollWild(rows, hunt, NO_MODIFIERS, () => 0, { ready: 99, upTo: 10 })).toEqual({ species: LEGENDARY.species, level: 10 });
    expect(rollWild(rows, hunt, NO_MODIFIERS, () => 0, { ready: 5, upTo: 10 }).level).toBe(LEGENDARY.level);
    expect(rollWild(rows, hunt, NO_MODIFIERS, () => 0).level).toBe(LEGENDARY.level);
    const native = [{ species: 'wickit', min: 12, max: 12, weight: 1 }] as const;
    expect(rollWild(native, undefined, NO_MODIFIERS, () => 0, { ready: 99, upTo: 10 }).level).toBe(12);
  });
});
