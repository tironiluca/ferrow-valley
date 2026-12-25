import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bestiary, totalOf } from '../scripts/bestiary.ts';
import type { SpeciesId } from '../src/core/types.ts';
import { SPECIES } from '../src/data/creatures.ts';

const ALL = Object.keys(SPECIES) as SpeciesId[];
const file = (path: string) => new URL(`../docs/${path}`, import.meta.url);

describe('docs/BESTIARY.md', () => {
  it('says what the game says. If this fails: npm run bestiary', () => {
    expect(readFileSync(file('BESTIARY.md'), 'utf8')).toBe(bestiary());
  });

  it('has everybody in it, with a portrait', () => {
    const text = bestiary();
    for (const id of ALL) {
      expect(text, id).toContain(`| **${SPECIES[id].name}** |`);
      expect(existsSync(file(`images/bestiary/${id}.webp`)), id).toBe(true);
    }
  });

  it('adds up all eight stats, and growing up is always worth it', () => {
    expect(totalOf('lancelynx')).toBeCloseTo(Object.values(SPECIES.lancelynx.stats).reduce((a, b) => a + b), 5);
    for (const id of ALL) {
      const into = SPECIES[id].evolution?.into;
      if (into) expect(totalOf(into), `${id} to ${into}`).toBeGreaterThan(totalOf(id));
    }
  });
});
