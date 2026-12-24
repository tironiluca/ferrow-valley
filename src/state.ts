import { createCreature } from './core/formulas.ts';
import type { View } from './core/projection.ts';
import type { Creature } from './core/types.ts';
import type { Cell } from './core/world.ts';
import { START } from './data/map.ts';
import type { SkillBook } from './data/skills.ts';
import type { Flag } from './data/story.ts';

/** Everything that must survive closing the tab. Plain JSON, no class instances. */
export interface Session {
  version: 1;
  party: Creature[];
  flags: Record<Flag, boolean>;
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
    version: 1,
    party: [createCreature('parcelot', 5)],
    flags: { introSeen: false, metOdda: false, millRunning: false, gateOpen: false, chapterDone: false, boostExplained: false },
    cell: { ...START },
    view: 'topdown',
    stepsSinceBattle: 0,
    skills: { points: 1, learned: [], equipped: [] },
    missedLegendary: 0,
  };
}

/** Storage can be missing or blocked (private windows, embedded frames). The game must run without it. */
export function loadSession(): Session {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Session | null;
    if (saved?.version === 1) return saved;
  } catch {
    // Unreadable save: start again.
  }
  return newSession();
}

export function saveSession(session: Session): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    // Playing without saves is better than not playing.
  }
}
