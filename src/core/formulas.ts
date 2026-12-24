import { BEATS, MOVES, SPECIES, STRONG, WEAK } from '../data/creatures.ts';
import type { Creature, ElementId, Move, SpeciesId, Stats, Want } from './types.ts';
import { NO_MODIFIERS, type Modifiers } from './modifiers.ts';
import type { Rng } from './rng.ts';

/**
 * Level 5 is 1.0, and each level adds 3% of the base.
 * Level counts three times in a fight (HP, attack, defence), so small changes here are big ones.
 */
export const growth = (level: number): number => 0.85 + level * 0.03;

export function statsOf(creature: Pick<Creature, 'species' | 'level'>): Stats {
  const base = SPECIES[creature.species].stats;
  const scale = growth(creature.level);
  return {
    hp: Math.round(base.hp * scale),
    attack: base.attack * scale,
    defence: base.defence * scale,
    speed: base.speed * scale,
  };
}

export function createCreature(species: SpeciesId, level: number, want: Want = 'company'): Creature {
  return { species, level, xp: 0, want, hp: statsOf({ species, level }).hp };
}

export function movesOf(creature: Creature): Move[] {
  return SPECIES[creature.species].moves.filter((m) => m.level <= creature.level).map((m) => MOVES[m.id]);
}

export function effectiveness(attack: ElementId, target: ElementId): number {
  if (BEATS[attack] === target) return STRONG;
  if (BEATS[target] === attack) return WEAK;
  return 1;
}

/**
 * `luck` is 0..1 and swings damage by 30% either way. That is wide on purpose: with a narrow spread
 * the same side wins nearly every time, and an underdog has no hope. See docs/lessons/01.
 */
export function damage(attacker: Creature, defender: Creature, move: Move, luck: number, stamps = 0): number {
  const ratio = statsOf(attacker).attack / statsOf(defender).defence;
  const type = effectiveness(move.element, SPECIES[defender.species].element);
  const spread = 0.7 + 0.6 * luck;
  return Math.max(1, Math.round((move.power / 10) * ratio * type * spread * (1 + STAMP_POWER * stamps)));
}

/** What one stamp adds. Spending also costs you the stamp you would have gained, so saving up pays off. */
export const STAMP_POWER = 0.35;
export const STAMP_ACCURACY = 0.1;
export const STAMP_PERSUASION = 0.25;

export function hitChance(move: Move, stamps: number): number {
  return Math.min(1, move.accuracy + STAMP_ACCURACY * stamps);
}

/**
 * Advantage and disadvantage. `edge` 1 = best of two rolls, -1 = worst of two, 0 = a single roll.
 * It shifts the average from 0.5 to 0.67 or 0.33 but never leaves 0..1, so it cannot break the balance.
 */
export function rollLuck(edge: number, rng: Rng): number {
  const rolls = Array.from({ length: Math.abs(edge) + 1 }, () => rng());
  return edge < 0 ? Math.min(...rolls) : Math.max(...rolls);
}

/** 0 = untouched, 1 = on its last legs. */
export function respect(wild: Creature): number {
  return 1 - wild.hp / statsOf(wild).hp;
}

/**
 * Two inputs, two different player skills: sparring well raises respect, paying attention gets the offer right.
 * A wrong offer is still possible late on, so a misread costs you turns and not the creature.
 */
export function recruitChance(wild: Creature, offer: Want, stamps = 0, m: Modifiers = NO_MODIFIERS): number {
  const fit = offer === wild.want ? 1.25 : m.wrongOffer;
  const base = (0.1 + 0.6 * respect(wild)) * fit * SPECIES[wild.species].recruitRate;
  return Math.min(0.95, base * m.offerRate * (1 + STAMP_PERSUASION * stamps));
}

export const xpToNext = (level: number): number => level * 10;
export const xpReward = (wild: Creature): number => wild.level * 8;

/** Returns a levelled copy and how many levels were gained. New HP is added, never lost. */
export function gainXp(creature: Creature, amount: number): { creature: Creature; levels: number } {
  const next = { ...creature, xp: creature.xp + amount };
  let levels = 0;
  while (next.xp >= xpToNext(next.level)) {
    const before = statsOf(next).hp;
    next.xp -= xpToNext(next.level);
    next.level += 1;
    levels += 1;
    if (next.hp > 0) next.hp += statsOf(next).hp - before;
  }
  return { creature: next, levels };
}
