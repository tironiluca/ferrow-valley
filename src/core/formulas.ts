import { BEATS, VOWS, MOVES, SPECIES, STRONG, WEAK } from '../data/creatures.ts';
import { TRAINED_STATS, type Creature, type ElementId, type Move, type SpeciesId, type Stats, type TrainedStat, type Training, type VowKind, type Want } from './types.ts';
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
  const trained = TRAINED_STATS.map((stat) => [stat, base[stat] * scale * (1 + TRAINING * creature.training[stat])]);
  return { ...(Object.fromEntries(trained) as Record<TrainedStat, number>), hp: Math.round(base.hp * scale) };
}

export const untrained = (): Training => Object.fromEntries(TRAINED_STATS.map((stat) => [stat, 0])) as Training;

export function createCreature(species: SpeciesId, level: number, want: Want = 'company'): Creature {
  const creature = { species, level, xp: 0, want, hp: 0, points: 0, training: untrained() };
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

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

/** Every stat meets another one, and only the ratio counts. So a level is worth the same early and late in the game. */
const contest = (mine: Creature, stat: TrainedStat, theirs: Creature, against: TrainedStat): number => statsOf(mine)[stat] / statsOf(theirs)[against];

/** What a move has to get through. */
export function guardAgainst(move: Move, defender: Creature): 'defence' | 'resolve' {
  if (move.effect?.kind === 'pierce') return statsOf(defender).defence <= statsOf(defender).resolve ? 'defence' : 'resolve';
  return move.by === 'body' ? 'defence' : 'resolve';
}

/** The guard that is clearly weaker, if there is one. */
export function softSpot(creature: Creature): 'defence' | 'resolve' | undefined {
  const { defence, resolve } = statsOf(creature);
  if (Math.max(defence, resolve) / Math.min(defence, resolve) < 1.08) return undefined;
  return defence < resolve ? 'defence' : 'resolve';
}

/** A lucky hit is half as strong again. */
export const LUCKY = 1.5;

/** Evenly matched, one hit in eight is a lucky one. Luck works twice: more of them for you, and fewer for the other side. */
export function luckyChance(attacker: Creature, defender: Creature): number {
  return clamp(0.12 + 0.8 * (contest(attacker, 'luck', defender, 'luck') - 1), 0.02, 0.5);
}

/** Half of the speed advantage, up to one in five. Without this, Speed was only worth something at the moment you overtook somebody. */
export function dodgeChance(attacker: Creature, defender: Creature): number {
  return clamp(0.5 * (contest(defender, 'speed', attacker, 'speed') - 1), 0, 0.2);
}

/**
 * `luck` is 0..1 and swings damage by 30% either way. That is wide on purpose: with a narrow spread
 * the same side wins nearly every time, and an underdog has no hope. See docs/lessons/01.
 */
export function damage(attacker: Creature, defender: Creature, move: Move, luck: number, glory = 0): number {
  const ratio = contest(attacker, move.by === 'body' ? 'attack' : 'spirit', defender, guardAgainst(move, defender));
  const type = effectiveness(move.element, SPECIES[defender.species].element);
  const spread = 0.7 + 0.6 * luck;
  return Math.max(1, Math.round((move.power / 10) * ratio * type * spread * (1 + GLORY_POWER * glory)));
}

/** What a move does on an average day. */
export const typicalDamage = (attacker: Creature, defender: Creature, move: Move, glory = 0): number => damage(attacker, defender, move, 0.5, glory);

/** What one glory adds. Spending also costs you the one you would have gained, so saving up pays off. */
export const GLORY_POWER = 0.35;
export const GLORY_ACCURACY = 0.1;
export const GLORY_PERSUASION = 0.25;

export function hitChance(attacker: Creature, defender: Creature, move: Move, glory: number): number {
  if (move.accuracy === 1) return 1;
  return Math.min(1, move.accuracy - dodgeChance(attacker, defender) + GLORY_ACCURACY * glory);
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

/** Whoever is standing next to you does the talking. Charm against Resolve: some take more convincing than others. */
export const appeal = (speaker: Creature, wild: Creature): number => clamp(contest(speaker, 'charm', wild, 'resolve'), 0.6, 1.6);

/** What a move like Puppy Eyes does for the next vow. */
export const SWAYED = 1.6;

/**
 * Two inputs, two different player skills: sparring well raises respect, paying attention gets the offer right.
 * A wrong offer is still possible late on, so a misread costs you turns and not the creature.
 */
export function recruitChance(
  speaker: Creature,
  wild: Creature,
  offer: Want,
  glory = 0,
  m: Modifiers = NO_MODIFIERS,
  vow: VowKind = 'plain',
): number {
  const fit = offer === wild.want ? 1.25 : m.wrongOffer;
  const base = (0.1 + 0.6 * respect(wild)) * fit * appeal(speaker, wild) * SPECIES[wild.species].recruitRate * VOWS[vow].rate;
  return Math.min(0.95, base * m.offerRate * (1 + GLORY_PERSUASION * glory));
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

/** All points back, whenever you like. Trying things out is how you learn what they do. */
export function untrain(creature: Creature): Creature {
  const spent = Object.values(creature.training).reduce((sum, n) => sum + n, 0);
  return { ...creature, points: creature.points + spent, training: untrained() };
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
