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
export const DIRECTIONS = Object.keys(DELTA) as Direction[];

export const same = (a: Cell, b: Cell): boolean => a.x === b.x && a.y === b.y;
export const neighbour = (from: Cell, dir: Direction): Cell => ({ x: from.x + DELTA[dir].x, y: from.y + DELTA[dir].y });

export function directionTo(from: Cell, to: Cell): Direction | undefined {
  return DIRECTIONS.find((dir) => same(neighbour(from, dir), to));
}

/**
 * One step for somebody who walks behind you: close enough to touch, never in the way.
 * `isOpen` can be stricter for the follower than for the leader. That is how the cat refuses to cross the rug.
 */
export function followStep(follower: Cell, leader: Cell, isOpen: (cell: Cell) => boolean): Direction | undefined {
  if (same(follower, leader)) return DIRECTIONS.find((dir) => isOpen(neighbour(follower, dir)));
  if (directionTo(follower, leader)) return undefined;
  return findPath(follower, leader, isOpen)?.[0];
}

/**
 * Shortest route by breadth-first search. Used for tap-to-walk, and by the tests to prove
 * that the map can be finished. The goal itself may be blocked (a person, a kettle): you stop next to it.
 */
export const findPath = (from: Cell, to: Cell, isOpen: (cell: Cell) => boolean): Direction[] | undefined =>
  findRoute(from, to, (cell, dir) => {
    const next = neighbour(cell, dir);
    return isOpen(next) ? next : undefined;
  });

/** The same search for somebody who can do more than walk. `next` says where a step in some direction would take you, if anywhere. */
export function findRoute(from: Cell, to: Cell, step: (cell: Cell, dir: Direction) => Cell | undefined): Direction[] | undefined {
  const key = (c: Cell) => `${c.x},${c.y}`;
  const routes = new Map<string, Direction[]>([[key(from), []]]);
  const queue: Cell[] = [from];
  for (let cell = queue.shift(); cell; cell = queue.shift()) {
    const route = routes.get(key(cell))!;
    if (same(cell, to)) return route;
    for (const dir of DIRECTIONS) {
      // The goal may be in the way of everything, and you still want to get next to it.
      const next = step(cell, dir) ?? (same(neighbour(cell, dir), to) ? to : undefined);
      if (!next || routes.has(key(next))) continue;
      routes.set(key(next), [...route, dir]);
      queue.push(next);
    }
  }
  return undefined;
}
