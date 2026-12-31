import { describe, expect, it } from 'vitest';
import type { Tuft } from '../src/art/figures.ts';
import { clump, CLUMP, FRINGE, FULL, PAINTS } from '../src/art/grass.ts';
import { tuftAt, tuftsAt } from '../src/art/land.ts';
import { MAPS, tilesOf, type Flags, type MapId, type Season } from '../src/data/map.ts';
import { FLAGS } from '../src/data/story.ts';

const KINDS: readonly Tuft[] = ['tall', 'reeds', 'wheat'];
const SEASONS: readonly Season[] = ['summer', 'autumn', 'winter', 'spring'];
const flags = (on: boolean) => Object.fromEntries(FLAGS.map((flag) => [flag, on])) as Flags;
const patches = [false, true].flatMap((on) => (Object.keys(MAPS) as MapId[]).flatMap((map) => tilesOf(map, flags(on)).flatMap((row, y) =>
  [...row].flatMap((tile, x) => (tuftAt(tile as Parameters<typeof tuftAt>[0]) ? [{ map, cell: { x, y }, tile, on }] : [])))));

describe('a clump of grass', () => {
  const all = KINDS.flatMap((kind) => [...Array.from({ length: FULL }, (_, i) => ({ kind, i, fringe: false })), ...Array.from({ length: FRINGE }, (_, i) => ({ kind, i, fringe: true }))]);

  it('fits on its piece of the sheet, or its neighbour would have a stray tip in it', () => {
    for (const { kind, i, fringe } of all) for (const { foot, bend, tall, wide } of clump(kind, i, fringe)) {
      const reach = Math.max(Math.abs(foot), Math.abs(foot + bend)) + wide + (kind === 'tall' ? 1 : 2.5);
      expect(reach, `${kind} ${i} ${fringe}`).toBeLessThan(CLUMP.width / 2);
      expect(tall + 2.5, `${kind} ${i} ${fringe}`).toBeLessThan(CLUMP.foot);
    }
  });

  it('looks the same every time, and different from every other one', () => {
    const drawn = all.map(({ kind, i, fringe }) => JSON.stringify(clump(kind, i, fringe)));
    expect(all.map(({ kind, i, fringe }) => JSON.stringify(clump(kind, i, fringe)))).toEqual(drawn);
    expect(new Set(drawn).size).toBe(all.length);
  });

  it('is painted from the back to the front, and lower at the edge of a patch', () => {
    const highest = (kind: Tuft, i: number, fringe: boolean) => Math.max(...clump(kind, i, fringe).map(({ tall }) => tall));
    for (const kind of KINDS) {
      const layers = clump(kind, 0, false).map(({ layer }) => layer);
      expect(layers).toEqual([...layers].sort());
      const lowest = Math.min(...Array.from({ length: FULL }, (_, i) => highest(kind, i, false)));
      for (let i = 0; i < FRINGE; i++) expect(highest(kind, i, true), `${kind} ${i}`).toBeLessThan(lowest);
    }
  });

  it('is dark at the root and light at the tip all year, so you don’t need the colour to see it', () => {
    const light = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number];
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    for (const kind of KINDS) for (const season of SEASONS) {
      const { root, tip } = PAINTS[kind][season];
      expect((light(tip) + 0.05) / (light(root) + 0.05), `${kind} in ${season}`).toBeGreaterThan(3);
    }
  });
});

describe('a meadow', () => {
  it('has four clumps on every tile where somebody could be, and all of them are on that tile', () => {
    expect(patches.length).toBeGreaterThan(400);
    for (const { map, cell, on } of patches) {
      const clumps = tuftsAt(map, cell, flags(on));
      expect(clumps).toHaveLength(4);
      for (const { dx, dy, frame } of clumps) {
        expect(Math.max(Math.abs(dx), Math.abs(dy)), `${map} ${cell.x},${cell.y}`).toBeLessThan(0.5);
        expect(frame >= 0 && frame < FULL + FRINGE && Number.isInteger(frame)).toBe(true);
      }
      expect(tuftsAt(map, cell, flags(on))).toEqual(clumps);
    }
  });

  it('has no corners and no rows', () => {
    for (const { map, cell, tile, on } of patches) {
      const rows = tilesOf(map, flags(on));
      const clumps = tuftsAt(map, cell, flags(on));
      const isOut = (dx: number, dy: number) => rows[cell.y + dy]?.[cell.x + dx] !== tile;
      ([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).forEach(([dx, dy], i) => {
        if (isOut(dx, 0) && isOut(0, dy)) expect(clumps[i]!.frame, `${map} ${cell.x},${cell.y}`).toBeGreaterThanOrEqual(FULL);
        if (!isOut(dx, 0) && !isOut(0, dy)) expect(clumps[i]!.frame, `${map} ${cell.x},${cell.y}`).toBeLessThan(FULL);
      });
      for (const [left, right] of [[0, 1], [2, 3]] as const) expect(Math.abs(clumps[left]!.dy - clumps[right]!.dy)).toBeGreaterThan(0.02);
    }
  });
});
