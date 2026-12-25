import { describe, expect, it } from 'vitest';
import { landOf } from '../src/art/land.ts';
import { SPRING, tiltLand } from '../src/art/ledges.ts';
import { paintLand } from '../src/art/terrain.ts';
import { ART, T } from '../src/art/voxels.ts';
import { PROJECTIONS, TILE } from '../src/core/projection.ts';
import type { Cell } from '../src/core/world.ts';
import { cliffRows, MAPS, projectionOf, tilesOf, type MapId } from '../src/data/map.ts';
import { newSession } from '../src/state.ts';

/** The isometric view of places that go down. The first version had a waterfall in it that was lying on its back. */

const EVERY_MAP = Object.keys(MAPS) as MapId[];
const iso = projectionOf('waterfall', 'iso');

describe('ground that goes down', () => {
  it('still lets a tap hit the right tile, in every place and both views', () => {
    for (const map of EVERY_MAP) {
      for (const view of ['topdown', 'iso'] as const) {
        const projection = projectionOf(map, view);
        MAPS[map].tiles.forEach((row, y) => [...row].forEach((_, x) => expect(projection.toGrid(projection.toScreen({ x, y })), `${map}, ${view}`).toEqual({ x, y })));
      }
    }
  });

  it('forgives a tap that is a bit off', () => {
    const { x, y } = iso.toScreen({ x: 14, y: 7 });
    for (const [dx, dy] of [[-9, 0], [9, 0], [0, -4], [0, 4]] as const) expect(iso.toGrid({ x: x + dx, y: y + dy })).toEqual({ x: 14, y: 7 });
  });

  it('is only there where there are cliffs, and only from the corner', () => {
    for (const map of EVERY_MAP) {
      expect(projectionOf(map, 'topdown')).toBe(PROJECTIONS.topdown);
      if (!cliffRows(map).includes(true)) expect(projectionOf(map, 'iso')).toBe(PROJECTIONS.iso);
    }
    expect(cliffRows('waterfall').filter(Boolean)).toHaveLength(18);
  });

  it('puts every ledge two tiles below the one before, with the stairs in between', () => {
    const drop = (y: number) => iso.toScreen({ x: 14, y }).y - PROJECTIONS.iso.toScreen({ x: 14, y }).y;
    expect([1, 3, 4, 5, 6, 8, 11].map((y) => drop(y) / TILE)).toEqual([0, 0, 0.5, 1.5, 2, 2, 4]);
  });

  it('never puts something further back in front of you', () => {
    // Everything on the ground is sorted by how low on the screen it is, so nobody may be lower than whoever stands before them.
    for (let y = 1; y < MAPS.waterfall.tiles.length; y++) expect(iso.toScreen({ x: 5, y }).y).toBeGreaterThan(iso.toScreen({ x: 5, y: y - 1 }).y);
  });
});

describe('the waterfall from the corner', () => {
  const { flags } = newSession();
  const land = landOf('waterfall', 'iso', flags);
  const picture = tiltLand(paintLand(land, 'iso'), land);
  const tiles = tilesOf('waterfall', flags);
  /** The colour at a place on the screen, in the same pixels that the scene uses. */
  const at = ({ x, y }: Cell, below = 0) => {
    const [px, py] = [Math.round((x + (tiles.length * TILE)) * ART), Math.round((y + TILE / 2) * ART) + picture.rise + below];
    const colour = picture.pixels[py * picture.width + px]!;
    return { red: colour & 255, green: (colour >> 8) & 255, blue: (colour >> 16) & 255, alpha: colour >>> 24 };
  };
  const isWet = ({ red, blue }: ReturnType<typeof at>) => blue > red + 14 || red > 215;
  /** Straight down from the edge of a ledge, a few points between the grass on top and the foam at the bottom. */
  const wall = (x: number, y: number) => [16, 24, 32].map((below) => at(iso.toScreen({ x, y: y - 0.5 }), below));
  const edges = tiles.flatMap((_, y) => (cliffRows('waterfall')[y] && !cliffRows('waterfall')[y - 1] ? [y] : []));

  it('falls straight down', () => {
    expect(edges).toHaveLength(9);
    for (const y of edges) for (let x = 7; x <= 10; x++) for (const colour of wall(x, y)) expect(isWet(colour), `${x},${y}: ${JSON.stringify(colour)}`).toBe(true);
  });

  it('has rock to the left and right of it', () => {
    for (const y of edges) for (const x of [2, 5, 12, 16]) expect(wall(x, y).filter(isWet), `${x},${y}`).toHaveLength(0);
  });

  it('begins above the first ledge', () => {
    expect(picture.rise).toBe(SPRING);
    expect(isWet(at(iso.toScreen({ x: 8, y: 0 }), -SPRING))).toBe(true);
    expect(at(iso.toScreen({ x: 3, y: 0 }), -SPRING - T).alpha).toBe(0);
  });
});
