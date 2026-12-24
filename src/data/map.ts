import type { SpeciesId } from '../core/types.ts';
import type { Cell, Direction } from '../core/world.ts';

/*
 * One character per tile. Edit a map and the game changes.
 *
 * Outdoors
 *   T tree      . grass     , flowers    : path      = bridge    ~ water
 *   o tall grass (meadow)   r reeds (riverside)     <- wild creatures live in these two
 *   h hut       d its door  m mill       M its door  w mill wheel
 *   k kettle    G gate      * lamp post
 *
 * Indoors
 *   W wall      A wall with the advert   _ floor     R rug       x doormat
 *   S shelves   D desk      p pile of post
 *   V wall towards the camera: drawn from above, left out in isometric so you can see into the room
 */

const VILLAGE = [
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

/** The straight line from the advert to the door runs over the rug, so everybody crosses it in the first minute. */
const POST_OFFICE = [
  'WWWWAWWWWW',
  'W_SS__pp_V',
  'W______p_V',
  'W__RR____V',
  'W__RR__D_V',
  'W________V',
  'VVVVxVVVVV',
] as const;

export type MapId = 'village' | 'postOffice';

/** Walking into `at` takes you to another map. */
export interface Exit {
  at: Cell;
  to: MapId;
  arrive: Cell;
  facing: Direction;
}

export interface GameMap {
  tiles: readonly string[];
  indoor: boolean;
  exits: readonly Exit[];
}

export const MAPS: Record<MapId, GameMap> = {
  village: {
    tiles: VILLAGE,
    indoor: false,
    exits: [{ at: { x: 4, y: 10 }, to: 'postOffice', arrive: { x: 4, y: 5 }, facing: 'up' }],
  },
  postOffice: {
    tiles: POST_OFFICE,
    indoor: true,
    exits: [{ at: { x: 4, y: 6 }, to: 'village', arrive: { x: 4, y: 11 }, facing: 'down' }],
  },
};

export type Tile =
  | 'T' | '.' | ',' | ':' | '=' | '~' | 'o' | 'r' | 'h' | 'd' | 'm' | 'M' | 'w' | 'k' | 'G' | '*'
  | 'W' | 'A' | '_' | 'R' | 'x' | 'S' | 'D' | 'p' | 'V' | ' ';

const WALKABLE = new Set<Tile>(['.', ',', ':', '=', 'o', 'r', '_', 'R']);

/** Where a new game begins, and where the cat is waiting. */
export const START = { map: 'postOffice', cell: { x: 4, y: 2 }, cat: { x: 7, y: 3 } } as const satisfies { map: MapId; cell: Cell; cat: Cell };
/** Where you wake up after losing: next to the kettle in the village. */
export const SAFE_SPOT: Cell = { x: 8, y: 11 };

/** Outside the map counts as trees or nothing, so nobody can walk off the edge. */
export function tileAt(map: MapId, { x, y }: Cell): Tile {
  const { tiles, indoor } = MAPS[map];
  return (tiles[y]?.[x] ?? (indoor ? ' ' : 'T')) as Tile;
}

export function isWalkable(map: MapId, cell: Cell, gateOpen: boolean): boolean {
  const tile = tileAt(map, cell);
  return WALKABLE.has(tile) || (tile === 'G' && gateOpen);
}

export function exitAt(map: MapId, cell: Cell): Exit | undefined {
  return MAPS[map].exits.find(({ at }) => at.x === cell.x && at.y === cell.y);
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
