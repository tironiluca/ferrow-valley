import type { Cell } from '../core/world.ts';
import type { MapId } from '../data/map.ts';

export const GROUND_DEPTH = -10_000;

/** Somewhere between the last house and the river, everything stops being green. */
export function groundTint(map: MapId, { y }: Cell): number {
  return map === 'asphodel' || (map === 'landing' && y > 3) ? 0xa89fc8 : 0xffffff;
}

/** A brief, gentle shake of a single tree, then a long spell of stillness. */
export function treeRustle(now: number, phase: number, quiet = false): number {
  if (quiet) return 0;
  const age = ((now + phase) % 4400) / 700;
  return age >= 1 ? 0 : Math.sin(age * Math.PI) * Math.sin(age * Math.PI * 6) * 2.5;
}
