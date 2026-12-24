export interface Cell {
  x: number;
  y: number;
}

export type Direction = 'up' | 'down' | 'left' | 'right';

export const DELTA: Record<Direction, Cell> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};
const DIRECTIONS = Object.keys(DELTA) as Direction[];

export const same = (a: Cell, b: Cell): boolean => a.x === b.x && a.y === b.y;
export const neighbour = (from: Cell, dir: Direction): Cell => ({ x: from.x + DELTA[dir].x, y: from.y + DELTA[dir].y });

export function directionTo(from: Cell, to: Cell): Direction | undefined {
  return DIRECTIONS.find((dir) => same(neighbour(from, dir), to));
}

/**
 * Shortest route by breadth-first search. Used for tap-to-walk, and by the tests to prove
 * that the map can be finished. The goal itself may be blocked (a person, a kettle): you stop next to it.
 */
export function findPath(from: Cell, to: Cell, isOpen: (cell: Cell) => boolean): Direction[] | undefined {
  const key = (c: Cell) => `${c.x},${c.y}`;
  const routes = new Map<string, Direction[]>([[key(from), []]]);
  const queue: Cell[] = [from];
  for (let cell = queue.shift(); cell; cell = queue.shift()) {
    const route = routes.get(key(cell))!;
    if (same(cell, to)) return route;
    for (const dir of DIRECTIONS) {
      const next = neighbour(cell, dir);
      if (routes.has(key(next)) || !(isOpen(next) || same(next, to))) continue;
      routes.set(key(next), [...route, dir]);
      queue.push(next);
    }
  }
  return undefined;
}
