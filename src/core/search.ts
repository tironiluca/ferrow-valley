import { rootOf, SPECIES, youngerOf } from '../data/creatures.ts';
import { helpersFor, type WonderId } from '../data/wonders.ts';
import { rolesOf, type Role } from './roles.ts';
import type { Creature, ElementId, SpeciesId } from './types.ts';

/*
 * Finding somebody, once there are more of them than fit on a screen. For the Guild and for the Roll of Honour.
 */

export const STATUSES = ['met', 'seen', 'unknown'] as const;
export type Status = (typeof STATUSES)[number];

/** What you are looking for. Everything you leave out lets everybody through. */
export interface Search {
  name?: string;
  element?: ElementId;
  /** Only at the Guild: the ones you have marked, the ones who are good at this in a fight, and the ones who can do that for you. */
  favourites?: boolean;
  role?: Role;
  wonder?: WonderId;
  /** Only in the Roll of Honour. */
  status?: Status;
}

/** Nobody should have to find out where the accent goes, or whether there was a space. */
const plain = (text: string): string => text.normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
const isCalled = (species: SpeciesId, name: string): boolean => plain(SPECIES[species].name).includes(plain(name));

export const isLooking = (search: Search): boolean => Object.values(search).some(Boolean);

/** Picking the same thing twice puts it back. */
export const toggled = <K extends keyof Search>(search: Search, key: K, value: Search[K]): Search => ({ ...search, [key]: search[key] === value ? undefined : value });

/** Somebody is still called what they were called when they were small. What they may turn into is nobody's business yet. */
function wasCalled(species: SpeciesId, name: string): boolean {
  const younger = youngerOf(species);
  return isCalled(species, name) || (!!younger && wasCalled(younger, name));
}

/** Whoever at the Guild fits, in the order they came in. */
export const fitting = (creatures: readonly Creature[], { name, element, favourites, role, wonder }: Search): Creature[] => {
  const able = wonder ? helpersFor(wonder, creatures) : creatures;
  return able.filter((c) => (!name || wasCalled(c.species, name)) && (!element || SPECIES[c.species].element === element) && (!favourites || !!c.favourite) && (!role || rolesOf(c.species).includes(role)));
};

export const statusOf = (species: SpeciesId, { seen, met }: { seen: readonly SpeciesId[]; met: readonly SpeciesId[] }): Status =>
  met.includes(species) ? 'met' : seen.includes(species) ? 'seen' : 'unknown';

/** Snapshot before recording the current encounter, including any opponents that come forward later. */
export function encounterHistory(foes: readonly Creature[], known: { seen: readonly SpeciesId[]; met: readonly SpeciesId[] }): Partial<Record<SpeciesId, Status>> {
  return Object.fromEntries(foes.map(({ species }) => [species, statusOf(species, known)]));
}

/**
 * Which pages of the Roll of Honour to show. A name brings its whole family, because that is how the book is laid out. But an empty page
 * never answers to a name or an element: then you could find out who is on it by asking.
 */
export function pagesFor({ name, element, status }: Search, known: { seen: readonly SpeciesId[]; met: readonly SpeciesId[] }): SpeciesId[] {
  const ids = Object.keys(SPECIES) as SpeciesId[];
  const isKnown = (id: SpeciesId): boolean => statusOf(id, known) !== 'unknown';
  const families = new Set(name ? ids.filter((id) => isKnown(id) && isCalled(id, name)).map(rootOf) : []);
  return ids.filter((id) => (!name || families.has(rootOf(id))) && (!element || (isKnown(id) && SPECIES[id].element === element)) && (!status || statusOf(id, known) === status));
}
