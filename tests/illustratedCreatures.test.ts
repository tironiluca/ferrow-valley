import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { illustratedWalkPose, frameCell, illustrationPath, ILLUSTRATED_FOOT, ILLUSTRATED_SIZE, ILLUSTRATED_FRAMES, ILLUSTRATED_SPECIES, illustratedEyeRegion, needsPassing } from '../src/art/illustrationFrames.ts';
import { ACTION_POSES } from '../src/art/creatureActions.ts';
import type { SpeciesId } from '../src/core/types.ts';
import { SPECIES } from '../src/data/creatures.ts';
import { DETAIL, PAD } from '../src/art/sculpt.ts';

describe('individually illustrated creatures', () => {
  it.each(ILLUSTRATED_SPECIES)('%s uses a transparent local atlas with the nine registered frames', (species) => {
    const path = illustrationPath(species)!;
    const webp = readFileSync(new URL('../' + path, import.meta.url));
    expect(webp.toString('ascii', 0, 4)).toBe('RIFF');
    expect(webp.toString('ascii', 8, 12)).toBe('WEBP');
    // Extended WebP header has the alpha bit and 24-bit dimensions minus one.
    expect(webp.toString('ascii', 12, 16)).toBe('VP8X');
    expect(webp[20]! & 0x10).toBe(0x10);
    expect(webp.readUIntLE(24, 3) + 1).toBe(ILLUSTRATED_SIZE * 3);
    expect(webp.readUIntLE(27, 3) + 1).toBe(ILLUSTRATED_SIZE * 3);
    expect(ILLUSTRATED_SIZE - ILLUSTRATED_FOOT).toBe(PAD * DETAIL);
    expect(ILLUSTRATED_FRAMES).toEqual(['rest', ...ACTION_POSES, 'passing', 'blink']);
    const cells = ILLUSTRATED_FRAMES.map(frameCell);
    expect(new Set(cells.map(c => `${c.x},${c.y}`)).size).toBe(9);
    expect(cells.every(c => c.size === ILLUSTRATED_SIZE && c.x >= 0 && c.y >= 0 && c.x + c.size <= ILLUSTRATED_SIZE * 3 && c.y + c.size <= ILLUSTRATED_SIZE * 3)).toBe(true);
    const eye = illustratedEyeRegion(species, false), mirrored = illustratedEyeRegion(species, true);
    expect(mirrored).toEqual({ ...eye, x: ILLUSTRATED_SIZE - eye.x });
    expect(eye.x - eye.width / 2).toBeGreaterThan(0);
    expect(eye.x + eye.width / 2).toBeLessThan(ILLUSTRATED_SIZE);
    expect(eye.y + eye.height / 2).toBeLessThan(ILLUSTRATED_FOOT);
  });

  it('keeps the artwork directory, registry and procedural fallback in agreement', () => {
    const files = readdirSync(new URL('../src/art/illustrated/', import.meta.url)).filter(p => p.endsWith('.webp')).sort();
    expect(files).toEqual(ILLUSTRATED_SPECIES.map(id => id + '.webp').sort());
    for (const id of Object.keys(SPECIES) as SpeciesId[]) {
      expect(!!illustrationPath(id), id).toBe(files.includes(id + '.webp'));
    }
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
