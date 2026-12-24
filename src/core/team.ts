import { rootOf, SPECIES } from '../data/creatures.ts';
import type { Creature, SpeciesId } from './types.ts';

export const PARTY_LIMIT = 4;

/**
 * One of each family. A Gableback is a grown Thatchling, so while you have one, you can't recruit the other.
 * It keeps the party varied, and it means a species is always enough to say who you mean.
 */
export function relativeOf(species: SpeciesId, known: readonly SpeciesId[]): SpeciesId | undefined {
  return known.find((id) => rootOf(id) === rootOf(species));
}

/** How far your party lights the way, in tiles. Being tired doesn't matter: you can always walk out of the dark again. */
export function glowOf(party: readonly Creature[]): number {
  return Math.max(0, ...party.map((c) => SPECIES[c.species].glow ?? 0));
}

/** Lancelynx never stays behind, and somebody in the party has to be on their feet. */
export function canSendHome(creature: Creature, party: readonly Creature[]): boolean {
  return creature.species !== 'lancelynx' && party.some((other) => other !== creature && other.hp > 0);
}
