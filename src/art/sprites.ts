import type { SpeciesId } from '../core/types.ts';
import type { NpcId } from '../data/story.ts';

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

export const CREATURE_SPRITES: Record<SpeciesId, Sprite> = {
  parcelot: {
    palette: { k: INK, o: '#ee8a3c', d: '#c9622a', c: '#fbe3bd', p: '#f2a0a0', w: WHITE, b: '#8a4b34', r: '#d3423a', y: '#f7cf5e' },
    rows: [
      '..kk........kk..',
      '.kook......kook.',
      '.kopok....kopok.',
      '.kooookkkkooook.',
      '.koodooddoodook.',
      'kooooooooooooook',
      'kookkooooookkook',
      'kookwooooookwook',
      'kooooocppcoooook',
      '.kooocckkccoook.',
      '..kkoccccccokk..',
      '.kobbkkkkkoook..',
      '.koobbccoobbbbk.',
      '.koocbbcoobrybk.',
      '.kooccbboobbbbk.',
      '..kkkkkkkkkkkk..',
    ],
  },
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
  gableback: {
    palette: { k: INK, s: '#e8c462', t: '#c4933d', g: '#6aa84f', d: '#4a8040', w: WHITE, n: '#f0a8a0', y: '#ffe9a8' },
    rows: [
      '.........k',
      '........kk',
      '.......kss',
      '......ksst',
      '.....kssts',
      '....ksstss',
      '...ksstsss',
      '..ksstsskk',
      '.ksstsskyy',
      'ksstssskyk',
      'kttktstkyy',
      '.kkgkkkkkk',
      '.kgggggggg',
      '.kggkkgggg',
      '.kggkwgggg',
      '.kggggnkkk',
      '..kdgggggg',
      '.kddkddddd',
      '.kddkkkkkk',
      '..kk......',
    ],
  },
  lampyre: {
    palette: { k: INK, c: '#f3e4c8', y: '#ffd75a', o: '#f08a3a', w: WHITE, r: '#7d3f58', m: '#a85a6e' },
    rows: [
      '..k.......',
      '...k....kk',
      '....k..kmm',
      '.....kkmmm',
      '......kmkk',
      '......kmkw',
      '.kkk..kmmm',
      'kccckkkrrr',
      'kcccckkyyy',
      '.kccckyyww',
      '..kcckyyww',
      '...kkkoyyw',
      '..k.kkoyyy',
      '.k...kooyy',
      'k...k.kooo',
      '....k..kkk',
      '...kk.....',
    ],
  },
  weirwolf: {
    palette: { k: INK, t: '#3fa7b5', d: '#2b7a90', l: '#a9e4e0', w: WHITE, b: '#8a5a3a', n: '#c98a5a' },
    rows: [
      '.kk.......',
      '.ktk......',
      '.kttk..kkk',
      '.kdttkkttt',
      '.ktttttttt',
      'kttttttttt',
      'kttkkttttl',
      'kttkwtttll',
      '.kttttttll',
      '.kdttttlkk',
      '..kdttllkk',
      '..kkdtllll',
      '.kbnkkdlll',
      'kbnbnbkkkk',
      'kkbnbnbnbn',
      '.kkkkkkkkk',
      '..kdttttll',
      '..kdttttll',
      '..kttkkttk',
      '..kkkk.kkk',
    ],
  },
  // Half as big again as the others, so you know before you read a word.
  ballotross: {
    palette: { k: INK, w: WHITE, g: '#b9c4d6', y: '#f7cf5e', o: '#e08a2e', b: '#5f7fb5', d: '#46649a', r: '#d3423a' },
    rows: [
      '.........kk.',
      '........kwwk',
      '.......kwwww',
      '......kwwwww',
      '......kwkkww',
      '......kwkwyy',
      '......kwwwyo',
      '..kkk..kwwoo',
      '.kwwwk.kkwwo',
      'kwwwwwkkwwww',
      'kwwwwwwwwwww',
      'kgwwwwwwwwww',
      'kgwwwwkkkkkk',
      '.kgwwwkbbbbb',
      '.kggwwkbkkkk',
      '..kggwkbbbbb',
      '...kkgkbbrrr',
      '.....kkddrrr',
      '......kddddd',
      '......kkkkkk',
      '........koo.',
    ],
  },
};

export type Facing = 'down' | 'up' | 'side';

/** One body for everybody. Swapping the palette makes a new person: the oldest trick in retro games. */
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

const BASE: Palette = { k: INK, f: '#f0c39a', p: '#4a4f6e', P: '#3a3e58', a: '#8a4b34', b: '#a9603f' };

/** h = hat, v = peak, r = hair, c = coat. a and b are the bag strap and bag. */
const LOOKS: Record<'player' | NpcId, Palette> = {
  player: { h: '#d3423a', v: '#8f2b2b', r: '#5b3a2e', c: '#2f5f9e' },
  odda: { h: '#f3ede0', v: '#d8cfbd', r: '#b9b4ad', c: '#c98a5a', a: '#f3ede0', b: '#f3ede0', f: '#d9a27c' },
  pim: { h: '#6fb56a', v: '#4a8a50', r: '#c9622a', c: '#f2c14e', a: '#f2c14e', b: '#dca935' },
  bram: { h: '#4a4f6e', v: '#33374f', r: '#33374f', c: '#7a5a8c', a: '#7a5a8c', b: '#67497a', f: '#a9714f' },
};

export type PersonId = keyof typeof LOOKS;
export const PEOPLE = Object.keys(LOOKS) as PersonId[];

export function personSprite(who: PersonId, facing: Facing): Sprite {
  return { rows: PERSON[facing], palette: { ...BASE, ...LOOKS[who] } };
}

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
  /** Parcelot as seen on the map, looking right. */
  cat: {
    palette: { k: INK, o: '#ee8a3c', d: '#c9622a', c: '#fbe3bd', b: '#8a4b34' },
    rows: [
      '........k..k..',
      '.kk.....kkkk..',
      'kook....koook.',
      'kkok...kookokk',
      '..kok..koooook',
      '..kookkkooocck',
      '...koobbdokkk.',
      '...kodobboook.',
      '...koooobbook.',
      '...kokkkkokok.',
      '...kk....kkkk.',
    ],
  },
  post: {
    palette: { k: INK, w: WHITE, g: '#c9c0ae', r: '#d3423a', b: '#2f5f9e' },
    rows: [
      '...kkkkkkkkkk...',
      '...kgwwwwwwgk...',
      '...kwgwwwwgwk...',
      '...kwwgrrgwwk...',
      '...kwwwrrwwwk...',
      '.kkkkkkkkkkkkkk.',
      '.kwwwwwwwwwwbbk.',
      '.kwggggwwwwwbbk.',
      '.kwgggggggwwwwk.',
      'kkkkkkkkkkkkkkkk',
      'kwwwwwwwwwwwrrwk',
      'kwgggggwwwwwrrwk',
      'kwggggggggwwwwwk',
      'kkkkkkkkkkkkkkkk',
    ],
  },
  letterPlain: { palette: { k: INK, w: WHITE, g: '#d8cfbd', r: '#d3423a' }, rows: ['kkkkkkk', 'kgwwwww', 'kwgwwww', 'kwwgwww', 'kwwwggr', 'kwwwwwr', 'kwwwwww', 'kkkkkkk'] },
  letterExpress: { palette: { k: INK, w: '#dbe8f7', g: '#7fa3d1', r: '#2f5f9e' }, rows: ['kkkkkkk', 'kgwwwww', 'kwgwwww', 'kwwgwww', 'kwwwggr', 'krrwwwr', 'krrwwww', 'kkkkkkk'] },
  letterGold: { palette: { k: INK, w: '#fff3c9', g: '#d99a2b', r: '#d3423a' }, rows: ['kkkkkkk', 'kgggggg', 'kgwwwww', 'kgwgwww', 'kgwwggr', 'kgwwwwr', 'kgggggg', 'kkkkkkk'] },
  marker: {
    palette: { k: INK, y: '#ffd75a', o: '#f0a83a' },
    rows: ['.kk', '.ky', '.ky', '.ky', '.ko', '.kk', '.ko', '.kk'],
  },
} satisfies Record<string, Sprite>;
