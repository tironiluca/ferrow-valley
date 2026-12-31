import type { View } from '../core/projection.ts';
import type { Cell } from '../core/world.ts';
import { blend, grain, hash, hills, int, palette, shaded, snow, times, tone as pickTone } from './colour.ts';
import { T, type Shade } from './voxels.ts';
import { featherField, featherColour, GRASS_PIGMENTS, DRY_PIGMENTS, PATH_PIGMENTS, WOOD_PIGMENTS, WATER_PIGMENTS, paintGroundDetails, type BiomeGround, type GroundDetail } from './habitatGround.ts';

/*
 * The ground of a whole map, painted as one picture. Tiles are how the rules see the world; nothing says you have to see them too.
 *
 * It works in three steps: decide what every pixel is made of (with wobbly borders, so a path doesn't look like a row of crates),
 * measure how far each pixel is from the edge of its material, and only then pick a colour. The second step is what makes a shore
 * look like a shore: shallow water, foam and a bank are all just "how far from the edge am I?".
 *
 * Plain arithmetic, no canvas, so the tests can check that what looks like water is water.
 */

export type Material =
  | 'grass' | 'dry' | 'woods' | 'tall' | 'reeds' | 'wheat' | 'path' | 'cobbles' | 'water' | 'rock' | 'bridge' | 'stone' | 'cave' | 'ice'
  | 'floor' | 'rug' | 'rugCorner' | 'slabs' | 'hole' | 'upstairs' | 'mat' | 'wallTop' | 'cliff' | 'falls' | 'steps' | 'scree' | 'ash' | 'pier' | 'styx' | 'nothing';

/** What the painter needs to know about a map. The scene fills this in, so nothing here has to know what a hut is. */
export interface Land {
  size: { x: number; y: number };
  material: (cell: Cell) => Material;
  /** Houses and furniture, each with the shadow it throws. */
  shades: readonly { cell: Cell; shade: Shade }[];
  /** Small round things. They only darken the ground they stand on. */
  things: readonly Cell[];
  /** Trunks, in tiles. Trees throw a round shadow. */
  trees: readonly Cell[];
  flowers: (cell: Cell) => boolean;
  /** Optional natural-ground pigments and fixed flat accents, shared between both projections. */
  biome?: BiomeGround;
  details?: readonly GroundDetail[];
  snowy?: boolean;
  /** Late in the year. Whatever is tall has turned as well. */
  dry?: boolean;
  /** Rows that are the foot of a cliff, for the view in which cliffs stand up. See ledges.ts. */
  down?: readonly boolean[];
}

export interface Plane {
  width: number;
  height: number;
  /** 0xAABBGGRR, the way ImageData likes it. */
  pixels: Uint32Array;
  /** Open water, far enough from the shore for a wave. */
  isDeep: (x: number, y: number) => boolean;
}

// ---------------------------------------------------------------- colour

const GRASS = palette('#5c9c49', '#68aa50', '#74b658', '#80c162', '#8ecb6c');
const DRY = palette('#87823f', '#949049', '#a29d54', '#b0aa5e', '#beb66c');
const WOODS = palette('#2c5539', '#335f3f', '#3b6945', '#44744b');
/** Grass that has heard of green. */
const ASHEN = palette('#6d6884', '#77728f', '#827d9a', '#8e89a5', '#9c97b1');
const STYX = palette('#221f3d', '#2a2849', '#343357', '#434468', '#5b5f83');
const TALL = palette('#3f7a3f', '#4a8845', '#55944b', '#61a052');
const REEDS = palette('#5f7343', '#6d824b', '#7b9054', '#899d5e');
const TALL_DRY = palette('#5b5d2d', '#696933', '#777439', '#857f40');
const REEDS_DRY = palette('#6e6638', '#7b723f', '#897e47', '#978b50');
const WHEAT = palette('#a88140', '#b89049', '#c69f53', '#d2ad5f');
const PATH = palette('#c9a772', '#d4b37e', '#dfc08b', '#e8cc99');
const WATER = palette('#2b6f97', '#33809f', '#3f93b0', '#55aac0', '#74c2cc');
const ROCK = palette('#4b4652', '#57525e', '#635e6a');
const LIMESTONE = palette('#b8a987', '#c4b592', '#cfc19d', '#dbcfae');
const CLIFF = palette('#4f4a57', '#655d67', '#7d737a', '#968a8b', '#b0a39c');
const FALLING = palette('#5fb0c8', '#86cbd8', '#b4e2e6', '#dff5f1', '#ffffff');
const PLANKS = palette('#a06f4c', '#ab7953', '#b5835b', '#be8d64');
const INKY = int('#4b3226');
const BLOSSOMS = [palette('#fdf9f0', '#f7cf5e'), palette('#f7cf5e', '#c98a2c'), palette('#f2a0a0', '#fdf9f0'), palette('#b9a5ee', '#fdf9f0')];
const LEAVES = palette('#c9622a', '#e0913a', '#a8432f');

// ---------------------------------------------------------------- materials, one function each

type Shader = (x: number, y: number, edge: number, land: Land) => number;

/** Short blades in rows that don't line up. `rate` is how many of the spots are used. */
function blades(x: number, y: number, rate: number, salt: number): -1 | 0 | 1 {
  const row = Math.floor(y / 7);
  const shift = Math.floor(hash(row, salt, 3) * 9);
  const column = Math.floor((x + shift) / 9);
  if (hash(column, row, salt) > rate) return 0;
  const [lx, ly] = [(x + shift) % 9, y % 7];
  const lean = hash(column, row, salt + 1) > 0.5 ? 1 : 0;
  if (ly === 2 && (lx === 2 || lx === 6)) return 1;
  if (ly === 3 && (lx === 2 + lean || lx === 5 + lean)) return 1;
  if (ly >= 3 && ly <= 4 && lx === 4) return -1;
  return ly === 5 && lx >= 3 && lx <= 5 ? -1 : 0;
}

const meadow = (tones: readonly number[], salt: number): Shader => (x, y, _, land) => {
  const lie = hills(x, y, 46, salt) * 0.6 + hills(x, y, 15, salt + 1) * 0.4;
  const blade = blades(x, y, 0.42, salt);
  return pickTone(land.biome ? (salt === 1 ? GRASS_PIGMENTS[land.biome] : salt === 2 ? DRY_PIGMENTS[land.biome] : undefined) ?? tones : tones, 0.12 + lie * 0.66 + (grain(x, y) - 0.5) * 0.16 + blade * 0.22);
};

/** Small stones: lit from the top left, with a shadow under them. */
function pebble(x: number, y: number, rate: number, salt: number): -2 | 0 | 1 | 2 {
  const [column, row] = [Math.floor(x / 15), Math.floor(y / 13)];
  if (hash(column, row, salt) > rate) return 0;
  const [cx, cy] = [column * 15 + 4 + hash(column, row, salt + 1) * 7, row * 13 + 4 + hash(column, row, salt + 2) * 5];
  const size = 1.6 + hash(column, row, salt + 3) * 1.6;
  const far = ((x - cx) / size) ** 2 + ((y - cy) / (size * 0.75)) ** 2;
  if (far < 1) return x - cx + y - cy < -0.4 ? 2 : 1;
  return ((x - cx - 1) / size) ** 2 + ((y - cy - 1.2) / (size * 0.75)) ** 2 < 1 ? -2 : 0;
}

const dryMeadow = meadow(DRY, 2);

const dirt: Shader = (x, y, edge, land) => {
  const lie = hills(x, y, 30, 5) * 0.55 + hills(x, y, 9, 6) * 0.45;
  // Less grit on cultivated trails, more stones where a road has been cut into the mountain.
  const rate = land.biome === 'fields' || land.biome === 'woodland' ? 0.19 : land.biome === 'upland' || land.biome === 'alpine' ? 0.43 : 0.32;
  const stone = pebble(x, y, rate, 21);
  if (stone > 0) return stone === 2 ? int('#efe2c4') : int('#b7a183');
  const tone = pickTone(land.biome ? PATH_PIGMENTS[land.biome] ?? PATH : PATH, 0.1 + lie * 0.85 + (grain(x, y) - 0.5) * 0.2);
  return stone < 0 || edge < 2 ? times(tone, 0.8) : edge < 4 ? times(tone, 0.91) : tone;
};

/** Every stone has its own size, tone and a bit of a lean, like a street that three generations have repaired. */
const cobbles: Shader = (x, y, edge) => {
  const row = Math.floor(y / 9);
  const wide = (column: number) => column * 12 + Math.floor(hash(column, row, 31) * 4);
  const from = x + (row % 2) * 6;
  let column = Math.floor(from / 12);
  if (from < wide(column)) column -= 1;
  const [lx, ly] = [from - wide(column), y % 9];
  const width = wide(column + 1) - wide(column);
  const corner = (lx < 2 || lx > width - 3) && (ly < 2 || ly > 7);
  if (ly === 8 || lx === width - 1 || corner) return int(hash(x, y, 32) > 0.93 ? '#6f7d55' : '#6b6470');
  const tone = 0.86 + hash(column, row, 33) * 0.24;
  const lit = ly === 0 || lx === 0 ? 1.12 : ly === 7 || lx === width - 2 ? 0.86 : 1;
  return times(int('#a39ba0'), tone * lit * (edge < 2 ? 0.85 : 1) * (0.97 + grain(x, y) * 0.06));
};

const water: Shader = (x, y, edge, land) => {
  const tones = land.biome ? WATER_PIGMENTS[land.biome] : WATER;
  if (edge < 2.4 + hills(x, y, 7, 8) * 1.6) {
    if (!land.biome || land.snowy) return int('#cdeee8');
    // Broken foam, with clear shallows in between. Bright, or a lake has no edge and looks as flat as the lawn.
    return blend(tones[4]!, int('#e6f8f3'), 0.4 + hills(x, y * 1.8, 8, 185) * 0.6);
  }
  const depth = Math.min(1, edge / 26);
  // Long flat streaks: that is how you see that it is lying down.
  const streak = hills(x, y * 3.4, 17, 9);
  const tone = 0.95 - depth * 0.72 + (streak - 0.5) * 0.34;
  if (edge > 9 && streak > 0.8 && y % 3 !== 1) return pickTone(tones, tone + 0.24);
  return edge < 5 && grain(x, y) > 0.7 ? (land.biome ? tones[4]! : int('#9cd9da')) : pickTone(tones, tone);
};

const wild: Record<'tall' | 'reeds', Shader> = {
  tall: (x, y, _, { dry }) => pickTone(dry ? TALL_DRY : TALL, hills(x, y, 18, 12) * 0.6 + grain(x, y) * 0.25 + blades(x, y, 0.8, 13) * 0.22 + 0.08),
  reeds: (x, y, _, land) => {
    const { dry } = land;
    // Wet between the stalks.
    const puddle = hills(x, y * 1.6, 13, 14);
    if (puddle > 0.72) return pickTone(land.biome ? WATER_PIGMENTS[land.biome] : WATER, 0.5 + (puddle - 0.72));
    return puddle > 0.68 ? int('#54653b') : pickTone(dry ? REEDS_DRY : REEDS, puddle * 0.7 + grain(x, y) * 0.3 + blades(x, y, 0.6, 15) * 0.2);
  },
};

/** Furrows, because somebody ploughed this. Nobody has since the night everybody left, so there are a few gaps. */
const field: Shader = (x, y) => {
  const wave = Math.round(hills(x, y, 40, 16) * 5);
  const furrow = (y + wave) % 9;
  const tone = pickTone(WHEAT, 0.2 + hills(x, y, 20, 17) * 0.6 + (grain(x, y) - 0.5) * 0.3);
  return furrow < 2 ? times(tone, 0.72) : furrow === 2 ? times(tone, 0.88) : tone;
};

type Paintable = Exclude<Material, 'nothing' | 'rug' | 'rugCorner'>;
const SHADERS: Record<Paintable, Shader> = {
  grass: meadow(GRASS, 1),
  dry: (x, y, edge, land) => {
    const leaf = pebble(x, y, land.biome === 'alpine' || land.biome === 'upland' ? 0.08 : 0.2, 41);
    return leaf > 0 ? LEAVES[Math.floor(hash(Math.floor(x / 15), Math.floor(y / 13), 45) * 3)]! : dryMeadow(x, y, edge, land);
  },
  woods: (x, y, _, land) => {
    const litter = pebble(x, y, 0.3, 51);
    if (litter > 0) return int(litter === 2 ? '#6f7a45' : '#5d6a3d');
    return pickTone(land.biome ? WOOD_PIGMENTS[land.biome] ?? WOODS : WOODS, hills(x, y, 17, 4) * 0.8 + grain(x, y) * 0.25);
  },
  ...wild,
  wheat: field,
  path: dirt,
  cobbles,
  water,
  rock: (x, y) => pickTone(ROCK, hills(x, y, 12, 18) * 0.8 + grain(x, y) * 0.2),
  stone: (x, y) => (x % 32 === 0 || y % 32 === 0 ? int('#93866a') : pickTone(LIMESTONE, hills(x, y, 14, 19) * 0.7 + grain(x, y) * 0.3)),
  /** Seen from the front, which is how you draw a drop when everything else is seen from above. */
  cliff: (x, y, _, land) => {
    const { from, high } = faceAt(x, y, land);
    return rockFace(x, y, from, high, land.snowy);
  },
  falls: (x, y, _, land) => {
    const { from, high } = faceAt(x, y, land);
    return fallFace(x, y, from, high);
  },
  /** The earth between what has come down so far. The stones themselves are in ledges.ts, because they are a lot higher than this. */
  scree: (x, y) => (pebble(x, y, 0.8, 118) > 0 ? pickTone(CLIFF, 0.3 + grain(x, y) * 0.3) : pickTone(WOODS, hills(x, y, 13, 118) * 0.7 + grain(x, y) * 0.2)),
  /** Cut into the rock, all of them the same height. Somebody was very sure about this part. */
  steps: (x, y, _, land) => {
    const u = x % T;
    const rise = y % 8;
    if (u < 3 || u > T - 4) return times(SHADERS.cliff(x, y, 9, land), 0.8);
    const tread = pickTone(LIMESTONE, 0.3 + hills(x, y, 9, 125) * 0.6 + (grain(x, y) - 0.5) * 0.2);
    return rise === 0 ? times(tread, 1.12) : rise > 5 ? times(tread, rise === 7 ? 0.5 : 0.66) : u < 6 ? times(tread, 0.82) : tread;
  },
  ash: meadow(ASHEN, 3),
  /** It isn't deep. It only looks as if it were thinking about something. */
  styx: (x, y, edge) => {
    if (edge < 2.2 + hills(x, y, 7, 8) * 1.4) return int('#8f8fb4');
    const streak = hills(x, y * 3.4, 21, 9);
    const tone = 0.85 - Math.min(1, edge / 26) * 0.62 + (streak - 0.5) * 0.3;
    return edge > 9 && streak > 0.82 && y % 3 !== 1 ? pickTone(STYX, tone + 0.3) : pickTone(STYX, tone);
  },
  /** A bridge that somebody has stopped building in the middle of the river, and that was the idea. */
  pier: (x, y, edge, land) => times(SHADERS.bridge(y, x, edge, land), 0.86),
  bridge: (x, y) => {
    const [plank, across, along] = [Math.floor(x / 8), x % 8, y % T];
    if (along < 4 || along > T - 5) return int(along === 0 || along === T - 1 ? '#4b3226' : along < 2 || along === T - 4 ? '#a9764f' : '#7a5238');
    if (across === 7) return INKY;
    if ((along === 7 || along === T - 8) && across === 3) return int('#5c3a2c');
    const streak = hills(x * 3, y, 9, 20 + (plank % 5));
    return times(int('#b98a5c'), 0.86 + hash(plank, 1, 22) * 0.16 + (streak > 0.7 ? -0.1 : 0) + (across === 0 ? 0.12 : 0));
  },
  floor: (x, y, edge) => {
    const row = Math.floor(y / 11);
    const from = x + Math.floor(hash(row, 1, 61) * 70);
    const [board, along, across] = [Math.floor(from / 74), from % 74, y % 11];
    if (across === 10 || along === 73) return int('#7c5238');
    if ((along === 2 || along === 70) && (across === 2 || across === 7)) return int('#6b4631');
    const streak = hills(x, y * 5, 24, 62 + ((row + board) % 7));
    const tone = pickTone(PLANKS, 0.15 + hash(board, row, 63) * 0.5 + (streak > 0.66 ? -0.18 : streak < 0.3 ? 0.14 : 0) + (across === 0 ? 0.2 : 0));
    return edge < 7 ? shaded(tone, 0.34 - edge * 0.045) : tone;
  },
  /** Down there it is always the same temperature. The stones have settled, each one a little differently. */
  slabs: (x, y, edge) => {
    const row = Math.floor(y / 24);
    const from = x + (row % 2) * 17;
    const [u, v] = [from % 34, y % 24];
    const tone = 0.8 + hash(Math.floor(from / 34), row, 64) * 0.2 + (hills(x, y, 9, 65) - 0.5) * 0.18;
    if (u === 0 || v === 0) return int('#3d3a4a');
    if (hash(Math.floor(from / 34), row, 66) > 0.82 && Math.abs(hills(x, y, 13, 67) - 0.5) < 0.02) return int('#4a4657');
    return times(int('#8a8493'), tone * (u === 1 || v === 1 ? 1.1 : u === 33 || v === 23 ? 0.88 : 1) * (edge < 6 ? 0.72 + edge * 0.045 : 1));
  },
  /** Nobody has made this floor. It has been walked on by water, and lately by a few hundred others. */
  cave: (x, y, edge) => {
    const lie = hills(x, y, 34, 71) * 0.55 + hills(x, y, 9, 72) * 0.45;
    const stone = pebble(x, y, 0.24, 73);
    const crack = Math.abs(hills(x, y, 21, 74) - 0.5) < 0.012;
    const tone = times(int('#6f6a86'), 0.74 + lie * 0.44 + (grain(x, y) - 0.5) * 0.1);
    if (stone > 0) return times(int('#8c87a0'), stone === 2 ? 1.14 : 0.9);
    return crack ? times(tone, 0.72) : stone < 0 || edge < 3 ? times(tone, 0.8) : tone;
  },
  /** You can see down into it, and somebody has left a few straight lines on top. */
  ice: (x, y, edge) => {
    const deep = hills(x, y, 26, 171) * 0.6 + hills(x, y, 8, 172) * 0.4;
    const crack = Math.abs(hills(x, y, 19, 173) - 0.5) < 0.012 && hills(x, y, 40, 174) > 0.44;
    if (edge < 2) return times(int('#eef7fc'), 0.97);
    if (crack) return times(int('#e6f4fb'), 1);
    // Grooves. They go exactly as straight as whoever made them.
    const [column, row] = [Math.floor(x / 11), Math.floor(y / 11)];
    if ((hash(row, x >> 6, 175) > 0.8 && y % 11 === 5) || (hash(column, y >> 6, 176) > 0.84 && x % 11 === 5)) return times(int('#d3e9f4'), 1);
    const shine = (x + y * 2 + Math.floor(hills(x, y, 30, 177) * 40)) % 97 < 5;
    return times(int(shine ? '#c9e6f2' : '#8dbdd8'), 0.86 + deep * 0.26 + (grain(x, y) - 0.5) * 0.03);
  },
  /** Planks that lift out, a frame, and stairs. Every step is a little darker than the one before. */
  hole: (x, y) => {
    const [u, v] = [x % T, y % T];
    const rim = Math.min(u, v, T - 1 - u, T - 1 - v);
    if (rim < 3) return int(rim === 0 ? '#4b3226' : rim === 1 ? '#a9764f' : '#7a5238');
    const [step, along] = [Math.floor((v - 3) / 5), (v - 3) % 5];
    const deep = 1 - (4 - step) * 0.17;
    return times(int(along === 0 ? '#b8b2bd' : along === 4 ? '#35313f' : '#7d7787'), Math.max(0.16, deep) * (u < 6 ? 0.7 : 1));
  },
  /** The same stairs from the other end, and this time there is daylight on them. */
  upstairs: (x, y) => {
    const [u, v] = [x % T, y % T];
    if (u < 3 || u > T - 4) return int('#3d3a4a');
    const [step, along] = [Math.floor(v / 6), v % 6];
    return times(blend(int(along === 0 ? '#6a6475' : '#9a93a2'), int('#ffe9b0'), 0.12 + step * 0.13), along === 5 ? 1.14 : 1);
  },
  mat: (x, y) => {
    const [u, v] = [x % T, y % T];
    if (u < 3 || u > T - 4) return SHADERS.floor(x, y, 9, NOWHERE);
    if (v < 7 || v > T - 7) return SHADERS.floor(x, y, 9, NOWHERE);
    if (v === 7 || v === T - 7 || u === 3 || u === T - 4) return int('#3b5637');
    return int((u + v) % 4 < 2 ? '#5b7a52' : u % 2 ? '#4a6844' : '#688a5d');
  },
  wallTop: (x, y) => times(int('#4b3a36'), y % 12 === 11 ? 0.8 : 0.94 + hills(x, y * 4, 20, 64) * 0.16),
};

/** The side of a ledge, `from` pixels below its edge. */
export function rockFace(x: number, y: number, from: number, high: number, snowy = false): number {
  // A ragged edge of grass that hangs over.
  const fringe = 3 + hills(x, 1, 6, 111) * 9;
  if (from < fringe) return snowy ? snow(x, y, 0.1 - (from / fringe) * 0.3) : pickTone(GRASS, 0.55 - (from / fringe) * 0.5 + (grain(x, y) - 0.5) * 0.3);
  if (from < fringe + 3) return int('#3a3542');
  const crack = Math.abs(hills(x * 1.7, y * 0.5, 17, 112) - 0.5) < 0.022;
  if (crack) return int('#3f3a47');
  const layer = hills(x * 0.35, y, 8, 113) * 0.55 + hills(x, y * 0.4, 13, 114) * 0.45;
  const light = pickTone(CLIFF, 0.98 - (from / high) * 0.55 + (layer - 0.5) * 0.95 + (grain(x, y) - 0.5) * 0.12);
  if (hills(x, y, 11, 115) > 0.74) return times(int('#7d9450'), 1.05 - (from / high) * 0.4 + (grain(x, y) - 0.5) * 0.2);
  return from > high - 7 ? times(light, 0.62 + (high - from) * 0.04) : light;
}

export function fallFace(x: number, y: number, from: number, high: number): number {
  if (from < 5) return pickTone(FALLING, 0.35 + from * 0.1);
  const foam = high - from;
  if (foam < 9 + hills(x, y, 6, 121) * 14) return pickTone(FALLING, 0.72 + hills(x, y, 5, 122) * 0.5);
  const strand = hills(x * 2.2, y * 0.16, 9, 123) * 0.7 + hills(x * 5, y * 0.3, 9, 124) * 0.3;
  return pickTone(FALLING, strand * 1.15 - 0.12);
}

/** One stone out of a heap. In winter, whatever the light reaches is white. */
export function boulderFace(x: number, y: number, z: number, light: number, luck: number, snowy = false): number {
  if (snowy && light > 0.86) return snow(x, y);
  const stone = pickTone(CLIFF, 0.56 + (luck - 0.5) * 0.4 + (hills(x, y + z, 9, 120) - 0.5) * 0.22);
  return times(hills(x, y, 15, 118) > 0.62 && luck > 0.3 ? blend(stone, int('#7d9450'), 0.66) : stone, light);
}

/** What the water does in the first moment after it has landed. Nothing, further away than that. */
export function foam(x: number, y: number, from: number): number | undefined {
  if (from < 7 + hills(x, y, 9, 126) * 17) return pickTone(FALLING, 0.7 + hills(x, y, 5, 127) * 0.5);
  // Streaks that it drags along.
  return from < 46 && hills(x * 2.6, y * 0.34, 9, 128) > 0.6 + from * 0.006 ? pickTone(FALLING, 0.34 + (1 - from / 46) * 0.4) : undefined;
}

/** Every boulder has a middle somewhere in its square, and every pixel belongs to the nearest one. The gaps are where two are equally near. */
export function rubble(size: number): (x: number, y: number) => { gap: number; dx: number; dy: number; luck: number } {
  const known = new Map<number, readonly [x: number, y: number, luck: number]>();
  const middle = (column: number, row: number) => {
    const id = row * 4096 + column;
    let found = known.get(id);
    if (!found) known.set(id, (found = [(column + 0.15 + hash(column, row, 116) * 0.7) * size, (row + 0.15 + hash(column, row, 117) * 0.7) * size, hash(column, row, 119)]));
    return found;
  };
  return (x, y) => {
    const [column, row] = [Math.floor(x / size), Math.floor(y / size)];
    let [first, second, nearest] = [1e9, 1e9, middle(column, row)];
    for (let r = row - 1; r <= row + 1; r++) {
      for (let c = column - 1; c <= column + 1; c++) {
        const stone = middle(c, r);
        const far = Math.hypot(x - stone[0], y - stone[1]);
        if (far < first) [second, first, nearest] = [first, far, stone];
        else if (far < second) second = far;
      }
    }
    return { gap: (second - first) / 2, dx: x - nearest[0], dy: y - nearest[1], luck: nearest[2] };
  };
}

const NOWHERE: Land = { size: { x: 0, y: 0 }, material: () => 'nothing', shades: [], things: [], trees: [], flowers: () => false };

/** How far down a rock face this is, and how high the face is altogether. */
function faceAt(x: number, y: number, land: Land): { from: number; high: number } {
  const cell = { x: Math.floor(x / T), y: Math.floor(y / T) };
  const isFace = (row: number) => row >= 0 && row < land.size.y && ['cliff', 'falls', 'steps'].includes(land.material({ x: cell.x, y: row }));
  let [top, bottom] = [cell.y, cell.y];
  while (isFace(top - 1)) top--;
  while (isFace(bottom + 1)) bottom++;
  return { from: y - top * T, high: (bottom + 1 - top) * T };
}

/** One rug, however many tiles it covers. */
function rug(u: number, v: number, width: number, height: number): number {
  const [left, top, right, bottom] = [u, v, width - 1 - u, height - 1 - v];
  const border = Math.min(left, top, right, bottom);
  if (Math.min(left, right) < 4 && border === Math.min(left, right)) return int(v % 4 < 2 ? '#e8d6ae' : '#b89a6a');
  if (border < 6) return int('#7c2c38');
  if (border < 8) return int('#e0a94f');
  if (border < 14) return int((u + v) % 8 < 3 ? '#f3e6cc' : '#2f4a6e');
  if (border < 16) return int('#e0a94f');
  const [x, y] = [Math.abs(u - width / 2 + 0.5), Math.abs(v - height / 2 + 0.5)];
  const star = x + y;
  if (star < 6) return int('#fdf9f0');
  if (star < 8) return int('#7c2c38');
  if (star < 15) return int('#e0a94f');
  if (star < 17) return int('#7c2c38');
  return int((x + y) % 12 < 2 ? '#c2606a' : Math.floor(x) % 9 === 4 && Math.floor(y) % 9 === 4 ? '#e0a94f' : '#9c3b46');
}

// ---------------------------------------------------------------- putting it together

/** Things people built keep their straight edges. Only nature wobbles. */
const STRAIGHT: ReadonlySet<Material> = new Set<Material>(['cliff', 'falls', 'steps', 'bridge', 'pier', 'floor', 'slabs', 'rug', 'rugCorner', 'hole', 'upstairs', 'mat', 'wallTop', 'stone', 'nothing']);
const INSIDE: ReadonlySet<Material> = new Set<Material>(['ice', 'path', 'steps', 'cobbles', 'floor', 'slabs', 'rug', 'rugCorner', 'hole', 'upstairs', 'mat']);

/** Water doesn't have a shore where it goes under a bridge or over an edge. */
const WET: ReadonlySet<Material> = new Set<Material>(['water', 'styx', 'bridge', 'pier', 'falls']);

/** Distance to the nearest pixel that is not `inside`, good enough for eyes: two passes over the picture. */
function distances(width: number, height: number, inside: (at: number) => boolean): Float32Array {
  const far = new Float32Array(width * height);
  for (let at = 0; at < far.length; at++) far[at] = inside(at) ? 1e3 : 0;
  const relax = (at: number, other: number, cost: number) => {
    if (far[other]! + cost < far[at]!) far[at] = far[other]! + cost;
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = y * width + x;
      if (x > 0) relax(at, at - 1, 1);
      if (y > 0) relax(at, at - width, 1);
      if (x > 0 && y > 0) relax(at, at - width - 1, 1.41);
      if (x < width - 1 && y > 0) relax(at, at - width + 1, 1.41);
    }
  }
  for (let y = height - 1; y >= 0; y--) {
    for (let x = width - 1; x >= 0; x--) {
      const at = y * width + x;
      if (x < width - 1) relax(at, at + 1, 1);
      if (y < height - 1) relax(at, at + width, 1);
      if (x < width - 1 && y < height - 1) relax(at, at + width + 1, 1.41);
      if (x > 0 && y < height - 1) relax(at, at + width - 1, 1.41);
    }
  }
  return far;
}

/** The ground as the grid sees it, straight from above. For the isometric view the scene looks at the same plane from the side. */
export function paintLand(land: Land, view: View): Plane {
  const { size } = land;
  const [width, height] = [size.x * T, size.y * T];
  const cells = Array.from({ length: size.y }, (_, y) => Array.from({ length: size.x }, (_, x) => land.material({ x, y })));
  // Nothing wanders over the edge of a ledge. It is a long way down.
  const isEdge = (row: number) => !!land.down?.[row] && !land.down[row - 1];
  const cellAt = (x: number, y: number): Material => cells[Math.max(0, Math.min(size.y - 1, Math.floor(y / T)))]![Math.max(0, Math.min(size.x - 1, Math.floor(x / T)))]!;

  // The maximum wobble is nine pixels sideways and ten up/down. If none of the
  // neighbours within that reach differs, the two noise calculations cannot change
  // the material. This also pays for the new feather pass on large outdoor maps.
  const sides = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]] as const;
  const nearby = cells.map((row, y) => row.map((own, x) => STRAIGHT.has(own) ? 0
    : sides.reduce((mask, [dx, dy], i) => (cells[y + dy]?.[x + dx] ?? own) === own ? mask : mask | (1 << i), 0)));
  const bands = Array.from({ length: T }, (_, v) => Uint8Array.from({ length: T }, (_, u) => {
    const left = u < 9, right = u >= T - 9, up = v < 10, down = v >= T - 10;
    return Number(left) | (Number(right) << 1) | (Number(up) << 2) | (Number(down) << 3)
      | (Number(left && up) << 4) | (Number(right && up) << 5) | (Number(left && down) << 6) | (Number(right && down) << 7);
  }));
  const what: Material[] = new Array(width * height);
  for (let y = 0; y < height; y++) {
    const cy = Math.floor(y / T);
    const row = cells[cy]!, neighbours = nearby[cy]!, band = bands[y - cy * T]!;
    for (let x = 0; x < width; x++) {
      const cx = Math.floor(x / T), own = row[cx]!;
      if (!(neighbours[cx]! & band[x - cx * T]!)) {
        what[y * width + x] = own;
        continue;
      }
      // Look a few pixels to the side, a different few everywhere, and borders start to wander. Blades of grass make them ragged.
      const dx = (hills(x, y, 13, 23) - 0.5) * 15 + (grain(x, y >> 2, 24) - 0.5) * 3;
      const dy = (hills(x, y, 13, 25) - 0.5) * 15 + (grain(x >> 1, 7, 26) - 0.5) * 5;
      const to = Math.floor((y + dy) / T);
      const seen = cellAt(x + dx, cy !== to && isEdge(Math.max(cy, to)) ? y : y + dy);
      what[y * width + x] = STRAIGHT.has(seen) ? own : seen;
    }
  }

  const feather = land.biome ? featherField(what, width, height, !!land.snowy) : undefined;
  const wet = distances(width, height, (at) => WET.has(what[at]!));
  const trodden = distances(width, height, (at) => INSIDE.has(what[at]!));
  const shadow = shadows(land, view, width, height);
  const carpet = boxOf(cells, ['rug', 'rugCorner']);
  const isCarpet = (cx: number, cy: number) => cx >= carpet.x && cy >= carpet.y && cx < carpet.x + carpet.width && cy < carpet.y + carpet.height;
  // The far banks are the ones you can see: from above that is north, in isometric it is north and west.
  const [north, west] = view === 'iso' ? [7, 7] : [10, 3];

  const pixels = new Uint32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = y * width + x;
      const material = what[at]!;
      if (material === 'nothing') continue;
      const [cx, cy] = [Math.floor(x / T), Math.floor(y / T)];
      if (carpet.width > 0 && isCarpet(cx, cy)) {
        // A corner somebody has folded back, a little or all the way.
        const fold = material === 'rug' ? 0 : material === 'rugCorner' ? 13 : T;
        const far = x - cx * T + (y - cy * T);
        if (far >= fold) {
          const woven = rug(x - carpet.x * T, y - carpet.y * T, carpet.width * T, carpet.height * T);
          pixels[at] = fold === 0 || far > fold * 2 ? (fold > 0 && far < fold * 2 + 4 ? shaded(woven, 0.35) : woven) : times(int((x + y * 3) % 7 < 1 ? '#b39a72' : '#cbb48a'), far < fold + 2 ? 1.12 : 1 - ((far - fold) / fold) * 0.2);
          continue;
        }
        if (material === 'rugCorner') {
          // Not much to see. A straight line where the boards should go on.
          pixels[at] = far > fold - 5 ? int('#2e2430') : SHADERS.floor(x, y, 9, land);
          continue;
        }
      }
      let colour: number | undefined;
      if (material === 'water') {
        const dry = (dx: number, dy: number) => x - dx >= 0 && y - dy >= 0 && !WET.has(what[at - dx - dy * width]!);
        const bank = dry(0, north) ? north : dry(west, 0) ? west : 0;
        if (bank > 0) {
          // The bank itself: a strip of earth with roots in it.
          let down = 1;
          while (down < north && !dry(0, down) && !dry(Math.min(west, down), 0)) down++;
          colour = down === 1 ? (land.snowy ? snow(x, y, 0.2) : int('#3d6b3a')) : times(int('#7a5f45'), 1.05 - (down / north) * 0.45 - (hash(x >> 1, 3, 27) > 0.8 ? 0.12 : 0));
        } else if (dry(0, north + 3) || dry(west + 3, 0)) colour = land.biome && !land.snowy
          ? blend(WATER_PIGMENTS[land.biome][4]!, int('#e6f8f3'), 0.25 + hills(x, y, 7, 8) * 0.75)
          : int(hills(x, y, 7, 8) > 0.35 ? '#d8f3ec' : '#8fd2d6');
      }
      if (land.snowy) colour ??= winter(material as Paintable, x, y, material === 'water' ? wet[at]! : trodden[at]!, land);
      colour ??= SHADERS[material as Paintable](x, y, material === 'water' || material === 'styx' ? wet[at]! : trodden[at]!, land);
      const trim = feather?.[at];
      if (trim) colour = featherColour(colour, trim, x, y);
      if ((material === 'grass' || material === 'dry' || material === 'ash') && !shadow[at] && !land.snowy) colour = blossom(x, y, land) ?? colour;
      // The top of a wall is higher than anything that stands next to it.
      pixels[at] = shadow[at] && material !== 'wallTop' ? shaded(colour, shadow[at]!) : colour;
    }
  }
  if (land.details?.length) paintGroundDetails(pixels, what, shadow, width, land.details, !!land.snowy);
  return { width, height, pixels, isDeep: (x, y) => x >= 0 && y >= 0 && x < width && y < height && ['water', 'styx'].includes(what[Math.floor(y) * width + Math.floor(x)]!) && wet[Math.floor(y) * width + Math.floor(x)]! > 9 };
}

/** How much of it is white. Where people walk it isn't, and that is how you can tell that somebody still does. */
const COVERED: Partial<Record<Material, number>> = { grass: 1, dry: 1, rock: 0.8, woods: 0.62, tall: 0.6, reeds: 0.42, wheat: 0.66, path: 0.4, cobbles: 0.42, bridge: 0.34, steps: 0.4, scree: 0.5 };
function winter(material: Paintable, x: number, y: number, edge: number, land: Land): number | undefined {
  if (material === 'water') {
    // It starts at the bank, and it hasn't made it to the middle yet.
    const reach = 5 + hills(x, y, 12, 144) * 9;
    if (edge < reach) return times(int(edge > reach - 1.4 ? '#f1f8fc' : Math.abs(hills(x, y, 9, 145) - 0.5) < 0.03 ? '#f4fbff' : '#bcd6e6'), 0.95 + (grain(x, y) - 0.5) * 0.06);
    return times(SHADERS.water(x, y, 9 + edge, land), 0.84);
  }
  const share = COVERED[material];
  if (share === undefined) return undefined;
  if (share < 1) {
    // Next to the edge of a path nobody has walked.
    const drift = hills(x, y, 14, 146) * 0.6 + hills(x, y, 5, 147) * 0.4 + (material === 'path' || material === 'cobbles' ? Math.max(0, 7 - edge) * 0.06 : 0);
    if (drift < 1 - share) return blend(SHADERS[material](x, y, edge, land), int('#5a6484'), 0.26);
    if (drift < 1 - share + 0.03) return snow(x, y, -0.34);
    return snow(x, y);
  }
  // Somebody small was here before you.
  const [column, row] = [Math.floor(x / 9), Math.floor(y / 9)];
  const print = hash(column >> 1, row >> 3, 148) > 0.965 && (column + row) % 2 === 0 && Math.hypot((x % 9) - 4, ((y % 9) - 4) * 1.3) < 1.7;
  // Wind packs the open alpine snow unevenly. Keep the existing crisp ice shader and stop line.
  const wind = land.biome === 'alpine' ? (hills(x * 0.6, y * 1.8, 24, 187) - 0.5) * 0.21 : 0;
  return print ? snow(x, y, -0.46) : snow(x, y, wind);
}

/** Many where the map says so, and one here and there anywhere else. */
function blossom(x: number, y: number, land: Land): number | undefined {
  const [column, row] = [Math.floor(x / 11), Math.floor(y / 11)];
  const luck = hash(column, row, 71);
  if (luck > 0.55 || (luck > 0.018 && !land.flowers({ x: Math.floor(x / T), y: Math.floor(y / T) }))) return undefined;
  const [cx, cy] = [column * 11 + 3 + Math.floor(hash(column, row, 72) * 5), row * 11 + 3 + Math.floor(hash(column, row, 73) * 4)];
  const [dx, dy] = [Math.abs(x - cx), y - cy];
  const [petal, middle] = BLOSSOMS[Math.floor(hash(column, row, 74) * BLOSSOMS.length)]! as [number, number];
  if (dx === 0 && dy === 0) return middle;
  if (dx + Math.abs(dy) === 1 || (dx === 1 && Math.abs(dy) === 1 && luck < 0.25)) return petal;
  return dx === 0 && (dy === 2 || dy === 3) ? int('#3f7a3f') : undefined;
}

/** How dark it is on the ground, 0 to 1. The sun is in the top left, the same as for everybody's portrait. */
function shadows(land: Land, view: View, width: number, height: number): Float32Array {
  const dark = new Float32Array(width * height);
  const put = (x: number, y: number, amount: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const at = y * width + x;
    if (dark[at]! < amount) dark[at] = amount;
  };
  for (const { cell, shade } of land.shades) {
    for (let y = 0; y < shade.height; y++) {
      for (let x = 0; x < shade.width; x++) put(cell.x * T + shade.x + x, cell.y * T + shade.y + y, shade.dark[y * shade.width + x]!);
    }
  }
  const patch = (cx: number, cy: number, rx: number, ry: number, inner: number, outer: number) => {
    for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) {
      for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
        const far = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (grain(x >> 1, y >> 1, 28) - 0.5) * 0.22;
        if (far < 1) put(x, y, far < 0.55 ? inner : outer);
      }
    }
  };
  for (const { x, y } of land.things) {
    const middle = [(x + 0.5) * T, (y + 0.5) * T] as const;
    if (view === 'iso') patch(middle[0] + 10, middle[1] + 6, 12, 12, 0.34, 0.22);
    else patch(middle[0] + 4, middle[1] + 9, 14, 6, 0.36, 0.22);
  }
  // On the screen every tree throws the same shadow, so on the plane it has to be a different one for each view.
  const [ox, oy, rx, ry] = view === 'iso' ? [15, 7, 16, 16] : [5, 11, 21, 9];
  for (const { x, y } of land.trees) patch((x + 0.5) * T + ox, (y + 0.5) * T + oy, rx, ry, 0.36, 0.22);
  return dark;
}

function boxOf(cells: readonly (readonly Material[])[], materials: readonly Material[]) {
  const found = cells.flatMap((row, y) => row.flatMap((what, x) => (materials.includes(what) ? [{ x, y }] : [])));
  if (found.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  const [xs, ys] = [found.map((c) => c.x), found.map((c) => c.y)];
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, width: Math.max(...xs) - x + 1, height: Math.max(...ys) - y + 1 };
}
