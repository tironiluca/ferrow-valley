import type { Creature, Gifts } from './types.ts';
import type { Rng } from './rng.ts';

/*
 * No two creatures of a species are the same. Each stat is somewhere between 80% and 120% of what its species usually has,
 * and it stays like that for life: through levels, leaps and growing up.
 *
 * Eight separate rolls would nearly always average out to "about normal", and then the grade would mean nothing. So first there is
 * one roll for how gifted somebody is, and then one more for each stat. The first is two dice added up, so that most of them are
 * somewhere in the middle, and an S is worth telling somebody about.
 */
export const LEAST = 80;
export const MOST = 120;
const SWING = 10;

export const evenGifts = (): Gifts => ({ hp: 100, attack: 100, defence: 100, spirit: 100, resolve: 100, speed: 100, luck: 100, charm: 100 });

/** The worst that the first roll can be, from -10 to 10. Legends are not born average. */
export const COMMON = -SWING;
export function rollGifts(rng: Rng, talent = COMMON): Gifts {
  const overall = talent + ((rng() + rng()) / 2) * (SWING - talent);
  const gifts = evenGifts();
  for (const stat of Object.keys(gifts) as (keyof Gifts)[]) gifts[stat] = Math.round(100 + overall + (rng() * 2 - 1) * SWING);
  return gifts;
}

/** How strong somebody is compared to what is normal for their species and level: 1 is exactly normal. */
export function powerOf({ gifts }: Pick<Creature, 'gifts'>): number {
  const all = Object.values(gifts);
  return all.reduce((sum, gift) => sum + gift, 0) / all.length / 100;
}

export const GRADES = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'S+'] as const;
export type Grade = (typeof GRADES)[number];
/** The least a grade asks for. One in twenty gets an S, and one in a hundred an S+. You only find out once somebody has joined you. */
const FROM: Record<Grade, number> = { F: 0, E: 0.92, D: 0.95, C: 0.98, B: 1.02, A: 1.05, S: 1.08, 'S+': 1.105 };

export const gradeOf = (creature: Pick<Creature, 'gifts'>): Grade => [...GRADES].reverse().find((grade) => powerOf(creature) >= FROM[grade])!;
