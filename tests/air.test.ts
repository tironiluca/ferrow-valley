import { describe, expect, it } from 'vitest';
import { airAt, FAIR, HOUR_MS, hourAt, lightAt, SPELL_HOURS, spellAt, toward, type Air, type Spell } from '../src/core/air.ts';
import { airOver, nightLights } from '../src/data/climate.ts';
import { BEAST_IDS, BEASTS, joined } from '../src/data/legends.ts';
import { lightsOn, MAPS, type MapId } from '../src/data/map.ts';
import { FLAGS } from '../src/data/story.ts';
import { gradeOf } from '../src/scenes/atmosphere.ts';
import { newSession } from '../src/state.ts';

/** Some afternoon, and the thirty days after it. */
const START = 1_800_000_000_000;
const DAY = 24 * HOUR_MS;
const times = Array.from({ length: 30 * 24 * 4 }, (_, i) => START + (i * HOUR_MS) / 4);
const at = (hour: number, day = 0): number => Math.ceil(START / DAY) * DAY + day * DAY + hour * HOUR_MS;
const maps = Object.keys(MAPS) as MapId[];
/** Everything that has happened up to and including one flag. */
const upTo = (last: (typeof FLAGS)[number]): ReturnType<typeof newSession>['flags'] => {
  const { flags } = newSession();
  for (const flag of FLAGS.slice(0, FLAGS.indexOf(last) + 1)) flags[flag] = true;
  return flags;
};
const PARTS = ['dark', 'warm', 'cloud', 'wet', 'fog'] as const;

describe('the sky', () => {
  it('is the same for everybody who looks up at the same time', () => {
    for (const time of times.slice(0, 200)) expect(airAt(time)).toEqual(airAt(time));
    expect(airAt(START)).not.toEqual(airAt(START + 7 * HOUR_MS));
  });

  it('keeps everything between nothing and all of it, and never jumps', () => {
    for (const time of times) {
      const [now, soon] = [airAt(time), airAt(time + 1000)];
      expect(now.hour).toBeGreaterThanOrEqual(0);
      expect(now.hour).toBeLessThan(24);
      for (const part of PARTS) {
        expect(now[part]).toBeGreaterThanOrEqual(0);
        expect(now[part]).toBeLessThanOrEqual(1);
        expect(Math.abs(now[part] - soon[part])).toBeLessThan(0.06);
      }
    }
  });

  it('has a sun by day and none at night, with more day than night', () => {
    expect(hourAt(at(12))).toBe(12);
    expect(lightAt(12)).toEqual({ dark: 0, warm: 0 });
    expect(lightAt(0).dark).toBe(1);
    expect(lightAt(23.99).dark).toBe(1);
    expect(lightAt(19.8).warm).toBeGreaterThan(0.9);
    expect(lightAt(6).warm).toBeGreaterThan(0.9);
    const dark = Array.from({ length: 240 }, (_, i) => lightAt(i / 10).dark).filter((share) => share > 0.5).length / 10;
    expect(dark).toBeLessThan(9.5);
  });

  it('changes its mind, but is never grey in the same way twice in a row', () => {
    const first = Math.floor(START / HOUR_MS / SPELL_HOURS);
    const spells = Array.from({ length: 3000 }, (_, i) => spellAt(first + i));
    spells.forEach((spell, i) => i > 0 && spell !== 'sun' && expect(spells[i - 1]).not.toBe(spell));
    const share = (spell: Spell): number => spells.filter((each) => each === spell).length / spells.length;
    expect(share('sun')).toBeGreaterThan(0.4);
    for (const spell of ['clouds', 'rain', 'fog'] as const) {
      expect(share(spell)).toBeGreaterThan(0.08);
      expect(share(spell)).toBeLessThan(0.25);
    }
  });

  it('brings the fog early in the day more often than late', () => {
    const foggy = times.map(airAt).filter(({ fog }) => fog > 0.5);
    expect(foggy.filter(({ hour }) => hour < 12).length).toBeGreaterThan(foggy.length * 0.6);
  });

  it('gets from one sky to another without passing it', () => {
    const night: Air = { hour: 0, dark: 1, warm: 0, cloud: 1, wet: 1, fog: 0.15 };
    expect(toward(FAIR, night, 1)).toEqual(night);
    expect(toward(FAIR, night, 0)).toEqual({ ...FAIR, hour: 0 });
    expect(toward(FAIR, night, 0.5).dark).toBe(0.5);
  });
});

describe('where there is a sky', () => {
  it('is not indoors, not underground, and not where the darkness is a rule', () => {
    const flags = upTo('damMended');
    for (const map of maps) {
      const { indoor, below, cave, darkness = 0 } = MAPS[map];
      if (indoor || below || cave || darkness > 0.8) expect(airOver(map, flags, at(0)), map).toBeUndefined();
    }
    expect(airOver('road', flags, at(12))).toBeUndefined();
    expect(maps.filter((map) => airOver(map, flags, at(12)))).toEqual(expect.arrayContaining(['village', 'commons', 'further', 'tallow', 'highMeadow', 'waterfall', 'dam', 'gorge']));
  });

  it('stays the morning that the story says it is', () => {
    for (const time of times.slice(0, 400)) {
      expect(airOver('village', newSession().flags, time)).toEqual(FAIR);
      // Until the first chapter is over there is weather, but nobody has been to bed.
      const { dark, warm } = airOver('village', upTo('millRunning'), time)!;
      expect([dark, warm]).toEqual([0, 0]);
      // The council meets by day. What comes after sunset has a night of its own.
      expect(airOver('dam', upTo('damSeen'), time)).toEqual(FAIR);
    }
    expect(times.some((time) => airOver('village', upTo('millRunning'), time)!.wet === 1)).toBe(true);
  });

  it('has nights everywhere once the first chapter is over, except where it is gloomy all day long', () => {
    const flags = upTo('chapterDone');
    for (const map of ['village', 'commons', 'further'] as const) {
      expect(airOver(map, flags, at(0))!.dark, map).toBe(1);
      expect(airOver(map, flags, at(12))!.dark, map).toBe(0);
    }
    expect(times.every((time) => airOver('tallow', flags, time)!.dark === 0)).toBe(true);
  });

  it('clears up for a legend, and only for as long as it is there', () => {
    const flags = upTo('damMended');
    for (const id of BEAST_IDS) flags[joined(id)] = false;
    const id = BEAST_IDS.find((each) => BEASTS[each].map === 'roof')!;
    // Nobody has to have earned anything for this one.
    expect(BEASTS[id].laurels).toBe(0);
    expect(times.slice(0, 200).every((time) => airOver('roof', flags, time) === FAIR)).toBe(true);
    flags[joined(id)] = true;
    expect(airOver('roof', flags, at(0))!.dark).toBe(1);
  });
});

describe('what you can see by at night', () => {
  it('is everything that burns, and every front door', () => {
    const flags = upTo('laboursSeen');
    const lights = (map: MapId, lamps: string[] = []): string[] => nightLights(map, flags, lamps).map(({ cell: { x, y } }) => `${x},${y}`);
    for (const { at: door, to } of MAPS.village.exits) if (to === 'guild' || to === 'mill') expect(lights('village')).toContain(`${door.x},${door.y}`);
    expect(lights('village', ['village:15,9'])).toContain('15,9');
    expect(lights('village')).not.toContain('15,9');
    // Three round houses, the kettle, and lanterns on poles.
    expect(lights('highMeadow').length).toBeGreaterThanOrEqual(8);
    expect(nightLights('highMeadow', newSession().flags, [])).not.toHaveLength(0);
  });

  it('adds a door, a mill and a forge to the lamps, and leaves the lamps that the rules know alone', () => {
    expect(lightsOn('village', [])).toHaveLength(nightLights('village', newSession().flags, []).length - 3);
  });
});

describe('the colour of the light', () => {
  const brightness = ([red, green, blue]: readonly number[]): number => 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;

  it('leaves a fair day exactly as it was painted', () => {
    expect(gradeOf(FAIR)).toEqual([1, 1, 1]);
  });

  it('never gets so dark that you would lose sight of a path', () => {
    for (const time of times) {
      const light = gradeOf(airAt(time));
      expect(brightness(light)).toBeGreaterThan(0.42);
      for (const share of light) expect(share).toBeLessThanOrEqual(1);
    }
  });

  it('is blue at night, warm in the evening, and only a little dull under clouds', () => {
    const [night, evening, dull] = [gradeOf({ ...FAIR, dark: 1 }), gradeOf({ ...FAIR, warm: 1 }), gradeOf({ ...FAIR, cloud: 1 })];
    expect(night[2]).toBeGreaterThan(night[0] * 1.5);
    expect(evening[0]).toBeGreaterThan(evening[2]);
    expect(brightness(dull)).toBeGreaterThan(0.75);
  });
});
