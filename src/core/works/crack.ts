import type { Cell } from '../world.ts';

/*
 * Page seven: the crack. It looks like a branch, and there is a pile of stones that have come down off the hill. They fit, if you turn them.
 */

/** What a stone covers. */
export type Shape = readonly Cell[];
export interface CrackJob {
  /** `#` is a hole in the wall. Everything else is still wall. */
  rows: readonly string[];
  stones: readonly Shape[];
}
export interface Laid extends Cell {
  stone: number;
  turns: number;
}
export type Wall = readonly Laid[];

const key = ({ x, y }: Cell): string => `${x},${y}`;
/** Turned to the right, and pushed back into the corner. */
export function turned(shape: Shape, turns: number): Shape {
  let cells = [...shape];
  for (let i = 0; i < turns % 4; i++) {
    const height = Math.max(...cells.map(({ y }) => y));
    cells = cells.map(({ x, y }) => ({ x: height - y, y: x }));
  }
  const [left, top] = [Math.min(...cells.map(({ x }) => x)), Math.min(...cells.map(({ y }) => y))];
  return cells.map(({ x, y }) => ({ x: x - left, y: y - top })).sort((a, b) => a.y - b.y || a.x - b.x);
}
export const gapsOf = ({ rows }: CrackJob): Cell[] => rows.flatMap((row, y) => [...row].flatMap((letter, x) => (letter === '#' ? [{ x, y }] : [])));
export const coveredBy = ({ stones }: CrackJob, { stone, turns, x, y }: Laid): Cell[] => turned(stones[stone]!, turns).map((cell) => ({ x: cell.x + x, y: cell.y + y }));
export const stoneAt = (job: CrackJob, wall: Wall, cell: Cell): Laid | undefined => wall.find((laid) => coveredBy(job, laid).some((at) => key(at) === key(cell)));

/** Puts a stone down so that its first corner, reading like a page, is on this gap. Undefined if it doesn't fit. */
export function lay(job: CrackJob, wall: Wall, stone: number, turns: number, on: Cell): Wall | undefined {
  const [first] = turned(job.stones[stone]!, turns);
  const laid = { stone, turns: turns % 4, x: on.x - first!.x, y: on.y - first!.y };
  const others = wall.filter((one) => one.stone !== stone);
  const open = new Set(gapsOf(job).map(key));
  for (const one of others) for (const cell of coveredBy(job, one)) open.delete(key(cell));
  return coveredBy(job, laid).every((cell) => open.has(key(cell))) ? [...others, laid] : undefined;
}
export const isShut = (job: CrackJob, wall: Wall): boolean => wall.flatMap((laid) => coveredBy(job, laid)).length === gapsOf(job).length;

/** Every way to fill it, up to a limit. Stones that look the same count once. */
export function fillings(job: CrackJob, most = 50): Wall[] {
  const found: Wall[] = [];
  const gaps = gapsOf(job);
  const looks = job.stones.map((stone) => [0, 1, 2, 3].map((turns) => turned(stone, turns).map(key).join(' ')));
  const fill = (wall: Wall): void => {
    if (found.length >= most) return;
    const taken = new Set(wall.flatMap((laid) => coveredBy(job, laid)).map(key));
    const next = gaps.find((gap) => !taken.has(key(gap)));
    if (!next) return void found.push(wall);
    const tried = new Set<string>();
    job.stones.forEach((_, stone) => {
      if (wall.some((laid) => laid.stone === stone)) return;
      for (let turns = 0; turns < 4; turns++) {
        if (tried.has(looks[stone]![turns]!)) continue;
        tried.add(looks[stone]![turns]!);
        const then = lay(job, wall, stone, turns, next);
        if (then) fill(then);
      }
    });
  };
  fill([]);
  return found;
}
