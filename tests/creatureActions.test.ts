import { describe, expect, it } from 'vitest';
import { BATTLERS } from '../src/art/battlers.ts';
import { ACTION_POSES, actionOffset, actionPicture, poseLancelynx, stepPose } from '../src/art/creatureActions.ts';
import { motionKind } from '../src/art/creatureMotion.ts';
import { DETAIL, PAD, render, type Picture } from '../src/art/sculpt.ts';

/** Connected silhouette, not the aura. A one-pixel antialias fragment is harmless. */
function connected({ size, body }: Picture): number {
  const mask = body.slice();
  let total = 0, largest = 0;
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue;
    mask[i] = 0;
    const stack = [i];
    let count = 0;
    while (stack.length) {
      const at = stack.pop()!;
      count++;
      const neighbours = [at - size, at + size, ...(at % size ? [at - 1] : []), ...(at % size < size - 1 ? [at + 1] : [])];
      for (const next of neighbours) if (next >= 0 && next < mask.length && mask[next]) {
        mask[next] = 0;
        stack.push(next);
      }
    }
    total += count;
    largest = Math.max(largest, count);
  }
  return largest / total;
}

describe('articulated action sprites', () => {
  it('alternates contact and passing poses for forward and backward travel, ending at rest', () => {
    const progress = [0, 0.1, 0.3, 0.55, 0.8, 1];
    expect(progress.map((p) => stepPose(p))).toEqual(['rest', 'step-left', 'rest', 'step-right', 'rest', 'rest']);
    expect(progress.map((p) => stepPose(p, true))).toEqual(['rest', 'step-right', 'rest', 'step-left', 'rest', 'rest']);
  });

  it('keeps Lancelynx attached as one silhouette while its paws, face and shield articulate', () => {
    const sculpture = BATTLERS.lancelynx;
    const base = render(sculpture);
    expect(connected(base)).toBeGreaterThan(0.995);
    for (const pose of ACTION_POSES) {
      const posed = render(poseLancelynx(sculpture, pose), false, DETAIL, false, base.size);
      expect(posed.size, pose).toBe(base.size);
      expect(connected(posed), pose).toBeGreaterThan(0.995);
      expect(posed.pixels.some((pixel, at) => pixel !== base.pixels[at]), pose).toBe(true);
      expect(posed.body.some((pixel, at) => pixel > 0 && (at < posed.size * 3 || at >= posed.size * (posed.size - 3) || at % posed.size < 3 || at % posed.size >= posed.size - 3)), pose).toBe(false);
    }
    const shield = (s: typeof sculpture) => s.parts.filter((part) => part.rig === 'shield');
    expect(shield(poseLancelynx(sculpture, 'guard'))).not.toEqual(shield(sculpture));
    const farLeg = (s: typeof sculpture) => s.parts.find((part) => part.rig === 'farLeg');
    expect(farLeg(poseLancelynx(sculpture, 'step-left'))).not.toEqual(farLeg(poseLancelynx(sculpture, 'step-right')));
  });

  it('keeps all six family poses different, bounded and foot-anchored during attack and defence', () => {
    for (const id of ['sootkit', 'lampyre', 'peatchick', 'axoladle', 'portcupine', 'wickit'] as const) {
      const base = render(BATTLERS[id], false, 2), foot = 1 - PAD * 2 / base.size;
      const plantedAt = Math.ceil(foot * 0.85 * base.size) * base.size * 4;
      for (const pose of ACTION_POSES) {
        const moved = actionPicture(id, BATTLERS[id], base, 2, pose);
        expect(moved.length, id).toBe(base.pixels.length);
        expect(moved.some((pixel, at) => pixel !== base.pixels[at]), id + pose).toBe(true);
        if (!pose.startsWith('step')) expect(moved.subarray(plantedAt), id).toEqual(base.pixels.subarray(plantedAt));
      }
      for (const pose of ACTION_POSES) {
        expect(actionOffset(motionKind(id), pose, 0, 0.4, foot)).toEqual([0, 0]);
        const [dx, dy] = actionOffset(motionKind(id), pose, 0.6, 0.3, foot);
        expect(Math.abs(dx)).toBeLessThan(0.1);
        expect(Math.abs(dy)).toBeLessThan(0.1);
      }
    }
  });

  it('never applies a walking-foot lift to swimming or winged families', () => {
    for (const kind of ['water', 'wings'] as const) for (const pose of ['step-left', 'step-right'] as const) {
      for (let y = 0; y <= 1; y += 0.1) expect(actionOffset(kind, pose, 0.7, y, 0.92)[1]).toBe(0);
    }
  });
});
