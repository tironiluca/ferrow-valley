import { SPECIES } from '../data/creatures.ts';
import type { SpeciesId, Stats } from './types.ts';

/** What somebody is good for in a fight, in words that don't need a column of numbers. */
export const ROLES = ['hits', 'holds', 'quick', 'lucky', 'speaks'] as const;
export type Role = (typeof ROLES)[number];

const BY: Record<Role, readonly (keyof Stats)[]> = {
  hits: ['attack', 'spirit'],
  holds: ['hp', 'defence', 'resolve'],
  quick: ['speed'],
  lucky: ['luck'],
  speaks: ['charm'],
};
/** This far above its own average, and everybody would call it a strong side. */
const STRONG_SIDE = 1.2;
/** Health runs on a scale of its own: about this many times any other stat. */
const HP_SCALE = 3.2;

/**
 * What a kind is good at, best first. It is measured against the rest of the same creature and not against others, so a small one has
 * a strong side as well. Some have two, and everybody has at least one.
 */
export function rolesOf(species: SpeciesId): Role[] {
  const { hp, ...rest } = SPECIES[species].stats;
  const average = Object.values(rest).reduce((sum, n) => sum + n, 0) / Object.values(rest).length;
  const share: Stats = { ...rest, hp: hp / HP_SCALE };
  const best = (role: Role): number => Math.max(...BY[role].map((stat) => share[stat])) / average;
  const order = [...ROLES].sort((a, b) => best(b) - best(a));
  return order.filter((role, i) => i === 0 || best(role) >= STRONG_SIDE);
}
