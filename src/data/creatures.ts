import type { Effect, ElementId, Move, MoveId, Species, SpeciesId, Stats, VowKind } from '../core/types.ts';

/*
 * This file is the "database" of the game. Everything here is meant to be edited.
 * It holds numbers, not words: descriptions are in src/text, one file per language.
 * After a change, run `npm run balance` to see what it did.
 */

// ---------------------------------------------------------------- moves

type Row = Omit<Move, 'id'>;
const move = (element: ElementId, by: Move['by'], power: number, accuracy: number, effect?: Effect): Row => ({ element, by, power, accuracy, ...(effect && { effect }) });

/** A trade, used in anger. The same move three times, a size bigger each time its owner grows. */
const trade = <A extends MoveId, B extends MoveId, C extends MoveId>(element: ElementId, by: Move['by'], small: A, grown: B, great: C) =>
  ({ [small]: move(element, by, 70, 0.95), [grown]: move(element, by, 84, 0.95), [great]: move(element, by, 96, 0.95) }) as Record<A | B | C, Row>;

const ROWS: Record<MoveId, Row> = {
  // Weak but reliable. Better than an elemental move that is being resisted.
  nudge: move('plain', 'body', 54, 1),

  // Not their own element, so sooner or later everybody has an answer to whoever resists them. Weak, because it is an answer and not a plan.
  cinders: move('ember', 'spirit', 52, 1),
  hotFoot: move('ember', 'body', 52, 1),
  hayFever: move('moss', 'spirit', 52, 1),
  quill: move('moss', 'body', 52, 1),
  coldShower: move('tide', 'spirit', 52, 1),
  bucket: move('tide', 'body', 52, 1),

  ...trade('moss', 'body', 'strawWhip', 'roofSlam', 'fullHouse'),
  // The lamplighters hit harder, and miss more.
  wickFlick: move('ember', 'spirit', 74, 0.85),
  lighthouse: move('ember', 'spirit', 88, 0.85),
  daybreak: move('ember', 'spirit', 101, 0.85),
  ...trade('tide', 'spirit', 'sluice', 'millrace', 'highWater'),
  ...trade('plain', 'spirit', 'tickOff', 'strikeTwelve', 'backInMyDay'),
  ...trade('moss', 'body', 'rootVegetable', 'reapWhatYouSow', 'trickNoTreat'),
  ...trade('tide', 'body', 'paddle', 'broadside', 'gunboatDiplomacy'),
  ...trade('moss', 'body', 'rakeOver', 'heapOfTrouble', 'rotAndRuin'),
  ...trade('plain', 'body', 'slamShut', 'gateCrash', 'underSiege'),
  ...trade('moss', 'body', 'needlepoint', 'cableStitch', 'fabricOfReality'),
  ...trade('ember', 'body', 'hotRolls', 'upperCrust', 'breadwinner'),
  ...trade('moss', 'spirit', 'lastStraw', 'coatOfArms', 'mobRule'),
  ...trade('ember', 'spirit', 'hotWax', 'buzzOff', 'swordInTheComb'),
  ...trade('ember', 'body', 'pepperMill', 'openGrill', 'infernalRelish'),
  ...trade('ember', 'spirit', 'sparkler', 'jumpingJack', 'theBigBang'),
  ...trade('tide', 'spirit', 'hotSoup', 'soupOfTheDay', 'twelveCourses'),
  ...trade('tide', 'spirit', 'bitterPill', 'openWide', 'fieldSurgery'),
  ...trade('tide', 'body', 'rinse', 'offTheTop', 'closeShave'),
  ...trade('moss', 'body', 'tableLeg', 'topDrawer', 'seatOfPower'),
  ...trade('tide', 'spirit', 'lightDrizzle', 'downpour', 'perfectStorm'),
  ...trade('ember', 'body', 'hotIron', 'hammerAndTongs', 'meltdown'),
  ...trade('ember', 'body', 'hotHeaded', 'burningBridges', 'blowYourTop'),
  ...trade('moss', 'body', 'pothole', 'roadworks', 'rushHour'),
  ...trade('plain', 'spirit', 'clang', 'deadRinger', 'eveningService'),
  ...trade('moss', 'spirit', 'funeralWreath', 'sixFeetUnder', 'restInPieces'),
  ...trade('plain', 'body', 'wrongTurn', 'offTheMap', 'theWholeWorld'),
  ...trade('moss', 'spirit', 'bitterBeans', 'highPour', 'deathByChocolate'),
  ...trade('ember', 'body', 'potShot', 'crackpot', 'kilnTime'),
  ...trade('plain', 'body', 'smallChange', 'hiddenFees', 'hostileTakeover'),
  ...trade('plain', 'spirit', 'spellingTest', 'popQuiz', 'finalExam'),
  ...trade('plain', 'spirit', 'shrillNote', 'slowMovement', 'fullOrchestra'),
  ...trade('tide', 'spirit', 'poisonPen', 'overdueNotice', 'throwTheBook'),
  ...trade('tide', 'body', 'smallLeak', 'wrenchLoose', 'mainsPressure'),
  ...trade('plain', 'body', 'brushOff', 'cleanSweep', 'holeInTheSky'),
  // The two who have no family.
  burningZeal: move('ember', 'spirit', 70, 0.95),
  grandFinale: move('ember', 'spirit', 84, 0.95),
  castVote: move('plain', 'spirit', 80, 0.95),

  // Signature moves. Each one is a different way of handling luck.
  heroicPose: move('plain', 'spirit', 0, 1, { kind: 'glory', amount: 3 }),
  compoundInterest: move('plain', 'spirit', 0, 1, { kind: 'glory', amount: 3 }),
  patchUp: move('moss', 'body', 0, 1, { kind: 'heal', ratio: 0.4 }),
  secondHelping: move('tide', 'spirit', 0, 1, { kind: 'heal', ratio: 0.4 }),
  houseCall: move('tide', 'spirit', 0, 1, { kind: 'heal', ratio: 0.5 }),
  condolences: move('moss', 'spirit', 56, 1, { kind: 'drain' }),
  fiveADay: move('moss', 'body', 56, 1, { kind: 'drain' }),
  longShot: move('ember', 'spirit', 105, 0.5),
  bigScare: move('plain', 'spirit', 110, 0.5),
  bellyFlop: move('plain', 'body', 100, 0.6),
  landslide: move('plain', 'body', 105, 0.6),
  waterHammer: move('tide', 'body', 105, 0.6),
  crescendo: move('plain', 'spirit', 100, 0.6),
  floodgate: move('tide', 'spirit', 52, 1, { kind: 'jinx' }),
  muckSpreading: move('moss', 'spirit', 52, 1, { kind: 'jinx' }),
  glazedOver: move('ember', 'body', 52, 1, { kind: 'jinx' }),
  tangledUp: move('moss', 'body', 52, 1, { kind: 'jinx' }),
  inkBlot: move('tide', 'spirit', 52, 1, { kind: 'jinx' }),
  recount: move('plain', 'spirit', 68, 1, { kind: 'lucky' }),
  dingDong: move('plain', 'spirit', 64, 1, { kind: 'lucky' }),
  measureTwice: move('plain', 'body', 64, 1, { kind: 'lucky' }),
  doubleShot: move('plain', 'spirit', 64, 1, { kind: 'lucky' }),
  // Two answers to somebody who is saving up for a big hit: soften it, or be there first.
  digIn: move('moss', 'body', 0, 1, { kind: 'brace' }),
  lockUp: move('plain', 'body', 0, 1, { kind: 'brace' }),
  upTheFlue: move('plain', 'body', 50, 1, { kind: 'first' }),
  earlyAlarm: move('plain', 'spirit', 50, 1, { kind: 'first' }),
  rocketStart: move('ember', 'spirit', 50, 1, { kind: 'first' }),
  shortCut: move('plain', 'body', 50, 1, { kind: 'first' }),
  waggleDance: move('plain', 'spirit', 42, 1, { kind: 'mark' }),
  signalFire: move('ember', 'spirit', 42, 1, { kind: 'mark' }),
  redInk: move('plain', 'spirit', 42, 1, { kind: 'mark' }),
  canOpener: move('plain', 'body', 62, 1, { kind: 'pierce' }),
  upTheNose: move('plain', 'body', 62, 1, { kind: 'pierce' }),
  soakedThrough: move('tide', 'spirit', 60, 1, { kind: 'pierce' }),
  puppyEyes: move('plain', 'spirit', 0, 1, { kind: 'sway' }),
  lookingFabulous: move('plain', 'spirit', 0, 1, { kind: 'sway' }),
};

const named = <T extends object>(rows: T) => Object.fromEntries(Object.entries(rows).map(([id, row]) => [id, { id, ...row }]));
export const MOVES = named(ROWS) as { [Id in MoveId]: Move & { id: Id } };

// ---------------------------------------------------------------- creatures

/** In the order the types list them: hp, attack, defence, spirit, resolve, speed, luck, charm. A row per creature reads like a table. */
const stats = (hp: number, attack: number, defence: number, spirit: number, resolve: number, speed: number, luck: number, charm: number): Stats =>
  ({ hp, attack, defence, spirit, resolve, speed, luck, charm });

/**
 * What growing up adds. More where a creature is already good and less where it isn't, so it gets more like itself.
 * With the same bonus everywhere, a grown-up would only be the small one with bigger numbers.
 */
const GROWN_UP = [0, 0.15, 0.31] as const;
function grown(base: Stats, stage: number): Stats {
  const { hp, ...rest } = base;
  const average = Object.values(rest).reduce((sum, n) => sum + n, 0) / Object.values(rest).length;
  const more = (stat: number, usual: number) => Math.round(stat * (1 + GROWN_UP[stage]! * (stat / usual) ** 1.5) * 10) / 10;
  return { ...(Object.fromEntries(Object.entries(rest).map(([stat, n]) => [stat, more(n, average)])) as Omit<Stats, 'hp'>), hp: Math.round(more(hp, 32)) };
}

const proper = (id: SpeciesId): string => id[0]!.toUpperCase() + id.slice(1);
/** The older they are, the more it takes to impress them. */
const RECRUIT = [1, 0.7, 0.4] as const;
/** By now you know somebody who can beat them. This is what they do about it. */
const ANSWER_LEVEL = 9;

type Stage<Id> = readonly [id: Id, trade: MoveId, growsAt?: number];
interface Trade {
  /** Their own trick, and when they pick it up. Grown creatures already know it. */
  own: MoveId;
  at?: number;
  /** Normally a nudge. Those without an element bring somebody else's from the start. */
  second?: MoveId;
  answer: MoveId;
  glow?: readonly number[];
}

/** Three stages from one row of numbers, so a family always stays recognisable. */
function family<A extends SpeciesId, B extends SpeciesId, C extends SpeciesId>(
  element: ElementId, base: Stats, { own, at = 6, second = 'nudge', answer, glow }: Trade, ...stages: readonly [Stage<A>, Stage<B>, Stage<C>]
): Record<A | B | C, Species> {
  const entries = stages.map(([id, main, growsAt], stage): [string, Species] => {
    const into = stages[stage + 1]?.[0];
    return [id, {
      name: proper(id),
      element,
      stats: grown(base, stage),
      moves: [
        { id: main, level: 1 },
        { id: second, level: 1 },
        { id: own, level: stage === 0 ? at : 1 },
        { id: answer, level: ANSWER_LEVEL },
      ],
      ...(into && growsAt && { evolution: { level: growsAt, into } }),
      recruitRate: RECRUIT[stage]!,
      ...(glow && { glow: glow[stage]! }),
    }];
  });
  return Object.fromEntries(entries) as Record<A | B | C, Species>;
}

/** The order here is the order in the Roll of Honour: the squire, then roughly where you meet them, then the one you don't. */
export const SPECIES: Record<SpeciesId, Species> = {
  lancelynx: {
    name: 'Lancelynx', element: 'ember',
    stats: stats(32, 10, 10, 11.5, 10, 11, 12, 11),
    moves: [
      { id: 'burningZeal', level: 1, until: 9 },
      { id: 'grandFinale', level: 9 },
      { id: 'nudge', level: 1 },
      { id: 'heroicPose', level: 6 },
      { id: 'quill', level: 10 },
    ],
    // It could. It won't. See docs/STORY.md.
    evolution: { level: 10 },
    recruitRate: 1,
  },

  // The village.
  ...family('moss', stats(34, 10.5, 12, 8.5, 10, 7, 9, 11), { own: 'patchUp', at: 5, answer: 'bucket' }, ['thatchling', 'strawWhip', 7], ['gableback', 'roofSlam', 13], ['mansaurd', 'fullHouse']),
  ...family('ember', stats(28, 8.5, 8, 13, 9.5, 15, 10.5, 10.5), { own: 'longShot', at: 5, answer: 'hayFever', glow: [2.7, 4.2, 5.5] }, ['wickit', 'wickFlick', 7], ['lampyre', 'lighthouse', 13], ['beamoth', 'daybreak']),
  ...family('tide', stats(35, 9.5, 9, 11.5, 11, 9, 10, 9), { own: 'floodgate', answer: 'cinders' }, ['weirling', 'sluice', 8], ['weirwolf', 'millrace', 14], ['fenriver', 'highWater']),
  ...family('plain', stats(28, 8, 8.5, 12, 10, 15, 9, 10), { own: 'earlyAlarm', second: 'coldShower', answer: 'cinders' }, ['tickadee', 'tickOff', 8], ['clockatoo', 'strikeTwelve', 14], ['grandfeather', 'backInMyDay']),
  ...family('moss', stats(33, 12, 10.5, 7.5, 9, 6, 11, 9), { own: 'fiveADay', answer: 'bucket' }, ['turnibble', 'rootVegetable', 9], ['harevest', 'reapWhatYouSow', 14], ['jackalantern', 'trickNoTreat']),
  ...family('tide', stats(36, 10.5, 10, 8.5, 9.5, 10, 10, 15), { own: 'puppyEyes', answer: 'hotFoot' }, ['canoodle', 'paddle', 9], ['barkentine', 'broadside', 14], ['dreadnoodle', 'gunboatDiplomacy']),

  // The Commons.
  ...family('moss', stats(37, 10.5, 10.5, 9.5, 11, 8, 8, 8), { own: 'muckSpreading', answer: 'bucket' }, ['peatchick', 'rakeOver', 8], ['compostrich', 'heapOfTrouble', 14], ['mulchiraptor', 'rotAndRuin']),
  ...family('plain', stats(31, 10.5, 14, 8, 9, 6, 9, 7), { own: 'lockUp', second: 'quill', answer: 'hotFoot' }, ['hedgelock', 'slamShut', 10], ['portcupine', 'gateCrash', 15], ['drawbristle', 'underSiege']),
  ...family('moss', stats(30, 11, 10, 8, 9.5, 11, 13, 8), { own: 'tangledUp', answer: 'bucket' }, ['bobbinsect', 'needlepoint', 9], ['arachknit', 'cableStitch', 14], ['tarantuloom', 'fabricOfReality']),
  ...family('ember', stats(40, 10.5, 10, 8, 9, 6, 9, 13), { own: 'bellyFlop', answer: 'quill' }, ['doughmouse', 'hotRolls', 9], ['bruinoche', 'upperCrust', 14], ['ursourdough', 'breadwinner']),
  ...family('moss', stats(32, 9.5, 9, 13, 8.5, 14, 7, 9), { own: 'bigScare', answer: 'coldShower' }, ['scaredycrow', 'lastStraw', 9], ['scarecrew', 'coatOfArms', 14], ['scarecrowd', 'mobRule']),
  ...family('ember', stats(28, 11, 9, 12.5, 9, 13, 15.5, 11), { own: 'waggleDance', answer: 'hayFever' }, ['beeswhacks', 'hotWax', 9], ['bumblaze', 'buzzOff', 14], ['waxcalibur', 'swordInTheComb']),
  ...family('ember', stats(29, 12.5, 9.5, 9, 8.5, 9, 13, 9), { own: 'upTheNose', answer: 'quill' }, ['paprigka', 'pepperMill', 9], ['hamburner', 'openGrill', 14], ['swinferno', 'infernalRelish']),
  ...family('ember', stats(27, 8.5, 7.5, 14, 8.5, 15.5, 11.5, 10.5), { own: 'rocketStart', answer: 'hayFever' }, ['sparrocket', 'sparkler', 8], ['crackaw', 'jumpingJack', 13], ['peacrackatoa', 'theBigBang']),
  ...family('tide', stats(38, 8.5, 9, 11, 11.5, 8, 9, 12), { own: 'secondHelping', answer: 'cinders' }, ['stewt', 'hotSoup', 9], ['axoladle', 'soupOfTheDay', 14], ['gourmander', 'twelveCourses']),
  ...family('tide', stats(33, 8, 9.5, 12, 13.5, 8, 11, 12), { own: 'houseCall', answer: 'cinders' }, ['apothecarp', 'bitterPill', 10], ['barracurer', 'openWide', 15], ['sturgeneral', 'fieldSurgery']),
  ...family('tide', stats(34, 11, 11, 8, 9, 11, 9, 15), { own: 'lookingFabulous', answer: 'hotFoot' }, ['shrimpoo', 'rinse', 9], ['lobstyler', 'offTheTop', 14], ['crabarossa', 'closeShave']),
  ...family('moss', stats(30, 10.5, 12, 8, 10, 6, 12.5, 8), { own: 'measureTwice', answer: 'bucket' }, ['tadstool', 'tableLeg', 10], ['croakabinet', 'topDrawer', 15], ['toadthrone', 'seatOfPower']),
  ...family('tide', stats(35, 7.5, 8, 12, 12.5, 8, 10, 10), { own: 'soakedThrough', answer: 'cinders' }, ['drizzelly', 'lightDrizzle', 9], ['umbrellyfish', 'downpour', 14], ['tempestacle', 'perfectStorm']),

  // The north road.
  ...family('ember', stats(29, 13, 10.5, 8.5, 8, 11, 9, 10), { own: 'canOpener', answer: 'quill' }, ['tinkerrier', 'hotIron', 10], ['ironmongrel', 'hammerAndTongs', 15], ['cerburnace', 'meltdown']),
  ...family('ember', stats(32, 11.5, 9, 9, 12, 12, 8, 9), { own: 'signalFire', answer: 'quill' }, ['kindlekid', 'hotHeaded', 10], ['cabrazier', 'burningBridges', 15], ['ibexplosion', 'blowYourTop']),
  ...family('moss', stats(33, 10.5, 13, 8, 10, 6, 10, 9), { own: 'digIn', answer: 'bucket' }, ['potmole', 'pothole', 10], ['tarmole', 'roadworks', 15], ['moletorway', 'rushHour']),
  ...family('plain', stats(26, 8.5, 8.5, 12.5, 9, 15, 11.5, 8.5), { own: 'dingDong', second: 'hayFever', answer: 'coldShower' }, ['dingbat', 'clang', 10], ['belfright', 'deadRinger', 15], ['cathedracula', 'eveningService']),
  ...family('moss', stats(35, 8, 9, 11.5, 13, 8, 7, 12), { own: 'condolences', answer: 'coldShower' }, ['fawneral', 'funeralWreath', 10], ['cariburial', 'sixFeetUnder', 15], ['moosoleum', 'restInPieces']),

  // Slightly further.
  ...family('plain', stats(28, 12, 8.5, 10, 9.5, 14, 10, 12), { own: 'shortCut', second: 'hotFoot', answer: 'quill' }, ['quetzel', 'wrongTurn', 11], ['quetzalcoat', 'offTheMap', 16], ['quetzalcoatlas', 'theWholeWorld']),
  ...family('moss', stats(30, 10, 7.5, 12.5, 8.5, 15, 9, 10), { own: 'doubleShot', answer: 'coldShower' }, ['ocelatte', 'bitterBeans', 11], ['jaguarnache', 'highPour', 16], ['balamocha', 'deathByChocolate']),
  ...family('ember', stats(36, 11.5, 13, 8, 8.5, 6, 9, 9), { own: 'glazedOver', answer: 'quill' }, ['claygator', 'potShot', 11], ['crockodile', 'crackpot', 16], ['kilnosaur', 'kilnTime']),
  ...family('plain', stats(27, 10.5, 10.5, 8, 9.5, 10, 15, 9), { own: 'compoundInterest', second: 'quill', answer: 'bucket' }, ['acorntant', 'smallChange', 10], ['squirrency', 'hiddenFees', 15], ['treasurrel', 'hostileTakeover']),
  ...family('plain', stats(27, 8, 9, 13, 12, 9, 9, 8), { own: 'redInk', second: 'coldShower', answer: 'hayFever' }, ['owlphabet', 'spellingTest', 10], ['owlmanac', 'popQuiz', 15], ['owlmighty', 'finalExam']),
  ...family('plain', stats(32, 9, 8.5, 12, 10, 10, 9, 14), { own: 'crescendo', second: 'cinders', answer: 'hayFever' }, ['recordadder', 'shrillNote', 10], ['oboa', 'slowMovement', 15], ['symphython', 'fullOrchestra']),
  ...family('tide', stats(32, 8.5, 9, 12.5, 10.5, 10, 10, 8), { own: 'inkBlot', answer: 'cinders' }, ['squidoodle', 'poisonPen', 11], ['calamarchive', 'overdueNotice', 16], ['manuskraken', 'throwTheBook']),
  ...family('tide', stats(34, 12, 9, 9, 8, 13, 10, 11), { own: 'waterHammer', answer: 'hotFoot' }, ['dripphin', 'smallLeak', 11], ['narwrench', 'wrenchLoose', 16], ['leviatap', 'mainsPressure']),

  // Not found in the wild. You meet exactly one, and how that goes is up to you. See src/data/story.ts.
  ...family('plain', stats(26, 11.5, 8.5, 10, 9.5, 14.5, 13.5, 10), { own: 'upTheFlue', second: 'cinders', answer: 'quill' }, ['sootkit', 'brushOff', 11], ['smokestoat', 'cleanSweep', 16], ['stoatosphere', 'holeInTheSky']),

  ballotross: {
    name: 'Ballotross', element: 'plain',
    stats: stats(46, 12.5, 11.5, 13, 13.5, 13, 11, 15),
    moves: [
      { id: 'castVote', level: 1 },
      { id: 'recount', level: 1 },
      { id: 'landslide', level: 8 },
      { id: 'coldShower', level: ANSWER_LEVEL },
    ],
    recruitRate: 0.6,
    legendary: true,
  },
};

export const STRONG = 1.6;
export const WEAK = 0.6;

/** Attacker -> what it beats. A three-way loop, so no element is simply best. */
export const BEATS: Partial<Record<ElementId, ElementId>> = {
  ember: 'moss',
  moss: 'tide',
  tide: 'ember',
};

const YOUNGER = new Map((Object.keys(SPECIES) as SpeciesId[]).flatMap((id) => (SPECIES[id].evolution?.into ? [[SPECIES[id].evolution.into, id] as const] : [])));

/** Where a creature started out: a Weirwolf is still a mill hand, so the story treats it as a Weirling. */
export function rootOf(species: SpeciesId): SpeciesId {
  const younger = YOUNGER.get(species);
  return younger ? rootOf(younger) : species;
}

/** 0 for a small one, 2 for one who has finished growing. */
export function stageOf(species: SpeciesId): number {
  const younger = YOUNGER.get(species);
  return younger ? stageOf(younger) + 1 : 0;
}

// ---------------------------------------------------------------- what you carry

/** Every attempt uses one up. That is what makes "now, or wear it down first?" a real question. */
export const VOWS: Record<VowKind, { rate: number }> = {
  plain: { rate: 1 },
  solemn: { rate: 1.5 },
  gold: { rate: 2.5 },
};
/** Your desk always fills you up to this many plain vows, so nobody can ever get stuck without. */
export const DESK_VOWS = 8;
