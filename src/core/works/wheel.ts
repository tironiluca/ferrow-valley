import type { Puzzle } from './puzzle.ts';

/*
 * Odda's wheel, on a Thursday. The old Weirling does the repair. What it can't do at the same time is hold the river still, so that is your job.
 *
 * There are twelve paddles, and somebody with a hammer on the left. A gate lets out one gush, and a gush turns the wheel by as many paddles as it
 * always does. What is loose has to stop in front of the hammer, and it mustn't get into the water on the way: it wouldn't come out again.
 */

export const PADDLES = 12;
/** Counted clockwise, from whoever is holding the hammer: 3 is at the top, and 9 is in the river. */
export const BENCH = 0;
export const RIVER = 9;

export interface WheelJob {
  /** Where the loose ones are when you arrive. */
  loose: readonly number[];
  /** By how many paddles each gate turns the wheel. More than 0 is clockwise. */
  gates: readonly number[];
  /** The stone inside has notches of its own, and the axle only goes in if both of them are on the left at once. */
  axle?: { notches: number; stone: number; wheel: number };
}
export interface WheelState {
  /** Clockwise, since you got here. */
  turned: number;
  mended: readonly number[];
  /** Somebody of yours leans on it, for exactly one paddle. Once. Then they need a moment. */
  leaned: boolean;
}
export type WheelMove = { kind: 'gate'; gate: number } | { kind: 'lean'; way: 1 | -1 };

const mod = (n: number, size: number): number => ((n % size) + size) % size;
export const placeOf = (paddle: number, turned: number): number => mod(paddle + turned, PADDLES);
export const stoneAt = ({ axle }: WheelJob, turned: number): number | undefined => axle && mod(axle.stone + turned, axle.notches);
export const notchAt = ({ axle }: WheelJob, turned: number): number | undefined => axle && placeOf(axle.wheel, turned);

const looseIn = ({ loose }: WheelJob, { mended }: WheelState): number[] => loose.filter((paddle) => !mended.includes(paddle));

/** Undefined if a loose one would go through the river on the way, or if whoever leaned on it is still getting their breath back. */
export function turn(job: WheelJob, state: WheelState, move: WheelMove): WheelState | undefined {
  if (move.kind === 'lean' && state.leaned) return undefined;
  const by = move.kind === 'lean' ? move.way : job.gates[move.gate]!;
  const loose = looseIn(job, state);
  for (let i = 1; i <= Math.abs(by); i++) if (loose.some((paddle) => placeOf(paddle, state.turned + i * Math.sign(by)) === RIVER)) return undefined;
  const turned = state.turned + by;
  return { turned, mended: [...state.mended, ...loose.filter((paddle) => placeOf(paddle, turned) === BENCH)], leaned: state.leaned || move.kind === 'lean' };
}
export const isTight = (job: WheelJob, state: WheelState): boolean =>
  looseIn(job, state).length === 0 && (!job.axle || (stoneAt(job, state.turned) === 0 && notchAt(job, state.turned) === BENCH));

export const wheelStart: WheelState = { turned: 0, mended: [], leaned: false };
export function wheelPuzzle(job: WheelJob): Puzzle<WheelState, WheelMove> {
  const all: WheelMove[] = [...job.gates.map((_, gate) => ({ kind: 'gate' as const, gate })), { kind: 'lean', way: 1 }, { kind: 'lean', way: -1 }];
  return {
    start: wheelStart,
    moves: (state) => all.filter((move) => turn(job, state, move)),
    play: (state, move) => turn(job, state, move)!,
    solved: (state) => isTight(job, state),
    name: ({ turned, mended, leaned }) => [mod(turned, PADDLES * (job.axle?.notches ?? 1)), [...mended].sort(), leaned].join('/'),
  };
}
