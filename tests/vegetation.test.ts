import { describe, expect, it } from 'vitest';
import { tuft, tuftLayout, tuftSway, TUFT_RESOLUTION, TUFT_VARIANTS, type Tuft } from '../src/art/vegetation.ts';
import { PROJECTIONS } from '../src/core/projection.ts';
import type { Season } from '../src/data/map.ts';
import { paintLand, type Land } from '../src/art/terrain.ts';

const kinds: Tuft[] = ['tall', 'reeds', 'wheat'];
const seasons: Season[] = ['summer', 'autumn', 'winter', 'spring'];

describe('illustrated vegetation', () => {
  it('renders distinct, deterministic silhouettes for every variant and season, at fixed double resolution', () => {
    for (const kind of kinds) for (const season of seasons) {
      const silhouettes = new Set<string>();
      for (let variant = 0; variant < TUFT_VARIANTS; variant++) {
        const { width, height, pixels } = tuft(kind, variant, season);
        expect([width, height]).toEqual([24 * TUFT_RESOLUTION, 24 * TUFT_RESOLUTION]);
        expect(pixels).toEqual(tuft(kind, variant, season).pixels);
        silhouettes.add(Array.from(pixels, p => p >>> 24 > 127 ? '1' : '0').join(''));
        expect(pixels.filter(p => p >>> 24 > 127).length).toBeGreaterThan(200);
        expect(pixels.filter(p => p >>> 24 === 0).length).toBeGreaterThan(width * height * 0.35);
        for (let x = 0; x < width; x++) {
          expect(pixels[x]).toBe(0);
          expect(pixels[(height - 1) * width + x]).toBe(0);
        }
        for (let y = 0; y < height; y++) {
          expect(pixels[y * width]).toBe(0);
          expect(pixels[y * width + width - 1]).toBe(0);
        }
      }
      expect(silhouettes.size).toBe(TUFT_VARIANTS);
    }
  });

  it('keeps new spring, autumn and winter pigments distinct from summer', () => {
    for (const kind of kinds) {
      const palettes = new Set(seasons.map(season => Array.from(tuft(kind, 3, season).pixels).join(',')));
      expect(palettes.size).toBe(seasons.length);
    }
    expect(tuft('tall', 0).pixels).not.toEqual(tuft('reeds', 0).pixels);
    expect(tuft('reeds', 0).pixels).not.toEqual(tuft('wheat', 0).pixels);
  });

  it('paints autumn and spring encounter ground with seasonal pigments', () => {
    const land: Land = { size: { x: 2, y: 2 }, material: () => 'tall', shades: [], things: [], trees: [], flowers: () => false };
    const summer = paintLand({ ...land, season: 'summer' }, 'topdown');
    const autumn = paintLand({ ...land, season: 'autumn' }, 'topdown');
    const spring = paintLand({ ...land, season: 'spring' }, 'topdown');
    expect(autumn.pixels).not.toEqual(summer.pixels);
    expect(spring.pixels).not.toEqual(summer.pixels);
    expect([autumn.width, autumn.height]).toEqual([summer.width, summer.height]);
  });

  it('scatters exactly four roots inside each tile, reproducibly, in both projections', () => {
    const variants = new Set<number>();
    for (let x = 0; x < 12; x++) for (let y = 0; y < 12; y++) {
      const roots = tuftLayout({ x, y });
      expect(roots).toEqual(tuftLayout({ x, y }));
      expect(roots).toHaveLength(4);
      roots.forEach(({ dx, dy, variant }, i) => {
        expect(Math.sign(dx)).toBe(i % 2 ? 1 : -1);
        expect(Math.sign(dy)).toBe(i < 2 ? -1 : 1);
        expect(Math.abs(dx)).toBeLessThan(0.3);
        expect(Math.abs(dy)).toBeLessThan(0.3);
        expect(variant).toBeGreaterThanOrEqual(0);
        expect(variant).toBeLessThan(TUFT_VARIANTS);
        variants.add(variant);
        for (const projection of Object.values(PROJECTIONS)) {
          const root = projection.toGrid(projection.toScreen({ x: x + dx, y: y + dy }));
          expect(root.x + 0).toBe(x);
          expect(root.y + 0).toBe(y);
        }
      });
    }
    expect(variants.size).toBe(TUFT_VARIANTS);
  });

  it('parts from centre with a restrained angle, even on a diagonal', () => {
    for (let i = 0; i < 4; i++) {
      expect(tuftSway(-1, i)).toBeLessThan(0);
      expect(tuftSway(1, i)).toBeGreaterThan(0);
      expect(Math.abs(tuftSway(0, i))).toBeLessThanOrEqual(12);
    }
  });
});
