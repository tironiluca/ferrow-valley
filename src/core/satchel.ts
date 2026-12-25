import { ITEM_EFFECTS } from '../data/items.ts';
import { gainXp, MAX_LEVEL, statsOf, xpToNext } from './formulas.ts';
import { MOST } from './gifts.ts';
import type { Rng } from './rng.ts';
import type { Creature, Gifts, ItemId, MoveId } from './types.ts';

/*
 * What the things in your satchel do while nobody is fighting. In a fight they cost a turn, and out here they cost nothing but the
 * thing itself. What they do in a fight is in battle.ts, with everything else that happens there.
 */

/** Would it do anything at all? Nothing in here is ever wasted by accident. */
export function helps(item: ItemId, creature: Creature): boolean {
  switch (ITEM_EFFECTS[item].kind) {
    case 'heal': return creature.hp > 0 && creature.hp < statsOf(creature).hp;
    case 'revive': return creature.hp <= 0;
    case 'level': return creature.level < MAX_LEVEL;
    case 'gifts':
    case 'mend': return Object.values(creature.gifts).some((gift) => gift < MOST);
    default: return false;
  }
}

/** As if it had been born like this. Nobody ever gets worse, and nobody gets hurt. */
function born(creature: Creature, better: (gift: [stat: string, gift: number]) => number): Creature {
  const gifts = Object.fromEntries(Object.entries(creature.gifts).map(([stat, gift]) => [stat, Math.max(gift, Math.min(MOST, better([stat, gift])))])) as Gifts;
  const next = { ...creature, gifts };
  return { ...next, hp: creature.hp > 0 ? creature.hp + statsOf(next).hp - statsOf(creature).hp : 0 };
}

/** The same creature afterwards, and what it learned on the way. */
export function treat(item: ItemId, creature: Creature, rng: Rng): { creature: Creature; learned: MoveId[] } {
  const effect = ITEM_EFFECTS[item];
  const max = statsOf(creature).hp;
  if (!helps(item, creature)) return { creature, learned: [] };
  switch (effect.kind) {
    case 'heal':
    case 'revive': return { creature: { ...creature, hp: Math.min(max, creature.hp + Math.round(max * effect.ratio)) }, learned: [] };
    case 'level': {
      // What it had already learned towards the next level is not lost.
      const { creature: grown, learned } = gainXp({ ...creature, xp: 0 }, xpToNext(creature.level), rng);
      return { creature: grown.level < MAX_LEVEL ? { ...grown, xp: Math.min(creature.xp, xpToNext(grown.level) - 1) } : grown, learned };
    }
    case 'gifts': {
      const more = effect.amount + Math.floor(rng() * ((effect.upTo ?? effect.amount) - effect.amount + 1));
      return { creature: born(creature, ([, gift]) => gift + more), learned: [] };
    }
    case 'mend': {
      const weakest = Object.entries(creature.gifts).sort(([, a], [, b]) => a - b).slice(0, effect.gifts).map(([stat]) => stat);
      return { creature: born(creature, ([stat, gift]) => (weakest.includes(stat) ? MOST : gift)), learned: [] };
    }
    default: return { creature, learned: [] };
  }
}
