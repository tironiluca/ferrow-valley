import { describe, expect, it } from 'vitest';
import { DRIFT, MAX_CLOUDS, MAX_PARTICLES, WEATHER, weatherVisibility } from '../src/scenes/atmosphere.ts';
import { sceneryAt, type Scenery } from '../src/data/map.ts';
import { newSession } from '../src/state.ts';

describe('regional atmosphere', () => {
  const regions = Object.keys(WEATHER) as Scenery[];
  it('uses a bounded pool and restrained contrast for every region', () => {
    for (const region of regions) {
      const w = WEATHER[region];
      expect(DRIFT[region].colours.length).toBeGreaterThan(0);
      expect(w.count).toBeLessThanOrEqual(MAX_PARTICLES);
      expect(w.clouds).toBeLessThanOrEqual(MAX_CLOUDS);
      expect(w.sun[1]).toBeLessThanOrEqual(0.3);
      expect(w.shade[1]).toBeLessThanOrEqual(0.25);
      for (const [low, high] of [w.wind, w.fall, w.size]) expect(low).toBeLessThanOrEqual(high);
    }
  });
  it('makes the meadow gentle, the heights windy, the falls misty and winter snowy', () => {
    expect(WEATHER.heights.wind[0]).toBeGreaterThan(WEATHER.meadow.wind[1]);
    expect(WEATHER.falls.carrier).toBe('mist');
    expect(WEATHER.falls.fall[1]).toBeLessThan(0);
    expect(WEATHER.winter.fall[0]).toBeGreaterThan(WEATHER.meadow.fall[1]);
  });
  it('keeps indoor maps clear and night free of sunlight, even if motion is enabled', () => {
    expect(weatherVisibility(undefined, false)).toEqual({ clouds: 0, particles: 0, sun: false });
    expect(weatherVisibility('night', false)).toEqual({ clouds: 0, particles: WEATHER.night.count, sun: false });
  });
  it('hides moving particles but retains static lighting with reduced motion', () => {
    for (const region of regions) {
      expect(weatherVisibility(region, true)).toEqual({ ...weatherVisibility(region, false), particles: 0 });
    }
  });
  it('uses the story season and region, not time of day', () => {
    const s = newSession();
    expect(sceneryAt('road', { x: 1, y: 1 }, s.flags)).toBe('night');
    expect(sceneryAt('waterfall', { x: 1, y: 1 }, s.flags)).toBe('falls');
    s.flags.catLeft = true;
    expect(sceneryAt('village', { x: 1, y: 1 }, s.flags)).toBe('winter');
  });
});
