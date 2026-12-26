import type { EncounterRow } from '../data/map.ts';
import type { Modifiers } from './modifiers.ts';
import { between, pickWeighted, type Rng } from './rng.ts';
import type { SpeciesId } from './types.ts';
import { SPECIES } from '../data/creatures.ts';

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

/** Some places keep up with you: `ready` represents the travelling party, and `upTo` is the adaptive scaling limit. */
export interface KeepingUp {
  ready: number;
  upTo: number;
}

/** `hunt` is undefined while the story has not reached the legendary, or once she has joined you. */
export function rollWild(
  table: readonly EncounterRow[],
  hunt: LegendaryHunt | undefined,
  m: Modifiers,
  rng: Rng,
  keepingUp?: KeepingUp,
): { species: SpeciesId; level: number } {
  if (hunt && rng() < legendaryChance(hunt.missed, m)) {
    const scaled = keepingUp ? Math.min(keepingUp.upTo, keepingUp.ready - 1) : hunt.level;
    return { species: hunt.species, level: Math.max(hunt.level, scaled) };
  }
  const row = pickWeighted(table, rng);
  const usual = between(row.min, row.max, rng);
  if (!keepingUp) return { species: row.species, level: usual };
  // A little below you, so that a tired team can still walk home.
  const level = Math.max(usual, Math.min(keepingUp.upTo, keepingUp.ready - between(1, 5, rng)));
  return { species: level > row.max ? grownFor(row.species, level, rng) : row.species, level };
}

/** Out there they grow up as well, but not all of them at the first opportunity. */
const GROWS = 0.75;
function grownFor(species: SpeciesId, level: number, rng: Rng): SpeciesId {
  const { evolution } = SPECIES[species];
  if (!evolution?.into || level < evolution.level || rng() > GROWS) return species;
  return grownFor(evolution.into, level, rng);
}
