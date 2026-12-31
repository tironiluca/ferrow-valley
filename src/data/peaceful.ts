import { placesIn } from '../core/team.ts';
import type { Creature, VowKind, Want } from '../core/types.ts';
import type { Rng } from '../core/rng.ts';
import { meet, see, type Session } from '../state.ts';
import { VOWS } from './creatures.ts';
import type { WildlifeSite } from './map.ts';
import type { WildMeeting } from './wildEncounters.ts';

/** Only the first recruitment of these common native species can become a peaceful invitation.
 * The already rolled creature (including its unseen gifts and want) is never replaced. */
export const PILOTS = {
  thatchling: { map: 'village', haunt: 'villageEdge', max: 4, answers: [1] },
  canoodle: { map: 'village', haunt: 'villageBank', max: 5, answers: [0, 2] },
  peatchick: { map: 'commons', haunt: 'commonsEdge', max: 5, answers: [2] },
} as const;
export type Pilot = keyof typeof PILOTS;
export type Approach = { pilot: Pilot; step: number; status: 'approaching' | 'ready' | 'refused' | 'spent' };
export const PAPER = ['plain', 'solemn', 'gold'] as const;

export function peacefulPilot(session: Session, site: WildlifeSite, meeting: WildMeeting): Pilot | undefined {
  const { wild, foe } = meeting;
  const pilot = wild.species as Pilot;
  const design = Object.hasOwn(PILOTS, pilot) ? PILOTS[pilot] : undefined;
  if (!design || !session.flags.millRunning || session.unseen > 0 || foe !== 'calm' ||
      session.map !== design.map || site.habitat.haunt !== design.haunt || wild.level > design.max ||
      session.met.includes(wild.species) || [...session.party, ...session.lodge, session.away].some((c) => c?.species === wild.species)) return undefined;
  return pilot;
}

/** Observing is an encounter, even if nobody joins. Commit before presenting choices so reloading
 * cannot reroll the same sign without walking. Does not advance the legendary hunt. */
export function beginPeaceful(session: Session, pilot: Pilot): Approach {
  see(session, pilot);
  session.stepsSinceBattle = 0;
  return { pilot, step: 0, status: 'approaching' };
}

export function approach(previous: Approach, choice: number): Approach {
  if (previous.status !== 'approaching') return previous;
  const { pilot, step } = previous;
  const answers: readonly number[] = PILOTS[pilot].answers;
  if (choice !== answers[step]) return { ...previous, status: 'refused' };
  return { pilot, step: step + 1, status: step + 1 === answers.length ? 'ready' : 'approaching' };
}

/** No Glory, damage, or combat skill modifiers. Two plain sheets pay for the careful written
 * promise; better paper keeps its usual persuasion advantage. No promise is a guarantee. */
export const paperCost = (kind: VowKind): number => kind === 'plain' ? 2 : 1;
export const peacefulOdds = (kind: VowKind): number => Math.min(0.85, 0.4 * VOWS[kind].rate);

export type PeacefulResult = { kind: 'unavailable' | 'refused' } | { kind: 'joined'; creature: Creature; lodged: boolean };

/** A single written offer ends the meeting. Wrong promises never override consent; even
 * the correct one may be refused. Grant only the normal first-species point, not a victory. */
export function offerPeaceful(session: Session, site: WildlifeSite, meeting: WildMeeting, trust: Approach, want: Want, paper: VowKind, rng: Rng): PeacefulResult {
  const pilot = peacefulPilot(session, site, meeting);
  if (!pilot || pilot !== trust.pilot || trust.status !== 'ready' || trust.step !== PILOTS[pilot].answers.length ||
      session.vows[paper] < paperCost(paper)) return { kind: 'unavailable' };
  trust.status = 'spent'; // This encounter cannot be offered a second vow.
  session.vows[paper] -= paperCost(paper);
  if (want !== meeting.wild.want || rng() >= peacefulOdds(paper)) return { kind: 'refused' };
  const creature = meeting.wild;
  const lodged = session.party.length >= placesIn(session.flags);
  (lodged ? session.lodge : session.party).push(creature);
  meet(session, creature.species);
  session.skills.points += 1;
  return { kind: 'joined', creature, lodged };
}
