import { describe, expect, it } from 'vitest';
import { attention, battleXp, benchRate, createCreature, gainXp, lateRewardMultiplier, MAX_LEVEL, xpReward, xpToNext } from '../src/core/formulas.ts';
import { powerOf } from '../src/core/gifts.ts';
import { NO_MODIFIERS } from '../src/core/modifiers.ts';
import { seededRng } from '../src/core/rng.ts';
import { battlesToReach } from '../src/core/simulate.ts';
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
