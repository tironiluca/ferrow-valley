import { createCreature, untrained } from './core/formulas.ts';
import type { View } from './core/projection.ts';
import type { Creature, ItemId, SpeciesId, VowKind } from './core/types.ts';
import type { Cell } from './core/world.ts';
import { SAFE_SPOT, START, type MapId, type Place } from './data/map.ts';
import type { SkillBook } from './data/skills.ts';
import { FLAGS, type Flag } from './data/story.ts';
import { bestLanguage, setLanguage, type Language } from './text/index.ts';

/** Everything that must survive closing the tab. Plain JSON, no class instances. */
export interface Session {
  version: 6;
  /** Up to PARTY_LIMIT creatures (src/core/team.ts). The rest live in the lodge. */
  party: Creature[];
  lodge: Creature[];
  vows: Record<VowKind, number>;
  items: Record<ItemId, number>;
  /** For the Roll of Honour. */
  seen: SpeciesId[];
  met: SpeciesId[];
  flags: Record<Flag, boolean>;
  map: MapId;
  cell: Cell;
  /** Where you wake up if you lose. */
  rest: Place;
  /** Lamps you have lit, see lampId(). */
  lamps: string[];
  view: View;
  stepsSinceBattle: number;
  skills: SkillBook;
  /** Encounters since the legendary became possible, without meeting her. */
  missedLegendary: number;
}

const KEY = 'ferrow-valley.save';
/** Not part of the save: a new game shouldn't change your language. */
const LANGUAGE_KEY = 'ferrow-valley.language';

export function newSession(): Session {
  return {
    version: 6,
    party: [createCreature('lancelynx', 5)],
    lodge: [],
    vows: { plain: 5, solemn: 0, gold: 0 },
    items: { tea: 2, salts: 0, biscuit: 1, trumpet: 0 },
    seen: ['lancelynx'],
    met: ['lancelynx'],
    flags: Object.fromEntries(FLAGS.map((flag) => [flag, false])) as Record<Flag, boolean>,
    map: START.map,
    cell: { ...START.cell },
    rest: { map: 'village', cell: { ...SAFE_SPOT } },
    lamps: [],
    view: 'topdown',
    stepsSinceBattle: 0,
    skills: { points: 1, ranks: {}, equipped: [] },
    missedLegendary: 0,
  };
}

type Save = Record<string, unknown> & { version: number };

/** One step per version, like database migrations. Never edit an old step: somebody's save depends on it. */
const MIGRATIONS: Record<number, (save: any) => Save> = {
  // Version 1 had only the village, and no handbook to collect.
  1: (save) => ({
    ...save,
    version: 2,
    map: 'village',
    flags: { ...save.flags, steppedOut: true, tookCart: false, metOdda: save.flags.metOdda || save.flags.millRunning },
  }),
  // Version 2 had no training, no letters and no address book, and everybody was in the party.
  2: (save) => {
    const creatures = (save.party as Creature[]).map((c) => ({ ...c, points: 0, training: { attack: 0, defence: 0, speed: 0 } }));
    const species = creatures.map((c) => c.species);
    return {
      ...save,
      version: 3,
      // A party was four back then. The limit is a number written out here, because this step must keep doing what it did.
      party: creatures.slice(0, 4),
      lodge: creatures.slice(4),
      letters: { plain: 8, express: 1, gold: save.flags.millRunning ? 1 : 0 },
      seen: species,
      met: species,
      flags: { ...save.flags, parcelotRefused: false },
    };
  },
  // Version 3 ended at the north gate.
  3: (save) => ({
    ...save,
    version: 4,
    rest: { map: 'village', cell: { x: 8, y: 11 } },
    lamps: [],
    flags: {
      ...save.flags,
      roadSeen: false, savingExplained: false, lampExplained: false, inTallow: false, metJosper: false, metTobin: false,
      beatTobin: false, sootkitAsked: false, sootkitLeft: false, lampsThanked: false, orderRead: false, chapterTwoDone: false,
    },
  }),
  // Until version 4 you were a courier, and your cat was called Parcelot. Same story, other words: like renaming columns.
  4: ({ letters, ...save }) => {
    const { parcelotRefused, ...flags } = save.flags;
    const renamed = (id: string) => (id === 'parcelot' ? 'lancelynx' : id);
    const renameAll = (creatures: Creature[]) => creatures.map((c) => ({ ...c, species: renamed(c.species) }));
    return {
      ...save,
      version: 5,
      party: renameAll(save.party),
      lodge: renameAll(save.lodge),
      seen: save.seen.map(renamed),
      met: save.met.map(renamed),
      vows: { plain: letters.plain, solemn: letters.express, gold: letters.gold },
      map: save.map === 'postOffice' ? 'guild' : save.map,
      flags: { ...flags, lancelynxRefused: parcelotRefused },
    };
  },
  // Until version 5 there were three stats to train, and now there are seven. Attack became two different things, so nobody can
  // say which one you meant. Everybody gets their points back and chooses again.
  5: (save) => {
    const refund = (creatures: (Omit<Creature, 'training'> & { training: Record<string, number> })[]) =>
      creatures.map((c) => ({ ...c, points: c.points + Object.values(c.training).reduce((sum, n) => sum + n, 0), training: untrained() }));
    // Skills had one rank, and now most have three. Everybody keeps what theirs could do, so nobody wakes up weaker.
    const worth: Record<string, number> = { softShoes: 2, loudWhistle: 2, steadyHand: 3, silverTongue: 2, smallTalk: 2, earlyBird: 1, nightSchool: 2, oldStories: 2 };
    const { learned, ...skills } = save.skills as { learned: string[]; points: number; equipped: string[] };
    return {
      ...save,
      version: 6,
      party: refund(save.party),
      lodge: refund(save.lodge),
      flags: { ...save.flags, statsExplained: false, furtherSeen: false },
      skills: { ...skills, ranks: Object.fromEntries(learned.map((id) => [id, worth[id]!])) },
      items: { tea: 3, salts: 1, biscuit: 2, trumpet: 1 },
    };
  },
};

/** Returns undefined if it is not a save, or comes from a newer version of the game. */
export function migrate(saved: unknown): Session | undefined {
  if (typeof saved !== 'object' || saved === null || !('version' in saved)) return undefined;
  let save = saved as Save;
  const current = newSession().version;
  while (save.version !== current) {
    const next = MIGRATIONS[save.version];
    if (!next) return undefined;
    save = next(save);
  }
  return save as unknown as Session;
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

/** A link such as "?lang=it" first, then your own choice, then what the browser asks for. */
export function loadLanguage(): void {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(LANGUAGE_KEY);
  } catch {
    // No storage: the browser's language is a good guess.
  }
  apply(bestLanguage([new URLSearchParams(location.search).get('lang'), saved, ...navigator.languages]));
}

export function saveLanguage(language: Language): void {
  apply(language);
  try {
    localStorage.setItem(LANGUAGE_KEY, language);
  } catch {
    // It still changes now, it just won't be remembered.
  }
}

function apply(language: Language): void {
  setLanguage(language);
  // Screen readers choose their voice by this.
  document.documentElement.lang = language;
}
