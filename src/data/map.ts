import { isLit, type Light } from '../core/light.ts';
import type { SpeciesId } from '../core/types.ts';
import type { Cell, Direction } from '../core/world.ts';
import type { Flag } from './story.ts';

/*
 * One character per tile. Edit a map and the game changes.
 *
 * Outdoors
 *   T tree      . grass     , flowers    : path      = bridge    ~ water
 *   o tall grass (meadow)   r reeds (riverside)     <- wild creatures live in these two
 *   h hut       d its door  m mill       M its door  w mill wheel
 *   k kettle    G gate      * lamp post  ^ rock          i signpost  q flood stone
 *   n town house, N its door      j Josper's house, J its door      H town hall, I its door
 *
 * Indoors
 *   W wall      A wall with the advert   _ floor     R rug       x doormat
 *   S shelves   D desk      p pile of pleas  C wall with a hook   u table   e stove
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
const GUILD = [
  'WWWWAWWWWW',
  'W_SS__pp_V',
  'W______p_V',
  'W__RR____V',
  'W__RR__D_V',
  'W________V',
  'VVVVxVVVVV',
] as const;

/**
 * The way up to Tallow. Everything out of reach of a light is pitch dark, and that is where creatures jump out at you.
 * Each lamp lights 3.5 tiles, so with all four burning, only six steps of the way are still dark.
 */
const ROAD = [
  '^^^^^^^^^^^^^^:^^~~^^^',
  '^^^^^^^^^^^^..:.^~~^^^',
  '^^^TT^^^^^....:..^~~^^',
  '^^T..T^^^.:::::.T^~~^^',
  '^T....TT..:*...T^~~^^^',
  '^T.,......:..^^^^~~^^^',
  '^TT..::::::..^^^^~~^^^',
  '^T..*:...T^^^^^^~~^^^^',
  '^T...:..TT^^^^^~~^^^^^',
  '^TT..:.TT^^^^^~~^^^^^^',
  '^^T..:..T^^..~~..^^^^^',
  '^^T..:....*.~~....T^^^',
  '^^TT.:::::::==:::..T^^',
  '^^^T.....q.~~...:..T^^',
  '^^^TT.....~~....:...T^',
  '^^^^TT..~~..T...:...T^',
  '^^^^^T~~..TT^..::..TT^',
  '^^^^~~^..T^^..*:..T^^^',
  '^^^~~^^^^^^..:::.T^^^^',
  '^^~~^^TT^^...:..TT^^^^',
  '^~~^TT..TT...:..T^^^^^',
  '~~^T.oooo..:::..T^^^^^',
  '~^T..oooo.k:....T^^^^^',
  '^^T...oo...:i...T^^^^^',
  '^^TT.......:...TT^^^^^',
  '^^^TTTTTTTT:TTTT^^^^^^',
] as const;

const TALLOW = [
  '^^^^^^^^^^^^^^^^^^::^^^^',
  '^^^^^^^^^^^^^^^^^^GG^^^^',
  '^^^TT.HHHHHHH.....::.T^^',
  '^^T...HHHIHHH.*...::..T^',
  '^T.......:........::...^',
  '^T.......::::::::::....^',
  '^.nnn....:........jjj..^',
  '^.nNn....:........jJj..^',
  '^..:...*.:.........:...^',
  '^..:::::::::::::::::...^',
  '^T.......:.........,...^',
  '^T.nnn...:......*..nnn.^',
  '^T.nNn...:.........nNn.^',
  '^T..:....:..........:..^',
  '^TT.:::::::::::::::::..^',
  '^^TT.....:.......,...T^^',
  '^^^^^^^^^:^^^^^^^^^^^^^^',
] as const;

const JOSPERS = [
  'WWWWWCWW',
  'W_SSS__V',
  'W_____eV',
  'W___u__V',
  'W______V',
  'VVVxVVVV',
] as const;

export type MapId = 'village' | 'guild' | 'road' | 'tallow' | 'jospers';

export interface Place {
  map: MapId;
  cell: Cell;
}

/** Walking into `at` takes you to another map. */
export interface Exit {
  at: Cell;
  to: MapId;
  arrive: Cell;
  facing: Direction;
  /** If you lose from here on, this is where you wake up. */
  rest?: Place;
}

export interface GameMap {
  tiles: readonly string[];
  indoor: boolean;
  exits: readonly Exit[];
  /** The flag that opens its gate. */
  gate?: Flag;
  /** 0 = day, 1 = black. Without it, light doesn't matter on this map. */
  darkness?: number;
  /** Lights that are always on, besides the kettle. */
  lights?: readonly Light[];
  autumn?: boolean;
  /** Lancelynx stays outside. It has its reasons. */
  catWaits?: boolean;
}

/** Where you wake up after losing: next to the kettle in the village. */
export const SAFE_SPOT: Cell = { x: 8, y: 11 };
const CAMP: Place = { map: 'road', cell: { x: 11, y: 22 } };
const STOVE: Place = { map: 'jospers', cell: { x: 5, y: 2 } };

export const MAPS: Record<MapId, GameMap> = {
  village: {
    tiles: VILLAGE,
    indoor: false,
    gate: 'gateOpen',
    exits: [
      { at: { x: 4, y: 10 }, to: 'guild', arrive: { x: 4, y: 5 }, facing: 'up' },
      { at: { x: 11, y: 0 }, to: 'road', arrive: { x: 11, y: 24 }, facing: 'up', rest: CAMP },
      { at: { x: 12, y: 0 }, to: 'road', arrive: { x: 11, y: 24 }, facing: 'up', rest: CAMP },
    ],
  },
  guild: {
    tiles: GUILD,
    indoor: true,
    exits: [{ at: { x: 4, y: 6 }, to: 'village', arrive: { x: 4, y: 11 }, facing: 'down' }],
  },
  road: {
    tiles: ROAD,
    indoor: false,
    autumn: true,
    darkness: 0.95,
    exits: [
      { at: { x: 11, y: 25 }, to: 'village', arrive: { x: 11, y: 2 }, facing: 'down', rest: { map: 'village', cell: SAFE_SPOT } },
      { at: { x: 14, y: 0 }, to: 'tallow', arrive: { x: 9, y: 15 }, facing: 'up', rest: STOVE },
    ],
  },
  tallow: {
    tiles: TALLOW,
    indoor: false,
    autumn: true,
    gate: 'orderRead',
    darkness: 0.5,
    // The only warm window in town.
    lights: [{ cell: { x: 19, y: 8 }, radius: 2.4 }],
    exits: [
      { at: { x: 9, y: 16 }, to: 'road', arrive: { x: 14, y: 1 }, facing: 'down' },
      { at: { x: 19, y: 7 }, to: 'jospers', arrive: { x: 3, y: 4 }, facing: 'up' },
    ],
  },
  jospers: {
    tiles: JOSPERS,
    indoor: true,
    catWaits: true,
    exits: [{ at: { x: 3, y: 5 }, to: 'tallow', arrive: { x: 19, y: 8 }, facing: 'down' }],
  },
};

export type Tile =
  | 'T' | '.' | ',' | ':' | '=' | '~' | 'o' | 'r' | 'h' | 'd' | 'm' | 'M' | 'w' | 'k' | 'G' | '*'
  | '^' | 'i' | 'q' | 'n' | 'N' | 'j' | 'J' | 'H' | 'I'
  | 'W' | 'A' | '_' | 'R' | 'x' | 'S' | 'D' | 'p' | 'V' | 'C' | 'u' | 'e' | ' ';

const WALKABLE = new Set<Tile>(['.', ',', ':', '=', 'o', 'r', '_', 'R']);

/** Where a new game begins, and where the cat is waiting. */
export const START = { map: 'guild', cell: { x: 4, y: 2 }, cat: { x: 6, y: 3 } } as const satisfies { map: MapId; cell: Cell; cat: Cell };
/** Next to you, normally. If you saved while standing on the rug, the cat is not going to join you there. */
export const catCell = (map: MapId, you: Cell): Cell => (tileAt(map, you) === 'R' ? START.cat : you);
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

// ---------------------------------------------------------------- light

const KETTLE_LIGHT = 5.2;
const LAMP_LIGHT = 3.5;

/** Lamps are remembered in the save by this name. */
export const lampId = (map: MapId, { x, y }: Cell): string => `${map}:${x},${y}`;

export const lampsOf = (map: MapId): Cell[] =>
  MAPS[map].tiles.flatMap((row, y) => [...row].flatMap((tile, x) => (tile === '*' ? [{ x, y }] : [])));

/** Everything that shines on a map, apart from you. */
export function lightsOn(map: MapId, burning: readonly string[]): Light[] {
  const kettles = MAPS[map].tiles.flatMap((row, y) => [...row].flatMap((tile, x) => (tile === 'k' ? [{ x, y }] : [])));
  return [
    ...(MAPS[map].lights ?? []),
    ...kettles.map((cell) => ({ cell, radius: KETTLE_LIGHT })),
    ...lampsOf(map).filter((cell) => burning.includes(lampId(map, cell))).map((cell) => ({ cell, radius: LAMP_LIGHT })),
  ];
}

/** Too dark to walk without somebody who glows. Tallow is only gloomy. */
export const isPitchDark = (map: MapId, cell: Cell, burning: readonly string[]): boolean =>
  (MAPS[map].darkness ?? 0) > 0.8 && !isLit(cell, lightsOn(map, burning));

// ---------------------------------------------------------------- who lives where

/** Weights are relative: 65 and 35 mean about two in three and one in three. */
export interface Habitat {
  rows: readonly EncounterRow[];
  /** Up here they have learned to save up glory. */
  saving?: boolean;
}

const HABITATS: Partial<Record<MapId, Partial<Record<Tile | 'dark', Habitat>>>> = {
  village: {
    o: {
      rows: [
        { species: 'thatchling', min: 3, max: 4, weight: 65 },
        { species: 'wickit', min: 3, max: 4, weight: 35 },
      ],
    },
    r: {
      rows: [
        { species: 'weirling', min: 6, max: 7, weight: 80 },
        { species: 'thatchling', min: 4, max: 5, weight: 20 },
      ],
    },
  },
  road: {
    // Next to the kettle, for everybody who arrives without a light.
    o: {
      rows: [
        { species: 'wickit', min: 5, max: 6, weight: 75 },
        { species: 'thatchling', min: 5, max: 6, weight: 25 },
      ],
    },
    dark: {
      saving: true,
      rows: [
        { species: 'potmole', min: 7, max: 8, weight: 50 },
        { species: 'wickit', min: 7, max: 8, weight: 25 },
        { species: 'weirling', min: 7, max: 8, weight: 25 },
      ],
    },
  },
};

/** On a dark road the light decides, not the ground: a lit path is as safe as a street. */
export function habitatAt(map: MapId, cell: Cell, burning: readonly string[]): Habitat | undefined {
  return HABITATS[map]?.[isPitchDark(map, cell, burning) ? 'dark' : tileAt(map, cell)];
}
