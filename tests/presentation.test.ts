import { describe, expect, it } from 'vitest';
import { idleStretch } from '../src/scenes/battlePresentation.ts';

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
