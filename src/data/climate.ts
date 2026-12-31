import { airAt, FAIR, type Air } from '../core/air.ts';
import type { Light } from '../core/light.ts';
import { BEAST_IDS, BEASTS } from './legends.ts';
import { lightsOn, MAPS, tilesOf, type Flags, type MapId, type Tile } from './map.ts';
import { isAwake } from './story.ts';

/**
 * The sky over a map, or undefined where there isn't one. Seasons belong to the story and days belong to the clock, but the story goes first:
 * wherever it says what time it is, it is that time.
 */
export function airOver(map: MapId, flags: Flags, time: number): Air | undefined {
  const { indoor, below, darkness = 0 } = MAPS[map];
  // On the road the darkness is a rule: outside of the light, somebody can jump out at you. Nothing else gets to look like that.
  if (indoor || below || darkness > 0.8) return undefined;
  // The first morning stays a morning. The council meets by day, because of what comes after sunset. And a legend wants to be seen.
  if (!flags.millRunning || (map === 'dam' && !flags.damMended) || BEAST_IDS.some((id) => BEASTS[id].map === map && isAwake(id, { flags }))) return FAIR;
  const air = airAt(time);
  // Chapter one is a single morning, with weather. And where it is gloomy all day long, night wouldn't make a difference.
  return darkness > 0 || !flags.chapterDone ? { ...air, hour: FAIR.hour, dark: 0, warm: 0 } : air;
}

/** Paper lanterns, the forge, and the front doors of everybody who is at home. By day you don't notice, and on the road none of them would help you. */
const HOMELY: Partial<Record<Tile, number>> = { L: 1.8, F: 1.7, d: 1.3, M: 1.3, Z: 1.3 };
/** What you can see by at night. The lamps that keep you safe on the road are among them, but this is only about how it looks. */
export const nightLights = (map: MapId, flags: Flags, burning: readonly string[]): Light[] => [
  ...lightsOn(map, burning),
  ...tilesOf(map, flags).flatMap((row, y) => [...row].flatMap((tile, x) => {
    const radius = HOMELY[tile as Tile];
    return radius ? [{ cell: { x, y }, radius }] : [];
  })),
];
