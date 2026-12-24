import { NO_MODIFIERS, type Modifiers } from '../core/modifiers.ts';

/*
 * Courier skills: learned once with skill points, then equipped in a few slots, and swapped for free.
 * Points decide what you can do. Slots decide what you do today. The second one is where the choices are.
 */

export type SkillId =
  | 'softShoes' | 'loudWhistle' | 'steadyHand' | 'silverTongue' | 'smallTalk' | 'earlyBird' | 'nightSchool' | 'oldStories';

export interface Skill {
  name: string;
  detail: string;
  cost: number;
  apply: (m: Modifiers) => Partial<Modifiers>;
}

export const SLOTS = 3;

export const SKILLS: Record<SkillId, Skill> = {
  softShoes: { name: 'Soft Shoes', detail: 'Half as many encounters', cost: 1, apply: (m) => ({ encounterRate: m.encounterRate * 0.5 }) },
  loudWhistle: { name: 'Loud Whistle', detail: 'Twice as many encounters', cost: 1, apply: (m) => ({ encounterRate: m.encounterRate * 2 }) },
  steadyHand: { name: 'Steady Hand', detail: 'Damage rolls twice, keeps the best', cost: 2, apply: (m) => ({ extraDice: m.extraDice + 1 }) },
  silverTongue: { name: 'Silver Tongue', detail: 'Offers are 30% more convincing', cost: 2, apply: (m) => ({ offerRate: m.offerRate * 1.3 }) },
  smallTalk: { name: 'Small Talk', detail: 'A wrong offer still half works', cost: 1, apply: (m) => ({ wrongOffer: m.wrongOffer * 2 }) },
  // One, not two: with two you could open every battle with a full three-stamp hit, and that was the whole fight.
  earlyBird: { name: 'Early Bird', detail: 'Start battles with 1 more stamp', cost: 1, apply: (m) => ({ startingStamps: m.startingStamps + 1 }) },
  nightSchool: { name: 'Night School', detail: '50% more XP', cost: 2, apply: (m) => ({ xpRate: m.xpRate * 1.5 }) },
  oldStories: { name: 'Old Stories', detail: 'Legendary three times as likely', cost: 3, apply: (m) => ({ legendaryRate: m.legendaryRate * 3 }) },
};

/** Folds the equipped skills into one record. They only add or multiply, so the order never matters. */
export function modifiersOf(equipped: readonly SkillId[]): Modifiers {
  return equipped.reduce<Modifiers>((m, id) => ({ ...m, ...SKILLS[id].apply(m) }), { ...NO_MODIFIERS });
}

export interface SkillBook {
  points: number;
  learned: SkillId[];
  equipped: SkillId[];
}

export type SkillStatus = 'locked' | 'affordable' | 'learned' | 'equipped';

export function statusOf(book: SkillBook, id: SkillId): SkillStatus {
  if (book.equipped.includes(id)) return 'equipped';
  if (book.learned.includes(id)) return 'learned';
  return book.points >= SKILLS[id].cost ? 'affordable' : 'locked';
}

/** One button does the next sensible thing: learn, equip or take off. Returns a new book. */
export function pressSkill(book: SkillBook, id: SkillId): SkillBook {
  const hasSlot = book.equipped.length < SLOTS;
  switch (statusOf(book, id)) {
    case 'locked':
      return book;
    case 'affordable':
      return {
        points: book.points - SKILLS[id].cost,
        learned: [...book.learned, id],
        equipped: hasSlot ? [...book.equipped, id] : book.equipped,
      };
    case 'learned':
      return hasSlot ? { ...book, equipped: [...book.equipped, id] } : book;
    case 'equipped':
      return { ...book, equipped: book.equipped.filter((other) => other !== id) };
  }
}
