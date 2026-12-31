import { blend, grain, hash, hills, int, palette, shaded, times } from './colour.ts';
import type { Material } from './terrain.ts';
import type { Cell } from '../core/world.ts';
import type { MapId, Season } from '../data/map.ts';
import { T } from './voxels.ts';

/** These are pigments, not a second classification of the world. The same tile rules and projections still apply. */
export type BiomeGround = 'valley' | 'fields' | 'woodland' | 'upland' | 'cavern' | 'alpine' | 'cascade';
export const BIOME_GROUND: Partial<Record<MapId, BiomeGround>> = {
  village: 'valley', commons: 'fields', further: 'woodland', road: 'upland',
  echoCave: 'cavern', highMeadow: 'alpine', waterfall: 'cascade', dam: 'alpine',
  gorge: 'alpine', icefall: 'alpine',
};

export const GRASS_PIGMENTS: Partial<Record<BiomeGround, readonly number[]>> = {
  valley: palette('#609a48', '#6ca64f', '#7ab457', '#87be62', '#94c970'),
  fields: palette('#708b41', '#7e9b46', '#8baa50', '#9cba5c', '#a8c467'),
  woodland: palette('#448449', '#51954d', '#60a657', '#6eb360', '#81bf6b'),
  upland: palette('#72894b', '#819653', '#90a65d', '#9db269', '#aebb77'),
  alpine: palette('#63865d', '#729764', '#83a76e', '#93b579', '#a1c186'),
  cascade: palette('#5b8757', '#69955e', '#7aa66b', '#8cb477', '#9bc181'),
};
/** Late-year ground still belongs to its landscape rather than turning uniformly ochre. */
export const DRY_PIGMENTS: Partial<Record<BiomeGround, readonly number[]>> = {
  fields: palette('#8d7e3e', '#9d8e46', '#ad9d50', '#bdad60', '#cbb96e'),
  upland: palette('#7b7850', '#89874f', '#9b9659', '#aaa66a', '#b9b378'),
  alpine: palette('#757b50', '#858958', '#979963', '#a6a86f', '#b8b77c'),
  cascade: palette('#707e4f', '#818e58', '#8e9b64', '#9fa96f', '#b1b97e'),
};
export const PATH_PIGMENTS: Partial<Record<BiomeGround, readonly number[]>> = {
  fields: palette('#c5a06b', '#d2ad75', '#dfbe85', '#e7cc98'),
  woodland: palette('#baa575', '#c9b282', '#d9c18e', '#e3cc99'),
  upland: palette('#b3a184', '#c0ae8e', '#cdbc9c', '#d9c8ac'),
  alpine: palette('#b8ab88', '#c5b794', '#d1c4a0', '#dfd0af'),
  cascade: palette('#b6a48a', '#c3b397', '#d1c0a3', '#dcccb1'),
};
export const WOOD_PIGMENTS: Partial<Record<BiomeGround, readonly number[]>> = {
  fields: palette('#46553b', '#56633e', '#656f42', '#74804b'),
  woodland: palette('#274f3b', '#315c41', '#3b6849', '#497750'),
  upland: palette('#414f3e', '#505e46', '#5b6b4c', '#687b55'),
  alpine: palette('#3d5548', '#4b6552', '#57735a', '#64815f'),
};
export const WATER_PIGMENTS: Record<BiomeGround, readonly number[]> = {
  valley: palette('#316c89', '#397e94', '#4895a6', '#63aeb8', '#85c5c6'),
  fields: palette('#376e76', '#427f82', '#559597', '#73adac', '#8dc5b9'),
  woodland: palette('#255c6a', '#346e76', '#47868a', '#64a2a0', '#81bcb4'),
  upland: palette('#356680', '#417991', '#508fa4', '#70aab7', '#8bc2c6'),
  cavern: palette('#344c65', '#3f6075', '#4d7888', '#68969e', '#8ab4b8'),
  alpine: palette('#355c84', '#427393', '#538aa8', '#70a6be', '#90c0cd'),
  cascade: palette('#336a8d', '#41839e', '#52a0b3', '#77b9c9', '#9dd2d7'),
};

/** Very small, broken joins between pigments. Not a new tile, and never an overlay across ice, stairs or a bridge. */
const EDGES: Partial<Record<Material, Partial<Record<Material, number>>>> = {
  grass: { woods: int('#50734a'), tall: int('#5e9248'), reeds: int('#7e884e'), wheat: int('#aa9857'), path: int('#b3a06a'), water: int('#8a9261'), rock: int('#85836d') },
  dry: { woods: int('#626844'), tall: int('#7b8249'), reeds: int('#827c49'), wheat: int('#b0a15e'), path: int('#bca46f'), water: int('#8b8058'), rock: int('#908673') },
  woods: { grass: int('#668752'), dry: int('#87804c'), path: int('#86764b'), water: int('#666f49') },
  tall: { grass: int('#78aa53'), dry: int('#a39b57'), path: int('#9c9457') },
  reeds: { grass: int('#89a361'), dry: int('#a19b62'), water: int('#668f87') },
  wheat: { grass: int('#9daa5e'), dry: int('#9b9654'), path: int('#ae9b69') },
  path: { grass: int('#9aa264'), dry: int('#a6a061'), woods: int('#8b925c'), cave: int('#847b79'), rock: int('#9a8974') },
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
