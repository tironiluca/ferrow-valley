import type { Effect, ElementId, Move, MoveId, Species, SpeciesId, Stats, VowKind, Way } from '../core/types.ts';
import { beast, type BeastId } from './legends.ts';

/*
 * This file is the "database" of the game. Everything here is meant to be edited.
 * It holds numbers, not words: descriptions are in src/text, one file per language.
 * After a change, run `npm run balance` to see what it did.
 */

// ---------------------------------------------------------------- moves

/** best: with whatever its owner is better at, body or spirit. */
type Row = Omit<Move, 'id' | 'by'> & { by: Way | 'best' };
const move = (element: ElementId, by: Row['by'], power: number, accuracy: number, effect?: Effect): Row => ({ element, by, power, accuracy, ...(effect && { effect }) });

/** A trade, used in anger. The same move three times, a size bigger each time its owner grows. */
const trade = <A extends MoveId, B extends MoveId, C extends MoveId>(element: ElementId, by: Way, small: A, grown: B, great: C) =>
  ({ [small]: move(element, by, 70, 0.95), [grown]: move(element, by, 84, 0.95), [great]: move(element, by, 96, 0.95) }) as Record<A | B | C, Row>;

/** What every element has to teach, from handy to unreasonable. The last one misses one time in four, and everybody remembers the other three. */
const school = <A extends MoveId, B extends MoveId, C extends MoveId, D extends MoveId, E extends MoveId>(element: ElementId, handy: A, trick: readonly [id: B, power: number, effect: Effect], good: C, great: D, unreasonable: E) =>
  ({
    [handy]: move(element, 'best', 66, 1),
    [trick[0]]: move(element, 'best', trick[1], 1, trick[2]),
    [good]: move(element, 'best', 84, 0.95),
    [great]: move(element, 'best', 110, 0.9),
    [unreasonable]: move(element, 'best', 140, 0.75),
  }) as Record<A | B | C | D | E, Row>;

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
  draught: move('gale', 'best', 52, 1),
  pebble: move('stone', 'best', 52, 1),
  looseScrew: move('iron', 'best', 52, 1),
  badDream: move('dusk', 'best', 52, 1),
  wellActually: move('lore', 'best', 52, 1),
  lukewarmTea: move('brew', 'best', 52, 1),

  ...school('plain', 'elbowGrease', ['secondWind', 0, { kind: 'heal', ratio: 0.4 }], 'plainSpeaking', 'firmHandshake', 'averageApocalypse'),
  ...school('ember', 'slowBurn', ['smokeScreen', 62, { kind: 'jinx' }], 'hotTopic', 'spontaneousCombustion', 'biblicalBarbecue'),
  ...school('moss', 'lateBloomer', ['deepRoots', 66, { kind: 'drain' }], 'hedgeYourBets', 'hostileGardening', 'natureCalls'),
  ...school('tide', 'coldFeet', ['undertow', 72, { kind: 'pierce' }], 'risingDamp', 'forceMajeure', 'chanceOfFlood'),
  ...school('gale', 'hotAir', ['tailwind', 62, { kind: 'first' }], 'windOfChange', 'weatherWarning', 'stormInATeacup'),
  ...school('stone', 'stonewall', ['firstStone', 52, { kind: 'mark' }], 'rockBottom', 'moveMountains', 'geologicalGrudge'),
  ...school('iron', 'strikeWhileHot', ['nervesOfSteel', 74, { kind: 'lucky' }], 'heavyMetal', 'ironFist', 'finalNail'),
  ...school('dusk', 'skeletonInTheCloset', ['bumpInTheNight', 62, { kind: 'jinx' }], 'darkThoughts', 'midnightOvertime', 'lightsOut'),
  ...school('lore', 'footnote', ['moralOfTheStory', 0, { kind: 'glory', amount: 3 }], 'outOfContext', 'unabridged', 'plotTwist'),
  ...school('brew', 'spillTheBeans', ['oneForTheRoad', 66, { kind: 'drain' }], 'strongStuff', 'secretRecipe', 'morningAfter'),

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
  ...trade('iron', 'body', 'slamShut', 'gateCrash', 'underSiege'),
  ...trade('lore', 'body', 'needlepoint', 'cableStitch', 'fabricOfReality'),
  ...trade('ember', 'body', 'hotRolls', 'upperCrust', 'breadwinner'),
  ...trade('dusk', 'spirit', 'lastStraw', 'coatOfArms', 'mobRule'),
  ...trade('ember', 'spirit', 'hotWax', 'buzzOff', 'swordInTheComb'),
  ...trade('ember', 'body', 'pepperMill', 'openGrill', 'infernalRelish'),
  ...trade('ember', 'spirit', 'sparkler', 'jumpingJack', 'theBigBang'),
  ...trade('brew', 'spirit', 'hotSoup', 'soupOfTheDay', 'twelveCourses'),
  ...trade('brew', 'spirit', 'bitterPill', 'openWide', 'fieldSurgery'),
  ...trade('tide', 'body', 'rinse', 'offTheTop', 'closeShave'),
  ...trade('moss', 'body', 'tableLeg', 'topDrawer', 'seatOfPower'),
  ...trade('gale', 'spirit', 'lightDrizzle', 'downpour', 'perfectStorm'),
  ...trade('iron', 'body', 'hotIron', 'hammerAndTongs', 'meltdown'),
  ...trade('ember', 'body', 'hotHeaded', 'burningBridges', 'blowYourTop'),
  ...trade('stone', 'body', 'pothole', 'roadworks', 'rushHour'),
  ...trade('dusk', 'spirit', 'clang', 'deadRinger', 'eveningService'),
  ...trade('dusk', 'spirit', 'funeralWreath', 'sixFeetUnder', 'restInPieces'),
  ...trade('gale', 'body', 'wrongTurn', 'offTheMap', 'theWholeWorld'),
  ...trade('brew', 'spirit', 'bitterBeans', 'highPour', 'deathByChocolate'),
  ...trade('stone', 'body', 'potShot', 'crackpot', 'kilnTime'),
  ...trade('plain', 'body', 'smallChange', 'hiddenFees', 'hostileTakeover'),
  ...trade('lore', 'spirit', 'spellingTest', 'popQuiz', 'finalExam'),
  ...trade('gale', 'spirit', 'shrillNote', 'slowMovement', 'fullOrchestra'),
  ...trade('lore', 'spirit', 'poisonPen', 'overdueNotice', 'throwTheBook'),
  ...trade('tide', 'body', 'smallLeak', 'wrenchLoose', 'mainsPressure'),
  ...trade('dusk', 'body', 'brushOff', 'cleanSweep', 'holeInTheSky'),
  // The three who have no family.
  burningZeal: move('ember', 'spirit', 70, 0.95),
  grandFinale: move('ember', 'spirit', 84, 0.95),
  curtainCall: move('ember', 'spirit', 96, 0.95),
  castVote: move('plain', 'spirit', 80, 0.95),
  wakeUpCall: move('moss', 'spirit', 80, 0.95),

  // Signature moves. Each one is a different way of handling luck.
  heroicPose: move('plain', 'spirit', 0, 1, { kind: 'glory', amount: 3 }),
  compoundInterest: move('plain', 'spirit', 0, 1, { kind: 'glory', amount: 3 }),
  patchUp: move('moss', 'body', 0, 1, { kind: 'heal', ratio: 0.4 }),
  secondHelping: move('brew', 'spirit', 0, 1, { kind: 'heal', ratio: 0.4 }),
  houseCall: move('brew', 'spirit', 0, 1, { kind: 'heal', ratio: 0.5 }),
  condolences: move('dusk', 'spirit', 56, 1, { kind: 'drain' }),
  fiveADay: move('moss', 'body', 56, 1, { kind: 'drain' }),
  longShot: move('ember', 'spirit', 105, 0.5),
  bigScare: move('plain', 'spirit', 110, 0.5),
  bellyFlop: move('plain', 'body', 100, 0.6),
  landslide: move('plain', 'body', 105, 0.6),
  waterHammer: move('tide', 'body', 105, 0.6),
  crescendo: move('plain', 'spirit', 100, 0.6),
  floodgate: move('tide', 'spirit', 52, 1, { kind: 'jinx' }),
  muckSpreading: move('moss', 'spirit', 52, 1, { kind: 'jinx' }),
  glazedOver: move('stone', 'body', 52, 1, { kind: 'jinx' }),
  tangledUp: move('lore', 'body', 52, 1, { kind: 'jinx' }),
  inkBlot: move('lore', 'spirit', 52, 1, { kind: 'jinx' }),
  recount: move('plain', 'spirit', 68, 1, { kind: 'lucky' }),
  dingDong: move('plain', 'spirit', 64, 1, { kind: 'lucky' }),
  measureTwice: move('plain', 'body', 64, 1, { kind: 'lucky' }),
  doubleShot: move('plain', 'spirit', 64, 1, { kind: 'lucky' }),
  // Two answers to somebody who is saving up for a big hit: soften it, or be there first.
  digIn: move('stone', 'body', 0, 1, { kind: 'brace' }),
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
  soakedThrough: move('gale', 'spirit', 60, 1, { kind: 'pierce' }),
  puppyEyes: move('plain', 'spirit', 0, 1, { kind: 'sway' }),
  lookingFabulous: move('plain', 'spirit', 0, 1, { kind: 'sway' }),

  // What legends do. The first is their trade, and it is better than anything a school has to offer. The last is what the stories are about.
  unanimous: move('plain', 'spirit', 112, 0.95, { kind: 'lucky' }),
  letItGo: move('iron', 'spirit', 112, 0.95),
  holyPeace: move('iron', 'spirit', 0, 1, { kind: 'heal', ratio: 0.5 }),
  innerFire: move('ember', 'spirit', 104, 1),
  longCount: move('lore', 'spirit', 112, 0.95),
  tipOfTheTongue: move('plain', 'body', 84, 1, { kind: 'first' }),
  twentyTwelve: move('dusk', 'spirit', 104, 1, { kind: 'mark' }),
  theDeepEnd: move('tide', 'spirit', 112, 0.95),
  candlelitDinner: move('ember', 'spirit', 84, 1, { kind: 'drain' }),
  allHands: move('tide', 'body', 104, 1, { kind: 'lucky' }),
  dogDays: move('ember', 'body', 112, 0.95),
  sleepingDogs: move('plain', 'spirit', 0, 1, { kind: 'heal', ratio: 0.5 }),
  headsIWin: move('dusk', 'body', 104, 1, { kind: 'lucky' }),
  twilightOfTheOdds: move('dusk', 'spirit', 112, 0.95, { kind: 'lucky' }),
  castling: move('stone', 'body', 84, 1, { kind: 'first' }),
  endOfTheWorld: move('dusk', 'spirit', 165, 0.85),
};

const named = <T extends object>(rows: T) => Object.fromEntries(Object.entries(rows).map(([id, row]) => [id, { id, ...row }]));
export const MOVES = named(ROWS) as { [Id in MoveId]: Row & { id: Id } };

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

/**
 * What there is to learn after the first few levels. The two others are the elements that beat whoever resists you, so nobody is ever
 * stuck, and which ones you keep is what makes your Weirwolf yours. The last lesson is at 85, so level 100 is not only a number.
 */
type School = readonly [handy: MoveId, trick: MoveId, good: MoveId, great: MoveId, unreasonable: MoveId];
export const SCHOOLS: Record<ElementId, School> = {
  plain: ['elbowGrease', 'secondWind', 'plainSpeaking', 'firmHandshake', 'averageApocalypse'],
  ember: ['slowBurn', 'smokeScreen', 'hotTopic', 'spontaneousCombustion', 'biblicalBarbecue'],
  moss: ['lateBloomer', 'deepRoots', 'hedgeYourBets', 'hostileGardening', 'natureCalls'],
  tide: ['coldFeet', 'undertow', 'risingDamp', 'forceMajeure', 'chanceOfFlood'],
  gale: ['hotAir', 'tailwind', 'windOfChange', 'weatherWarning', 'stormInATeacup'],
  stone: ['stonewall', 'firstStone', 'rockBottom', 'moveMountains', 'geologicalGrudge'],
  iron: ['strikeWhileHot', 'nervesOfSteel', 'heavyMetal', 'ironFist', 'finalNail'],
  dusk: ['skeletonInTheCloset', 'bumpInTheNight', 'darkThoughts', 'midnightOvertime', 'lightsOut'],
  lore: ['footnote', 'moralOfTheStory', 'outOfContext', 'unabridged', 'plotTwist'],
  brew: ['spillTheBeans', 'oneForTheRoad', 'strongStuff', 'secretRecipe', 'morningAfter'],
};
const INTERESTS: Record<ElementId, readonly [ElementId, ElementId]> = {
  // Against whoever beats you, mostly. Every element is somebody's first interest and somebody's second.
  plain: ['ember', 'tide'],
  ember: ['moss', 'stone'],
  moss: ['tide', 'ember'],
  tide: ['iron', 'gale'],
  gale: ['brew', 'moss'],
  stone: ['lore', 'iron'],
  iron: ['gale', 'dusk'],
  dusk: ['stone', 'brew'],
  lore: ['dusk', 'plain'],
  brew: ['plain', 'lore'],
};
function curriculum(element: ElementId): Species['moves'] {
  const [, trick, , great, unreasonable] = SCHOOLS[element];
  const [first, second] = INTERESTS[element].map((other) => SCHOOLS[other]) as [School, School];
  const at = (level: number, id: MoveId) => ({ id, level });
  return [at(13, second[0]), at(18, trick), at(33, first[2]), at(40, second[2]), at(48, great), at(58, second[1]), at(70, first[3]), at(85, unreasonable)];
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
        ...curriculum(element),
      ],
      ...(into && growsAt && { evolution: { level: growsAt, into } }),
      recruitRate: RECRUIT[stage]!,
      ...(glow && { glow: glow[stage]! }),
    }];
  });
  return Object.fromEntries(entries) as Record<A | B | C, Species>;
}

/** Their trade, their trick, and one last thing that they only do from the level at which you meet them. In between they went to school like everybody else. */
function legend(id: BeastId, element: ElementId, base: Stats, trade: MoveId, trick: MoveId, last: MoveId): Species {
  const moves = [{ id: trade, level: 1 }, { id: 'nudge' as const, level: 1 }, { id: trick, level: 1 }, ...curriculum(element), { id: last, level: beast(id).level }];
  return { name: proper(id), element, stats: base, moves: moves.sort((a, b) => a.level - b.level), recruitRate: 0.25, legendary: true };
}

/** The order here is the order in the Roll of Honour: the squire, then roughly where you meet them, then the one you don't. */
export const SPECIES: Record<SpeciesId, Species> = {
  lancelynx: {
    name: 'Lancelynx', element: 'ember',
    stats: stats(32, 10, 10, 11.5, 10, 11, 12, 11),
    moves: [
      { id: 'burningZeal', level: 1 },
      { id: 'nudge', level: 1 },
      { id: 'heroicPose', level: 6 },
      // Everybody else gets a bigger act by growing up. This one just practises.
      { id: 'grandFinale', level: 9, replaces: 'burningZeal' },
      { id: 'quill', level: 10 },
      ...curriculum('ember').slice(0, 2),
      { id: 'curtainCall', level: 26, replaces: 'grandFinale' },
      ...curriculum('ember').slice(2),
    ],
    // It could. It won't. See docs/STORY.md.
    evolution: { level: 10 },
    recruitRate: 1,
  },

  // The village.
  ...family('moss', stats(34, 10.5, 12, 8.5, 10, 7, 9, 11), { own: 'patchUp', at: 5, answer: 'bucket' }, ['thatchling', 'strawWhip', 7], ['gableback', 'roofSlam', 24], ['mansaurd', 'fullHouse']),
  ...family('ember', stats(28, 8.5, 8, 13, 9.5, 15, 10.5, 10.5), { own: 'longShot', at: 5, answer: 'hayFever', glow: [2.7, 4.2, 5.5] }, ['wickit', 'wickFlick', 7], ['lampyre', 'lighthouse', 24], ['beamoth', 'daybreak']),
  ...family('tide', stats(35, 9.5, 9, 11.5, 11, 9, 10, 9), { own: 'floodgate', answer: 'cinders' }, ['weirling', 'sluice', 8], ['weirwolf', 'millrace', 26], ['fenriver', 'highWater']),
  ...family('plain', stats(28, 8, 8.5, 12, 10, 15, 9, 10), { own: 'earlyAlarm', second: 'coldShower', answer: 'cinders' }, ['tickadee', 'tickOff', 8], ['clockatoo', 'strikeTwelve', 26], ['grandfeather', 'backInMyDay']),
  ...family('moss', stats(33, 12, 10.5, 7.5, 9, 6, 11, 9), { own: 'fiveADay', answer: 'draught' }, ['turnibble', 'rootVegetable', 9], ['harevest', 'reapWhatYouSow', 26], ['jackalantern', 'trickNoTreat']),
  ...family('tide', stats(36, 10.5, 10, 8.5, 9.5, 10, 10, 15), { own: 'puppyEyes', answer: 'badDream' }, ['canoodle', 'paddle', 9], ['barkentine', 'broadside', 26], ['dreadnoodle', 'gunboatDiplomacy']),

  // The Commons.
  ...family('moss', stats(37, 10.5, 10.5, 9.5, 11, 8, 8, 8), { own: 'muckSpreading', answer: 'bucket' }, ['peatchick', 'rakeOver', 8], ['compostrich', 'heapOfTrouble', 26], ['mulchiraptor', 'rotAndRuin']),
  ...family('iron', stats(31, 10.5, 14, 8, 9, 6, 9, 7), { own: 'lockUp', answer: 'bucket' }, ['hedgelock', 'slamShut', 10], ['portcupine', 'gateCrash', 28], ['drawbristle', 'underSiege']),
  ...family('lore', stats(30, 11, 10, 8, 9.5, 11, 13, 8), { own: 'tangledUp', answer: 'quill' }, ['bobbinsect', 'needlepoint', 9], ['arachknit', 'cableStitch', 26], ['tarantuloom', 'fabricOfReality']),
  ...family('ember', stats(40, 10.5, 10, 8, 9, 6, 9, 13), { own: 'bellyFlop', answer: 'lukewarmTea' }, ['doughmouse', 'hotRolls', 9], ['bruinoche', 'upperCrust', 26], ['ursourdough', 'breadwinner']),
  ...family('dusk', stats(32, 9.5, 9, 13, 8.5, 14, 7, 9), { own: 'bigScare', answer: 'cinders' }, ['scaredycrow', 'lastStraw', 9], ['scarecrew', 'coatOfArms', 26], ['scarecrowd', 'mobRule']),
  ...family('ember', stats(28, 11, 9, 12.5, 9, 13, 15.5, 11), { own: 'waggleDance', answer: 'hayFever' }, ['beeswhacks', 'hotWax', 9], ['bumblaze', 'buzzOff', 26], ['waxcalibur', 'swordInTheComb']),
  ...family('ember', stats(29, 12.5, 9.5, 9, 8.5, 9, 13, 9), { own: 'upTheNose', answer: 'quill' }, ['paprigka', 'pepperMill', 9], ['hamburner', 'openGrill', 26], ['swinferno', 'infernalRelish']),
  ...family('ember', stats(27, 8.5, 7.5, 14, 8.5, 15.5, 11.5, 10.5), { own: 'rocketStart', answer: 'hayFever' }, ['sparrocket', 'sparkler', 8], ['crackaw', 'jumpingJack', 24], ['peacrackatoa', 'theBigBang']),
  ...family('brew', stats(38, 8.5, 9, 11, 11.5, 8, 9, 12), { own: 'secondHelping', answer: 'wellActually' }, ['stewt', 'hotSoup', 9], ['axoladle', 'soupOfTheDay', 26], ['gourmander', 'twelveCourses']),
  ...family('brew', stats(33, 8, 9.5, 12, 13.5, 8, 11, 12), { own: 'houseCall', answer: 'pebble' }, ['apothecarp', 'bitterPill', 10], ['barracurer', 'openWide', 28], ['sturgeneral', 'fieldSurgery']),
  ...family('tide', stats(34, 11, 11, 8, 9, 11, 9, 15), { own: 'lookingFabulous', answer: 'hotFoot' }, ['shrimpoo', 'rinse', 9], ['lobstyler', 'offTheTop', 26], ['crabarossa', 'closeShave']),
  ...family('moss', stats(30, 10.5, 12, 8, 10, 6, 12.5, 8), { own: 'measureTwice', answer: 'bucket' }, ['tadstool', 'tableLeg', 10], ['croakabinet', 'topDrawer', 28], ['toadthrone', 'seatOfPower']),
  ...family('gale', stats(35, 7.5, 8, 12, 12.5, 8, 10, 10), { own: 'soakedThrough', answer: 'hayFever' }, ['drizzelly', 'lightDrizzle', 9], ['umbrellyfish', 'downpour', 26], ['tempestacle', 'perfectStorm']),

  // The north road.
  ...family('iron', stats(29, 13, 10.5, 8.5, 8, 11, 9, 10), { own: 'canOpener', answer: 'bucket' }, ['tinkerrier', 'hotIron', 10], ['ironmongrel', 'hammerAndTongs', 28], ['cerburnace', 'meltdown']),
  ...family('ember', stats(32, 11.5, 9, 9, 12, 12, 8, 9), { own: 'signalFire', answer: 'quill' }, ['kindlekid', 'hotHeaded', 10], ['cabrazier', 'burningBridges', 28], ['ibexplosion', 'blowYourTop']),
  ...family('stone', stats(33, 10.5, 13, 8, 10, 6, 10, 9), { own: 'digIn', answer: 'hotFoot' }, ['potmole', 'pothole', 10], ['tarmole', 'roadworks', 28], ['moletorway', 'rushHour']),
  ...family('dusk', stats(26, 8.5, 8.5, 12.5, 9, 15, 11.5, 8.5), { own: 'dingDong', answer: 'cinders' }, ['dingbat', 'clang', 10], ['belfright', 'deadRinger', 28], ['cathedracula', 'eveningService']),
  ...family('dusk', stats(35, 8, 9, 11.5, 13, 8, 7, 12), { own: 'condolences', answer: 'cinders' }, ['fawneral', 'funeralWreath', 10], ['cariburial', 'sixFeetUnder', 28], ['moosoleum', 'restInPieces']),

  // Slightly further.
  ...family('gale', stats(28, 12, 8.5, 10, 9.5, 14, 10, 12), { own: 'shortCut', answer: 'quill' }, ['quetzel', 'wrongTurn', 11], ['quetzalcoat', 'offTheMap', 30], ['quetzalcoatlas', 'theWholeWorld']),
  ...family('brew', stats(30, 10, 7.5, 12.5, 8.5, 15, 9, 10), { own: 'doubleShot', answer: 'wellActually' }, ['ocelatte', 'bitterBeans', 11], ['jaguarnache', 'highPour', 30], ['balamocha', 'deathByChocolate']),
  ...family('stone', stats(36, 11.5, 13, 8, 8.5, 6, 9, 9), { own: 'glazedOver', answer: 'looseScrew' }, ['claygator', 'potShot', 11], ['crockodile', 'crackpot', 30], ['kilnosaur', 'kilnTime']),
  ...family('plain', stats(27, 10.5, 10.5, 8, 9.5, 10, 15, 9), { own: 'compoundInterest', second: 'quill', answer: 'bucket' }, ['acorntant', 'smallChange', 10], ['squirrency', 'hiddenFees', 28], ['treasurrel', 'hostileTakeover']),
  ...family('lore', stats(27, 8, 9, 13, 12, 9, 9, 8), { own: 'redInk', answer: 'hayFever' }, ['owlphabet', 'spellingTest', 10], ['owlmanac', 'popQuiz', 28], ['owlmighty', 'finalExam']),
  ...family('gale', stats(32, 9, 8.5, 12, 10, 10, 9, 14), { own: 'crescendo', answer: 'lukewarmTea' }, ['recordadder', 'shrillNote', 10], ['oboa', 'slowMovement', 28], ['symphython', 'fullOrchestra']),
  ...family('lore', stats(32, 8.5, 9, 12.5, 10.5, 10, 10, 8), { own: 'inkBlot', answer: 'hayFever' }, ['squidoodle', 'poisonPen', 11], ['calamarchive', 'overdueNotice', 30], ['manuskraken', 'throwTheBook']),
  ...family('tide', stats(34, 12, 9, 9, 8, 13, 10, 11), { own: 'waterHammer', answer: 'looseScrew' }, ['dripphin', 'smallLeak', 11], ['narwrench', 'wrenchLoose', 30], ['leviatap', 'mainsPressure']),

  // Not found in the wild. You meet exactly one, and how that goes is up to you. See src/data/story.ts.
  ...family('dusk', stats(26, 11.5, 8.5, 10, 9.5, 14.5, 13.5, 10), { own: 'upTheFlue', answer: 'hotFoot' }, ['sootkit', 'brushOff', 11], ['smokestoat', 'cleanSweep', 30], ['stoatosphere', 'holeInTheSky']),

  ballotross: {
    name: 'Ballotross', element: 'plain',
    // Far above anybody without a crown, and close to the beasts. But she joins on the second day, and with all of that there would be no
    // chapter two. So she counts, and with every level a few more votes are in.
    stats: stats(62, 15, 17, 18, 19, 17, 15, 21),
    wakes: { from: 8, share: 0.74, by: 40 },
    moves: [
      { id: 'castVote', level: 1 },
      { id: 'recount', level: 1 },
      { id: 'landslide', level: 8 },
      { id: 'coldShower', level: ANSWER_LEVEL },
      { id: 'unanimous', level: 40 },
      ...curriculum('plain'),
    ].sort((a, b) => a.level - b.level) as Species['moves'],
    recruitRate: 0.6,
    legendary: true,
  },

  // Forty years of ringing the same bell at six in the morning. It doesn't join anybody: it has a council.
  tollwether: {
    name: 'Tollwether', element: 'moss',
    stats: stats(48, 12, 14, 12, 14, 7, 10, 13),
    moves: [
      { id: 'wakeUpCall', level: 1 },
      { id: 'dingDong', level: 1 },
      { id: 'firstStone', level: 8 },
      { id: 'draught', level: ANSWER_LEVEL },
      ...curriculum('moss'),
    ],
    recruitRate: 0.3,
  },

  // Grown up, a family has about 136 in total, and 147 at the very best. These have 190 to 200, and no family.
  fafnirvana: legend('fafnirvana', 'iron', stats(68, 17, 21, 20, 22, 11, 14, 17), 'letItGo', 'holyPeace', 'innerFire'),
  itzamnesia: legend('itzamnesia', 'lore', stats(66, 14, 19, 24, 23, 12, 16, 18), 'longCount', 'tipOfTheTongue', 'twentyTwelve'),
  krakendelabra: legend('krakendelabra', 'tide', stats(76, 18, 19, 22, 19, 17, 12, 12), 'theDeepEnd', 'candlelitDinner', 'allHands'),
  cerberest: legend('cerberest', 'ember', stats(72, 23, 21, 16, 21, 18, 12, 14), 'dogDays', 'sleepingDogs', 'headsIWin'),
  ragnarook: legend('ragnarook', 'dusk', stats(62, 22, 17, 23, 18, 21, 19, 18), 'twilightOfTheOdds', 'castling', 'endOfTheWorld'),
};

/** Everything added up. It says how much somebody has, and not how good they are at using it. */
export const totalOf = (species: SpeciesId): number => Object.values(SPECIES[species].stats).reduce((sum, stat) => sum + stat, 0);
/** The most that anybody gets to without being a legend. */
export const mortalBest = (): number => Math.max(...(Object.keys(SPECIES) as SpeciesId[]).filter((id) => !SPECIES[id].legendary).map(totalOf));

export const STRONG = 1.6;
export const WEAK = 0.6;

/**
 * Attacker -> what it beats. Each one beats two and loses to two, so no element is simply best, and each has a reason you can remember:
 * fire takes the leaves and melts the iron, roots drink the water and split the rock, water puts out the fire and ruins the books,
 * wind blows out candles and cools the soup, rock stops the wind and blunts the blade, iron mows the lawn and keeps ghosts away,
 * night turns castles into ruins and the milk sour, knowledge explains the ghost and forecasts the weather,
 * and one more cup turns water into tea and professors into poets.
 */
export const BEATS: Record<ElementId, readonly ElementId[]> = {
  plain: [],
  ember: ['moss', 'iron'],
  moss: ['tide', 'stone'],
  tide: ['ember', 'lore'],
  gale: ['ember', 'brew'],
  stone: ['gale', 'iron'],
  iron: ['moss', 'dusk'],
  dusk: ['stone', 'brew'],
  lore: ['dusk', 'gale'],
  brew: ['tide', 'lore'],
};

const YOUNGER = new Map((Object.keys(SPECIES) as SpeciesId[]).flatMap((id) => (SPECIES[id].evolution?.into ? [[SPECIES[id].evolution.into, id] as const] : [])));

export const youngerOf = (species: SpeciesId): SpeciesId | undefined => YOUNGER.get(species);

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
