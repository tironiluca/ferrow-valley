import type { ElementId, LetterKind, Move, MoveId, Species, SpeciesId } from '../core/types.ts';

/*
 * This file is the "database" of the game. Everything here is meant to be edited.
 * It holds numbers, not words: descriptions are in src/text, one file per language.
 * After a change, run `npm run balance` to see what it did.
 */

export const MOVES: { [Id in MoveId]: Move & { id: Id } } = {
  // Weak but reliable. Better than an elemental move that is being resisted.
  nudge: { id: 'nudge', element: 'plain', power: 54, accuracy: 1 },
  hotStamp: { id: 'hotStamp', element: 'ember', power: 70, accuracy: 0.95 },
  wickFlick: { id: 'wickFlick', element: 'ember', power: 74, accuracy: 0.85 },
  strawWhip: { id: 'strawWhip', element: 'moss', power: 70, accuracy: 0.95 },
  sluice: { id: 'sluice', element: 'tide', power: 70, accuracy: 0.95 },
  castVote: { id: 'castVote', element: 'plain', power: 74, accuracy: 0.95 },
  pothole: { id: 'pothole', element: 'moss', power: 70, accuracy: 0.95 },
  brushOff: { id: 'brushOff', element: 'plain', power: 70, accuracy: 0.95 },
  // Not its own element, so a Sootkit always has an answer to moss.
  cinders: { id: 'cinders', element: 'ember', power: 60, accuracy: 1 },

  // The stronger version that comes with growing up.
  specialDelivery: { id: 'specialDelivery', element: 'ember', power: 84, accuracy: 0.95 },
  roofSlam: { id: 'roofSlam', element: 'moss', power: 84, accuracy: 0.95 },
  lighthouse: { id: 'lighthouse', element: 'ember', power: 88, accuracy: 0.85 },
  millrace: { id: 'millrace', element: 'tide', power: 84, accuracy: 0.95 },
  roadworks: { id: 'roadworks', element: 'moss', power: 84, accuracy: 0.95 },
  cleanSweep: { id: 'cleanSweep', element: 'plain', power: 84, accuracy: 0.95 },

  // Signature moves. Each one is a different way of handling luck.
  sortPost: { id: 'sortPost', element: 'plain', power: 0, accuracy: 1, effect: { kind: 'stamps', amount: 3 } },
  patchUp: { id: 'patchUp', element: 'moss', power: 0, accuracy: 1, effect: { kind: 'heal', ratio: 0.4 } },
  longShot: { id: 'longShot', element: 'ember', power: 105, accuracy: 0.5 },
  floodgate: { id: 'floodgate', element: 'tide', power: 52, accuracy: 1, effect: { kind: 'jinx' } },
  recount: { id: 'recount', element: 'plain', power: 68, accuracy: 1, effect: { kind: 'lucky' } },
  landslide: { id: 'landslide', element: 'plain', power: 105, accuracy: 0.6 },
  // Two answers to somebody who is saving up for a big hit: soften it, or be there first.
  digIn: { id: 'digIn', element: 'moss', power: 0, accuracy: 1, effect: { kind: 'brace' } },
  upTheFlue: { id: 'upTheFlue', element: 'plain', power: 50, accuracy: 1, effect: { kind: 'first' } },
};

export const SPECIES: Record<SpeciesId, Species> = {
  parcelot: {
    name: 'Parcelot',
    element: 'ember',
    stats: { hp: 32, attack: 11, defence: 10, speed: 11 },
    moves: [
      { id: 'hotStamp', level: 1, until: 9 },
      { id: 'specialDelivery', level: 9 },
      { id: 'nudge', level: 1 },
      { id: 'sortPost', level: 6 },
    ],
    // It could. It won't. See docs/STORY.md.
    evolution: { level: 10 },
    recruitRate: 1,
  },
  thatchling: {
    name: 'Thatchling',
    element: 'moss',
    stats: { hp: 34, attack: 10, defence: 11, speed: 7 },
    moves: [{ id: 'strawWhip', level: 1 }, { id: 'nudge', level: 1 }, { id: 'patchUp', level: 5 }],
    evolution: { level: 7, into: 'gableback' },
    recruitRate: 1,
  },
  gableback: {
    name: 'Gableback',
    element: 'moss',
    stats: { hp: 39, attack: 11.5, defence: 12.5, speed: 7 },
    moves: [{ id: 'roofSlam', level: 1 }, { id: 'nudge', level: 1 }, { id: 'patchUp', level: 1 }],
    recruitRate: 0.7,
  },
  wickit: {
    name: 'Wickit',
    element: 'ember',
    stats: { hp: 25, attack: 12, defence: 8, speed: 14 },
    moves: [{ id: 'wickFlick', level: 1 }, { id: 'nudge', level: 1 }, { id: 'longShot', level: 5 }],
    evolution: { level: 7, into: 'lampyre' },
    recruitRate: 1,
    glow: 2.7,
  },
  lampyre: {
    name: 'Lampyre',
    element: 'ember',
    stats: { hp: 30, attack: 14, defence: 9.5, speed: 17 },
    moves: [{ id: 'lighthouse', level: 1 }, { id: 'nudge', level: 1 }, { id: 'longShot', level: 1 }],
    recruitRate: 0.7,
    glow: 4.2,
  },
  weirling: {
    name: 'Weirling',
    element: 'tide',
    stats: { hp: 33, attack: 11, defence: 10, speed: 9 },
    moves: [{ id: 'sluice', level: 1 }, { id: 'nudge', level: 1 }, { id: 'floodgate', level: 6 }],
    evolution: { level: 8, into: 'weirwolf' },
    recruitRate: 1,
  },
  weirwolf: {
    name: 'Weirwolf',
    element: 'tide',
    stats: { hp: 39, attack: 13, defence: 12, speed: 11 },
    moves: [{ id: 'millrace', level: 1 }, { id: 'nudge', level: 1 }, { id: 'floodgate', level: 1 }],
    recruitRate: 0.7,
  },
  potmole: {
    name: 'Potmole',
    element: 'moss',
    stats: { hp: 36, attack: 10, defence: 12, speed: 6 },
    moves: [{ id: 'pothole', level: 1 }, { id: 'nudge', level: 1 }, { id: 'digIn', level: 6 }],
    evolution: { level: 10, into: 'tarmole' },
    recruitRate: 1,
  },
  tarmole: {
    name: 'Tarmole',
    element: 'moss',
    stats: { hp: 42, attack: 11.5, defence: 13.5, speed: 6 },
    moves: [{ id: 'roadworks', level: 1 }, { id: 'nudge', level: 1 }, { id: 'digIn', level: 1 }],
    recruitRate: 0.7,
  },
  // Not found in the wild. You meet exactly one, and how that goes is up to you. See src/data/story.ts.
  sootkit: {
    name: 'Sootkit',
    element: 'plain',
    stats: { hp: 29, attack: 11.5, defence: 9, speed: 15 },
    moves: [{ id: 'brushOff', level: 1 }, { id: 'cinders', level: 1 }, { id: 'upTheFlue', level: 6 }],
    evolution: { level: 11, into: 'smokestoat' },
    recruitRate: 1,
  },
  smokestoat: {
    name: 'Smokestoat',
    element: 'plain',
    stats: { hp: 34, attack: 13.5, defence: 11, speed: 18 },
    moves: [{ id: 'cleanSweep', level: 1 }, { id: 'cinders', level: 1 }, { id: 'upTheFlue', level: 1 }],
    recruitRate: 0.7,
  },
  ballotross: {
    name: 'Ballotross',
    element: 'plain',
    stats: { hp: 46, attack: 13, defence: 12, speed: 13 },
    moves: [{ id: 'castVote', level: 1 }, { id: 'recount', level: 1 }, { id: 'landslide', level: 8 }],
    recruitRate: 0.45,
    legendary: true,
  },
};

export const STRONG = 1.6;
export const WEAK = 0.6;

/** Attacker -> what it beats. A three-way loop, so no element is simply best. */
export const BEATS: Partial<Record<ElementId, ElementId>> = {
  ember: 'moss',
  moss: 'tide',
  tide: 'ember',
};

/** Where a creature started out: a Weirwolf is still a mill hand, so the story treats it as a Weirling. */
export function rootOf(species: SpeciesId): SpeciesId {
  const younger = (Object.keys(SPECIES) as SpeciesId[]).find((id) => SPECIES[id].evolution?.into === species);
  return younger ? rootOf(younger) : species;
}

/** Every attempt uses one up. That is what makes "now, or wear it down first?" a real question. */
export const LETTERS: Record<LetterKind, { rate: number }> = {
  plain: { rate: 1 },
  express: { rate: 1.5 },
  gold: { rate: 2.5 },
};
/** Your desk always fills you up to this many plain letters, so nobody can ever get stuck without. */
export const DESK_LETTERS = 8;
