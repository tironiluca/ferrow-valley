import { BEATS, VOWS, SPECIES, STRONG, WEAK } from '../data/creatures.ts';
import { evenGifts, MOST, powerOf } from './gifts.ts';
import { firstMoves, learnAt, movesAfterGrowing } from './moves.ts';
import { TRAINED_STATS, type Creature, type ElementId, type Gifts, type Move, type MoveId, type SpeciesId, type Stats, type TrainedStat, type Training, type VowKind, type Want } from './types.ts';
import { NO_MODIFIERS, type Modifiers } from './modifiers.ts';
import { leapChances, leapsAt, leapsOf, MOST_TRAINING, practise, TRAINING, untrained } from './practice.ts';
import type { Rng } from './rng.ts';

/**
 * Level 5 is 1.0, and each level adds 3% of the base.
 * Level counts three times in a fight (HP, attack, defence), so small changes here are big ones.
 */
export const growth = (level: number): number => 0.85 + level * 0.03;

export const MAX_LEVEL = 100;

/**
 * HP triples on the way to level 100, but the best moves only get half as strong again. Without this, every fight up there would take
 * three times as long as down here. It counts both levels the same, so it never helps one side.
 */
export const pace = (a: number, b: number): number => 1 + Math.max(0, (a + b) / 2 - 13) * 0.016;

/** How much of a species is there at this level. For nearly everybody that is all of it. */
export function awake(species: SpeciesId, level: number): number {
  const { wakes } = SPECIES[species];
  return wakes ? wakes.share + (1 - wakes.share) * clamp((level - wakes.from) / (wakes.by - wakes.from), 0, 1) : 1;
}

export function statsOf(creature: Creature): Stats {
  const base = SPECIES[creature.species].stats;
  const there = growth(creature.level) * awake(creature.species, creature.level);
  const born = (stat: keyof Stats) => base[stat] * there * (creature.gifts[stat] / 100);
  const trained = TRAINED_STATS.map((stat) => [stat, born(stat) * (1 + TRAINING * creature.training[stat])]);
  return { ...(Object.fromEntries(trained) as Record<TrainedStat, number>), hp: Math.round(born('hp')) };
}

/** All of it added up: gifts, level and leaps. The grade only knows about the gifts, so it says what somebody could be, and this says what they are. */
export const strengthOf = (creature: Creature): number => Math.round(Object.values(statsOf(creature)).reduce((sum, stat) => sum + stat, 0));

/** What one of these usually is by now: no gifts either way, and every leap taken, spread the way the dice are loaded. */
export const usualStrength = (species: SpeciesId, level: number): number => strengthAt(createCreature(species, level), level);

/**
 * The same one at another level, with the leaps it already has where they are, and the ones it hasn't had yet spread the way the dice are loaded.
 * Strength grows with every level, so on its own it only says who has been around for longer. Put everybody on the same level, and you can see
 * who is worth taking along.
 */
export function strengthAt(creature: Creature, level: number): number {
  const there = { ...creature, level };
  // What it is learning right now is gone with the next leap. It says nothing about the forty after that.
  const chances = leapChances({ ...there, lessons: untrained() });
  const left = Math.max(0, leapsAt(level) - leapsOf(creature));
  const stats = statsOf({ ...there, training: untrained() });
  return Math.round(chances.reduce((sum, { stat, weight }) => sum + stats[stat] * TRAINING * Math.min(MOST_TRAINING - creature.training[stat], weight * left), strengthOf(there)));
}
/** What it would have turned into by then, if it stays with somebody it likes. */
export const grownAt = (species: SpeciesId, level: number): SpeciesId => {
  const { evolution } = SPECIES[species];
  return evolution?.into && level >= evolution.level ? grownAt(evolution.into, level) : species;
};
/** The yardstick: everybody at the top, and grown up. */
export const promiseOf = (creature: Creature): number => strengthAt({ ...creature, species: grownAt(creature.species, MAX_LEVEL) }, MAX_LEVEL);

/** As far as each stat could still go at this level, if every leap went there. HP never leaps. */
export const peakOf = (creature: Creature): Stats => statsOf({ ...creature, training: Object.fromEntries(TRAINED_STATS.map((stat) => [stat, MOST_TRAINING])) as Training });

/** The most anybody could have of one stat at this level. It is where the charts on the info page end. Legends don't count: they go past it. */
export const bestOf = (stat: keyof Stats, level: number): number =>
  Math.max(...Object.values(SPECIES).filter(({ legendary }) => !legendary).map(({ stats }) => stats[stat])) * growth(level) * (MOST / 100) * (stat === 'hp' ? 1 : 1 + TRAINING * MOST_TRAINING);

/** Without gifts it is exactly what the species says, which is what the tests want. */
export function createCreature(species: SpeciesId, level: number, want: Want = 'company', gifts: Gifts = evenGifts()): Creature {
  const creature: Creature = { species, level, xp: 0, want, gifts: { ...gifts }, moves: firstMoves(species, level), offered: [], hp: 0, training: untrained(), lessons: untrained() };
  return { ...creature, hp: statsOf(creature).hp };
}

export function effectiveness(attack: ElementId, target: ElementId): number {
  if (BEATS[attack].includes(target)) return STRONG;
  if (BEATS[target].includes(attack)) return WEAK;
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
  return Math.max(1, Math.round((move.power / 10) * ratio * type * spread * pace(attacker.level, defender.level) * (1 + GLORY_POWER * glory)));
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

/** What reading somebody correctly is worth. The other side of it is `wrongOffer`, in modifiers.ts. */
export const FITS = 1.25;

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
  const fit = offer === wild.want ? FITS : m.wrongOffer;
  const base = (0.1 + 0.6 * respect(wild)) * fit * appeal(speaker, wild) * SPECIES[wild.species].recruitRate * VOWS[vow].rate;
  return Math.min(0.95, base * m.offerRate * (1 + GLORY_PERSUASION * glory));
}

/** What a fair fight is worth. Both sides of the curve are written in these, so the curve can be read in fights and not in points. */
const LESSON = 8;
/** Base XP target in pre-bonus fair fights. Keep the written XP thresholds and existing saves intact. */
export const fightsFor = (level: number): number => 0.8 * Math.sqrt(level);
export const xpToNext = (level: number): number => Math.round(LESSON * level * fightsFor(level));
/** Beyond the story, a worthy opponent teaches more. Equal-level encounters plateau at about 3.6 wins per level. */
export const lateRewardMultiplier = (level: number): number => Math.max(1, Math.sqrt(level / 20));
/** Somebody stronger than usual teaches you more than usual; weak opponents cannot grant the late-game bonus. */
export const xpReward = (wild: Creature): number => Math.round(LESSON * wild.level * powerOf(wild) * lateRewardMultiplier(wild.level));
/**
 * How much of that sticks. From somebody your own size, all of it. From somebody ten levels below you, hardly anything, so an easy
 * place stops being worth your time long before it stops being easy, and nobody has to put up a sign. It works both ways: whoever
 * is behind catches up.
 */
export const attention = (learner: number, teacher: number): number => Math.min(1.5, ((2 * teacher + 10) / (teacher + learner + 10)) ** 3.5);
/** Behind by more than three levels in a mature fight? The bench learns more, but never more than the active learner's share. */
export function benchRate(learner: number, teacher: number, base: number): number {
  return teacher < 20 ? base : Math.min(1, base + Math.min(0.25, Math.max(0, teacher - learner - 3) * 0.035));
}

/** The same arithmetic for an actual battle, its previews and a balance simulation. */
export function battleXp(learner: number, wild: Creature, active: boolean, modifiers: Pick<Modifiers, 'xpRate' | 'benchShare'> = NO_MODIFIERS): number {
  const full = Math.round(xpReward(wild) * modifiers.xpRate);
  const share = active ? 1 : benchRate(learner, wild.level, modifiers.benchShare);
  return Math.max(1, Math.round(full * share * attention(learner, wild.level)));
}

/** What is left in the grass afterwards. A cup of tea costs about one fight. */
export const nailsFor = (wild: Creature): number => 2 + Math.ceil(wild.level / 2);

/** Returns a levelled copy, how many levels were gained, which stats took a leap, and which moves came with them. New HP is added, never lost. */
export function gainXp(creature: Creature, amount: number, rng: Rng): { creature: Creature; levels: number; leaps: TrainedStat[]; learned: MoveId[] } {
  let next = { ...creature, xp: creature.xp + amount };
  const leaps: TrainedStat[] = [];
  const learned: MoveId[] = [];
  let levels = 0;
  while (next.level < MAX_LEVEL && next.xp >= xpToNext(next.level)) {
    const before = statsOf(next).hp;
    next.xp -= xpToNext(next.level);
    next.level += 1;
    const lucky = practise(next, leapsAt(next.level) - leapsAt(next.level - 1), rng);
    next = lucky.creature;
    leaps.push(...lucky.leaps);
    levels += 1;
    if (next.hp > 0) next.hp += statsOf(next).hp - before;
    const lesson = learnAt(next);
    next = lesson.creature;
    learned.push(...lesson.learned);
  }
  if (next.level === MAX_LEVEL) next.xp = 0;
  return { creature: next, levels, leaps, learned };
}

export type Change = { kind: 'evolve'; into: SpeciesId } | { kind: 'refuse' };

/** Is something about to happen to this creature? */
export function changeOf(creature: Creature): Change | undefined {
  const { evolution } = SPECIES[creature.species];
  if (!evolution || creature.level < evolution.level) return undefined;
  return evolution.into ? { kind: 'evolve', into: evolution.into } : { kind: 'refuse' };
}

/** Same creature, new shape: level, leaps, moves and wounds all stay. */
export function evolve(creature: Creature, into: SpeciesId): Creature {
  const next = { ...creature, species: into, ...movesAfterGrowing(creature, into) };
  delete next.waitedAt;
  if (creature.hp > 0) next.hp = creature.hp + statsOf(next).hp - statsOf(creature).hp;
  return next;
}
