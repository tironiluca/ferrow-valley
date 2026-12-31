import { describe, expect, it } from 'vitest';
import { BATTLERS } from '../src/art/battlers.ts';
import { BLINK_FRAME, canBlink, creatureFrame, livingFrame, motionKind, motionOffset, motionSeed, MOTION_POSES, STILL_FRAME, type MotionKind } from '../src/art/creatureMotion.ts';
import { DETAIL, PAD, render } from '../src/art/sculpt.ts';

const examples = ['lancelynx', 'lampyre', 'peatchick', 'axoladle', 'portcupine', 'wickit'] as const;
const kinds: MotionKind[] = ['tail', 'wings', 'foliage', 'water', 'weighted', 'breath'];

describe('living creature pictures', () => {
  it('gives the six body types different motion fields and rhythms', () => {
    expect(examples.map(motionKind)).toEqual(kinds);
    const poses = kinds.map((kind) => [0.2, 0.5, 0.8].map((x) => motionOffset(kind, x, 0.22, 0.94, 1)));
    expect(new Set(poses.map((pose) => JSON.stringify(pose))).size).toBe(kinds.length);
    expect(motionSeed('lancelynx', 13)).not.toBe(motionSeed('lancelynx', 29));
    for (const kind of kinds) {
      const frames = Array.from({ length: 400 }, (_, i) => creatureFrame(i * 19, kind, 0.31, false, false));
      expect(new Set(frames).size).toBe(MOTION_POSES.length);
      expect(frames.every((frame) => frame >= 0 && frame < BLINK_FRAME)).toBe(true);
    }
  });

  it('keeps the feet and canvas edges planted and the rest frame identical', () => {
    for (const id of examples) {
      const { pixels, size } = render(BATTLERS[id], false, 2);
      const foot = 1 - PAD * 2 / size;
      const base = Math.ceil(foot * 0.85 * size) * size * 4;
      expect(livingFrame(pixels, size, foot, motionKind(id), 0)).toBe(pixels);
      for (const amount of [-1, 1]) {
        const moved = livingFrame(pixels, size, foot, motionKind(id), amount);
        expect(moved.length).toBe(pixels.length);
        expect(moved.subarray(base)).toEqual(pixels.subarray(base));
        expect(moved.some((pixel, at) => pixel !== pixels[at])).toBe(true);
        for (let y = 0; y < size; y++) {
          expect(moved[(y * size) * 4 + 3], id).toBe(pixels[(y * size) * 4 + 3]);
          expect(moved[(y * size + size - 1) * 4 + 3], id).toBe(pixels[(y * size + size - 1) * 4 + 3]);
        }
      }
    }
  });

  it('mirrors the tail motion rather than moving both combatants the same way', () => {
    const size = 40, pixels = new Uint8ClampedArray(size * size * 4);
    for (let y = 4; y < 28; y++) for (let x = 12; x < 36; x++) pixels.set([180, 110, 75, 255], (y * size + x) * 4);
    const mirror = (source: Uint8ClampedArray<ArrayBuffer>) => {
      const result = new Uint8ClampedArray(source.length);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const at = (y * size + x) * 4;
        result.set(source.subarray(at, at + 4), (y * size + size - x - 1) * 4);
      }
      return result;
    };
    expect(livingFrame(mirror(pixels), size, 0.92, 'tail', 1, true)).toEqual(mirror(livingFrame(pixels, size, 0.92, 'tail', 1)));
  });

  it('paints closed lids for organic eyes and never turns off magical eyes', () => {
    const cat = BATTLERS.lancelynx, spirit = BATTLERS.thatchling;
    expect(canBlink(cat)).toBe(true);
    expect(canBlink(spirit)).toBe(false);
    const open = render(cat), closed = render(cat, false, DETAIL, true);
    expect(closed.size).toBe(open.size);
    expect(closed.body).toEqual(open.body);
    expect(closed.pixels.some((pixel, at) => pixel !== open.pixels[at])).toBe(true);
    expect(render(spirit, false, 2, true).pixels).toEqual(render(spirit, false, 2).pixels);
  });

  it('blinks briefly, but never changes the frame in reduced motion', () => {
    expect(creatureFrame(50, 'tail', 0, true, false)).toBe(BLINK_FRAME);
    expect(creatureFrame(130, 'tail', 0, true, false)).not.toBe(BLINK_FRAME);
    expect(creatureFrame(3450, 'tail', 0, true, false)).toBe(BLINK_FRAME);
    for (const kind of kinds) for (let t = 0; t < 10000; t += 41) {
      expect(creatureFrame(t, kind, 0.73, true, true)).toBe(STILL_FRAME);
    }
  });
});
