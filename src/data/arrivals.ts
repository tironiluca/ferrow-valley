import { t } from '../text/index.ts';
import { BEAST_IDS, heard } from './legends.ts';
import type { MapId } from './map.ts';
import { isAwake, type Flag, type StoryState } from './story.ts';
import type { Card, Outcome } from './talks.ts';

/*
 * What happens because you went somewhere. A list and not a pile of ifs in the scene, so a test can walk through all of it.
 */

export interface Arrival {
  to: readonly MapId[];
  when: (s: StoryState) => boolean;
  /** Read before the picture changes: the end of what you are leaving. */
  farewell?: () => Card;
  /** Read in the dark, before you see where you are. */
  card?: () => Card;
  lines?: (to: MapId) => readonly string[];
  /** Without a flag, it happens again after a night's sleep. */
  sets?: Flag;
  then?: Outcome;
}

/** Wherever people talk about the weather. */
const OUTSIDE: readonly MapId[] = ['village', 'commons', 'further', 'road', 'tallow', 'highMeadow', 'dam'];

const hasCat = ({ party }: StoryState) => party.some((c) => c.species === 'lancelynx');

export const ARRIVALS: readonly Arrival[] = [
  { to: ['road'], when: ({ flags }) => !flags.chapterDone, farewell: () => t().story.chapterEnd, sets: 'chapterDone' },
  { to: ['echoCave', 'highMeadow'], when: ({ flags }) => !flags.chapterTwoDone, farewell: () => t().story.chapterTwoEnd, sets: 'chapterTwoDone' },

  { to: ['village'], when: ({ flags }) => !flags.steppedOut, sets: 'steppedOut' },
  { to: ['further'], when: ({ flags }) => !flags.furtherSeen, lines: () => t().world.further, sets: 'furtherSeen' },
  { to: ['road'], when: ({ flags }) => !flags.roadSeen, card: () => t().story.chapterTwo, sets: 'roadSeen' },
  { to: ['tallow'], when: ({ flags }) => !flags.inTallow, lines: () => t().story.tallow, sets: 'inTallow' },
  { to: ['jospers'], when: (s) => !s.flags.metJosper && hasCat(s), lines: () => t().world.catWaits },
  // Whoever was up there before there was a cave has read the card already, and gets to see the cave anyway.
  { to: ['echoCave'], when: ({ flags }) => !flags.echoSeen && !flags.highSeen, card: () => t().story.chapterThree },
  { to: ['echoCave'], when: ({ flags }) => !flags.echoSeen, lines: () => t().caves.echo.arrive, sets: 'echoSeen' },
  { to: ['firstGlass'], when: ({ flags }) => !flags.firstGlassDone, lines: () => t().caves.glass.first },
  { to: ['secondGlass'], when: ({ flags }) => !flags.secondGlassDone, lines: () => t().caves.glass.second },
  { to: ['highMeadow'], when: ({ flags }) => !flags.highSeen, lines: () => t().story.highMeadow, sets: 'highSeen' },
  { to: ['waterfall'], when: ({ flags }) => !flags.laboursSeen, lines: () => t().story.labours.arrive, sets: 'laboursSeen' },

  // Not in the months when the pile has something more important to say.
  { to: ['guild'], when: ({ flags }) => flags.millRunning && !flags.knockHeard && !flags.metNoa && (!flags.beatTollwether || flags.damMended), lines: () => t().boat.newPlea, sets: 'knockHeard' },
  { to: ['slipway'], when: ({ flags }) => !flags.metNoa && !(flags.adelaAnswered && !flags.damMended), lines: () => t().boat.arrive },

  // Chapter four starts when you go home, whenever that is.
  { to: ['village', 'guild'], when: ({ flags }) => flags.beatTollwether && !flags.homeAgain, card: () => t().later.chapterFour, lines: (to) => (to === 'village' ? t().later.autumn.flooded : []), sets: 'homeAgain' },
  { to: ['guild'], when: ({ flags }) => flags.beatTollwether && !flags.millDrained && !flags.cellarOpen, lines: () => t().mill.gurgle },
  { to: ['mill'], when: ({ flags }) => !flags.millDrained, lines: () => t().mill.arrive },
  { to: ['mill'], when: (s) => !s.flags.millDrained && hasCat(s), lines: () => [t().mill.catWaits] },
  { to: ['guild'], when: ({ flags }) => flags.millDrained && !flags.cellarOpen, lines: () => t().later.autumn.corner },
  { to: ['cellar'], when: ({ flags }) => !flags.josperTold, lines: () => t().later.cellar.arrive },
  { to: ['guild'], when: ({ flags }) => flags.josperTold && !flags.catLeft, then: 'catLeaves' },

  { to: ['village'], when: ({ flags }) => flags.catLeft && !flags.snowSeen, card: () => t().later.chapterFive, lines: () => t().later.winter.snow, sets: 'snowSeen' },
  { to: ['highMeadow'], when: ({ flags }) => flags.adelaAnswered && !flags.damMended, lines: () => t().later.winter.emptyMeadow },
  { to: ['waterfall'], when: ({ flags }) => flags.adelaAnswered && !flags.damMended, lines: () => t().later.winter.emptyFalls },
  { to: ['gorge'], when: ({ flags }) => !flags.gorgeSeen, lines: () => t().gorge.first, sets: 'gorgeSeen' },
  // Whoever has been to the dam before there was a gorge gets the short way pointed out.
  { to: ['gorge'], when: ({ flags }) => flags.damSeen && !flags.gorgeCrossed, lines: () => [t().gorge.wayRound] },
  { to: ['icefall'], when: ({ flags }) => !flags.gorgeCrossed, lines: () => t().gorge.second, sets: 'gorgeCrossed' },
  { to: ['dam'], when: ({ flags }) => !flags.damSeen, card: () => t().later.chapterSix, lines: () => t().later.dam.arrive, sets: 'damSeen' },

  // The pyramid. Every room says what it is once, and again after a night's sleep, until it has nothing left to prove.
  { to: ['lords'], when: ({ flags }) => !flags.lordsGreeted, lines: () => t().pyramid.lords.arrive },
  { to: ['counting'], when: ({ flags }) => !flags.darkCrossed, lines: () => t().pyramid.counting.arrive },
  { to: ['darkHouse'], when: ({ flags }) => !flags.darkCrossed, lines: () => t().pyramid.dark.arrive },
  { to: ['jaguars'], when: ({ flags }) => !flags.darkCrossed, lines: () => t().pyramid.dark.crossed, sets: 'darkCrossed' },
  { to: ['roof'], when: ({ flags }) => !flags.roofSeen, lines: () => t().pyramid.roof.arrive, sets: 'roofSeen' },

  // Chapter seven. The cat stays where it is, and says so.
  { to: ['landing'], when: ({ flags }) => !flags.landingSeen, card: () => t().below.card, lines: () => t().below.landing.arrive, sets: 'landingSeen' },
  { to: ['landing'], when: (s) => !s.flags.belowSeen && hasCat(s), lines: () => [t().below.landing.cat] },
  { to: ['asphodel'], when: ({ flags }) => !flags.belowSeen, lines: () => t().below.asphodel.arrive, sets: 'belowSeen' },
  { to: ['hill'], when: ({ flags }) => !flags.hillClimbed, lines: () => t().below.hill.arrive },
  { to: ['hilltop'], when: ({ flags }) => !flags.topReached, lines: () => t().below.hill.second },
  { to: ['loom'], when: ({ flags }) => !flags.firstWeave, lines: () => t().below.loom.arrive },
  { to: ['lethe'], when: ({ flags }) => !flags.letheCrossed, lines: () => t().below.lethe.arrive },
  { to: ['farBank'], when: ({ flags }) => !flags.riverCrossed, lines: () => t().below.lethe.second },
  { to: ['stairs'], when: ({ flags }) => !flags.firstFlight, lines: () => t().below.stairs.arrive },
  { to: ['lastStairs'], when: ({ flags }) => !flags.upAgain, lines: () => t().below.stairs.second },

  // Word gets around. You hear about a beast when it wakes up, and not when you happen to walk into it.
  ...BEAST_IDS.map((id): Arrival => ({ to: OUTSIDE, when: (s) => isAwake(id, s) && !s.flags[heard(id)], lines: () => t().legends.beasts[id].heard, sets: heard(id) })),
];

/** Everything that is about to happen. Asked once, before the first of them changes the answer for the others. */
export const arrivalsAt = (to: MapId, s: StoryState): Arrival[] => ARRIVALS.filter((arrival) => arrival.to.includes(to) && arrival.when(s));
