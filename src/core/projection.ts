import type { Cell } from './world.ts';

/*
 * The whole difference between "2D" and "isometric" is in this file.
 * The game rules only know grid cells. A projection says where a cell lands on screen, and back again.
 */

export type View = 'topdown' | 'iso';

export const TILE = 16;

export interface Projection {
  /** Grid -> screen. Returns the centre of the cell's ground. */
  toScreen(cell: Cell): Cell;
  /** Screen -> grid. This is what makes tapping a tile work. */
  toGrid(point: Cell): Cell;
  /** Size in pixels of one ground tile. */
  width: number;
  height: number;
}

export const PROJECTIONS: Record<View, Projection> = {
  topdown: {
    width: TILE,
    height: TILE,
    toScreen: ({ x, y }) => ({ x: x * TILE, y: y * TILE }),
    toGrid: ({ x, y }) => ({ x: Math.round(x / TILE), y: Math.round(y / TILE) }),
  },
  // Rotate the grid 45 degrees, then squash it to half height.
  iso: {
    width: TILE * 2,
    height: TILE,
    toScreen: ({ x, y }) => ({ x: (x - y) * TILE, y: ((x + y) * TILE) / 2 }),
    toGrid: ({ x, y }) => ({
      x: Math.round((x / TILE + y / (TILE / 2)) / 2),
      y: Math.round((y / (TILE / 2) - x / TILE) / 2),
    }),
  },
};
