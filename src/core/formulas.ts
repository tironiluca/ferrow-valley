import { BEATS, LETTERS, MOVES, SPECIES, STRONG, WEAK } from '../data/creatures.ts';
import type { Creature, ElementId, LetterKind, Move, SpeciesId, Stats, TrainedStat, Want } from './types.ts';
import { NO_MODIFIERS, type Modifiers } from './modifiers.ts';
import type { Rng } from './rng.ts';

/**
 * Level 5 is 1.0, and each level adds 3% of the base.
 * Level counts three times in a fight (HP, attack, defence), so small changes here are big ones.
 */
export const growth = (level: number): number => 0.85 + level * 0.03;

/** One training point is worth a bit more than a level, but only in one stat. */
export const TRAINING = 0.04;
export const MAX_LEVEL = 20;

export function statsOf(creature: Creature): Stats {
  const base = SPECIES[creature.species].stats;
  const scale = growth(creature.level);
  const trained = (stat: TrainedStat) => base[stat] * scale * (1 + TRAINING * creature.training[stat]);
  return {
    hp: Math.round(base.hp * scale),
    attack: trained('attack'),
    defence: trained('defence'),
    speed: trained('speed'),
  };
}

export function createCreature(species: SpeciesId, level: number, want: Want = 'company'): Creature {
  const creature = { species, level, xp: 0, want, hp: 0, points: 0, training: { attack: 0, defence: 0, speed: 0 } };
  return { ...creature, hp: statsOf(creature).hp };
}

export function movesOf(creature: Creature): Move[] {
  return SPECIES[creature.species].moves
    .filter((m) => m.level <= creature.level && creature.level < (m.until ?? Infinity))
    .map((m) => MOVES[m.id]);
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
export function recruitChance(
  wild: Creature,
  offer: Want,
  stamps = 0,
  m: Modifiers = NO_MODIFIERS,
  letter: LetterKind = 'plain',
): number {
  const fit = offer === wild.want ? 1.25 : m.wrongOffer;
  const base = (0.1 + 0.6 * respect(wild)) * fit * SPECIES[wild.species].recruitRate * LETTERS[letter].rate;
  return Math.min(0.95, base * m.offerRate * (1 + STAMP_PERSUASION * stamps));
}

/** The first levels come quickly and later ones take longer, but rewards grow too, so it never becomes a wall. */
export const xpToNext = (level: number): number => level * 10;
export const xpReward = (wild: Creature): number => wild.level * 8;

/** Returns a levelled copy and how many levels were gained. New HP is added, never lost. */
export function gainXp(creature: Creature, amount: number): { creature: Creature; levels: number } {
  const next = { ...creature, xp: creature.xp + amount };
  let levels = 0;
  while (next.level < MAX_LEVEL && next.xp >= xpToNext(next.level)) {
    const before = statsOf(next).hp;
    next.xp -= xpToNext(next.level);
    next.level += 1;
    next.points += 1;
    levels += 1;
    if (next.hp > 0) next.hp += statsOf(next).hp - before;
  }
  if (next.level === MAX_LEVEL) next.xp = 0;
  return { creature: next, levels };
}

export function train(creature: Creature, stat: TrainedStat): Creature {
  if (creature.points <= 0) return creature;
  return { ...creature, points: creature.points - 1, training: { ...creature.training, [stat]: creature.training[stat] + 1 } };
}

export type Change = { kind: 'evolve'; into: SpeciesId } | { kind: 'refuse' };

/** Is something about to happen to this creature? */
export function changeOf(creature: Creature): Change | undefined {
  const { evolution } = SPECIES[creature.species];
  if (!evolution || creature.level < evolution.level) return undefined;
  return evolution.into ? { kind: 'evolve', into: evolution.into } : { kind: 'refuse' };
}

/** Same creature, new shape: level, training and wounds all stay. */
export function evolve(creature: Creature, into: SpeciesId): Creature {
  const next = { ...creature, species: into };
  delete next.waitedAt;
  if (creature.hp > 0) next.hp = creature.hp + statsOf(next).hp - statsOf(creature).hp;
  return next;
}
