import type { SpeciesId } from '../core/types.ts';
import type { Cell } from '../core/world.ts';
import type { Session } from '../state.ts';
import { lampId, lampsOf, locals, MAPS, seasonOf, wayTo, type Exit, type MapId, type Season } from './map.ts';

/*
 * The atlas: where you have been, on one sheet. The pictures on it are the maps themselves, as they are today, so it can't show a bridge that isn't
 * there or grass where there is snow. The sheet only grows as far as you have walked. It doesn't mention what is missing, and it doesn't leave a gap.
 */

/** Where the top left corner of each place is, in tiles. Doors are across from each other, and a test makes sure that they stay there. */
const SITES = {
  village: { x: 0, y: 0, rooms: ['guild', 'mill', 'cellar'] },
  slipway: { x: 29, y: 6, rooms: ['boatshed'] },
  commons: { x: -31, y: 4, rooms: [] },
  further: { x: -64, y: 2, rooms: ['lords', 'counting', 'darkHouse', 'jaguars', 'roof'] },
  road: { x: 0, y: -31, rooms: [] },
  tallow: { x: 5, y: -53, rooms: ['jospers'] },
  echoCave: { x: 15, y: -75, rooms: ['firstGlass', 'secondGlass', 'pool'] },
  highMeadow: { x: 17, y: -100, rooms: [] },
  oldPath: { x: -5, y: -92, rooms: [] },
  waterfall: { x: 50, y: -94, rooms: [] },
  gorge: { x: 29, y: -116, rooms: ['icefall'] },
  dam: { x: 54, y: -126, rooms: [] },
  landing: { x: 2, y: 26, rooms: [] },
  // Downstairs. Nobody has ever measured how far it is.
  asphodel: { x: -32, y: 27, rooms: ['hill', 'hilltop', 'loom', 'lethe', 'farBank', 'stairs', 'lastStairs'] },
} as const satisfies Partial<Record<MapId, Cell & { rooms: readonly MapId[] }>>;
export type SiteId = keyof typeof SITES;
export const SITE_IDS = Object.keys(SITES) as SiteId[];

const roomsOf = (site: SiteId): readonly MapId[] => SITES[site].rooms;
/** Houses, cellars and pyramids are on the page of whatever is outside their door. */
export const siteOf = (map: MapId): SiteId => SITE_IDS.find((site) => site === map || roomsOf(site).includes(map))!;

/** There is only one river. Where it leaves one place, and where it turns up in the next. */
const RIVER: readonly (readonly [from: SiteId, at: Cell, to: SiteId, into: Cell])[] = [
  ['dam', { x: 20.5, y: 18 }, 'waterfall', { x: 8.5, y: 0 }],
  ['waterfall', { x: 8.5, y: 54 }, 'village', { x: 18.5, y: 0 }],
  ['village', { x: 18.5, y: 20 }, 'landing', { x: 17, y: 8 }],
];

/** On the first day, one village would fill the whole sheet. That is how it feels, but it looks silly. */
const LEAST = { width: 58, height: 46 };
const MARGIN = 4;

export interface Site extends Cell {
  id: SiteId;
  width: number;
  height: number;
  here: boolean;
  /** Where you wake up if you lose. */
  wakes: boolean;
  /** What else you have seen of it, from the inside. */
  rooms: readonly MapId[];
  /** There are no seasons downstairs. */
  season?: Season;
  /** Whom you have already seen here, or could have. */
  folk: readonly { species: SpeciesId; met: boolean }[];
  /** How many live here that you haven't seen yet. The Roll of Honour has a page for each of them. */
  unseen: number;
  lamps?: { lit: number; of: number };
}
export interface Line {
  from: Cell;
  to: Cell;
}
export interface Atlas {
  sites: readonly Site[];
  roads: readonly (Line & { between: readonly [SiteId, SiteId] })[];
  river: readonly Line[];
  /** The part of the sheet that has been unfolded. */
  frame: Cell & { width: number; height: number };
}

const onSheet = (site: SiteId, { x, y }: Cell): Cell => ({ x: SITES[site].x + x + 0.5, y: SITES[site].y + y + 0.5 });

export function atlas(s: Pick<Session, 'flags' | 'visited' | 'map' | 'rest' | 'seen' | 'met' | 'lamps'>): Atlas {
  const { flags } = s;
  const been = (map: MapId): boolean => s.visited.includes(map) || s.map === map;
  const known = SITE_IDS.filter((site) => been(site) || roomsOf(site).some(been));

  const sites = known.map((id): Site => {
    const rooms = roomsOf(id).filter(been);
    const maps = [id, ...rooms];
    const living = [...new Set(maps.flatMap((map) => locals(map, flags)))];
    const folk = living.filter((species) => s.seen.includes(species)).map((species) => ({ species, met: s.met.includes(species) }));
    const lamps = flags.lampExplained ? lampsOf(id) : [];
    return {
      id, x: SITES[id].x, y: SITES[id].y, width: MAPS[id].tiles[0]!.length, height: MAPS[id].tiles.length,
      here: siteOf(s.map) === id, wakes: siteOf(s.rest.map) === id, rooms, folk, unseen: living.length - folk.length,
      ...(!MAPS[id].below && { season: seasonOf(id, flags) }),
      ...(lamps.length > 0 && { lamps: { lit: lamps.filter((cell) => s.lamps.includes(lampId(id, cell))).length, of: lamps.length } }),
    };
  });

  // A road is there if you have been at both ends of it and if you could take it today.
  const isOpen = ({ to, needs }: Exit): boolean => been(to) && (!needs || flags[needs]);
  const roads: Atlas['roads'][number][] = [];
  const ways = known.flatMap((site) => [site, ...roomsOf(site)].filter(been).flatMap((map) => MAPS[map].exits.filter(isOpen).map((exit) => ({ site, map, exit }))));
  // If a road starts inside of something, then on the sheet it starts at the door. Roads under the sky come first.
  const door = (site: SiteId, map: MapId, cell: Cell): Cell => onSheet(site, map === site ? cell : (wayTo(site, map, flags)?.at ?? cell));
  for (const { site, map, exit } of [...ways].sort((a, b) => Number(a.map !== a.site) - Number(b.map !== b.site))) {
    const other = siteOf(exit.to);
    if (other === site || roads.some(({ between }) => between.includes(site) && between.includes(other))) continue;
    const back = MAPS[exit.to].exits.find(({ to }) => to === map)?.at ?? exit.arrive;
    roads.push({ between: [site, other], from: door(site, map, exit.at), to: door(other, exit.to, back) });
  }
  const river = RIVER.filter(([from, , to]) => known.includes(from) && known.includes(to)).map(([from, at, to, into]) => ({ from: onSheet(from, at), to: onSheet(to, into) }));

  const [left, top] = [Math.min(...sites.map(({ x }) => x)), Math.min(...sites.map(({ y }) => y))];
  const [right, bottom] = [Math.max(...sites.map(({ x, width }) => x + width)), Math.max(...sites.map(({ y, height }) => y + height))];
  const [width, height] = [Math.max(right - left + 2 * MARGIN, LEAST.width), Math.max(bottom - top + 2 * MARGIN, LEAST.height)];
  return { sites, roads, river, frame: { x: (left + right - width) / 2, y: (top + bottom - height) / 2, width, height } };
}
