import { describe, expect, it } from 'vitest';
import { after, freshBoard, stepOf, type Board } from '../src/core/field.ts';
import { DIRECTIONS, neighbour, type Cell, type Direction } from '../src/core/world.ts';
import { beadAt, CLOTHS, sizeOf, TOPS } from '../src/data/below.ts';
import { exitAt, MAPS, tilesOf, type MapId } from '../src/data/map.ts';
import { doneAt, fieldOf, unlit, type Trail } from '../src/data/obstacles.ts';
import { arrivalsAt } from '../src/data/arrivals.ts';
import { featOf, HEADS, waiting } from '../src/data/descent.ts';
import { FLAGS, isAwake, objective, type Flag } from '../src/data/story.ts';
import { HAUNTS, SHADES, shadeNpc, told } from '../src/data/shades.ts';
import { talkTo, type Talk } from '../src/data/talks.ts';
import { whereIs, type NpcId } from '../src/data/whereabouts.ts';
import { createCreature } from '../src/core/formulas.ts';
import { migrate, newSession, type Session } from '../src/state.ts';
import { LANGUAGES, setLanguage, t, type Language } from '../src/text/index.ts';
import { crowded, flood, key, solve } from './explore.ts';

/** Down there, with this much behind you. */
const below = (map: MapId, ...flags: Flag[]): Trail => {
  const session: Session = newSession();
  for (const flag of ['damMended', 'letterOpened', 'repliesTaken', 'mayBoard', 'belowSeen', ...flags] as Flag[]) session.flags[flag] = true;
  return { map, flags: session.flags, party: [], opened: [], board: freshBoard() };
};
const pushes = (path: string) => [...path].filter((c) => /[UDLR]/.test(c)).length;

/** For rooms where every step uses something up: go on until you are stuck, take one back, and never begin anything that can't end well. */
function wander(trail: Trail, from: Cell, isGoal: (cell: Cell, trail: Trail) => boolean, isHopeless: (cell: Cell, trail: Trail) => boolean): { path: Direction[]; tried: number; board: Board } | undefined {
  let tried = 0;
  const go = (cell: Cell, board: Board, path: Direction[]): { path: Direction[]; board: Board } | undefined => {
    const now = { ...trail, board };
    if (isGoal(cell, now)) return { path, board };
    if (++tried > 60_000) throw new Error('This is taking too long');
    if (isHopeless(cell, now)) return undefined;
    const field = fieldOf(now);
    for (const direction of DIRECTIONS) {
      const step = stepOf(field, cell, direction);
      if (step.kind !== 'walk' || path.length > 90) continue;
      const next = after(board, field, cell, step);
      // Never back: that is what the way back up out of here is for.
      if ((next.thread ?? []).length < (board.thread ?? []).length || (next.sunk.length === board.sunk.length && next.thread === board.thread && path.length > 0)) continue;
      const found = go(step.to, next, [...path, direction]);
      if (found) return found;
    }
    return undefined;
  };
  const found = go(from, trail.board, []);
  return found && { ...found, tried };
}

/** Everywhere you could still get to from here, if nothing gave way. */
const reach = (from: Cell, isOpen: (cell: Cell) => boolean): Set<string> => {
  const seen = new Set([key(from)]);
  const queue = [from];
  for (let cell = queue.pop(); cell; cell = queue.pop()) for (const direction of DIRECTIONS) {
    const next = neighbour(cell, direction);
    if (seen.has(key(next)) || !isOpen(next)) continue;
    seen.add(key(next));
    queue.push(next);
  }
  return seen;
};

describe('the hill', () => {
  it.each([['hill', { x: 6, y: 9 }, 16], ['hilltop', { x: 3, y: 9 }, 28]] as const)('%s can be climbed, and takes a good many pushes', (map, from, least) => {
    const way = solve(below(map), from, (cell, now) => doneAt(now, cell) !== undefined, undefined, 300_000)!;
    expect(pushes(way.path)).toBeGreaterThanOrEqual(least);
  });
});

describe('the loom', () => {
  it.each(CLOTHS.map((cloth, i) => [i, cloth] as const))('cloth %i can be woven in one go', (i, cloth) => {
    const trail = below('loom', ...CLOTHS.slice(0, i).map(({ until }) => until));
    const [first] = tilesOf('loom', trail.flags).flatMap((row, y) => [...row].flatMap((_, x) => (y >= cloth.from && y <= cloth.to && beadAt({ x, y }) === 1 ? [{ x, y }] : [])));
    const isHopeless = (cell: Cell, { board }: Trail) => {
      const thread = board.thread ?? [];
      const free = reach(cell, (next) => beadAt(next) !== undefined && next.y >= cloth.from && next.y <= cloth.to && !thread.includes(key(next)));
      return free.size + thread.length - 1 < sizeOf(cloth);
    };
    const way = wander(trail, neighbour(first!, 'down'), (cell, now) => doneAt(now, cell) === cloth.until, (cell, now) => (now.board.thread ?? []).length > 0 && isHopeless(cell, now));
    expect(way).toBeDefined();
  });
});

describe('Lethe', () => {
  it.each([['lethe', { x: 6, y: 8 }, 20], ['farBank', { x: 6, y: 11 }, 30]] as const)('%s can be crossed', (map, from, least) => {
    const way = solve(below(map), from, (cell, now) => doneAt(now, cell) !== undefined)!;
    expect(way.path.length).toBeGreaterThanOrEqual(least);
  });
});

describe('the stairs', () => {
  it.each(['stairs', 'lastStairs'] as const)('%s can be climbed without looking back', (map) => {
    const trail = below(map, 'threeHeads', ...(map === 'lastStairs' ? (['firstFlight'] as const) : []));
    const from = map === 'stairs' ? { x: 1, y: 6 } : { x: 5, y: 8 };
    const top = TOPS[map]!.cell;
    const way = wander(trail, from, (cell, now) => doneAt(now, cell) !== undefined, (cell, now) => {
      const field = fieldOf(now);
      const open = reach(cell, (next) => field.ground(next) === 'sinking' || key(next) === key(top));
      return !open.has(key(top)) || unlit(now).some((candle) => !open.has(key(candle)));
    });
    expect(way).toBeDefined();
  });
});

it('every door down there leads somewhere you can stand', () => {
  const { flags } = below('landing');
  for (const map of Object.keys(MAPS) as MapId[]) for (const exit of MAPS[map].exits) {
    if (!MAPS[exit.to].below) continue;
    expect(fieldOf({ ...below(exit.to), flags }).ground(exit.arrive), `${map} → ${exit.to}`).toBe('land');
    expect(exitAt(exit.to, exit.arrive, flags)).toBeUndefined();
  }
});

// ---------------------------------------------------------------- the story

const EVERY_LANGUAGE = Object.keys(LANGUAGES) as Language[];
const spring = (...flags: Flag[]): Session => {
  const session = newSession();
  for (const flag of [...FLAGS.slice(0, FLAGS.indexOf('letterOpened') + 1), 'beatTobin', 'beatTollwether', ...flags] as Flag[]) session.flags[flag] = true;
  session.party = [createCreature('lancelynx', 40)];
  return session;
};
/** Says whatever there is to say, and picks the option you ask for. */
const talk = (npc: NpcId, session: Session, pick: (option: NonNullable<Talk['choice']>['options'][number]) => boolean = ({ sets }) => !!sets): Talk => {
  const now = talkTo(npc, session);
  const option = now.choice?.options.find(pick);
  if (now.choice) expect(option, `${npc} has nothing like that to choose`).toBeDefined();
  for (const flag of [option?.sets, now.sets]) if (flag) session.flags[flag] = true;
  return now;
};
const touches = (session: Session, npc: NpcId): boolean => {
  const spot = whereIs(npc, session)!;
  const reached = flood(session, { map: 'village', cell: { x: 11, y: 19 } }).get(spot.map);
  const [wide, deep] = spot.size ?? [1, 1];
  return !!reached && Array.from({ length: wide * deep }, (_, i) => ({ x: spot.cell.x + (i % wide), y: spot.cell.y + Math.floor(i / wide) })).some((cell) => DIRECTIONS.some((direction) => reached.has(key(neighbour(cell, direction)))));
};

describe('five answers', () => {
  it('go from the shelf to the field, and the goal always knows what comes next', () => {
    const session = spring();
    const goal = () => objective(session).text;
    const { goals } = t().below;
    expect([goal(), objective(session).npc]).toEqual([goals.askJosper, 'josper']);
    expect(flood(session, { map: 'village', cell: { x: 11, y: 15 } }).has('landing')).toBe(false);
    talk('josper', session);
    expect(goal()).toBe(goals.south);
    for (const { sets } of arrivalsAt('landing', session)) if (sets) session.flags[sets] = true;
    expect([goal(), touches(session, 'sharon')]).toEqual([goals.askSharon, true]);
    expect(flood(session, { map: 'landing', cell: { x: 9, y: 1 } }).has('asphodel')).toBe(false);
    talk('sharon', session);
    expect(goal()).toBe(goals.board);
    for (const { sets } of arrivalsAt('asphodel', session)) if (sets) session.flags[sets] = true;
    expect(goal()).toBe(goals.answers(5));

    // Three of them are at the end of something, and you can't get there by walking.
    for (const [id, needs] of [['roofer', ['hillClimbed', 'topReached']], ['candle', ['firstWeave', 'secondWeave', 'loomWoven']], ['wheel', ['letheCrossed', 'riverCrossed']]] as const) {
      expect(touches(session, shadeNpc(id)), id).toBe(false);
      for (const flag of needs) session.flags[flag] = true;
      expect(touches(session, shadeNpc(id)), id).toBe(true);
    }
    SHADES.forEach((id, i) => {
      expect(touches(session, shadeNpc(id)), id).toBe(true);
      expect(talkTo('gatekeeper', session).then).toBeUndefined();
      talk(shadeNpc(id), session);
      expect(session.flags[told(id)]).toBe(true);
      expect(whereIs(shadeNpc(id), session)).toMatchObject({ map: 'asphodel', cell: HAUNTS[id].queue });
      expect(goal()).toBe(i < 4 ? goals.answers(4 - i) : goals.gate);
    });
    expect(touches(session, 'gatekeeper')).toBe(true);
    expect(talk('gatekeeper', session).then).toBe('heads');
    session.flags.threeHeads = true;
    expect(SHADES.map((id) => whereIs(shadeNpc(id), session))).toEqual(SHADES.map(() => undefined));
    expect(goal()).toBe(goals.climb);

    for (const flag of ['firstFlight', 'upAgain'] as const) session.flags[flag] = true;
    // Not without having looked back.
    expect(exitAt('lastStairs', { x: 3, y: 0 }, session.flags)).toBeUndefined();
    for (const option of featOf('upAgain')!.choice!.options) expect(option.sets).toBe('lookedBack');
    session.flags.lookedBack = true;
    expect(exitAt('lastStairs', { x: 3, y: 0 }, session.flags)?.to).toBe('cellar');
    expect(exitAt('cellar', { x: 4, y: 1 }, session.flags)?.to).toBe('lastStairs');
    expect(goal()).toBe(goals.tellJosper);
    // There is only one move, and it has taken 31 years.
    talk('josper', session, () => true);
    expect(goal()).toBe(goals.tellOxbough);
    expect(isAwake('cerberest', session)).toBe(false);
    expect(talk('oxbough', session).card).toEqual(t().below.end);
    expect(session.flags.wayDownDone).toBe(true);
    // And back to the Labours, if there are any left.
    expect(Object.values(goals)).not.toContain(goal());
    expect([isAwake('cerberest', session), whereIs('gatekeeper', session), touches(session, 'cerberest')]).toEqual([true, undefined, true]);
  });

  it('are each for one of them, and a wrong one doesn’t hurt anybody', () => {
    for (const language of EVERY_LANGUAGE) {
      setLanguage(language);
      for (const id of SHADES) {
        const { choice } = talkTo(shadeNpc(id), spring('belowSeen'));
        expect(choice!.options).toHaveLength(6);
        expect(choice!.options.filter(({ sets }) => sets).map(({ sets }) => sets), id).toEqual([told(id)]);
        expect(choice!.options.filter(({ then }) => then === 'more'), id).toHaveLength(4);
        for (const { label, detail, lines } of choice!.options) {
          expect(Math.max(label.length, detail?.length ?? 0), label).toBeLessThanOrEqual(42);
          expect(lines.length).toBeGreaterThan(0);
        }
      }
      expect(HEADS).toHaveLength(t().below.gate.heads.length);
      expect(waiting(spring(told('ox')))).not.toContain('ox');
      setLanguage('en');
    }
  });

  it('never ask anybody to look twice: nobody stands on top of anybody, whoever has gone ahead', () => {
    for (let have = 0; have < 32; have++) {
      const session = spring('belowSeen', ...SHADES.filter((_, i) => have & (1 << i)).map(told));
      const field = crowded(session, 'asphodel');
      const taken = new Set<string>();
      for (const npc of [...SHADES.map(shadeNpc), 'founder', 'gatekeeper'] as NpcId[]) {
        const spot = whereIs(npc, session)!;
        if (spot.map !== 'asphodel') continue;
        const [wide, deep] = spot.size ?? [1, 1];
        for (let i = 0; i < wide * deep; i++) {
          const cell = { x: spot.cell.x + (i % wide), y: spot.cell.y + Math.floor(i / wide) };
          expect(taken.has(key(cell)), `${npc} at ${key(cell)}`).toBe(false);
          expect(field.ground(cell), `${npc} at ${key(cell)}`).toBe('land');
          taken.add(key(cell));
        }
      }
    }
  });
});

describe('what the first Ferrow said', () => {
  /** Five answers, the gate and the stairs, the way you would play it. He has something to say from the moment the ox has its answer until the gate opens. */
  const upAgain = (stopsToListen: boolean): Session => {
    const session = spring('repliesTaken', 'landingSeen', 'mayBoard', 'belowSeen', 'hillClimbed', 'topReached', 'firstWeave', 'secondWeave', 'loomWoven', 'letheCrossed', 'riverCrossed');
    for (const id of SHADES) talk(shadeNpc(id), session);
    expect(touches(session, 'founder')).toBe(true);
    if (stopsToListen) expect(talk('founder', session).lines).toEqual(t().below.founder.after);
    // The gate counts answers. It doesn't ask who else you have talked to.
    expect(talk('gatekeeper', session).then).toBe('heads');
    for (const flag of ['threeHeads', 'firstFlight', 'upAgain', 'lookedBack'] as const) session.flags[flag] = true;
    expect(whereIs('founder', session)).toBeUndefined();
    return session;
  };
  /** To the very end, with Adela asked at every step. */
  const finish = (session: Session): Talk[] => {
    const said = [talk('adela', session)];
    talk('josper', session, () => true);
    said.push(talk('adela', session));
    expect(talk('oxbough', session).card).toEqual(t().below.end);
    said.push(talk('adela', session));
    return said;
  };

  it.each(EVERY_LANGUAGE)('gets to Adela once, if you stopped to hear it, in "%s"', (language) => {
    setLanguage(language);
    const session = upAgain(true);
    expect(session.flags.wallPutDown).toBe(true);
    const [first, ...later] = finish(session);
    expect(first).toMatchObject({ lines: t().below.adela, sets: 'adelaKnows' });
    for (const { lines } of later) expect(lines).toEqual(t().later.springtime.adela);
    setLanguage('en');
  });

  it.each(EVERY_LANGUAGE)('is not made up if you walked past him, and nothing waits for it, in "%s"', (language) => {
    setLanguage(language);
    const session = upAgain(false);
    expect(session.flags.wallPutDown).toBe(false);
    for (const { lines, sets } of finish(session)) expect([lines, sets]).toEqual([t().later.springtime.adela, undefined]);
    expect([session.flags.adelaKnows, session.flags.wayDownDone]).toEqual([false, true]);
    expect(Object.values(t().below.goals)).not.toContain(objective(session).text);
    setLanguage('en');
  });

  it('is only what an old save has really heard', () => {
    const reopened = (session: Session) => migrate(JSON.parse(JSON.stringify(session)))!;
    expect(talkTo('adela', reopened(upAgain(true))).sets).toBe('adelaKnows');
    expect(talkTo('adela', reopened(upAgain(false))).sets).toBeUndefined();
    // Saved after she had thanked you for something you never heard. It can't be unsaid, but it isn't said twice.
    const thanked = upAgain(false);
    thanked.flags.adelaKnows = true;
    expect(talkTo('adela', reopened(thanked)).lines).toEqual(t().later.springtime.adela);
  });
});

it('a save from version 20 has everything down there still ahead of it, and loses nothing', () => {
  const { visited: _, ...session } = spring();
  const flags = Object.fromEntries(Object.entries(session.flags).filter(([flag]) => !/below|landing|mayBoard|hillC|topR|Weave|loom|lethe|river|^told|wallPut|threeH|firstFl|upAgain|lookedB|yourMove|adelaKnows|wayDown|Cerberest|replies/.test(flag)));
  const { visited, ...now } = migrate({ ...session, version: 20, flags })!;
  expect(now).toEqual({ ...session, version: 22 });
  expect(visited.filter((map) => MAPS[map].below || map === 'landing')).toEqual([]);
});
