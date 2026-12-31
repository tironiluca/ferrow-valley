import type { View } from '../core/projection.ts';
import { neighbour, type Cell, type Direction } from '../core/world.ts';
import { AWAKE } from '../data/houses.ts';
import { cliffRows, MAPS, seasonOf, tileAt, tilesOf, type Flags, type MapId, type Season, type Tile } from '../data/map.ts';
import { BUILDINGS, wheel, type Building, type Open } from './buildings.ts';
import { hash } from './colour.ts';
import { BUSHES, type Prop, type Tuft } from './figures.ts';
import { FRINGE, FULL } from './grass.ts';
import type { Land, Material } from './terrain.ts';
import { BIOME_GROUND, groundDetails } from './habitatGround.ts';
import { shadowOf, type Shade } from './voxels.ts';

/*
 * What each letter of a map looks like. The rules never read this file, and the painters never read the maps.
 */

const GROUND: Partial<Record<Tile, Material>> = {
  ':': 'path', G: 'path', '=': 'bridge', '~': 'water', w: 'water', o: 'tall', r: 'reeds', c: 'wheat', y: 'wheat', R: 'rug', x: 'mat', '^': 'rock', '-': 'ice',
  '%': 'cliff', '|': 'falls', t: 'steps', ')': 'path',
  Q: 'hole', K: 'rugCorner', v: 'upstairs', '+': 'cobbles',
  A: 'wallTop', C: 'wallTop', W: 'wallTop', V: 'wallTop', '0': 'wallTop',
};
/** Walls are the edge of the picture, and a gate can be open. */
const NO_SHADOW = 'WVACG0';
const shades = new Map<string, Shade>();
/** Pushing over a house takes a moment, and there are streets full of them. */
function shade(building: Building | 'wheel', view: View): Shade {
  const key = `${building}/${view}`;
  const known = shades.get(key) ?? shadowOf(building === 'wheel' ? wheel(0) : BUILDINGS[building], view);
  shades.set(key, known);
  return known;
}
const SIDES: readonly Direction[] = ['up', 'down', 'left', 'right'];

export function landOf(map: MapId, view: View, flags: Flags): Land {
  const { indoor, vault, paved, carved, cave, below } = MAPS[map];
  const [tiles, season] = [tilesOf(map, flags), indoor ? 'summer' : seasonOf(map, flags)];
  const at = (cell: Cell) => tileAt(map, cell, flags);
  const cells = tiles.flatMap((row, y) => [...row].map((_, x) => ({ x, y })));
  const trees = cells.filter((cell) => at(cell) === 'T');
  // From the corner a cliff stands up. What is left for the ground is whatever lies at the foot of it.
  const down = view === 'iso' ? cliffRows(map) : [];
  return {
    down,
    biome: BIOME_GROUND[map],
    details: groundDetails(BIOME_GROUND[map], tiles, season),
    size: { x: tiles[0]!.length, y: tiles.length },
    material: (cell) => {
      const tile = at(cell);
      if (tile === ' ' || (tile === 'V' && view === 'iso')) return 'nothing';
      // Woodland floor only where trees close in on all sides. A lone tree stands on grass.
      if (down[cell.y] && tile !== 't') return tile === '|' ? 'water' : 'scree';
      if (tile === 'T' && SIDES.every((side) => 'T~'.includes(at(neighbour(cell, side))))) return 'woods';
      // Afloat, or on trestles.
      if (tile === '<') return indoor ? 'floor' : 'water';
      if (tile === ':' && paved) return carved ? 'stone' : 'cobbles';
      // Put down on the rug, in the one place that somebody has walked around for a year.
      if (tile === '$' && at(neighbour(cell, 'right')) === 'R') return 'rug';
      // The river down there has its own colour, and a pier only goes one way.
      if (below && tile === '~') return 'styx';
      if (tile === '=' && !indoor && at(neighbour(cell, 'left')) === '~' && at(neighbour(cell, 'right')) === '~') return 'pier';
      if (below && !indoor && map !== 'landing' && !GROUND[tile]) return 'ash';
      return GROUND[tile] ?? (cave ? 'cave' : carved ? 'stone' : vault ? 'slabs' : indoor ? 'floor' : season === 'autumn' ? 'dry' : 'grass');
    },
    shades: cells.flatMap((cell) => {
      const building = NO_SHADOW.includes(at(cell)) ? undefined : at(cell) === 'w' ? 'wheel' : buildingAt(map, cell, view, flags);
      return building ? [{ cell, shade: shade(building, view) }] : [];
    }),
    things: cells.filter((cell) => 'BO&k$'.includes(at(cell))),
    trees,
    // In spring, somebody has been scattering seeds in all the places where nothing used to grow.
    flowers: (cell) => at(cell) === ',' || (season === 'spring' && at(cell) === '.' && hash(cell.x, cell.y, 12) > 0.66),
    snowy: season === 'winter',
    dry: season === 'autumn' || season === 'winter',
  };
}

/** Letters that make up one building together. */
const GROUPS: readonly (readonly [tiles: string, name: Building | 'town' | 'burrow'])[] = [
  ['hd', 'hut'], ['mM', 'mill'], ['nN', 'town'], ['jJ', 'warm'], ['HI', 'hall'], ['fF', 'forge'], ['abPs', 'pyramid'], ['zZ', 'burrow'], ['+', 'dam'], ['()', 'shedShut'], ['<', 'boatDry'], ['>', 'keel'],
];
const SINGLES: Partial<Record<Tile, Building>> = { G: 'gate', W: 'wall', V: 'wall', A: 'call', C: 'hook', S: 'jars', D: 'desk', u: 'table', e: 'stove', l: 'anvil', Y: 'pleas', E: 'drawing', U: 'empty', X: 'crate', i: 'signpost', '!': 'noticeBoard', '?': 'tablet', '0': 'templeDoor', '#': 'cogs', '/': 'beam' };
const PROP: Partial<Record<Tile, Prop>> = { k: 'kettle', p: 'pleas', y: 'pole', q: 'floodStone', B: 'barrel', L: 'lantern', '&': 'cart', $: 'shield', O: 'rolledRug' };
export const propAt = (tile: Tile): Prop | undefined => PROP[tile];
export const tuftAt = (tile: Tile): Tuft | undefined => (tile === 'o' ? 'tall' : tile === 'r' ? 'reeds' : tile === 'c' ? 'wheat' : undefined);

export interface Clump {
  /** From the middle of the tile, in tiles. */
  dx: number;
  dy: number;
  frame: number;
  flip: boolean;
}
/**
 * Four clumps to a tile, always, so that you can see from anywhere where somebody could be. None of them is exactly where you would expect it.
 * On the outside of a patch they are low, and a corner is always low: that is what makes a square meadow round.
 */
export function tuftsAt(map: MapId, cell: Cell, flags: Flags): Clump[] {
  const tile = tileAt(map, cell, flags);
  const isOut = (dx: number, dy: number) => tileAt(map, { x: cell.x + dx, y: cell.y + dy }, flags) !== tile;
  return ([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).map(([sx, sy], i) => {
    const luck = (n: number) => hash(cell.x * 2 + i, cell.y * 2 + n, 60 + n);
    const [aside, along] = [isOut(sx, 0), isOut(0, sy)];
    const low = (aside && along) || ((aside || along) && luck(1) > 0.45);
    return {
      dx: sx * (aside ? 0.2 : 0.25) + (luck(2) - 0.5) * 0.2,
      // Left and right are never level, and which one is further back changes. Two of them in a line would be a row, and rows are for wheat.
      dy: sy * (along ? 0.2 : 0.25) + (sx * ((cell.x + cell.y) % 2 ? 1 : -1)) * 0.12 + (luck(3) - 0.5) * 0.16,
      frame: low ? FULL + Math.floor(luck(4) * FRINGE) : Math.floor(luck(4) * FULL),
      flip: luck(5) > 0.5,
    };
  });
}

/** Walls seen from above lie flat, except the one at the back. Otherwise they would hide the room, and whoever is in it. */
export const isFlatWall = (view: View, tile: Tile, { y }: Cell): boolean => view === 'topdown' && (tile === 'W' || tile === 'V') && y > 0;

/** The building whose north-west corner is here, if there is one. */
export function buildingAt(map: MapId, cell: Cell, view: View, flags: Flags): Building | undefined {
  const tile = tileAt(map, cell, flags);
  const at = (side: Direction) => tileAt(map, neighbour(cell, side), flags);
  const group = GROUPS.find(([tiles]) => tiles.includes(tile));
  if (group) {
    const [tiles, name] = group;
    if (tile === ' ' || tiles.includes(at('left')) || tiles.includes(at('up'))) return undefined;
    if (name === 'burrow') return `burrow${(cell.x + cell.y) % 3}` as Building;
    if (name === 'pyramid') return flags.damMended ? 'pyramidOpen' : 'pyramid';
    if (name === 'dam') return flags.damMended ? 'damMended' : 'dam';
    if (name === 'shedShut') return flags.shedOpens ? 'shedTable' : flags.shedBuilds ? 'shedKeel' : flags.boatOut ? 'shedEmpty' : flags.frontUp ? 'shedBoat' : name;
    if (name === 'boatDry') return MAPS[map].indoor ? name : 'boatAfloat';
    return name === 'town' ? (`town${(cell.x + cell.y * 2) % 4}` as Building) : name;
  }
  if (isFlatWall(view, tile, cell) || (tile === 'V' && view === 'iso')) return undefined;
  if (tile === 'S' && map === 'guild') return 'ballads';
  // Where two walls meet, only the top shows from above.
  if (view === 'topdown' && tile === 'W' && 'WV'.includes(at('down'))) return 'corner';
  if (tile === 'g') return map === 'lords' && cell.x === AWAKE.x && cell.y === AWAKE.y ? 'lordAwake' : 'lord';
  if (MAPS[map].carved && tile === 'W') return 'temple';
  if (MAPS[map].vault) return tile === 'W' ? 'vault' : tile === 'u' ? 'bench' : SINGLES[tile];
  return SINGLES[tile];
}
export const sizeOf = (building: Building) => BUILDINGS[building].size;

export function openSides(map: MapId, cell: Cell, view: View, flags: Flags): Open {
  const tiles = tilesOf(map, flags);
  // The edge of the map doesn't count: nobody has ever seen the other side of it. From the corner, the river comes over at the same height.
  const closed = view === 'iso' ? '^|' : '^';
  const open = (side: Direction) => {
    const next = neighbour(cell, side);
    return next.x >= 0 && next.y >= 0 && next.y < tiles.length && next.x < tiles[0]!.length && !closed.includes(tileAt(map, next, flags));
  };
  return { north: open('up'), south: open('down'), west: open('left'), east: open('right') };
}

/** Always the same tree, whatever it is wearing. */
export const treeAt = ({ x, y }: Cell, season: Season, map?: MapId): number => {
  const luck = hash(x, y, 3);
  const biome = map && BIOME_GROUND[map];
  // The same tree keeps its kind throughout the story. Exposed slopes carry more firs;
  // the cultivated lowland has birches, and broadleaf trees dominate the far woodland.
  const [fir, birch] = biome === 'alpine' || biome === 'upland' ? [0.52, 0.39]
    : biome === 'fields' ? [0.85, 0.48] : biome === 'woodland' ? [0.86, 0.74] : [0.72, 0.6];
  const kind = luck > fir ? 3 : luck > birch ? 2 : luck > 0.3 ? 1 : 0;
  const dressed = season === 'winter' || (season === 'autumn' && hash(x, y, 4) > 0.3) || season === 'spring';
  return dressed ? { summer: 0, autumn: 4, winter: 8, spring: 12 }[season] + kind : kind;
};

/** Reuse the same four small figures and original density, but pick locally recognisable details.
 * Only the tree's own blocked tile may anchor one; the number of scenery sprites is unchanged. */
export function fringeBushAt(map: MapId, cell: Cell, flags: Flags): number | undefined {
  if (tileAt(map, cell, flags) !== 'T' || tileAt(map, neighbour(cell, 'down'), flags) === 'T') return undefined;
  const kind = Math.floor(hash(cell.x, cell.y, 6) * BUSHES.length * 3.4);
  if (kind >= BUSHES.length) return undefined;
  const biome = BIOME_GROUND[map];
  const luck = hash(cell.x, cell.y, 195);
  if (biome && SIDES.some(side => '~r'.includes(tileAt(map, neighbour(cell, side), flags)))) return luck < 0.7 ? 1 : kind;
  if (biome === 'woodland') return luck < 0.38 ? 2 : luck < 0.76 ? 3 : kind;
  if (biome === 'fields') return luck < 0.66 ? 0 : kind;
  if (biome === 'alpine' || biome === 'upland') return luck < 0.58 ? 1 : luck < 0.82 ? 2 : kind;
  return kind;
}
