import type { Cell } from './world.ts';

/** Something that shines, and how far, in tiles. The scene draws exactly this circle, so what you see is the rule. */
export interface Light {
  cell: Cell;
  radius: number;
}

export function isLit(cell: Cell, lights: readonly Light[]): boolean {
  return lights.some((light) => Math.hypot(light.cell.x - cell.x, light.cell.y - cell.y) <= light.radius);
}
