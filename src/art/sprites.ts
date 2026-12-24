import type { SpeciesId } from '../core/types.ts';
import type { PersonNpc } from '../data/story.ts';

/*
 * Placeholder art, drawn as text so there are no files to manage while the design is still moving.
 * One letter = one pixel, looked up in a palette. '.' is transparent.
 * Rows up to 12 wide are a left half and get mirrored. Longer rows are used as they are.
 */

export type Palette = Record<string, string>;

export interface Sprite {
  rows: readonly string[];
  palette: Palette;
}

const INK = '#23263a';
const WHITE = '#fdf9f0';

/** Creatures you can see standing on a map. For battles there is src/art/battlers.ts. */
export type MapCreature = Extract<SpeciesId, 'thatchling' | 'wickit' | 'weirling' | 'sootkit'>;

export const CREATURE_SPRITES: Record<MapCreature, Sprite> = {
  thatchling: {
    palette: { k: INK, s: '#e8c462', t: '#c4933d', g: '#6aa84f', d: '#4a8040', w: WHITE, n: '#f0a8a0' },
    rows: [
      '......kk',
      '....kkst',
      '...kstss',
      '..kssstt',
      '.kstssss',
      'ktsstsst',
      'kssstsss',
      'ktkstkst',
      '.kgkgkgk',
      '.kgkkggg',
      '.kgkwggg',
      '.kgggnkk',
      '.kdggggg',
      '..kdgggg',
      '..kddkkd',
      '...kk..k',
    ],
  },
  wickit: {
    palette: { k: INK, y: '#ffd75a', o: '#f08a3a', w: WHITE, r: '#7d3f58', m: '#a85a6e', c: '#f3e4c8' },
    rows: [
      '.......o',
      '......oy',
      '......oy',
      '......ow',
      '.k.....k',
      '..k...kc',
      '...k.kcc',
      '....kkcc',
      '...kmmmm',
      '..kmkkmm',
      '..kmkwmm',
      'k.kmmmmk',
      'kkkrmmmm',
      '.kkrrmmm',
      '..k.krrr',
      '.kk.kk.k',
    ],
  },
  weirling: {
    palette: { k: INK, t: '#3fa7b5', d: '#2b7a90', l: '#a9e4e0', w: WHITE, b: '#8a5a3a', n: '#c98a5a' },
    rows: [
      '........',
      '..kk....',
      '.kdtk.kk',
      'kdldtktt',
      'kdlldttt',
      '.kdldttt',
      '..kttttt',
      '.kttkktt',
      '.kttkwtt',
      '.ktttttk',
      '.kdtllll',
      'kbkdllll',
      'knbktlll',
      'kbnkddll',
      '.kkkkddd',
      '...kkkkk',
    ],
  },
  // A brush for a tail. The rest of the job came naturally.
  sootkit: {
    palette: { k: INK, g: '#5a5f73', d: '#444859', s: '#8b90a3', c: '#e9e2d2', p: '#e08a8a', w: WHITE },
    rows: [
      '............kkk.',
      '...........ksgsk',
      '.kk...kk...kgsgk',
      'kgpk.kpgk..ksgsk',
      'kggkkkggk..kgsgk',
      'kgggggggk...kgk.',
      'kgkkgkkgk...kgk.',
      'kgkwgkwgk...kgk.',
      'kgggggggk..kgk..',
      '.kgcppcgk..kgk..',
      '..kgccgkk.kgk...',
      '..kgcccggkkgk...',
      '.kggcccgggggk...',
      '.kggcccggggk....',
      '.kdgcccggdk.....',
      '.kddkkkkddk.....',
      '..kk....kk......',
    ],
  },
};

export type Facing = 'down' | 'up' | 'side';

/** One body for everybody else. Swapping the palette makes a new person: the oldest trick in retro games. */
const PERSON: Record<Facing, readonly string[]> = {
  down: [
    '................',
    '....kkkkkkkk....',
    '...khhhhhhhhk...',
    '...khhhhhhhhk...',
    '..kvvvvvvvvvvk..',
    '...kfkffffkfk...',
    '...kfkffffkfk...',
    '...kffffffffk...',
    '....kkkkkkkk....',
    '...kaccccccbk...',
    '..kfkaccccbkfk..',
    '..kfkcacccbkfk..',
    '...kkccaccbkk...',
    '....kpppppPk....',
    '....kpPkkppk....',
    '....kkk..kkk....',
  ],
  up: [
    '................',
    '....kkkkkkkk....',
    '...khhhhhhhhk...',
    '...khhhhhhhhk...',
    '...khhhhhhhhk...',
    '...krrrrrrrrk...',
    '...krrrrrrrrk...',
    '...kfrrrrrrfk...',
    '....kkkkkkkk....',
    '...kccccccack...',
    '..kfkccccackfk..',
    '..kfkccbbbbkfk..',
    '...kkccbbbbk....',
    '....kpppppPk....',
    '....kpPkkppk....',
    '....kkk..kkk....',
  ],
  side: [
    '................',
    '....kkkkkkkk....',
    '...khhhhhhhhk...',
    '...khhhhhhhhk...',
    '...khhhhhvvvvk..',
    '...krrffffkfk...',
    '...krrffffkfk...',
    '...krffffffk....',
    '....kkkkkkk.....',
    '....kcaccck.....',
    '....kccfack.....',
    '...kbbbfcck.....',
    '...kbbbkcck.....',
    '....kppppPk.....',
    '....kpPkppk.....',
    '....kkkkkkk.....',
  ],
};

/** The hero has a body of their own: a tin helmet with a plume, and a cape cut for somebody taller. */
const HERO: Record<Facing, readonly string[]> = {
  down: [
    '......krrk......',
    '....kkkrrkkk....',
    '...kssssssssk...',
    '...kssssssssk...',
    '...kSSSSSSSSk...',
    '...kfkffffkfk...',
    '...kfkffffkfk...',
    '...kffffffffk...',
    '....kkkkkkkk....',
    '...krryccyrrk...',
    '..krfccccccfrk..',
    '..krfccccccfrk..',
    '..kRkcccccckRk..',
    '..kRkpppppPkRk..',
    '..kkkpPkkppkkk..',
    '....kkk..kkk....',
  ],
  up: [
    '......krrk......',
    '....kkkrrkkk....',
    '...kssssssssk...',
    '...kssssssssk...',
    '...kssssssssk...',
    '...kSSSSSSSSk...',
    '...khhhhhhhhk...',
    '...kfhhhhhhfk...',
    '....kkkkkkkk....',
    '...kyrrrrrryk...',
    '..krrrrrrrrrrk..',
    '..krrRrrrrRrrk..',
    '..krrRrrrrRrrk..',
    '..kRrRrrrrRrRk..',
    '..kRRRRRRRRRRk..',
    '...kkkkkkkkkk...',
  ],
  side: [
    '....kkrrk.......',
    '...krrrkkkkk....',
    '...kssssssssk...',
    '...kssssssssk...',
    '...kSSSSSSSSk...',
    '...khhffffkfk...',
    '...khhffffkfk...',
    '...khffffffk....',
    '....kkkkkkk.....',
    '...krryccck.....',
    '..krrrkccfk.....',
    '..krrrkccfk.....',
    '.krrRrkccck.....',
    '.krRrRkpppk.....',
    'kRRRRRkpPpk.....',
    '.kkkkkkkkkk.....',
  ],
};

const BASE: Palette = { k: INK, f: '#f0c39a', p: '#4a4f6e', P: '#3a3e58', a: '#8a4b34', b: '#a9603f' };

/** h = hat, v = peak, r = hair, c = coat. a and b are the bag strap and bag. */
const LOOKS: Record<'player' | PersonNpc, Palette> = {
  // s, S = helmet, r, R = cape and plume.
  player: { s: '#b9c4d0', S: '#76869a', h: '#5b3a2e', r: '#d3423a', R: '#9c2f2f', y: '#f7cf5e', c: '#2f5f9e' },
  odda: { h: '#f3ede0', v: '#d8cfbd', r: '#b9b4ad', c: '#c98a5a', a: '#f3ede0', b: '#f3ede0', f: '#d9a27c' },
  pim: { h: '#6fb56a', v: '#4a8a50', r: '#c9622a', c: '#f2c14e', a: '#f2c14e', b: '#dca935' },
  bram: { h: '#4a4f6e', v: '#33374f', r: '#33374f', c: '#7a5a8c', a: '#7a5a8c', b: '#67497a', f: '#a9714f' },
  nell: { h: '#e6a23c', v: '#b97a24', r: '#7a4a2e', c: '#8c4f5c', a: '#f3ede0', b: '#f3ede0', f: '#c68a5e' },
  // His tunic is your tunic, after forty years in the sun.
  josper: { h: '#ece8de', v: '#ece8de', r: '#ece8de', c: '#7f97b8', a: '#7f97b8', b: '#7089ab' },
  tobin: { h: '#3e5a50', v: '#2c423a', r: '#2c2a33', c: '#dcd6c4', a: '#c98a3a', b: '#e0b060', f: '#e8b896' },
  registrar: { h: '#9aa1b3', v: '#9aa1b3', r: '#9aa1b3', c: '#2f3247', a: '#c9a24a', b: '#2f3247', f: '#e3bfa4' },
};

export type PersonId = keyof typeof LOOKS;
export const PEOPLE = Object.keys(LOOKS) as PersonId[];

export function personSprite(who: PersonId, facing: Facing): Sprite {
  return { rows: (who === 'player' ? HERO : PERSON)[facing], palette: { ...BASE, ...LOOKS[who] } };
}

/** An open scroll with a seal. The better the vow, the better the paper. */
const SCROLL = [
  '.kkkkkk',
  'kwwwwww',
  'kgggggg',
  '.kkkkkk',
  '..kwwww',
  '..kwlll',
  '..kwwww',
  '..kwlll',
  '..kwwwr',
  '.kkkkkr',
  'kwwwwrr',
  'kgggggr',
  '.kkkkkk',
];

export const PROP_SPRITES = {
  kettle: {
    palette: { k: INK, s: '#8fa3b5', l: '#cfdbe4', d: '#66788a', o: '#f08a3a', y: '#ffd75a', b: '#6b4a35' },
    rows: [
      '................',
      '.....kkkkkk.....',
      '....k......k....',
      '....k..kk..k....',
      '.....kkddkk.....',
      '....kslssssk.kk.',
      '...kslssssssksk.',
      '...ksssssssssk..',
      '...kssssssssk...',
      '...kddsssssdk...',
      '....kkkkkkkk....',
      '......oyo.......',
      '.....oyyyo......',
      '....oyyoyyo.....',
      '..bbbboyobbbb...',
      '...bbbbbbbbb....',
    ],
  },
  lamp: {
    palette: { k: INK, g: '#8d93a8', y: '#5d6480', w: '#737b99' },
    rows: [
      '.....kkkkkk.....',
      '....kggggggk....',
      '.....kywwyk.....',
      '.....kywwyk.....',
      '.....kyyyyk.....',
      '......kkkk......',
      '.......kk.......',
      '.......kg.......',
      '.......kg.......',
      '.......kg.......',
      '.......kg.......',
      '.......kg.......',
      '.......kg.......',
      '......kkgk......',
      '.....kkkggk.....',
      '................',
    ],
  },
  lampLit: {
    palette: { k: INK, g: '#8d93a8', y: '#ffb84a', w: '#fff3b0' },
    rows: [
      '.....kkkkkk.....',
      '....kggggggk....',
      '.....kywwyk.....',
      '.....kywwyk.....',
      '.....kyyyyk.....',
      '......kkkk......',
      '.......kk.......',
      '.......kg.......',
      '.......kg.......',
      '.......kg.......',
      '.......kg.......',
      '.......kg.......',
      '.......kg.......',
      '......kkgk......',
      '.....kkkggk.....',
      '................',
    ],
  },
  pole: {
    palette: { k: INK, b: '#a9764f', d: '#7a5238', s: '#e8c462', t: '#c4933d', r: '#9c3b46' },
    rows: [
      '......kkkk......',
      '.....kssssk.....',
      '.....krrrrk.....',
      '..kkkssssttkkk..',
      '...kkkkkkkkkk...',
      '......kbdk......',
      'kkkkkkkbdkkkkkkk',
      'kbbbbbbbdbbbbbdk',
      'kkkkkkkbdkkkkkkk',
      '......kbdk......',
      '......kbdk......',
      '......kbdk......',
      '......kbdk......',
      '......kbdk......',
      '......kbdk......',
      '......kkkk......',
    ],
  },
  sign: {
    palette: { k: INK, b: '#a9764f', d: '#7a5238', w: WHITE },
    rows: [
      '................',
      '.kkkkkkkkkkkkkk.',
      '.kbbbbbbbbbbbbk.',
      '.kbwwbwwwbwwbbk.',
      '.kbbbbbbbbbbbbk.',
      '.kbwbwbbwwbwbbk.',
      '.kbbbbbbbbbbbbk.',
      '.kkkkkkkkkkkkkk.',
      '......kddk......',
      '......kddk......',
      '......kddk......',
      '.....kkddkk.....',
    ],
  },
  floodStone: {
    palette: { k: INK, g: '#8d8a94', l: '#b3b0b8', d: '#6c6974', t: '#4fabc8' },
    rows: [
      '.....kkkkkk.....',
      '....klggggdk....',
      '...klgggggddk...',
      '...klgkkkgddk...',
      '...klgggggddk...',
      '...klgkkggddk...',
      '...klgggggddk...',
      '...klgkkkgddk...',
      '...klgggggddk...',
      '...klgkkggddk...',
      '..ttlgggggddtt..',
      '...tttttttttt...',
    ],
  },
  /** Lancelynx as seen on the map, looking right. */
  cat: {
    palette: { k: INK, o: '#ee8a3c', d: '#c9622a', c: '#fbe3bd', r: '#d3423a' },
    rows: [
      '........k..k..',
      '.kk.....kkkk..',
      'kook....koook.',
      'kkok...kookokk',
      '..kok..koooook',
      '..kookkkooocck',
      '...koorrrrkkk.',
      '...krrrrdoook.',
      '...korroooook.',
      '...kokkkkokok.',
      '...kk....kkkk.',
    ],
  },
  /** Nine days of them, rolled up and tied with ribbon. */
  pleas: {
    palette: { k: INK, w: '#f7ecd2', g: '#d3c09a', r: '#d3423a', b: '#2f5f9e' },
    rows: [
      '......kkkkkk....',
      '.....kwwrrwwk...',
      '.....kggrrggk...',
      '...kkkkkkkkkkk..',
      '..kwwwwwkwwbbwk.',
      '..kgggggkggbbgk.',
      '..kkkkkkkkkkkkk.',
      '.kwwbbwwkwwwwwk.',
      '.kwwbbwwkwwwwwk.',
      '.kggbbggkgggggk.',
      'kkkkkkkkkkkkkkkk',
      'kwwwwwwkwwrrwwwk',
      'kwwwwwwkwwrrwwwk',
      'kggggggkggrrgggk',
      'kkkkkkkkkkkkkkkk',
    ],
  },
  vowPlain: { rows: SCROLL, palette: { k: INK, w: '#f7ecd2', g: '#d3c09a', l: '#a99c86', r: '#b98a5a' } },
  vowSolemn: { rows: SCROLL, palette: { k: INK, w: '#dbe8f7', g: '#9dbbdc', l: '#7f97b8', r: '#2f5f9e' } },
  vowGold: { rows: SCROLL, palette: { k: INK, w: '#fff3c9', g: '#eab23c', l: '#c9973a', r: '#d3423a' } },
  marker: {
    palette: { k: INK, y: '#ffd75a', o: '#f0a83a' },
    rows: ['.kk', '.ky', '.ky', '.ky', '.ko', '.kk', '.ko', '.kk'],
  },
} satisfies Record<string, Sprite>;
