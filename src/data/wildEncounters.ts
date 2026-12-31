import type { FoeStyle } from '../core/battle.ts';
import { favourRare, rollEncounter, rollWild } from '../core/encounter.ts';
import type { Ground } from '../core/field.ts';
import { createCreature } from '../core/formulas.ts';
import { COMMON, rollGifts } from '../core/gifts.ts';
import type { Modifiers } from '../core/modifiers.ts';
import { seasoned } from '../core/practice.ts';
import { pick, type Rng } from '../core/rng.ts';
import { partyReadiness } from '../core/team.ts';
import { WANTS, type Creature } from '../core/types.ts';
import type { Cell } from '../core/world.ts';
import { legendJoined, type Session } from '../state.ts';
import { habitatAt, LEGENDARY, LEGENDARY_TALENT, MAPS, type Habitat } from './map.ts';
import { wildLimit } from './story.ts';

type EncounterState = Pick<Session, 'map' | 'lamps' | 'flags' | 'party' | 'met' | 'missedLegendary' | 'stepsSinceBattle'>;
export interface WildMeeting {
  wild: Creature;
  foe: Extract<FoeStyle, 'calm' | 'saving'>;
  /** The scene commits this only when an encounter is going ahead. */
  missedLegendary: number;
}

/** Assemble a wild opponent from a habitat, without changing the saved session or depending on the scene. */
export function prepareWildMeeting(session: EncounterState, habitat: Habitat, modifiers: Modifiers, rng: Rng): WildMeeting {
  const joined = legendJoined(session);
  const hunting = !habitat.saving && session.flags.millRunning && !joined;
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
