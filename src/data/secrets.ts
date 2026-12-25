import type { Gifts, SpeciesId, Want } from '../core/types.ts';
import type { Direction } from '../core/world.ts';

/*
 * Things that nobody has to find. The story doesn't need them, no list counts them, and the manual says that they exist and nothing else.
 *
 * Every one of them answers from the first time on, and a bit differently each time. That is the whole trick: you don't tell people that there is
 * something here, you only never give them the same answer twice.
 */

/** Those who come along because you kept coming by. How often it takes is however many things they have to say, see src/text/secrets. */
export const FRIENDS = {
  /** It has been standing in the field since before that night. */
  strawman: { species: 'scaredycrow', level: 6, want: 'company', gifts: { hp: 110, attack: 100, defence: 118, spirit: 104, resolve: 120, speed: 96, luck: 112, charm: 110 } },
  /** Diogenes lived in a barrel, and all he wanted from Alexander the Great was that he would get out of his light. */
  barrel: { species: 'owlphabet', level: 10, want: 'rest', gifts: { hp: 104, attack: 108, defence: 112, spirit: 120, resolve: 120, speed: 98, luck: 112, charm: 92 } },
  /** The nymph can only ever repeat what others say. Whoever speaks first in there can't be her. */
  echo: { species: 'dingbat', level: 14, want: 'company', gifts: { hp: 104, attack: 106, defence: 100, spirit: 120, resolve: 108, speed: 116, luck: 112, charm: 104 } },
  /** The one you sent home. The same one: see SOOTKIT. */
  sootkit: { species: 'sootkit', level: 10, want: 'company', gifts: { hp: 100, attack: 100, defence: 98, spirit: 100, resolve: 100, speed: 106, luck: 108, charm: 120 } },
  /** In a duel it has 280% health, because there it is alone against six. Here it isn't alone. */
  tollwether: { species: 'tollwether', level: 40, want: 'rest', gifts: { hp: 112, attack: 110, defence: 112, spirit: 110, resolve: 115, speed: 100, luck: 105, charm: 115 } },
} as const satisfies Record<string, { species: SpeciesId; level: number; want: Want; gifts: Gifts }>;
export type FriendId = keyof typeof FRIENDS;
export const FRIEND_IDS = Object.keys(FRIENDS) as FriendId[];

export type Befriended = `befriended${Capitalize<FriendId>}`;
export const befriended = (id: FriendId): Befriended => `befriended${id[0]!.toUpperCase()}${id.slice(1)}` as Befriended;

/** Nobody wants a present that they have to feed for ten hours before it's any use. A little behind your best, and never below what they are. */
const BEHIND = 4;
export const levelOfFriend = (id: FriendId, best: number): number => Math.max(FRIENDS[id].level, best - BEHIND);

/** How often you have been to see somebody. The cat doesn't join, it has been here all along. */
export type Visits = Partial<Record<FriendId | 'cat', number>>;
/** The sixth time, you get a biscuit. */
export const BISCUIT_AT = 6;

/** Every child of 1986 knows this in its fingers. The two buttons at the end are missing, because we don't have two buttons. */
export const DANCE: readonly Direction[] = ['up', 'up', 'down', 'down', 'left', 'right', 'left', 'right'];
export const isDance = (steps: readonly Direction[]): boolean => DANCE.every((step, i) => steps[steps.length - DANCE.length + i] === step);
/** It used to be lives. */
export const FOR_DANCING = { nails: 30 };
