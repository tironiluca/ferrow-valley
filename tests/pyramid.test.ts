import { afterEach, describe, expect, it } from 'vitest';
import { inscription, NUMBERS } from '../src/art/temple.ts';
import { stepOf } from '../src/core/field.ts';
import { DIRECTIONS, neighbour, type Cell } from '../src/core/world.ts';
import { arrivalsAt } from '../src/data/arrivals.ts';
import { examine } from '../src/data/finds.ts';
import { AWAKE, COUNTS, ENDS } from '../src/data/houses.ts';
import { BEAST_IDS, solved } from '../src/data/legends.ts';
import { KEEPERS, won } from '../src/data/challengers.ts';
import { SPECIES } from '../src/data/creatures.ts';
import { exitAt, habitatAt, MAPS, tileAt, type MapId } from '../src/data/map.ts';
import { entryAt, fieldOf, freshBoard, numberAt, OBSTACLES, type Trail } from '../src/data/obstacles.ts';
import { riddleOf } from '../src/data/riddles.ts';
import { FLAGS, isAwake } from '../src/data/story.ts';
import { talkTo } from '../src/data/talks.ts';
import { TREASURES } from '../src/data/treasures.ts';
import { whereIs } from '../src/data/whereabouts.ts';
import { newSession, type Session } from '../src/state.ts';
import { LANGUAGES, setLanguage, t, type Language } from '../src/text/index.ts';
import { crowded, EVERY_LOCK, flood, key, PYRAMID, rummage, solve, teach, SEVENTH } from './explore.ts';

/** In at the bottom, out at the top, and nobody stays in there for good. */

afterEach(() => setLanguage('en'));

const EVERY_LANGUAGE = Object.keys(LANGUAGES) as Language[];
const KEEPS = KEEPERS.map(won) as string[];
const INSIDE = ['lordsGreeted', 'darkCrossed', 'jaguarFed', 'roofSeen', 'beatJaguar'];
/** The first day of spring, with friends who can do everything. */
const spring = (...more: string[]): Session => {
  const session = teach(newSession());
  for (const flag of FLAGS) session.flags[flag] = more.includes(flag) || !(INSIDE.includes(flag) || KEEPS.includes(flag) || SEVENTH.includes(flag) || /^(joined|solved)/.test(flag));
  session.flags.catLeft = false;
  session.opened = [...EVERY_LOCK];
  return session;
};
const trailIn = (map: MapId, { flags, party }: Session): Trail => ({ map, flags, party, opened: [], board: freshBoard() });
const doorTo = (from: MapId, to: MapId) => MAPS[from].exits.find((exit) => exit.to === to)!;

describe('the pyramid', () => {
  it('has been shut for as long as anybody can remember, and opens on the first day of spring', () => {
    const winter = spring();
    winter.flags.damMended = false;
    expect(flood(winter).has('lords')).toBe(false);
    expect(flood(spring()).has('lords')).toBe(true);
  });

  it('opens one door after the other, from the bottom to the top', () => {
    const known = (...more: string[]) => PYRAMID.filter((map) => flood(spring(...more)).has(map));
    expect(known()).toEqual(['lords']);
    // The river is not something you walk through, so this is as far as anybody gets without pushing.
    expect(known('lordsGreeted')).toEqual(['lords', 'counting', 'darkHouse']);
    expect(known('lordsGreeted', 'darkCrossed')).toEqual(['lords', 'counting', 'darkHouse', 'jaguars']);
    for (const way of ['jaguarFed', 'beatJaguar']) expect(known('lordsGreeted', 'darkCrossed', way), way).toEqual(PYRAMID);
    // Once you have been up there you take the lift.
    expect(known('lordsGreeted', 'roofSeen')).toContain('roof');
    expect(flood(spring()).has('roof')).toBe(false);
  });

  it('can be left again from every room, whatever you have done in there', () => {
    const home = (s: Session, map: MapId, cell: Cell) => flood(s, { map, cell }).has('further');
    expect(home(spring('lordsGreeted'), 'counting', doorTo('lords', 'counting').arrive)).toBe(true);
    expect(home(spring('lordsGreeted'), 'darkHouse', doorTo('counting', 'darkHouse').arrive)).toBe(true);
    // On the far side of two rivers, with nobody who can jump: that is what the planks are for.
    const tired = spring('lordsGreeted', 'darkCrossed');
    tired.party = tired.party.slice(0, 1);
    expect(home(tired, 'jaguars', doorTo('darkHouse', 'jaguars').arrive)).toBe(true);
    expect(home(spring('lordsGreeted', 'darkCrossed', 'jaguarFed', 'roofSeen'), 'roof', doorTo('jaguars', 'roof').arrive)).toBe(true);
    expect(arrivalsAt('jaguars', spring('lordsGreeted')).map(({ sets }) => sets)).toContain('darkCrossed');
    expect(arrivalsAt('roof', spring('lordsGreeted', 'darkCrossed')).map(({ sets }) => sets)).toContain('roofSeen');
  });

  it('has something in every room, and all of it can be picked up', () => {
    const session = spring('lordsGreeted', 'darkCrossed', 'jaguarFed', 'roofSeen');
    const reach = flood(session);
    for (const map of PYRAMID) expect(TREASURES.some((treasure) => treasure.map === map), map).toBe(true);
    for (const crossed of [false, true]) {
      const inTheDark = rummage(trailIn('darkHouse', spring('lordsGreeted', ...(crossed ? ['darkCrossed'] : []))), doorTo('counting', 'darkHouse').arrive);
      for (const { map, cell } of TREASURES) if (map === 'darkHouse') expect(inTheDark.has(key(cell)), `${key(cell)}, ${crossed}`).toBe(true);
    }
    for (const { map, cell } of TREASURES) if (PYRAMID.includes(map) && map !== 'darkHouse') expect(reach.get(map)?.has(key(cell)), `${map}:${key(cell)}`).toBe(true);
  });
});

describe('the six lords', () => {
  const lords = MAPS.lords.tiles.flatMap((row, y) => [...row].flatMap((tile, x) => (tile === 'g' ? [{ x, y }] : [])));

  it('are five pieces of wood and one who is trying not to laugh', () => {
    for (const language of EVERY_LANGUAGE) {
      setLanguage(language);
      expect(lords).toHaveLength(6);
      expect(new Set(lords.map((cell) => examine('lords', cell, spring())!.lines[0])).size).toBe(6);
      const opens = lords.filter((cell) => examine('lords', cell, spring())!.choice!.options.some((option) => option.sets === 'lordsGreeted'));
      expect(opens).toEqual([AWAKE]);
      // Afterwards everybody is just furniture.
      for (const cell of lords) expect(examine('lords', cell, spring('lordsGreeted'))!.choice, key(cell)).toBeUndefined();
    }
  });

  it('keep the door shut until then', () => {
    expect(exitAt('lords', { x: 5, y: 0 }, spring().flags)).toBeUndefined();
    expect(exitAt('lords', { x: 5, y: 0 }, spring('lordsGreeted').flags)?.to).toBe('counting');
  });
});

describe('the counting floor', () => {
  const session = spring('lordsGreeted');
  const field = fieldOf(trailIn('counting', session));
  const plates = OBSTACLES.filter(({ kind }) => kind === 'plate');

  it('can be walked in order, in both directions, and in no other way', () => {
    for (const { x: left, y: top, rows } of COUNTS) {
      const [first, last] = [Math.min(...rows.flat()), Math.max(...rows.flat())];
      for (const [from, to, y] of [[first, last, top + rows.length], [last, first, top - 1]] as const) {
        // Breadth first, over the plates only. Every step has to be one number away from the last one.
        let edge: Cell[] = rows[0]!.map((_, i) => ({ x: left + i, y })).filter((cell) => tileAt('counting', cell, session.flags) === '_');
        const seen = new Set<string>();
        let steps = 0;
        const numbers: number[] = [];
        const isOver = (cell: Cell) => numberAt('counting', cell) === to && DIRECTIONS.some((dir) => stepOf(field, cell, dir).kind === 'walk' && numberAt('counting', neighbour(cell, dir)) === undefined);
        while (edge.length && !edge.some(isOver)) {
          edge = edge.flatMap((cell) => DIRECTIONS.flatMap((dir) => {
            const step = stepOf(field, cell, dir);
            if (step.kind !== 'walk' || step.falls || seen.has(key(step.to)) || numberAt('counting', step.to) === undefined) return [];
            seen.add(key(step.to));
            return [step.to];
          }));
          steps++;
          numbers.push(...edge.map((cell) => numberAt('counting', cell)!));
        }
        expect(edge.length, `${from} to ${to}`).toBeGreaterThan(0);
        expect(steps).toBe(Math.abs(to - from) + 1);
        expect(new Set(numbers).size).toBe(Math.abs(to - from) + 1);
      }
    }
  });

  it('drops everybody who is sure about something else, and tells them where they went wrong', () => {
    const [start] = [doorTo('lords', 'counting').arrive];
    const wrong = plates.filter(({ cell, number }) => cell.y === 12 && !ENDS.has(number!));
    expect(wrong.length).toBeGreaterThan(3);
    for (const { cell } of wrong) expect(stepOf(field, { x: cell.x, y: 13 }, 'up'), key(cell)).toMatchObject({ kind: 'walk', to: cell, falls: true });
    expect(entryAt('counting', { x: 4, y: 8 }, start)).toEqual({ x: 4, y: 8 });
    expect(entryAt('counting', { x: 4, y: 11 }, start)).toEqual(start);
    for (const language of EVERY_LANGUAGE) {
      setLanguage(language);
      expect(t().pyramid.counting.again(4, 6)).toMatch(/4.*6|6.*4/);
    }
  });

  it('explains the signs at the bottom, and the twenty only when you get there', () => {
    const { stones } = t().pyramid.counting;
    expect([{ x: 7, y: 13 }, { x: 1, y: 8 }].map((cell) => examine('counting', cell, session)!.lines)).toEqual(stones);
  });

  it('has a sign for every number on it, and no two that look the same', () => {
    expect([...new Set(plates.map(({ number }) => number!))].sort((a, b) => a - b)).toEqual([...NUMBERS]);
    const signs = NUMBERS.map((n) => Array.from({ length: 24 * 24 }, (_, i) => (inscription(n, (i % 24) - 11.5, Math.floor(i / 24) - 11.5) ? '#' : '.')).join(''));
    expect(new Set(signs).size).toBe(NUMBERS.length);
    for (const sign of signs) expect([...sign].filter((c) => c === '#').length).toBeGreaterThan(12);
    // They have to fit on the plate.
    for (const n of NUMBERS) for (let i = -16; i <= 16; i++) for (const edge of [-14, 14]) expect([inscription(n, i, edge), inscription(n, edge, i)], `${n}`).toEqual([false, false]);
  });
});

describe('the house of darkness', () => {
  const start = doorTo('counting', 'darkHouse').arrive;
  const isOut = (cell: Cell) => key(cell) === '7,1';
  const guests = spring('lordsGreeted');

  it('takes somebody who pushes and somebody who jumps, and a while', () => {
    const solution = solve(trailIn('darkHouse', guests), start, isOut)!;
    expect(solution.path).toMatch(/[A-Z]/);
    expect(solution.path).toMatch(/!/);
    expect(solution.path.length).toBeGreaterThan(25);
    expect(solution.lost).toBeLessThan(0.5);
    // Nobody swims in here.
    expect(solution.path).not.toContain('~');
  });

  it('can’t be done with only one of the two', () => {
    for (const missing of ['knowsLeap', 'knowsBoulder'] as const) {
      const without = { ...guests, flags: { ...guests.flags, [missing]: false } };
      expect(solve(trailIn('darkHouse', without), start, isOut), missing).toBeUndefined();
    }
  });

  it('sends nobody after you while you are counting steps', () => {
    const lives = (session: Session) => MAPS.darkHouse.tiles.flatMap((row, y) => [...row].map((_, x) => habitatAt('darkHouse', { x, y }, [], session.flags))).filter(Boolean);
    expect(lives(guests)).toEqual([]);
    expect(lives(spring('lordsGreeted', 'darkCrossed')).length).toBeGreaterThan(20);
  });

  it('has a bridge for everybody who has made it to the other side', () => {
    const later = spring('lordsGreeted', 'darkCrossed');
    later.party = [];
    expect(solve(trailIn('darkHouse', later), start, isOut)!.path).toBe('u'.repeat(9));
  });
});

describe('the house of jaguars', () => {
  it('has one of them in front of the stairs, and it can be paid in stew', () => {
    const hungry = spring('lordsGreeted', 'darkCrossed');
    const up = doorTo('jaguars', 'roof').at;
    expect(whereIs('jaguar', hungry)!.cell).toEqual({ x: up.x, y: up.y + 1 });
    expect(crowded(hungry, 'jaguars').isFree({ x: up.x, y: up.y + 1 })).toBe(false);
    const offer = (stew: number) => talkTo('jaguar', { ...hungry, items: { ...hungry.items, stew } }).choice!.options;
    expect(offer(1).filter(({ sets }) => sets === 'jaguarFed')).toMatchObject([{ costs: { stew: 1 } }]);
    expect(offer(0).some(({ sets }) => sets === 'jaguarFed')).toBe(false);
    for (const count of [0, 1]) expect(offer(count)[0]!.then).toBe('duel');
    for (const way of ['jaguarFed', 'beatJaguar']) expect(whereIs('jaguar', spring('lordsGreeted', 'darkCrossed', way))!.cell, way).not.toEqual({ x: up.x, y: up.y + 1 });
  });

  it('has a pot of it lying around, so nobody has to go home first', () => {
    expect(TREASURES.some(({ map, items }) => map === 'jaguars' && items?.stew)).toBe(true);
  });
});

describe('what a legend wants to know', () => {
  const rich = { candle: 1 };

  it('comes before the fight, once, and has one right answer', () => {
    const everything = spring(...INSIDE, ...KEEPERS.map(won), 'wayDownDone');
    for (const language of EVERY_LANGUAGE) {
      setLanguage(language);
      for (const id of BEAST_IDS) {
        const session = structuredClone(everything);
        expect(isAwake(id, session), id).toBe(true);
        expect(talkTo(id, session).choice!.options[0]!.then, id).toBe('riddle');
        session.flags[solved(id)] = true;
        expect(talkTo(id, session).choice!.options[0]!.then, id).toBe('beast');
        const questions = riddleOf(id, rich);
        expect(questions).toHaveLength(id === 'cerberest' ? 5 : 3);
        for (const { prompt, options } of questions) {
          expect(options.filter(({ right }) => right), prompt).toHaveLength(1);
          expect(options).toHaveLength(3);
          expect(new Set(options.map(({ label }) => label)).size).toBe(3);
          for (const { label, detail, lines } of options) {
            expect(Math.max(label.length, detail?.length ?? 0), label).toBeLessThanOrEqual(40);
            expect(lines.length, label).toBeGreaterThan(0);
          }
        }
        // It is never always the same button.
        expect(new Set(questions.map(({ options }) => options.findIndex(({ right }) => right))).size, id).toBeGreaterThan(1);
      }
    }
  });

  it('is sometimes a thing and not a word, and you can’t pretend to have it', () => {
    const [, , last] = riddleOf('krakendelabra', rich);
    expect(last!.options.filter(({ right }) => right)).toMatchObject([{ costs: 'candle' }]);
    const [, , without] = riddleOf('krakendelabra', { candle: 0 });
    expect(without!.options.some(({ right, costs }) => right || costs)).toBe(false);
    expect(without!.options.map(({ label }) => label)).toEqual(last!.options.map(({ label }) => label));
    // Nobody else asks for anything.
    for (const id of BEAST_IDS) if (id !== 'krakendelabra') expect(riddleOf(id).flatMap(({ options }) => options).some(({ costs }) => costs), id).toBe(false);
  });

  it('is in the book on the shelf in the Guild, for as long as there is a question open', () => {
    const shelf = { x: MAPS.guild.tiles.map((row) => row.indexOf('S')).find((x) => x >= 0)!, y: MAPS.guild.tiles.findIndex((row) => row.includes('S')) };
    const pages = (...more: string[]) => examine('guild', shelf, spring(...more))?.choice?.options.map(({ label }) => label).slice(0, -1);
    expect(pages()).toEqual([SPECIES.itzamnesia.name]);
    expect(pages(...KEEPERS.map(won), 'wayDownDone')).toEqual(BEAST_IDS.map((id) => SPECIES[id].name));
    expect(pages(solved('itzamnesia'))).toBeUndefined();
    const winter = spring();
    winter.flags.damMended = false;
    expect(examine('guild', shelf, winter)!.choice).toBeUndefined();
  });
});
