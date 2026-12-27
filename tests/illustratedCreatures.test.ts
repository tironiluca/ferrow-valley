import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { illustratedWalkPose, frameCell, illustrationPath, ILLUSTRATED_FOOT, ILLUSTRATED_SIZE, LANCELYNX_FRAMES, needsPassing } from '../src/art/illustrationFrames.ts';
import { ACTION_POSES } from '../src/art/creatureActions.ts';
import { DETAIL, PAD } from '../src/art/sculpt.ts';

describe('the illustrated Lancelynx', () => {
  it('uses one transparent local atlas with all nine fixed-size frame cells and the existing ground inset', () => {
    const path = illustrationPath('lancelynx')!;
    const webp = readFileSync(new URL('../' + path, import.meta.url));
    expect(webp.toString('ascii', 0, 4)).toBe('RIFF');
    expect(webp.toString('ascii', 8, 12)).toBe('WEBP');
    // Extended WebP header has the alpha bit and 24-bit dimensions minus one.
    expect(webp.toString('ascii', 12, 16)).toBe('VP8X');
    expect(webp[20]! & 0x10).toBe(0x10);
    expect(webp.readUIntLE(24, 3) + 1).toBe(ILLUSTRATED_SIZE * 3);
    expect(webp.readUIntLE(27, 3) + 1).toBe(ILLUSTRATED_SIZE * 3);
    expect(ILLUSTRATED_SIZE - ILLUSTRATED_FOOT).toBe(PAD * DETAIL);
    expect(LANCELYNX_FRAMES).toEqual(['rest', ...ACTION_POSES, 'passing', 'blink']);
    const cells = LANCELYNX_FRAMES.map(frameCell);
    expect(new Set(cells.map(c => `${c.x},${c.y}`)).size).toBe(9);
    expect(cells.every(c => c.size === ILLUSTRATED_SIZE && c.x >= 0 && c.y >= 0 && c.x + c.size <= ILLUSTRATED_SIZE * 3 && c.y + c.size <= ILLUSTRATED_SIZE * 3)).toBe(true);
    expect(illustrationPath('peatchick')).toBeUndefined();
  });

  it('walks on alternating contact and passing frames instead of restoring neutral between strides', () => {
    const samples = [0, 0.1, 0.3, 0.55, 0.8, 1];
    expect(samples.map(p => illustratedWalkPose(p))).toEqual(['rest', 'step-left', 'passing', 'step-right', 'passing', 'rest']);
    expect(samples.map(p => illustratedWalkPose(p, true))).toEqual(['rest', 'step-right', 'passing', 'step-left', 'passing', 'rest']);
    expect(illustratedWalkPose(0.55, false, 2)).toBe('step-left');
    expect(needsPassing(['ready', 'strike'])).toBe(false);
    expect(needsPassing(['ready', 'step-left'])).toBe(true);
  });
});
