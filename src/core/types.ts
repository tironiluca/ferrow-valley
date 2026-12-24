export type ElementId = 'plain' | 'ember' | 'moss' | 'tide';
/** One line per family, from small to grown. The two on their own at the end have their reasons. */
/** One line per family, from small to grown. The two on their own at the end have their reasons. */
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
  | 'lancelynx' | 'ballotross';

export type MoveId =
  // For everybody, and for whoever needs an answer to another element.
  | 'nudge' | 'cinders' | 'hotFoot' | 'quill' | 'hayFever' | 'coldShower' | 'bucket'
  // A trade, used in anger: young, grown, and fully grown.
  | 'burningZeal' | 'grandFinale' | 'castVote'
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
  | 'heroicPose' | 'patchUp' | 'longShot' | 'floodgate' | 'recount' | 'landslide' | 'digIn' | 'upTheFlue' | 'bellyFlop' | 'puppyEyes'
  | 'earlyAlarm' | 'muckSpreading' | 'secondHelping' | 'canOpener' | 'lockUp' | 'dingDong' | 'waggleDance' | 'houseCall' | 'bigScare'
  | 'glazedOver' | 'rocketStart' | 'upTheNose' | 'signalFire' | 'condolences' | 'tangledUp' | 'fiveADay' | 'measureTwice' | 'doubleShot'
  | 'lookingFabulous' | 'soakedThrough' | 'inkBlot' | 'waterHammer' | 'redInk' | 'crescendo' | 'compoundInterest' | 'shortCut';

/** What an individual creature wants from you. Recruiting is reading this correctly. */
export type Want = 'meal' | 'rest' | 'company';

/** What is in your satchel. Using something takes your turn, like everything else that is worth doing. */
export const ITEMS = ['tea', 'salts', 'biscuit', 'trumpet'] as const;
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

/** Names and descriptions live in src/text, one file per language. */
export interface Move {
  id: MoveId;
  element: ElementId;
  /** body: Attack against Defence. spirit: Spirit against Resolve. This has nothing to do with the element. */
  by: 'body' | 'spirit';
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
  /** Moves unlock by level, so there is something to look forward to. */
  moves: readonly { id: MoveId; level: number; until?: number }[];
  /** Without `into`, it starts to change at that level and then decides not to. */
  evolution?: { level: number; into?: SpeciesId };
  /** 1 = normal. Lower is harder to convince. */
  recruitRate: number;
  legendary?: boolean;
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
  /** Points put into each stat, and points still to spend. One point per level gained. */
  training: Training;
  points: number;
  /** The level at which you last said "not yet" to evolving. It asks again after the next level. */
  waitedAt?: number;
}
