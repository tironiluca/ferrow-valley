import { describe, expect, it } from 'vitest';
import { after, freshBoard, NOWHERE, stepOf, type Board, type Field, type Ground, type Thing } from '../src/core/field.ts';
import { createCreature } from '../src/core/formulas.ts';
import { DIRECTIONS, neighbour, type Cell, type Direction } from '../src/core/world.ts';
import { ELEMENTS, type ElementId, type SpeciesId } from '../src/core/types.ts';
import { CHALLENGER_IDS, KEEPERS, won } from '../src/data/challengers.ts';
import { SPECIES } from '../src/data/creatures.ts';
import { exitAt, habitatAt, isWalkable, landingOf, LEDGE, ledgeAt, MAPS, placeId, postOf, START, tileAt, type MapId } from '../src/data/map.ts';
import { bouldersOn, entryAt, fieldOf, OBSTACLES, obstaclesOn, ropeOn, staysFilled, type Trail } from '../src/data/obstacles.ts';
import { FLAGS, objective, type Flag } from '../src/data/story.ts';
import { TREASURES, treasureId } from '../src/data/treasures.ts';
import { TRIALS } from '../src/data/trials.ts';
import { whereIs } from '../src/data/whereabouts.ts';
import { canDo, helpersFor, knows, TAUGHT, WONDER_IDS, WONDERS, type TaughtId, type WonderId } from '../src/data/wonders.ts';
import { migrate, newSession, type Session } from '../src/state.ts';
import { crowded, EVERY_LOCK, flood, isAside, key, onFoot, openedBy, PYRAMID, solve, teach, ICE } from './explore.ts';

/** Thorns, boulders, stones and rivers. And whether everybody who goes in can get out again. */

const MAIN_STORY = FLAGS.filter((flag) => !CHALLENGER_IDS.some((id) => won(id) === flag) && !isAside(flag) && !TAUGHT.some((id) => WONDERS[id].flag === flag));

/** A field out of a drawing: "~" water, "1" stone, "2" sinking, "3" fake, "@" boulder, "#" thorns. */
function drawn(rows: readonly string[], can: readonly WonderId[], board: Board = freshBoard(), rapids = false): Field {
  const at = ({ x, y }: Cell) => rows[y]?.[x] ?? '^';
  const moved = new Map(Object.entries(board.moved).map(([home, cell]) => [key(cell), home]));
  const ground: Record<string, Ground> = { '.': 'land', '@': 'land', '#': 'land', '~': 'water', 1: 'stone', 2: 'sinking', 3: 'fake', '^': 'none' };
  return {
    ground: (cell) => (board.filled.includes(key(cell)) ? 'land' : board.sunk.includes(key(cell)) ? 'water' : ground[at(cell)]!),
    thing: (cell): Thing | undefined => (at(cell) === '#' ? 'thorns' : (at(cell) === '@' && !board.moved[key(cell)]) || (moved.has(key(cell)) && !board.filled.includes(key(cell))) ? 'boulder' : undefined),
    isFree: () => true, isLevel: () => true,
    isDoor: () => false, holds: () => true, rapids, can: (id) => can.includes(id),
  };
}
const from: Cell = { x: 0, y: 0 };
const right = (row: string, can: readonly WonderId[], rapids = false) => stepOf(drawn([row], can, freshBoard(), rapids), from, 'right');

describe('one step', () => {
  it('is only walking, most of the time', () => {
    expect(right('..', [])).toEqual({ kind: 'walk', to: { x: 1, y: 0 } });
    expect(right('.^', [...WONDER_IDS])).toEqual({ kind: 'blocked' });
    expect(right('.1', [])).toMatchObject({ kind: 'walk' });
  });

  it('can be a leap, over one tile of water and never over two', () => {
    expect(right('.~.', ['leap'])).toEqual({ kind: 'leap', to: { x: 2, y: 0 } });
    expect(right('.~1', ['leap'], true)).toMatchObject({ kind: 'leap' });
    expect(right('.~~.', ['leap'])).toMatchObject({ kind: 'blocked', needs: 'ferry' });
    expect(right('.~~.', ['leap'], true)).toEqual({ kind: 'blocked', needs: undefined, why: 'rapids' });
    expect(right('.~.', [])).toMatchObject({ kind: 'blocked', needs: 'leap' });
    // Not onto somebody, and not into something.
    expect(right('.~@', ['leap'])).toMatchObject({ kind: 'blocked' });
    expect(right('.~#', ['leap'])).toMatchObject({ kind: 'blocked' });
  });

  it('can be a ride, but not where the water is falling', () => {
    expect(right('.~~', ['ferry'])).toEqual({ kind: 'ride', to: { x: 1, y: 0 } });
    expect(right('.~~', ['ferry'], true)).toMatchObject({ kind: 'blocked', why: 'rapids' });
    // Whoever can do both saves you the trouble of getting wet.
    expect(right('.~.', ['ferry', 'leap'])).toMatchObject({ kind: 'leap' });
    // Nobody jumps off somebody's back.
    expect(right('~~.', ['ferry', 'leap'])).toMatchObject({ kind: 'ride' });
    expect(right('~.', [])).toMatchObject({ kind: 'walk' });
  });

  it('moves a boulder by one, if there is room, and never two of them', () => {
    expect(right('.@.', ['boulder'])).toEqual({ kind: 'push', to: { x: 1, y: 0 }, lands: { x: 2, y: 0 }, splash: false });
    expect(right('.@~', ['boulder'])).toMatchObject({ kind: 'push', splash: true });
    for (const row of ['.@^', '.@@.', '.@#', '.@1', '.@2']) expect(right(row, ['boulder']), row).toEqual({ kind: 'blocked', why: 'stuck' });
    expect(right('.@.', [])).toMatchObject({ kind: 'blocked', needs: 'boulder', why: 'boulder' });
  });

  it('cuts thorns, and then you still have to walk', () => {
    expect(right('.#', ['knot'])).toEqual({ kind: 'cut', at: { x: 1, y: 0 } });
    expect(right('.#', [])).toMatchObject({ kind: 'blocked', needs: 'knot' });
  });

  it('believes in stones that aren’t there, unless somebody knows better', () => {
    expect(right('.3', [])).toMatchObject({ kind: 'walk' });
    expect(right('.~3', ['leap'])).toMatchObject({ kind: 'leap' });
    for (const row of ['.3', '.~3']) expect(right(row, ['leap', 'doubt']), row).toEqual({ kind: 'blocked', why: 'fake' });
  });

  it('leaves something behind: a hole where a stone was, and a stone where a hole was', () => {
    const rows = ['2@~.'];
    const field = drawn(rows, ['boulder']);
    const step = stepOf(field, from, 'right');
    const board = after(freshBoard(), field, from, step, '1,0');
    expect(board).toEqual({ moved: { '1,0': NOWHERE }, filled: ['2,0'], sunk: ['0,0'] });
    const next = drawn(rows, ['boulder'], board);
    expect(next.ground({ x: 0, y: 0 })).toBe('water');
    expect(stepOf(next, { x: 1, y: 0 }, 'right')).toEqual({ kind: 'walk', to: { x: 2, y: 0 } });
  });
});

describe('who can do it', () => {
  it('is always more than one kind of creature, and every element is good for something', () => {
    for (const id of TAUGHT) expect(WONDERS[id].by.length, id).toBe(2);
    const useful = new Set(WONDER_IDS.flatMap((id) => WONDERS[id].by));
    expect(ELEMENTS.filter((element) => !useful.has(element))).toEqual([]);
  });

  it('takes a stele and a creature, and a tired one will do', () => {
    const session = newSession();
    session.party = [{ ...createCreature('dripphin', 9), hp: 0 }];
    expect(canDo('ferry', session)).toBe(false);
    session.flags.knowsFerry = true;
    expect(canDo('ferry', session)).toBe(true);
    session.party = [createCreature('lancelynx', 9)];
    expect(canDo('ferry', session)).toBe(false);
    // Nobody has to teach you to listen, or to light a lamp.
    for (const id of ['light', 'doubt'] as const) expect(knows(id, session)).toBe(true);
  });
});

const trailOn = (map: MapId, session: Session): Trail => ({ map, flags: session.flags, party: session.party, opened: session.opened, board: freshBoard() });
/** Everybody who could be of any help, except for the one who would tell you about the lies. */
const helpful = (): Session => teach(newSession());

describe('the ten trials', () => {
  const byLedge = TRIALS.map((rows, ledge) => {
    const session = helpful();
    for (const id of KEEPERS.slice(0, ledge)) session.flags[won(id)] = true;
    const top = ledge * LEDGE + 1;
    const post = postOf(KEEPERS[ledge]!).cell;
    const trail = trailOn('waterfall', session);
    const within = ({ x, y }: Cell) => y >= top && y < top + rows.length && !(x === post.x && y === post.y);
    const isBeside = (cell: Cell) => DIRECTIONS.some((direction) => key(neighbour(cell, direction)) === key(post));
    return { ledge, rows, top, trail, within, isBeside, start: landingOf(ledge) };
  });

  it('fit where the bridges were', () => {
    expect(TRIALS.length).toBe(KEEPERS.length);
    const [{ tiles }] = [MAPS.waterfall];
    byLedge.forEach(({ rows, top }) => rows.forEach((row, y) => expect(row.length, `row ${y} below ${top}`).toBe(tiles[top + y]!.length)));
  });

  it.each(byLedge)('can be solved: ledge $ledge', ({ ledge, trail, start, isBeside, within }) => {
    const solution = solve(trail, start, isBeside, within);
    expect(solution, KEEPERS[ledge]).toBeDefined();
    // The first one is there to teach you, and nothing in it can go wrong. All the others have an opinion about your first idea.
    if (ledge === 0) expect(solution!.lost).toBe(0);
    else expect(solution!.path.length, solution!.path).toBeGreaterThan(9);
    expect(solution!.lost).toBeLessThan(0.75);
  });

  it('can’t be walked past: every one of them needs somebody', () => {
    for (const { ledge, trail, start, isBeside, within } of byLedge) {
      const alone = { ...trail, party: [] };
      expect(solve(alone, start, isBeside, within), KEEPERS[ledge]).toBeUndefined();
    }
  });

  it('need more than one kind of help, further down', () => {
    const needs = byLedge.map(({ trail, start, isBeside, within }) => TAUGHT.filter((id) => {
      const without = { ...trail, party: trail.party.filter((one) => !helpersFor(id, [one]).length) };
      return !solve(without, start, isBeside, within);
    }));
    expect(needs[0]).toEqual(['leap']);
    expect(needs.at(-1)!.length).toBeGreaterThanOrEqual(2);
    for (const id of ['knot', 'boulder', 'leap'] as const) expect(needs.filter((list) => list.includes(id)).length, id).toBeGreaterThanOrEqual(1);
    // Nobody carries you down a waterfall.
    expect(needs.flat()).not.toContain('ferry');
  });

  it('put the bridge back for whoever has won, and never take it away again', () => {
    for (let count = 1; count <= KEEPERS.length; count++) {
      const session = newSession();
      for (const id of KEEPERS.slice(0, count)) session.flags[won(id)] = true;
      const field = crowded(session, 'waterfall');
      const seen = new Set<string>();
      const queue = [landingOf(0)];
      for (let cell = queue.pop(); cell; cell = queue.pop()) {
        if (seen.has(key(cell))) continue;
        seen.add(key(cell));
        for (const direction of DIRECTIONS) {
          const step = stepOf(field, cell, direction);
          if (step.kind === 'walk') queue.push(step.to);
        }
      }
      const last = count === KEEPERS.length ? postOf(KEEPERS[count - 1]!).cell : landingOf(count);
      expect(seen.has(key(last)) || DIRECTIONS.some((direction) => seen.has(key(neighbour(last, direction)))), `after ${count}`).toBe(true);
      expect(obstaclesOn('waterfall', session).filter(({ kind, cell }) => kind !== 'stele' && ledgeAt(cell) < count)).toEqual([]);
    }
  });

  it('always let you start over, at the bottom of the stairs you came down', () => {
    KEEPERS.forEach((_, ledge) => {
      const landing = landingOf(ledge);
      expect(isWalkable('waterfall', landing, newSession().flags), `ledge ${ledge}`).toBe(true);
      expect(ledgeAt(landing)).toBe(ledge);
      expect(entryAt('waterfall', landing, START.cell)).toEqual(landing);
    });
    const [exit] = MAPS.highMeadow.exits.filter(({ to }) => to === 'waterfall');
    expect(entryAt('village', { x: 3, y: 3 }, exit!.arrive)).toEqual(exit!.arrive);
  });

  it('have a rope across the stairs on the one evening when nobody is standing on them', () => {
    const session = newSession();
    session.flags.adelaAnswered = true;
    expect(ropeOn('waterfall', session.flags)).toEqual(postOf(KEEPERS[0]!).cell);
    expect(crowded(session, 'waterfall').thing(postOf(KEEPERS[0]!).cell)).toBe('rope');
    session.flags.damMended = true;
    expect(ropeOn('waterfall', session.flags)).toBeUndefined();
  });
});

describe('the broken bridge on the north road', () => {
  const session = helpful();
  const [toVillage, toTallow] = MAPS.road.exits;
  const start = MAPS.village.exits.find((exit) => exit.to === 'road')!.arrive;
  const isBefore = (exit: Cell) => (cell: Cell) => DIRECTIONS.some((direction) => key(neighbour(cell, direction)) === key(exit));
  // Chapter two, on the first try: you know about boulders, and that is all you know.
  const trail: Trail = { ...trailOn('road', session), flags: { ...session.flags, knowsLeap: false, knowsFerry: false } };

  it('takes a boulder, and nothing else you could have at that point', () => {
    expect(solve({ ...trail, party: [] }, start, isBefore(toTallow!.at))).toBeUndefined();
    const solution = solve(trail, start, isBefore(toTallow!.at));
    expect(solution!.path).toMatch(/[A-Z]/);
  });

  it('stays mended, so nobody is ever on the wrong side of it', () => {
    const solution = solve(trail, start, isBefore(toTallow!.at))!;
    expect(solution.opened).toContain('road:13,12');
    // The next day, with nobody to help you.
    const later: Trail = { ...trail, party: [], opened: solution.opened };
    expect(bouldersOn(later)).toEqual([]);
    expect(solve(later, toTallow!.arrive && MAPS.tallow.exits[0]!.arrive, isBefore(toVillage!.at))).toBeDefined();
    expect(solve(later, start, isBefore(toTallow!.at))).toBeDefined();
  });

  it('can only be crossed in ways that stay', () => {
    // Every other hole in the river gets filled for as long as you are there. None of them may lead across.
    const isOver = (cell: Cell) => cell.x <= 12 && cell.y >= 11 && cell.y <= 13 && fieldOf(trail).ground(cell) === 'land';
    const elsewhere = { ...trail, opened: [] };
    const blocked = (cell: Cell) => !staysFilled('road', cell);
    expect(solve(elsewhere, start, isOver, blocked)).toBeUndefined();
  });
});

describe('the whole valley', () => {
  /**
   * Everything you could have done by now, if you had been everywhere. Starts with a cat, and lets every stele, every creature in the
   * grass and every open lock lead to the next one.
   */
  const byNow = (count: number) => {
    const session = newSession();
    const { flags } = session;
    for (const flag of MAIN_STORY.slice(0, count)) flags[flag] = true;
    if (flags.chapterTwoDone) flags.beatTobin = true;
    if (flags.homeAgain) flags.beatTollwether = true;
    flags.sootkitAsked = false;
    const met = new Set<ElementId>([SPECIES.lancelynx.element]);
    const someone = (element: ElementId) => (Object.keys(SPECIES) as SpeciesId[]).find((id) => SPECIES[id].element === element)!;
    for (let news = true; news;) {
      news = false;
      session.party = [...met].map((element) => createCreature(someone(element), 10));
      if (knows('knot', session) && canDo('knot', session)) session.opened = EVERY_LOCK.filter((id) => !id.startsWith('road'));
      if (canDo('boulder', session)) session.opened = [...new Set([...session.opened, ...EVERY_LOCK.filter((id) => id.startsWith('road'))])];
      const reach = flood(session);
      for (const { map, cell, teaches } of OBSTACLES) {
        const flag = teaches && WONDERS[teaches].flag!;
        if (!flag || flags[flag] || !DIRECTIONS.some((direction) => reach.get(map)?.has(key(neighbour(cell, direction))))) continue;
        flags[flag] = true;
        news = true;
      }
      for (const [map, cells] of reach) for (const place of cells) {
        const [x, y] = place.split(',').map(Number);
        for (const { species } of habitatAt(map, { x: x!, y: y! }, [], flags)?.rows ?? []) {
          if (met.has(SPECIES[species].element)) continue;
          met.add(SPECIES[species].element);
          news = true;
        }
      }
      if (!news) return { session, reach };
    }
    throw new Error('unreachable');
  };
  const touches = (reach: Map<MapId, Set<string>>, map: MapId, cell: Cell) => reach.get(map)?.has(key(cell)) || DIRECTIONS.some((direction) => reach.get(map)?.has(key(neighbour(cell, direction))));

  // Every step of the story, dealt out like cards. The valley has grown, and one test for all of it takes longer than a test may take.
  const HANDS = 4;
  it.each(Array.from({ length: HANDS }, (_, hand) => hand + 1))('never asks for something you can’t have yet (%i of 4)', (hand) => {
    for (let count = hand; count < MAIN_STORY.length; count += HANDS) {
      const { session, reach } = byNow(count);
      const { npc, at } = objective(session);
      const spot = npc ? whereIs(npc, session) : at;
      if (!spot) continue;
      const next = MAIN_STORY[count];
      expect(reach.has(spot.map), `${spot.map}, before ${next}`).toBe(true);
      if (spot.cell && spot.map !== 'waterfall') expect(touches(reach, spot.map, spot.cell), `${npc ?? key(spot.cell)} in ${spot.map}, before ${next}`).toBe(true);
    }
  });

  it('puts every stele where you can read it before you need it', () => {
    const first = (id: TaughtId) => MAIN_STORY.findIndex((_, count) => byNow(count).session.flags[WONDERS[id].flag!]);
    expect(first('knot')).toBeLessThanOrEqual(MAIN_STORY.indexOf('gateOpen'));
    expect(first('boulder')).toBeLessThan(MAIN_STORY.indexOf('inTallow'));
    expect(first('ferry')).toBeLessThan(MAIN_STORY.indexOf('laboursSeen'));
    expect(first('leap')).toBeLessThanOrEqual(MAIN_STORY.indexOf('laboursSeen'));
  });

  it('keeps its gates shut, whoever is with you', () => {
    // With everybody and everything, on the first day, you still don't get out of the village before the story lets you.
    const early = teach(newSession());
    early.opened = [...EVERY_LOCK];
    const known = (session: Session) => new Set(flood(session).keys());
    for (const { needs, to } of Object.values(MAPS).flatMap(({ exits }) => exits)) if (needs) expect(known(early).has(to), to).toBe(false);
    expect(known(early).has('tallow')).toBe(false);
    for (const flag of MAIN_STORY.slice(0, MAIN_STORY.indexOf('orderRead'))) early.flags[flag] = true;
    expect(known(early).has('tallow')).toBe(true);
    expect(known(early).has('highMeadow')).toBe(false);
    // The river on the High Meadow is a lock for whoever comes without a ferry.
    for (const flag of MAIN_STORY.slice(0, MAIN_STORY.indexOf('laboursSeen'))) early.flags[flag] = true;
    expect(known(early).has('waterfall')).toBe(true);
    early.flags.knowsFerry = false;
    expect(known(early).has('waterfall')).toBe(false);
  });

  it('lets you get at everything in the end', () => {
    const session = teach(newSession());
    for (const flag of FLAGS) session.flags[flag] = true;
    session.flags.sootkitAsked = false;
    session.opened = [...EVERY_LOCK];
    const reach = flood(session);
    const outside = TREASURES.filter(({ map }) => !PYRAMID.includes(map));
    for (const treasure of outside) expect(reach.get(treasure.map)?.has(key(treasure.cell)), treasureId(treasure)).toBe(true);
    // Seven of them are for people who have learned something on the way.
    const alone = flood({ ...session, party: [], opened: openedBy(session.flags) });
    expect(outside.filter(({ map, cell }) => !alone.get(map)?.has(key(cell))).map(treasureId).length).toBe(7);
  });

  it('puts nothing into a wall, and nothing into a doorway', () => {
    const { flags } = newSession();
    const taken = new Set<string>();
    for (const { map, cell, kind, number } of OBSTACLES) {
      // The boat is the doorway.
      if (kind === 'boat') continue;
      const id = placeId(map, cell);
      expect(taken.has(id), id).toBe(false);
      taken.add(id);
      const wet = kind === 'slab' || kind === 'stone' || kind === 'sinking' || kind === 'fake';
      if (kind === 'plate' || kind === 'step' || kind === 'candle') expect(tileAt(map, cell, flags), id).toBe(' ');
      else if (wet) expect(tileAt(map, cell, flags), id).toBe('~');
      // The drain hangs on a wall, because the wall is what it goes through.
      else if (kind === 'lever' && number === 0) expect(tileAt(map, cell, flags), id).toBe('W');
      else if (ICE.includes(map)) expect(tileAt(map, cell, flags), id).toBe('-');
      else expect(isWalkable(map, cell, flags), id).toBe(true);
      expect(exitAt(map, cell, flags), id).toBeUndefined();
      expect(TREASURES.some((treasure) => treasureId(treasure) === id), id).toBe(false);
      for (const { exits } of Object.values(MAPS)) for (const { to, arrive } of exits) expect(to === map && key(arrive) === key(cell), id).toBe(false);
    }
  });
});

describe('an old save', () => {
  /** What version 10 wrote, as far as this step looks at it. */
  const old = (map: MapId, cell: Cell, ...flags: Flag[]) => {
    const { opened: _, board: __, entry: ___, ...rest } = structuredClone(newSession());
    const { wins: ____, ...skills } = rest.skills;
    const now = Object.fromEntries(Object.entries(rest.flags).filter(([flag]) => !flag.startsWith('knows'))) as Record<string, boolean>;
    for (const flag of flags) now[flag] = true;
    return { ...rest, version: 10, map, cell, flags: now, skills: { ...skills, points: 7, ranks: { silverTongue: 3 } } };
  };
  const upTo = (flag: Flag) => FLAGS.slice(0, FLAGS.indexOf(flag) + 1);

  /** Every cell of this map that you can walk to from one of its doors, and so also the other way round. */
  const fromTheDoors = (session: Session): Set<string> => {
    const { map, flags } = session;
    const isOpen = onFoot(session, map);
    const isDoor = (cell: Cell) => DIRECTIONS.some((direction) => exitAt(map, neighbour(cell, direction), flags));
    const queue = MAPS[map].tiles.flatMap((row, y) => [...row].map((_, x) => ({ x, y }))).filter((cell) => isOpen(cell) && isDoor(cell));
    const found = new Set(queue.map(key));
    for (let cell = queue.pop(); cell; cell = queue.pop()) for (const direction of DIRECTIONS) {
      const next = neighbour(cell, direction);
      if (found.has(key(next)) || !isOpen(next)) continue;
      found.add(key(next));
      queue.push(next);
    }
    return found;
  };

  it('keeps everything, and has everything still to learn', () => {
    const now = migrate(old('village', { x: 8, y: 12 }))!;
    expect(now).toMatchObject({ version: 26, cell: { x: 8, y: 12 }, entry: { x: 8, y: 12 }, opened: [], board: { moved: {}, filled: [], sunk: [] } });
    expect(now.skills).toMatchObject({ points: 7, ranks: { silverTongue: 3 }, wins: 0 });
    for (const id of TAUGHT) expect(now.flags[WONDERS[id].flag!]).toBe(false);
    expect(Object.keys(now).sort()).toEqual(Object.keys(newSession()).sort());
    expect(Object.keys(now.flags).sort()).toEqual(Object.keys(newSession().flags).sort());
  });

  it('finds every lock open that it has already been behind', () => {
    expect(migrate(old('tallow', { x: 9, y: 9 }, 'chapterDone', 'inTallow'))!.opened).toEqual(['road:13,12', 'road:15,13']);
    expect(migrate(old('further', { x: 9, y: 9 }, 'furtherSeen'))!.opened).toEqual(['commons:2,8']);
  });

  it('never wakes up inside of something, or on the wrong side of it', () => {
    // Islands and coves. Some are new, the others you could never get to, so nobody can have saved on any of them.
    const isNew = ['village:20,18', 'village:21,18', 'road:19,6', 'road:20,6', 'commons:7,3', 'further:7,3', 'road:10,15', 'road:11,15', 'road:8,16', 'road:9,16', 'road:7,17', 'road:8,17'];
    const everywhere = (map: MapId, ...flags: Flag[]) => {
      const tiles = MAPS[map].tiles;
      return tiles.flatMap((row, y) => [...row].flatMap((_, x) => {
        const session = migrate(old(map, { x, y }, ...flags))!;
        // Water with nobody underneath: they were on a bridge that isn't there any more.
        const was = '~^THhnNjJzZGLXpwmMdabPsyf'.includes(row[x]!) && session.cell.x === x && session.cell.y === y;
        return was || isNew.includes(placeId(map, { x, y })) ? [] : [session];
      }));
    };
    const places: [MapId, Flag[]][] = [['village', []], ['commons', []], ['commons', ['furtherSeen']], ['road', upTo('chapterDone')], ['road', upTo('inTallow')], ['tallow', upTo('inTallow')], ['highMeadow', upTo('highSeen')], ['waterfall', upTo('laboursSeen')]];
    for (const [map, flags] of places) {
      const waysOut = new Map<string, Set<string>>();
      let looked = 0;
      for (const session of everywhere(map, ...flags)) {
        const field = fieldOf(session);
        // Nobody can have saved in a wall, or on top of Bram.
        if (!isWalkable(map, session.cell, session.flags) || !crowded(session, map).isFree(session.cell)) continue;
        expect(field.thing(session.cell), `${map} ${key(session.cell)}`).toBeUndefined();
        expect(field.ground(session.cell), `${map} ${key(session.cell)}`).toBe('land');
        // Without anybody's help, you can always get to a door. The same locks are open for almost everybody, so that is only worked out once.
        const locks = session.opened.join();
        const out = waysOut.get(locks) ?? waysOut.set(locks, fromTheDoors(session)).get(locks)!;
        expect(out.has(key(session.cell)), `${map} ${key(session.cell)}`).toBe(true);
        looked++;
      }
      expect(looked, map).toBeGreaterThan(50);
    }
  });
});

/** A tap has to do what a key does, or half of everybody can't play. */
describe('directions', () => {
  it('are all there, and each has a way back', () => {
    const back: Record<Direction, Direction> = { up: 'down', down: 'up', left: 'right', right: 'left' };
    for (const direction of DIRECTIONS) expect(neighbour(neighbour(from, direction), back[direction])).toEqual(from);
  });
});
