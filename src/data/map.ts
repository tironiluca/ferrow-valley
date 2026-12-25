import { isLit, type Light } from '../core/light.ts';
import type { SpeciesId } from '../core/types.ts';
import { KEEPERS, type KeeperId } from './challengers.ts';
import { rootOf } from './creatures.ts';
import type { Cell, Direction } from '../core/world.ts';
import type { Flag } from './story.ts';

/*
 * One character per tile. Edit a map and the game changes.
 *
 * Outdoors
 *   T tree      . grass     , flowers    : path      = bridge    ~ water
 *   o tall grass   r reeds   c wheat                <- wild creatures live in these three
 *   y the pole where the scarecrow used to be
 *   h hut       d its door  m mill       M its door  w mill wheel
 *   k kettle    G gate      * lamp post  ^ rock          i signpost  q flood stone
 *   n town house, N its door      j Josper's house, J its door      H town hall, I its door
 *   f smithy, F its fire          l anvil     B barrel     X crate
 *   z creature house, Z its door  L lantern   % cliff      | falling water   t stairs
 *
 * Indoors
 *   W wall      A wall with the call     _ floor     R rug       x doormat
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
  'T.,........::::::.~~.rrT',
  'T..hhh.....::..*..~~rrrT',
  'T..hdh..k..::..,..~~rrrT',
  'TTi.:......::.....~~.rrT',
  '::::::::::::::::::==::rT',
  'T.....,....:*.....~~.rrT',
  'TT..T....,.:......~~rrrT',
  'T...,......:..fff.~~.rrT',
  'T..........:.XfFfB~~..TT',
  'TT...,.....:::::.l~~.TTT',
  'TT..T....*..,.....~~TTTT',
  'TTTTT..T..,..T..TT~~TTTT',
  'TTTTTTTTTTTTTTTTTT~~TTTT',
] as const;

/** The straight line from the call to the door runs over the rug, so everybody crosses it in the first minute. */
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

/** Fields that belong to nobody, so everybody looked after them. You never have to come here, but most of the valley's trades are out here. */
const COMMONS = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTT',
  'TTTTT~~~~TTTTT..,..oooTTTT',
  'TTTr~~~~~~rTT....oooooooTT',
  'TTrr~~~~~~rr....ooooooooTT',
  'Trrr~~~~~~rr,...ooooooooTT',
  'TTrrr~~~~rrr.....oooooo..T',
  'TT.rrrrrrrr..,....oooo...T',
  'T....rrrr..............,.T',
  '::::::::::::::::::::::::::',
  'T....:...i....:........,.T',
  'T.ccc:cccccc..:..cccccc..T',
  'TTccc:ccccccc.:.ccccccccTT',
  'TTccc:ccyccccc:cccccccc.TT',
  'TTcccccccccccccccccccc.TTT',
  'TTTccccccccccccccccccTTTTT',
  'TTTTTTTTTTTTTTTTTTTTTTTTTT',
] as const;

/** Where the map of the valley ends. You never have to come here either, but whoever lives here has never seen a hero before. */
const FURTHER = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'TTTTTT~~~~~TTTTTTT.....TTTTT',
  'TTTT~~~~~~~~rTT..aaaaa..TTTT',
  'TTT~~~~~~~~~rr...abbba...oTT',
  'TTr~~~~~~~~rrr...abPba..oooT',
  'TTrr~~~~~~rrr....abbba.ooooT',
  'TTrrrr~~rrrr.....aasaa.ooooT',
  'TTTrrrrrrr.....,...:..,.oooT',
  'TTT................:......TT',
  'TT...:::::::::::::::.......T',
  'T....:....k........:::::::::',
  'T.ccc:cccccc.......:...i...T',
  'T.ccc:ccccccc..,...:......TT',
  'TTcccccccccccc.....:..oooo.T',
  'TTccccccccccccc....:.ooooooT',
  'TTTcccccccccccc.......oooooT',
  'TTTTccccccccccc..TT..oooooTT',
  'TTTTTTTcccccTTTTTTTT..ooTTTT',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTT',
] as const;

/**
 * Where everybody went. The nicest village in the valley, and nobody in it has been told to do anything for weeks.
 * There is tall grass, and nothing jumps out of it: up here, they come to you.
 */
const HIGH_MEADOW = [
  '^^^^^^^^^^^^^^^^^^^^~~^^^^^^',
  '^^^^TTT^^^^TT^^^^^^^~~^^^^^^',
  '^^TT...TTTT..TTT^^^~~^^^TT^^',
  '^TT..,......,...TT.~~.TT..T^',
  '^T.zzz....,....zzz.~~.,....^',
  '^..zZz..L...L..zZz.w~..zzz.^',
  '^,..:..L.....L..:..~~..zZz.^',
  '^...:...........:..~~...:,.^',
  '^...:::::::::::::::==:::::::',
  '^.,.....:.......:..~~....,.^',
  '^T......:..k....:..~~.oooT.^',
  '^TT..zzz:.......:..~~ooooTT^',
  '^.,..zZz:...u...:,.~~oooo.T^',
  '^.....:.:.......:..~~roo..T^',
  '^.....:::::::::::.~~rr.,..T^',
  '^T...,....:....,..~~r....TT^',
  '^TT.......:..i...~~~...TTT^^',
  '^^TTT..,..:......~~.TTTT^^^^',
  '^^^^TTTT..:..TTTT~~TT^^^^^^^',
  '^^^^^^^^^^:^^^^^^~~^^^^^^^^^',
] as const;

/**
 * The Labours. Ten ledges, ten trials, and one way through them: down. Whoever keeps a ledge stands on the only stairs to the next one.
 * It was dug to follow the water, because the water seemed to know where it was going.
 */
const WATERFALL = [
  '^^^^^^^||||^^^^^^^',
  // The Oracle
  '^.i....~~~~.,.TT.^',
  ':::::::====::::..^',
  '^..k...~~~~...:..^',
  '%%%%%%%||||%%%t%%%',
  '%%%%%%%||||%%%t%%%',
  // The Sphinx
  '^T.pp..~~~~...:..^',
  '^..::::====::::.D^',
  '^..:...~~~~...pp.^',
  '%%%t%%%||||%%%%%%%',
  '%%%t%%%||||%%%%%%%',
  // The Norn
  '^..:.,.~~~~......^',
  '^..::::====::::..^',
  '^T.....~~~~.,.:..^',
  '%%%%%%%||||%%%t%%%',
  '%%%%%%%||||%%%t%%%',
  // The Labyrinth
  '^.,..L.~~~~...:..^',
  '^D.::::====::::..^',
  '^..:...~~~~.L...T^',
  '%%%t%%%||||%%%%%%%',
  '%%%t%%%||||%%%%%%%',
  // Loki's Trick
  '^..:...~~~~......^',
  '^..::::====::::..^',
  '^TT....~~~~...:..^',
  '%%%%%%%||||%%%t%%%',
  '%%%%%%%||||%%%t%%%',
  // The Cyclops
  '^XX..k.~~~~...:..^',
  '^X.::::====::::..^',
  '^..:...~~~~..B.XX^',
  '%%%t%%%||||%%%%%%%',
  '%%%t%%%||||%%%%%%%',
  // The Rainbow Bridge
  '^..:...~~~~.B....^',
  '^..::::====::::..^',
  '^BB..B.~~~~...:..^',
  '%%%%%%%||||%%%t%%%',
  '%%%%%%%||||%%%t%%%',
  // Achilles' Heel
  '^.l....~~~~...:..^',
  '^..::::====::::..^',
  '^..:...~~~~..X.D.^',
  '%%%t%%%||||%%%%%%%',
  '%%%t%%%||||%%%%%%%',
  // Pandora's Box
  '^..:.L.~~~~.L..L.^',
  '^..::::====::::..^',
  '^L...L.~~~~.L.:..^',
  '%%%%%%%||||%%%t%%%',
  '%%%%%%%||||%%%t%%%',
  // The Burden of Atlas
  '^......~~~~...:..^',
  '^.nnn..~~~~...:.,^',
  '^.nNn.~~~~~~.::..^',
  '^..:.~~~~~~~~:...^',
  '^..:::=======:..T^',
  '^T...~~~~~~~~rr.T^',
  '^TT..r~~~~~~rrTTT^',
  '^^^TTTT~~~~TTTT^^^',
  '^^^^^^^~~~~^^^^^^^',
] as const;

export type MapId = 'village' | 'guild' | 'commons' | 'further' | 'road' | 'tallow' | 'jospers' | 'highMeadow' | 'waterfall';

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
  /** Cobbles instead of a dirt road. */
  paved?: boolean;
  /** Lancelynx stays outside. It has its reasons. */
  catWaits?: boolean;
  /** Whoever lives here grows along with your team, up to this level. Everywhere else, a second visit is a walk in the park. */
  keepsUp?: number;
}

/** What is behind a fight. */
export type Scenery = 'meadow' | 'gold' | 'jungle' | 'town' | 'night' | 'heights' | 'falls';
export function sceneryAt(map: MapId, cell: Cell): Scenery {
  if (map === 'road') return 'night';
  if (map === 'tallow' || map === 'jospers') return 'town';
  if (map === 'highMeadow') return 'heights';
  if (map === 'waterfall') return 'falls';
  if (tileAt(map, cell) === 'c') return 'gold';
  return map === 'further' ? 'jungle' : 'meadow';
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
      { at: { x: 0, y: 12 }, to: 'commons', arrive: { x: 24, y: 8 }, facing: 'left' },
      { at: { x: 11, y: 0 }, to: 'road', arrive: { x: 11, y: 24 }, facing: 'up', rest: CAMP },
      { at: { x: 12, y: 0 }, to: 'road', arrive: { x: 11, y: 24 }, facing: 'up', rest: CAMP },
    ],
  },
  guild: {
    tiles: GUILD,
    indoor: true,
    exits: [{ at: { x: 4, y: 6 }, to: 'village', arrive: { x: 4, y: 11 }, facing: 'down' }],
  },
  commons: {
    tiles: COMMONS,
    indoor: false,
    keepsUp: 30,
    exits: [
      { at: { x: 25, y: 8 }, to: 'village', arrive: { x: 1, y: 12 }, facing: 'right' },
      { at: { x: 0, y: 8 }, to: 'further', arrive: { x: 26, y: 10 }, facing: 'left', rest: { map: 'further', cell: { x: 11, y: 10 } } },
    ],
  },
  further: {
    tiles: FURTHER,
    indoor: false,
    keepsUp: 100,
    exits: [{ at: { x: 27, y: 10 }, to: 'commons', arrive: { x: 1, y: 8 }, facing: 'right', rest: { map: 'village', cell: SAFE_SPOT } }],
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
    paved: true,
    gate: 'orderRead',
    darkness: 0.5,
    // The only warm window in town.
    lights: [{ cell: { x: 19, y: 8 }, radius: 2.4 }],
    exits: [
      { at: { x: 9, y: 16 }, to: 'road', arrive: { x: 14, y: 1 }, facing: 'down' },
      { at: { x: 19, y: 7 }, to: 'jospers', arrive: { x: 3, y: 4 }, facing: 'up' },
      { at: { x: 17, y: 0 }, to: 'highMeadow', arrive: { x: 10, y: 18 }, facing: 'up', rest: { map: 'highMeadow', cell: { x: 10, y: 10 } } },
      { at: { x: 18, y: 0 }, to: 'highMeadow', arrive: { x: 10, y: 18 }, facing: 'up', rest: { map: 'highMeadow', cell: { x: 10, y: 10 } } },
    ],
  },
  jospers: {
    tiles: JOSPERS,
    indoor: true,
    catWaits: true,
    exits: [{ at: { x: 3, y: 5 }, to: 'tallow', arrive: { x: 19, y: 8 }, facing: 'down' }],
  },
  highMeadow: {
    tiles: HIGH_MEADOW,
    indoor: false,
    autumn: true,
    exits: [
      { at: { x: 10, y: 19 }, to: 'tallow', arrive: { x: 17, y: 2 }, facing: 'down', rest: STOVE },
      { at: { x: 27, y: 8 }, to: 'waterfall', arrive: { x: 1, y: 2 }, facing: 'right', rest: { map: 'waterfall', cell: { x: 2, y: 3 } } },
    ],
  },
  waterfall: {
    tiles: WATERFALL,
    indoor: false,
    exits: [{ at: { x: 0, y: 2 }, to: 'highMeadow', arrive: { x: 26, y: 8 }, facing: 'left', rest: { map: 'highMeadow', cell: { x: 10, y: 10 } } }],
  },
};

export type Tile =
  | 'T' | '.' | ',' | ':' | '=' | '~' | 'o' | 'r' | 'h' | 'd' | 'm' | 'M' | 'w' | 'k' | 'G' | '*'
  | 'c' | 'y' | 'a' | 'b' | 'P' | 's' | '^' | 'i' | 'q' | 'n' | 'N' | 'j' | 'J' | 'H' | 'I'
  | 'f' | 'F' | 'l' | 'B' | 'X' | 'z' | 'Z' | 'L' | '%' | '|' | 't' | 'W' | 'A' | '_' | 'R' | 'x' | 'S' | 'D' | 'p' | 'V' | 'C' | 'u' | 'e' | ' ';

const WALKABLE = new Set<Tile>(['.', ',', ':', '=', 'o', 'r', 'c', 't', '_', 'R']);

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

/** Turns up in any tall grass, but only once the story has mentioned the vote. `talent`: see rollGifts(). Nobody becomes a legend by being average. */
export const LEGENDARY = { species: 'ballotross', level: 8, talent: 8 } as const;

/** Every ledge of the waterfall is this many rows: three to stand on and two to fall down. */
const LEDGE = 5;
/** On which ledge you are standing, counted from 0. */
export const ledgeAt = ({ y }: Cell): number => Math.min(KEEPERS.length - 1, Math.max(0, Math.floor((y - 1) / LEDGE)));
/** Where the keeper of a ledge stands: on the one step that everybody has to take. At the bottom that is a doorstep. */
export function postOf(keeper: KeeperId): { cell: Cell; aside: Cell } {
  const ledge = KEEPERS.indexOf(keeper);
  if (ledge === KEEPERS.length - 1) return { cell: { x: 3, y: 49 }, aside: { x: 4, y: 49 } };
  const [x, y] = [ledge % 2 ? 3 : 14, ledge * LEDGE + 3];
  return { cell: { x, y }, aside: { x: ledge % 2 ? x - 1 : x + 1, y } };
}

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

/** Names for the places where somebody lives, and for the other ways to meet somebody. The Roll of Honour uses them as hints. */
export type Haunt = 'meadow' | 'reeds' | 'grass' | 'wheat' | 'pond' | 'camp' | 'dark' | 'thicket' | 'maize' | 'lagoon' | 'town' | 'legend' | 'grown' | 'heights';

/** Weights are relative: 65 and 35 mean about two in three and one in three. */
export interface Habitat {
  haunt: Haunt;
  rows: readonly EncounterRow[];
  /** Out here they have learned to save up glory. */
  saving?: boolean;
}

/** One line per creature: who, from level, to level, how often. */
const row = (species: SpeciesId, min: number, max: number, weight: number): EncounterRow => ({ species, min, max, weight });

/** Small ones, mostly. The further from home, the more often somebody has already grown. Where a place keeps up with you, so do they. */
const HABITATS: Partial<Record<MapId, Partial<Record<Tile | 'dark', Habitat>>>> = {
  village: {
    o: { haunt: 'meadow', rows: [row('thatchling', 3, 4, 45), row('wickit', 3, 4, 28), row('tickadee', 2, 2, 14), row('turnibble', 3, 3, 13)] },
    r: { haunt: 'reeds', rows: [row('weirling', 7, 7, 72), row('canoodle', 5, 6, 18), row('thatchling', 4, 5, 10)] },
  },
  commons: {
    o: { haunt: 'grass', rows: [row('peatchick', 4, 5, 26), row('hedgelock', 4, 5, 22), row('bobbinsect', 4, 5, 22), row('turnibble', 4, 5, 16), row('tickadee', 4, 5, 14)] },
    c: { haunt: 'wheat', rows: [row('doughmouse', 5, 6, 26), row('scaredycrow', 5, 6, 21), row('beeswhacks', 5, 6, 19), row('paprigka', 5, 6, 18), row('sparrocket', 5, 6, 16)] },
    r: { haunt: 'pond', rows: [row('stewt', 5, 6, 22), row('canoodle', 5, 6, 17), row('shrimpoo', 5, 6, 17), row('tadstool', 5, 6, 16), row('apothecarp', 6, 7, 15), row('drizzelly', 6, 7, 13)] },
  },
  road: {
    // Next to the kettle, for everybody who arrives without a light.
    o: { haunt: 'camp', rows: [row('wickit', 5, 6, 52), row('tinkerrier', 5, 6, 20), row('kindlekid', 5, 6, 16), row('thatchling', 5, 6, 12)] },
    dark: {
      haunt: 'dark',
      saving: true,
      rows: [
        row('potmole', 7, 8, 24), row('dingbat', 7, 8, 20), row('fawneral', 7, 8, 16), row('tinkerrier', 7, 8, 13),
        row('kindlekid', 7, 8, 10), row('wickit', 7, 8, 9), row('weirling', 7, 8, 8),
      ],
    },
  },
  further: {
    // Tall grass without a trick, because this is also where the legend walks.
    o: {
      haunt: 'thicket',
      rows: [
        row('quetzel', 9, 11, 24), row('acorntant', 8, 10, 22), row('recordadder', 8, 10, 22), row('fawneral', 8, 10, 12),
        row('arachknit', 10, 12, 8), row('clockatoo', 10, 12, 6), row('portcupine', 11, 12, 6),
      ],
    },
    c: {
      haunt: 'maize',
      saving: true,
      rows: [
        row('owlphabet', 8, 10, 24), row('ocelatte', 9, 11, 23), row('claygator', 9, 11, 17), row('quetzel', 9, 11, 10),
        row('harevest', 10, 12, 10), row('hamburner', 10, 12, 8), row('scarecrew', 10, 12, 8),
      ],
    },
    r: {
      haunt: 'lagoon',
      saving: true,
      rows: [
        row('squidoodle', 9, 11, 26), row('dripphin', 9, 11, 26), row('drizzelly', 8, 10, 14), row('claygator', 9, 11, 12),
        row('umbrellyfish', 10, 12, 8), row('lobstyler', 10, 12, 7), row('croakabinet', 11, 12, 7),
      ],
    },
  },
};

/** Where to look for somebody: all the places they live, or the other way you get to know them. */
export function hauntsOf(species: SpeciesId): Haunt[] {
  if (species === LEGENDARY.species) return ['legend'];
  if (species === 'tollwether') return ['heights'];
  const habitats = Object.values(HABITATS).flatMap((map) => Object.values(map));
  const found = habitats.filter(({ rows }) => rows.some((r) => r.species === species)).map(({ haunt }) => haunt);
  if (found.length > 0) return found;
  return rootOf(species) === species ? ['town'] : ['grown'];
}

/** On a dark road the light decides, not the ground: a lit path is as safe as a street. */
export function habitatAt(map: MapId, cell: Cell, burning: readonly string[]): Habitat | undefined {
  return HABITATS[map]?.[isPitchDark(map, cell, burning) ? 'dark' : tileAt(map, cell)];
}
