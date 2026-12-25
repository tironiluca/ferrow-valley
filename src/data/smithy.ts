import type { Modifiers } from '../core/modifiers.ts';
import type { ItemId } from '../core/types.ts';
import type { Flags } from './map.ts';
import type { Flag } from './story.ts';

/*
 * The smith takes nails. Every fight brings some, so sooner or later you can buy anything, but every nail that goes into
 * a cup of tea doesn't go into the sword. A shop is only interesting while you can't afford both.
 */

/** What she sells, and from when on. The longer you are on the road, the odder the things that people leave with her. */
const STOCK: readonly { item: ItemId; price: number; since?: Flag }[] = [
  { item: 'tea', price: 6 },
  { item: 'biscuit', price: 8 },
  { item: 'cap', price: 10 },
  { item: 'sandal', price: 10 },
  { item: 'salts', price: 14 },
  { item: 'trumpet', price: 18 },
  { item: 'porridge', price: 16, since: 'inTallow' },
  { item: 'aegis', price: 16, since: 'inTallow' },
  { item: 'stew', price: 22, since: 'inTallow' },
  { item: 'net', price: 24, since: 'highSeen' },
  { item: 'bolt', price: 26, since: 'highSeen' },
  { item: 'nectar', price: 30, since: 'highSeen' },
  { item: 'feather', price: 60, since: 'laboursSeen' },
  // Something to save up for, once the sword is as sharp as it gets.
  { item: 'candle', price: 300, since: 'laboursSeen' },
];
export const stockOf = (flags: Flags): ItemId[] => STOCK.filter(({ since }) => !since || flags[since]).map(({ item }) => item);
/** Undefined for what no amount of nails will get you. */
export const priceOfItem = (item: ItemId): number | undefined => STOCK.find((ware) => ware.item === item)?.price;

/** The Hero's own equipment. The Hero doesn't fight, but creatures do look at who they are with. */
interface Gear {
  /** What each improvement costs. As many as there are prices. */
  prices: readonly number[];
  apply: (m: Modifiers, rank: number) => Partial<Modifiers>;
}
const PRICES = [12, 30, 60];
export const GEAR = {
  sword: { prices: PRICES, apply: (m, r) => ({ dealt: m.dealt * (1 + 0.04 * r) }) },
  shield: { prices: PRICES, apply: (m, r) => ({ taken: m.taken * (1 - 0.04 * r) }) },
  helmet: { prices: PRICES, apply: (m, r) => ({ foeLuck: m.foeLuck * (1 - 0.25 * r) }) },
  boots: { prices: PRICES, apply: (m, r) => ({ dodge: m.dodge + 0.03 * r }) },
  satchel: { prices: [8, 20, 40], apply: (m, r) => ({ bag: m.bag + 3 * r }) },
} satisfies Record<string, Gear>;
export type GearId = keyof typeof GEAR;
export const GEAR_IDS = Object.keys(GEAR) as GearId[];
/** How often each piece has been improved. Missing means never. */
export type Outfit = Partial<Record<GearId, number>>;

const piece = (id: GearId): Gear => GEAR[id];
export const improvements = (id: GearId): number => piece(id).prices.length;
export const priceOfGear = (outfit: Outfit, id: GearId): number | undefined => piece(id).prices[outfit[id] ?? 0];

/** Goes on top of what the skills do. Everything only adds or multiplies, so the order never matters. */
export function wearing(modifiers: Modifiers, outfit: Outfit): Modifiers {
  return GEAR_IDS.reduce<Modifiers>((m, id) => (outfit[id] ? { ...m, ...piece(id).apply(m, outfit[id]) } : m), modifiers);
}

/** The part of the save that a shop is about. */
export interface Till {
  nails: number;
  items: Record<ItemId, number>;
  gear: Outfit;
}

/** What is in the way of buying one: too few nails, or too full a bag. Undefined means nothing is. */
export function refusal(till: Till, item: ItemId, bag: number): 'nails' | 'bag' | undefined {
  if (till.items[item] >= bag) return 'bag';
  return till.nails < (priceOfItem(item) ?? Infinity) ? 'nails' : undefined;
}
export function buy(till: Till, item: ItemId, bag: number): Till {
  if (refusal(till, item, bag)) return till;
  return { ...till, nails: till.nails - priceOfItem(item)!, items: { ...till.items, [item]: till.items[item] + 1 } };
}
export const canForge = (till: Till, id: GearId): boolean => (priceOfGear(till.gear, id) ?? Infinity) <= till.nails;
export function forge(till: Till, id: GearId): Till {
  if (!canForge(till, id)) return till;
  return { ...till, nails: till.nails - priceOfGear(till.gear, id)!, gear: { ...till.gear, [id]: (till.gear[id] ?? 0) + 1 } };
}
