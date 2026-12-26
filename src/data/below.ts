import type { Cell } from '../core/world.ts';
import type { MapId } from './map.ts';
import type { Flag } from './story.ts';

/*
 * The way down. Every epic has one: Odysseus, Orpheus, Aeneas, Dante. The hero goes to the underworld, usually for something the hero wants.
 * This one goes because there is something to hand over.
 *
 * Everybody down there has one thing that they can't stop doing, and that thing is always a puzzle: a boulder that has to go up, a thread
 * that isn't finished, a river that turns everything round, and a staircase on which you may not look back. Greek punishments are
 * level design. They only lacked somebody who enjoyed it.
 *
 * A small program has drawn all of these rooms, too, and solved them, and thrown away everything that was too easy. They are longer than what
 * is upstairs, because by now you know how to walk. No wonders down here: whoever could help you has stayed with the boat.
 *
 * The letters are those of map.ts, and on top of them:
 *   @ a boulder      ~ a puddle that is as deep as it needs to be      / water that is standing up      M a mark      O a hole
 *   8 a step that is there once      9 a step with a candle on it      ' ' nothing at all
 *   and on the loom: # one square of the cloth, and a digit for a bead
 */

/** Sisyphus, whose friends call him Sid. Twenty pushes for the first half, thirty-five for the second. */
export const HILL = [
  '^v^^^^^^^^',
  '^_~~_____^',
  '^^____^@_^',
  '^_^______^',
  '^__^_____^',
  '^___^____^',
  '^___@____^',
  '^___^____^',
  '^^^^^^_^^^',
  '^^_____^^^',
  '^^^^^^Q^^^',
] as const;
export const HILLTOP = [
  '^^^^^^^^^^',
  '^^^^_____Q',
  '^^^^^^^^_^',
  '^_____^~_^',
  '^____^_~^^',
  '^^_^_____^',
  '^^_______^',
  '^__^_____^',
  '^____@_@_^',
  '^___^_^_^^',
  '^^^Q^^^^^^',
] as const;

/** Three cloths, one above the other. Each of them wants all of its squares, and none of them twice. */
export const LOOM = [
  '^^^^^^^^^',
  '^_______^',
  '^_______Q',
  '^#####7#^',
  '^##2####^',
  '^#43####^',
  '^######6^',
  '^####^##^',
  '^#####^#^',
  '^#1#5###^',
  '^^__^^^^^',
  '^##5##3^^',
  '^2#^###^^',
  '^##4###^^',
  '^######^^',
  '^######^^',
  '^###1##^^',
  '^^^__^^^^',
  '^^#4###^^',
  '^^##3##^^',
  '^^#####^^',
  '^^#^###^^',
  '^^#2##1^^',
  '^_______^',
  '^_______^',
  '^^^^Q^^^^',
] as const;

/** Lethe. Whoever crosses it forgets which way they were going. Your reflection forgot first, by a quarter turn. */
export const LETHE = [
  '^^^^^^^^^^^v^^^',
  '^__^___/______^',
  '^______/^____^^',
  '^__M_^^/______^',
  '^_____^/______^',
  '^______/^_M___^',
  '^______/^_^_^_^',
  '^______/______^',
  '^______/__^___^',
  '^^^^^^Q^^^^^^^^',
] as const;
export const FAR_BANK = [
  '^^^^^^^^^^^^^^^',
  '^^^^^^^^_____Q^',
  '^^^^^^^^^^_^^^^',
  '^M____^/____^_^',
  '^_____^/____^_^',
  '^____^_/___M__^',
  '^^^____/______^',
  '^______/O___O_^',
  '^_^____/O__O__^',
  '^_____^/__^___^',
  '^______/______^',
  '^______/______^',
  '^^^^^^Q^^^^^^^^',
] as const;

/** The way up. There is nothing behind you, and that is meant literally. */
export const STAIRS = [
  '     v  ',
  ' 8888_  ',
  ' 98 9 8 ',
  ' 888898 ',
  ' 88 888 ',
  '  88888 ',
  ' _88888 ',
  ' Q      ',
] as const;
export const LAST_STAIRS = [
  '   v     ',
  ' 8 _ 888 ',
  ' 88888 8 ',
  ' 99 8889 ',
  ' 8 8888  ',
  ' 88888 8 ',
  ' 89 8 88 ',
  '  988888 ',
  ' 8888_88 ',
  '     Q   ',
] as const;

/** What is left of a room once you take out everything that can be moved, crossed or used up. */
const floorOf = (rows: readonly string[]): string[] => rows.map((row) => row.replace(/[@MO/#1-7]/g, '_').replace(/[89]/g, ' '));
/** Somebody has filled the puddles in for you. It was you. */
const dry = (rows: readonly string[]): string[] => floorOf(rows).map((row) => row.replaceAll('~', '='));
/** Once you are up there, it is a perfectly ordinary staircase. */
const carpeted = (rows: readonly string[]): string[] => rows.map((row) => row.replace(/[89]/g, '_'));

/** Trees, the way they grow without any sun, and a river that goes round nine times and has never got anywhere. */
const LANDING = [
  'TTTTTTTTT:TTTTTTTTT',
  'TTTT.....:....TTTTT',
  'TTT......:......TTT',
  'TT..,....:...,...TT',
  'T........:........T',
  'T..k..i..:....,...T',
  'TT.......:.......TT',
  '~~~...:::::::....~~',
  '~~~~~~~~~=~~~~~~~~~',
  '~~~~~~~~~=~~~~~~~~~',
  '~~~~~~~~==~~~~~~~~~',
  '~~~~~~~~~~~~~~~~~~~',
  '~~~~~~~~~~~~~~~~~~~',
] as const;
const ASPHODEL = [
  'TTTTTTTTTTGTTTTTTTTTT',
  'TTTTTTT...:...TTTTTTT',
  'TTT.......:.......TTT',
  '^^^T..,...:...,..T^^^',
  '^^^.......:.......^^^',
  '^v:::::::::::::::::v^',
  '^^^.......:.......^^^',
  'TT..,.....:...,....TT',
  'T.........:....u...^^',
  'T....,....:::::::::v^',
  'T.........:...,....^^',
  'TT...,....:.......TTT',
  'TTT.......:......TTTT',
  '~~~~~~~~~~=~~~~~~~~~~',
  '~~~~~~~~~~=~~~~~~~~~~',
  '~~~~~~~~~~~~~~~~~~~~~',
] as const;

export const DEPTHS = {
  landing: LANDING, asphodel: ASPHODEL,
  hill: floorOf(HILL), hillDone: dry(HILL), hilltop: floorOf(HILLTOP), hilltopDone: dry(HILLTOP),
  loom: floorOf(LOOM), lethe: floorOf(LETHE), farBank: floorOf(FAR_BANK),
  stairs: floorOf(STAIRS), stairsDone: carpeted(STAIRS), lastStairs: floorOf(LAST_STAIRS), lastStairsDone: carpeted(LAST_STAIRS),
};

// ---------------------------------------------------------------- the loom

export interface Cloth {
  /** The rows of the loom that belong to it. */
  from: number;
  to: number;
  until: Flag;
}
/** From the bottom to the top, because that is the way you are going. */
export const CLOTHS: readonly Cloth[] = [{ from: 18, to: 22, until: 'firstWeave' }, { from: 11, to: 16, until: 'secondWeave' }, { from: 3, to: 9, until: 'loomWoven' }];
export const clothAt = ({ y }: Cell): Cloth | undefined => CLOTHS.find(({ from, to }) => y >= from && y <= to);

/** 0 for a plain square, the number of the bead if there is one, and undefined if it isn't on the loom at all. */
export function beadAt(cell: Cell): number | undefined {
  const letter = clothAt(cell) && LOOM[cell.y]?.[cell.x];
  return letter === '#' ? 0 : letter && /[1-9]/.test(letter) ? Number(letter) : undefined;
}
const squaresOf = ({ from, to }: Cloth): number[] => LOOM.slice(from, to + 1).flatMap((_, dy) => [...LOOM[from + dy]!].flatMap((_, x) => beadAt({ x, y: from + dy }) ?? []));
export const sizeOf = (cloth: Cloth): number => squaresOf(cloth).length;
export const lastBead = (cloth: Cloth): number => Math.max(...squaresOf(cloth));

// ---------------------------------------------------------------- arriving somewhere

/** One step below the top of each hill and each flight: whoever stands here has done it. For the stairs, all of the candles have to be burning. */
export const TOPS: Partial<Record<MapId, { cell: Cell; until: Flag }>> = {
  hill: { cell: { x: 1, y: 1 }, until: 'hillClimbed' },
  hilltop: { cell: { x: 8, y: 3 }, until: 'topReached' },
  stairs: { cell: { x: 5, y: 1 }, until: 'firstFlight' },
  lastStairs: { cell: { x: 3, y: 1 }, until: 'upAgain' },
};
