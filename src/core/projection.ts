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

/** Where a point of the screen is on the grid, before anybody rounds it. */
const beneath = ({ x, y }: Cell): Cell => ({ x: (x / TILE + y / (TILE / 2)) / 2, y: (y / (TILE / 2) - x / TILE) / 2 });
const rounded = ({ x, y }: Cell): Cell => ({ x: Math.round(x), y: Math.round(y) });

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
    toGrid: (point) => rounded(beneath(point)),
  },
};

/**
 * The isometric view of ground that goes down in ledges. From above, a cliff is a picture of a cliff, and that is enough. From the corner
 * it would be a picture of a cliff lying on the lawn, so there every row marked in `down` is one tile lower at its end than at its start.
 * The rules still don't know: for them it is the same flat grid.
 */
export function stepped(down: readonly boolean[]): Projection {
  const { iso } = PROJECTIONS;
  // How deep it is where each row begins, and after the last one.
  const depths = down.reduce<number[]>((all, isDown) => [...all, all.at(-1)! + (isDown ? TILE : 0)], [0]);
  const depthAt = (y: number): number => {
    const from = Math.max(0, Math.min(down.length, y + 0.5));
    const row = Math.min(down.length - 1, Math.floor(from));
    return depths[row]! + (from - row) * (depths[row + 1]! - depths[row]!);
  };
  return {
    ...iso,
    toScreen: (cell) => {
      const { x, y } = iso.toScreen(cell);
      return { x, y: y + depthAt(cell.y) };
    },
    // Try every row at its own height. The one that fits best is the one you tapped.
    toGrid: ({ x, y }) => {
      const tries = down.map((_, row) => ({ row, at: beneath({ x, y: y - depthAt(row) }) }));
      const best = tries.reduce((a, b) => (Math.abs(b.at.y - b.row) < Math.abs(a.at.y - a.row) ? b : a));
      // Past the first or the last row there is nothing to fit, and it is flat out there.
      return rounded(best.row === 0 || best.row === down.length - 1 ? best.at : { x: best.at.x, y: best.row });
    },
  };
}
