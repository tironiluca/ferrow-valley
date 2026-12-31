import type { Cell } from './world.ts';

/*
 * Cogwheels on a board full of holes. Two of them turn each other if they touch, and then always in opposite directions. In a ring with an
 * odd number of them, the last one would have to turn both ways, so nothing on the board turns at all. There is nothing else to know.
 */

/** How far it is from the middle to the teeth. The distance between two holes is measured in the same way. */
export type Size = 1 | 2;
export const SIZES: readonly Size[] = [1, 2];
/** Seen from the front: 1 is clockwise. */
export type Turn = 1 | -1;

export interface Cog extends Cell {
  size: Size;
}
export interface GearBoard {
  width: number;
  height: number;
  /** The one that the river turns. */
  driver: Cog & { turn: Turn };
  /** What has to turn, and which way round. */
  goals: readonly (Cog & { turn: Turn })[];
  holes: readonly Cell[];
  /** The loose ones, and how many there are of each. */
  tray: Readonly<Record<Size, number>>;
}
/** What is in which hole. Anything missing is an empty hole. */
export type Fitted = Readonly<Record<number, Size>>;

export interface Train {
  /** The driver first, then the goals, then whatever is in the holes, in order. */
  cogs: readonly (Cog & { hole?: number })[];
  /** Which way each of them goes. 0 is standing still. */
  turns: readonly (Turn | 0)[];
  /** Somebody would have to turn both ways at once, so nobody turns. */
  jammed: boolean;
  solved: boolean;
}

/** Whole numbers only, so that nothing ever nearly touches. Negative means they are in each other's way. */
const gap = (a: Cog, b: Cog): number => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 - (a.size + b.size) ** 2;
export const touch = (a: Cog, b: Cog): boolean => gap(a, b) === 0;

const cogsOf = (board: GearBoard, fitted: Fitted): (Cog & { hole?: number })[] => [
  board.driver,
  ...board.goals,
  ...board.holes.flatMap((at, hole) => (fitted[hole] ? [{ ...at, size: fitted[hole], hole }] : [])),
];

/** How many of a size are still in the tray. */
export const spare = (board: GearBoard, fitted: Fitted, size: Size): number => board.tray[size] - Object.values(fitted).filter((one) => one === size).length;

/** Whatever could go into this hole now, if it were empty: there has to be one left, and there has to be room. */
export function fitting(board: GearBoard, fitted: Fitted, hole: number): Size[] {
  const { [hole]: _mine, ...others } = fitted;
  const cogs = cogsOf(board, others);
  return SIZES.filter((size) => spare(board, others, size) > 0 && cogs.every((cog) => gap({ ...board.holes[hole]!, size }, cog) >= 0));
}

/** One press: the next size that fits, and after the largest one the hole is empty again. */
export function change(board: GearBoard, fitted: Fitted, hole: number): Fitted {
  const { [hole]: mine, ...others } = fitted;
  const next = fitting(board, fitted, hole).find((size) => size > (mine ?? 0));
  return next ? { ...others, [hole]: next } : others;
}

/** From the river outwards. A cog that is asked to go both ways stops everything. */
export function run(board: GearBoard, fitted: Fitted): Train {
  const cogs = cogsOf(board, fitted);
  const turns: (Turn | 0)[] = cogs.map((_, i) => (i === 0 ? board.driver.turn : 0));
  const queue = [0];
  let jammed = false;
  for (let i = queue.shift(); i !== undefined; i = queue.shift()) {
    const other = -turns[i]! as Turn;
    for (let k = 0; k < cogs.length; k++) {
      if (k === i || !touch(cogs[i]!, cogs[k]!)) continue;
      if (turns[k] === 0) {
        turns[k] = other;
        queue.push(k);
      } else if (turns[k] !== other) jammed = true;
    }
  }
  if (jammed) return { cogs, turns: cogs.map(() => 0), jammed, solved: false };
  return { cogs, turns, jammed, solved: board.goals.every(({ turn }, i) => turns[i + 1] === turn) };
}
