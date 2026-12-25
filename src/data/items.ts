import { ITEMS, type ItemId } from '../core/types.ts';

/*
 * What is in the satchel. Vows are not in here: you make those by talking.
 *
 * Each item answers a different question, so "which one is best?" has no answer until you look at the fight. That is also the test
 * for a new one: if it is only a bigger cup of tea, it is a number and not an item. The strong ones come with a catch. They work
 * once on everybody, they stop when you switch, or there are only a handful of them in the whole valley.
 */

export type ItemEffect =
  /** `party`: for everybody who is standing. `clears`: whatever else was wrong with it is gone as well. */
  | { kind: 'heal'; ratio: number; party?: true; clears?: true }
  | { kind: 'revive'; ratio: number; party?: true }
  | { kind: 'glory'; amount: number }
  /** Hits this much harder, until somebody else goes in. */
  | { kind: 'strength'; factor: number }
  /** What is left of the next few hits, whoever they land on. */
  | { kind: 'cover'; hits: number; share: number }
  | { kind: 'hold'; turns: number }
  | { kind: 'halve' }
  /** How much more convincing the next vow is. Infinity is a yes. */
  | { kind: 'sway'; factor: number }
  | { kind: 'level' }
  /** Everything somebody was born with, in percent. With `upTo`, the dice decide, and nobody knows how many grades it will be. */
  | { kind: 'gifts'; amount: number; upTo?: number }
  /** That many of its weakest gifts become as good as they can be. */
  | { kind: 'mend'; gifts: number }
  | { kind: 'hide'; steps: number }
  | { kind: 'home' };

export const ITEM_EFFECTS: Record<ItemId, ItemEffect> = {
  // A good deal more than a healing move, because you can only carry a few cups.
  tea: { kind: 'heal', ratio: 0.6 },
  nectar: { kind: 'heal', ratio: 1, clears: true },
  stew: { kind: 'heal', ratio: 0.5, party: true },
  salts: { kind: 'revive', ratio: 0.75 },
  feather: { kind: 'revive', ratio: 1, party: true },
  trumpet: { kind: 'glory', amount: 5 },
  porridge: { kind: 'strength', factor: 1.5 },
  aegis: { kind: 'cover', hits: 3, share: 0.5 },
  net: { kind: 'hold', turns: 2 },
  bolt: { kind: 'halve' },
  biscuit: { kind: 'sway', factor: 2 },
  apple: { kind: 'sway', factor: Infinity },
  fig: { kind: 'level' },
  // Three ways to a better grade. One is certain, one is a gamble, and one does most for whoever is worst at something.
  spark: { kind: 'gifts', amount: 3 },
  candle: { kind: 'gifts', amount: 1, upTo: 9 },
  lantern: { kind: 'mend', gifts: 2 },
  cap: { kind: 'hide', steps: 150 },
  sandal: { kind: 'home' },
};

type Kind = ItemEffect['kind'];
const FIGHTING: readonly Kind[] = ['heal', 'revive', 'glory', 'strength', 'cover', 'hold', 'halve', 'sway'];
const WALKING: readonly Kind[] = ['heal', 'revive', 'level', 'gifts', 'mend', 'hide', 'home'];
/** Things you can take out in a fight, and things you can take out while nobody is looking. Some are both. */
export const inFight = (item: ItemId): boolean => FIGHTING.includes(ITEM_EFFECTS[item].kind);
export const onTheRoad = (item: ItemId): boolean => WALKING.includes(ITEM_EFFECTS[item].kind);
/** Changes the grade. */
export const betters = (item: ItemId): boolean => ['gifts', 'mend'].includes(ITEM_EFFECTS[item].kind);
/** Somebody has to say who gets it. */
export const isForOne = (item: ItemId): boolean => {
  const effect = ITEM_EFFECTS[item];
  return effect.kind === 'level' || betters(item) || ((effect.kind === 'heal' || effect.kind === 'revive') && !effect.party);
};
/** Whoever has seen one of these coming will see the next one, too. */
export const isOncePerFoe = (item: ItemId): boolean => ['hold', 'halve'].includes(ITEM_EFFECTS[item].kind);

export const nothing = (): Record<ItemId, number> => Object.fromEntries(ITEMS.map((id) => [id, 0])) as Record<ItemId, number>;

/** A kettle fills your flask. */
export const KETTLE_TEA = 3;

/** What turns up in the grass after a win. Figs, sparks and golden apples don't: somebody has put those somewhere. A candle does, once in a while. */
export const FINDS: readonly { item: ItemId; weight: number }[] = [
  { item: 'tea', weight: 24 },
  { item: 'biscuit', weight: 16 },
  { item: 'salts', weight: 11 },
  { item: 'trumpet', weight: 9 },
  { item: 'porridge', weight: 8 },
  { item: 'aegis', weight: 8 },
  { item: 'stew', weight: 6 },
  { item: 'cap', weight: 5 },
  { item: 'sandal', weight: 4 },
  { item: 'bolt', weight: 4 },
  { item: 'net', weight: 3 },
  { item: 'nectar', weight: 2 },
  { item: 'candle', weight: 2 },
];
