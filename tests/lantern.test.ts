import { afterEach, describe, expect, it } from 'vitest';
import { cellsOf, defaultMirrors, lensKey, traceLantern, turnMirror, type Mirrors } from '../src/core/lantern.ts';
import { progressOf } from '../src/core/progress.ts';
import { DIRECTIONS, neighbour } from '../src/core/world.ts';
import { arrivalsAt } from '../src/data/arrivals.ts';
import { RELAYS, relayAt, relayCount, relayLights, relayLit, relayReady, restoreRelay, type Relay } from '../src/data/lanterns.ts';
import { exitAt, habitatAt, isPitchDark, lampId, lampsOf, lightsOn, MAPS, tileAt, wildlifeSites } from '../src/data/map.ts';
import { notebook } from '../src/data/notebook.ts';
import { objective } from '../src/data/story.ts';
import { talkTo } from '../src/data/talks.ts';
import { treasureAt } from '../src/data/treasures.ts';
import { fromText } from '../src/saves.ts';
import { asText, goTo, migrate, newSession } from '../src/state.ts';
import { setLanguage, t } from '../src/text/index.ts';
import { EVERY_LOCK, onFoot } from './explore.ts';

/** Exhaustive solver independent of what the UI expects a player to do. All boards are small. */
function solutions(relay: Relay): { mirrors: Mirrors; turns: number }[] {
  const initial = defaultMirrors(relay.rows);
  const keys = Object.keys(initial);
  const solved: { mirrors: Mirrors; turns: number }[] = [];
  for (let mask = 0; mask < 2 ** keys.length; mask++) {
    let mirrors = initial, turns = 0;
    for (const [i, key] of keys.entries()) if (mask & (1 << i)) { mirrors = turnMirror(mirrors, key); turns++; }
    if (traceLantern(relay.rows, mirrors).solved) solved.push({ mirrors, turns });
  }
  return solved.sort((a, b) => a.turns - b.turns);
}
const solve = (relay: Relay) => solutions(relay)[0]!.mirrors;
const ordinary = lampsOf('road').map((cell) => lampId('road', cell));
const beforeRoad = MAPS.village.exits.find(({ to }) => to === 'road')!.arrive;
const toTallow = MAPS.road.exits.find(({ to }) => to === 'tallow')!.at;
function road() {
  const s = newSession();
  s.flags = { ...s.flags, steppedOut: true, millRunning: true, gateOpen: true, chapterDone: true, roadSeen: true, lampExplained: true };
  goTo(s, 'road', beforeRoad);
  return s;
}
const complete = (s = road()) => {
  s.lamps = [...ordinary];
  for (const relay of RELAYS) {
    s.cell = neighbour(relay.source, 'right');
    restoreRelay(s, relay.id, solve(relay));
  }
  return s;
};
function reachable(s: ReturnType<typeof road>, start = beforeRoad, goal = toTallow, lit: boolean = true) {
  const open = onFoot(s, 'road');
  const seen = new Set<string>();
  const queue = [start];
  for (let cell = queue.shift(); cell; cell = queue.shift()) {
    if (seen.has(lensKey(cell))) continue;
    if (!open(cell) || (lit && isPitchDark('road', cell, s.lamps))) continue;
    seen.add(lensKey(cell));
    for (const direction of DIRECTIONS) queue.push(neighbour(cell, direction));
  }
  return seen.has(lensKey(goal));
}
afterEach(() => setLanguage('en'));

describe('The Last Lantern — optical boards', () => {
  for (const [index, relay] of RELAYS.entries()) {
    it(`${relay.id}: exactly one source, valid rectangle, not solved initially, and a finite solution`, () => {
      const tiles = cellsOf(relay.rows);
      expect(relay.rows.every((row) => row.length === relay.rows[0]!.length)).toBe(true);
      expect(tiles.filter(({ tile }) => '><^v'.includes(tile))).toHaveLength(1);
      expect(tiles.filter(({ tile }) => tile === 'O')).toHaveLength([1, 1, 2, 3][index]!);
      const initial = defaultMirrors(relay.rows);
      const first = traceLantern(relay.rows, initial);
      expect(first.solved).toBe(false);
      expect(first.lit.size).toBeLessThan(first.lenses);
      const options = solutions(relay);
      expect(options.length).toBeGreaterThan(0);
      expect(options[0]!.turns).toBe([2, 5, 4, 6][index]);
      expect(options.every(({ mirrors }) => traceLantern(relay.rows, mirrors).lit.size === first.lenses)).toBe(true);
      for (const key of Object.keys(initial)) {
        const newState = turnMirror(initial, key);
        expect(newState[key]).not.toBe(initial[key]);
        expect(turnMirror(newState, key)).toEqual(initial);
      }
      expect(turnMirror(initial, 'invalid')).toBe(initial);
      expect(traceLantern(relay.rows, { ...initial, '0,0': '/' })).toEqual(first);
    });
  }

  it('reflects both ways, splits clockwise and reports rays and blocked edges', () => {
    const rows = ['>\\.', '.P.', '.OO'];
    const beam = traceLantern(rows, defaultMirrors(rows));
    expect(beam.lit).toEqual(new Set(['1,2']));
    expect(beam.lenses).toBe(2);
    expect(beam.solved).toBe(false);
    expect(beam.lost).toBeGreaterThan(0);
    expect(beam.edges.get('1,0')).toEqual(new Set(['left', 'down']));
    expect(beam.edges.get('1,1')).toEqual(new Set(['up', 'down', 'left']));
    expect(traceLantern(['>#O'], {}).lit.size).toBe(0);
    expect(traceLantern(['>..'], {}).solved).toBe(false);
  });

  it('terminates on a prism-fed loop and accepts the lens without unbounded rays', () => {
    const rows = ['.O...', '>P.\\.', '.....', '.\\./.', '.....'];
    const beam = traceLantern(rows, defaultMirrors(rows));
    expect(beam.solved).toBe(true);
    expect(beam.edges.size).toBeLessThanOrEqual(rows.length * rows[0]!.length);
  });
});

describe('restoration in the existing road and save', () => {
  it('uses the four existing lamp posts, with reachable beacon ground and no object, treasure or sign collisions', () => {
    const s = road();
    s.opened = [...EVERY_LOCK];
    expect(RELAYS.map(({ source }) => lensKey(source)).sort()).toEqual(lampsOf('road').map(lensKey).sort());
    for (const relay of RELAYS) {
      expect(relayAt('road', relay.source)).toBe(relay);
      expect(relayAt('tallow', relay.source)).toBeUndefined();
      expect(relayAt('road', relay.beacon)).toBeUndefined();
      expect(':.'.includes(tileAt('road', relay.beacon, s.flags))).toBe(true);
      expect(onFoot(s, 'road')(relay.beacon)).toBe(true);
      expect(exitAt('road', relay.beacon, s.flags)).toBeUndefined();
      expect(treasureAt('road', relay.beacon, s)).toBeUndefined();
      expect(wildlifeSites('road', s.flags).some(({ cell }) => lensKey(cell) === lensKey(relay.beacon))).toBe(false);
      expect(DIRECTIONS.some((dir) => reachable(s, beforeRoad, neighbour(relay.source, dir), false))).toBe(true);
      expect(relayReady(relay, [])).toBe(false);
    }
  });

  it('requires a lit local source and a solved board, but no particular creature or grade', () => {
    const s = road(), relay = RELAYS[0]!;
    s.cell = neighbour(relay.source, 'right');
    const before = structuredClone(s);
    expect(restoreRelay(s, relay.id, solve(relay))).toBe('unavailable');
    expect(s).toEqual(before);
    s.lamps.push(lampId('road', relay.source));
    const litSource = structuredClone(s);
    expect(restoreRelay(s, relay.id, defaultMirrors(relay.rows))).toBe('unavailable');
    expect(s).toEqual(litSource);
    s.map = 'village';
    expect(restoreRelay(s, relay.id, solve(relay))).toBe('unavailable');
    s.map = 'road'; s.cell = beforeRoad;
    expect(restoreRelay(s, relay.id, solve(relay))).toBe('unavailable');
    s.cell = neighbour(relay.source, 'right');
    expect(restoreRelay(s, relay.id, solve(relay))).toBe('restored');
    expect(relayLit(relay, s.lamps)).toBe(true);
    expect(restoreRelay(s, relay.id, solve(relay))).toBe('unavailable');
    expect(s.lamps).toHaveLength(2);
    expect(s.party).toEqual(before.party);
    expect(s.flags).toEqual(before.flags);
    expect(s.vows).toEqual(before.vows);
    expect(relayLights([lampId('road', relay.beacon)])).toEqual([]);
  });

  it('adds real safe walking stretches but neither repairs the bridge nor changes exits or mandatory story beats', () => {
    const s = complete();
    const bridge = { x: 13, y: 12 };
    expect(isPitchDark('road', bridge, s.lamps)).toBe(false);
    expect(onFoot(s, 'road')(bridge)).toBe(false);
    expect(reachable(s)).toBe(false);
    s.opened = ['road:13,12'];
    expect(reachable(s)).toBe(true);
    expect(reachable(s, toTallow, beforeRoad)).toBe(true);
    const previous = { ...s, lamps: ordinary };
    expect(reachable(previous)).toBe(false);
    expect(reachable(previous, beforeRoad, toTallow, false)).toBe(true);
    expect(arrivalsAt('tallow', s)).toEqual(arrivalsAt('tallow', previous));
    expect(objective(s).text).toBe(t().story.goals.followRoad);
    expect(objective(previous).text).toBe(t().story.goals.findLight);
    s.flags.inTallow = true;
    expect(objective(s)).toEqual(objective({ ...s, lamps: ordinary }));
    for (const relay of RELAYS) {
      expect(isPitchDark('road', relay.beacon, ordinary)).toBe(true);
      expect(isPitchDark('road', relay.beacon, s.lamps)).toBe(false);
      expect(habitatAt('road', relay.beacon, ordinary, s.flags)?.haunt).toBe('dark');
      expect(habitatAt('road', relay.beacon, s.lamps, s.flags)).toBeUndefined();
    }
    expect(lightsOn('tallow', s.lamps)).toEqual(lightsOn('tallow', ordinary));
    expect(isPitchDark('road', { x: 4, y: 3 }, s.lamps)).toBe(true);
    expect(habitatAt('road', { x: 4, y: 3 }, s.lamps, s.flags)?.haunt).toBe('dark');
  });

  it('persists completed beacons in current and migrated v21 saves, pays once and keeps the ordinary progress count', () => {
    const s = road();
    s.lamps = [...ordinary];
    const old = migrate({ ...s, version: 21 })!;
    expect(relayCount(old.lamps)).toBe(0);
    const before = structuredClone(old);
    const lampProgress = progressOf(old).steps.find(({ id }) => id === 'lamps');
    const results = [...RELAYS].reverse().map((relay) => {
      old.cell = neighbour(relay.source, 'right');
      return restoreRelay(old, relay.id, solve(relay));
    });
    expect(results).toEqual(['restored', 'restored', 'restored', 'complete']);
    expect(relayCount(old.lamps)).toBe(RELAYS.length);
    expect(old.vows.solemn).toBe(before.vows.solemn + 1);
    expect(old.skills).toEqual(before.skills);
    expect(old.flags).toEqual(before.flags);
    expect(progressOf(old).steps.find(({ id }) => id === 'lamps')).toEqual(lampProgress);
    expect(fromText(asText(old))).toEqual(old);
    for (const relay of RELAYS) {
      old.cell = neighbour(relay.source, 'right');
      expect(restoreRelay(old, relay.id, solve(relay))).toBe('unavailable');
    }
    expect(old.vows.solemn).toBe(before.vows.solemn + 1);
  });

  it('updates the notebook and Nell in both languages without adding an objective or spoiling anything on day one', () => {
    for (const lang of ['en', 'it'] as const) {
      setLanguage(lang);
      const text = t().lantern;
      const s = road();
      expect(notebook(newSession()).chapters).toEqual([]);
      expect(notebook(s).chapters.flatMap(({ lines }) => lines)).toContain(text.notebook(0, RELAYS.length));
      expect(talkTo('nell', s).lines).not.toContain(text.notice);
      const restored = complete(s);
      expect(notebook(restored).chapters.flatMap(({ lines }) => lines)).toContain(text.notebook(RELAYS.length, RELAYS.length));
      expect(talkTo('nell', restored).lines).toContain(text.notice);
      expect(talkTo('nell', restored).sets).toBeUndefined();
      expect(Object.values(text.names).every(Boolean)).toBe(true);
    }
  });
});
