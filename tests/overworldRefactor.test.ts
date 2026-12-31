import { describe, expect, it, vi } from 'vitest';
import type { Field, Ground } from '../src/core/field.ts';
import { createCreature } from '../src/core/formulas.ts';
import { NO_MODIFIERS } from '../src/core/modifiers.ts';
import { seededRng } from '../src/core/rng.ts';
import { tapRoute } from '../src/core/tapRoute.ts';
import type { Cell } from '../src/core/world.ts';
import { habitatAt, lampId, LEGENDARY, MAPS } from '../src/data/map.ts';
import { wildLimit } from '../src/data/story.ts';
import { prepareWildMeeting, wildMeetingAt } from '../src/data/wildEncounters.ts';
import { newSession } from '../src/state.ts';

const cell = (x: number, y = 0): Cell => ({ x, y });
const origin = cell(0);
const ground: Record<string, Ground> = { '.': 'land', '~': 'water', '-': 'ice', '#': 'none', S: 'stone', B: 'land', N: 'land' };
const field = (rows: string[], wonders: string[] = []): Field => {
  const tile = ({ x, y }: Cell) => rows[y]?.[x] ?? '#';
  return {
    ground: (c) => ground[tile(c)]!,
    thing: (c) => tile(c) === 'B' ? 'boulder' : undefined,
    isFree: (c) => tile(c) !== 'N',
    isLevel: () => true,
    isDoor: () => false,
    holds: () => true,
    rapids: false,
    can: (wonder) => wonders.includes(wonder),
  };
};

describe('tap routing, independently of Phaser', () => {
  it('walks around a gap before choosing a distant leap or ride', () => {
    expect(tapRoute(origin, cell(3), field(['.~..', '....'], ['leap', 'ferry']))).toEqual(['down', 'right', 'right', 'up', 'right']);
    expect(tapRoute(origin, cell(3), field(['.~..'], ['leap', 'ferry']))).toEqual(['right', 'right']);
    expect(tapRoute(origin, cell(3), field(['.~~.'], ['leap', 'ferry']))).toEqual(['right', 'right', 'right']);
  });

  it('lets a directly reachable target use its single step', () => {
    expect(tapRoute(origin, cell(1), field(['..']))).toEqual(['right']);
    expect(tapRoute(origin, cell(2), field(['.~.', '...'], ['leap']))).toEqual(['right']);
    expect(tapRoute(origin, cell(1), field(['.B.'], ['boulder']))).toEqual(['right']);
  });

  it('keeps the interaction step for a person but stops short of distant boulders', () => {
    expect(tapRoute(origin, cell(2), field(['..N']))).toEqual(['right', 'right']);
    expect(tapRoute(origin, cell(2), field(['..B.'], ['boulder']))).toEqual(['right']);
    expect(tapRoute(origin, cell(2), field(['.#.']))).toEqual([]);
  });

  it('does not plan an ice slide or a route over a puzzle stone for you', () => {
    expect(tapRoute(origin, cell(4), field(['.---.']))).toEqual(['right']);
    expect(tapRoute(cell(1), cell(4), field(['.---.']))).toEqual(['right']);
    expect(tapRoute(origin, cell(2), field(['.S.']))).toEqual([]);
    expect(tapRoute(origin, cell(1), field(['.S.']))).toEqual(['right']);
  });
});

describe('overworld wild meetings, independently of Phaser', () => {
  const start = () => {
    const s = newSession();
    s.map = 'village';
    s.stepsSinceBattle = 5;
    s.missedLegendary = 3;
    return s;
  };
  const at = (c: Cell, g: Ground = 'land', hidden = false) => ({ cell: c, ground: g, hidden });
  const grass = cell(5, 3);

  it('does not consume any random rolls on safe terrain, water, stealth or during the grace period', () => {
    const s = start();
    const rng = vi.fn(() => 0);
    expect(wildMeetingAt(s, at(cell(11, 12)), NO_MODIFIERS, rng)).toBeUndefined();
    expect(wildMeetingAt(s, at(grass, 'water'), NO_MODIFIERS, rng)).toBeUndefined();
    expect(wildMeetingAt(s, at(grass, 'land', true), NO_MODIFIERS, rng)).toBeUndefined();
    s.stepsSinceBattle = 4;
    expect(wildMeetingAt(s, at(grass), NO_MODIFIERS, rng)).toBeUndefined();
    expect(rng).not.toHaveBeenCalled();
    s.stepsSinceBattle = 5;
    expect(wildMeetingAt(s, at(grass), NO_MODIFIERS, () => 0.99)).toBeUndefined();
    expect(wildMeetingAt(s, at(grass), { ...NO_MODIFIERS, encounterRate: 0 }, rng)).toBeUndefined();
  });

  it('preserves native levels, encounter style and deterministic RNG without mutating the session', () => {
    const s = start();
    const before = structuredClone(s);
    const meeting = wildMeetingAt(s, at(grass), NO_MODIFIERS, () => 0)!;
    expect(meeting).toMatchObject({ wild: { species: 'thatchling', level: 3 }, foe: 'calm', missedLegendary: 3 });
    expect(s).toEqual(before);
    const habitat = habitatAt(s.map, grass, [], s.flags)!;
    expect(prepareWildMeeting(s, habitat, NO_MODIFIERS, seededRng(42))).toEqual(prepareWildMeeting(s, habitat, NO_MODIFIERS, seededRng(42)));
  });

  it('keeps the road dark encounters, lit safety, and the legendary hunt apart', () => {
    const s = start();
    s.flags.millRunning = true;
    expect(wildMeetingAt(s, at(grass), NO_MODIFIERS, () => 0)).toMatchObject({ wild: { species: LEGENDARY.species }, missedLegendary: 0 });
    const normal = wildMeetingAt(s, at(grass), NO_MODIFIERS, (() => {
      let i = 0;
      return () => i++ === 1 ? 0.99 : 0;
    })())!;
    expect(normal.missedLegendary).toBe(4);
    s.map = 'road';
    const road = cell(11, 3);
    expect(wildMeetingAt(s, at(road), NO_MODIFIERS, () => 0)).toMatchObject({ foe: 'saving', missedLegendary: 3 });
    s.lamps = [lampId('road', cell(11, 4))];
    expect(wildMeetingAt(s, at(road), NO_MODIFIERS, () => 0)).toBeUndefined();
    s.map = 'village';
    s.met.push(LEGENDARY.species);
    expect(wildMeetingAt(s, at(grass), NO_MODIFIERS, () => 0)).toMatchObject({ wild: { species: 'thatchling' }, missedLegendary: 3 });
  });

  it('uses the player party and story cap in adaptive habitats', () => {
    const s = start();
    s.map = 'further';
    s.flags.millRunning = true;
    s.flags.beatTobin = true;
    s.party = [createCreature('thatchling', 99)];
    s.met.push(LEGENDARY.species);
    const habitat = habitatAt(s.map, cell(24, 4), [], s.flags)!;
    const meeting = prepareWildMeeting(s, habitat, NO_MODIFIERS, () => 0);
    expect(meeting.wild.level).toBe(Math.min(MAPS.further.keepsUp!, wildLimit(s)));
  });
});
