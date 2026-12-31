import { freshBoard, type Board, type Field, type Ground, type Thing } from '../core/field.ts';
import type { Cell } from '../core/world.ts';
import { beadAt, clothAt, CLOTHS, FAR_BANK, HILL, HILLTOP, LAST_STAIRS, lastBead, LETHE, LOOM, sizeOf, STAIRS, TOPS } from './below.ts';
import { FIRST_GLASS, GLASSES, SECOND_GLASS, type Glass } from './caves.ts';
import { KEEPERS, won } from './challengers.ts';
import { COUNTS, DARK_HOUSE, ENDS, midwayAt } from './houses.ts';
import { ICEFALL_WITH_BOULDERS } from './gorge.ts';
import { AT_FIRST, MILL, WORKS } from './mill.ts';
import { exitAt, isWalkable, landingOf, LEDGE, ledgeAt, MAPS, placeId, postOf, tileAt, type Flags, type MapId, type Place } from './map.ts';
import { laurels, type Flag, type StoryState } from './story.ts';
import { comesAfter, SLABS } from './oldPath.ts';
import { TREASURES } from './treasures.ts';
import { TRIALS } from './trials.ts';
import { canDo, type WonderId } from './wonders.ts';

/*
 * Everything that is in your way on purpose. The maps say what the ground is like, and this says what is lying on it.
 *
 * A lock is only interesting if you see it before you have the key. So the thorns in the Commons are there from the first day, and the
 * stele that is about thorns is on the far bank, where nobody has sent you.
 */

export type ObstacleKind = Thing | 'stone' | 'sinking' | 'fake' | 'plate' | 'slab' | 'mark' | 'pit' | 'race' | 'raft' | 'step' | 'candle' | 'warp' | 'boat';
export interface Obstacle extends Place {
  kind: ObstacleKind;
  /** For steles. */
  teaches?: WonderId;
  /** For plates, slabs and beads, and in the mill: which channel. */
  number?: number;
  /** It is gone once this has happened. */
  until?: Flag;
}

const on = (map: MapId, kind: ObstacleKind, ...cells: readonly (readonly [x: number, y: number])[]): Obstacle[] => cells.map(([x, y]) => ({ map, kind, cell: { x, y } }));
const stele = (map: MapId, x: number, y: number, teaches: WonderId): Obstacle => ({ map, kind: 'stele', cell: { x, y }, teaches });

const LETTERS: Record<string, ObstacleKind> = { 1: 'stone', 2: 'sinking', 3: 'fake', '@': 'boulder', '#': 'thorns', M: 'mark', O: 'pit', '/': 'glass', 8: 'step', 9: 'candle' };
const FALLS = TRIALS.flatMap((rows, ledge) => rows.flatMap((row, y) => [...row].flatMap((letter, x): Obstacle[] => {
  const kind = LETTERS[letter];
  return kind ? [{ map: 'waterfall', kind, cell: { x, y: ledge * LEDGE + 1 + y }, until: won(KEEPERS[ledge]!) }] : [];
})));

/** Letters on a trial, wherever it starts. Everything that isn't in here belongs to the ground. */
const laid = (map: MapId, rows: readonly string[], until?: Flag): Obstacle[] =>
  rows.flatMap((row, y) => [...row].flatMap((letter, x) => (LETTERS[letter] ? [{ map, kind: LETTERS[letter], cell: { x, y }, ...(until && letter !== 'O' && { until }) }] : [])));
const PLATES = COUNTS.flatMap(({ x: left, y: top, rows }) => rows.flatMap((row, y) => row.map((number, x): Obstacle => ({ map: 'counting', kind: 'plate', number, cell: { x: left + x, y: top + y } }))));

const WARP = LOOM.flatMap((row, y) => [...row].flatMap((_, x): Obstacle[] => {
  const number = beadAt({ x, y });
  return number === undefined ? [] : [{ map: 'loom', kind: 'warp', number, cell: { x, y }, until: clothAt({ x, y })!.until }];
}));

export const OBSTACLES: readonly Obstacle[] = [
  // A hedge between the Commons and everything the map doesn't show, and one around the corner from the smithy, for practice.
  stele('village', 21, 3, 'knot'),
  ...on('commons', 'thorns', [2, 7], [2, 8], [2, 9], [2, 10]),
  ...on('village', 'thorns', [5, 18], [6, 18]),
  // Half of the bridge is in the river. What you could fill the hole with is lying next to it, and next to it isn't good enough.
  stele('road', 13, 22, 'boulder'),
  ...on('road', 'boulder', [15, 13]),
  // The nearest water is an hour from here. Somebody ordered the wrong stele, and nobody has wanted to be the one to say so.
  stele('tallow', 13, 8, 'ferry'),
  stele('waterfall', 5, 1, 'leap'),
  ...SLABS.rows.flatMap((row, y) => row.flatMap((number, x): Obstacle[] => (number ? [{ map: 'oldPath', kind: 'slab', number, cell: { x: SLABS.x + x, y: SLABS.y + y } }] : []))),
  ...FALLS,
  ...PLATES,
  ...laid('darkHouse', DARK_HOUSE),
  // The holes stay. Everything else goes as soon as the two of you have met.
  ...laid('firstGlass', FIRST_GLASS, 'firstGlassDone'),
  ...laid('secondGlass', SECOND_GLASS, 'secondGlassDone'),
  ...laid('icefall', ICEFALL_WITH_BOULDERS),
  // Further down than any of this.
  ...on('landing', 'boat', [9, 11]),
  ...on('asphodel', 'boat', [10, 15]),
  ...laid('hill', HILL, 'hillClimbed'),
  ...laid('hilltop', HILLTOP, 'topReached'),
  ...laid('lethe', LETHE, 'letheCrossed'),
  ...laid('farBank', FAR_BANK, 'riverCrossed'),
  ...laid('stairs', STAIRS, 'firstFlight'),
  ...laid('lastStairs', LAST_STAIRS, 'upAgain'),
  ...WARP,
  ...MILL.flatMap((row, y) => [...row].flatMap((letter, x): Obstacle[] => (WORKS[letter] ? [{ map: 'mill', kind: WORKS[letter][0], number: WORKS[letter][1], cell: { x, y } }] : []))),
];

/** Holes that stay filled: the one in the bridge, and the one next to it, which the solver found before we did. Everywhere else, the boulders roll back as soon as you turn around: he never got it to stay either. */
const FOR_GOOD: readonly string[] = ['road:13,12', 'road:12,13'];
export const staysFilled = (map: MapId, cell: Cell): boolean => FOR_GOOD.includes(placeId(map, cell));

export interface Trail extends Pick<StoryState, 'flags' | 'party'> {
  map: MapId;
  /** Thorns you have cut and holes you have filled for good, by placeId(). */
  opened: readonly string[];
  board: Board;
}

/** Whatever is still there. Boulders are listed where they started. */
export const obstaclesOn = (map: MapId, { flags, opened }: Pick<Trail, 'flags' | 'opened'>): Obstacle[] =>
  OBSTACLES.filter((one) => one.map === map && !(one.until && flags[one.until]) && !opened.includes(placeId(map, one.cell)));

const key = ({ x, y }: Cell): string => `${x},${y}`;

/** What is written on a plate, or carved into a slab. */
export const numberAt = (map: MapId, cell: Cell): number | undefined => OBSTACLES.find((one) => (one.kind === 'plate' || one.kind === 'slab') && one.map === map && key(one.cell) === key(cell))?.number;

/** Where the boulders are now, and where each of them started. */
export function bouldersOn({ map, board, ...s }: Trail): { home: string; cell: Cell }[] {
  return obstaclesOn(map, s)
    .filter(({ kind }) => kind === 'boulder')
    .map(({ cell }) => ({ home: key(cell), cell: board.moved[key(cell)] ?? cell }))
    .filter(({ cell }) => cell.x >= 0);
}
export const isFilled = ({ map, board, opened }: Trail, cell: Cell): boolean => board.filled.includes(key(cell)) || (staysFilled(map, cell) && opened.includes(placeId(map, cell)));

/** On the one evening when all the keepers are somewhere else, there is a rope across the stairs that somebody should be standing on. */
export function ropeOn(map: MapId, flags: Flags): Cell | undefined {
  const next = KEEPERS[laurels({ flags })];
  return map === 'waterfall' && next && flags.adelaAnswered && !flags.damMended ? postOf(next).cell : undefined;
}

/** Whoever is on the other side of the glass, and where they have got to. */
export function doubleOn({ map, flags, board }: Pick<Trail, 'map' | 'flags' | 'board'>): (Pick<Glass, 'turn'> & { cell: Cell }) | undefined {
  const glass = GLASSES[map];
  return glass && !flags[glass.until] ? { cell: board.double ?? glass.start, turn: glass.turn } : undefined;
}
/** What you have just managed to do, by standing here. */
export function doneAt(trail: Trail, cell: Cell): Flag | undefined {
  const { map, flags, board } = trail;
  const cloth = map === 'loom' ? clothAt(cell) : undefined;
  if (cloth) return !flags[cloth.until] && board.thread?.length === sizeOf(cloth) ? cloth.until : undefined;
  const top = TOPS[map];
  if (top) return !flags[top.until] && key(top.cell) === key(cell) && unlit(trail).length === 0 ? top.until : undefined;
  return metAt(trail, cell);
}
/** The candles that nobody has walked past yet. */
export const unlit = (trail: Trail): Cell[] => obstaclesOn(trail.map, trail).filter(({ kind, cell }) => kind === 'candle' && !trail.board.sunk.includes(key(cell))).map(({ cell }) => cell);

/** Each of you on a mark, and both at once. Says what that is good for. */
export function metAt(trail: Trail, cell: Cell): Flag | undefined {
  const double = doubleOn(trail);
  const isMark = (at: Cell) => obstaclesOn(trail.map, trail).some((one) => one.kind === 'mark' && key(one.cell) === key(at));
  return double && isMark(cell) && isMark(double.cell) ? GLASSES[trail.map]!.until : undefined;
}

/** Which channel the river is in. 0 once somebody has let it out, and undefined wherever nobody has ever dug a channel. */
export const waterIn = ({ map, flags, board }: Pick<Trail, 'map' | 'flags' | 'board'>): number | undefined => (map !== 'mill' ? undefined : flags.millDrained ? 0 : board.full ?? AT_FIRST);

/** Ground that nobody would call ground. */
const BARE: Readonly<Record<string, Ground>> = { '~': 'water', '-': 'ice' };

/** The map you are on, the way the rules want to see it. */
export function fieldOf(trail: Trail, isFree: (cell: Cell) => boolean = () => true): Field {
  const { map, flags, board } = trail;
  const things = new Map<string, Thing>();
  const stones = new Map<string, Ground>();
  const numbers = new Map<string, number>();
  const water = waterIn(trail);
  for (const { kind, cell, number } of obstaclesOn(map, trail)) {
    if (kind === 'thorns' || kind === 'stele' || kind === 'glass' || kind === 'wall' || kind === 'lever') things.set(key(cell), kind);
    else if (kind === 'race' && number === water) stones.set(key(cell), 'race');
    // Afterwards somebody has put them where they belong, and they are planks.
    else if (kind === 'raft' && water !== 0 && number !== water) stones.set(key(cell), 'low');
    // It is a long staircase, and it isn't going to wait for you to change your mind.
    else if (kind === 'step' || kind === 'candle') stones.set(key(cell), board.sunk.includes(key(cell)) ? 'gone' : 'sinking');
    else if (kind === 'warp') stones.set(key(cell), 'warp');
    else if (kind === 'sinking') stones.set(key(cell), board.sunk.includes(key(cell)) ? 'water' : 'sinking');
    // They were only waiting for somebody to remember how it goes.
    else if (kind === 'slab') stones.set(key(cell), flags.halfFound ? 'stone' : 'plate');
    else if (kind === 'stone' || kind === 'fake' || kind === 'plate' || kind === 'pit') stones.set(key(cell), kind);
    if (number !== undefined) numbers.set(key(cell), number);
  }
  for (const { cell } of bouldersOn(trail)) things.set(key(cell), 'boulder');
  const cloth = map === 'loom' ? CLOTHS.find(({ until }) => !flags[until]) : undefined;
  const rope = ropeOn(map, flags);
  if (rope) things.set(key(rope), 'rope');
  return {
    ground: (cell) => (isFilled(trail, cell) ? 'land' : stones.get(key(cell)) ?? (isWalkable(map, cell, flags) ? 'land' : BARE[tileAt(map, cell, flags)] ?? 'none')),
    thing: (cell) => things.get(key(cell)),
    isFree,
    isLevel: (cell) => !exitAt(map, cell, flags) && tileAt(map, cell, flags) !== 't' && !KEEPERS.some((id) => map === 'waterfall' && key(postOf(id).cell) === key(cell))
      && !TREASURES.some((treasure) => treasure.map === map && key(treasure.cell) === key(cell)),
    isDoor: (cell) => exitAt(map, cell, flags) !== undefined,
    // One more or one less, and nothing else. From the ground you begin at the beginning, or at the end if you are on your way back.
    holds: (from, to) => {
      const [last, next] = [numbers.get(key(from)), numbers.get(key(to))!];
      // Always in the same direction, over and over, and from the grass you begin with the hand.
      if (map === 'oldPath') return next === (last === undefined ? 1 : comesAfter(last));
      return last === undefined ? ENDS.has(next) : Math.abs(next - last) === 1;
    },
    rapids: !!MAPS[map].rapids,
    double: doubleOn(trail),
    ...(cloth && { cloth: { thread: board.thread ?? [], bead: (cell) => beadAt(cell) ?? 0, last: lastBead(cloth), squares: sizeOf(cloth) } }),
    leads: (lever) => {
      const to = numbers.get(key(lever));
      return to === water || water === 0 ? undefined : to;
    },
    // Down there, everybody can push boulders. It is more or less the only sport they have.
    can: (wonder) => (MAPS[map].below ? wonder === 'boulder' : canDo(wonder, trail)),
  };
}

/** Where you came in. If you fall into the water, or have had enough, this is where you try again. */
export function entryAt(map: MapId, cell: Cell, last: Cell): Cell {
  if (map === 'counting') return midwayAt(cell) ? cell : last;
  if (map !== 'waterfall') return last;
  const landing = landingOf(ledgeAt(cell));
  return key(landing) === key(cell) ? landing : last;
}
export { freshBoard };
