import { describe, expect, it } from 'vitest';
import { personGeometry, SHEET } from '../src/art/folk.ts';
import { footfall, travelLift, worldBreath, type ActorKind, type TravelKind } from '../src/scenes/actorPresentation.ts';
import { idleStretch } from '../src/scenes/battlePresentation.ts';
import { treeRustle } from '../src/scenes/worldPresentation.ts';

describe('battle idle pose', () => {
  it('keeps the feet fixed and only gently stretches the drawing', () => {
    for (let age = 0; age <= 3; age++) for (let time = 0; time <= 10000; time += 37) {
      const pose = idleStretch(time, age);
      expect(pose.x).toBeGreaterThanOrEqual(0.985);
      expect(pose.x).toBeLessThanOrEqual(1);
      expect(pose.y).toBeGreaterThanOrEqual(1);
      expect(pose.y).toBeLessThanOrEqual(1.03);
    }
  });
  it('starts from the original proportions and never accumulates a transform', () => {
    expect(idleStretch(0, 0)).toEqual({ x: 1, y: 1 });
    expect(idleStretch(1800, 0)).toEqual({ x: 1, y: 1 });
    expect(idleStretch(900, 0)).toEqual(idleStretch(2700, 0));
  });
  it('gives younger creatures a livelier rhythm than a legend and avoids mirrored poses', () => {
    expect(idleStretch(900, 0).y).toBeGreaterThan(idleStretch(900, 3).y);
    expect(idleStretch(900, 0, 0.37)).not.toEqual(idleStretch(900, 0));
  });
  it('does not animate when reduced motion is requested', () => {
    expect(idleStretch(999, 0, 0.37, true)).toEqual({ x: 1, y: 1 });
  });
});

describe('overworld idle presentation', () => {
  const kinds = ['person', 'creature', 'legend', 'oxbough'] as const satisfies readonly ActorKind[];
  it('creates no breathing tween for any actor when reduced motion is requested', () => {
    for (const kind of kinds) expect(worldBreath(kind, true)).toBeUndefined();
  });
  it('keeps breaths slight, slower for grown creatures and slowest for giants', () => {
    const young = worldBreath('creature', false, 0)!;
    const grown = worldBreath('creature', false, 2)!;
    expect(young.duration).toBeLessThan(grown.duration);
    expect(young.stretch).toBeGreaterThan(grown.stretch);
    expect(grown.duration).toBeLessThan(worldBreath('legend', false)!.duration);
    expect(worldBreath('legend', false)!.duration).toBeLessThan(worldBreath('oxbough', false)!.duration);
    for (const kind of kinds) {
      expect(worldBreath(kind, false)!.stretch).toBeGreaterThanOrEqual(0.97);
      expect(worldBreath(kind, false)!.stretch).toBeLessThanOrEqual(1.035);
    }
  });
  it('clamps the age to the known art stages', () => {
    expect(worldBreath('creature', false, -1)).toEqual(worldBreath('creature', false, 0));
    expect(worldBreath('creature', false, 3)).toEqual(worldBreath('creature', false, 2));
  });
});

describe('foot-anchored walking', () => {
  it('passes from one contact to the other without a jump', () => {
    expect([0, 0.25, 0.5, 0.65, 1].map((p) => footfall(1, p))).toEqual([-1, 0, 0, 1, 1]);
    expect([0, 0.25, 0.5, 0.65, 1].map((p) => footfall(-1, p))).toEqual([1, 0, 0, -1, -1]);
    expect(footfall(1, 1)).toBe(footfall(-1, 0));
    for (const kind of ['walk', 'push', 'ride', 'slide'] as const satisfies readonly TravelKind[]) {
      for (let i = 0; i <= 20; i++) expect(travelLift(kind, i / 20, false)).toBe(0);
    }
  });
  it('reserves the arc for an actual leap and removes it with reduced motion', () => {
    expect(travelLift('leap', 0, false)).toBe(0);
    expect(travelLift('leap', 0.5, false)).toBe(15);
    expect(travelLift('leap', 1, false)).toBe(0);
    expect(travelLift('leap', 0.5, true)).toBe(0);
  });
});

describe('storybook people', () => {
  it('uses a longer body, smaller head, and a common foot anchor for every pose', () => {
    for (const who of ['player', 'pim', 'odda', 'bram', 'nell', 'josper', 'ottoline', 'corvin', 'atlas'] as const) {
      const { hip, neck, headY, headScale } = personGeometry(who);
      expect(hip, who).toBeLessThan(-6);
      expect(neck, who).toBeLessThan(hip - 9);
      expect(headScale, who).toBeLessThan(0.9);
      expect(headY + 7.65 * headScale, who).toBeLessThan(neck);
      expect(headY - 18 * headScale, who).toBeGreaterThan(-SHEET.feet);
    }
    expect(SHEET.height - SHEET.feet).toBe(3);
  });
});

describe('rustling wildlife tree', () => {
  it('shakes only briefly, stays close to upright, and is still in reduced motion', () => {
    const sampled = Array.from({ length: 44 }, (_, i) => treeRustle(i * 100, 0));
    expect(Math.max(...sampled)).toBeGreaterThan(1);
    expect(Math.min(...sampled)).toBeLessThan(-1);
    expect(sampled.every((angle) => Math.abs(angle) <= 2.5)).toBe(true);
    expect(sampled.slice(7).every((angle) => angle === 0)).toBe(true);
    expect(treeRustle(100, 0, true)).toBe(0);
    expect(treeRustle(4500, 0)).toBeCloseTo(treeRustle(100, 0));
  });
});
