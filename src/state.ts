import { createCreature } from './core/formulas.ts';
import type { View } from './core/projection.ts';
import type { Creature } from './core/types.ts';
import type { Cell } from './core/world.ts';
import { START, type MapId } from './data/map.ts';
import type { SkillBook } from './data/skills.ts';
import type { Flag } from './data/story.ts';

/** Everything that must survive closing the tab. Plain JSON, no class instances. */
export interface Session {
  version: 2;
  party: Creature[];
  flags: Record<Flag, boolean>;
  map: MapId;
  cell: Cell;
  view: View;
  stepsSinceBattle: number;
  skills: SkillBook;
  /** Encounters since the legendary became possible, without meeting her. */
  missedLegendary: number;
}

const KEY = 'ferrow-valley.save';

export function newSession(): Session {
  return {
    version: 2,
    party: [createCreature('parcelot', 5)],
    flags: {
      introSeen: false, steppedOut: false, tookCart: false, metOdda: false, millRunning: false,
      gateOpen: false, chapterDone: false, boostExplained: false,
    },
    map: START.map,
    cell: { ...START.cell },
    view: 'topdown',
    stepsSinceBattle: 0,
    skills: { points: 1, learned: [], equipped: [] },
    missedLegendary: 0,
  };
}

/** Brings an older save up to date, like a database migration. Returns undefined if it is not a save at all. */
export function migrate(saved: unknown): Session | undefined {
  if (typeof saved !== 'object' || saved === null || !('version' in saved)) return undefined;
  if (saved.version === 2) return saved as Session;
  if (saved.version !== 1) return undefined;
  // Version 1 had only the village, and no handbook to collect.
  const old = saved as unknown as Omit<Session, 'version' | 'map'>;
  const flags = { ...newSession().flags, ...old.flags, steppedOut: true };
  return { ...newSession(), ...old, version: 2, map: 'village', flags: { ...flags, metOdda: flags.metOdda || flags.millRunning } };
}

/** Storage can be missing or blocked (private windows, embedded frames). The game must run without it. */
export function loadSession(): Session {
  try {
    return migrate(JSON.parse(localStorage.getItem(KEY) ?? 'null')) ?? newSession();
  } catch {
    // Unreadable save, or no storage: start again.
    return newSession();
  }
}

export function saveSession(session: Session): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    // Playing without saves is better than not playing.
  }
}
