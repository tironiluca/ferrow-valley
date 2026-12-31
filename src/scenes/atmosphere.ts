import type { Air } from '../core/air.ts';
import type { Scenery, Sky } from '../data/map.ts';

/** What the wind carries: in which colours, and whether it falls or floats. */
export const DRIFT: Record<Sky, { colours: readonly number[]; glows?: true }> = {
  meadow: { colours: [0xffffff, 0xffd9e6, 0xfff0c0] },
  gold: { colours: [0xffe9a0, 0xf5cf6a, 0xffffff] },
  jungle: { colours: [0xc8f07a, 0xffd36a, 0xff9ab0] },
  town: { colours: [0xffb060, 0xffd9a0, 0xe88a5a] },
  heights: { colours: [0xffb868, 0xf08a5a, 0xfff0c8, 0xe0609a] },
  falls: { colours: [0xffffff, 0xd8f6ff, 0xb8e8f4] },
  winter: { colours: [0xffffff, 0xf2f6ff, 0xe4ecfa] },
  night: { colours: [0x9af5d8, 0xe8ffa8, 0xaee6ff], glows: true },
  summit: { colours: [0xffd34a, 0xfff2b8, 0xffb3c4], glows: true },
  equinox: { colours: [0xffe9a0, 0x7affc8, 0xfff6d8], glows: true },
  abyss: { colours: [0x7af0ff, 0xc8fff4, 0x3ab8ff], glows: true },
  styx: { colours: [0xffb46a, 0xfff0d0, 0xb8a0ff], glows: true },
  eclipse: { colours: [0xff6a2a, 0xffc060, 0xff3a1a], glows: true },
};

export const MAX_CLOUDS = 5;
export const MAX_PARTICLES = 20;
type Carrier = 'petal' | 'mist' | 'glow';

export interface Weather {
  sun: readonly [colour: number, alpha: number];
  clouds: number;
  shade: readonly [colour: number, alpha: number];
  count: number;
  carrier: Carrier;
  /** World pixels per second, at the art's scale. */
  wind: readonly [min: number, max: number];
  fall: readonly [min: number, max: number];
  size: readonly [min: number, max: number];
  sway: number;
  opacity: number;
}

/** Each region reads differently even in a still picture. Keep haze below the darkness and don't obscure the map. */
export const WEATHER: Record<Scenery, Weather> = {
  meadow: { sun: [0xffeeb0, 0.18], clouds: 4, shade: [0x14264e, 0.17], count: 16, carrier: 'petal', wind: [7, 17], fall: [3, 7], size: [0.14, 0.28], sway: 3, opacity: 0.76 },
  gold: { sun: [0xffe08a, 0.24], clouds: 3, shade: [0x422f35, 0.14], count: 20, carrier: 'petal', wind: [10, 25], fall: [3, 7], size: [0.13, 0.27], sway: 4, opacity: 0.76 },
  jungle: { sun: [0xe8f7ab, 0.12], clouds: 5, shade: [0x183e3c, 0.23], count: 12, carrier: 'petal', wind: [3, 10], fall: [6, 12], size: [0.18, 0.32], sway: 4, opacity: 0.76 },
  town: { sun: [0xffaf79, 0.27], clouds: 2, shade: [0x4a2946, 0.15], count: 10, carrier: 'petal', wind: [5, 13], fall: [2, 5], size: [0.12, 0.23], sway: 2, opacity: 0.60 },
  heights: { sun: [0xffcc98, 0.21], clouds: 4, shade: [0x49304e, 0.19], count: 20, carrier: 'petal', wind: [18, 34], fall: [4, 9], size: [0.16, 0.31], sway: 6, opacity: 0.82 },
  falls: { sun: [0xeaffff, 0.14], clouds: 2, shade: [0x244864, 0.12], count: 14, carrier: 'mist', wind: [4, 11], fall: [-8, -3], size: [0.45, 0.95], sway: 5, opacity: 0.23 },
  winter: { sun: [0xe0ebff, 0.13], clouds: 5, shade: [0x556b93, 0.14], count: 20, carrier: 'petal', wind: [2, 8], fall: [9, 15], size: [0.10, 0.22], sway: 4, opacity: 0.78 },
  night: { sun: [0, 0], clouds: 0, shade: [0, 0], count: 11, carrier: 'glow', wind: [1, 4], fall: [0, 0], size: [0.09, 0.19], sway: 7, opacity: 0.74 },
};

type Rgb = readonly [red: number, green: number, blue: number];
const NIGHT: Rgb = [0.4, 0.5, 0.77];
const LOW_SUN: Rgb = [1, 0.86, 0.72];
const OVERCAST: Rgb = [0.73, 0.79, 0.88];
/**
 * The colour of the light, to multiply the picture with. Multiplying makes everything darker and leaves every colour the colour it is; a sheet of
 * grey on top would only wash them out. Even the darkest night lets nearly half of the light through, so you never lose sight of a path.
 */
export function gradeOf({ dark, warm, cloud }: Air): Rgb {
  // At night there is nothing left for a cloud to take away.
  const dull = cloud * (1 - dark * 0.75);
  return [0, 1, 2].map((i) => (1 - (1 - NIGHT[i]!) * dark) * (1 - (1 - LOW_SUN[i]!) * warm * (1 - cloud * 0.6)) * (1 - (1 - OVERCAST[i]!) * dull)) as unknown as Rgb;
}

export const MAX_DROPS = 120;
export const MAX_RINGS = 26;
export const MAX_BANKS = 6;
export const MAX_FIREFLIES = 12;
/** How something falls: world pixels per second, and how big it is. Rain is quick and thin, snow takes its time. */
export const FALLING = {
  rain: { fall: [250, 340], wind: [-62, -44], size: [0.7, 1], sway: 0, opacity: 0.85 },
  snow: { fall: [16, 30], wind: [-9, 7], size: [0.09, 0.2], sway: 4, opacity: 0.9 },
} as const;

/** The fixed pool is shared across maps, and static light remains readable with reduced motion. */
export function weatherVisibility(place: Scenery | undefined, reducedMotion: boolean): { clouds: number; particles: number; sun: boolean } {
  if (!place) return { clouds: 0, particles: 0, sun: false };
  const weather = WEATHER[place];
  return { clouds: weather.clouds, particles: reducedMotion ? 0 : weather.count, sun: weather.sun[1] > 0 };
}
