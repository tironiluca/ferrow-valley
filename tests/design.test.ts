import { describe, expect, it } from 'vitest';
import { isOver, MAX_SPEND, startBattle, step } from '../src/core/battle.ts';
import { legendaryChance } from '../src/core/encounter.ts';
import { createCreature, recruitChance, statsOf } from '../src/core/formulas.ts';
import { NO_MODIFIERS } from '../src/core/modifiers.ts';
import { DESK_VOWS, MOVES, rootOf, SPECIES } from '../src/data/creatures.ts';
import { battlesToReach, encountersUntilLegendary, simulate, simulateTeams } from '../src/core/simulate.ts';
import { findPath, followStep, neighbour, same, type Cell } from '../src/core/world.ts';
import { PROJECTIONS } from '../src/core/projection.ts';
import { catCell, habitatAt, isPitchDark, isWalkable, lampId, lampsOf, MAPS, SAFE_SPOT, START, tileAt, type MapId } from '../src/data/map.ts';
import { seededRng } from '../src/core/rng.ts';
import { modifiersOf, pressSkill, SKILLS, SLOTS, type SkillBook, type SkillId } from '../src/data/skills.ts';
import { examine, isAround, NPCS, objective, talkTo, TOBINS_TEAM, type Flag, type NpcId } from '../src/data/story.ts';
import { migrate, newSession } from '../src/state.ts';
import { glowOf } from '../src/core/team.ts';
import type { SpeciesId } from '../src/core/types.ts';

/*
 * These tests pin down design intent, not code. If one fails after you edited the data,
 * the question is "did I mean to change the game like this?"
 */

describe('balance', () => {
  const rate = (a: Parameters<typeof simulate>[0], b: Parameters<typeof simulate>[1]) => simulate(a, b).winRate;

  it('makes the first meadow safe for the starter', () => {
    for (const row of habitatAt('village', { x: 6, y: 5 }, [])!.rows) {
      expect(rate({ species: 'lancelynx', level: 5 }, { species: row.species, level: row.max })).toBeGreaterThan(0.9);
    }
  });

  it('makes the reeds a wall for the starter alone, and a door for a fresh Thatchling', () => {
    expect(rate({ species: 'lancelynx', level: 5 }, { species: 'weirling', level: 6 })).toBeLessThan(0.25);
    expect(rate({ species: 'thatchling', level: 3 }, { species: 'weirling', level: 7 })).toBeGreaterThan(0.8);
  });

  it('leaves an underdog some hope in an even match', () => {
    expect(rate({ species: 'lancelynx', level: 4 }, { species: 'lancelynx', level: 5 })).toBeGreaterThan(0.2);
  });

  it('keeps fights between 3 and 7 turns', () => {
    for (const species of ['lancelynx', 'thatchling', 'weirling'] as const) {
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

  it('never leaves you without vows', () => {
    expect(DESK_VOWS).toBeGreaterThan(newSession().vows.plain);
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
    const plain = simulate({ species: 'lancelynx', level: 5 }, { species: 'lancelynx', level: 5 });
    const built = modifiersOf(['steadyHand', 'earlyBird']);
    expect(simulate({ species: 'lancelynx', level: 5 }, { species: 'lancelynx', level: 5 }, built).winRate).toBeGreaterThan(plain.winRate);
    for (const species of ['lancelynx', 'thatchling', 'wickit', 'weirling', 'ballotross'] as SpeciesId[]) {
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

  it('needs the right offer, glory and skills together to be a safe bet', () => {
    const tired = { ...createCreature('ballotross', 8, 'company'), hp: 5 };
    expect(recruitChance(tired, 'company')).toBeLessThan(0.45);
    expect(recruitChance(tired, 'company', 3, modifiersOf(['silverTongue']))).toBeGreaterThan(0.75);
    expect(recruitChance(tired, 'rest', 3, modifiersOf(['silverTongue']))).toBeLessThan(0.4);
  });
});

describe('map', () => {
  const people = Object.values(NPCS).filter((npc) => npc.map === 'village').map((npc) => npc.cell);
  const MAP = MAPS.village.tiles;
  const DOORSTEP = MAPS.guild.exits[0]!.arrive;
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
        if (exit.rest) expect(isWalkable(exit.rest.map, exit.rest.cell, false)).toBe(true);
        expect(isWalkable(exit.to, exit.arrive, false)).toBe(true);
        expect(MAPS[exit.to].exits.some((back) => back.to === id)).toBe(true);
      }
    }
  });

  it('has nothing to look at that you cannot walk up to', () => {
    for (const [id, map] of Object.entries(MAPS) as [MapId, (typeof MAPS)[MapId]][]) {
      const from = Object.values(MAPS).flatMap((m) => m.exits).find((exit) => exit.to === id)!.arrive;
      const cells = map.tiles.flatMap((row, y) => [...row].map((_, x) => ({ x, y })));
      const reached = cells.filter((c) => isWalkable(id, c, true) && (same(c, from) || findPath(from, c, (to) => isWalkable(id, to, true))));
      const beside = new Set(reached.flatMap((c) => [c, ...(['up', 'down', 'left', 'right'] as const).map((dir) => neighbour(c, dir))]).map((c) => tileAt(id, c)));
      for (const tile of new Set(cells.map((c) => tileAt(id, c)))) if (examine(id, tile)) expect([...beside], `${tile} in ${id}`).toContain(tile);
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
  const inRoom = (c: Cell) => isWalkable('guild', c, false);
  const rug = (c: Cell) => tileAt('guild', c) === 'R';

  it('sends everybody over the rug on the way out', () => {
    const door = MAPS.guild.exits[0]!.at;
    let cell: Cell = START.cell;
    const crossed = findPath(cell, door, inRoom)!.map((dir) => (cell = neighbour(cell, dir))).some(rug);
    expect(crossed).toBe(true);
  });

  it('never lets the cat step on it, wherever you go, and never loses the cat', () => {
    const cells = MAPS.guild.tiles.flatMap((row, y) => [...row].map((_, x) => ({ x, y }))).filter(inRoom);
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

  it('keeps the cat off the rug even if you save and load while standing on it', () => {
    expect(rug(catCell('guild', { x: 4, y: 4 }))).toBe(false);
    expect(catCell('guild', { x: 4, y: 2 })).toEqual({ x: 4, y: 2 });
  });

  it('let you refuse the call without closing the story', () => {
    const talk = talkTo('odda', newSession());
    expect(talk.choice!.options.map((o) => o.sets)).toContain('tookCart');
    expect(talk.sets).toBe('metOdda');
  });
});

describe('chapter two', () => {
  const at = (map: MapId, flags: Partial<Record<Flag, boolean>> = {}) => (c: Cell) => {
    const all = { ...newSession().flags, ...flags };
    const { gate } = MAPS[map];
    const taken = (Object.keys(NPCS) as NpcId[]).some((id) => NPCS[id].map === map && isAround(id, { flags: all }) && same(NPCS[id].cell, c));
    return isWalkable(map, c, !!gate && all[gate]) && !taken;
  };
  const walk = (from: Cell, to: Cell, open: (c: Cell) => boolean): Cell[] => {
    let cell = from;
    return (findPath(from, to, open) ?? []).map((dir) => (cell = neighbour(cell, dir)));
  };
  const [toVillage, toTallow] = MAPS.road.exits;
  const start = MAPS.village.exits.find((e) => e.to === 'road')!.arrive;
  const everyLamp = lampsOf('road').map((c) => lampId('road', c));

  it('leads from the village to the last gate, and everybody on the way can be reached', () => {
    expect(findPath(start, toTallow!.at, at('road'))).toBeDefined();
    expect(findPath(start, toVillage!.at, at('road'))).toBeDefined();
    const square = toTallow!.arrive;
    for (const npc of Object.values(NPCS).filter((n) => n.map === 'tallow')) expect(findPath(square, npc.cell, at('tallow')), npc.name).toBeDefined();
    for (const lamp of lampsOf('tallow')) expect(findPath(square, lamp, at('tallow'))).toBeDefined();
    expect(findPath(MAPS.tallow.exits[1]!.arrive, NPCS.josper.cell, at('jospers'))).toBeDefined();
    expect(findPath(square, { x: 18, y: 0 }, at('tallow'))).toBeUndefined();
    expect(findPath(square, { x: 18, y: 0 }, at('tallow', { orderRead: true }))).toBeDefined();
  });

  it('puts a light within reach of somebody who arrives without one', () => {
    const grass = MAPS.road.tiles.flatMap((row, y) => [...row].flatMap((tile, x) => (tile === 'o' ? [{ x, y }] : [])));
    const inTheLight = (c: Cell) => at('road')(c) && !isPitchDark('road', c, []);
    for (const cell of grass) expect(findPath(start, cell, inTheLight), JSON.stringify(cell)).toBeDefined();
    expect(habitatAt('road', grass[0]!, [])!.rows[0]!.species).toBe('wickit');
    expect(findPath(start, toTallow!.at, inTheLight)).toBeUndefined();
  });

  it('makes every lamp worth lighting: the way back is almost safe', () => {
    const steps = walk(start, toTallow!.at, at('road'));
    const dark = (lamps: string[]) => steps.filter((c) => isPitchDark('road', c, lamps)).length;
    expect(dark([])).toBeGreaterThan(25);
    expect(dark(everyLamp)).toBeLessThan(8);
    for (const lamp of everyLamp) expect(dark([lamp]), lamp).toBeLessThan(dark([]) - 4);
    // Lit ground is safe, whatever it is made of.
    for (const c of steps) expect(!!habitatAt('road', c, everyLamp)).toBe(isPitchDark('road', c, everyLamp));
  });

  it('gives Wickits, small and grown, a job nobody else can do', () => {
    const glowing = (Object.keys(SPECIES) as SpeciesId[]).filter((id) => SPECIES[id].glow);
    expect(new Set(glowing.map(rootOf))).toEqual(new Set(['wickit']));
    expect(glowOf([{ ...createCreature('wickit', 5), hp: 0 }])).toBeGreaterThan(0);
  });

  it('makes creatures that save up a real threat, but only in an even fight', () => {
    const fight = (foe: 'saving' | 'calm', ally: SpeciesId, wild: SpeciesId) => simulateTeams([{ species: ally, level: 8 }], [{ species: wild, level: 8 }], { foe }).winRate;
    expect(fight('calm', 'lancelynx', 'wickit') - fight('saving', 'lancelynx', 'wickit')).toBeGreaterThan(0.15);
    expect(fight('saving', 'lancelynx', 'potmole')).toBeGreaterThan(0.9);
  });

  it('rewards digging in at the right moment, and only then', () => {
    const play = (digs: (foeGlory: number, glory: number) => boolean) => {
      const rng = seededRng(9);
      let won = 0;
      for (let i = 0; i < 800; i++) {
        let state = startBattle([createCreature('potmole', 8)], createCreature('potmole', 8), { foe: 'saving' });
        while (!isOver(state)) {
          const move = digs(state.foeGlory, state.glory)
            ? { type: 'move' as const, index: 2 }
            : { type: 'move' as const, index: 0, glory: state.glory >= MAX_SPEND ? MAX_SPEND : 0 };
          state = step(state, move, rng).state;
        }
        if (state.phase === 'won') won += 1;
      }
      return won / 800;
    };
    const never = play(() => false);
    expect(play((foe) => foe >= MAX_SPEND)).toBeGreaterThan(never + 0.08);
    expect(play((foe) => foe === 1)).toBeLessThan(never - 0.08);
    // Hiding until you have three glory yourself is not a strategy.
    expect(play((_, own) => own < MAX_SPEND)).toBeLessThan(0.4);
  });

  it('has a rival you beat by thinking, not by pressing buttons', () => {
    const team = [['lancelynx', 8], ['gableback', 8], ['weirling', 7], ['wickit', 7]].map(([species, level]) => ({ species: species as SpeciesId, level: level as number }));
    expect(simulateTeams(team, TOBINS_TEAM, { foe: 'contract' }).winRate).toBeGreaterThan(0.85);
    const careless = simulateTeams(team, TOBINS_TEAM, { foe: 'contract' }, 1000, 'careless').winRate;
    expect(careless).toBeGreaterThan(0.35);
    expect(careless).toBeLessThan(0.8);
  });

  it('can always be finished, in any order, and never without meeting Josper', () => {
    const s = { ...newSession(), flags: { ...newSession().flags, chapterDone: true, roadSeen: true, inTallow: true } };
    expect(objective(s).npc).toBe('josper');
    expect(talkTo('registrar', s).sets).toBeUndefined();
    s.flags.beatTobin = true;
    expect(talkTo('registrar', s).sets).toBeUndefined();
    s.flags.metJosper = true;
    expect(objective(s).npc).toBe('registrar');
    expect(talkTo('registrar', s).sets).toBe('orderRead');
  });

  it('lets you lose the Sootkit by assuming, but never by accident', () => {
    const s = newSession();
    expect(talkTo('sootkit', s).choice).toBeUndefined();
    s.flags.beatTobin = true;
    const { options } = talkTo('sootkit', s).choice!;
    expect(options[0]!.sets).toBeUndefined();
    expect(options.filter((o) => o.sets === 'sootkitLeft')).toHaveLength(2);
    expect(options.filter((o) => o.then === 'sootkitJoins')).toHaveLength(1);
    expect(isAround('sootkit', { flags: { ...s.flags, sootkitLeft: true } })).toBe(false);
    // Nobody else in the game can replace it, or losing it would mean nothing.
    for (const [map, { tiles }] of Object.entries(MAPS) as [MapId, (typeof MAPS)[MapId]][]) {
      tiles.forEach((row, y) => [...row].forEach((_, x) => {
        for (const { species } of habitatAt(map, { x, y }, [])?.rows ?? []) expect(rootOf(species)).not.toBe('sootkit');
      }));
    }
  });
});

describe('saves', () => {
  /** What version 4 saved, when the hero was still a courier. */
  const courierSave = () => {
    const { vows: _vows, flags: { lancelynxRefused: _refused, ...flags }, ...same } = newSession();
    return {
      ...same,
      version: 4,
      party: [{ ...createCreature('lancelynx', 9), species: 'parcelot' }],
      lodge: [createCreature('wickit', 6)],
      seen: ['parcelot', 'wickit'],
      met: ['parcelot', 'wickit'],
      map: 'postOffice',
      letters: { plain: 2, express: 3, gold: 1 },
      flags: { ...flags, parcelotRefused: true },
    };
  };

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
    expect(next).toMatchObject({ version: 5, map: 'village', cell: { x: 6, y: 5 }, missedLegendary: 4, skills: { learned: ['softShoes'] } });
    expect(next.flags).toMatchObject({ steppedOut: true, tookCart: false, millRunning: true, metOdda: true, lancelynxRefused: false });
    expect(next.party.map((c) => c.species)).toEqual(['lancelynx', 'thatchling', 'wickit', 'weirling']);
    expect(next.lodge.map((c) => c.species)).toEqual(['ballotross']);
    expect(statsOf(next.party[0]!).attack).toBeGreaterThan(0);
    expect(Object.keys(next).sort()).toEqual(Object.keys(newSession()).sort());
    expect(Object.keys(next.flags).sort()).toEqual(Object.keys(newSession().flags).sort());
  });

  it('lets somebody who finished chapter one walk straight on', () => {
    const { rest: _rest, lamps: _lamps, ...old } = courierSave();
    const chapterOne = ['introSeen', 'steppedOut', 'tookCart', 'metOdda', 'millRunning', 'gateOpen', 'chapterDone', 'boostExplained', 'parcelotRefused'];
    const next = migrate({ ...old, version: 3, map: 'village', cell: { x: 11, y: 2 }, flags: Object.fromEntries(chapterOne.map((f) => [f, true])) })!;
    expect(Object.keys(next).sort()).toEqual(Object.keys(newSession()).sort());
    expect(Object.keys(next.flags).sort()).toEqual(Object.keys(newSession().flags).sort());
    expect(objective(next).text).toMatch(/north road/);
  });

  it('turns a courier into a hero, with everything they were carrying', () => {
    const next = migrate(courierSave())!;
    expect(next).toMatchObject({ version: 5, map: 'guild', vows: { plain: 2, solemn: 3, gold: 1 }, seen: ['lancelynx', 'wickit'], met: ['lancelynx', 'wickit'] });
    expect(next.party[0]).toMatchObject({ species: 'lancelynx', level: 9 });
    expect(next.lodge[0]).toMatchObject({ species: 'wickit' });
    expect(next.flags.lancelynxRefused).toBe(true);
    expect(JSON.stringify(next)).not.toMatch(/parcelot|postOffice|letters|express/);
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
      for (const { tiles } of Object.values(MAPS)) tiles.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) expect(projection.toGrid(projection.toScreen({ x, y }))).toEqual({ x, y });
      });
    }
  });
});
