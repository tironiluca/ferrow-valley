import type { Creature, SpeciesId } from '../core/types.ts';
import type { Cell } from '../core/world.ts';
import { rootOf } from './creatures.ts';
import { t } from '../text/index.ts';
import type { MapId, Tile } from './map.ts';

/*
 * When things are said. The words themselves are in src/text, one file per language.
 * The quest is a set of yes/no flags, and everything else is derived from them: what people say, what the goal is,
 * who has a "!" over their head. Nothing can get out of step. Chapter one is the first act of a hero's journey;
 * docs/STORY.md has the whole arc.
 */

export type Flag = 'introSeen' | 'steppedOut' | 'tookCart' | 'metOdda' | 'millRunning' | 'gateOpen' | 'chapterDone' | 'boostExplained' | 'parcelotRefused';
export type NpcId = 'odda' | 'pim' | 'bram';

export interface StoryState {
  flags: Record<Flag, boolean>;
  party: readonly Creature[];
  /** Those who joined you but are staying at the post office for now. */
  lodge: readonly Creature[];
}

export interface Npc {
  name: string;
  map: MapId;
  cell: Cell;
}

export interface Choice {
  label: string;
  detail: string;
  /** How the world answers. */
  lines: readonly string[];
  sets?: Flag;
}

/** Played in order: lines, then the choice and its answer, then `after`. A line in (brackets) is nobody's voice. */
export interface Talk {
  lines: readonly string[];
  choice?: { prompt: string; options: readonly Choice[] };
  after?: readonly string[];
  /** Flag to raise once everything has been read. */
  sets?: Flag;
}

export const NPCS: Record<NpcId, Npc> = {
  odda: { name: 'Odda', map: 'village', cell: { x: 17, y: 7 } },
  pim: { name: 'Pim', map: 'village', cell: { x: 10, y: 6 } },
  bram: { name: 'Bram', map: 'village', cell: { x: 13, y: 2 } },
};

/** What you find when you look at something. */
export function examine(tile: Tile): readonly string[] | undefined {
  const { advert, rug, desk, shelves, post } = t().story.examine;
  const found: Partial<Record<Tile, readonly string[]>> = { A: advert, R: rug, D: desk, S: shelves, p: post };
  return found[tile];
}

/** Grown-up creatures count as what they were, and it doesn't matter who stayed at home. */
const has = (s: StoryState, species: SpeciesId) => [...s.party, ...s.lodge].some((c) => rootOf(c.species) === species);
const hasWeirling = (s: StoryState) => has(s, 'weirling');

const TALKS: Record<NpcId, (s: StoryState) => Talk> = {
  odda: (s) => {
    const says = t().story.odda;
    if (s.flags.millRunning) return { lines: says.breakfast };
    if (s.flags.metOdda && hasWeirling(s)) return { lines: says.millTurns, sets: 'millRunning' };
    // Call, refusal, mentor. Refusing is allowed, and the answer to it is a clue.
    return {
      sets: 'metOdda',
      lines: says.hello,
      choice: { prompt: says.cart, options: [says.stay, { ...says.leave, sets: 'tookCart' }] },
      after: [...(hasWeirling(s) ? says.alreadyWeirling : says.findWeirling), ...says.advice],
    };
  },
  pim: (s) => {
    const says = t().story.pim;
    if (has(s, 'ballotross')) return { lines: says.metHer };
    if (s.flags.millRunning) return { lines: says.rumour };
    return { lines: has(s, 'thatchling') ? says.thatchling : says.song };
  },
  bram: (s) => {
    const says = t().story.bram;
    if (s.flags.gateOpen) return { lines: says.open };
    // Threshold guardian: he doesn't want to fight you, he wants to know if you mean it.
    if (s.flags.millRunning) return { lines: says.bread, sets: 'gateOpen' };
    return { lines: [...(s.flags.tookCart ? says.tookCart : []), ...says.closed] };
  },
};

export const talkTo = (npc: NpcId, state: StoryState): Talk => TALKS[npc](state);

export interface Objective {
  text: string;
  npc?: NpcId;
}

/** The player should always be able to answer "what am I doing?" by glancing at one line. */
export function objective(s: StoryState): Objective {
  const { steppedOut, metOdda, millRunning, gateOpen, chapterDone } = s.flags;
  const { goals } = t().story;
  if (chapterDone && has(s, 'ballotross')) return { text: goals.complete };
  if (chapterDone) return { text: goals.rumour };
  if (gateOpen) return { text: goals.goNorth };
  if (millRunning) return { text: goals.bringBread, npc: 'bram' };
  if (metOdda && hasWeirling(s)) return { text: goals.bringWeirling, npc: 'odda' };
  if (metOdda) return { text: goals.recruit };
  if (steppedOut) return { text: goals.findOdda, npc: 'odda' };
  return { text: goals.lookAround };
}
