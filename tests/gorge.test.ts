import { afterEach, describe, expect, it } from 'vitest';
import { after, stepOf } from '../src/core/field.ts';
import { createCreature } from '../src/core/formulas.ts';
import { DIRECTIONS, neighbour, type Cell } from '../src/core/world.ts';
import { arrivalsAt } from '../src/data/arrivals.ts';
import { examine } from '../src/data/finds.ts';
import { exitAt, MAPS, seasonOf, tileAt, tilesOf, wayTo, type MapId } from '../src/data/map.ts';
import { bouldersOn, fieldOf, freshBoard, OBSTACLES, type Trail } from '../src/data/obstacles.ts';
import { FLAGS, objective, type Flag } from '../src/data/story.ts';
import { treasureId, TREASURES } from '../src/data/treasures.ts';
import { migrate, newSession, type Session } from '../src/state.ts';
import { LANGUAGES, setLanguage, t, type Language } from '../src/text/index.ts';
import { cellOf, ICE, key, rummage, solve } from './explore.ts';

/** The way up to the dam, on a surface that has other plans. */

afterEach(() => setLanguage('en'));

/** The morning after Adela has torn up her prophecy. Everybody is on their way. */
const onTheWay = (...more: Flag[]): Session => {
  const session = newSession();
  for (const flag of FLAGS.slice(0, FLAGS.indexOf('adelaAnswered') + 1)) session.flags[flag] = true;
  session.flags.beatTobin = session.flags.beatTollwether = true;
  for (const flag of more) session.flags[flag] = true;
  // Nobody who pushes, swims or jumps.
  session.party = [createCreature('wickit', 26)];
  return session;
};
const trailIn = (map: MapId, { flags, party }: Session): Trail => ({ map, flags, party, opened: [], board: freshBoard() });
const exitTo = (from: MapId, to: MapId) => MAPS[from].exits.find((exit) => exit.to === to)!;
const START = { gorge: exitTo('highMeadow', 'gorge').arrive, icefall: exitTo('gorge', 'icefall').arrive } as const;
const DOOR = { gorge: exitTo('gorge', 'icefall').at, icefall: MAPS.icefall.exits.find((exit) => exit.to === 'dam' && !exit.needs)!.at } as const;
const nextTo = (cell: Cell) => (at: Cell) => DIRECTIONS.some((dir) => key(neighbour(at, dir)) === key(cell));

describe('ice', () => {
  const field = fieldOf(trailIn('gorge', onTheWay()));
  it('takes you as far as it goes, and not to where you wanted', () => {
    expect(stepOf(field, { x: 6, y: 8 }, 'up')).toMatchObject({ kind: 'walk', to: { x: 6, y: 7 } });
    expect(stepOf(field, { x: 6, y: 7 }, 'left')).toEqual({ kind: 'slide', to: { x: 1, y: 7 } });
    expect(stepOf(field, { x: 1, y: 7 }, 'left').kind).toBe('blocked');
    // Snow is where it stops being funny.
    expect(stepOf(field, { x: 1, y: 7 }, 'right')).toEqual({ kind: 'slide', to: { x: 6, y: 7 } });
  });

  it('lets anybody move a boulder, and nobody say where to', () => {
    const session = onTheWay();
    expect(session.party).toHaveLength(1);
    const trail = trailIn('icefall', session);
    const ice = fieldOf(trail);
    const [boulder] = OBSTACLES.filter(({ map, kind }) => map === 'icefall' && kind === 'boulder');
    const from = neighbour(boulder!.cell, 'left');
    const step = stepOf(ice, from, 'right');
    expect(step).toMatchObject({ kind: 'shove', at: boulder!.cell });
    if (step.kind !== 'shove') return;
    expect(step.lands.x).toBeGreaterThan(boulder!.cell.x + 1);
    const board = after(trail.board, ice, from, step, key(boulder!.cell));
    // You are still where you were. That's what makes it useful.
    expect(bouldersOn({ ...trail, board }).map(({ cell }) => key(cell))).toContain(key(step.lands));
  });
});

describe('the way up', () => {
  it('can be done by anybody, and by nobody at the first try', () => {
    const lengths = (['gorge', 'icefall'] as const).map((map) => {
      const solution = solve(trailIn(map, onTheWay()), START[map], nextTo(DOOR[map]))!;
      expect(solution, map).toBeDefined();
      return solution.path.length;
    });
    expect(lengths[0]).toBeGreaterThanOrEqual(15);
    expect(lengths[1]).toBeGreaterThanOrEqual(18);
    expect(lengths[1]).toBeGreaterThan(lengths[0]!);
  });

  it('needs the boulders in the second room', () => {
    const still = trailIn('icefall', onTheWay());
    // Without pushing anything you see every corner of it except the one with the door.
    const reach = rummageWithout(still, START.icefall);
    expect([...reach].some((place) => { const [x, y] = place.split(',').map(Number); return nextTo(DOOR.icefall)({ x: x!, y: y! }); })).toBe(false);
  });

  it('never keeps anybody: if the boulders are in the wrong place, the way out isn’t', () => {
    for (const map of ICE as readonly ('gorge' | 'icefall')[]) {
      const back = MAPS[map].exits[0]!.at;
      // From every single place you can stop at, with nothing moved, there is a way back to where you came in.
      const trail = trailIn(map, onTheWay());
      for (const place of rummageWithout(trail, START[map])) {
        const [x, y] = place.split(',').map(Number);
        expect(solve(trail, { x: x!, y: y! }, nextTo(back)), `${map} ${place}`).toBeDefined();
      }
    }
  });

  it('is not the only way for whoever has been up there', () => {
    const before = onTheWay();
    expect(wayTo('highMeadow', 'dam', before.flags)?.to).toBe('gorge');
    expect(exitAt('gorge', { x: 12, y: 9 }, before.flags)).toBeUndefined();
    const later = onTheWay('damSeen');
    expect(exitAt('gorge', { x: 12, y: 9 }, later.flags)?.to).toBe('dam');
    expect(tilesOf('gorge', later.flags)[9]).toContain(':::');
    const walk = rummage(trailIn('gorge', later), START.gorge);
    expect(walk.has('11,9')).toBe(true);
    // And the way down from the dam ends on that path, whenever you are in a position to take it.
    expect(exitTo('dam', 'gorge').arrive).toEqual({ x: 11, y: 9 });
  });

  it('has steps for whoever reads the note, because most of what you can do with those boulders is a mistake', () => {
    const solution = solve(trailIn('icefall', onTheWay()), START.icefall, nextTo(DOOR.icefall))!;
    expect(solution.lost).toBeGreaterThan(0.5);
    for (const language of Object.keys(LANGUAGES) as Language[]) {
      setLanguage(language);
      const { options } = examine('icefall', { x: 2, y: 10 }, onTheWay())!.choice!;
      expect(options.map(({ sets }) => sets)).toEqual(['stepsFound', undefined]);
      for (const { label, detail } of options) expect(Math.max(label.length, detail.length), label).toBeLessThanOrEqual(40);
    }
    const found = onTheWay('stepsFound');
    expect(examine('icefall', { x: 2, y: 10 }, found)!.choice).toBeUndefined();
    const steps = MAPS.icefall.exits.find(({ needs }) => needs === 'stepsFound')!;
    expect(wayTo('icefall', 'dam', found.flags)).toBe(steps);
    expect(wayTo('icefall', 'dam', onTheWay().flags)?.at).toEqual(DOOR.icefall);
    expect([...rummageWithout(trailIn('icefall', found), START.icefall)].some((place) => nextTo(steps.at)(cellOf(place)))).toBe(true);
    expect(exitAt('icefall', steps.at, onTheWay().flags)).toBeUndefined();
  });

  it('stays frozen, even when everybody else has flowers', () => {
    for (const map of ICE) for (const flag of ['adelaAnswered', 'damMended'] as const) expect(seasonOf(map, onTheWay(flag).flags)).toBe('winter');
    for (const map of ICE) expect(tilesOf(map, onTheWay().flags).join('')).toContain('-');
  });

  it('has something to find where hardly anybody stops', () => {
    for (const map of ICE as readonly ('gorge' | 'icefall')[]) {
      const here = TREASURES.filter((treasure) => treasure.map === map);
      expect(here.length).toBeGreaterThan(0);
      for (const treasure of here) expect(solve(trailIn(map, onTheWay()), START[map], (cell) => key(cell) === key(treasure.cell)), treasureId(treasure)).toBeDefined();
    }
  });

  it('says what it has to say once, in every language, and points up the hill', () => {
    for (const language of Object.keys(LANGUAGES) as Language[]) {
      setLanguage(language);
      const lines = (map: MapId, s: Session) => arrivalsAt(map, s).flatMap((arrival) => arrival.lines?.(map) ?? []);
      expect(lines('gorge', onTheWay())).toEqual(t().gorge.first);
      expect(lines('gorge', onTheWay('gorgeSeen'))).toEqual([]);
      expect(lines('icefall', onTheWay('gorgeSeen'))).toEqual(t().gorge.second);
      // Whoever was there before the gorge was: you see it, and you see that you don't have to.
      expect(lines('gorge', onTheWay('damSeen', 'damMended'))).toEqual([...t().gorge.first, t().gorge.wayRound]);
      expect(objective(onTheWay('gorgeSeen')).at?.map).toBe('dam');
    }
  });

  it('lets saves from before the ice walk past it', () => {
    const old = { ...onTheWay('damSeen', 'voted', 'oxboughAsked', 'damMended'), version: 18 } as unknown as { flags: Record<string, boolean> };
    delete old.flags.gorgeSeen;
    delete old.flags.gorgeCrossed;
    const now = migrate(old)!;
    expect(now.flags).toMatchObject({ gorgeSeen: false, gorgeCrossed: false, damMended: true });
    expect(wayTo('highMeadow', 'dam', now.flags)?.to).toBe('gorge');
    expect(tileAt('gorge', { x: 11, y: 9 }, now.flags)).toBe(':');
  });
});

/** Everywhere you get to if you leave the boulders alone. */
function rummageWithout(trail: Trail, start: Cell): Set<string> {
  const field = fieldOf(trail);
  const [found, queue] = [new Set([key(start)]), [start]];
  for (let at = queue.pop(); at; at = queue.pop()) {
    for (const dir of DIRECTIONS) {
      const step = stepOf(field, at, dir);
      if ((step.kind !== 'walk' && step.kind !== 'slide') || exitAt(trail.map, step.to, trail.flags) || found.has(key(step.to))) continue;
      found.add(key(step.to));
      queue.push(step.to);
    }
  }
  return found;
}
