import type { SpeciesId } from '../core/types.ts';
import type { Cell } from '../core/world.ts';

/**
 * The village, one character per tile. Edit it and the game changes:
 *
 *   T tree      . grass     , flowers    : path      = bridge    ~ water
 *   o tall grass (meadow)   r reeds (riverside)     <- wild creatures live in these two
 *   h hut       d its door  m mill       M its door  w mill wheel
 *   k kettle    G gate      * lamp post
 */
export const MAP = [
  'TTTTTTTTTTT::TTTTT~~TTTT',
  'TTTTTTTTTTTGGTTTTT~~TTTT',
  'TTTT......*::.....~~TTTT',
  'TT...oo....::..,..~~..TT',
  'T...oooo...::.....~~..,T',
  'T..oooooo..::..mmmw~...T',
  'T..ooooo...::.,mMm~~.T.T',
  'TT..ooo....::...:.~~...T',
  'T.,........::::::*~~.rrT',
  'T..hhh.....::.....~~rrrT',
  'T..hdh..k..::..,..~~rrrT',
  'TT..:......::.....~~.rrT',
  'T,..::::::::::::::==::rT',
  'T.....,....:*.....~~.rrT',
  'TT..T....,.....T..~~rrrT',
  'TTTTTTTTTTTTTTTTTT~~TTTT',
] as const;

export type Tile = 'T' | '.' | ',' | ':' | '=' | '~' | 'o' | 'r' | 'h' | 'd' | 'm' | 'M' | 'w' | 'k' | 'G' | '*';

const WALKABLE = new Set<Tile>(['.', ',', ':', '=', 'o', 'r']);

export const START: Cell = { x: 4, y: 11 };
/** Where you wake up after losing: next to the kettle. */
export const SAFE_SPOT: Cell = { x: 8, y: 11 };

/** Outside the map counts as trees, so nobody can walk off the edge. */
export function tileAt({ x, y }: Cell): Tile {
  return (MAP[y]?.[x] ?? 'T') as Tile;
}

export function isWalkable(cell: Cell, gateOpen: boolean): boolean {
  const tile = tileAt(cell);
  return WALKABLE.has(tile) || (tile === 'G' && gateOpen);
}

export interface EncounterRow {
  species: SpeciesId;
  min: number;
  max: number;
  weight: number;
}

/** Turns up in any tall grass, but only once the story has mentioned the vote. */
export const LEGENDARY = { species: 'ballotross', level: 8 } as const;

/** Who lives where. Weights are relative: 65 and 35 mean about two in three and one in three. */
export const ENCOUNTERS: Partial<Record<Tile, readonly EncounterRow[]>> = {
  o: [
    { species: 'thatchling', min: 3, max: 4, weight: 65 },
    { species: 'wickit', min: 3, max: 4, weight: 35 },
  ],
  r: [
    { species: 'weirling', min: 6, max: 7, weight: 80 },
    { species: 'thatchling', min: 4, max: 5, weight: 20 },
  ],
};
