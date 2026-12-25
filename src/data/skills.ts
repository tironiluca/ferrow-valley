import { NO_MODIFIERS, type Modifiers } from '../core/modifiers.ts';
import type { Prize } from './challengers.ts';
import type { Flags } from './map.ts';
import type { Flag } from './story.ts';

/*
 * Hero skills: bought rank by rank with skill points, then used in a few slots, and swapped for free.
 * Points decide what you can do. Slots decide what you do today. The second one is where the choices are.
 *
 * All ranks together were supposed to cost far more than anybody will have. Then somebody had them all, and kept earning points for
 * nothing. So now there are four late ones that cost as much as the first ten, and after those there are the offerings, which never
 * run out. A reward that you can't spend is not a reward. See docs/lessons/05.
 */

/** Names and descriptions are in src/text. */
export interface Skill {
  /** What each rank costs. As many ranks as there are prices. */
  prices: readonly number[];
  /** Nobody mentions it before this. */
  since?: Flag;
  apply: (m: Modifiers, rank: number) => Partial<Modifiers>;
}

export const SLOTS = 5;

/** One value per rank. Rank 0 never gets here. */
const at = (rank: number, ...values: number[]): number => values[rank - 1]!;

// The first rank is for trying things out. The last one is for people who have made up their minds.
const CHEAP = [1, 3, 6];
const FAIR = [2, 4, 8];
const DEAR = [3, 6, 10];
// For after the dam, when the easy choices are all behind you.
const DIVINE = [6, 12, 20];

export const SKILLS = {
  // On the road.
  softShoes: { prices: CHEAP, apply: (m, r) => ({ encounterRate: m.encounterRate * at(r, 0.7, 0.5, 0.3) }) },
  loudWhistle: { prices: CHEAP, apply: (m, r) => ({ encounterRate: m.encounterRate * at(r, 1.3, 1.6, 2) }) },
  packedLunch: { prices: CHEAP, apply: (m, r) => ({ rest: m.rest + at(r, 0.08, 0.15, 0.25) }) },
  deepPockets: { prices: CHEAP, apply: (m, r) => ({ findRate: m.findRate + at(r, 0.08, 0.16, 0.25) }) },
  nightSchool: { prices: FAIR, apply: (m, r) => ({ xpRate: m.xpRate * at(r, 1.08, 1.16, 1.25) }) },
  goodExample: { prices: CHEAP, apply: (m, r) => ({ benchShare: m.benchShare + at(r, 0.1, 0.2, 0.3) }) },
  // In a fight.
  steadyHand: { prices: DEAR, apply: (m, r) => ({ extraDice: m.extraDice + at(r, 0.25, 0.5, 0.75) }) },
  luckyCape: { prices: FAIR, apply: (m, r) => ({ luckyBonus: m.luckyBonus + at(r, 0.04, 0.08, 0.12) }) },
  stiffUpperLip: { prices: FAIR, apply: (m, r) => ({ grit: m.grit + at(r, 0.1, 0.2, 0.3) }) },
  // One rank, one glory. With two you could open every battle with a hit worth three, and that was the whole fight.
  earlyBird: { prices: [5], apply: (m) => ({ startingGlory: m.startingGlory + 1 }) },
  // When you talk.
  silverTongue: { prices: FAIR, apply: (m, r) => ({ offerRate: m.offerRate * at(r, 1.1, 1.2, 1.3) }) },
  smallTalk: { prices: CHEAP, apply: (m, r) => ({ wrongOffer: m.wrongOffer * at(r, 1.4, 1.8, 2.2) }) },
  finePrint: { prices: FAIR, apply: (m, r) => ({ vowSaved: m.vowSaved + at(r, 0.2, 0.35, 0.5) }) },
  oldStories: { prices: DEAR, apply: (m, r) => ({ legendaryRate: m.legendaryRate * at(r, 2, 3, 4) }) },
  // What a Hero learns last. None of them makes a hit harder: they change who you meet, and what you keep.
  goldenEye: { prices: DIVINE, since: 'damMended', apply: (m, r) => ({ talent: m.talent + at(r, 6, 8.5, 11.4) }) },
  longTable: { prices: DIVINE, since: 'damMended', apply: (m, r) => ({ lessons: m.lessons + r }) },
  bottomless: { prices: DIVINE, since: 'damMended', apply: (m, r) => ({ itemSaved: m.itemSaved + at(r, 0.2, 0.35, 0.5) }) },
  midasGlove: { prices: DIVINE, since: 'damMended', apply: (m, r) => ({ nailRate: m.nailRate * at(r, 1.3, 1.6, 2) }) },
} satisfies Record<string, Skill>;

export type SkillId = keyof typeof SKILLS;
export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];
const skill = (id: SkillId): Skill => SKILLS[id];

/** The ones somebody has told you about. */
export const skillsIn = (flags: Flags): SkillId[] => SKILL_IDS.filter((id) => !skill(id).since || flags[skill(id).since!]);

/** How many ranks you have of each skill. Missing means none. */
export type Ranks = Partial<Record<SkillId, number>>;

export interface SkillBook {
  points: number;
  ranks: Ranks;
  equipped: SkillId[];
  /** Won since the last point that came from winning. */
  wins: number;
}

export const rankOf = (book: Pick<SkillBook, 'ranks'>, id: SkillId): number => book.ranks[id] ?? 0;
export const maxRank = (id: SkillId): number => skill(id).prices.length;
/** What the next rank costs, or undefined if there isn't one. */
export const priceOf = (book: Pick<SkillBook, 'ranks'>, id: SkillId): number | undefined => skill(id).prices[rankOf(book, id)];
export const canImprove = (book: SkillBook, id: SkillId): boolean => (priceOf(book, id) ?? Infinity) <= book.points;

/** Folds the skills in use into one record. They only add or multiply, so the order never matters. */
export function modifiersOf({ ranks, equipped }: Pick<SkillBook, 'ranks' | 'equipped'>): Modifiers {
  return equipped.reduce<Modifiers>((m, id) => (rankOf({ ranks }, id) > 0 ? { ...m, ...skill(id).apply(m, rankOf({ ranks }, id)) } : m), { ...NO_MODIFIERS });
}

/** Buys the next rank. The first one goes straight into a free slot, because that is why you bought it. */
export function improve(book: SkillBook, id: SkillId): SkillBook {
  if (!canImprove(book, id)) return book;
  const first = rankOf(book, id) === 0;
  return {
    ...book,
    points: book.points - priceOf(book, id)!,
    ranks: { ...book.ranks, [id]: rankOf(book, id) + 1 },
    equipped: first && book.equipped.length < SLOTS ? [...book.equipped, id] : book.equipped,
  };
}

/** One victory is a victory. Six are a reputation. */
export const WINS_PER_POINT = 6;
/**
 * Points are for new things: somebody you have never had in the Guild, a duel, a chapter. Doing the same thing again pays as well, but
 * slowly. When every fight paid a point, the best way to become a better Hero was to stand in the same field for an hour.
 */
export function afterFight(book: SkillBook, firstOfTheirKind: boolean): SkillBook {
  const wins = book.wins + 1;
  return { ...book, wins: wins % WINS_PER_POINT, points: book.points + Math.floor(wins / WINS_PER_POINT) + (firstOfTheirKind ? 1 : 0) };
}

export const canToggle = (book: SkillBook, id: SkillId): boolean => book.equipped.includes(id) || (rankOf(book, id) > 0 && book.equipped.length < SLOTS);

/** Puts a skill to use, or gives it a rest. */
export function toggle(book: SkillBook, id: SkillId): SkillBook {
  if (!canToggle(book, id)) return book;
  return { ...book, equipped: book.equipped.includes(id) ? book.equipped.filter((other) => other !== id) : [...book.equipped, id] };
}

/**
 * What you can lay on the altar once there is something to be thankful for: points, for things. It is never the best use of a point while
 * there is still a skill to learn, and it is always a use.
 */
export const OFFERINGS: readonly { price: number; gives: Pick<Prize, 'items' | 'vows'> }[] = [
  { price: 2, gives: { items: { spark: 1 } } },
  { price: 3, gives: { items: { candle: 1 } } },
  { price: 3, gives: { vows: { gold: 1 } } },
  { price: 4, gives: { items: { fig: 1 } } },
  { price: 6, gives: { items: { lantern: 1 } } },
];
export const canOffer = (book: SkillBook, price: number): boolean => book.points >= price;
