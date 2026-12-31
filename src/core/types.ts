/** Every element beats two others and loses to two others, except for plain, which has no opinion. See BEATS in data/creatures.ts. */
export const ELEMENTS = ['plain', 'ember', 'moss', 'tide', 'gale', 'stone', 'iron', 'dusk', 'lore', 'brew'] as const;
export type ElementId = (typeof ELEMENTS)[number];
/** One line per family, from small to grown. The three on their own at the end have their reasons. */
export type SpeciesId =
  | 'thatchling' | 'gableback' | 'mansaurd'
  | 'wickit' | 'lampyre' | 'beamoth'
  | 'weirling' | 'weirwolf' | 'fenriver'
  | 'tickadee' | 'clockatoo' | 'grandfeather'
  | 'turnibble' | 'harevest' | 'jackalantern'
  | 'canoodle' | 'barkentine' | 'dreadnoodle'
  | 'peatchick' | 'compostrich' | 'mulchiraptor'
  | 'hedgelock' | 'portcupine' | 'drawbristle'
  | 'bobbinsect' | 'arachknit' | 'tarantuloom'
  | 'doughmouse' | 'bruinoche' | 'ursourdough'
  | 'scaredycrow' | 'scarecrew' | 'scarecrowd'
  | 'beeswhacks' | 'bumblaze' | 'waxcalibur'
  | 'paprigka' | 'hamburner' | 'swinferno'
  | 'sparrocket' | 'crackaw' | 'peacrackatoa'
  | 'stewt' | 'axoladle' | 'gourmander'
  | 'apothecarp' | 'barracurer' | 'sturgeneral'
  | 'shrimpoo' | 'lobstyler' | 'crabarossa'
  | 'tadstool' | 'croakabinet' | 'toadthrone'
  | 'drizzelly' | 'umbrellyfish' | 'tempestacle'
  | 'tinkerrier' | 'ironmongrel' | 'cerburnace'
  | 'kindlekid' | 'cabrazier' | 'ibexplosion'
  | 'potmole' | 'tarmole' | 'moletorway'
  | 'dingbat' | 'belfright' | 'cathedracula'
  | 'fawneral' | 'cariburial' | 'moosoleum'
  | 'quetzel' | 'quetzalcoat' | 'quetzalcoatlas'
  | 'ocelatte' | 'jaguarnache' | 'balamocha'
  | 'claygator' | 'crockodile' | 'kilnosaur'
  | 'acorntant' | 'squirrency' | 'treasurrel'
  | 'owlphabet' | 'owlmanac' | 'owlmighty'
  | 'recordadder' | 'oboa' | 'symphython'
  | 'squidoodle' | 'calamarchive' | 'manuskraken'
  | 'dripphin' | 'narwrench' | 'leviatap'
  | 'sootkit' | 'smokestoat' | 'stoatosphere'
  | 'lancelynx' | 'ballotross' | 'tollwether'
  // Nobody's family, nobody's trade. See src/data/legends.ts.
  | 'fafnirvana' | 'itzamnesia' | 'krakendelabra' | 'cerberest' | 'ragnarook';

export type MoveId =
  // For everybody, and for whoever needs an answer to another element.
  | 'nudge' | 'cinders' | 'hotFoot' | 'quill' | 'hayFever' | 'coldShower' | 'bucket'
  | 'draught' | 'pebble' | 'looseScrew' | 'badDream' | 'wellActually' | 'lukewarmTea'
  // What everybody of an element, or with an interest in it, can learn later on. From handy to unreasonable.
  | 'elbowGrease' | 'secondWind' | 'plainSpeaking' | 'firmHandshake' | 'averageApocalypse'
  | 'slowBurn' | 'smokeScreen' | 'hotTopic' | 'spontaneousCombustion' | 'biblicalBarbecue'
  | 'lateBloomer' | 'deepRoots' | 'hedgeYourBets' | 'hostileGardening' | 'natureCalls'
  | 'coldFeet' | 'undertow' | 'risingDamp' | 'forceMajeure' | 'chanceOfFlood'
  | 'hotAir' | 'tailwind' | 'windOfChange' | 'weatherWarning' | 'stormInATeacup'
  | 'stonewall' | 'firstStone' | 'rockBottom' | 'moveMountains' | 'geologicalGrudge'
  | 'strikeWhileHot' | 'nervesOfSteel' | 'heavyMetal' | 'ironFist' | 'finalNail'
  | 'skeletonInTheCloset' | 'bumpInTheNight' | 'darkThoughts' | 'midnightOvertime' | 'lightsOut'
  | 'footnote' | 'moralOfTheStory' | 'outOfContext' | 'unabridged' | 'plotTwist'
  | 'spillTheBeans' | 'oneForTheRoad' | 'strongStuff' | 'secretRecipe' | 'morningAfter'
  // A trade, used in anger: young, grown, and fully grown.
  | 'burningZeal' | 'grandFinale' | 'curtainCall' | 'castVote' | 'wakeUpCall'
  | 'strawWhip' | 'roofSlam' | 'fullHouse'
  | 'wickFlick' | 'lighthouse' | 'daybreak'
  | 'sluice' | 'millrace' | 'highWater'
  | 'tickOff' | 'strikeTwelve' | 'backInMyDay'
  | 'rootVegetable' | 'reapWhatYouSow' | 'trickNoTreat'
  | 'paddle' | 'broadside' | 'gunboatDiplomacy'
  | 'rakeOver' | 'heapOfTrouble' | 'rotAndRuin'
  | 'slamShut' | 'gateCrash' | 'underSiege'
  | 'needlepoint' | 'cableStitch' | 'fabricOfReality'
  | 'hotRolls' | 'upperCrust' | 'breadwinner'
  | 'lastStraw' | 'coatOfArms' | 'mobRule'
  | 'hotWax' | 'buzzOff' | 'swordInTheComb'
  | 'pepperMill' | 'openGrill' | 'infernalRelish'
  | 'sparkler' | 'jumpingJack' | 'theBigBang'
  | 'hotSoup' | 'soupOfTheDay' | 'twelveCourses'
  | 'bitterPill' | 'openWide' | 'fieldSurgery'
  | 'rinse' | 'offTheTop' | 'closeShave'
  | 'tableLeg' | 'topDrawer' | 'seatOfPower'
  | 'lightDrizzle' | 'downpour' | 'perfectStorm'
  | 'hotIron' | 'hammerAndTongs' | 'meltdown'
  | 'hotHeaded' | 'burningBridges' | 'blowYourTop'
  | 'pothole' | 'roadworks' | 'rushHour'
  | 'clang' | 'deadRinger' | 'eveningService'
  | 'funeralWreath' | 'sixFeetUnder' | 'restInPieces'
  | 'wrongTurn' | 'offTheMap' | 'theWholeWorld'
  | 'bitterBeans' | 'highPour' | 'deathByChocolate'
  | 'potShot' | 'crackpot' | 'kilnTime'
  | 'smallChange' | 'hiddenFees' | 'hostileTakeover'
  | 'spellingTest' | 'popQuiz' | 'finalExam'
  | 'shrillNote' | 'slowMovement' | 'fullOrchestra'
  | 'poisonPen' | 'overdueNotice' | 'throwTheBook'
  | 'smallLeak' | 'wrenchLoose' | 'mainsPressure'
  | 'brushOff' | 'cleanSweep' | 'holeInTheSky'
  // One each, and none of them is just more damage.
  | 'unanimous' | 'heroicPose' | 'patchUp' | 'longShot' | 'floodgate' | 'recount' | 'landslide' | 'digIn' | 'upTheFlue' | 'bellyFlop' | 'puppyEyes'
  | 'earlyAlarm' | 'muckSpreading' | 'secondHelping' | 'canOpener' | 'lockUp' | 'dingDong' | 'waggleDance' | 'houseCall' | 'bigScare'
  | 'glazedOver' | 'rocketStart' | 'upTheNose' | 'signalFire' | 'condolences' | 'tangledUp' | 'fiveADay' | 'measureTwice' | 'doubleShot'
  | 'lookingFabulous' | 'soakedThrough' | 'inkBlot' | 'waterHammer' | 'redInk' | 'crescendo' | 'compoundInterest' | 'shortCut'
  // What legends do. Three each, and nobody can teach them.
  | 'letItGo' | 'holyPeace' | 'innerFire' | 'theDeepEnd' | 'candlelitDinner' | 'allHands' | 'endOfTheWorld' | 'castling' | 'twilightOfTheOdds'
  | 'longCount' | 'tipOfTheTongue' | 'twentyTwelve' | 'dogDays' | 'sleepingDogs' | 'headsIWin';

/** What an individual creature wants from you. Recruiting is reading this correctly. */
export const WANTS = ['meal', 'rest', 'company'] as const;
export type Want = (typeof WANTS)[number];

/** What is in your satchel. Using something takes your turn, like everything else that is worth doing. */
export const ITEMS = [
  'tea', 'nectar', 'stew', 'salts', 'feather', 'trumpet', 'porridge', 'aegis', 'net', 'bolt', 'biscuit', 'apple',
  // Not for a fight
  'fig', 'spark', 'candle', 'lantern', 'cap', 'sandal',
] as const;
export type ItemId = (typeof ITEMS)[number];

/** What you put an offer in. Better vows are more convincing, and rarer. */
export type VowKind = 'plain' | 'solemn' | 'gold';

/**
 * The stats you can train. Each one is half of a contest, so none of them means anything without looking at the other side:
 *   attack against defence      moves with claws, teeth and shovels
 *   spirit against resolve      moves with fire, water and nerve
 *   speed against speed         who goes first, and who gets out of the way
 *   luck against luck           lucky hits
 *   charm against resolve       vows
 * HP is left out: it helps against everything, so it would be the right answer every time.
 */
export const TRAINED_STATS = ['attack', 'defence', 'spirit', 'resolve', 'speed', 'luck', 'charm'] as const;
export type TrainedStat = (typeof TRAINED_STATS)[number];
export type Stats = Record<'hp' | TrainedStat, number>;
export type Training = Record<TrainedStat, number>;
/** What somebody was born with, as a percentage of what is normal for the species. See core/gifts.ts. */
export type Gifts = Record<keyof Stats, number>;

/** What a move does besides damage. Most of these bend the dice instead of just adding power. */
export type Effect =
  | { kind: 'heal'; ratio: number }
  | { kind: 'glory'; amount: number }
  /** Roll the damage dice twice, keep the better. */
  | { kind: 'lucky' }
  /** The target's next attack rolls twice and keeps the worse. */
  | { kind: 'jinx' }
  /** The next hit you take is much weaker. Always goes first, or it would come too late. */
  | { kind: 'brace' }
  /** Always goes first, however slow you are. */
  | { kind: 'first' }
  /** Points out where it hurts: the next hit on the target is a lucky one. */
  | { kind: 'mark' }
  /** Goes for the soft spot: whichever is lower, Defence or Resolve. */
  | { kind: 'pierce' }
  /** The next vow goes down better. */
  | { kind: 'sway' }
  /** Half of the damage comes back as HP. */
  | { kind: 'drain' };

export type Way = 'body' | 'spirit';

/** Names and descriptions live in src/text, one file per language. */
export interface Move {
  id: MoveId;
  element: ElementId;
  /** body: Attack against Defence. spirit: Spirit against Resolve. This has nothing to do with the element. */
  by: Way;
  /** 0 = not an attack. */
  power: number;
  /** 0..1. A move with 1 can't be dodged either. */
  accuracy: number;
  effect?: Effect;
}

/** The "class": shared, read-only design data. */
export interface Species {
  /** A proper name, so it is the same in every language. */
  name: string;
  element: ElementId;
  /** Stats at level 5. See statsOf() for how they grow. */
  stats: Stats;
  /** What there is to learn, and at which level. The first one is its trade. `replaces`: the same thing again, only bigger. */
  moves: readonly { id: MoveId; level: number; replaces?: MoveId }[];
  /** Without `into`, it starts to change at that level and then decides not to. */
  evolution?: { level: number; into?: SpeciesId };
  /** 1 = normal. Lower is harder to convince. */
  recruitRate: number;
  legendary?: boolean;
  /** Doesn't show what it can do all at once: this share of its stats at first, and all of them by that level. */
  wakes?: { from: number; share: number; by: number };
  /** Lights up this many tiles around you on a dark road. */
  glow?: number;
}

/** The "instance": one particular creature. Plain data, so saving the game is JSON.stringify. */
export interface Creature {
  species: SpeciesId;
  level: number;
  xp: number;
  hp: number;
  want: Want;
  gifts: Gifts;
  /** The ones it has ready, five at most. It can know many more: see repertoire() in core/moves.ts. */
  moves: MoveId[];
  /** Learned, but there was no room. You are asked about these after the fight. */
  offered: MoveId[];
  /** How often each stat has taken a leap. Nobody chooses these: see core/practice.ts. */
  training: Training;
  /** What it has picked up from those it has beaten since its last leap. */
  lessons: Training;
  /** The level at which you last said "not yet" to evolving. It asks again after the next level. */
  waitedAt?: number;
  /** You have marked it. Nobody says goodbye to one of these before you take that back. Older saves simply have none. */
  favourite?: boolean;
  /** Its number in the bands you have written down: see core/bands.ts. Whoever isn't in one has none. */
  badge?: number;
}
