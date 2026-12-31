/*
 * A drawing that has been torn up, by something with small teeth. All the pieces are where they belong, more or less, but most of them are the
 * wrong way round. Where two of them meet, the lines have to go on, and nothing goes on past the edge of the paper.
 */

/** What crosses each side: nothing, one line, or two. From the top, clockwise. */
export type Piece = readonly [top: number, right: number, bottom: number, left: number];
export interface PageJob {
  width: number;
  /** Row by row, the way they belong. */
  pieces: readonly Piece[];
  /** How often each of them has been turned to the right by the time you find it. */
  found: readonly number[];
}
/** Quarter turns to the right, for every piece. */
export type Turns = readonly number[];

export const sidesOf = ({ pieces }: PageJob, turns: Turns, piece: number): Piece => {
  const [sides, by] = [pieces[piece]!, turns[piece]! % 4];
  return [0, 1, 2, 3].map((side) => sides[(side - by + 4) % 4]!) as unknown as Piece;
};
export const turnPiece = (turns: Turns, piece: number): Turns => turns.map((by, i) => (i === piece ? (by + 1) % 4 : by));

/** The sides at which something doesn't go on, as [piece, side]. */
export function breaks(job: PageJob, turns: Turns): [piece: number, side: number][] {
  const { width, pieces } = job;
  const height = pieces.length / width;
  return pieces.flatMap((_, i) => {
    const [x, y] = [i % width, Math.floor(i / width)];
    const sides = sidesOf(job, turns, i);
    const beyond = [[x, y - 1, 2], [x + 1, y, 3], [x, y + 1, 0], [x - 1, y, 1]] as const;
    return beyond.flatMap(([nx, ny, facing], side): [number, number][] => {
      const inside = nx >= 0 && ny >= 0 && nx < width && ny < height;
      return sides[side] === (inside ? sidesOf(job, turns, ny * width + nx)[facing] : 0) ? [] : [[i, side]];
    });
  });
}
export const isWhole = (job: PageJob, turns: Turns): boolean => breaks(job, turns).length === 0;

/** Every way to lay it. There should be exactly one, if you don't count turning a piece that looks the same afterwards. */
export function layings(job: PageJob): Turns[] {
  const { width, pieces } = job;
  const height = pieces.length / width;
  const found: Turns[] = [];
  const lay = (turns: number[]): void => {
    const i = turns.length;
    if (i === pieces.length) return void found.push(turns);
    const [x, y] = [i % width, Math.floor(i / width)];
    const seen = new Set<string>();
    for (let by = 0; by < 4; by++) {
      const now = [...turns, by];
      const sides = sidesOf(job, now, i);
      if (seen.has(sides.join())) continue;
      seen.add(sides.join());
      const above = y > 0 ? sidesOf(job, now, i - width)[2] : 0;
      const before = x > 0 ? sidesOf(job, now, i - 1)[1] : 0;
      if (sides[0] === above && sides[3] === before && (x < width - 1 || sides[1] === 0) && (y < height - 1 || sides[2] === 0)) lay(now);
    }
  };
  lay([]);
  return found;
}
