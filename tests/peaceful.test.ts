import { describe, expect, it, vi } from 'vitest';
import { createCreature } from '../src/core/formulas.ts';
import { evenGifts } from '../src/core/gifts.ts';
import { NO_MODIFIERS } from '../src/core/modifiers.ts';
import { placesIn } from '../src/core/team.ts';
import { WANTS } from '../src/core/types.ts';
import { wildlifeSites } from '../src/data/map.ts';
import { approach, beginPeaceful, offerPeaceful, PAPER, paperCost, peacefulOdds, peacefulPilot, PILOTS, type Pilot } from '../src/data/peaceful.ts';
import { wildlifeMeetingAt, wildlifeSearch } from '../src/data/wildEncounters.ts';
import { migrate, newSession } from '../src/state.ts';
import { peaceful as en } from '../src/text/peaceful.en.ts';
import { peaceful as italian } from '../src/text/peaceful.it.ts';
import { crowded } from './explore.ts';

function encounter(pilot: Pilot) {
  const d = PILOTS[pilot];
  const session = newSession();
  session.flags.millRunning = true;
  session.map = d.map;
  session.stepsSinceBattle = 10;
  session.vows = { plain: 4, solemn: 2, gold: 1 };
  const site = wildlifeSites(session.map, session.flags).find((s) => s.habitat.haunt === d.haunt)!;
  session.cell = site.cell;
  const meeting = { wild: createCreature(pilot, d.max, 'rest'), foe: 'calm' as const, missedLegendary: session.missedLegendary };
  return { session, site, meeting };
}
const ready = (s: ReturnType<typeof newSession>, pilot: Pilot) =>
  (PILOTS[pilot].answers as readonly number[]).reduce(approach, beginPeaceful(s, pilot));

describe('peaceful wildlife pilots', () => {
  for (const pilot of Object.keys(PILOTS) as Pilot[]) {
    it(`${pilot}: has native sign, readable decisions and matching translations`, () => {
      const { session, site, meeting } = encounter(pilot);
      expect(peacefulPilot(session, site, meeting)).toBe(pilot);
      const field = crowded(session, session.map);
      expect(wildlifeSearch(session, field, site.cell).kind).toBe('ready');
      for (const language of [en, italian]) {
        const { steps, tells } = language.designs[pilot];
        expect(steps).toHaveLength(PILOTS[pilot].answers.length);
        for (const [i, step] of steps.entries()) {
          expect(step.clue.length).toBeGreaterThan(20);
          expect(step.actions).toHaveLength(3);
          expect(new Set(step.actions).size).toBe(3);
          expect(step.actions[PILOTS[pilot].answers[i]!]).toBeTruthy();
        }
        for (const want of WANTS) expect(tells[want].length).toBeGreaterThan(10);
      }
      const trust = ready(session, pilot);
      expect(trust.status).toBe('ready');
      expect(session.seen).toContain(pilot);
      expect(session.met).not.toContain(pilot);
      expect(session.stepsSinceBattle).toBe(0);
      expect(wildlifeSearch(session, field, site.cell).kind).toBe('quiet');
      const before = structuredClone(session);
      const result = offerPeaceful(session, site, meeting, trust, 'rest', 'plain', () => 0);
      expect(result).toEqual({ kind: 'joined', creature: meeting.wild, lodged: false });
      expect(session.party.at(-1)).toEqual(meeting.wild);
      expect(session.vows.plain).toBe(before.vows.plain - 2);
      expect(session.skills).toEqual({ ...before.skills, points: before.skills.points + 1 });
      expect(session.met).toContain(pilot);
      expect(session.seen.filter((id) => id === pilot)).toHaveLength(1);
      expect(session.nails).toBe(before.nails);
      expect(session.items).toEqual(before.items);
      expect(session.missedLegendary).toBe(before.missedLegendary);
      expect(session.flags).toEqual(before.flags);
      expect(session.party.slice(0, -1)).toEqual(before.party);
      expect(peacefulPilot(session, site, meeting)).toBeUndefined();
      expect(offerPeaceful(session, site, meeting, trust, 'rest', 'gold', () => 0).kind).toBe('unavailable');
      expect(session.vows.gold).toBe(1);
    });
  }

  it('only considers native, calm, previously unrecruited pilots after the mill runs', () => {
    const { session, site, meeting } = encounter('canoodle');
    session.flags.millRunning = false;
    expect(peacefulPilot(session, site, meeting)).toBeUndefined();
    session.flags.millRunning = true;
    session.unseen = 1;
    expect(peacefulPilot(session, site, meeting)).toBeUndefined();
    session.unseen = 0;
    expect(peacefulPilot(session, site, { ...meeting, foe: 'saving' })).toBeUndefined();
    expect(peacefulPilot(session, site, { ...meeting, wild: createCreature('weirling', 5) })).toBeUndefined();
    expect(peacefulPilot(session, site, { ...meeting, wild: createCreature('canoodle', 6) })).toBeUndefined();
    expect(peacefulPilot(session, { ...site, habitat: { ...site.habitat, haunt: 'villageEdge' } }, meeting)).toBeUndefined();
    session.map = 'tallow';
    expect(peacefulPilot(session, site, meeting)).toBeUndefined();
    session.map = 'village';
    for (const roster of [session.party, session.lodge]) {
      roster.push(meeting.wild);
      expect(peacefulPilot(session, site, meeting)).toBeUndefined();
      roster.pop();
    }
    session.away = meeting.wild;
    expect(peacefulPilot(session, site, meeting)).toBeUndefined();
  });

  it('respects refusal at every stage, including the second wetland decision', () => {
    const { session, site, meeting } = encounter('canoodle');
    const start = beginPeaceful(session, 'canoodle');
    for (const state of [approach(start, 1), approach(approach(start, 0), 0)]) {
      expect(state.status).toBe('refused');
      expect(approach(state, 2)).toEqual(state);
      const before = structuredClone(session);
      const rng = vi.fn(() => 0);
      expect(offerPeaceful(session, site, meeting, state, 'rest', 'gold', rng).kind).toBe('unavailable');
      expect(session).toEqual(before);
      expect(rng).not.toHaveBeenCalled();
    }
  });

  it('requires paper, never rolls for a wrong promise, and a correct one can be refused', () => {
    const { session, site, meeting } = encounter('thatchling');
    const trust = ready(session, 'thatchling');
    session.vows.plain = 1;
    const rng = vi.fn(() => 0);
    expect(offerPeaceful(session, site, meeting, trust, 'rest', 'plain', rng).kind).toBe('unavailable');
    expect(session.vows.plain).toBe(1);
    expect(offerPeaceful(session, site, meeting, trust, 'meal', 'solemn', rng).kind).toBe('refused');
    expect(session.vows.solemn).toBe(1);
    expect(offerPeaceful(session, site, meeting, trust, 'rest', 'gold', rng).kind).toBe('unavailable');
    expect(session.vows.gold).toBe(1);
    expect(rng).not.toHaveBeenCalled();
    // A separate encounter, after enough walking.
    session.stepsSinceBattle = 10;
    const second = ready(session, 'thatchling');
    expect(offerPeaceful(session, site, meeting, second, 'rest', 'gold', () => 0.99).kind).toBe('refused');
    expect(session.vows.gold).toBe(0);
    expect(session.met).not.toContain('thatchling');
  });

  it('preserves scarcity, hidden gifts and the reserved party slot', () => {
    const { session, site, meeting } = encounter('peatchick');
    session.flags.catLeft = true;
    session.flags.catAsked = false;
    while (session.party.length < placesIn(session.flags)) session.party.push(createCreature('turnibble', 3));
    meeting.wild.gifts = Object.fromEntries(Object.keys(evenGifts()).map((stat) => [stat, 112])) as typeof meeting.wild.gifts;
    const trust = ready(session, 'peatchick');
    expect(offerPeaceful(session, site, meeting, trust, 'rest', 'gold', () => 0)).toEqual({ kind: 'joined', creature: meeting.wild, lodged: true });
    expect(session.party).toHaveLength(placesIn(session.flags));
    expect(session.lodge.at(-1)?.gifts).toEqual(meeting.wild.gifts);
    expect(PAPER.map(paperCost)).toEqual([2, 1, 1]);
    expect(PAPER.map((kind) => Math.round(100 * peacefulOdds(kind)))).toEqual([40, 60, 85]);
  });

  it('uses the existing sign rolls with no new rarity or legendary roll, and survives old-save migration', () => {
    for (const pilot of Object.keys(PILOTS) as Pilot[]) {
      const { session, site } = encounter(pilot);
      const field = crowded(session, session.map);
      const meeting = wildlifeMeetingAt(session, field, site.cell, NO_MODIFIERS, () => 0.05)!;
      expect(meeting.wild.species).toBe(pilot);
      expect(peacefulPilot(session, site, meeting)).toBe(pilot);
      const old = { ...session, version: 21 };
      const loaded = migrate(old)!;
      expect(peacefulPilot(loaded, site, meeting)).toBe(pilot);
      beginPeaceful(loaded, pilot);
      const restored = migrate(JSON.parse(JSON.stringify(loaded)))!;
      expect(restored.stepsSinceBattle).toBe(0);
      expect(restored.seen).toContain(pilot);
      expect(restored.missedLegendary).toBe(session.missedLegendary);
    }
  });
});
