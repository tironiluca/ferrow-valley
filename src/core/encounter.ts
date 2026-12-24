import type { EncounterRow } from '../data/map.ts';
import type { Modifiers } from './modifiers.ts';
import { between, pickWeighted, type Rng } from './rng.ts';
import type { SpeciesId } from './types.ts';

const CHANCE = 0.16;
const GRACE_STEPS = 4;

/** Pure chance would sometimes give two battles in a row, which feels broken. So: a few safe steps first. */
export function rollEncounter(stepsSinceBattle: number, m: Modifiers, rng: Rng): boolean {
  return stepsSinceBattle > GRACE_STEPS && rng() < CHANCE * m.encounterRate;
}

/**
 * Starts at 3% and grows by 1% with every encounter that was not the legendary.
 * This is a "pity timer". A flat 3% would leave one player in twenty still looking after 98 encounters.
 */
export function legendaryChance(missed: number, m: Modifiers): number {
  return Math.min(0.6, (0.03 + 0.01 * missed) * m.legendaryRate);
}

export interface LegendaryHunt {
  species: SpeciesId;
  level: number;
  /** Encounters since the hunt began without meeting it. */
  missed: number;
}

/** `hunt` is undefined while the story has not reached the legendary, or once she has joined you. */
export function rollWild(
  table: readonly EncounterRow[],
  hunt: LegendaryHunt | undefined,
  m: Modifiers,
  rng: Rng,
): { species: SpeciesId; level: number } {
  if (hunt && rng() < legendaryChance(hunt.missed, m)) return { species: hunt.species, level: hunt.level };
  const row = pickWeighted(table, rng);
  return { species: row.species, level: between(row.min, row.max, rng) };
}
