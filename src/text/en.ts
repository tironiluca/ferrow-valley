import { type Effect, type ElementId, type ItemId, type MoveId, type SpeciesId, type Stats, type TrainedStat, type VowKind, type Want, type Way } from '../core/types.ts';
import type { Haunt } from '../data/map.ts';
import { MAX_LEVEL } from '../core/formulas.ts';
import { SPECIES } from '../data/creatures.ts';
import { BEASTS } from '../data/legends.ts';
import type { Grade } from '../core/gifts.ts';
import type { StepId } from '../core/progress.ts';
import type { Sort } from '../core/team.ts';
import type { SkillId } from '../data/skills.ts';
import type { TaughtId, WonderId } from '../data/wonders.ts';
import type { GearId } from '../data/smithy.ts';
import { later } from './later.en.ts';
import { legends } from './legends.en.ts';

/*
 * Every word the player can read, in English. This file also decides which texts exist: the other languages have the type
 * `Messages`, so a missing translation does not compile.
 *
 * Texts with something to fill in are functions, because grammar differs: Italian needs articles, English needs plurals.
 * Lines in (brackets) are nobody's voice. Creature names are proper names, so they stay the same in every language.
 */

const name = (id: SpeciesId): string => SPECIES[id].name;
const points = (n: number, kind = ''): string => `${n} ${kind}point${n === 1 ? '' : 's'}`;

const elements: Record<ElementId, string> = { plain: 'plain', ember: 'ember', moss: 'moss', tide: 'tide', gale: 'gale', stone: 'stone', iron: 'iron', dusk: 'dusk', lore: 'lore', brew: 'brew' };
/** What a move does besides hitting. One line per kind of effect, so two moves that do the same can't say something different. */
const effect = (effect: Effect): string => {
  if (effect.kind === 'heal') return effect.ratio >= 0.5 ? 'heals a lot' : 'heals';
  if (effect.kind === 'glory') return `+${effect.amount} glory`;
  return {
    lucky: 'rolls twice, keeps the best',
    jinx: 'spoils its next roll',
    brace: 'softens the next hit',
    first: 'always goes first',
    mark: 'the next hit is lucky',
    pierce: 'finds the soft spot',
    sway: 'helps the next vow',
    drain: 'half comes back as HP',
  }[effect.kind];
};

const wonders: Record<WonderId, string> = { light: 'Fire of Prometheus', knot: 'Gordian Knot', boulder: 'Rock of Sisyphus', ferry: 'Charon’s Ferry', leap: 'Leap of Icarus', doubt: 'Cassandra’s Doubt' };
/** Two kinds of creature for everything, except for light: you either glow or you don't. */
const wonderers: Record<WonderId, string> = {
  light: 'somebody who glows', knot: 'somebody of ember or iron', boulder: 'somebody of stone or moss', ferry: 'somebody of tide or brew', leap: 'somebody of gale or plain', doubt: 'somebody of lore or dusk',
};

const vows: Record<VowKind, string> = { plain: 'Plain vow', solemn: 'Solemn vow', gold: 'Gold-edged vow' };

/** An id never changes once it has been in somebody's save. The name can, and some of them have found religion since. */
const moves: Record<MoveId, string> = {
  nudge: 'Nudge',
  cinders: 'Cinders',
  hotFoot: 'Hot Foot',
  quill: 'Barbed Remark',
  hayFever: 'Hay Fever',
  coldShower: 'Cold Shower',
  bucket: 'Kick the Bucket',
  draught: 'Nasty Draught',
  pebble: 'Pebble in the Shoe',
  looseScrew: 'Loose Screw',
  badDream: 'Bad Dream',
  wellActually: 'Well, Actually',
  lukewarmTea: 'Lukewarm Tea',
  elbowGrease: 'Elbow Grease',
  secondWind: 'Second Wind',
  plainSpeaking: 'Plain Speaking',
  firmHandshake: 'Firm Handshake',
  averageApocalypse: 'Average Ragnarök',
  slowBurn: 'Slow Burn',
  smokeScreen: 'Smoke Screen',
  hotTopic: 'Hot Topic',
  spontaneousCombustion: 'Stolen Fire',
  biblicalBarbecue: 'Biblical Barbecue',
  lateBloomer: 'Late Bloomer',
  deepRoots: 'Deep Roots',
  hedgeYourBets: 'Hedge Your Bets',
  hostileGardening: 'Hostile Gardening',
  natureCalls: 'Nature Calls',
  coldFeet: 'Cold Feet',
  undertow: 'Undertow',
  risingDamp: 'Rising Damp',
  forceMajeure: 'Poseidon’s Bad Mood',
  chanceOfFlood: 'Slight Chance of Flood',
  hotAir: 'Hot Air',
  tailwind: 'Tailwind',
  windOfChange: 'Wind of Change',
  weatherWarning: 'Zeus, Probably',
  stormInATeacup: 'Storm in a Teacup',
  stonewall: 'Stonewall',
  firstStone: 'Cast the First Stone',
  rockBottom: 'Rock Bottom',
  moveMountains: 'Wrath of Sisyphus',
  geologicalGrudge: 'Geological Grudge',
  strikeWhileHot: 'Strike While It’s Hot',
  nervesOfSteel: 'Nerves of Steel',
  heavyMetal: 'Heavy Metal',
  ironFist: 'Iron Fist, No Glove',
  finalNail: 'The Final Nail',
  skeletonInTheCloset: 'Skeleton in the Closet',
  bumpInTheNight: 'Bump in the Night',
  darkThoughts: 'Dark Thoughts',
  midnightOvertime: 'The Wild Hunt',
  lightsOut: 'Lights Out, Everybody',
  footnote: 'Footnote',
  moralOfTheStory: 'Moral of the Story',
  outOfContext: 'Quoted Out of Context',
  unabridged: 'The Entire Odyssey',
  plotTwist: 'Trojan Horse',
  spillTheBeans: 'Spill the Beans',
  oneForTheRoad: 'One for the Road',
  strongStuff: 'Nectar of the Gods',
  secretRecipe: 'Secret Recipe',
  morningAfter: 'The Morning After',
  burningZeal: 'Burning Zeal',
  grandFinale: 'Grand Finale',
  curtainCall: 'Curtain Call',
  castVote: 'Cast a Vote',
  wakeUpCall: 'Wake-up Call',
  strawWhip: 'Straw Whip',
  roofSlam: 'Raise the Roof',
  fullHouse: 'Full House',
  wickFlick: 'Wick Flick',
  lighthouse: 'Lighthouse',
  daybreak: 'Daybreak',
  sluice: 'Sluice',
  millrace: 'Millrace',
  highWater: 'High Water',
  tickOff: 'Tick Off',
  strikeTwelve: 'Strike Twelve',
  backInMyDay: 'Back in My Day',
  rootVegetable: 'Root Vegetable',
  reapWhatYouSow: 'Reap What You Sow',
  trickNoTreat: 'Trick, No Treat',
  paddle: 'Paddle',
  broadside: 'Broadside',
  gunboatDiplomacy: 'Gunboat Diplomacy',
  rakeOver: 'Rake Over',
  heapOfTrouble: 'Heap of Trouble',
  rotAndRuin: 'Rot and Ruin',
  slamShut: 'Slam Shut',
  gateCrash: 'Gate Crash',
  underSiege: 'Under Siege',
  needlepoint: 'Needlepoint',
  cableStitch: 'Cable Stitch',
  fabricOfReality: 'Fabric of Reality',
  hotRolls: 'Hot Rolls',
  upperCrust: 'Upper Crust',
  breadwinner: 'Breadwinner',
  lastStraw: 'Last Straw',
  coatOfArms: 'Coat of Arms',
  mobRule: 'Mob Rule',
  hotWax: 'Hot Wax',
  buzzOff: 'Buzz Off',
  swordInTheComb: 'Sword in the Comb',
  pepperMill: 'Pepper Mill',
  openGrill: 'Grill Seeker',
  infernalRelish: 'Infernal Relish',
  sparkler: 'Sparkler',
  jumpingJack: 'Jumping Jack',
  theBigBang: 'The Big Bang',
  hotSoup: 'Hot Soup',
  soupOfTheDay: 'Soup of the Day',
  twelveCourses: 'Twelve Courses',
  bitterPill: 'Bitter Pill',
  openWide: 'Open Wide',
  fieldSurgery: 'Field Surgery',
  rinse: 'Rinse and Repeat',
  offTheTop: 'Off the Top',
  closeShave: 'Close Shave',
  tableLeg: 'Table Leg',
  topDrawer: 'Top Drawer',
  seatOfPower: 'Seat of Power',
  lightDrizzle: 'Light Drizzle',
  downpour: 'Downpour',
  perfectStorm: 'Perfect Storm',
  hotIron: 'Hot Iron',
  hammerAndTongs: 'Hammer and Tongs',
  meltdown: 'Meltdown',
  hotHeaded: 'Hot Headed',
  burningBridges: 'Burning Bridges',
  blowYourTop: 'Blow Your Top',
  pothole: 'Pothole',
  roadworks: 'Roadworks',
  rushHour: 'Rush Hour',
  clang: 'Clanger',
  deadRinger: 'Dead Ringer',
  eveningService: 'Evening Service',
  funeralWreath: 'Funeral Wreath',
  sixFeetUnder: 'Six Feet Under',
  restInPieces: 'Rest in Pieces',
  wrongTurn: 'Wrong Turn',
  offTheMap: 'Off the Map',
  theWholeWorld: 'The Whole World',
  bitterBeans: 'Bitter Beans',
  highPour: 'High Pour',
  deathByChocolate: 'Death by Chocolate',
  potShot: 'Pot Shot',
  crackpot: 'Crackpot',
  kilnTime: 'Kiln Time',
  smallChange: 'Small Change',
  hiddenFees: 'Charon’s Fare',
  hostileTakeover: 'Midas Touch',
  spellingTest: 'Spelling Test',
  popQuiz: 'Pop Quiz',
  finalExam: 'Final Exam',
  shrillNote: 'Shrill Note',
  slowMovement: 'Slow Movement',
  fullOrchestra: 'Full Orchestra',
  poisonPen: 'Poison Pen',
  overdueNotice: 'Overdue Notice',
  throwTheBook: 'Throw the Book',
  smallLeak: 'Sprung a Leak',
  wrenchLoose: 'Wrench Loose',
  mainsPressure: 'Mains Pressure',
  brushOff: 'Brush-Off',
  cleanSweep: 'Clean Sweep',
  holeInTheSky: 'Hole in the Sky',
  heroicPose: 'Heroic Pose',
  compoundInterest: 'Dragon’s Hoard',
  patchUp: 'Patch Up',
  secondHelping: 'Second Helping',
  houseCall: 'House Call',
  condolences: 'Condolences',
  fiveADay: 'Five a Day',
  longShot: 'Long Shot',
  bigScare: 'Big Scare',
  bellyFlop: 'Belly Flop',
  landslide: 'Landslide',
  waterHammer: 'Water Hammer',
  crescendo: 'Crescendo',
  floodgate: 'Floodgate',
  muckSpreading: 'Muck Spreading',
  glazedOver: 'Glazed Over',
  tangledUp: 'Tangled Up',
  inkBlot: 'Ink Blot',
  recount: 'Recount',
  dingDong: 'Ding Dong',
  measureTwice: 'Measure Twice',
  doubleShot: 'Double Shot',
  digIn: 'Dig In',
  lockUp: 'Lock Up',
  upTheFlue: 'Up the Flue',
  earlyAlarm: 'Early Alarm',
  rocketStart: 'Rocket Start',
  shortCut: 'Short Cut',
  waggleDance: 'Waggle Dance',
  signalFire: 'Signal Fire',
  redInk: 'Red Ink',
  canOpener: 'Can Opener',
  upTheNose: 'Up the Nose',
  soakedThrough: 'Soaked Through',
  puppyEyes: 'Puppy Eyes',
  lookingFabulous: 'Looking Fabulous',
  letItGo: 'Let It Go',
  holyPeace: 'Hoard and Peace',
  innerFire: 'Inner Fire',
  theDeepEnd: 'The Deep End',
  candlelitDinner: 'Candlelit Dinner',
  allHands: 'All Hands on Deck',
  twilightOfTheOdds: 'Twilight of the Odds',
  castling: 'Castling',
  endOfTheWorld: 'The End of the World',
};

/** One value per rank, so a line never promises something the rules don't do. The numbers themselves are in src/data/skills.ts. */
const byRank = (...values: string[]) => (rank: number): string => values[rank - 1]!;
/** The same, but starting with what you have before the smith has touched it. */
const gearRank = (...values: string[]) => (rank: number): string => values[rank]!;

const skills: Record<SkillId, { name: string; detail: (rank: number) => string }> = {
  softShoes: { name: 'Hermes’ Slippers', detail: byRank('30% fewer encounters', 'Half as many encounters', '70% fewer encounters') },
  loudWhistle: { name: 'Siren Song', detail: byRank('30% more encounters', '60% more encounters', 'Twice as many encounters') },
  packedLunch: { name: 'Packed Ambrosia', detail: byRank('8% HP back after a battle', '15% HP back after a battle', '25% HP back after a battle') },
  deepPockets: { name: 'Horn of Plenty', detail: byRank('33% of wins leave you an item', '41% of wins leave you an item', '50% of wins leave you an item') },
  nightSchool: { name: 'Chiron’s Night School', detail: byRank('8% more XP', '16% more XP', '25% more XP') },
  goodExample: { name: 'Greek Chorus', detail: byRank('Those who watch earn 60% of the XP', 'Those who watch earn 70% of the XP', 'Those who watch earn 80% of the XP') },
  steadyHand: { name: 'Aim of Odysseus', detail: byRank('One hit in four rolls twice, keeps the best', 'Every second hit rolls twice, keeps the best', 'Three hits in four roll twice, keep the best') },
  luckyCape: { name: 'Fortuna’s Cape', detail: byRank('4% more lucky hits', '8% more lucky hits', '12% more lucky hits') },
  stiffUpperLip: { name: 'A Dip in the Styx', detail: byRank('10% chance to hold on with 1 HP', '20% chance to hold on with 1 HP', '30% chance to hold on with 1 HP') },
  earlyBird: { name: 'Rosy-Fingered Dawn', detail: byRank('Start battles with 1 more glory') },
  silverTongue: { name: 'Voice of Orpheus', detail: byRank('Vows are 10% more convincing', 'Vows are 20% more convincing', 'Vows are 30% more convincing') },
  smallTalk: { name: 'Loki’s Excuses', detail: byRank('Wrong vows go down 40% better', 'Wrong vows go down 80% better', 'Wrong vows go down more than twice as well') },
  finePrint: { name: 'Ariadne’s Thread', detail: byRank('20% chance to get a refused vow back', '35% chance to get a refused vow back', '50% chance to get a refused vow back') },
  oldStories: { name: 'Old Sagas', detail: byRank('The legend is twice as likely', 'The legend is three times as likely', 'The legend is four times as likely') },
};

/** `used` is what happens when you take it out, `found` when it turns up, in the grass or on a map. */
const items: Record<ItemId, { name: string; detail: string; used: string; found: string }> = {
  tea: { name: 'Flask of Tea', detail: '60% of its HP back', used: 'You pour a cup. The battle waits. It’s that kind of valley.', found: 'You find a flask of tea. Still warm. You don’t ask.' },
  nectar: { name: 'Vintage Nectar', detail: 'All of its HP back, and a clear head', used: 'You uncork the nectar. The label says: SERVES ONE GOD.', found: 'You find a jar of nectar. Somebody on a very high mountain is going to be furious.' },
  stew: { name: 'Valkyries’ Stew', detail: 'Everybody standing gets half their HP back', used: 'You ladle out the stew. It tastes of glory, and of turnip.', found: 'You find a whole pot of stew. Carrying it looks less heroic than you had hoped.' },
  salts: { name: 'Smelling Salts', detail: 'Gets somebody back on their feet, with 75% of their HP', used: 'You open the smelling salts. Everybody takes a step back.', found: 'You find some smelling salts. By the smell.' },
  feather: { name: 'Phoenix Feather', detail: 'Everybody who has fallen gets up again, with all of their HP', used: 'You hold up the feather. It bursts into flames. So does your sleeve.', found: 'You find a red feather. It has been ash at least twice.' },
  trumpet: { name: 'Small Trumpet', detail: 'Fills your glory to the brim', used: 'You blow your own trumpet. Somebody has to.', found: 'You find a small trumpet. Your ballad could use one.' },
  porridge: { name: 'Porridge of Hercules', detail: 'Hits 50% harder, until you switch', used: 'You hand over the porridge. It’s gone in one bite. So is the spoon.', found: 'You find a bowl of porridge. The label says: ONE LABOUR PER SPOON.' },
  aegis: { name: 'Aegis (a Pot Lid)', detail: 'The next 3 hits on your side do half the damage', used: 'You raise the Aegis. On the inside it still says SOUP.', found: 'You find a pot lid. In the right light, it’s the shield of a goddess.' },
  net: { name: 'Net of Hephaestus', detail: 'It misses two turns. Works once on everybody', used: 'You throw the net. It was made to catch two gods at once, so there’s room.', found: 'You find a golden net. There’s a hole in it the shape of a god, neatly mended.' },
  bolt: { name: 'Second-Hand Thunderbolt', detail: 'Half of the HP it has left. Never strikes twice', used: 'You throw the thunderbolt. You were supposed to let go a little earlier.', found: 'You find a thunderbolt. One careful owner.' },
  biscuit: { name: 'A Good Biscuit', detail: 'The next vow is twice as convincing', used: 'You hold out a biscuit. It looks at the biscuit. It looks at you, differently.', found: 'You find a biscuit. A good one. You put it away quickly.' },
  apple: { name: 'Golden Apple', detail: 'Nobody can turn down the next vow', used: 'You hold out the golden apple. It says: FOR THE FAIREST. It has never had that in writing before.', found: 'You find a golden apple. Last time somebody gave one away, there was a war about it.' },
  fig: { name: 'Fig of Knowledge', detail: 'One level up, just like that', used: 'It eats the fig. It looks at you as if it had just understood something about you.', found: 'You find a fig. It seems to know who you are.' },
  spark: { name: 'Spark of Prometheus', detail: 'Everything it was born with gets 3% better, up to 120%', used: 'You open the jar. The spark jumps over, and for a moment you can see it burning in there.', found: 'You find a spark in a jar. Somebody has stolen it, and then punched holes in the lid.' },
  cap: { name: 'Cap of Hades', detail: 'Nobody notices you for 150 steps', used: 'You put on the cap. Nobody can see you. You wave, to make sure.', found: 'You find an invisible cap. With your foot.' },
  sandal: { name: 'One Winged Sandal', detail: 'Takes all of you back to the last kettle', used: 'You put on the sandal. One foot flies home. The rest of you follows.', found: 'You find a sandal with a wing on it. Just the one.' },
};

const jobs: Record<SpeciesId, string> = {
  lancelynx: 'Squire. The only creature in the valley still at its post.',
  thatchling: 'Roofer. Patches thatch and naps under it.',
  gableback: 'Shelter. In bad weather, small creatures queue up outside.',
  mansaurd: 'A whole street, out for a walk. The rent is reasonable.',
  wickit: 'Lamplighter. Does the whole village in four minutes.',
  lampyre: 'Night watch. You can read by it from across the river.',
  beamoth: 'Lighthouse. Ships in the next valley steer by it. The next valley has no sea.',
  weirling: 'Mill hand. Keeps the wheel turning and the river polite.',
  weirwolf: 'River warden. At full moon it turns the wheel by itself.',
  fenriver: 'The river, in person. It would like a word about the dam.',
  tickadee: 'Timekeeper. Right to the second, and it wants you to know.',
  clockatoo: 'Town clock. Repeats itself every hour.',
  grandfeather: 'Remembers when. Remembers all of it. Sit down.',
  turnibble: 'Greengrocer. Small, and holding on. You are not getting it back.',
  harevest: 'Harvester. Reaps, sows, and won’t say which one it’s here for.',
  jackalantern: 'Runs the harvest festival. You are cordially invited to run too.',
  canoodle: 'Ferry dog. Takes you across, and leans on you the whole way.',
  barkentine: 'Captain. A ship and a dog, and no patience for the difference.',
  dreadnoodle: 'Admiral. Three decks, forty guns, and one bow, on its head.',
  peatchick: 'Gardener. Things grow on it. It counts that as work.',
  compostrich: 'Head gardener. Nothing is ever thrown away, including your lunch.',
  mulchiraptor: 'Turns the soil. Turns everything.',
  hedgelock: 'Locksmith. Those aren’t spines. Those are keys.',
  portcupine: 'Gatekeeper. You can come in. You can’t come in quickly.',
  drawbristle: 'Castle. The moat was its idea. So was what lives in the moat.',
  bobbinsect: 'Tailor. Not an insect. Has stopped explaining.',
  arachknit: 'Knitter. Knit one, pull two, never seen again.',
  tarantuloom: 'Weaver. The pattern was finished years ago. There is always room for one more.',
  doughmouse: 'Baker’s apprentice. Leave it somewhere warm, and come back to twice as much.',
  bruinoche: 'Master baker. Soft on the inside. Also soft on the outside.',
  ursourdough: 'A loaf that has been rising for a hundred years. Do not open the oven.',
  scaredycrow: 'Scarecrow. Nobody thought this through.',
  scarecrew: 'Scarecrows. Three of them in one coat. The one at the bottom has questions.',
  scarecrowd: 'Nobody knows how many. They took a vote on it, and it scattered.',
  beeswhacks: 'Candle-maker. Makes the wax, the wick and the noise.',
  bumblaze: 'Boxer. Undefeated. Mostly by leaving first.',
  waxcalibur: 'Whoever pulls the sword from the candle gets wax on everything.',
  paprigka: 'Spice merchant. It sold you the mild one. It’s watching to see how that goes.',
  hamburner: 'Grill cook. The special is hot. The regular is also hot.',
  swinferno: 'A stampede of one. It turns out that one is enough.',
  sparrocket: 'Firework. Goes up like Icarus. Comes down like Icarus.',
  crackaw: 'Laughs before the bang. That is how you know which way to run.',
  peacrackatoa: 'Grand finale. The tail is loaded. The look on its face is the fuse.',
  stewt: 'Kitchen hand. That is the soup pot. It is also the bath.',
  axoladle: 'Cook. Everybody gets seconds, whether they want them or not.',
  gourmander: 'Food critic. Has never sent anything back. Has never had to.',
  apothecarp: 'Village doctor. The medicine tastes terrible. That is how you know.',
  barracurer: 'Surgeon. It won’t hurt a bit. It will hurt all at once.',
  sturgeneral: 'Chief of medicine. Forty years, and never lost a patient. Misplaced one.',
  shrimpoo: 'Hairdresser. Lather. Rinse. It has forgotten the third thing.',
  lobstyler: 'Stylist. Everybody leaves looking better. Nobody leaves without paying.',
  crabarossa: 'Barber. Seven seas, one razor. Has never touched the beard.',
  tadstool: 'Carpenter. It already has four legs. It is only missing the frog.',
  croakabinet: 'Cabinet maker. Everything in it is in order. The flies are under F.',
  toadthrone: 'It didn’t take the throne. The throne took a while to grow back.',
  drizzelly: 'Waters the fields. A small, personal rain. It doesn’t want to talk about it.',
  umbrellyfish: 'Umbrella. Opens when it wants to. Closes when you least want it to.',
  tempestacle: 'Weather. You were warned, in the sense that it got dark.',
  tinkerrier: 'Tinker. If it isn’t broken, give it a minute.',
  ironmongrel: 'Blacksmith. Bends horseshoes straight, to relax.',
  cerburnace: 'Foundry. One head to hold, one to hammer, one to disagree.',
  kindlekid: 'Fire starter. Two horns, two matches. Don’t let it scratch its head.',
  cabrazier: 'Keeps the mountain fire. Nobody asked it to carry it. It carries it.',
  ibexplosion: 'The mountain used to be higher.',
  potmole: 'Road mender. Fills in holes. Digs slightly more than it fills.',
  tarmole: 'Road crew. Flattens things by sitting on them.',
  moletorway: 'All roads lead to it. It built them that way.',
  dingbat: 'Night bell. Nobody ordered one. The whole valley has one.',
  belfright: 'Bell tower. Rings at midnight. Rings at noon. Rings if you look at it.',
  cathedracula: 'The acoustics are excellent. You will be heard screaming from every seat.',
  fawneral: 'Undertaker. Brings flowers, and stays a little longer than everybody else.',
  cariburial: 'Gravedigger. Digs carefully. Remembers every name.',
  moosoleum: 'Monument. Visiting hours are always.',
  quetzel: 'Explorer. Went round itself twice, and is calling it a discovery.',
  quetzalcoat: 'Expedition leader. Feathers on the outside, coat on the outside of that. Nobody mentions the sleeves.',
  quetzalcoatlas: 'Holds up the world. Drew it, too. Your village is the small stain on the left.',
  ocelatte: 'Chocolatier. Has had nine. Is fine. Is absolutely fine.',
  jaguarnache: 'Pours from a great height, the way it was always done. Never explains the floor.',
  balamocha: 'The throne is made of chocolate. Nobody has asked twice.',
  claygator: 'Potter. It had a whole kitchen to choose from, and this is the helmet it wanted.',
  crockodile: 'China shop. Everything in it is handmade. Everything out of it is broken.',
  kilnosaur: 'Fired once, at a thousand degrees. It is still cooling down.',
  acorntant: 'Guards a hoard. Counts acorns. Yours, mostly.',
  squirrency: 'Money changer. Knows what everything costs, and what you had in your pocket.',
  treasurrel: 'Sleeps on its hoard, like a dragon. Owns the river, on paper. The river hasn’t been told.',
  owlphabet: 'Teacher. Knows all twenty-five letters, and will not be corrected.',
  owlmanac: 'Publishes next year’s weather, and marks yours accordingly.',
  owlmighty: 'There will be a test. It has been on the calendar for two thousand years.',
  recordadder: 'Musician. Plays one tune. By now, so do you.',
  oboa: 'Sad songs, mostly. It hugs you until they are over.',
  symphython: 'Four movements. You are in the third.',
  squidoodle: 'Scribe. Takes notes. Takes yours, too.',
  calamarchive: 'Keeper of the scrolls. Everything ever written down here. It would like you to lower your voice.',
  manuskraken: 'Librarian. Overdue books are its favourite kind.',
  dripphin: 'Plumber. Fixes leaks. Is one.',
  narwrench: 'Pipe fitter. One horn. Fits everything. Loosens most of it.',
  leviatap: 'Turned on once, in the year of the first flood. The two are related.',
  sootkit: 'Chimney sweep. Goes up grey and comes down black.',
  smokestoat: 'Master sweep. Every chimney in Tallow draws better when it is in a good mood.',
  stoatosphere: 'There is a small hole in the sky. It says it was like that when it got here.',
  ballotross: 'Keeper of the urn. She counted the votes, and she is not telling.',
  tollwether: 'It woke the valley at six for forty years. Then, one night, it woke it early.',
  fafnirvana: 'Guarded a hoard for a thousand years, and then let go of it. Now it guards the feeling.',
  krakendelabra: 'Has laid the table at the bottom of the lagoon every night for nine hundred years. You were the first to sit down.',
  ragnarook: 'The end of the world. It arrived on time and found it cancelled, so it’s free at the moment.',
};

/** The three things you can vow, and the behaviour that gives away which one it wants. The detail is on the button, so it says who it is for. */
const offers: Record<Want, { label: string; detail: string; tells: readonly string[] }> = {
  meal: {
    label: 'A hot meal',
    detail: 'For somebody hungry',
    tells: ['It keeps glancing at your lunch.', 'Its stomach growls. It pretends that was thunder.'],
  },
  rest: {
    label: 'Proper rest',
    detail: 'For somebody tired',
    tells: ['It yawns in the middle of glaring at you.', 'It is leaning on a tree and hoping you won’t notice.'],
  },
  company: {
    label: 'Good company',
    detail: 'For somebody lonely',
    tells: ['It keeps looking over its shoulder for someone.', 'It edges closer whenever you talk.'],
  },
};

/** Every stat is half of a contest, so the detail says what it wins you. */
const stats: Record<'hp' | TrainedStat, { name: string; detail: string }> = {
  hp: { name: 'HP', detail: 'Stays on its feet for longer' },
  attack: { name: 'Attack', detail: 'Attack moves hit harder' },
  defence: { name: 'Defence', detail: 'Attack moves hurt less' },
  spirit: { name: 'Spirit', detail: 'Spirit moves hit harder' },
  resolve: { name: 'Resolve', detail: 'Spirit moves hurt less' },
  speed: { name: 'Speed', detail: 'Goes first, dodges more' },
  luck: { name: 'Luck', detail: 'More lucky hits, fewer for them' },
  charm: { name: 'Charm', detail: 'Its vows are more convincing' },
};

export const en = {
  elements,
  vows,
  moves,
  effect,
  skills,
  items,
  jobs,
  offers,
  stats,

  common: {
    level: (n: number) => `Lv\u00a0${n}`,
    creature: (id: SpeciesId, level: number) => `${name(id)}, Lv\u00a0${level}`,
    hp: (hp: number, max: number) => `${hp}/${max} HP`,
    back: 'Back',
    done: 'Done',
    close: 'Close',
  },

  hud: {
    leads: 'Leads the party',
    makeLead: 'Tap to put in the lead',
    view: { topdown: 'View: top-down', iso: 'View: isometric' },
    menu: (toSpend: number) => (toSpend > 0 ? `Menu (${toSpend} to spend)` : 'Menu'),
  },

  menu: {
    vows: (held: Record<VowKind, number>) => `Vows: ${held.plain} plain, ${held.solemn} solemn, ${held.gold} gold-edged.`,
    team: 'Team and Guild',
    teamDetail: 'Who comes along (T)',
    satchel: 'Satchel',
    satchelDetail: (count: number) => (count > 0 ? `${count} thing${count === 1 ? '' : 's'} in it` : 'Some string and a button'),
    nails: (n: number, metSmith: boolean) => `Nails: ${n}${metSmith || n === 0 ? '' : '. Somebody must want these'}.`,
    skills: 'Skills',
    skillsDetail: (toSpend: number) => (toSpend > 0 ? `${toSpend} to spend (K)` : 'Swap for free (K)'),
    wonders: 'Wonders',
    wondersDetail: (known: number, all: number) => `${known} of ${all} learned`,
    noHandbook: 'You need the Handbook',
    book: 'Roll of Honour',
    bookDetail: (met: number, all: number) => `${met} of ${all} met`,
    progress: 'Progress',
    progressDetail: (percent: number, laurels: number | undefined) => `${percent}%${laurels === undefined ? '' : `, ${laurels} of 10 laurels`}`,
    chart: 'Elements',
    chartDetail: 'Who beats whom, and why',
    guide: 'How it works',
    guideDetail: 'Vows, food and rest (H)',
    language: 'Language',
    restart: 'New game',
    restartDetail: 'The legend starts over',
  },

  progress: {
    title: (percent: number) => `Your legend so far: ${percent}%.`,
    wild: (level: number) => (level < MAX_LEVEL ? `Creatures in the wild grow up to level ${level}. Every chapter and every laurel makes them bolder.` : 'Creatures in the wild grow as far as they like now.'),
    ledges: 'The Labours: ten ledges, ten laurels',
    unknown: 'Somewhere up in the hills is a thing with ten steps. You haven’t found it yet.',
    states: { won: 'Won', next: 'Next', later: 'Later' },
    /** The heading of the chart. Everything you have done, as if somebody were already singing it. */
    chart: 'What your ballad is made of',
    how: 'Every bar starts where the one above it stopped. Pick one to see what’s in it.',
    earned: 'In the ballad',
    left: 'Still to be sung',
    total: 'So far',
    steps: { story: 'The story', labours: 'The Labours', duels: 'Other duels', honour: 'Roll of Honour', levels: 'Your best six', skills: 'Skills', smith: 'The smith', lamps: 'Lamps' } satisfies Record<StepId, string>,
    counts: {
      story: (n, of) => `${n} of ${of} chapters`,
      labours: (n, of) => `${n} of ${of} laurels`,
      duels: (n, of) => `${n} of ${of} won`,
      honour: (n, of) => `${n} of ${of} met`,
      levels: (n, of) => `average level ${n} of ${of}`,
      skills: (n, of) => `${n} of ${of} at their best`,
      smith: (n, of) => `${n} of ${of} improvements`,
      lamps: (n, of) => `${n} of ${of} lit`,
    } satisfies Record<StepId, (n: number, of: number) => string>,
    points: (name: string, count: string, points: number, worth: number) => `${name}: ${count}. That’s ${points} of ${worth} points.`,
  },

  restart: { prompt: 'Start again from the first day? This deletes your save.', no: 'Keep playing', yes: 'Start again' },

  book: {
    title: (met: number, all: number, seen: number) => `Roll of Honour. ${met} of ${all} met, ${seen} seen.`,
    unknown: '???',
    onlySeen: 'Seen, not met.',
    /** Where to look for somebody you haven't met. An empty page with a hint on it is an invitation. */
    where: {
      meadow: 'Village, tall grass',
      reeds: 'Village, reeds',
      grass: 'Commons, tall grass',
      wheat: 'Commons, wheat',
      pond: 'Commons, pond',
      camp: 'North road, by the kettle',
      dark: 'North road, in the dark',
      thicket: 'Slightly Further, tall grass',
      maize: 'Slightly Further, maize',
      lagoon: 'Slightly Further, lagoon',
      town: 'Somewhere in Tallow',
      legend: 'Tall grass, for the patient',
      grown: 'Somebody grows into this',
      heights: 'High Meadow, in the square',
      fafnirvana: `High Meadow, between the houses. In spring, with ${BEASTS.fafnirvana.laurels} laurels`,
      krakendelabra: `Slightly Further, by the island. In spring, with ${BEASTS.krakendelabra.laurels} laurels`,
      ragnarook: `The dam, where the Oxbough stood. In spring, with all ${BEASTS.ragnarook.laurels} laurels`,
    } satisfies Record<Haunt, string> as Record<Haunt, string>,
  },

  team: {
    title: 'The whole team. Press somebody to swap them, change their moves, or have a word.',
    party: (count: number, limit: number) => `With you: ${count} of ${limit}`,
    lodge: (count: number) => `At the Guild: ${count}`,
    sort: (by: Sort): string => `Sorted by ${{ level: 'level', grade: 'grade', element: 'element', newest: 'arrival' }[by]}`,
    sortDetail: 'Press for another order',
    swap: 'Swap in',
    swapDetail: 'The party is full: pick who makes room',
    swapWho: (id: SpeciesId) => `${name(id)} is packed and ready. Who stays at the Guild instead?`,
    goodbye: 'Say goodbye',
    goodbyeDetail: 'It goes back to its own saga',
    cannotLeave: 'It isn’t going anywhere',
    goodbyeSure: (id: SpeciesId, level: number) => `${name(id)}, level ${level}, leaves for good. Are you sure?`,
    goodbyeYes: 'Goodbye, and thank you',
    goodbyeNo: 'No, stay',
    left: (id: SpeciesId) => `${name(id)} shakes your hand, twice, and goes back to its own saga. On its own terms, this time.`,
    /** The lowest grade you want. The joke is on you: nobody has asked for yours. */
    wanted: (grade: Grade) => `Lowest grade wanted: ${grade}`,
    wantedDetail: (grade: Grade): string => (grade === 'F' ? 'Everybody is welcome' : 'If somebody joins with less, you get asked'),
    wantedTitle: 'What is the lowest grade you want by your side? Nobody has brought up yours.',
    everybody: 'Everybody is welcome',
    belowIt: (n: number) => (n === 0 ? 'Nobody at the Guild is below' : `${n} at the Guild below`),
    below: (id: SpeciesId, grade: Grade, wanted: Grade) => `${name(id)} is a grade ${grade}, and you asked for ${wanted} or better. It has already unpacked. What do you say?`,
    belowStays: 'A grade isn’t everything',
    clear: (n: number) => `Say goodbye to ${n}`,
    clearDetail: (grade: Grade) => `Everybody at the Guild below ${grade}`,
    clearSure: (names: readonly string[], more: number) => `${names.join('; ')}${more > 0 ? `; and ${more} more` : ''}. They leave for good. Are you sure?`,
    clearYes: (n: number) => (n === 1 ? 'Yes, goodbye' : `Yes, goodbye to all ${n}`),
    clearNo: 'No, everybody stays',
    cleared: (n: number): string => (n === 1 ? 'It packs, waves, and is home by supper. You have got lost on that road twice.' : 'They leave in a neat line, chatting. None of them looks back. You wave for quite a while.'),
    member: (id: SpeciesId, level: number) => `${name(id)}, level ${level}.`,
    nextLevel: (xp: number, level: number) => `${xp} XP to level ${level}`,
    fullyGrown: 'Fully grown.',
    stirs: (level: number) => `Something stirs at level ${level}.`,
    info: 'Profile',
    infoDetail: 'Stats and grade',
    moves: 'Moves',
    movesDetail: (ready: number, known: number) => `${ready} ready, ${known} learned`,
    movesTitle: (id: SpeciesId, ready: number, slots: number) => `${name(id)} has ${ready} of ${slots} moves ready. Press one to change that. Nothing it has learned is ever lost.`,
    ready: 'ready',
    /** On a move that you can't put away. */
    lastAttack: 'It has to be able to do something',
    noRoom: 'Put another one away first',
    nextMove: (level: number) => `It learns something new at level ${level}.`,
    bring: 'Bring along',
    bringDetail: 'Joins the party',
    sendHome: 'Send home',
    sendHomeDetail: 'Waits at the Guild',
    squireStays: 'It looks at you. No',
    nobodyElse: 'Nobody else can stand',
    change: 'Let it change',
    changeDetail: 'It has been waiting',
    lead: 'Put in the lead',
    leadDetail: 'Goes first in battle',
    sentHome: (id: SpeciesId) => `Your party is full, so the ${name(id)} goes ahead to the Guild. You can swap in the team menu.`,
  },

  skillBook: {
    title: (free: number, used: number, slots: number) => `${points(free, 'skill ')} to spend. ${used} of ${slots} slots in use.`,
    nextPoint: (wins: number) => `The next point comes after ${wins === 1 ? 'one more victory' : `${wins} more victories`}. New friends, duels and chapters pay at once.`,
    /** Next to the name in the list. */
    inUse: 'in use',
    price: (cost: number) => points(cost),
    highest: 'Highest rank',
    rank: (rank: number, max: number) => `Rank ${rank} of ${max}`,
    now: (detail: string) => `Now: ${detail}.`,
    next: (rank: number, detail: string) => (rank === 1 ? `${detail}.` : `Rank ${rank}: ${detail}.`),
    learn: (rank: number): string => (rank === 1 ? 'Learn it' : 'Improve it'),
    costs: (cost: number, affordable: boolean) => (affordable ? `For ${points(cost)}` : `Needs ${points(cost)}`),
    use: 'Use it',
    useDetail: 'Swapping is free',
    noSlot: 'All slots are taken',
    notYet: 'You have to learn it first',
    putAway: 'Put it away',
    putAwayDetail: 'You keep what you learned',
  },

  /** Learning something with five moves in hand. */
  learning: {
    ask: (id: SpeciesId, move: MoveId, slots: number) => `${name(id)} has learned ${moves[move]}! But only ${slots} moves come to mind in a fight. Which one goes?`,
    instead: 'takes its place',
    skip: (move: MoveId) => `Leave ${moves[move]} for later`,
    skipDetail: 'It’s kept. Swap in the team menu',
    done: (id: SpeciesId, old: MoveId, move: MoveId) => `${name(id)} puts away ${moves[old]} and gets out ${moves[move]}.`,
  },

  /** The table of who beats whom, and why. */
  /** Everything in one place, for whoever wants to know. The numbers come from the rules, so this page can't be out of date. */
  guide: {
    title: 'How it works. The last hero’s bookmark is still on page one.',
    what: {
      title: 'What you vow',
      about: (times: number) =>
        `A vow is a promise, so nothing leaves your satchel. Before you press Talk, watch what it does: that’s how it shows what it wants. The right vow works about ${times} times as often as a wrong one.`,
      wants: {
        meal: 'It looks at your lunch, or its stomach growls. Ambrosia, nectar, soup.',
        rest: 'It yawns, or it leans on a tree. Even Atlas gets Sundays off.',
        company: 'It keeps looking for somebody, or comes closer when you talk. Even Hercules took his nephew.',
      } satisfies Record<Want, string> as Record<Want, string>,
    },
    how: {
      title: 'How solemnly you vow it',
      about: 'The same promise, on better paper. Every try uses one up, whatever the answer is. While you’re making a vow, press the button with its name on it to change it.',
      plain: (desk: number) => `The usual one. Your desk always fills you up to ${desk}.`,
      solemn: (rate: number) => `${rate} times as convincing as a plain one. Some are left in the grass after a fight, and some are prizes.`,
      gold: (rate: number) => `${rate} times as convincing as a plain one. There are only a few. Keep them for somebody you may not meet again.`,
    },
    helps: {
      title: 'What else gets you a yes',
      spar: { name: 'Sparring', text: 'The fewer HP it has left, the more it respects you. Nothing counts for more.' },
      charm: 'Whoever is in front does the talking. Some have a way with people, and some have other qualities.',
      glory: { name: 'Glory', text: (percent: number, most: number) => `Each one makes a vow ${percent}% more convincing. You can add up to ${most}.` },
    },
    rest: {
      title: 'Food and rest',
      about: 'This is for those who are with you already. It has nothing to do with vowing somebody a hot meal or proper rest. Food costs a turn in a fight, and nothing between two fights.',
      kettle: { name: 'A rest by the kettle', text: (cups: number) => `Everybody gets all their HP back, at the Guild too, and your flask is filled up to ${cups} cups of tea. It’s free. If you lose, this is where you wake up.` },
    },
    fight: {
      title: 'In a fight',
      attack: 'Wears it down. The number is the damage to expect.',
      talk: 'Makes a vow. If the answer is no, it’s the other side’s turn.',
      items: 'Takes something out of the satchel. Costs a turn.',
      switch: 'Somebody else goes in. Costs a turn, unless somebody has just been knocked over.',
      run: 'Always works, and nobody learns anything from it.',
    },
    shine: {
      title: 'Who is gifted',
      about: 'No two of them are the same. When one joins you, you find out its grade, from F to S+. Before that you only see the light around it. And the best can’t hide it:',
      once: 'Lights up once when you meet it. About one in twenty does.',
      twice: 'Lights up twice. About one in a hundred.',
    },
  },

  chart: {
    title: 'Each element beats two others, and loses to two others. The bards have a song about it. It’s long.',
    beats: 'beats',
    loses: 'loses to',
    nobody: 'nobody',
    why: {
      plain: 'Gets along with everybody. Nobody can remember it at parties.',
      ember: 'Burns leaves and melts iron.',
      moss: 'Drinks water and splits rock. It has time.',
      tide: 'Puts out fires and ruins books.',
      gale: 'Blows out candles and cools the soup.',
      stone: 'Stops the wind and blunts the blade.',
      iron: 'Mows the lawn and keeps ghosts away.',
      dusk: 'Turns castles into ruins and milk into something else.',
      lore: 'Explains the ghost and forecasts the weather.',
      brew: 'Turns water into tea, and professors into poets.',
    } satisfies Record<ElementId, string> as Record<ElementId, string>,
  },

  /** The page about one creature. */
  info: {
    element: (element: ElementId) => `${elements[element][0]!.toUpperCase()}${elements[element].slice(1)}.`,
    /** What to look out for, on both sides. Plain has no enemies and no opinions. */
    matchups: (beats: readonly ElementId[], fears: readonly ElementId[]) =>
      beats.length === 0 ? 'No element is strong or weak against it.' : `Beats ${beats.map((id) => elements[id]).join(' and ')}. Look out for ${fears.map((id) => elements[id]).join(' and ')}.`,
    grade: (grade: Grade) => `Grade ${grade}`,
    /** The joke is on you, never on whoever got the low grade. */
    verdicts: {
      'S+': 'One in a hundred. It could have joined anybody. It has seen your cape, and joined you anyway.',
      S: 'Ballads have been written about less. There is a Hero in this one too, somewhere near the back.',
      A: 'Outstanding. People will assume that you taught it that. Let them.',
      B: 'Better than most. It hasn’t said so. It’s waiting for you to notice.',
      C: 'Exactly as good as you’d expect. That’s more than anybody has said about you.',
      D: 'A bit below the usual. It came along anyway, and so did you, with the same grade.',
      E: 'Small numbers. It has never looked at them. You could learn something from that.',
      F: 'The lowest grade there is. It asked what yours was. You changed the subject.',
    } satisfies Record<Grade, string> as Record<Grade, string>,
    squire: 'Exactly average, all added up. The squire has seen the sums, and would like a second opinion.',
    overall: (id: SpeciesId, percent: number) => `Overall: ${percent}% of the usual ${name(id)}.`,
    value: (stat: keyof Stats, now: number) => (stat === 'hp' ? String(now) : now.toFixed(1)),
    note: 'The mark is what’s usual for its kind, and the percentage is what it was born with. Stats grow by themselves, and some take leaps. Press one to read more.',
    about: (stat: keyof Stats, gift: number, leaps: number) =>
      `${stats[stat].name}. ${stats[stat].detail}. Born ${gift === 0 ? 'exactly average' : `${Math.abs(gift)}% ${gift > 0 ? 'above' : 'below'} average`}${stat === 'hp' ? '.' : `, and ${leaps === 0 ? 'no leaps since' : leaps === 1 ? 'one leap since' : `${leaps} leaps since`}.`}`,
    /** Right after somebody joined. Until then the letter is a question mark. */
    revealed: (id: SpeciesId) => `(You write down everything you know about ${name(id)}.)`,
    unknown: 'Grade unknown until it joins you',
  },

  /** What the smith improves: what it does at each rank, and what she says when it's done. Numbers in src/data/smithy.ts. */
  gear: {
    sword: { name: 'Sword', detail: gearRank('It’s for pointing', 'Your team hits 4% harder', 'Your team hits 8% harder', 'Your team hits 12% harder'), made: 'Sharper. That end is for pointing. The other end is for you.' },
    shield: { name: 'Shield', detail: gearRank('It’s mostly rust', 'Your team takes 4% less damage', 'Your team takes 8% less damage', 'Your team takes 12% less damage'), made: 'I took the dents out. The ones from the stairs, too.' },
    helmet: { name: 'Helmet', detail: gearRank('It’s a saucepan', '25% fewer lucky hits against you', '50% fewer lucky hits against you', '75% fewer lucky hits against you'), made: 'It covers more of your face now. Everybody was in favour.' },
    boots: { name: 'Boots', detail: gearRank('They squeak', 'They miss you 3% more often', 'They miss you 6% more often', 'They miss you 9% more often'), made: 'New soles. You’ll still be late. But you’ll be late sooner.' },
    satchel: { name: 'Satchel', detail: gearRank('Room for 9 of each thing', 'Room for 12 of each thing', 'Room for 15 of each thing', 'Room for 18 of each thing'), made: 'Another pocket. Don’t sit on this one.' },
  } satisfies Record<GearId, { name: string; detail: (rank: number) => string; made: string }> as Record<GearId, { name: string; detail: (rank: number) => string; made: string }>,

  shop: {
    title: (nails: number) => `You have ${nails} nail${nails === 1 ? '' : 's'}. There are more in the grass after every fight.`,
    price: (nails: number) => `${nails} nails`,
    improve: (detail: string) => `Better: ${detail[0]!.toLowerCase()}${detail.slice(1)}`,
    now: (detail: string) => detail,
    finished: 'finished',
    held: (n: number, bag: number) => `You have ${n} of ${bag}`,
    full: 'No room left in the satchel',
  },

  /** Outside of a fight. And whatever is lying around out there. */
  satchel: {
    title: (found: number, all: number) => `What do you take out? You have found ${found} of the ${all} things that are lying around in the valley.`,
    unseen: (steps: number) => `Nobody notices you for another ${steps} step${steps === 1 ? '' : 's'}.`,
    forFights: (detail: string) => `${detail}. For a fight`,
    notNeeded: (detail: string) => `${detail}. Nobody needs it right now`,
    outdoors: (detail: string) => `${detail}. Only works outdoors`,
    who: (item: ItemId) => `${items[item].name}: who gets it?`,
    level: (level: number, next: number) => `Level ${level}, then ${next}`,
    /** A letter, and then the same or a better one. */
    kindled: (id: SpeciesId, before: string, after: string) =>
      before === after ? `${name(id)} stands a little taller. Still a ${after}, but a better one.` : `${name(id)} stands a little taller. From ${before} to ${after}!`,
    capOff: '(The cap slips off. A bird looks at you, and then away, to be polite.)',
    /** Before you find out what it is. */
    lying: 'Somebody has put something down here, and there is nobody around to ask.',
    buried: '(Something is glittering between the stones. You dig with both hands.)',
    buriedCat: '(Lancelynx sits down next to a spot on the ground and studies the sky. You dig.)',
    nose: '(Lancelynx has stopped. Something around here smells interesting. It would like you to think that you noticed.)',
    into: (what: string, detail: string) => `In the satchel: ${what}. ${detail}.`,
    also: (parts: string) => `And next to it: ${parts}.`,
  },

  evolution: {
    ask: (id: SpeciesId) => `${name(id)} is standing very straight. It wants to show you something.`,
    yes: 'Go on, then',
    yesDetail: (id: SpeciesId) => `${name(id)} will change`,
    no: 'Not yet',
    noDetail: 'It can wait. Ask it from the team menu',
    changing: (id: SpeciesId) => `${name(id)} is changing...`,
    changingAgain: (id: SpeciesId) => `${name(id)} is changing again. You take a step back. Further than last time.`,
    changed: (from: SpeciesId, into: SpeciesId) => `${name(from)} is now a ${name(into)}!`,
  },

  battle: {
    /** Always starts a sentence. */
    who: (id: SpeciesId, wild: boolean) => (wild ? `The ${name(id)}` : name(id)),
    appears: (id: SpeciesId) => `A wild ${name(id)} steps out to see what you’re made of.`,
    /** Only for the best. What it means is on the page "How it works", and what grade it is stays a secret until it has joined. */
    blinks: (times: number): string => (times === 1 ? 'It lit up, once. You don’t see that every day.' : 'It lit up, twice. You may never see that again.'),
    legendary: [
      'The grass goes quiet. Something very large and very white looks down at you.',
      'It’s the Ballotross. She has a ballot box, and she is guarding it.',
    ],
    boostLesson: [
      'You gain 1 glory every turn. Press Boost to spend up to 3 on one action.',
      'Boosted moves hit harder and miss less. Boosted vows are more convincing.',
    ],
    statsLesson: [
      'Every move runs on Attack or Spirit. Attack has to get through Defence, and Spirit has to get through Resolve.',
      'The other card tells you which one is the soft spot. The number on a move is the damage to expect.',
    ],
    /** The first time you press Talk. There are two questions in that menu, and it looks like one. */
    vowsLesson: [
      'A vow is two choices. First, what: a growling stomach wants a meal, a yawn wants rest, and whoever keeps looking around wants company.',
      'Then, how solemnly. Solemn is 1.5 times as convincing as plain, and gold-edged is 2.5 times. Each of them is used up, whatever the answer is.',
      'And spar first: the fewer HP it has left, the better it listens. You can read all of this again in the menu, under “How it works”.',
    ],
    /** On the other side's card. */
    softSpot: (guard: 'defence' | 'resolve' | undefined) => (guard ? `Soft spot: ${stats[guard].name}` : 'No soft spot'),
    quicker: (theyAre: boolean): string => (theyAre ? 'Quicker than you' : 'Slower than you'),
    /** On a move. The number changes while you add glory. */
    expect: (by: 'body' | 'spirit', damage: number, chance: number) =>
      `${stats[by === 'body' ? 'attack' : 'spirit'].name} ≈${damage}${chance < 0.9 ? `, hits ${Math.round(chance * 100)}%` : ''}`,
    /** The same move in the team menu, where there is nobody to hit. */
    about: (by: Way, power: number, chance: number) => `${stats[by === 'body' ? 'attack' : 'spirit'].name}, power ${power}${chance < 0.95 ? `, hits ${Math.round(chance * 100)}%` : ''}`,
    lucky: 'A blow worth a verse!',
    marked: (who: string) => `${who} has shown where it hurts. The next hit will be a lucky one.`,
    sways: 'It’s warming to you. The next vow will go down better.',
    swaysSure: 'It has forgotten every objection it ever had. The next vow is as good as sworn.',
    /** Whoever is in front does the talking. You only get told if somebody else would be better at it. */
    speaksBadly: (id: SpeciesId) => `${name(id)} does the talking. This isn’t its strong side.`,
    boost: (spend: number) => (spend > 0 ? `Boost ×${spend}` : 'Boost (B)'),
    boostLabel: (spend: number, held: number) => `Boost. Using ${spend} of ${held} glory`,
    savingLesson: [
      'Up here, they save up glory too. You can see it on the card.',
      'With 3, the next hit is a big one. Switch to somebody who can take it, soften the blow, or finish first.',
    ],
    savedUp: 'It has saved up 3 glory. The next hit will be a big one.',
    savedLabel: (held: number) => `Glory saved up: ${held}`,
    gloryLabel: (held: number) => `Your glory: ${held}`,
    strongHere: 'strong here',
    weakHere: 'weak here',

    attack: 'Attack',
    attackDetail: (moves: number) => `${moves} moves`,
    whichMove: 'Which move?',
    talk: 'Talk',
    items: 'Items',
    itemsDetail: (count: number) => (count > 0 ? `${count} in the satchel` : 'The satchel is empty'),
    whichItem: 'What do you take out of the satchel?',
    left: (count: number) => `×${count}`,
    costsTurn: 'Costs a turn, like a move.',
    /** What is still going on because of something you took out. */
    still: {
      cover: (hits: number) => `The Aegis is good for ${hits} more hit${hits === 1 ? '' : 's'}.`,
      strength: 'You can still smell the porridge.',
      swayed: 'It’s listening more closely than usual.',
      sure: 'It can’t turn you down now.',
      held: 'It’s tangled up in the net.',
    },
    reviveWho: 'Who gets the smelling salts?',
    run: 'Run',
    revived: (id: SpeciesId) => `${name(id)} sits up, sneezes, and asks who won.`,
    allRevived: 'Everybody sits up, sneezes, and asks who won.',
    allHeal: 'Everybody looks better already.',
    strengthened: (who: string) => `${who} looks at a mountain, and then at its paws. It hits 50% harder now.`,
    covered: (hits: number) => `The next ${hits} hits will only do half the damage.`,
    caught: (who: string) => `${who} is caught. It won’t fall for that again.`,
    tangled: (who: string) => `${who} is busy with the net.`,
    struck: (who: string) => `${who} has lost half of what it had left. Lightning never strikes twice.`,
    grit: (who: string) => `${who} should have fallen over. Nobody has told it.`,
    vowSaved: 'It didn’t even crease it. You can use that vow again.',
    mood: { listening: 'It is listening', curious: 'It is curious', unmoved: 'It is not impressed yet' },
    noVows: 'No vows left. Write more at your desk',
    underPact: 'It’s bound by a pact',
    /** Nothing gives away what these want, because nobody has asked. */
    pactTells: ['It looks at Tobin before every move.', 'It does what the pact says. Not one thing more.'],
    stepsForward: (id: SpeciesId) => `Tobin nods. The ${name(id)} steps forward.`,
    /** In a duel with somebody who asked for one. */
    stepsUp: (id: SpeciesId) => `The ${name(id)} steps up.`,
    spokenFor: 'It’s happy where it is',
    rivalTells: ['It knows exactly why it’s here.', 'It’s looking for the place where it would hurt.', 'It seems to be enjoying itself.'],
    concedes: (who: string) => `${who} has had enough, and says so.`,
    backInLine: (who: string) => `${who} steps back into line.`,
    whatToVow: 'What do you vow?',
    /** Below the button for the kind. Nobody can tell you which one is right, but you may know what is at stake. */
    vowWorth: (rate: number): string => (rate === 1 ? 'Your desk has more of these.' : `${rate} times as convincing as a plain one.`),
    vowOdds: (right: number, wrong: number) => `The right vow: ${Math.round(right * 100)}%. A wrong one: ${Math.round(wrong * 100)}%.`,
    vowButton: (kind: VowKind, left: number, canChange: boolean) => `${vows[kind]}, ${left} left${canChange ? ' (V)' : ''}`,

    switch: 'Switch',
    switchDetail: 'Costs a turn',
    sendWho: 'Send in who?',
    sendIn: 'Send it in',
    alreadyOut: 'It’s already out there',
    whoNext: 'Who goes next?',
    fit: (element: ElementId, hp: number) => `${elements[element]}, ${hp} HP`,
    needsKettle: 'Needs the kettle',
    leaveDetail: 'No hard feelings',

    uses: (who: string, move: MoveId, glory: number) => `${who} uses ${moves[move]}${'!'.repeat(glory) || '.'}`,
    misses: 'It misses.',
    strong: 'That really worked.',
    weak: 'That barely did anything.',
    heals: (who: string) => `${who} looks better already.`,
    gainsGlory: (n: number) => `Nobody asked for that. It was magnificent. ${n} more glory.`,
    digsIn: (who: string) => `${who} digs in. The next hit will barely hurt.`,
    jinxed: (who: string) => `${who} is a complete mess. Its next hit will go badly.`,
    wildFaints: (who: string) => `${who} has had enough and wanders off.`,
    allyFaints: (who: string) => `${who} needs a rest.`,
    switchIn: (id: SpeciesId) => `${name(id)}, you’re up.`,
    vow: (offer: Want, kind: VowKind) => `You vow: ${offers[offer].label.toLowerCase()}. ${vows[kind]}, hand on heart.`,
    accepts: (who: string) => `${who} rolls it up and puts it away. It’s part of the team!`,
    notYet: 'It hands the vow back. Tempting, but you haven’t earned it yet.',
    wrongOffer: 'It hands the vow back. That isn’t what it’s after.',
    finds: (kind: VowKind) => `It leaves something in the grass: one ${vows[kind].toLowerCase()}.`,
    levelUp: (id: SpeciesId, level: number) => `${name(id)} is now level ${level}!`,
    learns: (id: SpeciesId, move: MoveId) => `${name(id)} learned ${moves[move]}!`,
    findsNails: (n: number) => `You pick up ${n} nail${n === 1 ? '' : 's'} from the grass.`,
    fled: 'You leave with a swirl of your cape. It catches on a bush.',
    lost: 'Nobody left standing. The ballad will skip this part.',
  },

  world: {
    flask: (cups: number) => `And you fill your flask. ${cups} cups of tea.`,
    /** The first time you walk off the map. A fair warning, from somebody who can read levels. */
    further: ['(The map of the valley ends here, in a neat dotted line.)', '(Lancelynx looks at the tall grass, and then at you. It’s the look it keeps for level eight and above.)'],
    kettle: ['You put the kettle on. Everybody sits down for a bit.', 'The whole party feels better.'],
    wakeUp: ['You wake up next to the kettle. Somebody put a blanket on you.', 'Everyone is rested. Maybe try a different approach.'],
    /** Works whether or not you have met whose blanket it is. */
    wakeUpAtStove: ['You wake up next to a stove, under a blanket that smells of lamp oil.', 'Everyone is rested. Maybe try a different approach.'],
    lampOut: ['A lamp post. Nobody has lit it since the night they left.'],
    lampBurning: ['It’s burning nicely. The moths are back already.'],
    lampLit: (id: SpeciesId) => `(${name(id)} climbs the post, sneezes, and the lamp is lit.)`,
    lampSafe: '(In the light, nobody jumps out at you. They like to see who is coming.)',
    lampFound: (kind: VowKind) => `(Somebody dropped something here in the dark: one ${vows[kind].toLowerCase()}.)`,
    tooDark: ['(You can’t see your own boots. Your squire isn’t moving either.)', '(You need somebody who glows.)'],
    glowsAtHome: '(You know somebody who glows. They’re at the Guild. You can swap in the team menu.)',
    catWaits: ['(Lancelynx sits down on the doorstep. It isn’t coming in.)'],
    enoughVows: 'You have plenty of vows with you.',
    writeVows: (n: number) => `You sit down and vow until the ink runs out. You now have ${n} plain vows.`,
  },

  /*
   * A mock-epic: it borrows the big voice of the old hero poems for small things, such as a loaf of bread. The joke is always on
   * the Hero, never on whoever needs something. When each part is said is decided in src/data/story.ts.
   */
  story: {
    /** Ordinary world: a small room, a new destiny, and a letter you are not opening. */
    intro: [
      'Sing, O Muse, of the mighty Hero of Ferrow Valley!',
      '(The Muse isn’t in today.)',
      'First morning. The Heroes’ Guild, the Olympus of Ferrow Valley, smells of dust, brass polish and cat.',
      'The call said “immediate destiny”. Now you know why: nine days ago, every creature in Ferrow Valley laid down its labours and left.',
      'Same night, same hour, no note. The mill stopped. The lamps went out. The pleas for a hero piled up.',
      'One creature is still at its post: Lancelynx, the Guild cat. It’s your squire. It has not explained itself.',
      'There is a letter in your bag that isn’t for the valley. It’s for you. You know the handwriting. You’ll open it later.',
      '(Arrow keys or WASD to walk, Space to look or talk. Or just tap where you want to go.)',
    ],

    /** What you find when you look at something. The ending is hidden in here, in plain sight. */
    examine: {
      forge: ['The forge. It’s the hottest place in the valley, and the only one that never closed.', '(Lancelynx has found the exact spot where it’s warm and nothing lands on you.)'],
      anvil: ['An anvil. There’s a dent in it in the shape of a hammer.', '(You try to lift it, in case anybody is watching. Nobody was. Now they are.)'],
      crate: ['A crate full of bent nails. Next to it, a much smaller crate full of straight ones.'],
      barrel: ['Water for the hot iron.', '(The mighty Hero sees a mighty Hero in it. It ripples.)'],
      call: [
        'The call you answered. HERO WANTED. IMMEDIATE DESTINY. Own sword preferred.',
        'Somebody stamped it one letter at a time, all slightly crooked. There is a smudge in the corner.',
        '(You don’t own a sword. You have decided not to bring it up.)',
        '(Lancelynx is looking at something else. Very hard.)',
      ],
      rug: ['An ugly rug. It’s the only thing in here without dust on it.', '(Lancelynx has gone the long way round.)'],
      desk: ['The Hero’s desk. Three drawers.', 'The second one is open. There is a cat-shaped dent in it.'],
      shelves: ['Ballads, one for every hero this Guild has had. Somebody left them very tidy.', 'The last one stops halfway through.'],
      pleas: [
        'Nine days of pleas for a hero. Most of them are about gutters. Every one bears the seal: QUEST.',
        '(One says there was a cat stuck up a tree. Lancelynx would like it known that it was not stuck.)',
      ],
      commonsSign: ['THE COMMONS. OPEN TO EVERYBODY. Wheat, pond, tall grass.', '(Under EVERYBODY, in paw prints, there is a very small question mark.)'],
      commonsRules: [
        'COMMANDMENTS OF THE COMMONS. 1. Share the labour. 2. Share the bread. The rest has been scratched out by something with claws.',
        '(Lancelynx says the first two were fine.)',
      ],
      furtherSign: ['SLIGHTLY FURTHER. The map stops here. So did we.', '(Under it, in paw prints, a list of names. Nobody who lives here ever stopped working. They work for themselves.)'],
      pyramid: [
        'A stepped pyramid. Every stone has a number carved in it: bars and dots. Somebody here could count long before the valley could.',
        '(Lancelynx reads the carvings for a while. It nods, twice.)',
      ],
      stairs: [
        'Ninety-one steps on each side. With the one on top that makes three hundred and sixty-five, one for every day of the year.',
        '(The mighty Hero climbs all of them, to plant a flag. The Hero has not brought a flag.)',
        '(The view is excellent. Everybody down there is waving. No. They are waving you down.)',
      ],
      emptyPole: ['A pole, a crossbar and a spare straw hat. The scarecrow has walked out too.', 'The wheat looks relieved.'],
      sign: [
        'TALLOW, 2 HOURS. Under it, in chalk: BRING A LIGHT. Under that, in paw prints, something much longer.',
        '(Lancelynx reads it, and snorts. It doesn’t pass it on.)',
      ],
      floodStone: ['A flood stone. Every line has a year next to it. The highest one is as old as the dam.', 'The water is over all of them.'],
      townDoor: ['Nobody answers. A curtain moves.'],
      hall: ['The town hall. A notice on the door says: PROPHECIES MUST BE APPROVED BEFORE THEY COME TRUE.', 'Nobody has approved it.'],
      oil: ['Lamp oil. Eleven bottles.', 'There is one lamp in the room.'],
      hook: ['A hook on the wall. There is nothing on it.', 'The wallpaper underneath is a different colour, in the shape of a cape.'],
      table: ['Two cups of tea. One is for you.', 'It was poured before you knocked.'],
      lantern: ['A paper lantern. Somebody has painted a different one on every side, in case this one goes out.'],
      smallDoor: ['A round door, exactly as high as a Thatchling. You knock on it with your knees.', '(Somebody inside turns the music down, and waits until you’ve gone.)'],
      longTable: ['A table, laid for everybody. At the end there is one more place, with nobody in it.', '(The cup is clean. Somebody washes it every day.)'],
      looseWheel: ['A mill wheel. It isn’t attached to anything.', '(Lancelynx says they like the sound.)'],
      meadowSign: ['It’s all in paw prints, with a drawing next to each line. A sun. A bed. A loaf. A bed.', '(Lancelynx says these are the commandments.)'],
      labours: {
        sign: ['THE TEN LABOURS. BEGUN A HUNDRED YEARS AGO, TO MEND IT. HERCULES WAS QUICKER.', '(Under that, an arrow pointing down. The stairs go up as well, but none of the myths mention that.)'],
        papers: ['The riddles of the Sphinx, volumes one to nine. The tenth is holding up the table.'],
        desk: ['A desk, promoted to altar. All the offerings have been nailed down.', '(They’re very wet, and very much in order.)'],
        crate: ['A crate. It says: HORSE, WOODEN, LARGE. Something inside is trying not to sneeze.'],
        barrel: ['A barrel with a hole in it, under a drip. It has been nearly full for a hundred years.'],
        bench: ['An anvil, with a hammer hanging over it by a single hair. A label says: DAMOCLES.', '(There used to be something on the anvil. It’s very flat now.)'],
        hut: ['The hut of Atlas. It has one door, one window, and a hundred years of steam.'],
        hutAired: ['The hut of Atlas. It has one door, and one window. The window is open.'],
      },
    },

    /** She is as good at this as she says. The Hero is the one with the saucepan on. */
    smith: {
      hello: [
        'Mind the sparks. Mind the anvil. Mind me.',
        'So you’re the new hero. The call said “own sword preferred”. I’d have preferred it, too. I’ve only got the one.',
        '(She looks at the place where a sword would be. Then she takes one down from the shop sign.)',
        'On loan. It’s blunt, which is safest for everybody. Your lot does the fighting. You point. They hit harder when they can see where.',
        'I don’t take coins. My bellows walked out with the rest, and nothing has been mended since. This valley is dropping nails everywhere.',
        'So bring me nails. After every scuffle there are some in the grass. I’ll make your things better, one at a time.',
        '(You got a sword, on loan. One side of it says OPEN MORNINGS.)',
      ],
      again: ['Nails on the bench. What needs doing?'],
    },

    odda: {
      breakfast: ['Hear that? That’s the sound of breakfast.', 'Take Bram his loaf. He’s up at the north gate, being hungry at people.'],
      /** Once he has had it. It is also the first anybody says about him and that gate. */
      later: ['Hear that? That’s the sound of breakfast.', 'Bram has had his loaf. He says good morning to that gate before he says it to me.'],
      millTurns: [
        'Is that a Weirling? And it came on its own feet?',
        'Mornings only, it says. Fair. I’d have said yes to that nine days ago, if anyone had asked me.',
        'There. She’s turning. Bread in an hour. Take the first loaf up to Bram at the gate.',
        'One more thing. They left this on my step the night they went. It’s all paw prints. I can’t read it.',
        '(Lancelynx reads it. It goes very still.)',
        '(They didn’t run away. They held a vote.)',
        'Well. Take this too. A vow with a gold edge, never used. For somebody important, my mother said. I never met anybody.',
        '(You got a gold-edged vow.)',
      ],
      hello: [
        'New hero, are you? Funny. I didn’t know we’d asked for one.',
        'We haven’t got a dragon. We’ve got a wheel that won’t turn. No wheel, no flour, no bread.',
        'The cart south leaves at noon. Nobody would blame you. The last hero didn’t even say goodbye.',
      ],
      cart: 'The cart is waiting by the bridge.',
      stay: { label: 'Stay', detail: 'It did say immediate destiny', lines: ['Stubborn. Good. The wheel likes stubborn.'] },
      leave: {
        label: 'Take the cart',
        detail: 'This isn’t your problem',
        lines: [
          '(You get as far as the bend. Lancelynx is sitting there. It has dragged your cape all the way, and puts it down.)',
          '(It isn’t blocking the road. It’s only waiting to see what you do.)',
          '(You put the cape back on. There is a leaf on it.)',
          'Back already? I won’t ask. Well. Maybe that’s what’s wrong with us.',
        ],
      },
      alreadyWeirling: ['And that’s a Weirling behind you. Give me a minute. I need to sit down. Then come and talk to me.'],
      findWeirling: ['A Weirling used to run my wheel. You’ll find them in the reeds, over the bridge.'],
      advice: [
        'You can’t just grab one. Spar with it until it respects you, then make it a vow. In writing.',
        'And watch what it does. They always show you what they want. We just stopped looking.',
        'Here. The last hero’s handbook. He left it on my counter and couldn’t look at me.',
        '(You got the Hero’s Handbook. You can now learn skills, and make them better: open the menu, or press K.)',
      ],
    },

    pim: {
      metHer: ['You TALKED to her? What did it say? What was in the box?', '...Oh. That’s not a secret. That’s just manners.'],
      rumour: [
        'I saw a bird. Huge. White. It had a box with a slot in the top.',
        'It only comes out in tall grass, and not often. Singing like a siren helps. So does knowing the old sagas.',
        'And if you walk west across the Commons until the map stops, there’s more. Mum calls it Slightly Further.',
        'Mum says I made it up. I only make things up in ballads.',
      ],
      thatchling: ['You got a Thatchling! That’s going straight into the ballad.', 'In my ballad all your fights are at sunset. It was ten in the morning, but nothing rhymes with that.', 'Weirlings hate those. Moss just drinks them up.'],
      song: [
        'I’m writing your ballad. You haven’t done anything yet, so for now it’s the old one, about the elements. It’s got two verses.',
        'Ember burns moss! Moss drinks tide! Tide puts out ember!',
        'There are ten elements, actually. The whole table is in your menu. It doesn’t rhyme.',
        'Your squire is ember. So don’t take it near the reeds on its own. That’s the second verse.',
        'Thatchlings are moss. They nap in the tall grass right here. They’ve slept through both verses.',
        'And there are loads more on the Commons, out past the Guild. I’ve got a rhyme for nearly all of them.',
      ],
    },

    bram: {
      open: ['Road’s yours. If you find out what they voted for, come back and tell me.'],
      bread: [
        'Halt! Who goes... is that bread? Is that warm bread?',
        'You know that once you’re through there, it stops being our problem and starts being yours?',
        'Best bread in nine days. Also the only bread.',
        'Right. I never saw you. The gate was open when I got here.',
      ],
      tookCart: ['Weren’t you on the noon cart?'],
      closed: [
        'Halt! Road’s closed. No creature to lift the gate, and I’m not doing it on an empty stomach.',
        'Bring me bread and we’ll see how strong I feel.',
      ],
    },

    nell: {
      hello: [
        'A hero? That’s nice. What I ordered was lamp oil.',
        'I sell candles. You’d think this was my big moment. I ran out on the second day.',
        'Only old Mr Quill still has oil. Eleven bottles a month, for one lamp. I don’t ask.',
        'There are three lamps in the square, if somebody you know is in the mood.',
      ],
      thanks: [
        'All three! Look at that. People are standing in the street just to stand in the street.',
        'This has been in my window for years. It’s too good to sell. Give it to somebody difficult.',
        '(You got a gold-edged vow.)',
      ],
      later: ['I had a customer today. He didn’t buy anything. He just wanted to say good evening.'],
    },

    josper: {
      hello: [
        'Come in, quick. You’re letting the dark in.',
        'Quill. Josper Quill. Sit by the stove.',
        'You’ll be the new hero. Your cape is caught in my door. They always do that.',
        'Does the Guild roof still leak? It always leaked on the ballads.',
        'And the cat? Does it still sleep in the second drawer?',
      ],
      drawer: 'You have never told him about a drawer.',
      itDoes: { label: 'It does', detail: 'He seems to need a yes', lines: ['(He nods at his cup for a while.)', 'Good. That’s the warm one.'] },
      howDoYouKnow: {
        label: 'How do you know that?',
        detail: 'You have only just met',
        lines: ['(He pours you more tea. Your cup was full.)', 'Oh, well. Every guild has a cat. Every cat has a drawer.'],
      },
      goodbye: [
        'It didn’t want to come in, I suppose. No. I wouldn’t, either.',
        'You’ll be looking for young Rook, in the square. He has nine of them back, each one bound by a pact. In the sagas that never ends well.',
        'Take some of my paper if you run short. A vow wants good paper. And come back when you’re cold.',
      ],
      /** Instead of the middle one, if you met Tobin first. */
      knowsRook: 'You’ve met young Rook, then. He bound all of his creatures by a pact. In the sagas that never ends well.',
      later: ['Cold again? Sit. The stove likes company.', '(He looks past you, at the window. There is nobody there. There is a tail.)'],
      order: ['So she gave it to you to carry. And sealed it, too.', 'There are two seals in that box. That’s the one that says QUEST.', '(He doesn’t tell you what the other one says.)'],
    },

    tobin: {
      hello: [
        'Ah, the new hero. Tobin Rook, Argonaut, second class. You may lay down your arms. It’s solved.',
        'Nine creatures, nine pacts, sealed for all eternity. Look. Paw print, bottom right.',
        '(You notice that the pact is upside down.)',
        'Four stand guard here, and five at the temple. Nobody has ever attacked it.',
        'That Thatchling is level eleven and still small. They usually grow. I asked the oracle. It said: “Hm.”',
      ],
      again: ['You’re back. The oracle said you would be. It says that to everybody.'],
      demonstration: 'A duel, then? The stars have already decided it. My creatures do exactly what they’re told.',
      show: { label: 'Show me', detail: 'Four of his, one after the other', lines: ['Thatchling, Weirling, Wickit, Sootkit. In that order. It’s in the pact.'] },
      notNow: { label: 'Not now', detail: 'Have a rest first', lines: ['The oracle closes at five. I don’t.'] },
      beaten: [
        'They did everything I said. Everything!',
        '(One of them hasn’t stepped back into line. The Sootkit takes out its pact and tears it carefully down the middle.)',
        '(It looks at you, and waits.)',
        'Can it do that? None of the prophecies mention it.',
      ],
      later: ['I’ve turned one of them the other way up. It makes more sense now. That’s what worries me.'],
    },

    pacts: {
      thatchling: ['(The Thatchling looks straight ahead. There is a number pinned to it: 4.)'],
      weirling: ['(The Weirling is standing in a puddle, and only in the puddle. It must be in the pact.)'],
      wickit: ['(The Wickit could light every lamp in this square. Nobody has told it to.)'],
      wickitLit: ['(The Wickit is looking at the lamps. Somebody else has lit them. It seems it would have liked to.)'],
      sootkit: ['(The Sootkit looks at Tobin before it looks at you. Its number is 9.)'],
      waiting: ['(The Sootkit is holding the two halves of its pact. It isn’t leaving. It isn’t coming, either.)'],
      itIsWaiting: 'It looks at you, and waits.',
      wait: { label: 'Say nothing yet', detail: 'Think about it first', lines: ['(You wait. It waits. It’s better at it than you are.)'] },
      welcome: {
        label: 'Welcome to the legend!',
        detail: 'It’s obvious what it wants',
        lines: [
          '(Its ears go down. It has heard that before, in a different voice.)',
          '(It puts the two halves on the ground, one next to the other, and walks away up the hill.)',
        ],
      },
      free: {
        label: 'You’re free. Go home',
        detail: 'Nobody should own you',
        lines: ['(It looks at the road. It looks at you, a little longer.)', '(Then it does as it’s told. It has had practice.)'],
      },
      ask: {
        label: 'What would you like?',
        detail: 'And then stop talking',
        lines: [
          '(Nobody says anything for quite a while. A shutter opens, to see what the silence is.)',
          '(The Sootkit thinks it over. Then it gives you one half of the pact, and keeps the other.)',
        ],
      },
    },

    /** She has sealed it, so it is a prophecy. Nobody has ever said no to one of those, which is exactly why she calls it that. */
    adela: {
      busy: ['The temple is closed to mortals. My Argonaut is in the square. He missed the ship.', '(She says it to the hill, not to you.)'],
      goAndGetWarm: ['You’re blue, hero. Quill keeps a stove. The house with the light. Fate can wait ten minutes.'],
      order: [
        'You beat Rook. He’ll want that carved in stone.',
        'Then listen. PROPHECY: with the first snow, every creature in Ferrow Valley returns to its post. Signed, A. Ferrow.',
        '(Prophecies don’t usually come signed. She keeps looking up the hill, towards the dam.)',
        'It has to reach them before the snow does. You’re the hero. That makes it a quest.',
        '(She has a seal for that. She uses it.)',
      ],
      holdsItOut: 'She holds out the prophecy.',
      take: { label: 'Take it', detail: 'It says QUEST', lines: ['Good. So somebody in this valley still answers when they’re called.'] },
      cantRead: {
        label: 'They can’t read it',
        detail: 'Does she know that?',
        lines: ['(For a moment she looks at you, and not at the hill.)', 'No. I don’t suppose anybody ever told them what any of it said.'],
      },
      goodbye: ['(You put the prophecy in your bag, next to the letter that isn’t for the valley.)', 'The gate is open. Don’t be long.', '(It almost sounds like a question.)'],
      later: ['The river was on the second step this morning.', '(She isn’t talking to you.)'],
    },

    goals: {
      lookAround: 'Day one of the legend. Have a look around',
      findOdda: 'Find Odda at the mill, up by the river',
      recruit: 'Recruit a Weirling in the reeds, over the bridge',
      bringWeirling: 'Bring the Weirling to Odda at the mill',
      bringBread: 'Bring bread to Bram at the north gate',
      goNorth: 'Take the north road',
      rumour: 'Rumour: a white bird with a ballot box, in the tall grass',
      findLight: 'Too dark to go on. Find somebody who glows: a Wickit, in the tall grass',
      bringLight: 'Too dark to go on. Bring somebody who glows (team menu)',
      followRoad: 'Follow the road up to Tallow, and light the lamps on your way',
      getWarm: 'Tallow is dark and cold. One door has a light under it',
      meetTobin: 'Meet Tobin Rook in the square',
      seeAdela: 'See the Keeper of the Seals, up by the gate',
      uphill: 'Take the prophecy up the hill',
      followTracks: 'Follow the tracks up the hill, through Tallow’s north gate',
      meetTollwether: 'Everybody up here keeps looking at the old ram. Go and introduce yourself',
      labours: (laurels: number) => `The Waterfall: ${laurels} of 10 laurels`,
      complete: 'It’s spring. For once, nothing is written',
    },

    duel: {
      yes: { label: 'Let’s duel', detail: (creatures: number, level: number) => (creatures === 1 ? `One creature, level ${level}` : `${creatures} creatures, up to level ${level}`), lines: [] as readonly string[] },
      no: { label: 'Not now', detail: 'They’ll still be here', lines: [] as readonly string[] },
      /** Spring, and somebody you got to know without one. */
      late: 'The two of you never did have that duel.',
      again: { prompt: 'Another round? There’s nothing left to win, except practice.', label: 'Once more' },
      prize: (parts: string) => `You win ${parts}.`,
      points: (n: number) => points(n, 'skill '),
      nails: (n: number) => `${n} nail${n === 1 ? '' : 's'}`,
      vows: (n: number, kind: VowKind) => `${n} ${vows[kind]}${n === 1 ? '' : 's'}`,
    },

    /** They answered the same call, a little later. Two of them have noticed something about it. */
    chosenOnes: {
      wilmot: {
        hello: [
          'Is this the queue? For the hero. It said immediate destiny, so I left immediately. It’s a very long way.',
          '(You explain that destiny has already chosen. You try to look like one of its better ideas.)',
        ],
        dare: 'Oh. Well, I’ve walked eleven days. We could at least fight for it.',
        beaten: [
          'Right. Yes. I can see why the Fates took you.',
          'Mine had a line at the bottom, though. NO CAT REQUIRED. It was underlined.',
          '(Lancelynx is washing one paw. It has never washed a paw this thoroughly.)',
        ],
        later: ['I’m staying for a bit. Somebody asked me whether I’d like to help with the wheat. Nobody’s ever asked me anything before.'],
      },
      ottoline: {
        hello: [
          'Ottoline Thwack. It said “own sword preferred”, so of course I brought mine. Where’s yours?',
          '(You look at your empty hand, and then, with great interest, at the mountains.)',
          'I’m only waiting for it to get light. How long does that usually take here?',
        ],
        dare: 'We could have a duel in the meantime. It’s warmer than sitting.',
        beaten: ['Without a sword! Is that even allowed?', 'I’d lend you mine. But then I’d be the one without a sword, and look where that gets people.'],
        later: ['Still dark. I’ve started giving the stars names. I’ve seen three, and one of them was a Wickit.'],
      },
      corvin: {
        hello: [
          'Corvin the Magnificent. Chosen One for eleven years, every time immediately.',
          'Eleven years, eleven valleys, eleven prophecies. I’m extremely good at arriving.',
        ],
        dare: 'I’ll fight you for this one. I’ve already got my bag with me. I always do.',
        beaten: ['I let you have that. And the two before it.', 'You’ve unpacked, haven’t you? I can tell. I’ve never tried that.', '(You think of the letter in your own bag, and change the subject.)'],
        later: ['I took one shirt out of the bag today. It’s hanging on a branch. I go and look at it now and then.'],
      },
    },

    tollwether: {
      hello: [
        '(An old ram, with a bell around its neck. Everybody in the square has stopped what they were doing.)',
        '(You make a speech. It has the word “destiny” in it twice. Somebody coughs, to be kind.)',
        '(The Tollwether takes out a slate and writes on it for a long time, right up to the edge.)',
        '(Lancelynx reads it out: we are waiting for an answer.)',
      ],
      slate: 'It holds the slate a little higher.',
      whatAnswer: {
        label: 'An answer to what?',
        detail: 'It’s a fair question',
        lines: ['(The Tollwether looks at you. Then, for a long time, it looks at Lancelynx.)', '(Lancelynx says that’s all it wrote.)'],
      },
      missed: {
        label: 'They miss you down there',
        detail: 'That’s true, too',
        lines: ['(The Tollwether underlines something on the slate. Twice.)', '(Lancelynx says it’s the same thing again, only louder.)'],
      },
      sizesUp: ['(It puts the slate down and walks round you, once. It seems to be counting something.)'],
      again: ['(The Tollwether has put its slate down. For a bell, its bell is very quiet.)'],
      waits: 'It lowers its head. It isn’t angry. It wants to know whether you’re serious.',
      spar: { label: 'I’m serious', lines: ['(You take off your helmet, out of respect. Then you remember what comes next, and put it back on.)'] },
      prophecy: {
        label: 'Read them the prophecy',
        detail: 'Nobody has asked you to',
        lines: [
          '(You take it out of your bag and tell them what it says. With the first snow, everybody back at their post. It is written.)',
          '(Nobody shouts. The Tollwether finds one last corner on the slate, and writes something very small in it.)',
          '(Lancelynx reads it out: thank you for telling us.)',
        ],
      },
      notNow: { label: 'Not yet', detail: 'Have a cup of tea first', lines: ['(It nods. It has waited this long.)'] },
      beaten: [
        '(The Tollwether gets up and shakes itself. Then it does something nobody here has ever seen it do. It takes off the bell.)',
        '(For forty years that bell has rung at six in the morning. It puts it into your hands, and it is lighter than you thought.)',
        '(It isn’t joining you. It has a council at moonrise.)',
        '(But first it puts one hoof on the badge on your cape. HEROES’ GUILD. And it looks at Lancelynx, and leaves the hoof there.)',
        '(It takes Lancelynx a while.)',
        '(It says: we asked first.)',
      ],
      later: ['(The Tollwether is in council. It nods at you, the way you nod at somebody who has the bell.)'],
    },

    /** They come to you, look you over, and decide. You may have been about to do the same. */
    volunteers: {
      gableback: {
        hello: ['(A Gableback climbs down from a roof, walks round you once, and sits down in front of you.)', '(You had been about to choose somebody to fight. It seems you’ve been chosen.)'],
        dare: 'It pats the grass in front of it.',
        beaten: ['(It shakes your hand, and most of your arm. Then it gives you a bag of nails. They’re all straight.)'],
        later: ['(The Gableback is back on the roof. It waves with the hammer. You duck.)'],
      },
      bruinoche: {
        hello: ['(The Bruinoche gives you a warm roll. Then it rolls up its sleeves.)', '(You look for the catch. The catch is that it’s a very good roll.)'],
        dare: 'It cracks its knuckles. Crumbs fall out.',
        beaten: ['(It laughs until the Doughmouse falls off its shoulder. Then there are more rolls.)'],
        later: ['(Nobody has ordered any bread today. It has baked forty loaves, and it’s humming.)'],
      },
      lampyre: {
        hello: ['(The Lampyre is lighting lanterns in a pattern. You are standing in the pattern.)'],
        dare: 'It doesn’t ask you to move. It asks whether you’d like to make an evening of it.',
        beaten: ['(Every lantern in the square lights up at once. You bow. It wasn’t for you, but nobody says so.)'],
        later: ['(Today the pattern is a cat. Lancelynx says the ears are wrong, and stays to look at it.)'],
      },
      scarecrew: {
        hello: ['(You know that hat. It used to hang on a pole in the Commons, with one scarecrow underneath.)', '(Now there are three of them, holding hands, and nobody up here is scared of any of them.)'],
        dare: 'They take off their hats, all three, and put up their fists.',
        beaten: ['(They lose very gracefully. Then they teach you how to stand still. You turn out to have a gift for it.)'],
        later: ['(All three are sitting down. Lancelynx says it’s the same as standing, but for yourself.)'],
      },
      weirwolf: {
        hello: ['(The Weirwolf is watching the wheel go round.)', '(You mention that there’s a mill in the valley that could use a wheel like that. It looks at you until you’ve stopped.)'],
        dare: 'It gets up, slowly, and shakes itself dry. Mostly onto you.',
        beaten: ['(You both sit down again, and listen to the wheel for a while. It is a very good sound.)'],
        later: ['(It moves over a little, so that you can hear better.)'],
      },
    },
    upHere: {
      roofer: ['(The Thatchling is putting a second roof on a house that already has one. It seems to be for fun.)'],
      lighter: ['(The Wickit lights a lantern, takes three steps back, and looks. Then it blows it out and does it better.)'],
      sootkit: ['(The Sootkit is sitting on the edge of the meadow. There’s no number pinned to it any more.)', '(It sees you, and moves over, so that there’s room. It doesn’t get up.)'],
    },

    /**
     * Ten labours, begun a hundred years ago, and by now nobody on the stairs can remember what they are for. (Hercules had ten as
     * well, to begin with. Two of them didn't count, which is how he got to twelve.) Three of the keepers say something that matters
     * much later, and none of them knows it.
     */
    labours: {
      arrive: ['(The river comes down here in ten steps. On every step there’s a ledge, and on every ledge somebody is waiting for a hero.)', '(They look past you, in case one is coming.)'],
      trials: {
        oracle: 'the Oracle', sphinx: 'the Sphinx', norn: 'the Norn', labyrinth: 'the Labyrinth', loki: 'Loki’s Trick',
        cyclops: 'the Cyclops', rainbow: 'the Rainbow Bridge', heel: 'Achilles’ Heel', pandora: 'Pandora’s Box', atlas: 'the Burden of Atlas',
      },
      keepers: {
        oracle: {
          hello: [
            'These are the Labours. Ten ledges, ten trials, and it all starts here, with me. I have the visions.',
            'A hundred years ago somebody up here had a very good one. We handed it down the stairs, and I’m told it’s going well.',
          ],
          dare: 'Nobody goes down without a laurel, and nobody gets a laurel without a duel. It used to cost a goat.',
          beaten: [
            'Your laurel. One leaf. And take this down with you, it was already on my tripod when I started.',
            '(A slip of paper, covered in paw prints. Lancelynx reads it, and looks at the water for a bit.)',
            '(Lancelynx says it isn’t urgent. Not any more.)',
          ],
          later: ['I’ve had another vision. It’s of having fewer of them.'],
        },
        sphinx: {
          hello: [
            'I’m the Sphinx. Four hundred riddles, and the first is just a note: “Only until we mend it.” Nobody wrote down what “it” is.',
            'So I’ve added the answer. “It: see under It.”',
          ],
          dare: 'What has two legs in the morning, two legs at noon, and lies flat on its back by evening? Let’s find out.',
          beaten: [
            'So it wasn’t you. Your laurel.',
            'You’re wondering why ours never left? Riddle two. What do you do every morning, before anything else? You ask them if they’d like to.',
            '(You ask what happens if one of them says no.)',
            'Then the answer is no. It’s the easiest riddle we have.',
          ],
          later: ['Two of them said no today. They’re at the pond.'],
        },
        norn: {
          hello: ['I measure the thread of fate. How long is it? Two weeks.', 'I’ve been asked every two weeks for thirty years, and I have never once changed my mind.'],
          dare: 'This won’t take long. I’d say two weeks.',
          beaten: ['Your laurel. That was quicker than I said. Don’t tell anybody, or they’ll all want a fate like that.'],
          later: ['How far is it to the bottom? Take a guess. Now double it, and add a ledge.'],
        },
        labyrinth: {
          hello: ['I drew the Labyrinth. There’s only one way through it, and people still get lost. Isn’t it beautiful?', 'I asked downstairs what it’s for. They asked me whether it could be blue.'],
          dare: 'Before you get your laurel, may I see you move? I’m thinking of putting a hero on a vase.',
          beaten: ['Your laurel. If I could change one thing, it would be the cape. And the helmet. And the way you stand.'],
          later: ['I’ve made all the arrows in the Labyrinth point down. People felt that they were getting somewhere.'],
        },
        loki: {
          hello: ['There used to be a dragon’s hoard on this ledge. Loki offered to keep an eye on it, just for one afternoon.', 'Since then I’ve been guarding the difference. The laurels are free. The advice wasn’t.'],
          dare: 'A hoard has to be defended, even this one. Let’s make it a short duel.',
          beaten: ['Your laurel. The hoard comes to nothing. I’ve counted nothing twice, in two heaps, so that it adds up.'],
          later: ['Do you know what it would cost to go up and ask what this is for? Neither do I. Nobody ever left a coin for asking.'],
        },
        cyclops: {
          hello: ['I’m the Cyclops. You shut one eye to see if the wall is straight. It wasn’t, so I’ve kept it shut.', 'The drawing came to us upside down, and that’s how we built it. What it’s for, you’ll have to ask upstairs.'],
          dare: 'You want to come through? Everything that comes through here gets hit with something first.',
          beaten: ['Your laurel, set in mortar. Give it a minute.'],
          later: ['Mind that step. It was supposed to be a ceiling.'],
        },
        rainbow: {
          hello: ['This is where heaven and earth meet. One of them comes from the left, and the other from the right.', '(There’s a gap in between. Somebody has laid a plank across, and painted it in seven colours.)'],
          dare: 'Let’s see whether you fit. I should warn you that nothing ever has.',
          beaten: ['Your laurel. Look at that! My leaf, your helmet. That’s two things that go together.'],
          later: ['On its own, every single colour works. I say that a lot.'],
        },
        heel: {
          hello: ['Everything has a weak spot, like Achilles. So I hit it every day, and it holds, and I carve into the rock that it holds.', 'What it is? Nobody’s told me. If it ever stops holding, I’ll be the first to know, and the last one they ask.'],
          dare: 'Stand there. This may hurt, but at least we’ll know where.',
          beaten: ['Your laurel. You held. Well, the cape didn’t, but the cape was optional.'],
          later: ['I did find a heel once. They thanked me, and moved my ledge.'],
        },
        pandora: {
          hello: ['We’re ready. We open it tonight. It’s only a box, and it’s only Pandora’s. What could happen?', '(It has been tonight on this ledge for some time. All the lamps are lit, and nobody has gone to bed.)'],
          dare: 'One last check, and it’s you.',
          beaten: ['Your laurel. And it’s open! Nobody touch anything!', '(Nobody touches anything. It’s very quiet. Somewhere below, somebody is about to be woken up.)'],
          later: ['Everything got out, except what was right at the bottom. That’s me. I’m Hope.'],
        },
        atlas: {
          hello: [
            'So it’s you. I heard you coming down. It took a while.',
            'Upstairs they call this ledge Atlas. They think we’re the ones holding everything up. We aren’t. Somebody else is.',
            '(Once a year a sign comes down with the water: a single sheet, with a hoofprint on it as wide as a table. There’s a whole shelf of them, and it’s always the same hoof.)',
          ],
          dare: 'Nobody’s ever come down here with nine laurels. I’d like to see how you did that.',
          beaten: [
            'That’s ten. That’s a whole wreath, and I’ve never seen one. So, what does it say, this slip of yours?',
            '(Lancelynx reads it out at last: could somebody open a window.)',
            '(You open the window. It takes four seconds.)',
            '(Behind the waterfall, something small and damp breathes out. It sounds as if it had been holding that breath for years.)',
          ],
          later: ['It’s lovely in here now. I can’t think why nobody ever asked.', '(Somebody did. It took ten labours.)'],
        },
      },
    },

    /** Lancelynx at level 10. One more thing it doesn't explain. */
    lancelynxRefuses: [
      '(Lancelynx begins to glow. For a moment it casts the shadow of something much bigger than a cat.)',
      '(Then it shakes itself, sits down, and is a cat again.)',
      '(Whatever it is waiting for, it isn’t a level.)',
    ],

    legendaryJoined: [
      'She sets the ballot box down in front of you and opens the lid.',
      'Every slip has the same word on it, in every kind of handwriting, paw and claw.',
      '“Please.”',
      'That was the whole vote. No gold, no temples, no burnt offerings. They wanted to be asked.',
    ],

    chapterEnd: {
      title: 'End of chapter one',
      lines: [
        'In which there is no dragon, the Hero delivers a loaf, and a wheel turns.',
        'The road climbs out of the valley. You could still go home. Lancelynx has already started up the hill.',
        'Whatever the creatures voted for, they are waiting for someone to ask.',
      ],
      button: 'Keep walking',
    },
    chapterTwo: {
      title: 'Chapter two: The Unlit Road',
      lines: ['In which the Hero climbs towards the light, and there isn’t any.', 'Early autumn. Tallow is two hours up the mountain, as long as you can see your feet.', 'You can’t see your feet.'],
      button: 'Go on',
    },
    tallow: ['Tallow. A whole town built for making light, and every window is dark.', '(Except one, on the right.)'],
    chapterTwoEnd: {
      title: 'End of chapter two',
      lines: [
        'In which the Hero wins a duel, and nobody feels any better.',
        'Above Tallow the road turns into a meadow, and the mud is full of tracks. Paws, claws, hooves. Hundreds of them.',
        'They all go up. None of them come back.',
        'There are two papers in your bag. One they can’t read. One you won’t.',
      ],
      button: 'Follow the tracks',
    },
    chapterThree: {
      title: 'Chapter three: The High Meadow',
      lines: [
        'In which the Hero comes to the rescue, and is offered a chair.',
        'Mid autumn. You’ve packed a rope, bandages and a speech.',
        'You are ready for hunger, and for despair. It smells of cinnamon.',
      ],
      button: 'Go on',
    },
    highMeadow: ['(Roofs. Lanterns. Somebody is baking. It’s the nicest village in the valley, and there isn’t a single person in it.)', '(You had a rescue prepared. There doesn’t seem to be anywhere to put it.)'],
    chapterThreeEnd: {
      title: 'End of chapter three',
      lines: [
        'In which the Hero wins a bell, and loses an argument.',
        'They never stopped working. They stopped working for you.',
        'And they asked first. They asked the Guild. But you’ve been through that whole pile of pleas, and there wasn’t one paw print in it.',
        'So there must be another pile.',
      ],
      button: 'Back to the meadow',
    },
  },

  /*
   * What creatures do on the road if somebody asks them, and the old steles that say so. The steles tell the famous version of each
   * story, and then the one that is of any use.
   */
  wonders: {
    names: wonders,
    does: {
      light: 'Lights the way where it’s pitch dark',
      knot: 'Clears thorns out of the way',
      boulder: 'Pushes boulders, even into the water',
      ferry: 'Carries you across quiet water',
      leap: 'Takes you over a gap, one step wide',
      doubt: 'Knows which stones aren’t there',
    } satisfies Record<WonderId, string>,
    steles: {
      knot: ['(An old stele. Whoever carved it was very sure of himself.)', 'There was a knot that nobody could untie. A king came, looked at it, and cut it in half. They called that wisdom.', 'Thorns are only knots with opinions. Ask somebody of ember or iron. Ask, and don’t order. The king skipped that part.'],
      boulder: ['(An old stele. It leans a little, as if somebody had been pushing it.)', 'Sisyphus pushed a boulder up a hill for ever. Nobody ever asked him to push it somewhere useful.', 'Ask somebody of stone or moss. What falls into the water stays there, and you can walk on it.', '(In smaller letters: if you get stuck, go away and come back. The boulder will have done the same.)'],
      ferry: ['(An old stele, all about boats. The deepest water in town is a puddle, and that’s taken. Nobody remembers who ordered the stele.)', 'Charon takes everybody across. One coin, no luggage, no way back.', 'Ask somebody of tide or brew. They don’t want your coin, and you may come back.'],
      leap: ['(An old stele, a bit singed at the top.)', 'Everybody knows how Icarus came down. Nobody mentions all the gaps he had cleared by then.', 'Ask somebody of gale or plain. One step of nothing is fine. Two is a different story, and it’s the same one.', 'Some stones hold for ever, and some hold once. The ones with cracks are at least honest about it.'],
    } satisfies Record<TaughtId, readonly string[]>,
    /** The same stele, the second time. */
    again: { knot: '(The one about the knot. The king still hasn’t asked.)', boulder: '(The one about the boulder. It leans a little more than before.)', ferry: '(The one about the ferry. The puddle hasn’t got any deeper.)', leap: '(The one about Icarus. You look up, just in case.)' } satisfies Record<TaughtId, string>,
    learned: (id: WonderId) => `(You know now how to ask for this: ${wonders[id]}.)`,
    ready: (id: SpeciesId) => `(${name(id)} has been reading over your shoulder, and is ready when you are.)`,

    /** You look at something that is in your way. */
    inTheWay: {
      thorns: '(Thorns. They have been growing here for as long as nobody has come by.)',
      boulder: '(A boulder. You lean on it, heroically. It leans back.)',
      water: '(Water. A Hero could swim. You look around for somebody to ask first.)',
      rapids: '(The water is in a great hurry here. Nobody can carry you across that.)',
      stuck: '(It won’t go any further that way.)',
      fake: '(You look at that stone again, properly this time. There is no stone.)',
      rope: '(A rope across the stairs, and a note: BACK AFTER THE END OF THE WORLD.)',
      stele: '(An old stele.)',
    },
    wayOut: '(If you have run out of ideas: “Wonders” in the menu takes you back to where you came in, and the boulders to where they were.)',
    notYet: (where: string) => `(There is a way to ask a creature for help with this. ${where})`,
    where: {
      knot: 'There is an old stele about it on the far bank of the river, in the village.',
      boulder: 'There is an old stele about it next to the kettle on the north road.',
      ferry: 'There is an old stele about it in Tallow, on the square.',
      leap: 'There is an old stele about it at the top of the waterfall, next to the kettle.',
    } satisfies Record<TaughtId, string>,
    nobody: (id: WonderId) => `(You know how to ask. Now you need ${wonderers[id]}.)`,
    atHome: (id: SpeciesId) => `(${name(id)} could do it, but is at the Guild. You can swap in the team menu.)`,

    /** The first time you see somebody do it. After that, they just do it. */
    first: {
      knot: (id: SpeciesId) => `(You ask. ${name(id)} looks at the thorns for a moment. Then there are no thorns.)`,
      boulder: (id: SpeciesId) => `(You ask. ${name(id)} gets behind the boulder with you, and it moves. You did most of the posing.)`,
      ferry: (id: SpeciesId) => `(You ask. ${name(id)} wades in and waits. You climb on, the way Heroes climb on horses in statues. More or less.)`,
      leap: (id: SpeciesId) => `(You ask. ${name(id)} takes a run, and you hold on to whatever there is to hold on to.)`,
    } satisfies Record<TaughtId, (id: SpeciesId) => string>,
    gap: '(The middle of the bridge is in the river. Something round and heavy would fit right in there.)',
    splash: '(The boulder lies in the river now, and you can walk on it. It looks relieved.)',
    shoulders: '(Lancelynx is sitting on your shoulders. It looks as if that had been its own idea.)',
    fell: ['(You step on a stone. There is no stone.)', '(The river takes you back to where you came in. Somebody of lore or dusk would have told you. Nobody asked.)'],
    adrift: '(You look down. There is nobody under you any more. The river takes you back to where you came in.)',
    /** A keeper has lost. */
    bridge: '(Behind you, somebody is putting the bridge back. It was never broken. It was a trial.)',
    wet: '(Another stone that wasn’t there. The river is beginning to know you.)',

    /** The page in the menu. */
    title: (known: number, all: number) => `What creatures can do on the road, if somebody asks them properly. You know ${known} of ${all} ways to ask.`,
    needs: (id: WonderId) => `You need ${wonderers[id]}`,
    here: (id: SpeciesId) => `${name(id)} is with you`,
    waiting: (id: SpeciesId) => `${name(id)} is at the Guild`,
    /** For the two that aren't on any stele. */
    untaught: {
      light: '(Nobody has to teach you this one. Be nice to somebody who glows.)',
      doubt: '(Nobody has to teach you this one. When somebody of lore or dusk stops walking, so should you.)',
    } satisfies Record<Exclude<WonderId, TaughtId>, string>,
    startOver: 'Try again from the start',
    startOverDetail: 'Boulders and stones go back as well',
  },

  later,
  legends,
};

export type Messages = typeof en;
