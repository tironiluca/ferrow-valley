import { SPECIES } from '../data/creatures.ts';
import { pickWeighted, type Rng } from './rng.ts';
import { TRAINED_STATS, type Creature, type SpeciesId, type TrainedStat, type Training } from './types.ts';

/** One leap is worth a bit more than a level, but only in one stat. After twelve, that stat has come as far as it goes. */
export const TRAINING = 0.04;
export const MOST_TRAINING = 12;

/** Whoever has missed a leap makes up for it after this many lessons. */
export const LESSONS_FOR_A_LEAP = 3;

/** How many leaps somebody has coming by a level: one each at first, and later one for every third. It is enough for three stats and a bit, never for all. */
export const leapsAt = (level: number): number => Math.min(level, 20) - 1 + Math.max(0, Math.floor(level / 3) - 6);

export const untrained = (): Training => Object.fromEntries(TRAINED_STATS.map((stat) => [stat, 0])) as Training;

const sum = (counts: Training): number => Object.values(counts).reduce((total, n) => total + n, 0);
export const leapsOf = (creature: Creature): number => sum(creature.training);
/** What it missed while nobody was cheering. */
export const leapsOwed = (creature: Creature): number => Math.max(0, leapsAt(creature.level) - leapsOf(creature));

/** What everybody has on average, so that "good at it" can mean "better at it than others". */
const usual = Object.fromEntries(
  TRAINED_STATS.map((stat) => [stat, Object.values(SPECIES).reduce((total, { stats }) => total + stats[stat], 0) / Object.keys(SPECIES).length]),
) as Training;

/** What you learn from beating one of these: whatever it is unusually good at. After ten bats, you are quicker. */
export const teaches = (species: SpeciesId): TrainedStat =>
  TRAINED_STATS.reduce((best, stat) => (SPECIES[species].stats[stat] / usual[stat] > SPECIES[species].stats[best] / usual[best] ? stat : best));

/**
 * Where the next leap may go. The dice are loaded towards what the species is good at, or an owl would end up as a wrestler. And they
 * are loaded again with every lesson since the last leap, so who you fight decides what you turn into. You never fill in a form:
 * the first version had one, and it was the least heroic page in the game.
 */
export function leapChances(creature: Creature): { stat: TrainedStat; weight: number }[] {
  const { stats } = SPECIES[creature.species];
  const table = TRAINED_STATS.filter((stat) => creature.training[stat] < MOST_TRAINING).map((stat) => ({ stat, weight: stats[stat] ** 2 * (1 + creature.lessons[stat]) }));
  const total = table.reduce((all, { weight }) => all + weight, 0);
  return table.map(({ stat, weight }) => ({ stat, weight: weight / total }));
}

/** It is still a roll, so no two that grow up next to each other turn out the same. Every leap wipes the slate. */
export function practise(creature: Creature, times: number, rng: Rng): { creature: Creature; leaps: TrainedStat[] } {
  let next = creature;
  const leaps: TrainedStat[] = [];
  for (let i = 0; i < times; i++) {
    const table = leapChances(next);
    if (table.length === 0) break;
    const { stat } = pickWeighted(table, rng);
    next = { ...next, training: { ...next.training, [stat]: next.training[stat] + 1 }, lessons: untrained() };
    leaps.push(stat);
  }
  return { creature: next, leaps };
}

/** Out there they grow as well. But nobody is cheering, so it takes them until level 13 before you can tell. */
const ALONE = 0.6;
export function seasoned(creature: Creature, rng: Rng): Creature {
  return practise(creature, Math.round(Math.max(0, leapsAt(creature.level) - leapsAt(12)) * ALONE), rng).creature;
}

/**
 * One lesson from whoever just lost. Somebody who grew up with you waits for the next level to use it. Somebody who joined late has
 * leaps to make up for, and three lessons are enough for one. Without that, a stray with a great grade stayed behind a plain old
 * friend forever, and the grade was a lie.
 */
export function learnFrom(creature: Creature, teacher: SpeciesId, rng: Rng, worth = 1): { creature: Creature; leaps: TrainedStat[] } {
  const subject = teaches(teacher);
  const wiser = { ...creature, lessons: { ...creature.lessons, [subject]: creature.lessons[subject] + worth } };
  return leapsOwed(wiser) > 0 && sum(wiser.lessons) >= LESSONS_FOR_A_LEAP ? practise(wiser, 1, rng) : { creature: wiser, leaps: [] };
}
