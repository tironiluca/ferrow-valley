import type { Band } from './core/bands.ts';
import { createCreature } from './core/formulas.ts';
import { practise, untrained } from './core/practice.ts';
import { freshBoard, type Board } from './core/field.ts';
import { firstMoves } from './core/moves.ts';
import { evenGifts, type Grade } from './core/gifts.ts';
import type { View } from './core/projection.ts';
import { seededRng } from './core/rng.ts';
import type { Creature, Gifts, ItemId, SpeciesId, Training, VowKind } from './core/types.ts';
import type { Cell } from './core/world.ts';
import { nothing } from './data/items.ts';
import { LEGENDARY, SAFE_SPOT, START, type MapId, type Place } from './data/map.ts';
import type { Visits } from './data/secrets.ts';
import type { SkillBook } from './data/skills.ts';
import type { Outfit } from './data/smithy.ts';
import { nobodyAsked, type Shed } from './data/slipway.ts';
import { FLAGS, type Flag } from './data/story.ts';
import type { Works } from './data/works.ts';
import { bestLanguage, setLanguage, type Language } from './text/index.ts';

/** Everything that must survive closing the tab. Plain JSON, no class instances. */
export interface Session {
  version: 26;
  /** Up to placesIn() creatures (src/core/team.ts). The rest live in the lodge. */
  party: Creature[];
  lodge: Creature[];
  /** Lancelynx, while it is somewhere else. It keeps everything it has learned. */
  away: Creature | null;
  /** Parties you have written down, see core/bands.ts. */
  bands: Band[];
  /** The lowest grade you want. Below it, the game asks whether somebody should stay. */
  wanted: Grade;
  vows: Record<VowKind, number>;
  items: Record<ItemId, number>;
  /** What the smith takes. */
  nails: number;
  /** What the smith has improved. */
  gear: Outfit;
  /** For the Roll of Honour. */
  seen: SpeciesId[];
  met: SpeciesId[];
  flags: Record<Flag, boolean>;
  map: MapId;
  /** Everywhere you have been, for the atlas. */
  visited: MapId[];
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
  /** What you have dug up and picked up, see treasureId(). */
  found: string[];
  /** How many more steps nobody notices you. */
  unseen: number;
  /** Thorns you have cut and holes you have filled for good, see placeId(). */
  opened: string[];
  /** What you have pushed around on this map. It rolls back when you leave. */
  board: Board;
  /** Where you came in. This is where you end up if you fall into the water. */
  entry: Cell;
  /** Who you have been to see, and how often. */
  visits: Visits;
  /** What only happens once, or once a year. */
  surprises: string[];
  /** Who has said what about a bolt. */
  shed: Shed;
  /** The odd jobs you have started, and how far you got. */
  works: Works;
}

/** Lucky and quick, and no talent for flattery. It adds up to exactly average, which nobody has told it. */
const CAT: Gifts = { hp: 100, attack: 96, defence: 96, spirit: 104, resolve: 100, speed: 106, luck: 108, charm: 90 };

const KEY = 'ferrow-valley.save';
/** Not part of the save: a new game shouldn't change your language. */
const LANGUAGE_KEY = 'ferrow-valley.language';

/** Somewhere else. Whatever you have been pushing around rolls back as soon as you aren't looking. */
export function goTo(session: Session, map: MapId, cell: Cell): void {
  session.map = map;
  if (!session.visited.includes(map)) session.visited.push(map);
  session.cell = { ...cell };
  session.entry = { ...cell };
  session.board = freshBoard();
}

export function newSession(): Session {
  return {
    version: 26,
    party: [createCreature('lancelynx', 5, 'company', CAT)],
    lodge: [],
    away: null,
    bands: [],
    wanted: 'F',
    vows: { plain: 5, solemn: 0, gold: 0 },
    items: { ...nothing(), tea: 2, biscuit: 1 },
    nails: 0,
    gear: {},
    seen: ['lancelynx'],
    met: ['lancelynx'],
    flags: Object.fromEntries(FLAGS.map((flag) => [flag, false])) as Record<Flag, boolean>,
    map: START.map,
    visited: [START.map],
    cell: { ...START.cell },
    rest: { map: 'village', cell: { ...SAFE_SPOT } },
    lamps: [],
    view: 'topdown',
    stepsSinceBattle: 0,
    skills: { points: 1, ranks: {}, equipped: [], wins: 0 },
    missedLegendary: 0,
    found: [],
    unseen: 0,
    opened: [],
    board: freshBoard(),
    entry: { ...START.cell },
    visits: {},
    surprises: [],
    shed: nobodyAsked(),
    works: {},
  };
}

/** Spotted is not the same as on your side. The Roll of Honour keeps both lists. */
export function see(session: Session, species: SpeciesId): void {
  if (!session.seen.includes(species)) session.seen.push(species);
}
/** The one in the tall grass. The hunt is over, and stays over, whatever becomes of her afterwards. */
export const legendJoined = ({ met }: Pick<Session, 'met'>): boolean => met.includes(LEGENDARY.species);
export function meet(session: Session, species: SpeciesId): void {
  see(session, species);
  if (!session.met.includes(species)) session.met.push(species);
}

type Save = Record<string, unknown> & { version: number };
/** Until version 7 you handed out training yourself, and some of it was still in your pocket. */
type Trainee = Creature & { points: number };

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
    const refund = (creatures: (Omit<Trainee, 'training'> & { training: Record<string, number> })[]) =>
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
  // Until version 6 everybody of a species was the same. Whoever has been with you since then gets between 100% and 110% of everything:
  // a new idea shouldn't make an old friend weaker. No dice here, so the same save always turns into the same save.
  // It is also when moves became a choice, and when twelve points in one stat became the most.
  6: (save) => {
    const gifted = (creatures: Trainee[]) =>
      creatures.map((c, i) => {
        const gifts = Object.fromEntries(Object.keys(evenGifts()).map((stat, k) => [stat, 100 + ((i * 5 + k * 7 + c.level * 3) % 11)])) as Gifts;
        const training = Object.fromEntries(Object.entries(c.training).map(([stat, n]) => [stat, Math.min(12, n)])) as Training;
        const back = Object.values(c.training).reduce((sum, n) => sum + Math.max(0, n - 12), 0);
        return { ...c, gifts, hp: Math.floor((c.hp * gifts.hp) / 100), training, points: c.points + back, moves: firstMoves(c.species, c.level), offered: [] };
      });
    return { ...save, version: 7, party: gifted(save.party), lodge: gifted(save.lodge), nails: 20, gear: {}, flags: { ...save.flags, metSmith: false } };
  },
  // Version 7 ended in the mud above Tallow, and Tobin was the only person who ever asked for a duel.
  // It was also the last one with training points. What you had already handed out stays where it is, and the rest is used up on the spot.
  7: (save) => {
    const later = [
      'highSeen', 'metTollwether', 'prophecyTold', 'laboursSeen', 'beatWilmot', 'beatOttoline', 'beatCorvin', 'beatGableback', 'beatBruinoche', 'beatLampyre',
      'beatScarecrew', 'beatWeirwolf', 'beatTollwether', 'beatOracle', 'beatSphinx', 'beatNorn', 'beatLabyrinth', 'beatLoki', 'beatCyclops',
      'beatRainbow', 'beatHeel', 'beatPandora', 'beatAtlas',
    ];
    const grown = (creatures: Trainee[], shelf: number) =>
      creatures.map(({ points, ...c }, i) => practise({ ...c, lessons: untrained() }, points, seededRng(c.level * 100 + shelf + i)).creature);
    return {
      ...save,
      version: 8,
      party: grown(save.party, 0),
      lodge: grown(save.lodge, 6),
      wanted: 'F',
      flags: { ...save.flags, ...Object.fromEntries(later.map((flag) => [flag, false])) },
    };
  },
  // Version 8 ended with a bell, and with Lancelynx still in every party.
  8: (save) => {
    const later = [
      'homeAgain', 'cellarOpen', 'josperTold', 'catLeft', 'snowSeen', 'pleasTaken', 'sealed', 'oddaAnswered', 'bramAnswered', 'pimAnswered',
      'tobinAnswered', 'adelaAnswered', 'damSeen', 'voted', 'oxboughAsked', 'damMended', 'catAsked', 'letterOpened',
    ];
    return { ...save, version: 9, away: null, flags: { ...save.flags, ...Object.fromEntries(later.map((flag) => [flag, false])) } };
  },
  // Version 9 had four things in the satchel, and nothing at all lying around.
  9: (save) => {
    const newer = ['nectar', 'stew', 'feather', 'porridge', 'aegis', 'net', 'bolt', 'apple', 'fig', 'spark', 'cap', 'sandal'];
    return { ...save, version: 10, items: { ...save.items, ...Object.fromEntries(newer.map((id) => [id, 0])) }, found: [], unseen: 0 };
  },
  // Until version 10 every way was open. Whoever has already been behind a lock finds it open, and nobody wakes up inside of a boulder,
  // or on the wrong side of a hedge. Levels stay as they are, however quickly somebody got them. That was our mistake and not theirs.
  10: (save) => {
    const { map, cell, flags } = save as { map: string; cell: Cell; flags: Record<string, boolean> };
    const nowBlocked: Record<string, Cell> = {
      'village:21,3': { x: 21, y: 4 }, 'village:20,17': { x: 20, y: 16 }, 'village:5,18': { x: 6, y: 17 }, 'village:6,18': { x: 6, y: 17 }, 'village:5,19': { x: 6, y: 17 }, 'village:6,19': { x: 6, y: 17 },
      'road:13,22': { x: 13, y: 21 }, 'road:15,13': { x: 15, y: 14 }, 'road:13,12': { x: 14, y: 12 }, 'tallow:13,8': { x: 13, y: 9 },
    };
    // One gap in it is open for whoever has been to the other side.
    const inTheHedge = map === 'commons' && (flags.furtherSeen ? cell.x === 2 && cell.y !== 8 : cell.x <= 2);
    const overTheRiver = map === 'highMeadow' && cell.x >= 19 && !flags.laboursSeen;
    const now = map === 'waterfall' ? { x: 1, y: 2 } : inTheHedge ? { x: 3, y: 8 } : overTheRiver ? { x: 10, y: 10 } : nowBlocked[`${map}:${cell.x},${cell.y}`] ?? cell;
    return {
      ...save,
      version: 11,
      cell: now,
      entry: now,
      opened: [...(flags.furtherSeen ? ['commons:2,8'] : []), ...(flags.inTallow ? ['road:13,12', 'road:15,13'] : [])],
      board: { moved: {}, filled: [], sunk: [] },
      skills: { ...save.skills, wins: 0 },
      flags: { ...flags, knowsKnot: false, knowsBoulder: false, knowsFerry: false, knowsLeap: false },
    };
  },
  // Until version 11 nobody explained vows. Whoever has made forty of them gets told as well: it was a player who asked.
  11: (save) => ({ ...save, version: 12, flags: { ...save.flags, vowsExplained: false } }),
  // Until version 12 there was one legend, and she was in the grass.
  12: (save) => {
    const beasts = ['Fafnirvana', 'Krakendelabra', 'Ragnarook'].flatMap((name) => [[`heard${name}`, false], [`joined${name}`, false]]);
    return { ...save, version: 13, flags: { ...save.flags, ...Object.fromEntries(beasts) } };
  },
  // Until version 13 nobody learned anything from anybody. The slate starts clean, and whoever has leaps to make up for can begin with the next fight.
  13: (save) => {
    const schooled = (creature: Creature): Creature => ({ ...creature, lessons: untrained() });
    const away = save.away as Creature | null;
    return { ...save, version: 14, party: save.party.map(schooled), lodge: save.lodge.map(schooled), away: away && schooled(away) };
  },
  // Until version 14 the only way to a better grade was a spark, and that was always one grade.
  14: (save) => ({ ...save, version: 15, items: { ...save.items, candle: 0, lantern: 0 } }),
  // Until version 15 the pyramid was only good for looking at, and legends had no questions. Whoever has already said yes doesn't get asked.
  15: (save) => {
    const { flags } = save;
    const beasts = ['Fafnirvana', 'Itzamnesia', 'Krakendelabra', 'Ragnarook'].flatMap((name) => [[`solved${name}`, !!flags[`joined${name}`]]]);
    const later = ['lordsGreeted', 'darkCrossed', 'jaguarFed', 'roofSeen', 'beatJaguar', 'heardItzamnesia', 'joinedItzamnesia'].map((flag) => [flag, false]);
    return { ...save, version: 16, flags: { ...flags, ...Object.fromEntries([...later, ...beasts]) } };
  },
  // Until version 16 there was a meadow above Tallow, and now there is a mountain in front of it. Whoever is up there already doesn't have to
  // come back down: the rocks in the cave are out of the way as soon as you have seen the High Meadow. The rest of it is there to be found.
  16: (save) => ({ ...save, version: 17, flags: { ...save.flags, echoSeen: false, firstGlassDone: false, secondGlassDone: false, pebbleThrown: false, beatNarcissus: false } }),
  // Odda has the key out for everybody who has come home already. The cellar under the Guild stays open for whoever has been down there.
  17: (save) => ({ ...save, version: 18, flags: { ...save.flags, millAsked: !!save.flags?.homeAgain, hiccupsGone: false, millDrained: false, beatCharybdis: false } }),
  // Nobody has to go back over the ice to get to a dam that they have already mended.
  18: (save) => ({ ...save, version: 19, flags: { ...save.flags, gorgeSeen: false, gorgeCrossed: false, stepsFound: false } }),
  // Nobody has been counting until now.
  19: (save) => ({ ...save, version: 20, visits: {}, surprises: [], flags: { ...save.flags, befriendedStrawman: false, befriendedBarrel: false, befriendedEcho: false, befriendedSootkit: false, befriendedTollwether: false } }),
  // Until version 20 the story ended in a drawer, and south of the village there was nothing at all.
  20: (save) => {
    const later = [
      'repliesTaken', 'landingSeen', 'mayBoard', 'belowSeen', 'hillClimbed', 'topReached', 'firstWeave', 'secondWeave', 'loomWoven', 'letheCrossed', 'riverCrossed',
      'toldRoofer', 'toldCandle', 'toldWheel', 'toldPlayer', 'toldOx', 'wallPutDown', 'threeHeads', 'firstFlight', 'upAgain', 'lookedBack', 'yourMove', 'adelaKnows', 'wayDownDone',
      'heardCerberest', 'solvedCerberest', 'joinedCerberest',
    ];
    return { ...save, version: 21, flags: { ...save.flags, ...Object.fromEntries(later.map((flag) => [flag, false])) } };
  },
  // Until version 21 nobody wrote down where you had been. This only counts what something proves: a story that has happened there, or a lamp,
  // a treasure or some thorns. Whatever is missing is back on the sheet as soon as you walk in, and nothing is on it that you haven't seen.
  21: (save) => {
    const proof: Record<string, string[]> = {
      steppedOut: ['village'], furtherSeen: ['commons', 'further'], roadSeen: ['road'], inTallow: ['tallow'], metJosper: ['jospers'],
      echoSeen: ['echoCave'], firstGlassDone: ['firstGlass'], secondGlassDone: ['secondGlass'], highSeen: ['highMeadow'], laboursSeen: ['waterfall'],
      millDrained: ['mill'], josperTold: ['cellar'], gorgeSeen: ['gorge'], gorgeCrossed: ['icefall'], damSeen: ['dam'],
      lordsGreeted: ['lords'], darkCrossed: ['counting', 'darkHouse', 'jaguars'], roofSeen: ['roof'],
      landingSeen: ['landing'], belowSeen: ['asphodel'], hillClimbed: ['hill'], topReached: ['hilltop'], firstWeave: ['loom'],
      letheCrossed: ['lethe'], riverCrossed: ['farBank'], firstFlight: ['stairs'], upAgain: ['lastStairs'],
    };
    const things = [...(save.lamps ?? []), ...(save.found ?? []), ...(save.opened ?? [])].map((id: string) => id.split(':')[0]!);
    const visited = ['guild', ...Object.keys(proof).filter((flag) => save.flags?.[flag]).flatMap((flag) => proof[flag]!), ...things, save.map, save.rest.map];
    return { ...save, version: 22, visited: [...new Set(visited)] };
  },
  // Until version 22 you had to remember who goes well together.
  22: (save) => ({ ...save, version: 23, bands: [] }),
  // Until version 23 there was nothing over the bridge except for reeds. It doesn't matter how far you are: the knocking has been going since the mill started.
  23: (save) => {
    const noa = ['knockHeard', 'metNoa', 'boatSeen', 'nailsSeen', 'boltSeen', 'boltOut', 'frontUp', 'noaReady', 'boatOut', 'shedBuilds', 'shedOpens', 'hildAsked'];
    return { ...save, version: 24, shed: { no: [], yes: null }, flags: { ...save.flags, ...Object.fromEntries(noa.map((flag) => [flag, false])) } };
  },
  // Until version 24 a keeper only had one duel in them.
  24: (save) => ({ ...save, version: 25, flags: { ...save.flags, bestedSphinx: false, bestedLabyrinth: false, bestedCyclops: false } }),
  // Until version 25 a plea was over as soon as somebody had read it out. Whatever you are already past counts as done, or you would be standing
  // behind a door that has only just been built. Whatever is still ahead of you is new.
  25: (save) => {
    const { beatTollwether, homeAgain, adelaAnswered, damMended } = save.flags;
    const meadow = Object.fromEntries(['pathShown', 'halfFound', 'pageFound', 'pageShown'].map((flag) => [flag, !!beatTollwether || !!homeAgain]));
    const kept = Object.fromEntries(['wheelMended', 'gatePropped', 'verseFound', 'roofCleared'].map((flag) => [flag, !!adelaAnswered]));
    const wall = Object.fromEntries(['pagesLaid', 'waterRouted', 'hoovesDry', 'wallShored'].map((flag) => [flag, !!damMended]));
    return { ...save, version: 26, works: {}, flags: { ...save.flags, ...meadow, ...kept, ...wall } };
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

/** Exactly what is stored, so that whoever gets a copy of it sees what the game sees. */
export const asText = (session: Session): string => JSON.stringify(session);

export function saveSession(session: Session): void {
  try {
    localStorage.setItem(KEY, asText(session));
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

const PAD_KEY = 'ferrow-valley.pad';
/** The cross on the screen. It belongs to the thing in your hands and not to the saga, so it isn't in there. Until you choose: only where there are thumbs. */
export function wantsPad(): boolean {
  try {
    const saved = localStorage.getItem(PAD_KEY);
    if (saved) return saved === 'on';
  } catch {
    // Then the thumbs decide.
  }
  return matchMedia('(pointer: coarse)').matches;
}
export function savePad(wanted: boolean): void {
  try {
    localStorage.setItem(PAD_KEY, wanted ? 'on' : 'off');
  } catch {
    // As with the language: good until you close the page.
  }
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
