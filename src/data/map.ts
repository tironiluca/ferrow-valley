import { isLit, type Light } from '../core/light.ts';
import { PROJECTIONS, stepped, type Projection, type View } from '../core/projection.ts';
import type { SpeciesId } from '../core/types.ts';
import { KEEPERS, won, type KeeperId } from './challengers.ts';
import { rootOf } from './creatures.ts';
import { isBeast, type BeastId } from './legends.ts';
import type { Cell, Direction } from '../core/world.ts';
import type { Flag } from './story.ts';
import { DEPTHS } from './below.ts';
import { CAVES } from './caves.ts';
import { HOUSES } from './houses.ts';
import { GORGES } from './gorge.ts';
import { MILL_FLOOR } from './mill.ts';
import { OLD_PATH } from './oldPath.ts';
import { groundOf, TRIALS } from './trials.ts';
import { relayLights } from './lanterns.ts';
import { AFLOAT, BOATS_WANTED, BOATSHED, EMPTY_SHED, FULL_SHED, NEXT_BOAT, OPEN_HOUSE, SLIPWAY } from './slipway.ts';

/*
 * One character per tile. Edit a map and the game changes.
 *
 * Outdoors
 *   T tree      . grass     , flowers    : path      = bridge    ~ water
 *   o tall grass   r reeds   c wheat                <- ambient wild encounters (other habitats have optional signs)
 *   y the pole where the scarecrow used to be
 *   h hut       d its door  m mill       M its door  w mill wheel
 *   k kettle    G gate      * lamp post  ^ rock          i signpost  q flood stone
 *   n town house, N its door      j Josper's house, J its door      H town hall, I its door
 *   f smithy, F its fire          l anvil     B barrel     X crate
 *   z creature house, Z its door  L lantern   % cliff      | falling water   t stairs
 *   + the dam    ! a notice   & the noon cart   - ice
 *   ( boat shed, ) its door   < a boat, in it or on the water
 *   What is in your way on purpose is not in here, see obstacles.ts. Water without a bridge is.
 *
 * Indoors
 *   W wall      A wall with the call     _ floor     R rug       x doormat
 *   S shelves   D desk      p pile of pleas  C wall with a hook   u table   e stove
 *   V wall towards the camera: drawn from above, left out in isometric so you can see into the room
 *   Q what was under the rug     v the way back up     Y shelf of pleas   E the same, with a drawing on top   U empty shelf
 *   K rug with a corner folded back             $ a small shield             O a rug, rolled up
 *   # cogwheels on the wall    > a boat that has only been started
 *   g somebody made of wood, on a bench         ? a stone with writing on it 0 a door without a handle
 */

/** The same place with a few tiles changed. Whatever isn't listed stays exactly where it was. */
const change = (rows: readonly string[], ...changes: readonly (readonly [x: number, y: number, tile: string])[]): readonly string[] =>
  rows.map((row, y) => changes.reduce((now, [x, at, tile]) => (at === y ? now.slice(0, x) + tile + now.slice(x + tile.length) : now), row));

/** Every ledge of the waterfall is this many rows: three to stand on and two to fall down. */
export const LEDGE = 5;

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
  '::::::::::::::::::==::::',
  'T.....,....:*.....~~.rrT',
  'TT..T....,.:......~~rrrT',
  'T...,......:..fff.~~.rrT',
  'T..........:.XfFfB~~..TT',
  'TT...,.....:::::.l~~TTTT',
  'TT..T....*..,.....~~..TT',
  'TTTTT..T..,..T..TT~~TTTT',
  'TTTTTTTTTTTTTTTTTT~~TTTT',
] as const;

/** Before the mill, nobody has walked past the reeds for a while. */
const FIRST_DAY = change(VILLAGE, [22, 12, 'rT']);

/** Late in the year. The river has come over the far bank, and most of the reeds are standing in it. */
const FLOODED = change([
  ...VILLAGE.slice(0, 8),
  'T.,........::::::.~~~rrT',
  'T..hhh.....::..*..~~~~rT',
  'T..hdh..k..::..,..~~~~rT',
  'TTi.:......::.....~~.~rT',
  VILLAGE[12],
  'T.....,....:*.....~~.r~T',
  'TT..T....,.:......~~~r~T',
  'T...,......:..fff.~~~~rT',
  ...VILLAGE.slice(16),
], [14, 6, '!']);
/** A path that wasn't there yesterday. Nobody has made it: somebody has only walked along here, and it has stayed. */
const WAY_DOWN = change(VILLAGE, [11, 18, ':'], [11, 19, ':'], [11, 20, ':']);
/** The cart from the first day. This time there is nobody in its way. */
const SNOWED_IN = change(FLOODED, [14, 11, '&']);
/** Next to the gate, where a tree used to be. It doesn't get tired. */
const propped = (rows: readonly string[]): readonly string[] => change(rows, [13, 1, '/']);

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

/** The rug, from the day somebody has been underneath it. */
const GUILD_CORNER = change(GUILD, [3, 3, 'K']);
const GUILD_OPEN = change(GUILD, [3, 3, 'Q_R'], [3, 4, '_RR']);
/** Something is lying exactly where you have to walk around it every time. */
const GUILD_LEFT = change(GUILD_OPEN, [4, 4, '$']);
const GUILD_SPRING = change(GUILD, [3, 3, 'Q_'], [3, 4, '__'], [1, 4, 'O'], [8, 4, '$']);
const GUILD_AFTER = change(GUILD_SPRING, [8, 4, '_']);

/** One long room, so that you have to walk past all of them to get to the only light. */
const CELLAR = [
  'WWWWWWWWWWW',
  'WYYYUYYEYYV',
  'W_________V',
  'W____u____V',
  'W_________V',
  'WYEY___YYYV',
  'W_________V',
  'WYYY___YYEV',
  'W_________V',
  'WYYY___YYYV',
  'W_________V',
  'WYYE___YYYV',
  'W_________V',
  'WYYY___EYYV',
  'W_________V',
  'WYYY___YEYV',
  'W_________V',
  'W_________V',
  'VVVVVvVVVVV',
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
  '^TT..::::::..^^^^~~..^',
  '^T..*:...T^^^^^^~~^^^^',
  '^T...:..TT^^^^^~~^^^^^',
  '^TT..:.TT^^^^^~~^^^^^^',
  '^^T..:..T^^..~~..^^^^^',
  '^^T..:....*.~~....T^^^',
  '^^TT.:::::::=~:::..T^^',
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
  '^..:..B*.:.........:...^',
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
  'TTrr~~~.~~rr....ooooooooTT',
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

/** One field of wheat less, and one neighbour more. */
const COMMONS_SPRING = change(COMMONS, [16, 9, '.,......'], [16, 10, '........'], [16, 11, ',.......'], [16, 12, '....,...']);

/** Where the map of the valley ends. You never have to come here either, but whoever lives here has never seen a hero before. */
const FURTHER = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'TTTTTT~~~~~TTTTTTT.....TTTTT',
  'TTTT~~~~~~~~rTT..aaaaa..TTTT',
  'TTT~~~~.~~~~rr...abbba...oTT',
  'TTr~~~~~~~~rrr...abPba..oooT',
  'TTrr~~~~~~rrr....abbba.ooooT',
  'TTrrrr~~rrrr.....aasaa.ooooT',
  'TTTrrrrrrr.....,...:..,.oooT',
  'TTT................:......TT',
  'TT...:::::::::::::::.......T',
  'T....:....k........:::::::::',
  'T.ccc:cc.ccc.......:...i...T',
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
  '^^^^^^^^^^^^^^^^^^:^~~^^^^^^',
  '^^^^TTT^^^^TT^^^^^:^~~^^^^^^',
  '^^TT...TTTT..TTT^^G~~^^^TT^^',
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
  ':::::::::::::::::.~~rr.,..T^',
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
  '^XX.k..~~~~...:..^',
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

/** One laurel, one bridge. The rest you have to cross the way everybody did before there were bridges. */
const fallsAfter = (laurels: number): readonly string[] =>
  TRIALS.slice(laurels).reduce<readonly string[]>((rows, trial, i) => change(rows, ...trial.map((row, y) => [0, (laurels + i) * LEDGE + 1 + y, groundOf(row)] as const)), WATERFALL);

/** The autumn took the bridge, and the volunteers are waiting for somebody to volunteer. */
const HIGH_WATER = change(HIGH_MEADOW, [19, 8, '~~']);

/** Where the river starts, or stops, depending on whom you ask. Everybody in the valley has a place to stand here, and only one of them has ever used it. */
const DAM = [
  '^^~~~~~~~~~~~~~~~~~~~~~~~~^^',
  '^^~~~~~~~~~~~~~~~~~~~~~~~~^^',
  '^^~~~~~~~~~~~~~~~~~~~~~~~~^^',
  '^^~~~~~~~~~~~~~~~~~~~~~~~~^^',
  '^^~~~~~~~~~~~~~~~~~~~~~~~~^^',
  '^^++++++++++++++++++++++++^^',
  '^...................~~.....^',
  '^...................~~.....^',
  '^...................~~.....^',
  '^T..................~~.....^',
  '^...........:.......~~....T^',
  '^...........:.......~~.....^',
  '^...........:.......~~...TT^',
  '^T..........:.......~~....T^',
  '^...........:.......~~..T.T^',
  '^T..........:.......~~.TTTT^',
  '^TT.T.......:.....T.~~TTT^^^',
  '^^TTTT.T....:..T.TT.~~^^^^^^',
  '^^^^^^^^^^^^:^^^^^^^~~^^^^^^',
] as const;

/** Chapter seven, from the shore to the last step. */
export type Depth = 'landing' | 'asphodel' | 'hill' | 'hilltop' | 'loom' | 'lethe' | 'farBank' | 'stairs' | 'lastStairs';
export type MapId = 'village' | 'slipway' | 'boatshed' | 'guild' | 'cellar' | 'commons' | 'further' | 'road' | 'tallow' | 'jospers' | 'highMeadow' | 'oldPath' | 'waterfall' | 'dam'
  /** Under the mountain, on the way up. See caves.ts. */
  | 'gorge' | 'icefall' | 'mill' | 'echoCave' | 'firstGlass' | 'secondGlass' | 'pool'
  /** Inside of the pyramid, from the ground up. See houses.ts. */
  | 'lords' | 'counting' | 'darkHouse' | 'jaguars' | 'roof'
  | Depth;
export type Flags = Readonly<Record<Flag, boolean>>;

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
  /** Until this flag is up, it is only a rug. */
  needs?: Flag;
}

export interface GameMap {
  /** On the first day. Ask tilesOf() what it looks like now. */
  tiles: readonly string[];
  /** What has changed since. The last one whose flag is up counts. */
  later?: readonly { since: Flag; tiles: readonly string[] }[];
  indoor: boolean;
  exits: readonly Exit[];
  /** The flag that opens its gate. */
  gate?: Flag;
  /** 0 = day, 1 = black. Without it, light doesn't matter on this map. */
  darkness?: number;
  /** Lights that are always on, besides the kettle. */
  lights?: readonly Light[];
  autumn?: boolean;
  /** The sun doesn't come down here before June. */
  frozen?: boolean;
  /** Half of it is somewhere else than you are, so you get to see all of it at once. */
  whole?: boolean;
  /** Cobbles instead of a dirt road. */
  paved?: boolean;
  /** Lancelynx stays outside. It has its reasons. */
  catWaits?: boolean;
  /** Whoever lives here grows along with your team, up to this level and never past wildLimit(). Everywhere else, a second visit is a walk in the park. */
  keepsUp?: number;
  /** No list of names and no line that tells you what to do. Some rooms you walk through without any help. */
  silent?: boolean;
  /** Stone walls and flagstones, and no window anywhere. */
  vault?: boolean;
  /** Built by people who liked numbers, a very long time before anybody built the valley. */
  carved?: boolean;
  /** Bare rock, and somebody who repeats everything. */
  cave?: boolean;
  /** The other side of the river. No sun, no weather, no wonders, and everybody has time. */
  below?: boolean;
  /** The water is falling, or about to. Nobody carries you across that. */
  rapids?: boolean;
}

/** One year, told by the ground. It is always the story that turns the page, and never the clock. */
export type Season = 'summer' | 'autumn' | 'winter' | 'spring';
export function seasonOf(map: MapId, flags: Flags): Season {
  if (MAPS[map].frozen) return 'winter';
  if (flags.damMended) return 'spring';
  if (flags.catLeft) return 'winter';
  // Up the hill it has been autumn since you got there.
  return MAPS[map].autumn || flags.homeAgain ? 'autumn' : 'summer';
}

/** What is behind a fight. */
export type Scenery = 'meadow' | 'gold' | 'jungle' | 'town' | 'night' | 'heights' | 'falls' | 'winter';
/** The skies that a legend brings along. No place in the valley looks like this. */
export type Omen = 'summit' | 'equinox' | 'abyss' | 'styx' | 'eclipse';
export type Sky = Scenery | Omen;
export function sceneryAt(map: MapId, cell: Cell, flags: Flags): Scenery {
  if (map === 'road' || map === 'darkHouse' || MAPS[map].cave || MAPS[map].below) return 'night';
  if (MAPS[map].carved) return 'jungle';
  const season = seasonOf(map, flags);
  if (season === 'winter') return 'winter';
  if (map === 'tallow' || map === 'jospers') return 'town';
  if (map === 'highMeadow' || map === 'oldPath') return season === 'spring' ? 'meadow' : 'heights';
  if (map === 'waterfall') return 'falls';
  if (tileAt(map, cell, flags) === 'c') return 'gold';
  return map === 'further' ? 'jungle' : 'meadow';
}

/** Where you wake up after losing: next to the kettle in the village. */
export const SAFE_SPOT: Cell = { x: 8, y: 11 };
const CAMP: Place = { map: 'road', cell: { x: 11, y: 22 } };
const STOVE: Place = { map: 'jospers', cell: { x: 5, y: 2 } };

const UNDER_THE_TREES: Place = { map: 'further', cell: { x: 11, y: 10 } };
const CAVE = { indoor: true, cave: true, darkness: 0.45 } as const;
/** The cat isn't allowed on the boat. It has been told so. */
const DEEP = { indoor: true, cave: true, below: true, whole: true, darkness: 0.3, catWaits: true } as const;
const INSIDE = { indoor: true, vault: true, carved: true, catWaits: false } as const;

export const MAPS: Record<MapId, GameMap> = {
  village: {
    tiles: FIRST_DAY,
    later: [{ since: 'millRunning', tiles: VILLAGE }, { since: 'homeAgain', tiles: FLOODED }, { since: 'catLeft', tiles: SNOWED_IN }, { since: 'gatePropped', tiles: propped(SNOWED_IN) }, { since: 'damMended', tiles: propped(VILLAGE) }, { since: 'repliesTaken', tiles: propped(WAY_DOWN) }],
    indoor: false,
    gate: 'gateOpen',
    exits: [
      { at: { x: 4, y: 10 }, to: 'guild', arrive: { x: 4, y: 5 }, facing: 'up' },
      { at: { x: 16, y: 6 }, to: 'mill', arrive: { x: 6, y: 11 }, facing: 'up', needs: 'millAsked' },
      { at: { x: 0, y: 12 }, to: 'commons', arrive: { x: 24, y: 8 }, facing: 'left' },
      { at: { x: 23, y: 12 }, to: 'slipway', arrive: { x: 1, y: 6 }, facing: 'right', needs: 'millRunning' },
      { at: { x: 11, y: 20 }, to: 'landing', arrive: { x: 9, y: 1 }, facing: 'down', needs: 'repliesTaken' },
      { at: { x: 11, y: 0 }, to: 'road', arrive: { x: 11, y: 24 }, facing: 'up', rest: CAMP },
      { at: { x: 12, y: 0 }, to: 'road', arrive: { x: 11, y: 24 }, facing: 'up', rest: CAMP },
    ],
  },
  guild: {
    tiles: GUILD,
    later: [
      { since: 'millDrained', tiles: GUILD_CORNER },
      { since: 'cellarOpen', tiles: GUILD_OPEN },
      { since: 'catLeft', tiles: GUILD_LEFT },
      { since: 'damMended', tiles: GUILD_SPRING },
      { since: 'catAsked', tiles: GUILD_AFTER },
    ],
    indoor: true,
    exits: [
      { at: { x: 4, y: 6 }, to: 'village', arrive: { x: 4, y: 11 }, facing: 'down' },
      { at: { x: 3, y: 3 }, to: 'cellar', arrive: { x: 5, y: 17 }, facing: 'up', needs: 'cellarOpen' },
    ],
  },
  // Over the bridge, past the reeds. See slipway.ts.
  slipway: {
    tiles: SLIPWAY,
    later: [{ since: 'boatOut', tiles: AFLOAT }, { since: 'shedBuilds', tiles: BOATS_WANTED }, { since: 'shedOpens', tiles: OPEN_HOUSE }],
    indoor: false,
    exits: [
      { at: { x: 0, y: 6 }, to: 'village', arrive: { x: 22, y: 12 }, facing: 'left' },
      { at: { x: 8, y: 4 }, to: 'boatshed', arrive: { x: 8, y: 5 }, facing: 'up' },
    ],
  },
  boatshed: {
    tiles: BOATSHED,
    later: [{ since: 'boatOut', tiles: EMPTY_SHED }, { since: 'shedBuilds', tiles: NEXT_BOAT }, { since: 'shedOpens', tiles: FULL_SHED }],
    indoor: true,
    exits: [{ at: { x: 8, y: 6 }, to: 'slipway', arrive: { x: 8, y: 5 }, facing: 'down' }],
  },
  // Under the mill, as long as the river is in there. Afterwards it is a dry cellar with a nice echo, and a drain.
  mill: {
    tiles: MILL_FLOOR,
    whole: true,
    indoor: true,
    vault: true,
    darkness: 0.35,
    lights: [{ cell: { x: 6, y: 12 }, radius: 3.5 }, { cell: { x: 10, y: 1 }, radius: 3 }, { cell: { x: 6, y: 6 }, radius: 7 }],
    catWaits: true,
    exits: [{ at: { x: 6, y: 12 }, to: 'village', arrive: { x: 16, y: 7 }, facing: 'down' }],
  },
  cellar: {
    tiles: CELLAR,
    indoor: true,
    darkness: 0.8,
    // The lamp, and what comes down the stairs.
    lights: [{ cell: { x: 5, y: 3 }, radius: 3 }, { cell: { x: 5, y: 18 }, radius: 1.7 }],
    catWaits: true,
    silent: true,
    vault: true,
    exits: [
      { at: { x: 5, y: 18 }, to: 'guild', arrive: { x: 3, y: 4 }, facing: 'right' },
      // Whoever has come out of there knows how to get back in.
      { at: { x: 4, y: 1 }, to: 'lastStairs', arrive: { x: 3, y: 1 }, facing: 'down', needs: 'upAgain' },
    ],
  },
  commons: {
    tiles: COMMONS,
    later: [{ since: 'damMended', tiles: COMMONS_SPRING }],
    indoor: false,
    keepsUp: 30,
    exits: [
      { at: { x: 25, y: 8 }, to: 'village', arrive: { x: 1, y: 12 }, facing: 'right' },
      { at: { x: 0, y: 8 }, to: 'further', arrive: { x: 26, y: 10 }, facing: 'left', rest: UNDER_THE_TREES },
    ],
  },
  further: {
    tiles: FURTHER,
    indoor: false,
    keepsUp: 100,
    exits: [
      { at: { x: 27, y: 10 }, to: 'commons', arrive: { x: 1, y: 8 }, facing: 'right', rest: { map: 'village', cell: SAFE_SPOT } },
      // The shadow comes down the stairs in spring, and where its head is, there is a door.
      { at: { x: 19, y: 6 }, to: 'lords', arrive: { x: 5, y: 7 }, facing: 'up', needs: 'damMended' },
    ],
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
      { at: { x: 18, y: 0 }, to: 'echoCave', arrive: { x: 8, y: 15 }, facing: 'up' },
      { at: { x: 19, y: 0 }, to: 'echoCave', arrive: { x: 8, y: 15 }, facing: 'up' },
    ],
  },
  jospers: {
    tiles: JOSPERS,
    indoor: true,
    catWaits: true,
    exits: [{ at: { x: 3, y: 5 }, to: 'tallow', arrive: { x: 19, y: 8 }, facing: 'down' }],
  },

  // Up through the mountain. The first time you have to go the long way round, and after that somebody has tidied up.
  echoCave: {
    ...CAVE,
    tiles: CAVES.echoCave,
    later: [{ since: 'highSeen', tiles: CAVES.cleared }],
    lights: [{ cell: { x: 8, y: 16 }, radius: 4 }, { cell: { x: 12, y: 0 }, radius: 3.5 }, { cell: { x: 5, y: 7 }, radius: 4.5 }],
    keepsUp: 45,
    exits: [
      { at: { x: 8, y: 16 }, to: 'tallow', arrive: { x: 18, y: 2 }, facing: 'down' },
      { at: { x: 6, y: 0 }, to: 'firstGlass', arrive: { x: 3, y: 7 }, facing: 'up' },
      { at: { x: 12, y: 0 }, to: 'highMeadow', arrive: { x: 10, y: 18 }, facing: 'up', rest: { map: 'highMeadow', cell: { x: 10, y: 10 } } },
    ],
  },
  firstGlass: {
    ...CAVE,
    whole: true,
    tiles: CAVES.firstGlass,
    lights: [{ cell: { x: 7, y: 4 }, radius: 9 }],
    exits: [
      { at: { x: 3, y: 8 }, to: 'echoCave', arrive: { x: 6, y: 1 }, facing: 'down' },
      { at: { x: 11, y: 8 }, to: 'secondGlass', arrive: { x: 5, y: 11 }, facing: 'up' },
    ],
  },
  secondGlass: {
    ...CAVE,
    whole: true,
    tiles: CAVES.secondGlass,
    lights: [{ cell: { x: 5, y: 6 }, radius: 9 }],
    exits: [
      { at: { x: 5, y: 12 }, to: 'firstGlass', arrive: { x: 11, y: 7 }, facing: 'up' },
      { at: { x: 5, y: 0 }, to: 'pool', arrive: { x: 5, y: 7 }, facing: 'up', rest: { map: 'pool', cell: { x: 5, y: 6 } } },
    ],
  },
  pool: {
    ...CAVE,
    tiles: CAVES.pool,
    lights: [{ cell: { x: 5, y: 4 }, radius: 5.5 }, { cell: { x: 5, y: 0 }, radius: 3 }],
    exits: [
      { at: { x: 5, y: 8 }, to: 'secondGlass', arrive: { x: 5, y: 1 }, facing: 'down' },
      { at: { x: 5, y: 0 }, to: 'highMeadow', arrive: { x: 10, y: 18 }, facing: 'up', rest: { map: 'highMeadow', cell: { x: 10, y: 10 } } },
    ],
  },

  highMeadow: {
    tiles: HIGH_WATER,
    later: [{ since: 'laboursSeen', tiles: HIGH_MEADOW }],
    indoor: false,
    autumn: true,
    gate: 'adelaAnswered',
    exits: [
      { at: { x: 18, y: 0 }, to: 'gorge', arrive: { x: 6, y: 9 }, facing: 'up' },
      { at: { x: 10, y: 19 }, to: 'echoCave', arrive: { x: 12, y: 1 }, facing: 'down', rest: STOVE },
      { at: { x: 0, y: 14 }, to: 'oldPath', arrive: { x: 17, y: 6 }, facing: 'left' },
      { at: { x: 27, y: 8 }, to: 'waterfall', arrive: { x: 1, y: 2 }, facing: 'right', rest: { map: 'waterfall', cell: { x: 2, y: 3 } } },
    ],
  },
  oldPath: {
    tiles: OLD_PATH,
    indoor: false,
    autumn: true,
    rapids: true,
    exits: [{ at: { x: 18, y: 6 }, to: 'highMeadow', arrive: { x: 1, y: 14 }, facing: 'right' }],
  },
  waterfall: {
    tiles: fallsAfter(0),
    later: KEEPERS.map((id, i) => ({ since: won(id), tiles: fallsAfter(i + 1) })),
    indoor: false,
    rapids: true,
    exits: [{ at: { x: 0, y: 2 }, to: 'highMeadow', arrive: { x: 26, y: 8 }, facing: 'left', rest: { map: 'highMeadow', cell: { x: 10, y: 10 } } }],
  },
  dam: {
    tiles: DAM,
    indoor: false,
    autumn: true,
    exits: [{ at: { x: 12, y: 18 }, to: 'gorge', arrive: { x: 11, y: 9 }, facing: 'left' }],
  },
  // Where the river comes down. The first time you go over the ice, and from then on past it.
  gorge: {
    tiles: GORGES.gorge,
    later: [{ since: 'damSeen', tiles: GORGES.trodden }],
    indoor: false,
    frozen: true,
    whole: true,
    exits: [
      { at: { x: 6, y: 10 }, to: 'highMeadow', arrive: { x: 18, y: 3 }, facing: 'down' },
      { at: { x: 11, y: 0 }, to: 'icefall', arrive: { x: 5, y: 10 }, facing: 'up' },
      { at: { x: 12, y: 9 }, to: 'dam', arrive: { x: 12, y: 17 }, facing: 'up', needs: 'damSeen' },
    ],
  },
  icefall: {
    tiles: GORGES.icefall,
    later: [{ since: 'stepsFound', tiles: GORGES.steps }],
    indoor: false,
    frozen: true,
    whole: true,
    exits: [
      { at: { x: 5, y: 11 }, to: 'gorge', arrive: { x: 11, y: 1 }, facing: 'down' },
      // First, so that the arrow knows about them as soon as you do.
      { at: { x: 12, y: 10 }, to: 'dam', arrive: { x: 12, y: 17 }, facing: 'up', needs: 'stepsFound' },
      { at: { x: 9, y: 0 }, to: 'dam', arrive: { x: 12, y: 17 }, facing: 'up' },
    ],
  },

  // The pyramid. You go in at the bottom, and the only way out that anybody recommends is at the top.
  lords: {
    ...INSIDE,
    tiles: HOUSES.lords,
    later: [{ since: 'lordsGreeted', tiles: HOUSES.lordsOpen }, { since: 'roofSeen', tiles: HOUSES.shortcut }],
    darkness: 0.35,
    lights: [{ cell: { x: 5, y: 1 }, radius: 3 }, { cell: { x: 5, y: 8 }, radius: 3.5 }],
    exits: [
      { at: { x: 5, y: 8 }, to: 'further', arrive: { x: 19, y: 7 }, facing: 'down', rest: UNDER_THE_TREES },
      { at: { x: 5, y: 0 }, to: 'counting', arrive: { x: 4, y: 14 }, facing: 'up', needs: 'lordsGreeted' },
      { at: { x: 9, y: 0 }, to: 'roof', arrive: { x: 4, y: 5 }, facing: 'right', needs: 'roofSeen' },
    ],
  },
  counting: {
    ...INSIDE,
    tiles: HOUSES.counting,
    darkness: 0.3,
    lights: [{ cell: { x: 4, y: 14 }, radius: 4 }, { cell: { x: 4, y: 8 }, radius: 4 }, { cell: { x: 4, y: 1 }, radius: 4 }],
    exits: [
      { at: { x: 4, y: 15 }, to: 'lords', arrive: { x: 5, y: 1 }, facing: 'down' },
      { at: { x: 4, y: 0 }, to: 'darkHouse', arrive: { x: 7, y: 10 }, facing: 'up' },
    ],
  },
  darkHouse: {
    ...INSIDE,
    tiles: HOUSES.darkHouse,
    later: [{ since: 'darkCrossed', tiles: HOUSES.planks }],
    rapids: true,
    darkness: 0.96,
    lights: [{ cell: { x: 7, y: 11 }, radius: 2.4 }, { cell: { x: 7, y: 0 }, radius: 2.4 }],
    keepsUp: 100,
    exits: [
      { at: { x: 7, y: 11 }, to: 'counting', arrive: { x: 4, y: 1 }, facing: 'down' },
      { at: { x: 7, y: 0 }, to: 'jaguars', arrive: { x: 6, y: 8 }, facing: 'up', rest: { map: 'jaguars', cell: { x: 5, y: 8 } } },
    ],
  },
  jaguars: {
    ...INSIDE,
    tiles: HOUSES.jaguars,
    keepsUp: 100,
    exits: [
      { at: { x: 6, y: 9 }, to: 'darkHouse', arrive: { x: 7, y: 1 }, facing: 'down' },
      { at: { x: 6, y: 0 }, to: 'roof', arrive: { x: 4, y: 5 }, facing: 'right' },
    ],
  },
  roof: {
    tiles: HOUSES.roof,
    indoor: false,
    paved: true,
    carved: true,
    exits: [
      { at: { x: 3, y: 5 }, to: 'jaguars', arrive: { x: 6, y: 1 }, facing: 'down' },
      { at: { x: 6, y: 9 }, to: 'further', arrive: { x: 19, y: 7 }, facing: 'down', rest: UNDER_THE_TREES },
    ],
  },

  // The way down. South of the village, where nobody goes, and everybody does.
  landing: {
    tiles: DEPTHS.landing,
    indoor: false,
    below: true,
    catWaits: true,
    darkness: 0.4,
    lights: [{ cell: { x: 9, y: 0 }, radius: 3.4 }, { cell: { x: 8, y: 10 }, radius: 2.6 }],
    exits: [
      { at: { x: 9, y: 0 }, to: 'village', arrive: { x: 11, y: 19 }, facing: 'up' },
      { at: { x: 9, y: 11 }, to: 'asphodel', arrive: { x: 10, y: 14 }, facing: 'up', needs: 'mayBoard' },
    ],
  },
  asphodel: {
    tiles: DEPTHS.asphodel,
    indoor: false,
    below: true,
    catWaits: true,
    gate: 'threeHeads',
    darkness: 0.42,
    lights: [
      { cell: { x: 10, y: 14 }, radius: 3 }, { cell: { x: 10, y: 1 }, radius: 3.2 }, { cell: { x: 1, y: 5 }, radius: 2.4 }, { cell: { x: 19, y: 5 }, radius: 2.4 },
      { cell: { x: 19, y: 9 }, radius: 2.4 }, { cell: { x: 15, y: 8 }, radius: 2.4 }, { cell: { x: 5, y: 10 }, radius: 3.4 },
    ],
    exits: [
      { at: { x: 10, y: 15 }, to: 'landing', arrive: { x: 9, y: 10 }, facing: 'up' },
      { at: { x: 1, y: 5 }, to: 'hill', arrive: { x: 6, y: 9 }, facing: 'up' },
      { at: { x: 19, y: 5 }, to: 'loom', arrive: { x: 4, y: 24 }, facing: 'up' },
      { at: { x: 19, y: 9 }, to: 'lethe', arrive: { x: 6, y: 8 }, facing: 'up' },
      { at: { x: 10, y: 0 }, to: 'stairs', arrive: { x: 1, y: 6 }, facing: 'up', needs: 'threeHeads' },
    ],
  },
  hill: {
    ...DEEP,
    tiles: DEPTHS.hill,
    later: [{ since: 'hillClimbed', tiles: DEPTHS.hillDone }],
    lights: [{ cell: { x: 5, y: 5 }, radius: 8 }],
    exits: [
      { at: { x: 6, y: 10 }, to: 'asphodel', arrive: { x: 2, y: 5 }, facing: 'right' },
      { at: { x: 1, y: 0 }, to: 'hilltop', arrive: { x: 3, y: 9 }, facing: 'up', needs: 'hillClimbed' },
    ],
  },
  hilltop: {
    ...DEEP,
    tiles: DEPTHS.hilltop,
    later: [{ since: 'topReached', tiles: DEPTHS.hilltopDone }],
    lights: [{ cell: { x: 5, y: 5 }, radius: 8 }],
    exits: [
      { at: { x: 3, y: 10 }, to: 'hill', arrive: { x: 1, y: 1 }, facing: 'down' },
      { at: { x: 9, y: 1 }, to: 'asphodel', arrive: { x: 2, y: 5 }, facing: 'right' },
    ],
  },
  // Too long to see all of it at once, and that is what cloth is like.
  loom: {
    ...DEEP,
    whole: false,
    tiles: DEPTHS.loom,
    lights: [{ cell: { x: 4, y: 20 }, radius: 6 }, { cell: { x: 4, y: 13 }, radius: 6 }, { cell: { x: 4, y: 6 }, radius: 6 }, { cell: { x: 4, y: 1 }, radius: 4 }],
    exits: [
      { at: { x: 4, y: 25 }, to: 'asphodel', arrive: { x: 18, y: 5 }, facing: 'left' },
      { at: { x: 8, y: 2 }, to: 'asphodel', arrive: { x: 18, y: 5 }, facing: 'left' },
    ],
  },
  lethe: {
    ...DEEP,
    tiles: DEPTHS.lethe,
    lights: [{ cell: { x: 7, y: 5 }, radius: 10 }],
    exits: [
      { at: { x: 6, y: 9 }, to: 'asphodel', arrive: { x: 18, y: 9 }, facing: 'left' },
      { at: { x: 11, y: 0 }, to: 'farBank', arrive: { x: 6, y: 11 }, facing: 'up' },
    ],
  },
  farBank: {
    ...DEEP,
    tiles: DEPTHS.farBank,
    lights: [{ cell: { x: 7, y: 7 }, radius: 10 }],
    exits: [
      { at: { x: 6, y: 12 }, to: 'lethe', arrive: { x: 11, y: 1 }, facing: 'down' },
      { at: { x: 13, y: 1 }, to: 'asphodel', arrive: { x: 18, y: 9 }, facing: 'left' },
    ],
  },
  stairs: {
    ...DEEP,
    tiles: DEPTHS.stairs,
    later: [{ since: 'firstFlight', tiles: DEPTHS.stairsDone }],
    lights: [{ cell: { x: 4, y: 4 }, radius: 8 }],
    exits: [
      { at: { x: 1, y: 7 }, to: 'asphodel', arrive: { x: 10, y: 1 }, facing: 'down' },
      { at: { x: 5, y: 0 }, to: 'lastStairs', arrive: { x: 5, y: 8 }, facing: 'up', needs: 'firstFlight' },
    ],
  },
  // Behind the empty shelf. It has always been there. It said so on the shelf.
  lastStairs: {
    ...DEEP,
    tiles: DEPTHS.lastStairs,
    later: [{ since: 'upAgain', tiles: DEPTHS.lastStairsDone }],
    lights: [{ cell: { x: 4, y: 5 }, radius: 9 }],
    exits: [
      { at: { x: 5, y: 9 }, to: 'stairs', arrive: { x: 5, y: 1 }, facing: 'down' },
      { at: { x: 3, y: 0 }, to: 'cellar', arrive: { x: 4, y: 2 }, facing: 'down', needs: 'lookedBack' },
    ],
  },
};

export type Tile =
  | 'T' | '.' | ',' | ':' | '=' | '~' | 'o' | 'r' | 'h' | 'd' | 'm' | 'M' | 'w' | 'k' | 'G' | '*'
  | 'c' | 'y' | 'a' | 'b' | 'P' | 's' | '^' | 'i' | 'q' | 'n' | 'N' | 'j' | 'J' | 'H' | 'I'
  | 'f' | 'F' | 'l' | 'B' | 'X' | 'z' | 'Z' | 'L' | '%' | '|' | 't' | '+' | '!' | '&' | 'K' | 'Q' | 'v' | 'Y' | 'E' | 'U' | '$' | 'O' | 'W' | 'A' | '_' | 'R' | 'x' | 'S' | 'D' | 'p' | 'V' | 'C' | 'u' | 'e' | 'g' | '?' | '0' | '-' | '(' | ')' | '<' | '>' | '#' | '/' | ' ';

const WALKABLE = new Set<Tile>(['.', ',', ':', '=', 'o', 'r', 'c', 't', '_', 'R', 'K']);

/** Where a new game begins, and where the cat is waiting. */
export const START = { map: 'guild', cell: { x: 4, y: 2 }, cat: { x: 6, y: 3 } } as const satisfies { map: MapId; cell: Cell; cat: Cell };
/** Next to you, normally. If you saved while standing on the rug, the cat is not going to join you there. */
export const catCell = (map: MapId, you: Cell, flags: Flags): Cell => ('RK'.includes(tileAt(map, you, flags)) ? START.cat : you);

/** Which version of a map you are in: 0 on the first day. */
export function editionOf(map: MapId, flags: Flags): number {
  return (MAPS[map].later?.findLastIndex(({ since }) => flags[since]) ?? -1) + 1;
}
/** The only right way to look at a map. The story digs holes in some of them. */
export function tilesOf(map: MapId, flags: Flags): readonly string[] {
  const { tiles, later } = MAPS[map];
  return later?.[editionOf(map, flags) - 1]?.tiles ?? tiles;
}
/** Rows with nothing in them but a cliff, and what falls or climbs down it. They are the same all year. */
export const cliffRows = (map: MapId): readonly boolean[] => MAPS[map].tiles.map((row) => /^[%|t]+$/.test(row));
const ledges = new Map<MapId, Projection>();
/** Where things are on the screen, in this place. From the corner, a place with cliffs has a top and a bottom. */
export function projectionOf(map: MapId, view: View): Projection {
  if (view === 'topdown') return PROJECTIONS.topdown;
  let found = ledges.get(map);
  if (!found) {
    const down = cliffRows(map);
    ledges.set(map, (found = down.includes(true) ? stepped(down) : PROJECTIONS.iso));
  }
  return found;
}
/** Outside the map counts as trees or nothing, so nobody can walk off the edge. */
export function tileAt(map: MapId, { x, y }: Cell, flags: Flags): Tile {
  return (tilesOf(map, flags)[y]?.[x] ?? (MAPS[map].indoor ? ' ' : 'T')) as Tile;
}

export const isGateOpen = (map: MapId, flags: Flags): boolean => {
  const { gate } = MAPS[map];
  return !!gate && flags[gate];
};
export function isWalkable(map: MapId, cell: Cell, flags: Flags): boolean {
  const tile = tileAt(map, cell, flags);
  return WALKABLE.has(tile) || (tile === 'G' && isGateOpen(map, flags));
}

export function exitAt(map: MapId, cell: Cell, flags: Flags): Exit | undefined {
  return MAPS[map].exits.find(({ at, needs }) => at.x === cell.x && at.y === cell.y && (!needs || flags[needs]));
}

/** The first door on the shortest way there. Closed gates count as well: knowing where to go is half of it. */
export function wayTo(from: MapId, to: MapId, flags: Flags): Exit | undefined {
  const seen = new Set([from]);
  let ways = MAPS[from].exits.map((first) => ({ first, last: first }));
  while (ways.length > 0) {
    ways = ways.filter(({ last }) => !seen.has(last.to) && (!last.needs || flags[last.needs]));
    const found = ways.find(({ last }) => last.to === to);
    if (found) return found.first;
    for (const { last } of ways) seen.add(last.to);
    ways = ways.flatMap(({ first, last }) => MAPS[last.to].exits.map((next) => ({ first, last: next })));
  }
  return undefined;
}

export interface EncounterRow {
  species: SpeciesId;
  min: number;
  max: number;
  weight: number;
}

/** Turns up in any tall grass, but only once the story has mentioned the vote. The other legends are in legends.ts. For the talent, see rollGifts(): nobody becomes a legend by being average. */
export const LEGENDARY = { species: 'ballotross', level: 8 } as const;
export const LEGENDARY_TALENT = 8;

/** On which ledge you are standing, counted from 0. */
export const ledgeAt = ({ y }: Cell): number => Math.min(KEEPERS.length - 1, Math.max(0, Math.floor((y - 1) / LEDGE)));
/** Where the stairs from the ledge above end. */
export const landingOf = (ledge: number): Cell => (ledge === 0 ? { x: 1, y: 2 } : { x: ledge % 2 ? 14 : 3, y: ledge * LEDGE + 1 });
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

/** Lamps, treasures and thorns are remembered in the save by this name. */
export const placeId = (map: MapId, { x, y }: Cell): string => `${map}:${x},${y}`;
export const lampId = placeId;

/** Lamps and kettles stay where they are, whatever happens. A test makes sure of that. */
export const lampsOf = (map: MapId): Cell[] =>
  MAPS[map].tiles.flatMap((row, y) => [...row].flatMap((tile, x) => (tile === '*' ? [{ x, y }] : [])));

/** Everything that shines on a map, apart from you. */
export function lightsOn(map: MapId, burning: readonly string[]): Light[] {
  const kettles = MAPS[map].tiles.flatMap((row, y) => [...row].flatMap((tile, x) => (tile === 'k' ? [{ x, y }] : [])));
  return [
    ...(MAPS[map].lights ?? []),
    ...(map === 'road' ? relayLights(burning) : []),
    ...kettles.map((cell) => ({ cell, radius: KETTLE_LIGHT })),
    ...lampsOf(map).filter((cell) => burning.includes(lampId(map, cell))).map((cell) => ({ cell, radius: LAMP_LIGHT })),
  ];
}

/** Too dark to walk without somebody who glows. Tallow is only gloomy. */
export const isPitchDark = (map: MapId, cell: Cell, burning: readonly string[]): boolean =>
  (MAPS[map].darkness ?? 0) > 0.8 && !isLit(cell, lightsOn(map, burning));

// ---------------------------------------------------------------- who lives where

/** Names for the places where somebody lives, and for the other ways to meet somebody. The Roll of Honour uses them as hints. */
export type Haunt = 'meadow' | 'reeds' | 'grass' | 'wheat' | 'pond' | 'camp' | 'dark' | 'thicket' | 'maize' | 'lagoon' | 'town' | 'legend' | 'grown' | 'heights' | 'echo' | 'river' | 'courtyard'
  | 'villageEdge' | 'villageBank' | 'commonsEdge' | 'furtherEdge' | 'furtherBank' | 'roadSlope' | 'roadBank' | 'highBank' | 'highSlope' | 'fallsBank' | 'damBank' | 'damSlope' | 'snowfield' | 'caveDry' | 'poolBank' | BeastId;

/** Weights are relative: 65 and 35 mean about two in three and one in three. */
export interface Habitat {
  /** Nobody comes out before this has happened. */
  since?: Flag;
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
  // Everybody who likes to hear it twice.
  echoCave: {
    r: {
      haunt: 'echo',
      saving: true,
      rows: [
        row('recordadder', 11, 13, 26), row('dingbat', 11, 13, 22), row('squidoodle', 11, 13, 16), row('stewt', 11, 13, 12),
        row('potmole', 11, 13, 10), row('clockatoo', 12, 14, 8), row('umbrellyfish', 12, 14, 6),
      ],
    },
  },
  // These have come in for the quiet. As long as somebody is pushing boulders around, they stay away: nobody can count steps and bats at
  // the same time. The levels are for the look of it. In here everybody keeps up.
  darkHouse: {
    dark: {
      since: 'darkCrossed',
      haunt: 'river',
      saving: true,
      rows: [row('dingbat', 24, 28, 26), row('owlphabet', 24, 28, 24), row('claygator', 24, 28, 22), row('potmole', 24, 28, 16), row('fawneral', 24, 28, 12)],
    },
  },
  jaguars: {
    o: {
      haunt: 'courtyard',
      saving: true,
      rows: [row('ocelatte', 26, 30, 40), row('quetzel', 26, 30, 24), row('owlphabet', 26, 30, 14), row('recordadder', 26, 30, 12), row('acorntant', 26, 30, 10)],
    },
  },
};

/** Signs are an invitation, not an ambush. The clue may be in the water, but the player investigates from land. */
export type WildlifeSign = 'tracks' | 'ripples' | 'burrow' | 'tree';
export interface WildlifeSite {
  /** Safe standing/approach cell. */
  cell: Cell;
  /** Where the clue is actually painted. */
  mark: Cell;
  sign: WildlifeSign;
  habitat: Habitat;
}

const site = (x: number, y: number, sign: WildlifeSign, haunt: Haunt, rows: readonly EncounterRow[], since?: Flag, saving = false): WildlifeSite =>
  ({ cell: { x, y }, mark: { x, y }, sign, habitat: { haunt, rows, since, saving } });

const ripple = (x: number, y: number, waterX: number, waterY: number, haunt: Haunt, rows: readonly EncounterRow[], since?: Flag, saving = false): WildlifeSite =>
  ({ ...site(x, y, 'ripples', haunt, rows, since, saving), mark: { x: waterX, y: waterY } });

const rustle = (x: number, y: number, treeX: number, treeY: number, haunt: Haunt, rows: readonly EncounterRow[], since?: Flag): WildlifeSite =>
  ({ ...site(x, y, 'tree', haunt, rows, since), mark: { x: treeX, y: treeY } });

const SNOW_WILDLIFE = [row('fawneral', 17, 19, 34), row('potmole', 17, 19, 30), row('dingbat', 17, 20, 20), row('portcupine', 19, 21, 12), row('belfright', 20, 22, 4)];
const FALLS_WILDLIFE = [row('dripphin', 14, 16, 34), row('squidoodle', 14, 16, 26), row('weirwolf', 15, 17, 18), row('umbrellyfish', 15, 17, 15), row('lobstyler', 16, 18, 7)];
const CAVE_WILDLIFE = [row('potmole', 11, 13, 34), row('dingbat', 11, 13, 28), row('recordadder', 11, 13, 22), row('clockatoo', 12, 14, 10), row('belfright', 13, 14, 6)];

const WILDLIFE: Partial<Record<MapId, readonly WildlifeSite[]>> = {
  village: [
    rustle(3, 3, 3, 2, 'villageEdge', [row('thatchling', 3, 4, 38), row('turnibble', 3, 4, 32), row('tickadee', 2, 3, 23), row('wickit', 3, 4, 7)]),
    ripple(17, 3, 18, 3, 'villageBank', [row('canoodle', 4, 5, 48), row('shrimpoo', 4, 5, 32), row('weirling', 6, 7, 20)], 'millRunning'),
  ],
  commons: [
    rustle(13, 2, 13, 1, 'commonsEdge', [row('peatchick', 4, 5, 34), row('bobbinsect', 4, 5, 30), row('hedgelock', 4, 5, 25), row('tickadee', 5, 6, 11)]),
    ripple(9, 5, 9, 4, 'pond', HABITATS.commons!.r!.rows),
    site(12, 10, 'burrow', 'wheat', HABITATS.commons!.c!.rows),
  ],
  further: [
    rustle(15, 2, 14, 2, 'furtherEdge', [row('acorntant', 8, 10, 32), row('fawneral', 8, 10, 24), row('quetzel', 9, 11, 22), row('portcupine', 10, 12, 14), row('arachknit', 11, 12, 8)]),
    ripple(10, 5, 10, 4, 'furtherBank', [row('dripphin', 9, 11, 34), row('squidoodle', 9, 11, 28), row('claygator', 9, 11, 20), row('lobstyler', 11, 12, 12), row('croakabinet', 11, 12, 6)], undefined, true),
    site(12, 11, 'burrow', 'maize', HABITATS.further!.c!.rows, undefined, true),
  ],
  // Only illuminated *off-road* ground shows these signs; the ordinary dark/camp encounters and safe lit road remain as before.
  road: [
    site(10, 2, 'burrow', 'roadSlope', [row('potmole', 7, 8, 42), row('kindlekid', 7, 8, 32), row('tinkerrier', 7, 8, 20), row('fawneral', 7, 8, 6)], undefined, true),
    ripple(11, 11, 12, 11, 'roadBank', [row('weirling', 7, 8, 38), row('canoodle', 6, 8, 32), row('drizzelly', 6, 8, 20), row('shrimpoo', 7, 8, 10)]),
  ],
  // The settlement and the volunteers are still safe. The far bank is wilderness once the bridge is open.
  highMeadow: [
    ripple(20, 16, 19, 16, 'highBank', [row('dripphin', 12, 14, 34), row('stewt', 12, 14, 24), row('weirwolf', 13, 15, 20), row('apothecarp', 13, 15, 16), row('umbrellyfish', 14, 15, 6)], 'laboursSeen', true),
    rustle(25, 12, 25, 11, 'highSlope', [row('fawneral', 12, 14, 36), row('quetzel', 12, 14, 25), row('hedgelock', 12, 14, 19), row('portcupine', 13, 15, 14), row('clockatoo', 14, 15, 6)], 'laboursSeen'),
  ],
  // Only after that ledge's trial. Ripples are on the river's quiet surface, never on a bridge or the falls.
  waterfall: [
    ripple(6, 1, 7, 1, 'fallsBank', FALLS_WILDLIFE, won('oracle'), true),
    ripple(6, 13, 7, 13, 'fallsBank', FALLS_WILDLIFE, won('norn'), true),
    ripple(6, 23, 7, 23, 'fallsBank', FALLS_WILDLIFE, won('loki'), true),
    ripple(6, 38, 7, 38, 'fallsBank', FALLS_WILDLIFE, won('heel'), true),
    ripple(6, 47, 7, 47, 'fallsBank', FALLS_WILDLIFE, won('atlas'), true),
  ],
  dam: [
    ripple(19, 10, 20, 10, 'damBank', [row('weirwolf', 19, 22, 32), row('dripphin', 19, 22, 24), row('lobstyler', 20, 23, 22), row('croakabinet', 20, 23, 16), row('umbrellyfish', 22, 24, 6)], 'damMended', true),
    site(4, 7, 'tracks', 'damSlope', [row('fawneral', 19, 22, 34), row('portcupine', 19, 22, 28), row('hedgelock', 19, 22, 22), row('clockatoo', 20, 23, 11), row('belfright', 22, 24, 5)], 'damMended', true),
  ],
  // Snow, never the sliding ice, and only after the dam story is complete.
  gorge: [site(4, 9, 'tracks', 'snowfield', SNOW_WILDLIFE, 'damMended', true)],
  icefall: [site(3, 10, 'tracks', 'snowfield', SNOW_WILDLIFE, 'damMended', true)],
  echoCave: [
    site(4, 3, 'burrow', 'caveDry', CAVE_WILDLIFE, 'highSeen', true),
    site(13, 9, 'burrow', 'caveDry', CAVE_WILDLIFE, 'highSeen', true),
  ],
  pool: [ripple(3, 3, 4, 3, 'poolBank', [row('squidoodle', 12, 14, 32), row('stewt', 12, 14, 26), row('drizzelly', 12, 14, 20), row('umbrellyfish', 13, 15, 15), row('clockatoo', 13, 15, 7)], 'highSeen', true)],
};

/**
 * A changed map can swallow a landmark. A ripple needs open water and a bank; a rustle needs a tree. Land clues stay off routes.
 * With lamps supplied, exclude dark ambient habitats. The two ponds have reeds right up to the water,
 * so their approach cells can still have the existing ambient encounters. Leave lamps unspecified for atlas and preloading,
 * which include wildlife that could be discovered here after lighting a lamp.
 */
export function wildlifeSites(map: MapId, flags: Flags, burning?: readonly string[]): readonly WildlifeSite[] {
  return (WILDLIFE[map] ?? []).filter(({ cell, mark, sign, habitat }) => {
    const tile = tileAt(map, cell, flags);
    const reedyBank = sign === 'ripples' && tile === 'r';
    return (!habitat.since || flags[habitat.since]) && ('.,_'.includes(tile) || reedyBank) &&
      (sign !== 'ripples' || tileAt(map, mark, flags) === '~') &&
      (sign !== 'tree' || tileAt(map, mark, flags) === 'T') &&
      !MAPS[map].exits.some(({ at }) => at.x === cell.x && at.y === cell.y) &&
      (burning === undefined || !habitatAt(map, cell, burning, flags) ||
        (reedyBank && !isPitchDark(map, cell, burning)));
  });
}

/** Where to look for somebody: all the places they live, or the other way you get to know them. */
export function hauntsOf(species: SpeciesId): Haunt[] {
  if (species === LEGENDARY.species) return ['legend'];
  if (isBeast(species)) return [species];
  if (species === 'tollwether') return ['heights'];
  const among = (habitats: readonly Habitat[]) => habitats.filter(({ rows }) => rows.some((r) => r.species === species)).map(({ haunt }) => haunt);
  const roaming = among(Object.values(HABITATS).flatMap((map) => Object.values(map)));
  const signs = among(Object.values(WILDLIFE).flatMap((sites) => sites.map(({ habitat }) => habitat)));
  // Somebody grown who only leaves tracks, and late at that, is still somebody whom you mostly get to know by waiting.
  const grown = rootOf(species) !== species && roaming.length === 0;
  const found = [...new Set<Haunt>([...(grown ? ['grown' as const] : []), ...roaming, ...signs])];
  return found.length > 0 ? found : ['town'];
}

/** Everybody you could meet somewhere on this map, including optional sign encounters. */
export const locals = (map: MapId, flags: Flags): SpeciesId[] => [
  ...new Set([
    ...Object.values(HABITATS[map] ?? {}).flatMap(({ since, rows }) => (since && !flags[since] ? [] : rows.map(({ species }) => species))),
    ...wildlifeSites(map, flags).flatMap(({ habitat }) => habitat.rows.map(({ species }) => species)),
  ]),
];

/** On a dark road the light decides, not the ground: a lit path is as safe as a street. */
export function habitatAt(map: MapId, cell: Cell, burning: readonly string[], flags: Flags): Habitat | undefined {
  const habitat = HABITATS[map]?.[isPitchDark(map, cell, burning) ? 'dark' : tileAt(map, cell, flags)];
  return habitat?.since && !flags[habitat.since] ? undefined : habitat;
}
