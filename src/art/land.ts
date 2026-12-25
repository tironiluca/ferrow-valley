import type { View } from '../core/projection.ts';
import { neighbour, type Cell, type Direction } from '../core/world.ts';
import { MAPS, tileAt, type MapId, type Tile } from '../data/map.ts';
import { BUILDINGS, type Building, type Open } from './buildings.ts';
import { hash } from './colour.ts';
import type { Prop, Tuft } from './figures.ts';
import type { Land, Material } from './terrain.ts';

/*
 * What each letter of a map looks like. The rules never read this file, and the painters never read the maps.
 */

const GROUND: Partial<Record<Tile, Material>> = {
  ':': 'path', G: 'path', '=': 'bridge', '~': 'water', w: 'water', o: 'tall', r: 'reeds', c: 'wheat', y: 'wheat', R: 'rug', x: 'mat', '^': 'rock',
  '%': 'cliff', '|': 'falls', t: 'steps',
  A: 'wallTop', C: 'wallTop', W: 'wallTop', V: 'wallTop',
};
const SIDES: readonly Direction[] = ['up', 'down', 'left', 'right'];

export function landOf(map: MapId, view: View): Land {
  const { tiles, indoor, autumn, paved } = MAPS[map];
  const at = (cell: Cell) => tileAt(map, cell);
  const trees = tiles.flatMap((row, y) => [...row].flatMap((tile, x) => (tile === 'T' ? [{ x, y }] : [])));
  return {
    size: { x: tiles[0]!.length, y: tiles.length },
    material: (cell) => {
      const tile = at(cell);
      if (tile === ' ' || (tile === 'V' && view === 'iso')) return 'nothing';
      // Woodland floor only where trees close in on all sides. A lone tree stands on grass.
      if (tile === 'T' && SIDES.every((side) => 'T~'.includes(at(neighbour(cell, side))))) return 'woods';
      if (tile === ':' && paved) return 'cobbles';
      return GROUND[tile] ?? (indoor ? 'floor' : autumn ? 'dry' : 'grass');
    },
    tall: (cell) => ('hdmMnNjJHIfFabPszZ'.includes(at(cell)) ? 26 : 'BXSDue'.includes(at(cell)) ? 9 : 0),
    trees,
    flowers: (cell) => at(cell) === ',',
  };
}

/** Letters that make up one building together. */
const GROUPS: readonly (readonly [tiles: string, name: Building | 'town' | 'burrow'])[] = [
  ['hd', 'hut'], ['mM', 'mill'], ['nN', 'town'], ['jJ', 'warm'], ['HI', 'hall'], ['fF', 'forge'], ['abPs', 'pyramid'], ['zZ', 'burrow'],
];
const SINGLES: Partial<Record<Tile, Building>> = { G: 'gate', W: 'wall', V: 'wall', A: 'call', C: 'hook', S: 'jars', D: 'desk', u: 'table', e: 'stove', l: 'anvil' };
const PROP: Partial<Record<Tile, Prop>> = { k: 'kettle', p: 'pleas', i: 'sign', y: 'pole', q: 'floodStone', B: 'barrel', X: 'crate', L: 'lantern' };
export const propAt = (tile: Tile): Prop | undefined => PROP[tile];
export const tuftAt = (tile: Tile): Tuft | undefined => (tile === 'o' ? 'tall' : tile === 'r' ? 'reeds' : tile === 'c' ? 'wheat' : undefined);

/** Walls seen from above lie flat, except the one at the back. Otherwise they would hide the room, and whoever is in it. */
export const isFlatWall = (view: View, tile: Tile, { y }: Cell): boolean => view === 'topdown' && (tile === 'W' || tile === 'V') && y > 0;

/** The building whose north-west corner is here, if there is one. */
export function buildingAt(map: MapId, cell: Cell, view: View): Building | undefined {
  const tile = tileAt(map, cell);
  const at = (side: Direction) => tileAt(map, neighbour(cell, side));
  const group = GROUPS.find(([tiles]) => tiles.includes(tile));
  if (group) {
    const [tiles, name] = group;
    if (tile === ' ' || tiles.includes(at('left')) || tiles.includes(at('up'))) return undefined;
    if (name === 'burrow') return `burrow${(cell.x + cell.y) % 3}` as Building;
    return name === 'town' ? (`town${(cell.x + cell.y * 2) % 4}` as Building) : name;
  }
  if (isFlatWall(view, tile, cell) || (tile === 'V' && view === 'iso')) return undefined;
  if (tile === 'S' && map === 'guild') return 'ballads';
  // Where two walls meet, only the top shows from above.
  if (view === 'topdown' && tile === 'W' && 'WV'.includes(at('down'))) return 'corner';
  return SINGLES[tile];
}
export const sizeOf = (building: Building) => BUILDINGS[building].size;

export function openSides(map: MapId, cell: Cell): Open {
  const { tiles } = MAPS[map];
  // The edge of the map doesn't count: nobody has ever seen the other side of it.
  const open = (side: Direction) => {
    const next = neighbour(cell, side);
    return next.x >= 0 && next.y >= 0 && next.y < tiles.length && next.x < tiles[0]!.length && tileAt(map, next) !== '^';
  };
  return { north: open('up'), south: open('down'), west: open('left'), east: open('right') };
}

export const treeAt = ({ x, y }: Cell, autumn: boolean): number => {
  const luck = hash(x, y, 3);
  const kind = luck > 0.72 ? 3 : luck > 0.6 ? 2 : luck > 0.3 ? 1 : 0;
  return autumn && hash(x, y, 4) > 0.3 ? 4 + kind : kind;
};
