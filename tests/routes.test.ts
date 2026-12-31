import { afterEach, describe, expect, it } from 'vitest';
import { freshBoard } from '../src/core/field.ts';
import { createCreature } from '../src/core/formulas.ts';
import { glowOf } from '../src/core/team.ts';
import { arrivalsAt } from '../src/data/arrivals.ts';
import { exitAt, lampId, lampsOf, MAPS, START, type Exit, type MapId } from '../src/data/map.ts';
import { asOneDoor, HUBS, waysBack, type Refusal, type Way } from '../src/data/routes.ts';
import { FLAGS, type Flag } from '../src/data/story.ts';
import { goTo, newSession, type Session } from '../src/state.ts';
import { LANGUAGES, setLanguage, t, type Language } from '../src/text/index.ts';
import { cellOf, crowded, flood, openedBy } from './explore.ts';

/** A finger on the map may save you the walk. It may never save you anything else. */

type Hub = (typeof HUBS)[number];
const ALL = Object.keys(MAPS) as MapId[];
const ROAD = lampsOf('road').map((cell) => lampId('road', cell));
/** Where you come in, the first time. */
const DOORSTEP: Readonly<Record<Hub, readonly [from: MapId, to: MapId]>> = { village: ['guild', 'village'], further: ['commons', 'further'], tallow: ['road', 'tallow'], highMeadow: ['echoCave', 'highMeadow'] };
const doorstep = (hub: Hub) => MAPS[DOORSTEP[hub][0]].exits.find(({ to }) => to === hub)!.arrive;

/** FLAGS keeps all duels together at the end. Two of them are part of the story, so here they are where they happen. */
const STORY: readonly Flag[] = FLAGS.filter((flag) => flag !== 'beatTobin' && flag !== 'beatTollwether').flatMap((flag): Flag[] =>
  flag === 'sootkitAsked' ? ['beatTobin', flag] : flag === 'laboursSeen' ? ['beatTollwether', flag] : [flag]);
/** Somebody who has been everywhere that the story has taken them, has lit the road, and has somebody who shines. */
function at(hub: MapId, flags: readonly Flag[], cell = doorstep(hub as Hub)): Session {
  const s = newSession();
  for (const flag of flags) s.flags[flag] = true;
  s.opened = openedBy(s.flags);
  s.lamps = [...ROAD];
  s.party = [createCreature('wickit', 20)];
  const been: readonly (readonly [MapId, boolean])[] = [
    ['village', s.flags.steppedOut], ['commons', s.flags.furtherSeen], ['further', s.flags.furtherSeen], ['road', s.flags.roadSeen], ['tallow', s.flags.inTallow], ['echoCave', s.flags.echoSeen], ['highMeadow', s.flags.highSeen],
    ['waterfall', s.flags.laboursSeen], ['gorge', s.flags.gorgeSeen], ['icefall', s.flags.gorgeCrossed], ['dam', s.flags.damSeen],
  ];
  s.visited = ['guild', ...been.filter(([, yes]) => yes).map(([map]) => map)];
  goTo(s, hub, cell);
  return s;
}
const until = (last: Flag) => STORY.slice(0, STORY.indexOf(last) + 1);
const wayTo = (s: Session, hub: Hub): Way | undefined => waysBack(s).get(hub);
const why = (s: Session, hub: Hub): Refusal | 'open' | undefined => { const way = wayTo(s, hub); return way && (way.open ? 'open' : way.why); };
/** Hubs that you could be standing in after this flag. */
const reached = (last: Flag): Hub[] => HUBS.filter((hub) => at('village', until(last)).visited.includes(hub));

/** Goes through every door by hand. Everything that would have happened on the way, and where you end up. */
function onYourOwnTwoFeet(s: Session, doors: readonly Exit[]) {
  const walker: Session = structuredClone(s);
  const missed: string[] = [];
  doors.forEach((door, i) => {
    // It is a real door, it is on this map, and it is open.
    expect(exitAt(walker.map, door.at, walker.flags), `${walker.map} to ${door.to}`).toBe(door);
    const events = arrivalsAt(door.to, walker);
    if (i < doors.length - 1) for (const event of events) if (!arrivalsAt(doors.at(-1)!.to, s).includes(event)) missed.push(`${door.to}: ${event.sets ?? event.then ?? 'lines'}`);
    goTo(walker, door.to, door.arrive);
    if (door.rest) walker.rest = { map: door.rest.map, cell: { ...door.rest.cell } };
  });
  return { walker, missed };
}

afterEach(() => setLanguage('en'));

describe('every way back, after everything that can happen', () => {
  // Once for the whole file: this is what takes the time.
  const all = STORY.flatMap((flag) => reached(flag).flatMap((from) => {
    const s = at(from, until(flag));
    return [...waysBack(s)].map(([to, way]) => ({ flag, from, to: to as Hub, way, s }));
  }));
  const open = all.flatMap(({ way, ...rest }) => (way.open ? [{ ...rest, doors: way.doors }] : []));

  it('is one that you could walk, through real doors, and ends where the walk does', () => {
    expect(open.length).toBeGreaterThan(300);
    for (const { s, to, doors } of open) {
      const { walker } = onYourOwnTwoFeet(s, doors);
      const short = structuredClone(s);
      const door = asOneDoor(doors);
      goTo(short, door.to, door.arrive);
      if (door.rest) short.rest = { map: door.rest.map, cell: { ...door.rest.cell } };
      expect(short.map).toBe(to);
      // The same place, the same pillow, and nothing remembered that hasn't been seen.
      expect(short).toEqual(walker);
    }
  });

  it('never saves you anything but the walk', () => {
    for (const { s, flag, from, to, doors } of open) {
      expect(onYourOwnTwoFeet(s, doors).missed, `${from} to ${to} after ${flag}`).toEqual([]);
      // A chapter, a goodbye or a scene begins with you walking into it.
      expect(arrivalsAt(to, s).some(({ card, farewell, then }) => card || farewell || then), `${from} to ${to} after ${flag}`).toBe(false);
      for (const { to: map } of doors) expect(s.visited).toContain(map);
    }
  });

  it('leaves nobody stranded: from there you can walk back to where you were', () => {
    const checked = new Set<string>();
    for (const { s, from, to, doors } of open) {
      const name = `${from} ${to} ${Object.values(s.flags).filter(Boolean).length > 60}`;
      if (checked.has(name)) continue;
      checked.add(name);
      expect(flood(s, { map: to, cell: doors.at(-1)!.arrive }).has(from), name).toBe(true);
    }
    expect(checked.size).toBeGreaterThan(8);
  });

  it('opens sooner or later, in both directions', () => {
    for (const from of HUBS) for (const to of HUBS) if (from !== to) expect(open.some((one) => one.from === from && one.to === to), `${from} to ${to}`).toBe(true);
  });
});

describe('the ones that you can’t take', () => {
  /** The end of chapter three, before you have been home. */
  const late = until('laboursSeen');

  it('are never offered before you have been there, and never to where you are', () => {
    const young = newSession();
    young.flags.introSeen = true;
    goTo(young, 'village', doorstep('village'));
    expect(waysBack(young).size).toBe(0);
    const s = at('tallow', late);
    expect(waysBack(s).has('tallow')).toBe(false);
    s.visited = s.visited.filter((map) => map !== 'echoCave');
    expect(why(s, 'highMeadow')).toBe('way');
  });

  it('wait for every lamp on the road', () => {
    expect(why(at('village', late), 'tallow')).toBe('open');
    for (const lamp of ROAD) {
      const s = at('village', late);
      s.lamps = ROAD.filter((one) => one !== lamp);
      expect(why(s, 'tallow'), lamp).toBe('lamps');
      // But they have nothing to do with the other side of the valley.
      expect(why(s, 'further'), lamp).toBe('open');
    }
  });

  it('still need somebody who shines, for the bits in between', () => {
    const s = at('village', late);
    s.party = [createCreature('potmole', 20)];
    expect(glowOf(s.party)).toBe(0);
    expect(why(s, 'tallow')).toBe('glow');
    expect(why(s, 'further')).toBe('open');
  });

  it('don’t go through brambles, boulders or anybody', () => {
    const s = at('village', late);
    s.opened = [];
    expect(why(s, 'further')).toBe('way');
    expect(why(s, 'tallow')).toBe('way');
  });

  it('don’t start indoors, downstairs, on the ice, or with something half finished', () => {
    const everything = [...STORY];
    for (const map of ALL) {
      const { indoor, below, whole } = MAPS[map];
      if (!indoor && !below && !whole) continue;
      const s = at('village', everything);
      goTo(s, map, map === START.map ? START.cell : MAPS[map].exits[0]!.arrive);
      for (const [hub, way] of waysBack(s)) expect(way, `${map} to ${hub}`).toEqual({ open: false, why: 'start' });
    }
    const s = at('village', late);
    s.board = { ...freshBoard(), filled: ['3,3'] };
    expect(why(s, 'further')).toBe('start');
  });

  it('let a chapter begin on foot', () => {
    // Everything on the mountain is done, and you haven’t been home yet.
    const s = at('highMeadow', late);
    expect(s.flags.beatTollwether && !s.flags.homeAgain).toBe(true);
    expect(why(s, 'village')).toBe('news');
    expect(why(s, 'further')).toBe('news');
    expect(why(s, 'tallow')).toBe('open');
  });

  it('have a reason that you can read, in both languages', () => {
    const reasons: Refusal[] = ['start', 'way', 'news', 'lamps', 'glow'];
    for (const language of Object.keys(LANGUAGES) as Language[]) {
      setLanguage(language);
      expect(Object.keys(t().atlas.refusals).sort()).toEqual([...reasons].sort());
      expect(new Set(Object.values(t().atlas.refusals)).size).toBe(reasons.length);
    }
  });
});

describe('from the middle of a place', () => {
  it('it only matters that you can get to the door', () => {
    const s = at('highMeadow', until('laboursSeen'));
    const field = crowded(s, 'highMeadow');
    const far = [...flood(s, { map: 'highMeadow', cell: s.cell }).get('highMeadow')!].map(cellOf).filter((cell) => field.ground(cell) === 'land' && field.isFree(cell) && !field.thing(cell));
    expect(far.length).toBeGreaterThan(100);
    for (const cell of far.filter((_, i) => i % 40 === 0)) {
      goTo(s, 'highMeadow', cell);
      expect(why(s, 'tallow'), `${cell.x},${cell.y}`).toBe('open');
    }
  });
});
