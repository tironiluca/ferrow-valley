import { describe, expect, it } from 'vitest';
import { buildingAt, propAt, sizeOf, tuftAt } from '../src/art/land.ts';
import type { View } from '../src/core/projection.ts';
import { habitatAt, isWalkable, locals, MAPS, tileAt, tilesOf, type Flags, type MapId } from '../src/data/map.ts';
import { FLAGS } from '../src/data/story.ts';
import { newSession } from '../src/state.ts';

const EVERY_MAP = Object.keys(MAPS) as MapId[];
const VIEWS: readonly View[] = ['topdown', 'iso'];
/** Drawn by hand in OverworldScene.ts or by the ground itself: trees, rocks, lamps, the mill wheel, water, cliffs, walls that lie flat, holes, and nothing at all. */
const ELSEWHERE = 'T^*w~WVx%|Qv- ';
/** One set of flags for every picture a map can turn into. */
const EDITIONS = EVERY_MAP.flatMap((map) => [undefined, ...(MAPS[map].later ?? []).map(({ since }) => since)].map((since): [MapId, Flags] => {
  const flags = newSession().flags;
  for (const flag of FLAGS.slice(0, since ? FLAGS.indexOf(since) + 1 : 0)) flags[flag] = true;
  if (MAPS[map].gate) flags[MAPS[map].gate!] = false;
  return [map, flags];
}));

describe('places', () => {
  it('show you everything that is in your way', () => {
    for (const [map, flags] of EDITIONS) {
      for (const view of VIEWS) {
        const cells = tilesOf(map, flags).flatMap((row, y) => [...row].map((_, x) => ({ x, y })));
        const built = new Set<string>();
        for (const cell of cells) {
          const building = buildingAt(map, cell, view, flags);
          const [wide, deep] = building ? sizeOf(building) : [0, 0];
          for (let y = 0; y < deep; y++) for (let x = 0; x < wide; x++) built.add(`${cell.x + x},${cell.y + y}`);
        }
        for (const cell of cells) {
          const tile = tileAt(map, cell, flags);
          if (isWalkable(map, cell, flags) || ELSEWHERE.includes(tile)) continue;
          expect(built.has(`${cell.x},${cell.y}`) || !!propAt(tile) || !!tuftAt(tile), `${tile} in ${map} at ${cell.x},${cell.y}, ${view}`).toBe(true);
        }
      }
    }
  });

  it('never put a house where you can walk', () => {
    for (const [map, flags] of EDITIONS) {
      tilesOf(map, flags).forEach((row, y) => [...row].forEach((_, x) => {
        const building = buildingAt(map, { x, y }, 'topdown', flags);
        const [wide, deep] = building ? sizeOf(building) : [0, 0];
        for (let dy = 0; dy < deep; dy++) for (let dx = 0; dx < wide; dx++) expect(isWalkable(map, { x: x + dx, y: y + dy }, flags), `${building} in ${map}`).toBe(false);
      }));
    }
  });

  it('knows beforehand who could jump out at you, so that their drawings can be fetched', () => {
    for (const [map, flags] of EDITIONS) {
      const met = tilesOf(map, flags).flatMap((row, y) => [...row].flatMap((_, x) => habitatAt(map, { x, y }, [], flags)?.rows.map(({ species }) => species) ?? []));
      for (const species of new Set(met)) expect(locals(map, flags), map).toContain(species);
    }
  });
});
