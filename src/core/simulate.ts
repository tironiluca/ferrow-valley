import { activeOf, isOver, MAX_SPEND, startBattle, step, type BattleState } from './battle.ts';
import { legendaryChance } from './encounter.ts';
import { createCreature, effectiveness, gainXp, hitChance, movesOf, xpReward } from './formulas.ts';
import { NO_MODIFIERS, type Modifiers } from './modifiers.ts';
import { SPECIES } from '../data/creatures.ts';
import { seededRng } from './rng.ts';
import type { SpeciesId } from './types.ts';

export interface Matchup {
  winRate: number;
  /** Average turns per battle: how long a fight feels. */
  turns: number;
}

/** Stand-in for a sensible player: the attack with the best expected damage. */
function bestMove(state: BattleState, stamps: number): number {
  const target = SPECIES[state.wild.species].element;
  const scores = movesOf(activeOf(state)).map((m) => m.power * hitChance(m, stamps) * effectiveness(m.element, target));
  return scores.indexOf(Math.max(...scores));
}

/** One-on-one, fought many times. The seed is fixed so two runs only differ if the data did. */
export function simulate(
  ally: { species: SpeciesId; level: number },
  wild: { species: SpeciesId; level: number },
  modifiers: Modifiers = NO_MODIFIERS,
  battles = 2000,
): Matchup {
  const rng = seededRng(1);
  let wins = 0;
  let turns = 0;
  for (let i = 0; i < battles; i++) {
    let state = startBattle([createCreature(ally.species, ally.level)], createCreature(wild.species, wild.level), { modifiers });
    while (!isOver(state)) {
      const stamps = state.stamps >= MAX_SPEND ? MAX_SPEND : 0;
      state = step(state, { type: 'move', index: bestMove(state, stamps), stamps }, rng).state;
      turns++;
    }
    if (state.phase === 'won') wins++;
  }
  return { winRate: wins / battles, turns: turns / battles };
}

/** Won battles needed to get from one level to another. On the bench a creature earns half. */
export function battlesToReach(from: number, to: number, wildLevel: number, bench = false): number {
  let creature = createCreature('thatchling', from);
  const reward = xpReward(createCreature('thatchling', wildLevel));
  let battles = 0;
  for (; creature.level < to; battles++) creature = gainXp(creature, bench ? Math.floor(reward / 2) : reward).creature;
  return battles;
}

/** How many encounters until a given share of players has met the legendary. No dice needed: this is exact. */
export function encountersUntilLegendary(share: number, modifiers: Modifiers = NO_MODIFIERS): number {
  let stillLooking = 1;
  for (let missed = 0; ; missed++) {
    stillLooking *= 1 - legendaryChance(missed, modifiers);
    if (1 - stillLooking >= share) return missed + 1;
  }
}
