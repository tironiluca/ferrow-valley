import { neighbour, type Cell, type Direction } from './world.ts';

/** A board is a sketch of the reflectors inside one lamp. Arrows are sources, O are lenses,
 * # is stone, P is a fixed prism which sends light straight on and clockwise. */
export type Mirror = '/' | '\\';
export type Mirrors = Readonly<Record<string, Mirror>>;
export const lensKey = ({ x, y }: Cell): string => `${x},${y}`;
const ARROWS: Readonly<Record<string, Direction>> = { '^': 'up', 'v': 'down', '<': 'left', '>': 'right' };
const CLOCKWISE: Record<Direction, Direction> = { up: 'right', right: 'down', down: 'left', left: 'up' };
const SLASH: Record<Direction, Direction> = { up: 'right', right: 'up', down: 'left', left: 'down' };
const BACKSLASH: Record<Direction, Direction> = { up: 'left', left: 'up', down: 'right', right: 'down' };
const OPPOSITE: Record<Direction, Direction> = { up: 'down', down: 'up', right: 'left', left: 'right' };
export const MIRROR_GLYPH: Record<Mirror, string> = { '/': '╱', '\\': '╲' };

export const cellsOf = (rows: readonly string[]) => rows.flatMap((row, y) => [...row].map((tile, x) => ({ tile, cell: { x, y } })));
export const isMirror = (tile: string): tile is Mirror => tile === '/' || tile === '\\';
export const defaultMirrors = (rows: readonly string[]): Mirrors =>
  Object.fromEntries(cellsOf(rows).flatMap(({ tile, cell }) => isMirror(tile) ? [[lensKey(cell), tile]] : []));
export const turnMirror = (held: Mirrors, key: string): Mirrors => {
  const mirror = held[key];
  return mirror ? { ...held, [key]: mirror === '/' ? '\\' : '/' } : held;
};

export interface Beam {
  /** Where there is a ray, including the direction it touches each cell. */
  edges: ReadonlyMap<string, ReadonlySet<Direction>>;
  lit: ReadonlySet<string>;
  lenses: number;
  solved: boolean;
  /** Some rays fell away, struck stone, or struck the back of a source. */
  lost: number;
}

/** A ray is a state (cell, heading). Each is processed at most once, even with prisms and loops.
 * Mirrors are read only at mirror cells; unknown saved keys cannot create light or alter a stone. */
export function traceLantern(rows: readonly string[], mirrors: Mirrors): Beam {
  const cells = cellsOf(rows);
  const lenses = cells.filter(({ tile }) => tile === 'O').length;
  const queue = cells.flatMap(({ tile, cell }) => Object.hasOwn(ARROWS, tile) ? [{ cell, heading: ARROWS[tile]! }] : []);
  const edges = new Map<string, Set<Direction>>();
  const lit = new Set<string>();
  const visited = new Set<string>();
  let lost = 0;
  const addEdge = (c: Cell, dir: Direction) => {
    const key = lensKey(c);
    if (!edges.has(key)) edges.set(key, new Set());
    edges.get(key)!.add(dir);
  };
  for (let ray = queue.shift(); ray; ray = queue.shift()) {
    const { cell, heading } = ray;
    const state = `${lensKey(cell)}:${heading}`;
    if (visited.has(state)) continue;
    visited.add(state);
    addEdge(cell, heading);
    const next = neighbour(cell, heading);
    const tile = rows[next.y]?.[next.x];
    if (!tile || tile === '#' || Object.hasOwn(ARROWS, tile)) { lost++; continue; }
    addEdge(next, OPPOSITE[heading]);
    if (tile === 'O') { lit.add(lensKey(next)); continue; }
    if (tile === 'P') {
      queue.push({ cell: next, heading }, { cell: next, heading: CLOCKWISE[heading] });
    } else {
      const mirror = isMirror(tile) ? mirrors[lensKey(next)] ?? tile : undefined;
      queue.push({ cell: next, heading: mirror === '/' ? SLASH[heading] : mirror === '\\' ? BACKSLASH[heading] : heading });
    }
  }
  return { edges, lit, lenses, solved: lenses > 0 && lit.size === lenses, lost };
}
