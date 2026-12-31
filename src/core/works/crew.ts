import type { SpeciesId } from '../types.ts';
import type { Puzzle } from './puzzle.ts';

/*
 * Snow on a roof, and nobody who says go. Everybody up there has a habit, and you can see it before it happens. You don't tell anybody
 * anything. You only decide where you go yourself, and they look at you, and at each other, and make up their own minds.
 */

/** `most` goes where there is most to do. `least` likes to finish things. `free` goes where nobody is yet. `you` goes where you are. `lonely` goes where somebody is on their own. */
export type Habit = 'most' | 'least' | 'free' | 'you' | 'lonely';
export interface Hand {
  species: SpeciesId;
  habit: Habit;
  /** How much of it is gone when they have been there. */
  does: number;
}
export interface RoofJob {
  snow: readonly number[];
  /** In this order they make up their minds. */
  crew: readonly Hand[];
  /** One entry for each round: where it snows after that. */
  falls: readonly (number | undefined)[];
  /** More than this, and that part comes down. */
  holds: number;
}
export interface RoofState {
  snow: readonly number[];
  round: number;
}
/** There isn't room for more than this on one part. */
export const ROOM = 2;
/** You have a shovel as well. */
export const YOURS = 1;

/** Where everybody would go, if you went there. Undefined for whoever would rather wait. */
export function minds({ crew }: RoofJob, { snow }: RoofState, you: number): (number | undefined)[] {
  const there = snow.map((_, part) => (part === you ? 1 : 0));
  return crew.map(({ habit }) => {
    const open = snow.map((_, part) => part).filter((part) => snow[part]! > 0 && there[part]! < ROOM);
    const pick = {
      most: () => open.reduce<number | undefined>((best, part) => (best === undefined || snow[part]! > snow[best]! ? part : best), undefined),
      least: () => open.reduce<number | undefined>((best, part) => (best === undefined || snow[part]! < snow[best]! ? part : best), undefined),
      free: () => open.find((part) => there[part] === 0),
      you: () => open.find((part) => part === you),
      lonely: () => open.find((part) => there[part] === 1),
    }[habit]();
    if (pick !== undefined) there[pick]!++;
    return pick;
  });
}
/** What is left afterwards, before it goes on snowing. */
export function cleared(job: RoofJob, state: RoofState, you: number): number[] {
  const left = [...state.snow];
  left[you] = left[you]! - YOURS;
  minds(job, state, you).forEach((part, i) => { if (part !== undefined) left[part] = left[part]! - job.crew[i]!.does; });
  return left.map((snow) => Math.max(0, snow));
}
export function shovel(job: RoofJob, state: RoofState, you: number): RoofState {
  const left = cleared(job, state, you);
  const falls = job.falls[state.round];
  // Once it is all gone, it has stopped as well. Somebody up there has a heart.
  if (falls !== undefined && left.some((snow) => snow > 0)) left[falls]!++;
  return { snow: left, round: state.round + 1 };
}
export const isClear = ({ snow }: RoofState): boolean => snow.every((part) => part === 0);
export const gaveWay = ({ holds }: RoofJob, { snow }: RoofState): boolean => snow.some((part) => part > holds);
/** Dark, or worse. */
export const isTooLate = (job: RoofJob, state: RoofState): boolean => !isClear(state) && (gaveWay(job, state) || state.round >= job.falls.length);

export const roofPuzzle = (job: RoofJob): Puzzle<RoofState, number> => ({
  start: { snow: job.snow, round: 0 },
  moves: (state) => (isTooLate(job, state) ? [] : state.snow.map((_, part) => part)),
  play: (state, you) => shovel(job, state, you),
  solved: isClear,
  name: ({ snow, round }) => `${round}:${snow.join(',')}`,
});
