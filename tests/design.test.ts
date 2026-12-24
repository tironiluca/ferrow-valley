import { describe, expect, it } from 'vitest';
import { legendaryChance } from '../src/core/encounter.ts';
import { createCreature, recruitChance } from '../src/core/formulas.ts';
import { NO_MODIFIERS } from '../src/core/modifiers.ts';
import { encountersUntilLegendary, simulate } from '../src/core/simulate.ts';
import { findPath, type Cell } from '../src/core/world.ts';
import { PROJECTIONS } from '../src/core/projection.ts';
import { ENCOUNTERS, isWalkable, MAP, SAFE_SPOT, START, tileAt } from '../src/data/map.ts';
import { modifiersOf, pressSkill, SKILLS, SLOTS, type SkillBook, type SkillId } from '../src/data/skills.ts';
import { NPCS } from '../src/data/story.ts';
import type { SpeciesId } from '../src/core/types.ts';

/*
 * These tests pin down design intent, not code. If one fails after you edited the data,
 * the question is "did I mean to change the game like this?"
 */

describe('balance', () => {
  const rate = (a: Parameters<typeof simulate>[0], b: Parameters<typeof simulate>[1]) => simulate(a, b).winRate;

  it('makes the first meadow safe for the starter', () => {
    for (const row of ENCOUNTERS.o!) {
      expect(rate({ species: 'parcelot', level: 5 }, { species: row.species, level: row.max })).toBeGreaterThan(0.9);
    }
  });

  it('makes the reeds a wall for the starter alone, and a door for a fresh Thatchling', () => {
    expect(rate({ species: 'parcelot', level: 5 }, { species: 'weirling', level: 6 })).toBeLessThan(0.25);
    expect(rate({ species: 'thatchling', level: 3 }, { species: 'weirling', level: 7 })).toBeGreaterThan(0.8);
  });

  it('leaves an underdog some hope in an even match', () => {
    expect(rate({ species: 'parcelot', level: 4 }, { species: 'parcelot', level: 5 })).toBeGreaterThan(0.2);
  });

  it('keeps fights between 3 and 7 turns', () => {
    for (const species of ['parcelot', 'thatchling', 'weirling'] as const) {
      const { turns } = simulate({ species, level: 5 }, { species, level: 5 });
      expect(turns).toBeGreaterThan(3);
      expect(turns).toBeLessThan(7);
    }
  });
});

describe('skills', () => {
  const ids = Object.keys(SKILLS) as SkillId[];

  it('every skill changes something', () => {
    for (const id of ids) expect(modifiersOf([id]), id).not.toEqual(NO_MODIFIERS);
  });

  it('give the same result in any order', () => {
    const forward = modifiersOf(ids);
    const backward = modifiersOf([...ids].reverse());
    for (const key of Object.keys(forward) as (keyof typeof forward)[]) expect(forward[key]).toBeCloseTo(backward[key]);
  });

  it('help, without any combination ending even fights in one turn', () => {
    const plain = simulate({ species: 'parcelot', level: 5 }, { species: 'parcelot', level: 5 });
    const built = modifiersOf(['steadyHand', 'earlyBird']);
    expect(simulate({ species: 'parcelot', level: 5 }, { species: 'parcelot', level: 5 }, built).winRate).toBeGreaterThan(plain.winRate);
    for (const species of ['parcelot', 'thatchling', 'wickit', 'weirling', 'ballotross'] as SpeciesId[]) {
      const { turns } = simulate({ species, level: 8 }, { species, level: 8 }, built, 500);
      expect(turns, species).toBeGreaterThan(1.8);
    }
  });

  it('cost points once, and are limited by slots', () => {
    let book: SkillBook = { points: 99, learned: [], equipped: [] };
    for (const id of ids) book = pressSkill(book, id);
    expect(book.learned).toHaveLength(ids.length);
    expect(book.equipped).toHaveLength(SLOTS);
    const points = book.points;
    book = pressSkill(pressSkill(book, ids[0]!), ids[0]!);
    expect(book.points).toBe(points);
    expect(pressSkill({ points: 0, learned: [], equipped: [] }, 'oldStories').learned).toEqual([]);
  });
});

describe('legendary', () => {
  it('is a hunt, but one that always ends', () => {
    expect(legendaryChance(0, NO_MODIFIERS)).toBeLessThan(0.05);
    expect(encountersUntilLegendary(0.5)).toBeGreaterThan(6);
    expect(encountersUntilLegendary(0.99)).toBeLessThan(35);
    expect(encountersUntilLegendary(0.5, modifiersOf(['oldStories']))).toBeLessThan(7);
  });

  it('needs the right offer, stamps and skills together to be a safe bet', () => {
    const tired = { ...createCreature('ballotross', 8, 'company'), hp: 5 };
    expect(recruitChance(tired, 'company')).toBeLessThan(0.45);
    expect(recruitChance(tired, 'company', 3, modifiersOf(['silverTongue']))).toBeGreaterThan(0.75);
    expect(recruitChance(tired, 'rest', 3, modifiersOf(['silverTongue']))).toBeLessThan(0.4);
  });
});

describe('map', () => {
  const people = Object.values(NPCS).map((npc) => npc.cell);
  const open = (gateOpen: boolean) => (c: Cell) =>
    isWalkable(c, gateOpen) && !people.some((p) => p.x === c.x && p.y === c.y);
  const find = (tile: string): Cell => {
    const y = MAP.findIndex((row) => row.includes(tile));
    return { x: MAP[y]!.indexOf(tile), y };
  };

  it('is a clean rectangle', () => {
    expect(new Set(MAP.map((row) => row.length)).size).toBe(1);
  });

  it('puts people and spawn points on walkable ground', () => {
    for (const cell of [START, SAFE_SPOT, ...people]) expect(isWalkable(cell, false), JSON.stringify(cell)).toBe(true);
  });

  it('can be finished, but not before the gate opens', () => {
    for (const goal of [...people, find('o'), find('r'), find('k')]) {
      expect(findPath(START, goal, open(false)), JSON.stringify(goal)).toBeDefined();
    }
    expect(tileAt({ x: 11, y: 0 })).toBe(':');
    expect(findPath(START, { x: 11, y: 0 }, open(false))).toBeUndefined();
    expect(findPath(START, { x: 11, y: 0 }, open(true))).toBeDefined();
  });
});

describe('projection', () => {
  it('round-trips every cell in both views, so a tap always hits the right tile', () => {
    for (const projection of Object.values(PROJECTIONS)) {
      MAP.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) expect(projection.toGrid(projection.toScreen({ x, y }))).toEqual({ x, y });
      });
    }
  });
});
