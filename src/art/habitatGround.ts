import { blend, grain, hash, hills, int, palette, shaded, times } from './colour.ts';
import type { Material } from './terrain.ts';
import type { Cell } from '../core/world.ts';
import type { MapId, Season } from '../data/map.ts';
import { T } from './voxels.ts';

/** These are pigments, not a second classification of the world. The same tile rules and projections still apply. */
export type BiomeGround = 'valley' | 'fields' | 'woodland' | 'upland' | 'cavern' | 'alpine' | 'cascade';
export const BIOME_GROUND: Partial<Record<MapId, BiomeGround>> = {
  village: 'valley', slipway: 'valley', commons: 'fields', further: 'woodland', road: 'upland',
  echoCave: 'cavern', highMeadow: 'alpine', oldPath: 'alpine', waterfall: 'cascade', dam: 'alpine',
  gorge: 'alpine', icefall: 'alpine',
};

export const GRASS_PIGMENTS: Partial<Record<BiomeGround, readonly number[]>> = {
  valley: palette('#5e9b43', '#69a74b', '#76b553', '#83bf5f', '#90ca6d'),
  fields: palette('#678e37', '#739f3a', '#80ae43', '#90be50', '#9cc85c'),
  woodland: palette('#43853f', '#4e9642', '#5da74c', '#6ab455', '#7cc162'),
  upland: palette('#678d3a', '#769a41', '#84ab49', '#91b756', '#a2c067'),
  alpine: palette('#588a4c', '#659c4f', '#75ac57', '#85bb61', '#94c770'),
  cascade: palette('#4f8b44', '#5d9949', '#6dab56', '#7fb962', '#8ec66c'),
};
/** Late-year ground still belongs to its landscape rather than turning uniformly ochre. */
export const DRY_PIGMENTS: Partial<Record<BiomeGround, readonly number[]>> = {
  fields: palette('#8d7e3e', '#9d8e46', '#ad9d50', '#bdad60', '#cbb96e'),
  upland: palette('#7d7843', '#8b883a', '#9e9642', '#aca655', '#bcb364'),
  alpine: palette('#757c3e', '#868a43', '#989a4c', '#a7a957', '#bab863'),
  cascade: palette('#6e7f44', '#808f4b', '#8d9c57', '#9eaa61', '#b1ba70'),
};
export const PATH_PIGMENTS: Partial<Record<BiomeGround, readonly number[]>> = {
  fields: palette('#c5a06b', '#d2ad75', '#dfbe85', '#e7cc98'),
  woodland: palette('#bca56f', '#cbb27c', '#dbc188', '#e5cc93'),
  upland: palette('#bd9f6c', '#cbac73', '#d7ba82', '#e3c695'),
  alpine: palette('#bfaa71', '#ccb67d', '#d8c389', '#e7cf9a'),
  cascade: palette('#c0a274', '#cdb180', '#dbbe8b', '#e6ca9b'),
};
export const WOOD_PIGMENTS: Partial<Record<BiomeGround, readonly number[]>> = {
  fields: palette('#445636', '#556436', '#647038', '#73813f'),
  woodland: palette('#23503a', '#2d5d3f', '#376947', '#45784d'),
  upland: palette('#3d5138', '#4c603d', '#576d40', '#637e45'),
  alpine: palette('#345745', '#42684d', '#4e7653', '#5b8454'),
};
export const WATER_PIGMENTS: Record<BiomeGround, readonly number[]> = {
  valley: palette('#136f8a', '#287f9a', '#3b95b0', '#5aadc7', '#7ec4d9'),
  fields: palette('#147082', '#1c8191', '#3398a8', '#59b0bd', '#70c8cf'),
  woodland: palette('#015e72', '#0d7082', '#258899', '#47a5b2', '#66bfc8'),
  upland: palette('#126987', '#227c9a', '#3492ae', '#5dacc2', '#7bc4d3'),
  cavern: palette('#174f6d', '#25637e', '#347b92', '#5399aa', '#78b7c4'),
  alpine: palette('#02608a', '#267699', '#3b8dae', '#5fa9c5', '#85c2d5'),
  cascade: palette('#116d91', '#2c85a3', '#40a1bc', '#6bbad1', '#95d3e1'),
};

/** Very small, broken joins between pigments. Not a new tile, and never an overlay across ice, stairs or a bridge. */
const EDGES: Partial<Record<Material, Partial<Record<Material, number>>>> = {
  grass: { woods: int('#45763d'), tall: int('#5c9345'), reeds: int('#7d8a39'), wheat: int('#b09739'), path: int('#ba9f50'), water: int('#899441'), rock: int('#85836d') },
  dry: { woods: int('#616a31'), tall: int('#7b8336'), reeds: int('#847c3d'), wheat: int('#b1a15a'), path: int('#bea46a'), water: int('#917f40'), rock: int('#908673') },
  woods: { grass: int('#618948'), dry: int('#888045'), path: int('#887643'), water: int('#65703b') },
  tall: { grass: int('#78aa53'), dry: int('#a59b4c'), path: int('#9e944c') },
  reeds: { grass: int('#87a459'), dry: int('#a29b5c'), water: int('#469588') },
  wheat: { grass: int('#9dab52'), dry: int('#9c964f'), path: int('#b29a5d') },
  path: { grass: int('#9aa354'), dry: int('#a6a061'), woods: int('#8b925c'), cave: int('#847b79'), rock: int('#9a8974') },
  cave: { water: int('#526b75'), rock: int('#69657a'), reeds: int('#6a7763') },
};

/**
 * Record the strongest nearby eligible join, using the curved material mask itself. Only actual
 * transitions are expanded; the large interiors of grass, water and fields need no extra work.
 * The high byte stores brush strength, not opacity. Corners take the nearest edge, rather than
 * repeatedly tinting a pixel where a horizontal and vertical edge meet.
 */
export function featherField(what: readonly Material[], width: number, height: number, snowy: boolean): Uint32Array {
  const field = new Uint32Array(what.length);
  const reach = 8;
  const pigments = (from: Material, to: Material): number | undefined => {
    if (snowy && from !== 'path' && from !== 'grass' && from !== 'dry') return undefined;
    const colour = EDGES[from]?.[to];
    return colour !== undefined && snowy ? blend(colour, int('#d9e3ed'), 0.78) : colour;
  };
  const brush = (at: number, step: number, limit: number, from: Material, colour: number | undefined) => {
    if (colour === undefined) return;
    for (let d = 0; d < limit; d++, at += step) {
      if (what[at] !== from) break;
      const weight = 126 - d * 14;
      if (weight > (field[at]! >>> 24)) field[at] = ((weight << 24) | (colour & 0x00ffffff)) >>> 0;
    }
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = y * width + x;
      const own = what[at]!;
      if (x + 1 < width && what[at + 1] !== own) {
        const next = what[at + 1]!;
        brush(at, -1, Math.min(reach, x + 1), own, pigments(own, next));
        brush(at + 1, 1, Math.min(reach, width - x - 1), next, pigments(next, own));
      }
      if (y + 1 < height && what[at + width] !== own) {
        const next = what[at + width]!;
        brush(at, -width, Math.min(reach, y + 1), own, pigments(own, next));
        brush(at + width, width, Math.min(reach, height - y - 1), next, pigments(next, own));
      }
    }
  }
  return field;
}

export function featherColour(colour: number, edge: number, x: number, y: number): number {
  const broken = hills(x, y, 9, 183) * 0.65 + grain(x, y, 184) * 0.35;
  return blend(colour, edge, (edge >>> 24) / 255 * (0.32 + broken * 0.68));
}

export type GroundDetailKind = 'fern' | 'fallenBranch' | 'litter' | 'shale' | 'frost';
export interface GroundDetail {
  cell: Cell;
  /** Pixel within the source tile. A small flat brush mark; never an obstacle or a sprite. */
  x: number;
  y: number;
  kind: GroundDetailKind;
  variant: number;
}

const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;

/** Only decorate the visible fringe of blocked tree and rock tiles. No NPC, path, puzzle or wildlife tile is used.
 * This intentionally depends on the map edition and season alone, just like the ground cache. */
export function groundDetails(biome: BiomeGround | undefined, tiles: readonly string[], season: Season): GroundDetail[] {
  if (!biome || biome === 'cascade') return [];
  const details: GroundDetail[] = [];
  for (let y = 0; y < tiles.length; y++) {
    for (let x = 0; x < tiles[y]!.length; x++) {
      const tile = tiles[y]![x];
      if (tile !== 'T' && tile !== '^') continue;
      const openings = SIDES.filter(([dx, dy]) => '.,orc_'.includes(tiles[y + dy]?.[x + dx] ?? ' '));
      if (!openings.length || hash(x, y, 190) > (biome === 'woodland' ? 0.82 : 0.61)) continue;
      const [dx, dy] = openings[Math.floor(hash(x, y, 191) * openings.length)]!;
      const variant = Math.floor(hash(x, y, 192) * 4);
      const kind: GroundDetailKind = season === 'winter' ? 'frost' : tile === '^' ? 'shale'
        : season === 'autumn' || biome === 'fields' ? 'litter' : variant === 0 ? 'fallenBranch' : 'fern';
      // At the exposed edge, rather than beneath the middle of the trunk or boulder.
      const offset = (hash(x, y, 193) - 0.5) * 8;
      details.push({ cell: { x, y }, x: Math.round(T / 2 + dx * 10 + dy * offset), y: Math.round(T / 2 + dy * 10 + dx * offset), kind, variant });
    }
  }
  return details;
}

/** Brush marks are baked into the plane, underneath all creatures, trees and interaction graphics.
 * Clip to the original blocked tile AND its painted natural material, so a warped path cannot acquire an accent. */
export function paintGroundDetails(pixels: Uint32Array, what: readonly Material[], shadow: Float32Array,
  width: number, details: readonly GroundDetail[], snowy: boolean): void {
  for (const detail of details) {
    const { cell, variant, kind } = detail;
    const cx = cell.x * T + detail.x;
    const cy = cell.y * T + detail.y;
    const put = (dx: number, dy: number, pigment: number, share = 0.72) => {
      const x = cx + dx, y = cy + dy;
      if (Math.floor(x / T) !== cell.x || Math.floor(y / T) !== cell.y) return;
      const at = y * width + x;
      if (!['grass', 'dry', 'woods', 'rock', 'scree', 'cave'].includes(what[at]!)) return;
      pixels[at] = blend(pixels[at]!, shaded(pigment, shadow[at]!), share);
    };
    const flip = variant % 2 ? -1 : 1;
    if (kind === 'fern') {
      for (let y = -5; y <= 3; y++) {
        const stem = Math.round(flip * y / 3);
        put(stem, y, int('#446b3e'));
        if (y % 2 === 0 && y < 3) {
          const length = 1 + Math.round((1 - Math.abs(y + 1) / 5) * 3);
          for (let x = 1; x <= length; x++) {
            put(stem + x, y - Math.floor(x / 2), int('#a2b776'), 0.62);
            put(stem - x, y - Math.floor(x / 2), int('#729558'), 0.7);
          }
        }
      }
    } else if (kind === 'fallenBranch') {
      for (let x = -6; x <= 6; x++) {
        const y = Math.round(x * flip / 3);
        put(x, y + 1, int('#695740'), 0.64);
        put(x, y, int('#90764e'), 0.85);
        if (x % 3 !== 0) put(x, y - 1, int('#b4a075'), 0.7);
      }
      put(-5, Math.round(-5 * flip / 3), int('#cab68c'), 0.85);
      for (let i = 1; i < 4; i++) put(i, -i * flip, int('#866f4a'));
    } else {
      const colours = kind === 'litter' ? palette('#a48a4a', '#c4a061', '#8e7848')
        : kind === 'frost' || snowy ? palette('#a7bacc', '#edf4f7', '#becddc')
        : palette('#7a777d', '#aaa392', '#91878a');
      // Three irregular leaf or gravel flecks that look flat rather than like collectible objects.
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 4, y = Math.round((hash(cell.x + i, cell.y, 194) - 0.5) * 7);
        put(x, y + 1, times(colours[0]!, 0.88), 0.65);
        put(x, y, colours[1]!, 0.8);
        put(x + flip, y, colours[2]!, 0.75);
        put(x + flip, y - 1, colours[1]!, 0.6);
      }
    }
  }
}
