import type { Cell, Direction } from '../core/world.ts';
import type { MapId } from './map.ts';
import type { Flag } from './story.ts';

/*
 * The way up to the High Meadow goes through a mountain, and somebody lives in there who always has the last word.
 *
 * Echo and Narcissus are from Ovid, who was the first to put the two of them into one story: she can only repeat what others say, and he
 * can only look at himself. So this is a cave in which everything comes back to you, first your voice and then the rest of you.
 *
 * The letters are those of map.ts, and on top of them:
 *   M  a round mark on the floor     O  a hole     /  water that is standing up
 */

/** An underground lake, two ways round it, and on the right some rocks that used to be the ceiling. */
export const ECHO_CAVE = [
  '^^^^^^v^^^^^v^^^^^',
  '^^^^^__^^^^^__^^^^',
  '^^^_____^^^^____^^',
  '^^______^^^^^^^^^^',
  '^___~~___rrr____^^',
  '^__~~~~__rrrr___^^',
  '^__~~~~~rrrrrr__^^',
  '^_~~~~~~~rrrr_^^^^',
  '^_~~~_~~~~rr__^^^^',
  '^__~~~~~~~r___^^^^',
  '^___~~~~~rr____^^^',
  '^^___~~~rrr____^^^',
  '^^^____rrrr___^^^^',
  '^^^^___rrr___^^^^^',
  '^^^^^^______^^^^^^',
  '^^^^^^^^__^^^^^^^^',
  '^^^^^^^^Q^^^^^^^^^',
] as const;
/** Somebody shouted, and they went back up. */
const cleared = ECHO_CAVE.map((row, y) => (y === 3 ? '^^______^^^^^___^^' : row));

/**
 * Two rooms with somebody in them who does whatever you do, the wrong way round. The door is on their side.
 *
 * A small program has drawn both of these as well. In the first one nothing can go wrong, so there is time to find out what the walls are
 * for: they are the only thing that ever makes a difference between the two of you. In the second one there are holes, and only on one side.
 */
export const FIRST_GLASS = [
  '^^^^^^^^^^^^^^^',
  '^^___^_/___^__^',
  '^______/__M_^_^',
  '^____M_/______^',
  '^______/______^',
  '^______/____^_^',
  '^__^_^_/___^__^',
  '^______/______^',
  '^^^Q^^^^^^^Q^^^',
] as const;
export const SECOND_GLASS = [
  '^^^^^v^^^^^',
  '^_______^_^',
  '^__O__OO__^',
  '^___O_____^',
  '^_^__^____^',
  '^_O____M__^',
  '^/////////^',
  '^__^__^___^',
  '^______^_M^',
  '^_^_______^',
  '^___^_____^',
  '^_________^',
  '^^^^^Q^^^^^',
] as const;

/** Whoever looks into this for long enough gets company. */
const POOL = [
  '^^^^^v^^^^^',
  '^^^^^_^^^^^',
  '^^_______^^',
  '^___~~~___^',
  '^__~~~~~__^',
  '^___~~~___^',
  '^^_______^^',
  '^^^^___^^^^',
  '^^^^^Q^^^^^',
] as const;

const floorOf = (rows: readonly string[]): string[] => rows.map((row) => row.replace(/[MO/]/g, '_'));
export const CAVES = { echoCave: ECHO_CAVE, cleared, firstGlass: floorOf(FIRST_GLASS), secondGlass: floorOf(SECOND_GLASS), pool: POOL };

export interface Glass {
  /** Where the other one starts. That is also the way out, once there is nothing in between any more. */
  start: Cell;
  turn: (direction: Direction) => Direction;
  /** The glass runs from the back of the room to the front, with one of you on each side. */
  along?: true;
  /** Up as soon as both of you have stood on a mark at the same time. */
  until: Flag;
}
const swap = (a: Direction, b: Direction) => (direction: Direction): Direction => (direction === a ? b : direction === b ? a : direction);
const TO_THE_RIGHT = { up: 'right', right: 'down', down: 'left', left: 'up' } as const;
const quarter = (direction: Direction): Direction => TO_THE_RIGHT[direction];
export const GLASSES: Partial<Record<MapId, Glass>> = {
  firstGlass: { start: { x: 11, y: 7 }, turn: swap('left', 'right'), along: true, until: 'firstGlassDone' },
  secondGlass: { start: { x: 5, y: 1 }, turn: swap('up', 'down'), until: 'secondGlassDone' },
  // Further down. This one hasn't got it the wrong way round. It has forgotten which way round it was.
  lethe: { start: { x: 11, y: 1 }, turn: quarter, along: true, until: 'letheCrossed' },
  farBank: { start: { x: 10, y: 3 }, turn: quarter, along: true, until: 'riverCrossed' },
};
