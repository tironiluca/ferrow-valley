import type { ElementId, LetterKind, Move, MoveId, Species, SpeciesId, Want } from '../core/types.ts';

/*
 * This file is the "database" of the game. Everything here is meant to be edited.
 * After a change, run `npm run balance` to see what it did.
 */

export const MOVES: Record<MoveId, Move> = {
  // Weak but reliable. Better than an elemental move that is being resisted.
  nudge: { name: 'Nudge', element: 'plain', power: 54, accuracy: 1 },
  hotStamp: { name: 'Hot Stamp', element: 'ember', power: 70, accuracy: 0.95 },
  wickFlick: { name: 'Wick Flick', element: 'ember', power: 74, accuracy: 0.85 },
  strawWhip: { name: 'Straw Whip', element: 'moss', power: 70, accuracy: 0.95 },
  sluice: { name: 'Sluice', element: 'tide', power: 70, accuracy: 0.95 },
  castVote: { name: 'Cast a Vote', element: 'plain', power: 74, accuracy: 0.95 },

  // The stronger version that comes with growing up.
  specialDelivery: { name: 'Special Delivery', element: 'ember', power: 84, accuracy: 0.95 },
  roofSlam: { name: 'Roof Slam', element: 'moss', power: 84, accuracy: 0.95 },
  lighthouse: { name: 'Lighthouse', element: 'ember', power: 88, accuracy: 0.85 },
  millrace: { name: 'Millrace', element: 'tide', power: 84, accuracy: 0.95 },

  // Signature moves. Each one is a different way of handling luck.
  sortPost: { name: 'Sort the Post', element: 'plain', power: 0, accuracy: 1, effect: { kind: 'stamps', amount: 3 }, note: 'gain 3 stamps' },
  patchUp: { name: 'Patch Up', element: 'moss', power: 0, accuracy: 1, effect: { kind: 'heal', ratio: 0.4 }, note: 'heal' },
  longShot: { name: 'Long Shot', element: 'ember', power: 105, accuracy: 0.5, note: 'often misses' },
  floodgate: { name: 'Floodgate', element: 'tide', power: 52, accuracy: 1, effect: { kind: 'jinx' }, note: 'spoils its next roll' },
  recount: { name: 'Recount', element: 'plain', power: 68, accuracy: 1, effect: { kind: 'lucky' }, note: 'rolls twice, keeps the best' },
  landslide: { name: 'Landslide', element: 'plain', power: 105, accuracy: 0.6, note: 'often misses' },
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
    job: 'Courier. The only creature in the valley still turning up for work.',
  },
  thatchling: {
    name: 'Thatchling',
    element: 'moss',
    stats: { hp: 34, attack: 10, defence: 11, speed: 7 },
    moves: [{ id: 'strawWhip', level: 1 }, { id: 'nudge', level: 1 }, { id: 'patchUp', level: 5 }],
    evolution: { level: 7, into: 'gableback' },
    recruitRate: 1,
    job: 'Roofer. Patches thatch and naps under it.',
  },
  gableback: {
    name: 'Gableback',
    element: 'moss',
    stats: { hp: 39, attack: 11.5, defence: 12.5, speed: 7 },
    moves: [{ id: 'roofSlam', level: 1 }, { id: 'nudge', level: 1 }, { id: 'patchUp', level: 1 }],
    recruitRate: 0.7,
    job: 'Shelter. In bad weather, small creatures queue up outside.',
  },
  wickit: {
    name: 'Wickit',
    element: 'ember',
    stats: { hp: 25, attack: 12, defence: 8, speed: 14 },
    moves: [{ id: 'wickFlick', level: 1 }, { id: 'nudge', level: 1 }, { id: 'longShot', level: 5 }],
    evolution: { level: 7, into: 'lampyre' },
    recruitRate: 1,
    job: 'Lamplighter. Does the whole village in four minutes.',
  },
  lampyre: {
    name: 'Lampyre',
    element: 'ember',
    stats: { hp: 30, attack: 14, defence: 9.5, speed: 17 },
    moves: [{ id: 'lighthouse', level: 1 }, { id: 'nudge', level: 1 }, { id: 'longShot', level: 1 }],
    recruitRate: 0.7,
    job: 'Night watch. You can read by it from across the river.',
  },
  weirling: {
    name: 'Weirling',
    element: 'tide',
    stats: { hp: 33, attack: 11, defence: 10, speed: 9 },
    moves: [{ id: 'sluice', level: 1 }, { id: 'nudge', level: 1 }, { id: 'floodgate', level: 6 }],
    evolution: { level: 8, into: 'weirwolf' },
    recruitRate: 1,
    job: 'Mill hand. Keeps the wheel turning and the river polite.',
  },
  weirwolf: {
    name: 'Weirwolf',
    element: 'tide',
    stats: { hp: 39, attack: 13, defence: 12, speed: 11 },
    moves: [{ id: 'millrace', level: 1 }, { id: 'nudge', level: 1 }, { id: 'floodgate', level: 1 }],
    recruitRate: 0.7,
    job: 'River warden. At full moon it turns the wheel by itself.',
  },
  ballotross: {
    name: 'Ballotross',
    element: 'plain',
    stats: { hp: 46, attack: 13, defence: 12, speed: 13 },
    moves: [{ id: 'castVote', level: 1 }, { id: 'recount', level: 1 }, { id: 'landslide', level: 8 }],
    recruitRate: 0.45,
    legendary: true,
    job: 'Returning officer. She counted the votes, and she is not telling.',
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
export const LETTERS: Record<LetterKind, { name: string; rate: number }> = {
  plain: { name: 'Plain letter', rate: 1 },
  express: { name: 'Express letter', rate: 1.5 },
  gold: { name: 'Gold-edged letter', rate: 2.5 },
};
/** Your desk always fills you up to this many plain letters, so nobody can ever get stuck without. */
export const DESK_LETTERS = 8;

/** The three things you can put on the table, and the behaviour that gives each one away. */
export const OFFERS: Record<Want, { label: string; detail: string; tells: readonly string[] }> = {
  meal: {
    label: 'A hot meal',
    detail: 'Every day, on time',
    tells: ['It keeps glancing at your lunch.', 'Its stomach growls. It pretends that was thunder.'],
  },
  rest: {
    label: 'Proper rest',
    detail: 'Sundays and evenings off',
    tells: ['It yawns in the middle of glaring at you.', 'It is leaning on a tree and hoping you won’t notice.'],
  },
  company: {
    label: 'Good company',
    detail: 'Nobody works alone',
    tells: ['It keeps looking over its shoulder for someone.', 'It edges closer whenever you talk.'],
  },
};
