import { afterEach, describe, expect, it } from 'vitest';
import { stepOf } from '../src/core/field.ts';
import { createCreature } from '../src/core/formulas.ts';
import { simulateTeams } from '../src/core/simulate.ts';
import { teamOf } from '../src/core/team.ts';
import { DIRECTIONS, neighbour, type Cell } from '../src/core/world.ts';
import { arrivalsAt } from '../src/data/arrivals.ts';
import { GLASSES } from '../src/data/caves.ts';
import { challenger } from '../src/data/challengers.ts';
import { examine } from '../src/data/finds.ts';
import { exitAt, MAPS, tileAt, type MapId } from '../src/data/map.ts';
import { doubleOn, fieldOf, freshBoard, metAt, OBSTACLES, type Trail } from '../src/data/obstacles.ts';
import { FLAGS, type Flag } from '../src/data/story.ts';
import { talkTo } from '../src/data/talks.ts';
import { TREASURES } from '../src/data/treasures.ts';
import { whereIs } from '../src/data/whereabouts.ts';
import { migrate, newSession, type Session } from '../src/state.ts';
import { LANGUAGES, setLanguage, t, type Language } from '../src/text/index.ts';
import { flood, GLASS, key, rummage, solve } from './explore.ts';

/** Under the mountain, where everything comes back to you. */

afterEach(() => setLanguage('en'));

const EVERY_LANGUAGE = Object.keys(LANGUAGES) as Language[];
/** As far as the north gate of Tallow, with a few friends and none of the wonders. */
const atTheGate = (...more: Flag[]): Session => {
  const session = newSession();
  for (const flag of FLAGS.slice(0, FLAGS.indexOf('echoSeen'))) session.flags[flag] = !flag.startsWith('knows') && flag !== 'tookCart' && flag !== 'lancelynxRefused';
  for (const flag of more) session.flags[flag] = true;
  session.party = [createCreature('lancelynx', 14), createCreature('wickit', 13), createCreature('gableback', 14)];
  return session;
};
const doorTo = (from: MapId, to: MapId) => MAPS[from].exits.find((exit) => exit.to === to)!;
const trailIn = (map: MapId, { flags, party }: Session): Trail => ({ map, flags, party, opened: [], board: freshBoard() });
const TALLOW = { map: 'tallow' as MapId, cell: { x: 18, y: 2 } };

describe('the way through the mountain', () => {
  it('is the only way up, until you have been up there', () => {
    expect(MAPS.tallow.exits.some(({ to }) => to === 'highMeadow')).toBe(false);
    const known = (...more: Flag[]) => [...flood(atTheGate(...more), TALLOW).keys()];
    expect(known()).toContain('echoCave');
    expect(known()).toContain('firstGlass');
    expect(known()).not.toContain('secondGlass');
    expect(known('firstGlassDone')).toContain('secondGlass');
    expect(known('firstGlassDone')).not.toContain('pool');
    // Somebody is in front of the last door, and moves for a duel or for a pebble.
    expect(known('firstGlassDone', 'secondGlassDone')).toContain('pool');
    expect(known('firstGlassDone', 'secondGlassDone')).not.toContain('highMeadow');
    for (const way of ['pebbleThrown', 'beatNarcissus'] as const) expect(known('firstGlassDone', 'secondGlassDone', way), way).toContain('highMeadow');
    // From then on it is a short walk, and nobody has to look at themselves on the way to work.
    expect(known('highSeen')).toContain('highMeadow');
    expect(arrivalsAt('highMeadow', atTheGate()).map(({ sets }) => sets)).toContain('highSeen');
  });

  it('can be left from every room, and whoever comes back down ends up in Tallow', () => {
    const home = (s: Session, map: MapId, cell: Cell) => flood(s, { map, cell }).has('tallow');
    const first = atTheGate();
    expect(home(first, 'firstGlass', doorTo('echoCave', 'firstGlass').arrive)).toBe(true);
    expect(home(atTheGate('firstGlassDone'), 'secondGlass', doorTo('firstGlass', 'secondGlass').arrive)).toBe(true);
    expect(home(atTheGate('firstGlassDone', 'secondGlassDone'), 'pool', doorTo('secondGlass', 'pool').arrive)).toBe(true);
    expect(home(atTheGate('highSeen'), 'echoCave', doorTo('highMeadow', 'echoCave').arrive)).toBe(true);
  });

  it('starts chapter three at the mouth of the cave, once', () => {
    const cards = (map: MapId, s: Session) => arrivalsAt(map, s).flatMap(({ card, farewell }) => [farewell?.().title, card?.().title]).filter(Boolean);
    const before = atTheGate();
    before.flags.chapterTwoDone = false;
    expect(cards('echoCave', before)).toEqual([t().story.chapterTwoEnd.title, t().story.chapterThree.title]);
    expect(cards('highMeadow', atTheGate('echoSeen'))).toEqual([]);
    // Whoever has been up there for weeks doesn't get told that it is about to begin.
    expect(cards('echoCave', atTheGate('highSeen'))).toEqual([]);
    expect(arrivalsAt('echoCave', atTheGate('highSeen')).map(({ sets }) => sets)).toEqual(['echoSeen']);
  });

  it('lets saves from before the mountain keep the way they had', () => {
    const old = { ...atTheGate('highSeen', 'metTollwether'), version: 16, map: 'highMeadow', cell: { x: 10, y: 12 } } as unknown as { flags: Record<string, boolean> };
    for (const flag of ['echoSeen', 'firstGlassDone', 'secondGlassDone', 'pebbleThrown', 'beatNarcissus']) delete old.flags[flag];
    const now = migrate(old)!;
    expect(FLAGS.filter((flag) => typeof now.flags[flag] !== 'boolean')).toEqual([]);
    expect(flood(now, { map: 'highMeadow', cell: { x: 10, y: 12 } }).has('tallow')).toBe(true);
    // And all of it is still there for them.
    expect(flood(now, TALLOW).has('firstGlass')).toBe(true);
  });
});

describe('the voice', () => {
  it('only ever says the end of what you have said', () => {
    const wall = { x: 0, y: 5 };
    expect(tileAt('echoCave', wall, atTheGate().flags)).toBe('^');
    for (const language of EVERY_LANGUAGE) {
      setLanguage(language);
      const { options } = examine('echoCave', wall, atTheGate())!.choice!;
      expect(options.length).toBeGreaterThan(3);
      for (const { label, detail, lines } of options.slice(0, -1)) {
        const [answer] = lines;
        expect(answer!.startsWith('… '), label).toBe(true);
        expect(`${label}`.toLowerCase().endsWith(answer!.slice(2).toLowerCase()), `${label} / ${answer}`).toBe(true);
        expect(answer!.length - 2).toBeLessThan(label.length);
        expect(Math.max(label.length, detail.length), label).toBeLessThanOrEqual(40);
      }
      expect(options.at(-1)!.lines[0]).toMatch(/^\(/);
    }
  });
});

describe('the glass', () => {
  // The two further down turn everything by a quarter. They are in below.test.ts.
  const rooms: MapId[] = ['firstGlass', 'secondGlass'];
  const startOf = (map: MapId): Cell => (map === 'firstGlass' ? doorTo('echoCave', map) : doorTo('firstGlass', map)).arrive;

  it('has a way for both of you to stand on a mark at once, and it isn’t the obvious one', () => {
    const lengths = rooms.map((map) => {
      const solution = solve(trailIn(map, atTheGate()), startOf(map), (cell, trail) => metAt(trail, cell) !== undefined)!;
      expect(solution, map).toBeDefined();
      // Almost everything you do can be undone. In the few places where it can't, there is still the door behind you.
      expect(solution.lost, map).toBeLessThan(map === 'firstGlass' ? 0.001 : 0.02);
      return solution.path.length;
    });
    // The first one is there to be understood. The second one is there to be solved.
    expect(lengths[0]).toBeGreaterThan(9);
    expect(lengths[1]).toBeGreaterThan(lengths[0]! + 6);
  });

  it('can’t be done by anybody who never uses a wall', () => {
    for (const map of rooms) {
      const { turn, start } = GLASSES[map]!;
      const [mine, theirs] = [startOf(map), start];
      const marks = OBSTACLES.filter((one) => one.map === map && one.kind === 'mark').map(({ cell }) => cell);
      expect(marks).toHaveLength(2);
      // If nothing ever stopped you, you would always be exactly as far from the door as your reflection is from its own.
      const [m, n] = DIRECTIONS.includes('up') && turn('left') === 'right' ? [marks.find(({ x }) => x < 7)!, marks.find(({ x }) => x > 7)!] : [marks.find(({ y }) => y > 6)!, marks.find(({ y }) => y < 6)!];
      const [dx, dy] = [m.x - mine.x, m.y - mine.y];
      const flip = turn('left') === 'right' ? { x: -dx, y: dy } : { x: dx, y: -dy };
      expect(key({ x: theirs.x + flip.x, y: theirs.y + flip.y }), map).not.toBe(key(n));
    }
  });

  it('keeps the two of you apart, and nobody falls in on your side', () => {
    for (const map of rooms) {
      const trail = trailIn(map, atTheGate());
      const mine = rummage(trail, startOf(map));
      expect(mine.has(key(GLASSES[map]!.start)), map).toBe(false);
      for (const { cell } of OBSTACLES.filter((one) => one.map === map && one.kind === 'pit')) {
        expect(DIRECTIONS.some((dir) => mine.has(key(neighbour(cell, dir)))), key(cell)).toBe(false);
      }
    }
    const falls = (map: MapId) => OBSTACLES.filter((one) => one.map === map && one.kind === 'pit').length;
    expect([falls('firstGlass'), falls('secondGlass')]).toEqual([0, 5]);
  });

  it('does the same as you, the other way round, and doesn’t look where it is going', () => {
    const session = atTheGate();
    const trail = trailIn('firstGlass', session);
    const field = fieldOf(trail);
    expect(stepOf(field, { x: 3, y: 7 }, 'left')).toMatchObject({ kind: 'walk', to: { x: 2, y: 7 }, double: { to: { x: 12, y: 7 }, falls: false } });
    // Into a hole, with its head held high.
    const below = fieldOf({ ...trailIn('secondGlass', session), board: { ...freshBoard(), double: { x: 3, y: 1 } } });
    expect(stepOf(below, { x: 5, y: 11 }, 'up')).toMatchObject({ kind: 'walk', double: { to: { x: 3, y: 2 }, falls: true } });
    // If you can't go anywhere, neither can it.
    expect(stepOf(field, { x: 3, y: 7 }, 'down').kind).toBe('blocked');
    expect(stepOf(field, { x: 6, y: 7 }, 'right')).toEqual({ kind: 'blocked', why: 'glass' });
  });

  it('is gone as soon as you have met, and leaves you a way to the door', () => {
    for (const map of rooms) {
      const { start, until } = GLASSES[map]!;
      const after = atTheGate(until);
      expect(doubleOn({ map, flags: after.flags, board: freshBoard() })).toBeUndefined();
      expect(rummage(trailIn(map, after), startOf(map)).has(key(start)), map).toBe(true);
      expect(DIRECTIONS.some((dir) => exitAt(map, neighbour(start, dir), after.flags)), map).toBe(true);
    }
  });
});

describe('the pool', () => {
  it('gives you exactly what you brought, one level behind', () => {
    const { party } = atTheGate();
    const double = teamOf('narcissus', party);
    expect(double.map(({ species, level }) => [species, level])).toEqual(party.map(({ species, level }) => [species, level - 1]));
    double.forEach((c, i) => expect(c.moves).toEqual(party[i]!.moves));
    // Your own friends are not the ones that get hurt.
    expect(double.some((c) => party.includes(c))).toBe(false);
    // A fair fight, and a little more than that, because it has never been outside.
    const { winRate } = simulateTeams(party, double, { foe: challenger('narcissus').foe }, 80);
    expect(winRate).toBeGreaterThan(0.45);
  });

  it('can also be had for a pebble, and then there is no prize', () => {
    for (const language of EVERY_LANGUAGE) {
      setLanguage(language);
      const { options } = talkTo('narcissus', atTheGate()).choice!;
      expect(options.map(({ sets, then }) => sets ?? then)).toEqual(['duel', 'pebbleThrown', undefined]);
      expect(options[0]!.detail).toContain('13');
    }
    const door = doorTo('pool', 'highMeadow').at;
    expect(whereIs('narcissus', atTheGate())!.cell).toEqual({ x: door.x, y: door.y + 1 });
    for (const way of ['pebbleThrown', 'beatNarcissus'] as const) expect(whereIs('narcissus', atTheGate(way))!.cell.y, way).toBe(4);
  });
});

it('has something to find in every room under the mountain, and all of it can be picked up', () => {
  const after = atTheGate('firstGlassDone', 'secondGlassDone', 'pebbleThrown', 'highSeen', 'knowsFerry');
  after.party.push(createCreature('dripphin', 14));
  const reach = flood(after, TALLOW);
  for (const map of [...GLASS, 'echoCave'] as MapId[]) {
    const here = TREASURES.filter((treasure) => treasure.map === map);
    expect(here.length, map).toBeGreaterThan(0);
    for (const { cell } of here) expect(reach.get(map)?.has(key(cell)), `${map}:${key(cell)}`).toBe(true);
  }
});
