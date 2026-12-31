import type { Fitted, GearBoard } from '../core/gears.ts';
import type { Creature, ElementId, SpeciesId } from '../core/types.ts';
import { rootOf, SPECIES } from './creatures.ts';

/*
 * The first plea that somebody can answer without being a hero: a boat shed over the bridge, and a wheel that knocks. Nobody has to come here.
 *
 * What the Hero does here is ask. The first creature that gets asked says no, whoever it is, and nothing bad happens. Somebody is watching that,
 * and she has been putting off a question of her own for nine years. The game doesn't say so anywhere. See docs/GUILD_COMMISSION.md.
 *
 * On top of the letters of map.ts:
 *   ( the shed   ) its door   w its wheel   < the boat, wherever it is today   > the next boat, so far   # the cogwheels
 */

export const SLIPWAY = [
  'TTTTTTTTTT~~TTTT',
  'TTTTTTTTTT~~TTTT',
  'TTT..,....~~rTTT',
  'TT...((((.~~rrTT',
  'T.,..((()w~~r.TT',
  'T.........~~rTTT',
  ':::::::::.~~rTTT',
  'T.,..:::..~~TTTT',
  'TT...===.,~~rTTT',
  'TTr..===.r~~rrTT',
  '~~~~~===~~~~~~~~',
  '~~~~~~~~~~~~~~~~',
  '~~~~~~~~~~~~~~~~',
  'TTTTTTTTTTTTTTTT',
] as const;

/** The same place with a few tiles changed. */
const change = (rows: readonly string[], ...changes: readonly (readonly [x: number, y: number, tiles: string])[]): readonly string[] =>
  rows.map((row, y) => changes.reduce((now, [x, at, tiles]) => (at === y ? now.slice(0, x) + tiles + now.slice(x + tiles.length) : now), row));

export const AFLOAT = change(SLIPWAY, [5, 11, '<<<']);
/** A sign, and wood for the next one. Or a sign, a table, and a light that you can see from the bridge. */
export const BOATS_WANTED = change(AFLOAT, [3, 5, 'i'], [2, 7, 'X']);
export const OPEN_HOUSE = change(AFLOAT, [3, 5, 'i'], [2, 7, 'u'], [3, 3, 'L']);

export const BOATSHED = [
  'WWWWWW#WWWW',
  'W_SS______V',
  'W__<<<____V',
  'W_________V',
  'W_X_____u_V',
  'W_________V',
  'VVVVVVVVxVV',
] as const;
export const EMPTY_SHED = change(BOATSHED, [3, 2, '___']);
export const NEXT_BOAT = change(BOATSHED, [3, 2, '>>>']);
export const FULL_SHED = change(BOATSHED, [3, 2, '_u_'], [5, 4, 'u']);

/** She stands where she can hear it. */
export const NOA = { map: 'slipway', cell: { x: 4, y: 5 } } as const;
/** In front of the forge, where no tree is in the way. It has taken her nine years to get here. */
export const AT_THE_FORGE = { map: 'village', cell: { x: 14, y: 17 } } as const;

// ---------------------------------------------------------------- the cogwheels

/** The front of the shed, and then the winch. Each has exactly one answer, and a shorter one that turns something the wrong way round. */
export const BOARDS = {
  wall: {
    width: 10, height: 8,
    driver: { x: 2, y: 2, size: 2, turn: 1 },
    goals: [{ x: 8, y: 4, size: 2, turn: 1 }],
    holes: [{ x: 5, y: 2 }, { x: 5, y: 4 }, { x: 2, y: 6 }, { x: 5, y: 6 }],
    tray: { 1: 2, 2: 1 },
  },
  winch: {
    width: 12, height: 10,
    driver: { x: 2, y: 8, size: 2, turn: 1 },
    goals: [{ x: 10, y: 2, size: 2, turn: -1 }, { x: 8, y: 8, size: 2, turn: 1 }],
    holes: [{ x: 2, y: 2 }, { x: 6, y: 2 }, { x: 2, y: 5 }, { x: 4, y: 5 }, { x: 6, y: 5 }, { x: 8, y: 5 }, { x: 5, y: 8 }],
    tray: { 1: 4, 2: 2 },
  },
} as const satisfies Record<string, GearBoard>;
export type BoardId = keyof typeof BOARDS;
/** Every loose wheel is in the tray, as always when you come back. */
export const NOTHING_FITTED: Fitted = {};

// ---------------------------------------------------------------- asking

/** What the save remembers: whoever has said no, in that order, and whoever has said yes. Families, so that growing up doesn't change an answer. */
export interface Shed {
  no: SpeciesId[];
  yes: SpeciesId | null;
}
export const nobodyAsked = (): Shed => ({ no: [], yes: null });

/** Five ways to get a bolt out of a wheel. Everybody has one, except for those who are on fire. */
export type Way = 'dive' | 'lift' | 'run' | 'bite' | 'look';
const WAYS: Readonly<Record<Exclude<ElementId, 'ember'>, Way>> = { tide: 'dive', brew: 'dive', stone: 'lift', moss: 'lift', gale: 'run', plain: 'run', iron: 'bite', lore: 'look', dusk: 'look' };

export type Answer = { kind: 'cat' } | { kind: 'no'; because?: 'water' } | { kind: 'yes'; way: Way };

/** Somebody who has said no doesn't get asked again. Whoever can hardly stand gets to sleep first. */
export const whyNotAsk = ({ species, hp }: Pick<Creature, 'species' | 'hp'>, { no }: Shed): 'said' | 'tired' | undefined =>
  no.includes(rootOf(species)) ? 'said' : hp <= 0 ? 'tired' : undefined;

/**
 * Asking only counts if the answer can be no, so the first one always is. It has nothing to do with who you ask, or how, and there is nothing you
 * could have done better. The cat doesn't count. It says no to everything.
 */
export function answerOf({ species }: Pick<Creature, 'species'>, { no }: Shed): Answer {
  if (species === 'lancelynx') return { kind: 'cat' };
  const { element } = SPECIES[species];
  if (element === 'ember') return { kind: 'no', because: 'water' };
  return no.length === 0 ? { kind: 'no' } : { kind: 'yes', way: WAYS[element] };
}

/** Writes the answer down. */
export function ask(shed: Shed, creature: Pick<Creature, 'species'>): Answer {
  const answer = answerOf(creature, shed);
  if (answer.kind === 'no') shed.no.push(rootOf(creature.species));
  if (answer.kind === 'yes') shed.yes = rootOf(creature.species);
  return answer;
}
