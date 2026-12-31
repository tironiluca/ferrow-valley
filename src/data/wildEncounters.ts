import type { FoeStyle } from '../core/battle.ts';
import { favourRare, rollEncounter, rollWild } from '../core/encounter.ts';
import type { Field, Ground } from '../core/field.ts';
import { createCreature } from '../core/formulas.ts';
import { COMMON, rollGifts } from '../core/gifts.ts';
import type { Modifiers } from '../core/modifiers.ts';
import { seasoned } from '../core/practice.ts';
import { pick, type Rng } from '../core/rng.ts';
import { partyReadiness } from '../core/team.ts';
import { WANTS, type Creature } from '../core/types.ts';
import { directionTo, same, type Cell } from '../core/world.ts';
import { legendJoined, type Session } from '../state.ts';
import { habitatAt, LEGENDARY, LEGENDARY_TALENT, MAPS, wildlifeSites, type Habitat, type WildlifeSite } from './map.ts';
import { treasureAt } from './treasures.ts';
import { wildLimit } from './story.ts';

type EncounterState = Pick<Session, 'map' | 'lamps' | 'flags' | 'party' | 'met' | 'missedLegendary' | 'stepsSinceBattle'>;
export interface WildMeeting {
  wild: Creature;
  foe: Extract<FoeStyle, 'calm' | 'saving'>;
  /** The scene commits this only when an encounter is going ahead. */
  missedLegendary: number;
}

/** Assemble a wild opponent from a habitat, without changing the saved session or depending on the scene. */
export function prepareWildMeeting(session: EncounterState, habitat: Habitat, modifiers: Modifiers, rng: Rng, source: 'random' | 'sign' = 'random'): WildMeeting {
  const joined = legendJoined(session);
  const hunting = source === 'random' && !habitat.saving && session.flags.millRunning && !joined;
  const hunt = hunting ? { ...LEGENDARY, missed: session.missedLegendary } : undefined;
  const rows = joined ? favourRare(habitat.rows, modifiers.legendaryRate) : habitat.rows;
  const { keepsUp } = MAPS[session.map];
  const ready = partyReadiness(session.party);
  const { species, level } = rollWild(rows, hunt, modifiers, rng, keepsUp ? { ready, upTo: Math.min(keepsUp, wildLimit(session)) } : undefined);
  const missedLegendary = hunting ? (species === LEGENDARY.species ? 0 : session.missedLegendary + 1) : session.missedLegendary;
  const gifts = rollGifts(rng, species === LEGENDARY.species ? LEGENDARY_TALENT : COMMON + modifiers.talent);
  return {
    wild: seasoned(createCreature(species, level, pick(WANTS, rng), gifts), rng),
    foe: habitat.saving ? 'saving' : 'calm',
    missedLegendary,
  };
}

/** For a step after the scene has handled treasures, puzzles and story events. Nobody ambushes you on water or while hidden. */
export function wildMeetingAt(session: EncounterState, { cell, ground, hidden }: { cell: Cell; ground: Ground; hidden: boolean }, modifiers: Modifiers, rng: Rng): WildMeeting | undefined {
  if (hidden || ground !== 'land') return undefined;
  const habitat = habitatAt(session.map, cell, session.lamps, session.flags);
  if (!habitat || !rollEncounter(session.stepsSinceBattle, modifiers, rng)) return undefined;
  return prepareWildMeeting(session, habitat, modifiers, rng);
}

/** A deliberate encounter is predictable, so it takes longer to find another one than the random grace period. */
export const SIGN_SEARCH_STEPS = 10;

/** Keep signs away from occupied or changed ground, even if a future map edit places something on their coordinates. */
export function visibleWildlife(session: Pick<Session, 'map' | 'flags' | 'lamps' | 'found'>, field: Field): readonly WildlifeSite[] {
  const { map, flags, lamps } = session;
  return wildlifeSites(map, flags, lamps).filter(({ cell }) =>
    field.ground(cell) === 'land' && field.isFree(cell) && !field.thing(cell) && !treasureAt(map, cell, session));
}

type SearchState = Pick<Session, 'map' | 'flags' | 'lamps' | 'found' | 'cell' | 'unseen' | 'stepsSinceBattle'>;
export type WildlifeSearch = { kind: 'ready'; site: WildlifeSite } | { kind: 'quiet' | 'hidden' | 'unavailable' };

/** A sign is optional, requires solid adjacent ground, and respects the cap and the shared post-battle step counter. */
export function wildlifeSearch(session: SearchState, field: Field, target: Cell): WildlifeSearch {
  const { cell, unseen, stepsSinceBattle } = session;
  if (field.ground(cell) !== 'land' || (!same(cell, target) && !directionTo(cell, target))) return { kind: 'unavailable' };
  const site = visibleWildlife(session, field).find(({ cell }) => same(cell, target));
  if (!site) return { kind: 'unavailable' };
  if (unseen > 0) return { kind: 'hidden' };
  if (stepsSinceBattle < SIGN_SEARCH_STEPS) return { kind: 'quiet' };
  return { kind: 'ready', site };
}

/** No RNG or pity changes until the player has explicitly chosen to search an eligible sign. */
export function wildlifeMeetingAt(session: Session, field: Field, target: Cell, modifiers: Modifiers, rng: Rng): WildMeeting | undefined {
  const search = wildlifeSearch(session, field, target);
  return search.kind === 'ready' ? prepareWildMeeting(session, search.site.habitat, modifiers, rng, 'sign') : undefined;
}
