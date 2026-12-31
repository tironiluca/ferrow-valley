import type { ItemId, VowKind } from '../core/types.ts';
import type { Cell } from '../core/world.ts';
import { lampId, type Flags, type MapId, type Place } from './map.ts';
import type { Flag } from './story.ts';

/*
 * What is lying around in the valley. Everything here can be found once, and nothing here is needed: a treasure that you have to
 * find is a key. They are in corners, because "is there anything in that corner?" is the cheapest question a map can ask, and it
 * only stays a question if the answer is sometimes yes.
 *
 * Some you can see from far away, and you wonder how to get there. Seven of those take a wonder, and the one on the island in the Commons
 * has been there since the first day. The others are buried, and it takes a nose to find them. There is
 * one nose in your party. For a few chapters there isn't, and that is the only place in the rules where you can feel it is gone.
 *
 * `since` puts something new on a map you already know. There is no point in walking home if home is the same as before.
 */

export interface Treasure extends Place {
  items?: Partial<Record<ItemId, number>>;
  nails?: number;
  vows?: Partial<Record<VowKind, number>>;
  buried?: true;
  since?: Flag;
}

const at = (map: MapId, x: number, y: number, holds: Omit<Treasure, 'map' | 'cell'>): Treasure => ({ map, cell: { x, y }, ...holds });

export const TREASURES: readonly Treasure[] = [
  // The first one is in the first room, behind the pleas. Whoever walks around the pile has learned how to play this game.
  at('guild', 8, 1, { items: { biscuit: 1, tea: 1 } }),

  at('village', 2, 13, { items: { trumpet: 1 }, nails: 4 }),
  at('village', 22, 4, { items: { spark: 1 }, buried: true }),
  at('village', 17, 9, { items: { net: 1 }, nails: 8, since: 'homeAgain' }),
  at('village', 2, 16, { items: { feather: 1 }, since: 'catLeft' }),
  at('village', 7, 14, { items: { fig: 1 }, buried: true, since: 'damMended' }),

  at('village', 5, 19, { items: { nectar: 1 }, nails: 6 }),
  at('village', 21, 18, { items: { spark: 1 } }),

  at('commons', 7, 3, { items: { fig: 1 } }),
  at('commons', 14, 1, { items: { salts: 1 } }),
  at('commons', 1, 9, { items: { porridge: 1 }, buried: true }),
  at('commons', 22, 13, { items: { aegis: 1 }, nails: 6 }),
  at('commons', 23, 6, { items: { stew: 1 }, nails: 12, since: 'homeAgain' }),
  at('commons', 3, 6, { items: { bolt: 2 }, since: 'catLeft' }),

  at('road', 3, 23, { items: { salts: 1, cap: 1 } }),
  at('road', 17, 11, { items: { bolt: 1 }, nails: 10 }),
  at('road', 4, 10, { items: { spark: 1 }, buried: true }),
  at('road', 2, 4, { items: { nectar: 1 } }),
  at('road', 15, 21, { vows: { gold: 1 }, buried: true }),
  at('road', 20, 6, { items: { apple: 1 } }),
  at('road', 7, 17, { items: { bolt: 2 }, nails: 15 }),

  at('further', 7, 3, { items: { feather: 1 }, nails: 15 }),
  at('further', 25, 9, { items: { aegis: 2 } }),
  at('further', 2, 9, { items: { nectar: 1, sandal: 1 } }),
  // For the fairest. Nobody has ever agreed on who that is, so somebody buried it.
  at('further', 23, 2, { items: { apple: 1 }, buried: true }),
  at('further', 18, 15, { items: { fig: 1 }, buried: true }),

  at('tallow', 2, 13, { items: { stew: 1 } }),
  at('tallow', 5, 2, { items: { fig: 1 }, buried: true }),
  at('tallow', 22, 6, { items: { porridge: 2 } }),
  at('tallow', 16, 15, { items: { nectar: 2 }, since: 'catLeft' }),
  at('jospers', 1, 1, { items: { spark: 1 }, since: 'homeAgain' }),

  // Under the mountain. The one on the island needs somebody who swims, and it is the first water after the stele that says so.
  at('echoCave', 5, 8, { items: { fig: 1 } }),
  at('echoCave', 1, 4, { items: { salts: 1 }, nails: 10 }),
  at('echoCave', 15, 4, { items: { bolt: 2 } }),
  at('echoCave', 7, 2, { items: { nectar: 1 }, buried: true }),
  at('firstGlass', 13, 1, { items: { nectar: 1 }, nails: 15 }),
  at('secondGlass', 1, 1, { items: { spark: 1 } }),
  at('pool', 1, 4, { items: { feather: 1 } }),

  // Under the mill. The trumpet is on this side of whoever could do with one.
  at('mill', 11, 4, { items: { trumpet: 1 }, nails: 10 }),
  at('mill', 1, 1, { items: { spark: 1 }, nails: 10 }),
  at('mill', 5, 1, { items: { salts: 1 } }),
  at('mill', 11, 1, { items: { candle: 1 }, since: 'millDrained' }),

  // On the ice, in the two places where hardly anybody stops.
  at('gorge', 11, 6, { items: { bolt: 1, stew: 1 } }),
  at('gorge', 3, 9, { nails: 25, buried: true }),
  at('icefall', 10, 2, { items: { candle: 1 } }),

  at('highMeadow', 25, 3, { items: { fig: 1 } }),
  at('highMeadow', 2, 15, { items: { spark: 1 }, buried: true }),
  // On the far side of the slabs. Somebody meant to come back for it.
  at('oldPath', 2, 3, { items: { tea: 2 }, nails: 15 }),
  at('highMeadow', 25, 14, { items: { net: 2 } }),
  at('highMeadow', 7, 13, { items: { feather: 1 }, nails: 20, since: 'catLeft' }),

  // One on every ledge. It is a long way down, and a few of these are the reason to look at the scenery.
  at('waterfall', 16, 1, { items: { tea: 2 }, nails: 10 }),
  at('waterfall', 15, 6, { items: { bolt: 1 } }),
  at('waterfall', 15, 11, { items: { aegis: 1, porridge: 1 } }),
  at('waterfall', 15, 18, { items: { nectar: 1 } }),
  at('waterfall', 15, 21, { items: { net: 1, cap: 1 }, buried: true }),
  at('waterfall', 15, 26, { items: { salts: 2 }, nails: 20 }),
  at('waterfall', 15, 31, { items: { feather: 1 } }),
  at('waterfall', 15, 36, { items: { spark: 1 }, buried: true }),
  at('waterfall', 16, 41, { items: { fig: 1 } }),
  at('waterfall', 1, 46, { items: { apple: 1 }, buried: true }),

  at('dam', 2, 15, { items: { spark: 1 }, nails: 30, since: 'damMended' }),

  // The first evening after the dam, everybody put a candle outside. Nobody had told them to.
  at('village', 15, 18, { items: { candle: 1 }, since: 'damMended' }),
  at('commons', 10, 14, { items: { candle: 1 }, since: 'damMended' }),
  at('further', 4, 16, { items: { candle: 1 }, since: 'damMended' }),
  at('road', 3, 22, { items: { candle: 1 }, since: 'damMended' }),
  at('tallow', 3, 10, { items: { candle: 1 }, since: 'damMended' }),
  at('highMeadow', 3, 13, { items: { candle: 1 }, since: 'damMended' }),
  at('dam', 18, 15, { items: { candle: 1 }, since: 'damMended' }),
  // It went looking for an honest man, and stopped at the house of the only one who had said what he did.
  at('jospers', 6, 4, { items: { lantern: 1 }, since: 'damMended' }),

  // Inside of the pyramid. Whoever built it was generous with everything except for directions.
  at('lords', 1, 1, { nails: 40 }),
  at('counting', 7, 8, { items: { salts: 2 }, nails: 20 }),
  at('counting', 1, 1, { items: { candle: 1 } }),
  at('darkHouse', 13, 1, { vows: { gold: 1 } }),
  at('darkHouse', 13, 5, { items: { candle: 1, nectar: 1 } }),
  // Somebody has thought of the visitors. Or of the jaguar.
  at('jaguars', 11, 7, { items: { stew: 1 } }),
  at('jaguars', 1, 1, { items: { spark: 1 } }),
  at('roof', 1, 1, { items: { candle: 2 } }),
  at('roof', 11, 1, { items: { lantern: 1 }, nails: 50 }),

  // People have left things on the shore. They meant to come back for them.
  at('landing', 17, 5, { items: { nectar: 1, feather: 1 } }),
  at('landing', 2, 3, { nails: 40 }),
  at('asphodel', 16, 12, { items: { candle: 1 }, since: 'belowSeen' }),
  at('asphodel', 3, 7, { items: { apple: 1, tea: 2 }, since: 'belowSeen' }),
  // Behind whoever was waiting there. You only get to see it once they have somewhere else to be.
  at('hilltop', 4, 1, { items: { candle: 2 } }),
  at('loom', 1, 1, { items: { spark: 2 } }),
  at('farBank', 8, 1, { items: { lantern: 1 } }),
];

/** Remembered in the save by this name, like a lamp. */
export const treasureId = ({ map, cell }: Place): string => lampId(map, cell);

type Hoard = { flags: Flags; found: readonly string[] };
const isThere = ({ flags, found }: Hoard) => (treasure: Treasure): boolean =>
  (!treasure.since || flags[treasure.since]) && !found.includes(treasureId(treasure));

export const treasuresOn = (map: MapId, hoard: Hoard): Treasure[] => TREASURES.filter((treasure) => treasure.map === map).filter(isThere(hoard));
export const treasureAt = (map: MapId, { x, y }: Cell, hoard: Hoard): Treasure | undefined => treasuresOn(map, hoard).find(({ cell }) => cell.x === x && cell.y === y);

/** There is only a handful of these in the whole valley, so they get a chest. */
const RARE: readonly ItemId[] = ['fig', 'spark', 'candle', 'lantern', 'apple', 'feather'];
export const isRare = ({ items = {} }: Treasure): boolean => RARE.some((item) => items[item]);

/** How far away something buried begins to glitter: with a cat next to you, and without. */
const NOSE = 5;
const ALONE = 1;
export const glitters = ({ cell }: Treasure, you: Cell, hasCat: boolean): boolean =>
  Math.max(Math.abs(cell.x - you.x), Math.abs(cell.y - you.y)) <= (hasCat ? NOSE : ALONE);
