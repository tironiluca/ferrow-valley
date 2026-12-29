import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bestiary, PROGRESS_DOCS, withIllustrationProgress } from '../scripts/bestiary.ts';
import { digest, portraitSource, STAMP_SHEET, steadyJson } from '../scripts/bestiary-art.ts';
import type { SpeciesId } from '../src/core/types.ts';
import { SPECIES, totalOf } from '../src/data/creatures.ts';

const ALL = Object.keys(SPECIES) as SpeciesId[];
const file = (path: string) => new URL(`../docs/${path}`, import.meta.url);

describe('docs/BESTIARY.md', () => {
  it('says what the game says. If this fails: npm run bestiary', () => {
    expect(readFileSync(file('BESTIARY.md'), 'utf8')).toBe(bestiary());
  });

  it('keeps the illustration counts in the English and Italian guides current', () => {
    for (const { path, noun } of PROGRESS_DOCS) {
      const current = readFileSync(new URL(path, import.meta.url), 'utf8');
      expect(withIllustrationProgress(current, noun), path).toBe(current);
    }
  });

  it('has everybody in it, with a portrait', () => {
    const text = bestiary();
    for (const id of ALL) {
      expect(text, id).toContain(`| **${SPECIES[id].name}** |`);
      expect(existsSync(file(`images/bestiary/${id}.webp`)), id).toBe(true);
    }
  });

  it('keeps the artwork current and complete. If this fails: npm run bestiary:art', () => {
    const manifest = JSON.parse(readFileSync(file('images/bestiary/manifest.json'), 'utf8'));
    expect(manifest.source).toBe(portraitSource());
    expect(digest(readFileSync(STAMP_SHEET))).toBe(manifest.stamps);
    expect(Object.keys(manifest.portraits).sort()).toEqual([...ALL].sort());
    for (const id of ALL) expect(digest(readFileSync(file(`images/bestiary/${id}.webp`))), id).toBe(manifest.portraits[id]);
  });

  it('gives the drawings the same fingerprint on every version of Node', () => {
    expect(steadyJson({ at: [0.1 + 0.2, Math.sin(1)] })).toBe(steadyJson({ at: [0.3, Math.sin(1) + 1e-15] }));
    expect(steadyJson([1.00001])).not.toBe(steadyJson([1.00002]));
  });

  it('adds up all eight stats, and growing up is always worth it', () => {
    expect(totalOf('lancelynx')).toBeCloseTo(Object.values(SPECIES.lancelynx.stats).reduce((a, b) => a + b), 5);
    for (const id of ALL) {
      const into = SPECIES[id].evolution?.into;
      if (into) expect(totalOf(into), `${id} to ${into}`).toBeGreaterThan(totalOf(id));
    }
  });
});
