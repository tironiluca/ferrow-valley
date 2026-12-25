import type { Gifts, ItemId, SpeciesId, VowKind } from '../core/types.ts';

/*
 * Everybody who wants to fight you on purpose. A challenger stands somewhere on a map (see whereabouts.ts), brings a team, and
 * pays once. After that it is practice.
 *
 * Teams are written with whole names and levels, so a glance tells you how hard somebody is. The tests check the rest: that every
 * one can be beaten by a team of the same level, that nobody can be beaten by pressing buttons, and that it gets harder on the way down.
 */

export interface Fighter {
  species: SpeciesId;
  level: number;
  gifts?: Gifts;
}

export interface Prize {
  /** Skill points. */
  points: number;
  nails: number;
  vows?: Partial<Record<VowKind, number>>;
  items?: Partial<Record<ItemId, number>>;
}

export interface Challenger {
  /** One after the other, in this order. */
  team: readonly Fighter[];
  /**
   * pact: does what it is told, always the same thing. rival: looks for the best move, and saves up glory for it.
   * See FoeStyle in core/battle.ts.
   */
  foe: 'pact' | 'rival';
  /** For the first win. */
  prize: Prize;
  /** There is nothing to repeat: this one was about something. */
  once?: true;
}

const team = (...fighters: readonly (readonly [species: SpeciesId, level: number])[]): Fighter[] => fighters.map(([species, level]) => ({ species, level }));

/**
 * The Labours: ten ledges down a waterfall, one trial on each. In this order, because every trial wants to see the laurel of the one
 * before. Each keeper has an element, and one guest who is there for whoever comes to beat that element.
 */
export const KEEPERS = ['oracle', 'sphinx', 'norn', 'labyrinth', 'loki', 'cyclops', 'rainbow', 'heel', 'pandora', 'atlas'] as const;
export type KeeperId = (typeof KEEPERS)[number];

export const CHALLENGERS = {
  // Other people who answered the call. They were a little later.
  wilmot: { foe: 'rival', team: team(['acorntant', 5], ['recordadder', 6]), prize: { points: 2, nails: 12, items: { tea: 2 } } },
  ottoline: { foe: 'rival', team: team(['hedgelock', 8], ['kindlekid', 8], ['tinkerrier', 9]), prize: { points: 2, nails: 16, items: { salts: 1 } } },
  corvin: { foe: 'rival', team: team(['clockatoo', 12], ['jaguarnache', 13], ['oboa', 14]), prize: { points: 2, nails: 24, vows: { solemn: 2 } } },

  /**
   * In this order. The first three should have grown up levels ago. They haven't, and Tobin has asked the oracle about it.
   * A careful player nearly always wins this, a careless one about half the time. The tests hold it there.
   */
  tobin: {
    foe: 'pact',
    once: true,
    team: [
      { species: 'thatchling', level: 11 },
      { species: 'weirling', level: 11 },
      { species: 'wickit', level: 10 },
      // Quick, lucky, and a good deal more charming than anybody has written down.
      { species: 'sootkit', level: 10, gifts: { hp: 100, attack: 100, defence: 98, spirit: 100, resolve: 100, speed: 106, luck: 108, charm: 120 } },
    ],
    prize: { points: 3, nails: 0 },
  },

  // The High Meadow. Nobody has sent them: they have come over to see what you are made of. Up here, everybody has grown.
  gableback: { foe: 'rival', team: team(['thatchling', 11], ['gableback', 14]), prize: { points: 1, nails: 20 } },
  bruinoche: { foe: 'rival', team: team(['doughmouse', 13], ['bruinoche', 15]), prize: { points: 1, nails: 10, items: { biscuit: 1, porridge: 2 } } },
  lampyre: { foe: 'rival', team: team(['wickit', 13], ['fawneral', 13], ['lampyre', 15]), prize: { points: 1, nails: 10, vows: { solemn: 1 } } },
  scarecrew: { foe: 'rival', team: team(['peatchick', 14], ['dingbat', 14], ['scarecrew', 16]), prize: { points: 1, nails: 10, items: { trumpet: 1 } } },
  weirwolf: { foe: 'rival', team: team(['canoodle', 14], ['dripphin', 15], ['weirwolf', 17]), prize: { points: 1, nails: 10, items: { salts: 1 } } },
  /** Alone, against all of you. Forty years of getting up at six: it takes a great deal to knock this one over. */
  tollwether: {
    foe: 'rival',
    once: true,
    team: [{ species: 'tollwether', level: 18, gifts: { hp: 280, attack: 110, defence: 112, spirit: 110, resolve: 115, speed: 100, luck: 105, charm: 115 } }],
    prize: { points: 3, nails: 0, vows: { gold: 1 } },
  },

  // On the stairs of the pyramid. You can also just give it something to eat.
  jaguar: { foe: 'rival', team: team(['jaguarnache', 34], ['crockodile', 34], ['quetzalcoatlas', 35], ['balamocha', 37]), prize: { points: 3, nails: 60, items: { apple: 1, candle: 1 } } },

  // In the pool under the mountain. The names in here are only for the look of it: see teamOf().
  narcissus: { foe: 'rival', team: team(['lancelynx', 14]), prize: { points: 3, nails: 0, vows: { gold: 1 }, items: { spark: 1 } } },

  // In front of the drain under the mill. A fright would do as well.
  charybdis: { foe: 'rival', team: team(['umbrellyfish', 16], ['barkentine', 17], ['narwrench', 19]), prize: { points: 1, nails: 25, items: { tea: 2 } } },

  oracle: { foe: 'rival', team: team(['tickadee', 12], ['clockatoo', 14], ['squirrency', 15]), prize: { points: 1, nails: 20 } },
  sphinx: { foe: 'rival', team: team(['arachknit', 18], ['ironmongrel', 18], ['calamarchive', 19], ['owlmanac', 20]), prize: { points: 1, nails: 25, vows: { solemn: 1 }, items: { fig: 1 } } },
  norn: { foe: 'rival', team: team(['umbrellyfish', 24], ['oboa', 25], ['barracurer', 25], ['quetzalcoat', 26]), prize: { points: 1, nails: 30, items: { trumpet: 2 } } },
  labyrinth: { foe: 'rival', team: team(['gourmander', 30], ['sturgeneral', 31], ['moletorway', 31], ['balamocha', 32]), prize: { points: 2, nails: 40, vows: { gold: 1 }, items: { sandal: 2 } } },
  loki: { foe: 'rival', team: team(['treasurrel', 40], ['moletorway', 41], ['drawbristle', 41], ['kilnosaur', 42]), prize: { points: 2, nails: 50, vows: { solemn: 2 }, items: { net: 2, candle: 1 } } },
  cyclops: { foe: 'rival', team: team(['mansaurd', 47], ['toadthrone', 47], ['fenriver', 48], ['drawbristle', 48], ['cerburnace', 50]), prize: { points: 2, nails: 60, items: { bolt: 3 } } },
  rainbow: { foe: 'rival', team: team(['dreadnoodle', 58], ['crabarossa', 58], ['swinferno', 59], ['leviatap', 59], ['fenriver', 61]), prize: { points: 2, nails: 70, vows: { gold: 1 }, items: { stew: 3 } } },
  heel: { foe: 'rival', team: team(['peacrackatoa', 69], ['ibexplosion', 69], ['symphython', 70], ['waxcalibur', 71], ['owlmighty', 72]), prize: { points: 2, nails: 80, vows: { solemn: 3 }, items: { aegis: 3, candle: 2 } } },
  pandora: { foe: 'rival', team: team(['scarecrowd', 81], ['beamoth', 81], ['moosoleum', 82], ['ursourdough', 82], ['cathedracula', 84]), prize: { points: 3, nails: 90, vows: { gold: 1 }, items: { spark: 2 } } },
  atlas: { foe: 'rival', team: team(['mulchiraptor', 93], ['sturgeneral', 93], ['toadthrone', 94], ['cerburnace', 94], ['jackalantern', 95], ['mansaurd', 96]), prize: { points: 5, nails: 150, vows: { gold: 3 }, items: { apple: 3, lantern: 1 } } },
} satisfies Record<string, Challenger> & Record<KeeperId, Challenger>;

export type ChallengerId = keyof typeof CHALLENGERS;
export const CHALLENGER_IDS = Object.keys(CHALLENGERS) as ChallengerId[];
export const challenger = (id: ChallengerId): Challenger => CHALLENGERS[id];
export const isChallenger = (id: string): id is ChallengerId => id in CHALLENGERS;

/** Raised when you beat somebody. One flag is all there is to know about it, so nothing can disagree with it. */
export type Won = `beat${Capitalize<ChallengerId>}`;
export const won = (id: ChallengerId): Won => `beat${id[0]!.toUpperCase()}${id.slice(1)}` as Won;

/** The one who tore up the paper. */
export const SOOTKIT = CHALLENGERS.tobin.team[3]!;
