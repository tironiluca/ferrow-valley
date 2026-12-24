export type ElementId = 'plain' | 'ember' | 'moss' | 'tide';
export type SpeciesId =
  | 'parcelot' | 'thatchling' | 'gableback' | 'wickit' | 'lampyre' | 'weirling' | 'weirwolf'
  | 'potmole' | 'tarmole' | 'sootkit' | 'smokestoat' | 'ballotross';
export type MoveId =
  | 'nudge' | 'hotStamp' | 'strawWhip' | 'wickFlick' | 'sluice' | 'castVote'
  | 'pothole' | 'brushOff' | 'cinders'
  | 'specialDelivery' | 'roofSlam' | 'lighthouse' | 'millrace' | 'roadworks' | 'cleanSweep'
  | 'sortPost' | 'patchUp' | 'longShot' | 'floodgate' | 'recount' | 'landslide' | 'digIn' | 'upTheFlue';

/** What an individual creature wants from you. Recruiting is reading this correctly. */
export type Want = 'meal' | 'rest' | 'company';

/** What you hand over with an offer. Better letters are more convincing, and rarer. */
export type LetterKind = 'plain' | 'express' | 'gold';

/** The stats you can train. HP is left out: it would be the right answer every time. */
export type TrainedStat = 'attack' | 'defence' | 'speed';

export interface Stats {
  hp: number;
  attack: number;
  defence: number;
  speed: number;
}

/** What a move does besides damage. Most of these bend the dice instead of just adding power. */
export type Effect =
  | { kind: 'heal'; ratio: number }
  | { kind: 'stamps'; amount: number }
  /** Roll the damage dice twice, keep the better. */
  | { kind: 'lucky' }
  /** The target's next attack rolls twice and keeps the worse. */
  | { kind: 'jinx' }
  /** The next hit you take is much weaker. Always goes first, or it would come too late. */
  | { kind: 'brace' }
  /** Always goes first, however slow you are. */
  | { kind: 'first' };

/** Names and descriptions live in src/text, one file per language. */
export interface Move {
  id: MoveId;
  element: ElementId;
  /** 0 = not an attack. */
  power: number;
  /** 0..1 */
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
  training: Record<TrainedStat, number>;
  points: number;
  /** The level at which you last said "not yet" to evolving. It asks again after the next level. */
  waitedAt?: number;
}
