import { describe, expect, it } from 'vitest';
import { BIOME_GROUND, groundDetails, featherField, featherColour, paintGroundDetails, type BiomeGround, type GroundDetail } from '../src/art/habitatGround.ts';
import { fringeBushAt, landOf, treeAt } from '../src/art/land.ts';
import { paintLand, type Land, type Material } from '../src/art/terrain.ts';
import { hash, int } from '../src/art/colour.ts';
import { T } from '../src/art/voxels.ts';
import { isWalkable, MAPS, tilesOf, wildlifeSites, type Flags, type MapId, type Season } from '../src/data/map.ts';
import { FLAGS } from '../src/data/story.ts';

const flags = (count: number) => Object.fromEntries(FLAGS.map((flag, i) => [flag, i < count])) as Flags;
const seasons: readonly Season[] = ['summer', 'autumn', 'winter', 'spring'];

describe('natural ground dressing', () => {
  it('uses the same small fixed marks in both projections, without touching rules or story-critical ground in any map edition', () => {
    const kinds = new Set<string>();
    for (const map of Object.keys(MAPS) as MapId[]) {
      const seen = new Set<readonly string[]>();
      for (let count = 0; count <= FLAGS.length; count++) {
        const f = flags(count);
        const tiles = tilesOf(map, f);
        // Test each actual authored edition, including its appearances in every season.
        if (seen.has(tiles)) continue;
        seen.add(tiles);
        const reserved = [...MAPS[map].exits.map(e => e.at), ...wildlifeSites(map, f).map(site => site.cell)];
        for (const season of seasons) {
          const details = groundDetails(BIOME_GROUND[map], tiles, season);
          expect(details).toEqual(groundDetails(BIOME_GROUND[map], tiles, season));
          if (!BIOME_GROUND[map]) expect(details).toHaveLength(0);
          expect(new Set(details.map(d => `${d.cell.x},${d.cell.y}`)).size).toBe(details.length);
          for (const d of details) {
            kinds.add(d.kind);
            expect(['T', '^']).toContain(tiles[d.cell.y]![d.cell.x]);
            expect(isWalkable(map, d.cell, f)).toBe(false);
            expect(reserved.some(c => c.x === d.cell.x && c.y === d.cell.y)).toBe(false);
            expect(d.x).toBeGreaterThanOrEqual(0);
            expect(d.x).toBeLessThan(T);
            expect(d.y).toBeGreaterThanOrEqual(0);
            expect(d.y).toBeLessThan(T);
            expect(d.variant).toBeGreaterThanOrEqual(0);
            expect(d.variant).toBeLessThan(4);
            if (season === 'winter') expect(d.kind).toBe('frost');
          }
        }
        expect(landOf(map, 'topdown', f).details).toEqual(landOf(map, 'iso', f).details);
      }
    }
    expect(kinds).toEqual(new Set(['fern', 'fallenBranch', 'shale', 'litter', 'frost']));
  });

  it('reuses the existing number of tree-edge figures and keeps every tree type stable through the seasons', () => {
    const f = flags(0);
    for (const map of Object.keys(MAPS) as MapId[]) {
      const tiles = tilesOf(map, f);
      for (let y = 0; y < tiles.length; y++) for (let x = 0; x < tiles[y]!.length; x++) {
        const cell = { x, y };
        const bush = fringeBushAt(map, cell, f);
        const hadOne = tiles[y]![x] === 'T' && (tiles[y+1]?.[x] ?? (MAPS[map].indoor ? ' ' : 'T')) !== 'T'
          && Math.floor(hash(x, y, 6) * 4 * 3.4) < 4;
        expect(bush !== undefined).toBe(hadOne);
        if (bush !== undefined) expect([0,1,2,3]).toContain(bush);
        if (tiles[y]![x] === 'T') for (const season of seasons) {
          expect(treeAt(cell, season, map) % 4).toBe(treeAt(cell, 'summer', map) % 4);
        }
      }
    }
    const cells = Array.from({length: 160}, (_, i) => ({x: i%20, y: Math.floor(i/20)}));
    const firs = (map: MapId) => cells.filter(cell => treeAt(cell,'summer',map) === 3).length;
    expect(firs('highMeadow')).toBeGreaterThan(firs('village'));
    expect(firs('further')).toBeLessThan(firs('village'));
  });

  it('clips every brush mark to its blocked tile and never paints a path, bridge, ice or water even if a border wandered', () => {
    const width = T * 2;
    const pixels = new Uint32Array(width * T).fill(int('#b0a090'));
    const shadow = new Float32Array(pixels.length);
    const what = Array.from({ length: pixels.length }, (_, i): Material => i % width >= T ? 'grass' : i % 4 === 0 ? 'path' : i % 4 === 1 ? 'water' : i % 4 === 2 ? 'ice' : 'woods');
    const before = pixels.slice();
    const details: GroundDetail[] = [{ cell: { x: 0, y: 0 }, x: T - 3, y: T / 2, kind: 'fallenBranch', variant: 0 }];
    paintGroundDetails(pixels, what, shadow, width, details, false);
    expect(pixels.some((c, i) => c !== before[i])).toBe(true);
    for (let i = 0; i < pixels.length; i++) {
      if (what[i] !== 'woods') expect(pixels[i]).toBe(before[i]);
    }
  });
});

describe('painted terrain joins', () => {
  const size = { x: 5, y: 4 };
  const map: Material[][] = [
    ['woods','grass','tall','grass','rock'],
    ['grass','path','path','grass','water'],
    ['grass','path','grass','reeds','water'],
    ['ice','grass','grass','bridge','water'],
  ];
  const land: Land = { size, material: c => map[c.y]![c.x]!, shades: [], things: [], trees: [], flowers: () => false };
  it('changes natural pigments, not the underlying material edge or where water animations are allowed', () => {
    const before = paintLand(land, 'topdown');
    const after = paintLand({ ...land, biome: 'woodland' }, 'topdown');
    const repeat = paintLand({ ...land, biome: 'woodland' }, 'topdown');
    expect(after.pixels).toEqual(repeat.pixels);
    expect(after.width).toBe(before.width);
    expect(after.height).toBe(before.height);
    expect(after.pixels.some((colour, i) => colour !== before.pixels[i])).toBe(true);
    for (let y = 0; y < after.height; y++) for (let x = 0; x < after.width; x++) {
      if (before.isDeep(x,y) !== after.isDeep(x,y)) throw new Error(`Water changed at ${x},${y}`);
    }
    // A bridge and the centre of an ice tile are not tinted by adjacent materials.
    for (const [x,y] of [[0,3],[3,3]] as const) {
      const at = (y*T+T/2)*after.width+x*T+T/2;
      expect(after.pixels[at]).toBe(before.pixels[at]);
    }
  });
  it('softens only eligible natural edges and never blends across ice, stairs or a bridge', () => {
    const width = 25, height = 25, ground = int('#73b359');
    const materials = Array<Material>(width * height).fill('grass');
    for (let y = 0; y < height; y++) for (let x = 0; x < 10; x++) materials[y*width+x] = 'path';
    const field = featherField(materials,width,height,false);
    expect(featherColour(ground,field[12*width+11]!,11,12)).not.toBe(ground);
    expect(field[12*width+23]).toBe(0);
    // At a corner, the nearest band wins without spilling onto the protected surface.
    for (const material of ['ice','bridge','steps','floor','cliff','nothing'] as const) {
      const edge = [...materials];
      for (let y=0;y<height;y++) for(let x=10;x<width;x++) edge[y*width+x] = material;
      const trim = featherField(edge,width,height,false);
      expect(trim[12*width+11]).toBe(0);
    }
    const ice = Array<Material>(width*height).fill('ice');
    ice[12*width+12] = 'grass';
    expect(featherField(ice,width,height,true).every(value => value === 0)).toBe(true);
  });
  it('leaves sliding ice itself unchanged in the winter palette and does not alter map rules', () => {
    const before = paintLand({ ...land, snowy:true, dry:true }, 'topdown');
    const after = paintLand({ ...land, biome:'alpine', snowy:true, dry:true }, 'topdown');
    for (let y=3*T+10; y<4*T-10; y++) for (let x=10; x<T-10; x++) {
      expect(after.pixels[y*after.width+x]).toBe(before.pixels[y*before.width+x]);
    }
  });
});

describe('how strong the colours of a region are', () => {
  /** Lightness and colourfulness, as an eye sees them (OKLab). */
  const seen = (pixel: number) => {
    const [r, g, b] = [pixel & 255, (pixel >> 8) & 255, (pixel >> 16) & 255].map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4)) as [number, number, number];
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return { light: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, chroma: Math.hypot(1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s) };
  };
  const painted = (material: Material, biome?: BiomeGround) => {
    const shore = (x: number, y: number): Material => (material === 'water' && (x === 0 || y === 0) ? 'grass' : material);
    const { pixels, width } = paintLand({ size: { x: 4, y: 4 }, material: ({ x, y }) => shore(x, y), shades: [], things: [], trees: [], flowers: () => false, biome }, 'topdown');
    // Away from the lawn that the water needs to have a shore.
    return [...pixels].filter((_, i) => material !== 'water' || (i % width > T && i > width * T)).map(seen);
  };
  const mean = (colours: { chroma: number }[]) => colours.reduce((sum, { chroma }) => sum + chroma, 0) / colours.length;
  const biomes = [...new Set(Object.values(BIOME_GROUND))];

  it('may lean to one side, but never fades to grey', () => {
    for (const material of ['grass', 'dry', 'path', 'woods', 'water'] as const) {
      const before = mean(painted(material));
      for (const biome of biomes) expect(mean(painted(material, biome)) / before, `${material} of ${biome}`).toBeGreaterThan(0.82);
    }
  });

  it('leaves the water its depth: dark in the middle, and bright where it meets the bank', () => {
    for (const biome of biomes) {
      const lights = painted('water', biome).map(({ light }) => light).sort((a, b) => a - b);
      expect(lights.at(-1)! - lights[Math.floor(lights.length * 0.05)]!, biome).toBeGreaterThan(0.38);
      expect(lights.at(-1), biome).toBeGreaterThan(0.93);
    }
  });
});
