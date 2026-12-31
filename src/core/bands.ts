import { rankOf, SLOTS, type SkillId } from '../data/skills.ts';
import type { Session } from '../state.ts';
import { insists, placesIn } from './team.ts';
import type { Creature, SpeciesId } from './types.ts';

/*
 * Parties you have written down, so that you can call them back together. A band only says who: the creatures themselves stay where they are,
 * and nobody is ever stored twice. What becomes of them in the meantime is up to them, so every band is checked again before anybody packs.
 */

/** `badge` is how you know it again, however big it has grown. `species` is for when it isn't there any more, and only its name is left. */
export interface Member {
  badge: number;
  species: SpeciesId;
}
export interface Band {
  name: string;
  /** Whoever goes first is first. */
  members: Member[];
  skills: SkillId[];
}
export const MOST_BANDS = 6;
/** As long as the box you write it in. */
export const LONGEST_NAME = 24;

type Roster = Pick<Session, 'party' | 'lodge' | 'away'>;
type Company = Roster & Pick<Session, 'bands' | 'skills' | 'flags'>;

/** Writes down who is with you now, and what you know how to do. Over an older band, or at the end of the list. */
export function keepBand(session: Company, name: string, at = session.bands.length): void {
  if (at >= MOST_BANDS || session.party.length === 0) return;
  // Badges that are only left in a band count as well. Otherwise somebody new would get one, and be taken for whoever has gone.
  const taken = [...session.party, ...session.lodge, ...(session.away ? [session.away] : []), ...session.bands.flatMap(({ members }) => members)].map(({ badge }) => badge ?? 0);
  let next = Math.max(0, ...taken) + 1;
  session.party = session.party.map((creature) => (creature.badge ? creature : { ...creature, badge: next++ }));
  const band: Band = { name, members: session.party.map(({ badge, species }) => ({ badge: badge!, species })), skills: [...session.skills.equipped] };
  session.bands = at < session.bands.length ? session.bands.map((old, i) => (i === at ? band : old)) : [...session.bands, band];
}

/** Why somebody in a band isn't coming: gone for good, asleep somewhere else, or no place left. */
export type Absence = 'left' | 'away' | 'noPlace';

/** What would happen. Nothing has, yet. */
export interface Plan {
  party: Creature[];
  lodge: Creature[];
  away: Creature | null;
  skills: SkillId[];
  missing: { species: SpeciesId; why: Absence }[];
  /** Not in the band, and comes along anyway. */
  insisting: Creature[];
  /** Goes back to a drawer, and whether it comes out again is its own decision. */
  toDrawer: boolean;
  /** Then nobody goes anywhere: none of them is left, or none of them can stand. */
  problem?: 'gone' | 'tired';
}

/** The same rules as when you swap them one by one: how many places there are, who never stays behind, and that somebody has to be on their feet. */
export function planFor(band: Band, session: Company): Plan {
  const { party, lodge, away, flags } = session;
  const here = [...party, ...lodge];
  const missing: Plan['missing'] = [];
  const asked: Creature[] = [];
  for (const { badge, species } of band.members) {
    const creature = here.find((c) => c.badge === badge);
    if (!creature) missing.push({ species, why: away?.badge === badge ? 'away' : 'left' });
    else if (!asked.includes(creature)) asked.push(creature);
  }
  const musts = party.filter((c) => insists(c, flags));
  const others = asked.filter((c) => !musts.includes(c));
  const coming = others.slice(0, Math.max(0, placesIn(flags) - musts.length));
  missing.push(...others.slice(coming.length).map(({ species }) => ({ species, why: 'noPlace' as const })));
  const insisting = musts.filter((c) => !asked.includes(c));
  const next = [...asked.filter((c) => musts.includes(c) || coming.includes(c)), ...insisting];
  const staying = party.filter((c) => !next.includes(c));
  const drawer = staying.find(({ species }) => species === 'lancelynx');
  const learned = [...new Set(band.skills)].filter((id) => rankOf(session.skills, id) > 0).slice(0, SLOTS);
  return {
    party: next,
    lodge: [...lodge.filter((c) => !next.includes(c)), ...staying.filter((c) => c !== drawer)],
    away: drawer ?? away,
    // From before there were any: then it has nothing to say about them.
    skills: learned.length > 0 ? learned : session.skills.equipped,
    missing,
    insisting,
    toDrawer: !!drawer,
    ...(asked.length === 0 ? { problem: 'gone' as const } : !next.some(({ hp }) => hp > 0) ? { problem: 'tired' as const } : {}),
  };
}

/** False if they can't, and then nothing has changed. */
export function callBand(session: Company, band: Band): boolean {
  const { party, lodge, away, skills, problem } = planFor(band, session);
  if (problem) return false;
  Object.assign(session, { party, lodge, away, skills: { ...session.skills, equipped: skills } });
  return true;
}

/** They are already walking next to you, in that order and with those skills. */
export function isTogether(band: Band, { party, skills }: Pick<Session, 'party' | 'skills'>): boolean {
  const same = (a: readonly unknown[], b: readonly unknown[]): boolean => a.length === b.length && a.every((each, i) => each === b[i]);
  return same(band.members.map(({ badge }) => badge), party.map(({ badge }) => badge)) && (band.skills.length === 0 || same([...band.skills].sort(), [...skills.equipped].sort()));
}
