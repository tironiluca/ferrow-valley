import { afterEach, describe, expect, it } from 'vitest';
import { stepOf } from '../src/core/field.ts';
import { createCreature } from '../src/core/formulas.ts';
import { simulateTeams } from '../src/core/simulate.ts';
import { teamOf } from '../src/core/team.ts';
import { DIRECTIONS, neighbour, type Cell } from '../src/core/world.ts';
import { arrivalsAt } from '../src/data/arrivals.ts';
import { challenger } from '../src/data/challengers.ts';
import { examine } from '../src/data/finds.ts';
import { exitAt, MAPS, tileAt } from '../src/data/map.ts';
import { AT_FIRST, MILL, runsDown, WORKS } from '../src/data/mill.ts';
import { fieldOf, freshBoard, OBSTACLES, obstaclesOn, waterIn, type Trail } from '../src/data/obstacles.ts';
import { FLAGS, objective, type Flag } from '../src/data/story.ts';
import { talkTo } from '../src/data/talks.ts';
import { TREASURES } from '../src/data/treasures.ts';
import { whereIs } from '../src/data/whereabouts.ts';
import { migrate, newSession, type Session } from '../src/state.ts';
import { LANGUAGES, setLanguage, t, type Language } from '../src/text/index.ts';
import { crowded, flood, key, rummage, solve } from './explore.ts';

/** One river, three channels. */

afterEach(() => setLanguage('en'));

const EVERY_LANGUAGE = Object.keys(LANGUAGES) as Language[];
/** Home again, with a wet floor. */
const backHome = (...more: Flag[]): Session => {
  const session = newSession();
  for (const flag of FLAGS.slice(0, FLAGS.indexOf('homeAgain') + 1)) session.flags[flag] = true;
  session.flags.beatTobin = session.flags.beatTollwether = true;
  for (const flag of more) session.flags[flag] = true;
  session.party = [createCreature('lancelynx', 20), createCreature('wickit', 19), createCreature('gableback', 19), createCreature('weirwolf', 19)];
  return session;
};
const DOOR = MAPS.village.exits.find(({ to }) => to === 'mill')!;
const START = DOOR.arrive;
const DRAIN = OBSTACLES.find(({ map, kind, number }) => map === 'mill' && kind === 'lever' && number === 0)!.cell;
const under = (s: Session): Trail => ({ map: 'mill', flags: s.flags, party: s.party, opened: [], board: freshBoard() });
const nextTo = (cell: Cell) => (at: Cell) => DIRECTIONS.some((dir) => key(neighbour(at, dir)) === key(cell));

describe('under the mill', () => {
  it('takes five levers, and there is no quicker way', () => {
    const solution = solve(under(backHome('millAsked')), START, nextTo(DRAIN))!;
    expect(solution).toBeDefined();
    expect([...solution.path].filter((letter) => letter === '*')).toHaveLength(5);
    expect(solution.path.length).toBeGreaterThan(40);
    // And you can't get stuck. The river has to be somewhere, so there is always something you can do about it.
    expect(solution.lost).toBe(0);
  });

  it('can’t be jumped, swum or cut by anybody', () => {
    const session = backHome('millAsked', 'knowsLeap', 'knowsFerry', 'knowsBoulder', 'knowsKnot');
    session.party = (['tickadee', 'dripphin', 'potmole', 'wickit'] as const).map((id) => createCreature(id, 20));
    const [plain, wonderful] = [backHome('millAsked'), session].map((s) => solve(under(s), START, nextTo(DRAIN))!.path.length);
    expect(wonderful).toBe(plain);
  });

  it('lets you walk out from wherever you have got to', () => {
    // Every lever moves the river and nothing else, so what counts is that the way in is still a way out in every state you can reach.
    const session = backHome('millAsked');
    const everywhere = rummage(under(session), START);
    for (const place of everywhere) {
      const [x, y] = place.split(',').map(Number);
      expect(tileAt('mill', { x: x!, y: y! }, session.flags), place).toBe('_');
    }
    const door = MAPS.mill.exits[0]!;
    expect(door.to).toBe('village');
    expect(nextTo(door.at)(START)).toBe(true);
    expect(exitAt('village', DOOR.at, backHome().flags)).toBeUndefined();
    expect(exitAt('village', DOOR.at, session.flags)).toBeDefined();
  });

  it('has the river in one place at a time', () => {
    const trail = under(backHome('millAsked'));
    expect(waterIn(trail)).toBe(AT_FIRST);
    for (const full of [1, 2, 3]) {
      const field = fieldOf({ ...trail, board: { ...freshBoard(), full } });
      for (const { kind, number, cell } of obstaclesOn('mill', trail)) {
        if (kind === 'race') expect(field.ground(cell), key(cell)).toBe(number === full ? 'race' : 'land');
        if (kind === 'raft') expect(field.ground(cell), key(cell)).toBe(number === full ? 'land' : 'low');
      }
    }
    // A lever that has nothing to do says so.
    const lever = (n: number) => obstaclesOn('mill', trail).find(({ kind, number }) => kind === 'lever' && number === n)!.cell;
    const at = (n: number) => stepOf(fieldOf(trail), neighbour(lever(n), 'right'), 'left');
    expect(at(1)).toEqual({ kind: 'blocked', why: 'lever' });
    expect(at(2)).toEqual({ kind: 'pull', at: lever(2) });
  });

  it('is a dry cellar afterwards, and you can get at all of it', () => {
    const session = backHome('millAsked', 'millDrained', 'beatCharybdis');
    const field = crowded(session, 'mill');
    for (const { kind, cell } of obstaclesOn('mill', session)) if (kind === 'race' || kind === 'raft') expect(field.ground(cell), key(cell)).toBe('land');
    const reach = flood(session).get('mill')!;
    const here = TREASURES.filter(({ map }) => map === 'mill');
    for (const { cell } of here) expect(reach.has(key(cell)), key(cell)).toBe(true);
    // The trumpet can be had while it is still any use.
    const trumpet = here.find(({ items }) => items?.trumpet)!;
    expect(solve(under(backHome('millAsked')), START, (cell) => key(cell) === key(trumpet.cell))).toBeDefined();
  });

  it('is drawn with every row as long as the others, and only letters that mean something', () => {
    expect(new Set(MILL.map((row) => row.length)).size).toBe(1);
    expect([...new Set(MILL.join(''))].filter((letter) => !(letter in WORKS) && !'WV_x?'.includes(letter))).toEqual([]);
    // Water goes under a wall on both sides, or it would be a puddle.
    MILL.forEach((row, y) => [...row].forEach((letter, x) => {
      if (!/[123abc]/.test(letter)) return;
      const sides = runsDown({ x, y }) ? [MILL[y - 1]![x]!, MILL[y + 1]![x]!] : [row[x - 1]!, row[x + 1]!];
      expect(sides.every((side) => '+WV'.includes(side)), `${x},${y}`).toBe(true);
    }));
  });
});

describe('somebody in front of the drain', () => {
  it('moves for a duel or for a fright, and until then there is no way round', () => {
    const session = backHome('millAsked');
    const pull = (s: Session) => DIRECTIONS.some((dir) => { const at = neighbour(DRAIN, dir); return tileAt('mill', at, s.flags) === '_' && crowded(s, 'mill').isFree(at); });
    expect(pull(session)).toBe(false);
    for (const flag of ['hiccupsGone', 'beatCharybdis'] as const) {
      const now = backHome('millAsked', flag);
      expect(pull(now), flag).toBe(true);
      // And doesn't stand in the only doorway afterwards.
      const { cell } = whereIs('charybdis', now)!;
      expect(MILL[cell.y]![cell.x + 1]).toBe('_');
      expect('123abc'.includes(MILL[cell.y]![cell.x - 1]!)).toBe(false);
    }
  });

  it('takes the trumpet if you have one, and is polite about it if you don’t', () => {
    for (const language of EVERY_LANGUAGE) {
      setLanguage(language);
      const options = (trumpet: number) => { const s = backHome('millAsked'); s.items.trumpet = trumpet; return talkTo('charybdis', s).choice!.options; };
      expect(options(1)[1]).toMatchObject({ sets: 'hiccupsGone', costs: { trumpet: 1 } });
      expect(options(0)[1]!.sets).toBeUndefined();
      expect(options(0)[1]!.lines[0]).toMatch(/^\(/);
    }
  });

  it('is a fair fight for whoever has just met the Tollwether', () => {
    const { party } = backHome();
    const { winRate } = simulateTeams(party, teamOf('charybdis', party), { foe: challenger('charybdis').foe }, 60);
    expect(winRate).toBeGreaterThan(0.6);
  });
});

describe('what it has to do with the rug', () => {
  it('gurgles first, and goes clonk later', () => {
    const [before, after] = [backHome(), backHome('millAsked', 'millDrained')];
    expect(tileAt('guild', { x: 3, y: 3 }, before.flags)).toBe('R');
    expect(arrivalsAt('guild', before).flatMap(({ lines }) => lines?.('guild') ?? [])).toEqual(t().mill.gurgle);
    expect(examine('guild', { x: 4, y: 3 }, before)!.choice).toBeUndefined();
    const corner = [0, 1, 2, 3, 4, 5, 6, 7, 8].flatMap((x) => [0, 1, 2, 3, 4, 5, 6].map((y) => ({ x, y }))).find((cell) => tileAt('guild', cell, after.flags) === 'K')!;
    expect(examine('guild', corner, after)!.choice!.options[0]!.sets).toBe('cellarOpen');
  });

  it('always tells you what to do next, and whom to ask', () => {
    expect(objective(backHome()).npc).toBe('odda');
    expect(talkTo('odda', backHome()).sets).toBe('millAsked');
    expect(objective(backHome('millAsked')).at?.map).toBe('mill');
    expect(talkTo('odda', backHome('millAsked')).lines).toEqual(t().mill.odda.waiting);
    expect(objective(backHome('millAsked', 'millDrained')).at?.map).toBe('guild');
    expect(talkTo('odda', backHome('millAsked', 'millDrained')).lines).toEqual(t().mill.odda.dry);
  });

  it('leaves the stairs open for whoever was down there before the mill was', () => {
    const old = { ...backHome('cellarOpen', 'josperTold', 'catLeft'), version: 17 } as unknown as { flags: Record<string, boolean> };
    for (const flag of ['millAsked', 'hiccupsGone', 'millDrained', 'beatCharybdis']) delete old.flags[flag];
    const now = migrate(old)!;
    expect(now.flags).toMatchObject({ millAsked: true, millDrained: false, cellarOpen: true });
    const reach = flood(now);
    expect([reach.has('cellar'), reach.has('mill')]).toEqual([true, true]);
    expect(objective(now).at?.map).not.toBe('mill');
    // Nobody hears a rug gurgle that isn't there any more.
    expect(arrivalsAt('guild', now).flatMap(({ lines }) => lines?.('guild') ?? [])).not.toEqual(t().mill.gurgle);
  });
});
