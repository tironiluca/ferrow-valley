import type { Puzzle } from './puzzle.ts';

/*
 * Page two: the water. It comes down from the top, and at every post there is a board that sends it to the left or to the right. Where two streams
 * meet there is one stream, with everything in it. It can't be stopped. It can only be sent somewhere else, which this valley knows about.
 */

/** Down below: a channel, and how much it can take. Or a place where people are going to stand. Or hooves. */
export type Outlet = { kind: 'channel'; most: number } | { kind: 'crew' } | { kind: 'hooves' };
export interface SpillwayJob {
  /** How much comes in at the top, column by column. */
  inlets: readonly number[];
  /** `x` is a post with a board on it. Everywhere else the water goes straight down. */
  rows: readonly string[];
  /** The boards that point to the right when you get there. All the others point to the left. */
  right?: readonly string[];
  outlets: readonly Outlet[];
}
/** Which way each board points, by `column,row`: true is to the right. */
export type Boards = Readonly<Record<string, boolean>>;

const key = (x: number, y: number): string => `${x},${y}`;
export const postsOf = ({ rows }: SpillwayJob): string[] => rows.flatMap((row, y) => [...row].flatMap((letter, x) => (letter === 'x' ? [key(x, y)] : [])));
/** The way they were left, a hundred years ago. */
export const asFound = (job: SpillwayJob): Boards => Object.fromEntries(postsOf(job).map((post) => [post, !!job.right?.includes(post)]));

/** How much there is in every column, row by row. The last row is what arrives below. */
export function streams({ inlets, rows }: SpillwayJob, boards: Boards): number[][] {
  const levels = [[...inlets]];
  rows.forEach((row, y) => {
    const next = inlets.map(() => 0);
    levels[y]!.forEach((water, x) => { next[row[x] === 'x' ? x + (boards[key(x, y)] ? 1 : -1) : x]! += water; });
    levels.push(next);
  });
  return levels;
}
export const limitOf = (outlet: Outlet): number => (outlet.kind === 'channel' ? outlet.most : 0);
/** Everything has to go somewhere, and nobody who came to help should have to swim. The hooves are another matter: they have been in it for a hundred years. */
export const isDry = (job: SpillwayJob, boards: Boards): boolean =>
  streams(job, boards).at(-1)!.every((water, x) => job.outlets[x]!.kind === 'hooves' || water <= limitOf(job.outlets[x]!));
/** Undefined where there is nobody with hooves. */
export function dryHooves(job: SpillwayJob, boards: Boards): boolean | undefined {
  const x = job.outlets.findIndex(({ kind }) => kind === 'hooves');
  return x < 0 ? undefined : streams(job, boards).at(-1)![x] === 0;
}

export const spillwayPuzzle = (job: SpillwayJob, hoovesToo = false): Puzzle<Boards, string> => ({
  start: asFound(job),
  moves: () => postsOf(job),
  play: (boards, post) => ({ ...boards, [post]: !boards[post] }),
  solved: (boards) => isDry(job, boards) && (!hoovesToo || dryHooves(job, boards) !== false),
  name: (boards) => postsOf(job).map((post) => (boards[post] ? 1 : 0)).join(''),
});
