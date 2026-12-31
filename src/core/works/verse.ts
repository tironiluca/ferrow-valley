import type { Puzzle } from './puzzle.ts';

/*
 * A verse, the way a Thatchling writes it down: it walks. Up when the tune goes up, and down when it goes down, and there it is in the snow.
 * You don't have to know anything about music. You only have to see where somebody stopped, and who went on from there.
 */

/** One line. Where the paws are, from left to right: 0 is the lowest. It begins with the first of them and ends with the last. */
export type Line = readonly number[];
export interface VerseJob {
  lines: readonly Line[];
  /** Where the verse before this one stopped. */
  from: number;
  /** Where this one has to end up. */
  to: number;
}
/** Which line comes when. */
export type Sung = readonly number[];

/** Where you are, after everything that you have put down. */
export const endOf = ({ lines, from }: VerseJob, sung: Sung): number => (sung.length > 0 ? lines[sung.at(-1)!]!.at(-1)! : from);
export const goesOn = (job: VerseJob, sung: Sung, line: number): boolean => !sung.includes(line) && job.lines[line]![0] === endOf(job, sung);
export const isVerse = (job: VerseJob, sung: Sung): boolean => sung.length === job.lines.length && endOf(job, sung) === job.to;
/** Nothing goes on from here, and it isn't the end. Somebody has to take a line back. */
export const isStuck = (job: VerseJob, sung: Sung): boolean => !isVerse(job, sung) && !job.lines.some((_, line) => goesOn(job, sung, line));

export const versePuzzle = (job: VerseJob): Puzzle<Sung, number> => ({
  start: [],
  moves: (sung) => job.lines.map((_, line) => line).filter((line) => goesOn(job, sung, line)),
  play: (sung, line) => [...sung, line],
  solved: (sung) => isVerse(job, sung),
  name: (sung) => sung.join(','),
});
