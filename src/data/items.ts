import type { ItemId } from '../core/types.ts';

/*
 * What is in the satchel. Vows are not in here: you make those by talking.
 * Each item answers a different problem, so "which one is best?" has no answer until you look at the fight.
 */

export type ItemEffect =
  | { kind: 'heal'; ratio: number }
  | { kind: 'revive'; ratio: number }
  | { kind: 'sway' }
  | { kind: 'glory'; amount: number };

export const ITEM_EFFECTS: Record<ItemId, ItemEffect> = {
  // A little more than a healing move, because you can only carry a few cups.
  tea: { kind: 'heal', ratio: 0.5 },
  salts: { kind: 'revive', ratio: 0.5 },
  biscuit: { kind: 'sway' },
  trumpet: { kind: 'glory', amount: 3 },
};

/** Things you are saving "for later" stay in the bag forever, so the bag is small. */
export const BAG_LIMIT = 9;
/** A kettle fills your flask. */
export const KETTLE_TEA = 3;

/** What turns up in the grass after a win. */
export const FINDS: readonly { item: ItemId; weight: number }[] = [
  { item: 'tea', weight: 40 },
  { item: 'biscuit', weight: 30 },
  { item: 'salts', weight: 15 },
  { item: 'trumpet', weight: 15 },
];
