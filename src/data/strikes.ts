import type { MoveId } from '../core/types.ts';

/*
 * What an attack looks like. There are far more moves than anybody could animate one by one, so each one picks a gesture,
 * and its element fills in the rest: the colour, and what flies around. Thirteen gestures times ten elements is plenty.
 */
export const GESTURES = {
  /** One honest hit. */
  thump: ['nudge', 'elbowGrease', 'hotFoot', 'strikeWhileHot', 'tickOff', 'brushOff', 'tableLeg', 'paddle', 'bucket', 'wrongTurn', 'coldFeet', 'stonewall'],
  /** So fast that you only see where it has been. */
  dash: ['tipOfTheTongue', 'upTheFlue', 'rocketStart', 'shortCut', 'earlyAlarm', 'tailwind', 'lastStraw', 'offTheMap', 'gateCrash'],
  slash: ['strawWhip', 'rakeOver', 'reapWhatYouSow', 'offTheTop', 'closeShave', 'swordInTheComb', 'cleanSweep', 'coatOfArms', 'fieldSurgery', 'hiddenFees', 'needlepoint', 'outOfContext'],
  /** Something big, from above. */
  slam: ['castling', 'bellyFlop', 'roofSlam', 'fullHouse', 'topDrawer', 'seatOfPower', 'slamShut', 'hammerAndTongs', 'ironFist', 'hotIron', 'moveMountains', 'upperCrust', 'breadwinner', 'waterHammer', 'wrenchLoose', 'firmHandshake', 'throwTheBook', 'unabridged', 'hostileTakeover', 'landslide'],
  bite: ['headsIWin', 'openWide', 'openGrill', 'trickNoTreat', 'bigScare', 'canOpener', 'skeletonInTheCloset', 'hostileGardening', 'upTheNose'],
  /** Many small ones. */
  flurry: ['allHands', 'doubleShot', 'recount', 'measureTwice', 'smallChange', 'strikeTwelve', 'hotRolls', 'buzzOff', 'jumpingJack', 'fiveADay', 'roadworks', 'rushHour', 'mobRule', 'popQuiz', 'cableStitch', 'twelveCourses', 'nervesOfSteel', 'midnightOvertime', 'spillTheBeans'],
  /** One thing, thrown. */
  bolt: ['cinders', 'quill', 'pebble', 'looseScrew', 'firstStone', 'longShot', 'wickFlick', 'hotHeaded', 'rootVegetable', 'potShot', 'crackpot', 'bitterPill', 'bitterBeans', 'poisonPen', 'redInk', 'castVote', 'footnote', 'overdueNotice', 'broadside', 'gunboatDiplomacy', 'funeralWreath', 'inkBlot', 'hotTopic', 'finalNail'],
  stream: ['burningZeal', 'slowBurn', 'hotWax', 'pepperMill', 'infernalRelish', 'lighthouse', 'coldShower', 'sluice', 'millrace', 'rinse', 'smallLeak', 'mainsPressure', 'undertow', 'draught', 'hotAir', 'hotSoup', 'soupOfTheDay', 'highPour', 'lukewarmTea', 'oneForTheRoad'],
  rain: ['longCount', 'letItGo', 'unanimous', 'hayFever', 'lightDrizzle', 'downpour', 'soakedThrough', 'muckSpreading', 'heapOfTrouble', 'sparkler', 'grandFinale', 'spellingTest', 'finalExam', 'wellActually', 'secretRecipe', 'deathByChocolate', 'restInPieces', 'biblicalBarbecue', 'lateBloomer', 'weatherWarning', 'rockBottom'],
  wave: ['dogDays', 'theDeepEnd', 'highWater', 'floodgate', 'chanceOfFlood', 'windOfChange', 'hedgeYourBets', 'burningBridges', 'glazedOver', 'strongStuff'],
  /** Sound, or something else you can't hold on to. */
  rings: ['candlelitDinner', 'wakeUpCall', 'clang', 'deadRinger', 'eveningService', 'dingDong', 'shrillNote', 'slowMovement', 'fullOrchestra', 'crescendo', 'plainSpeaking', 'backInMyDay', 'waggleDance', 'signalFire', 'condolences', 'darkThoughts', 'heavyMetal'],
  whirl: ['twilightOfTheOdds', 'perfectStorm', 'stormInATeacup', 'holeInTheSky', 'smokeScreen', 'badDream', 'bumpInTheNight', 'rotAndRuin', 'tangledUp', 'fabricOfReality', 'natureCalls', 'forceMajeure', 'plotTwist'],
  /** Out of the ground, with a circle around it. For whoever has waited all fight to do this. */
  burst: ['twentyTwelve', 'innerFire', 'endOfTheWorld', 'daybreak', 'theBigBang', 'blowYourTop', 'spontaneousCombustion', 'curtainCall', 'averageApocalypse', 'deepRoots', 'theWholeWorld', 'pothole', 'kilnTime', 'geologicalGrudge', 'underSiege', 'meltdown', 'sixFeetUnder', 'lightsOut', 'morningAfter', 'risingDamp'],
} as const satisfies Record<string, readonly MoveId[]>;
export type Gesture = keyof typeof GESTURES;

const found = new Map(Object.entries(GESTURES).flatMap(([gesture, moves]) => moves.map((move) => [move as MoveId, gesture as Gesture] as const)));
/** The tests make sure that every move that hurts is in the list, once. */
export const gestureOf = (move: MoveId): Gesture => found.get(move) ?? 'thump';

/** For these, whoever attacks goes over there in person. */
export const UP_CLOSE: ReadonlySet<Gesture> = new Set<Gesture>(['thump', 'dash', 'slash', 'bite', 'flurry', 'slam']);
