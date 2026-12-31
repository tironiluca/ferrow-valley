import type { Puzzle } from './puzzle.ts';

/*
 * A prop for the nights. On one side of the beam there is half a gate, and on the other side there are hooks. The further out something hangs,
 * the more it does. Archimedes said that he could lift the world like this. He never said who would have to stand there and hold it.
 */

export interface Hook {
  /** How far out it is. */
  at: number;
  /** What the rope can take, where it can't take everything. */
  most?: number;
}
export interface Wing {
  /** How hard this half of the gate pulls. */
  load: number;
  hooks: readonly Hook[];
}
export interface BeamJob {
  wings: readonly Wing[];
  weights: readonly number[];
}
/** What hangs where: `wing.hook`, and then which weight. */
export type Hung = Readonly<Record<string, number>>;
export type BeamMove = { hang: number; on: string } | { off: string };

export const hookId = (wing: number, hook: number): string => `${wing}.${hook}`;
const hookOf = ({ wings }: BeamJob, id: string): Hook => {
  const [wing, hook] = id.split('.').map(Number);
  return wings[wing!]!.hooks[hook!]!;
};
export const hooksOf = ({ wings }: BeamJob): string[] => wings.flatMap(({ hooks }, wing) => hooks.map((_, hook) => hookId(wing, hook)));

/** What pulls on the other side of this half. */
export const pullOn = ({ wings, weights }: BeamJob, hung: Hung, wing: number): number =>
  wings[wing]!.hooks.reduce((sum, { at }, hook) => sum + at * (weights[hung[hookId(wing, hook)]!] ?? 0), 0);
export const isLevel = (job: BeamJob, hung: Hung): boolean => job.wings.every(({ load }, wing) => pullOn(job, hung, wing) === load);
export const canCarry = (job: BeamJob, id: string, weight: number): boolean => job.weights[weight]! <= (hookOf(job, id).most ?? Infinity);

/** Hangs it up, wherever it was before. Whatever was on that hook goes back on the ground. */
export function hang(job: BeamJob, hung: Hung, weight: number, id: string): Hung | undefined {
  if (!canCarry(job, id, weight)) return undefined;
  return { ...Object.fromEntries(Object.entries(hung).filter(([hook, other]) => other !== weight && hook !== id)), [id]: weight };
}
export const unhang = (hung: Hung, id: string): Hung => Object.fromEntries(Object.entries(hung).filter(([hook]) => hook !== id));

export function beamPuzzle(job: BeamJob): Puzzle<Hung, BeamMove> {
  const hooks = hooksOf(job);
  return {
    start: {},
    // Only what is on the ground, and only on to what is empty. Everything else is one of these after a detour.
    moves: (hung) => {
      const free = job.weights.map((_, i) => i).filter((i) => !Object.values(hung).includes(i));
      return hooks.filter((id) => hung[id] === undefined).flatMap((on) => free.filter((weight) => canCarry(job, on, weight)).map((weight) => ({ hang: weight, on })));
    },
    play: (hung, move) => ('off' in move ? unhang(hung, move.off) : hang(job, hung, move.hang, move.on)!),
    solved: (hung) => isLevel(job, hung),
    // Two weights that weigh the same are the same weight.
    name: (hung) => hooks.map((id) => (hung[id] === undefined ? '-' : job.weights[hung[id]])).join(','),
  };
}
