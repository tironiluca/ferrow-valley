import { describe, expect, it } from 'vitest';
import { legendaryChance } from '../src/core/encounter.ts';
import { createCreature, recruitChance, statsOf } from '../src/core/formulas.ts';
import { NO_MODIFIERS } from '../src/core/modifiers.ts';
import { DESK_LETTERS, MOVES, rootOf, SPECIES } from '../src/data/creatures.ts';
import { battlesToReach, encountersUntilLegendary, simulate } from '../src/core/simulate.ts';
import { findPath, followStep, neighbour, same, type Cell } from '../src/core/world.ts';
import { PROJECTIONS } from '../src/core/projection.ts';
import { ENCOUNTERS, isWalkable, MAPS, SAFE_SPOT, START, tileAt, type MapId } from '../src/data/map.ts';
import { modifiersOf, pressSkill, SKILLS, SLOTS, type SkillBook, type SkillId } from '../src/data/skills.ts';
import { EXAMINE, NPCS, talkTo } from '../src/data/story.ts';
import { migrate, newSession } from '../src/state.ts';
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

describe('growth', () => {
  const young = (Object.keys(SPECIES) as SpeciesId[]).filter((id) => SPECIES[id].evolution?.into);

  it('makes evolving a clear step up, but never a reason to ignore elements', () => {
    for (const id of young) {
      const { into, level } = SPECIES[id].evolution!;
      expect(simulate({ species: into!, level }, { species: id, level }).winRate, id).toBeGreaterThan(0.85);
    }
    expect(simulate({ species: 'lampyre', level: 8 }, { species: 'gableback', level: 8 }).winRate).toBeGreaterThan(0.85);
    expect(simulate({ species: 'gableback', level: 8 }, { species: 'weirwolf', level: 8 }).winRate).toBeGreaterThan(0.85);
    expect(simulate({ species: 'weirwolf', level: 8 }, { species: 'lampyre', level: 8 }).winRate).toBeGreaterThan(0.85);
  });

  it('gives you the first evolution within chapter one, without grinding', () => {
    expect(battlesToReach(4, SPECIES.thatchling.evolution!.level, 5)).toBeLessThanOrEqual(5);
    expect(battlesToReach(4, SPECIES.thatchling.evolution!.level, 5, true)).toBeLessThanOrEqual(10);
  });

  it('always shows at most three moves, and always at least one attack', () => {
    for (const { name, moves } of Object.values(SPECIES)) {
      for (let level = 1; level <= 20; level++) {
        const known = moves.filter((m) => m.level <= level && level < (m.until ?? Infinity));
        expect(known.length, `${name} ${level}`).toBeLessThanOrEqual(3);
        expect(known.some((m) => MOVES[m.id].power > 0), `${name} ${level}`).toBe(true);
      }
    }
  });

  it('never breaks the quest: a grown Weirling still counts, and so does one who stayed at home', () => {
    expect(rootOf('weirwolf')).toBe('weirling');
    const session = newSession();
    session.flags.metOdda = true;
    session.lodge = [createCreature('weirwolf', 8)];
    expect(talkTo('odda', session).sets).toBe('millRunning');
  });

  it('never leaves you without letters', () => {
    expect(DESK_LETTERS).toBeGreaterThan(newSession().letters.plain);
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
  const MAP = MAPS.village.tiles;
  const DOORSTEP = MAPS.postOffice.exits[0]!.arrive;
  const open = (gateOpen: boolean) => (c: Cell) =>
    isWalkable('village', c, gateOpen) && !people.some((p) => p.x === c.x && p.y === c.y);
  const find = (tile: string): Cell => {
    const y = MAP.findIndex((row) => row.includes(tile));
    return { x: MAP[y]!.indexOf(tile), y };
  };

  it('is a clean rectangle', () => {
    for (const { tiles } of Object.values(MAPS)) expect(new Set(tiles.map((row) => row.length)).size).toBe(1);
  });

  it('puts people and spawn points on walkable ground', () => {
    for (const cell of [SAFE_SPOT, ...people]) expect(isWalkable('village', cell, false), JSON.stringify(cell)).toBe(true);
    for (const cell of [START.cell, START.cat]) expect(isWalkable(START.map, cell, false)).toBe(true);
  });

  it('has doors that lead somewhere you can stand, and back again', () => {
    for (const [id, map] of Object.entries(MAPS) as [MapId, (typeof MAPS)[MapId]][]) {
      for (const exit of map.exits) {
        expect(isWalkable(exit.to, exit.arrive, false)).toBe(true);
        expect(MAPS[exit.to].exits.some((back) => back.to === id)).toBe(true);
      }
    }
  });

  it('can be finished, but not before the gate opens', () => {
    for (const goal of [...people, find('o'), find('r'), find('k')]) {
      expect(findPath(DOORSTEP, goal, open(false)), JSON.stringify(goal)).toBeDefined();
    }
    expect(tileAt('village', { x: 11, y: 0 })).toBe(':');
    expect(findPath(DOORSTEP, { x: 11, y: 0 }, open(false))).toBeUndefined();
    expect(findPath(DOORSTEP, { x: 11, y: 0 }, open(true))).toBeDefined();
  });
});

describe('clues in chapter one', () => {
  const inRoom = (c: Cell) => isWalkable('postOffice', c, false);
  const rug = (c: Cell) => tileAt('postOffice', c) === 'R';

  it('sends everybody over the rug on the way out', () => {
    const door = MAPS.postOffice.exits[0]!.at;
    let cell: Cell = START.cell;
    const crossed = findPath(cell, door, inRoom)!.map((dir) => (cell = neighbour(cell, dir))).some(rug);
    expect(crossed).toBe(true);
  });

  it('never lets the cat step on it, wherever you go, and never loses the cat', () => {
    const cells = MAPS.postOffice.tiles.flatMap((row, y) => [...row].map((_, x) => ({ x, y }))).filter(inRoom);
    let cat: Cell = START.cat;
    for (const you of cells) {
      for (let i = 0; i < 40; i++) {
        const dir = followStep(cat, you, (c) => inRoom(c) && !rug(c));
        if (!dir) break;
        cat = neighbour(cat, dir);
        expect(rug(cat)).toBe(false);
      }
      expect(Math.abs(cat.x - you.x) + Math.abs(cat.y - you.y), JSON.stringify(you)).toBe(1);
      expect(same(cat, you)).toBe(false);
    }
  });

  it('are all there: the advert, the rug, the drawer, and what Odda says', () => {
    expect(EXAMINE.A!.join(' ')).toMatch(/crooked.*smudge/);
    expect(EXAMINE.R).toBeDefined();
    expect(EXAMINE.D!.join(' ')).toMatch(/second.*cat/);
    expect(talkTo('odda', newSession()).lines[0]).toMatch(/didn’t know we’d asked/);
  });

  it('let you refuse the call without closing the story', () => {
    const talk = talkTo('odda', newSession());
    expect(talk.choice!.options.map((o) => o.sets)).toContain('tookCart');
    expect(talk.sets).toBe('metOdda');
  });
});

describe('saves', () => {
  it('keeps the progress of a version 1 save', () => {
    // Written out by hand on purpose: this is what version 1 really saved.
    const creature = (species: string, level: number) => ({ species, level, xp: 3, hp: 20, want: 'rest' });
    const next = migrate({
      version: 1,
      party: ['parcelot', 'thatchling', 'wickit', 'weirling', 'ballotross'].map((id) => creature(id, 7)),
      flags: { introSeen: true, metOdda: false, millRunning: true, gateOpen: false, chapterDone: false, boostExplained: true },
      cell: { x: 6, y: 5 },
      view: 'iso',
      stepsSinceBattle: 2,
      skills: { points: 1, learned: ['softShoes'], equipped: [] },
      missedLegendary: 4,
    })!;
    expect(next).toMatchObject({ version: 3, map: 'village', cell: { x: 6, y: 5 }, missedLegendary: 4, skills: { learned: ['softShoes'] } });
    expect(next.flags).toMatchObject({ steppedOut: true, tookCart: false, millRunning: true, metOdda: true, parcelotRefused: false });
    expect(next.party).toHaveLength(4);
    expect(next.lodge.map((c) => c.species)).toEqual(['ballotross']);
    expect(statsOf(next.party[0]!).attack).toBeGreaterThan(0);
    expect(Object.keys(next).sort()).toEqual(Object.keys(newSession()).sort());
    expect(Object.keys(next.flags).sort()).toEqual(Object.keys(newSession().flags).sort());
  });

  it('starts over instead of crashing on nonsense', () => {
    for (const junk of [null, 'hello', 7, {}, { version: 99 }]) expect(migrate(junk)).toBeUndefined();
  });
});

describe('projection', () => {
  it('round-trips every cell in both views, so a tap always hits the right tile', () => {
    for (const projection of Object.values(PROJECTIONS)) {
      MAPS.village.tiles.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) expect(projection.toGrid(projection.toScreen({ x, y }))).toEqual({ x, y });
      });
    }
  });
});
