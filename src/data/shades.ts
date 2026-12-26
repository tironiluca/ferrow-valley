import type { Cell } from '../core/world.ts';
import type { MapId } from './map.ts';

/*
 * Five pleas that Josper answered forty years too late. Whoever wrote them isn't at home any more, so somebody has to take the answers to where
 * they are now. None of the answers has a name on it: when you can finally read a letter, you have forgotten whose it was.
 */

export const SHADES = ['roofer', 'candle', 'wheel', 'player', 'ox'] as const;
export type Shade = (typeof SHADES)[number];
/** Creatures who aren't here any more. They are standing around as if they were waiting for something, and they are. */
export type ShadeNpc = `shade${Capitalize<Shade>}`;
export type Told = `told${Capitalize<Shade>}`;
const capital = <S extends string>(id: S) => `${id[0]!.toUpperCase()}${id.slice(1)}` as Capitalize<S>;
export const shadeNpc = (id: Shade): ShadeNpc => `shade${capital(id)}`;
export const told = (id: Shade): Told => `told${capital(id)}`;
export const SHADE_NPCS = SHADES.map(shadeNpc);
export const shadeOf = (npc: string): Shade | undefined => SHADES.find((id) => shadeNpc(id) === npc);

/** Where you find them, and where they go and stand once they have heard what they were waiting for. */
export const HAUNTS: Record<Shade, { map: MapId; cell: Cell; queue: Cell }> = {
  roofer: { map: 'hilltop', cell: { x: 5, y: 1 }, queue: { x: 12, y: 2 } },
  candle: { map: 'loom', cell: { x: 2, y: 1 }, queue: { x: 13, y: 3 } },
  wheel: { map: 'farBank', cell: { x: 9, y: 1 }, queue: { x: 14, y: 2 } },
  player: { map: 'asphodel', cell: { x: 14, y: 8 }, queue: { x: 15, y: 3 } },
  // Everything else about it is big as well.
  ox: { map: 'asphodel', cell: { x: 2, y: 10 }, queue: { x: 4, y: 2 } },
};
