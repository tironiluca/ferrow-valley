import type { ManeuverId } from '../core/maneuvers.ts';
import type { Fighter, KeeperId, Prize } from './challengers.ts';

/*
 * Three keepers have thought about it since you beat them. Their second duel isn't about who hits harder: it has a rule of its own, and
 * they tell you what it is. Nobody has to do any of these, and nothing in the story knows about them.
 *
 * An experiment, for as long as nobody has played them who didn't write them. See docs/TACTICAL_CHALLENGES.md.
 */
export interface Rematch {
  maneuver: ManeuverId;
  /** Four levels below the laurel, and that is the least they bring. After that they are exactly as strong as you: see rematchTeam() in core/team.ts. */
  team: readonly Fighter[];
  /** For the first win. After that it is practice, like with everybody else. */
  prize: Prize;
}

/** As many as they bring, and as many as you may. */
export const THREE = 3;

export const REMATCHES = {
  /** Smoke, ink, and a book that knows everything about everybody else. */
  sphinx: {
    maneuver: 'riddle',
    team: [{ species: 'smokestoat', level: 16 }, { species: 'calamarchive', level: 16 }, { species: 'owlmanac', level: 16 }],
    prize: { points: 2, nails: 30, vows: { solemn: 2 }, items: { fig: 1 } },
  },
  /** Everybody here has two sides, and shows you one of them. */
  labyrinth: {
    maneuver: 'guard',
    team: [{ species: 'crabarossa', level: 28 }, { species: 'tarantuloom', level: 28 }, { species: 'grandfeather', level: 28 }],
    prize: { points: 2, nails: 45, vows: { gold: 1 }, items: { sandal: 1 } },
  },
  /** Two with horns, and one that has a timetable. */
  cyclops: {
    maneuver: 'charge',
    team: [{ species: 'moosoleum', level: 46 }, { species: 'moletorway', level: 46 }, { species: 'ibexplosion', level: 46 }],
    prize: { points: 2, nails: 60, vows: { gold: 1 }, items: { aegis: 1 } },
  },
} as const satisfies Partial<Record<KeeperId, Rematch>>;

export type RematchId = keyof typeof REMATCHES;
export const REMATCH_IDS = Object.keys(REMATCHES) as RematchId[];
export const rematch = (id: RematchId): Rematch => REMATCHES[id];
export const hasRematch = (id: string): id is RematchId => id in REMATCHES;

/** Raised when you win one. */
export type Bested = `bested${Capitalize<RematchId>}`;
export const bested = (id: RematchId): Bested => `bested${id[0]!.toUpperCase()}${id.slice(1)}` as Bested;
