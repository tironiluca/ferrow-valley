import type { Cell } from '../core/world.ts';
import type { MapId } from '../data/map.ts';

export const GROUND_DEPTH = -10_000;

/** Somewhere between the last house and the river, everything stops being green. */
export function groundTint(map: MapId, { y }: Cell): number {
  return map === 'asphodel' || (map === 'landing' && y > 3) ? 0xa89fc8 : 0xffffff;
}
