import type { SpeciesId } from '../core/types.ts';
import type { Cell } from '../core/world.ts';
import type { MapId, Omen } from './map.ts';

/*
 * The five beasts that stories are about. The Ballotross hides in tall grass, is there for the plot, and gets this strong on the way. These hide from nobody: each
 * one waits in its own place, once it is spring, for whoever has enough laurels. No luck in finding them, and all of it in winning them.
 *
 * They don't grow into anything, and what they are is far above what anybody else can become. That is why they come this late: with one
 * of them at your side, the Labours are no longer the same Labours.
 */

export interface Beast {
  /** Always this one. A legend doesn't keep up with you. You keep up with it, or you come back later. */
  level: number;
  /** How many trials it wants to have heard about. */
  laurels: number;
  /** What has to have happened first. Without this, that is the spring. */
  since?: 'wayDownDone';
  map: MapId;
  cell: Cell;
  /** In tiles, from `cell` to the right and down. */
  size: readonly [wide: number, deep: number];
  /** It brings its own. */
  sky: Omen;
}

export const BEASTS = {
  // Between the two houses at the top, where everybody can see that it isn't hiding.
  fafnirvana: { level: 45, laurels: 4, map: 'highMeadow', cell: { x: 9, y: 3 }, size: [3, 1], sky: 'summit' },
  // On top of the pyramid, which is an answer to the question of what is in it.
  itzamnesia: { level: 60, laurels: 0, map: 'roof', cell: { x: 6, y: 2 }, size: [3, 1], sky: 'equinox' },
  // Next to the island in the lagoon. You need a ferry, and somebody has to be the ferry.
  krakendelabra: { level: 75, laurels: 7, map: 'further', cell: { x: 8, y: 3 }, size: [2, 1], sky: 'abyss' },
  // On the shore, in the sun, and off duty for the first time in three thousand years.
  cerberest: { level: 90, laurels: 0, since: 'wayDownDone', map: 'landing', cell: { x: 13, y: 4 }, size: [3, 1], sky: 'styx' },
  // Where the Oxbough stood.
  ragnarook: { level: 100, laurels: 10, map: 'dam', cell: { x: 10, y: 6 }, size: [3, 1], sky: 'eclipse' },
} as const satisfies Partial<Record<SpeciesId, Beast>>;

export type BeastId = keyof typeof BEASTS;
export const BEAST_IDS = Object.keys(BEASTS) as BeastId[];
export const beast = (id: BeastId): Beast => BEASTS[id];
export const isBeast = (id: string): id is BeastId => id in BEASTS;

/**
 * Whoever guards a Labour and sees one of the three on your side stops holding back: everything about their team is better by this much, in per
 * cent, for each of them. Without it, a single legend carries a team through most of the last Labours eight levels too early. With it, a
 * legend is a great help, and you still have to be there yourself.
 */
export const AWE = 10;

/** Whoever has a crown on their card. */
export type LegendId = 'ballotross' | BeastId;

/** Three flags each: the valley has told you about it, you have answered what it wanted to know, and it has come along. */
export type Heard = `heard${Capitalize<BeastId>}`;
export type Solved = `solved${Capitalize<BeastId>}`;
export type Joined = `joined${Capitalize<BeastId>}`;
const capital = (id: BeastId): string => `${id[0]!.toUpperCase()}${id.slice(1)}`;
export const heard = (id: BeastId): Heard => `heard${capital(id)}` as Heard;
export const solved = (id: BeastId): Solved => `solved${capital(id)}` as Solved;
export const joined = (id: BeastId): Joined => `joined${capital(id)}` as Joined;
