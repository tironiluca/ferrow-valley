import type { BeamJob } from '../core/works/beam.ts';
import type { CrackJob, Shape } from '../core/works/crack.ts';
import type { Hand, RoofJob } from '../core/works/crew.ts';
import type { PageJob, Piece } from '../core/works/page.ts';
import type { SpillwayJob } from '../core/works/spillways.ts';
import type { Line, VerseJob } from '../core/works/verse.ts';
import type { WheelJob } from '../core/works/wheel.ts';
import type { Flag } from './story.ts';

/*
 * The odd jobs. Somebody has asked for something, and this is what it takes: a wheel, a gate, a verse, a roof, a page and a wall.
 *
 * All of them work the same way. There are a few rounds, each with a board of its own, and when the last one is done a flag goes up. How to play
 * them is in src/core/works, one file each. Small programs looked for the boards: they wanted few answers, and a way back out of every mistake.
 * No job asks for a level, for somebody rare, or for anybody who hasn't said yes.
 */

export type WorkId = 'wheel' | 'gate' | 'verse' | 'roof' | 'page' | 'spillways' | 'crack';

/** What each of them is called once it is done. */
export const WORK_DONE = {
  wheel: 'wheelMended', gate: 'gatePropped', verse: 'verseFound', roof: 'roofCleared', page: 'pageFound', spillways: 'waterRouted', crack: 'wallShored',
} as const satisfies Record<WorkId, Flag>;
export const WORK_IDS = Object.keys(WORK_DONE) as WorkId[];
export const isWork = (name: string): name is WorkId => name in WORK_DONE;

/** How many rounds of each you have behind you. Whoever closes the game on the roof goes on where they were. */
export type Works = Partial<Record<WorkId, number>>;

// ---------------------------------------------------------------- Thursday

export const WHEEL: readonly WheelJob[] = [
  { loose: [7], gates: [3, -5] },
  { loose: [1, 7, 11], gates: [2, -3] },
  { loose: [4, 10], gates: [4, 3, -5], axle: { notches: 8, stone: 1, wheel: 1 } },
];

// ---------------------------------------------------------------- a prop for the nights

const [SHORT, LONG] = [[{ at: 1 }, { at: 2 }, { at: 3 }], [{ at: 1 }, { at: 2 }, { at: 3 }, { at: 4, most: 2 }]] as const;
/** What snow weighs, if it lies on half a gate. */
export const SNOW = 8;
export const GATE: readonly BeamJob[] = [
  { wings: [{ load: 27, hooks: [...SHORT, { at: 4 }] }], weights: [2, 3, 4, 6] },
  { wings: [{ load: 18, hooks: SHORT }, { load: 23, hooks: SHORT }], weights: [1, 2, 3, 4, 5, 6] },
  { wings: [{ load: 18 + SNOW, hooks: LONG }, { load: 23 + SNOW, hooks: LONG }], weights: [1, 2, 3, 4, 5, 6] },
];

// ---------------------------------------------------------------- six lines, and an empty one

/** Verse one, the way somebody has walked it for you. It is only there to be looked at. */
export const VERSE_ONE: readonly Line[] = [[2, 3, 4], [4, 2, 3, 1], [1, 2, 0], [0, 2, 1]];
/** Somebody has drawn something next to every line of the third verse. */
export const DRAWINGS = ['wheel', 'lamp', 'box', 'hill', 'table', 'helmet'] as const;
export type Drawing = (typeof DRAWINGS)[number];
/** Lying around in no order at all. What belongs where is `order`, and only the tests may read that. */
export const VERSE: readonly (VerseJob & { order: readonly number[]; drawings?: readonly Drawing[] })[] = [
  { from: 1, to: 2, lines: [[1, 0, 2, 1, 0], [4, 3, 4, 2, 1], [0, 1, 3, 2], [1, 2, 1, 3, 4]], order: [3, 1, 0, 2] },
  {
    from: 2,
    to: 3,
    lines: [[1, 2, 4], [2, 4, 3, 1], [0, 1, 0, 2], [4, 2, 3, 1], [1, 0, 2, 3], [2, 1, 2, 0]],
    order: [5, 2, 1, 0, 3, 4],
    drawings: ['hill', 'box', 'lamp', 'table', 'helmet', 'wheel'],
  },
];

// ---------------------------------------------------------------- nobody says go

const [GABLEBACK, WEIRLING, THATCHLING, POTMOLE, DOUGHMOUSE]: readonly Hand[] = [
  { species: 'gableback', habit: 'most', does: 2 },
  { species: 'weirling', habit: 'least', does: 1 },
  { species: 'thatchling', habit: 'free', does: 1 },
  { species: 'potmole', habit: 'you', does: 1 },
  { species: 'doughmouse', habit: 'lonely', does: 1 },
];
export const ROOF: readonly RoofJob[] = [
  { snow: [2, 1, 1, 2, 3], crew: [GABLEBACK!, WEIRLING!], falls: [1, 0, undefined], holds: 5 },
  { snow: [5, 3, 5, 2, 5], crew: [GABLEBACK!, WEIRLING!, THATCHLING!, POTMOLE!], falls: [1, 1, 2, undefined], holds: 6 },
  { snow: [5, 5, 6, 6, 6], crew: [GABLEBACK!, WEIRLING!, THATCHLING!, POTMOLE!, DOUGHMOUSE!], falls: [3, 2, 2, 1, undefined], holds: 7 },
];

// ---------------------------------------------------------------- page one of eleven

const pieces = (list: string): Piece[] => list.split(' ').map((sides) => [...sides].map(Number) as unknown as Piece);
export const PAGE: readonly PageJob[] = [
  { width: 4, pieces: pieces('0210 0012 0220 0012 1110 1001 2210 1022 1200 0102 1101 2001'), found: [1, 2, 3, 1, 2, 1, 3, 2, 1, 3, 2, 2] },
];

// ---------------------------------------------------------------- the dam

const [CREW, HOOVES] = [{ kind: 'crew' }, { kind: 'hooves' }] as const;
const channel = (most: number) => ({ kind: 'channel', most }) as const;
export const SPILLWAYS: readonly SpillwayJob[] = [
  { inlets: [0, 2, 3, 0, 0], rows: ['.xx..', '..xx.', '...x.'], outlets: [CREW, CREW, channel(3), CREW, channel(2)] },
  { inlets: [0, 0, 2, 4, 0, 3, 0], rows: ['..xx...', '..x....', '...x...', '.xx..x.'], right: ['3,0', '2,1', '3,2', '1,3'], outlets: [channel(4), channel(2), CREW, HOOVES, CREW, CREW, channel(3)] },
];

const stone = (...rows: string[]): Shape => rows.flatMap((row, y) => [...row].flatMap((letter, x) => (letter === '#' ? [{ x, y }] : [])));
/** `o` is a gap as well. It is taken: somebody has put her glove in it. */
export const CRACK: readonly CrackJob[] = [
  { rows: ['..####', '..####', '.#####', '....##', '.....#'], stones: [stone('##', '.#'), stone('##.', '.##'), stone('.#.', '###'), stone('##', '##', '.#')] },
  {
    rows: ['.o####.', '...##..', '...###.', '...####', '..###..', '..##...', '.##....', '.####..'],
    stones: [stone('##', '#.'), stone('##.', '.##'), stone('##', '.#', '.#'), stone('##', '##'), stone('.#.', '.##', '##.'), stone('####')],
  },
];

export const ROUNDS = { wheel: WHEEL, gate: GATE, verse: VERSE, roof: ROOF, page: PAGE, spillways: SPILLWAYS, crack: CRACK } as const;
export const roundsOf = (id: WorkId): number => ROUNDS[id].length;
