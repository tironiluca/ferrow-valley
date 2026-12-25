import { blend, hash, hills, int, snow, times } from './colour.ts';
import { ball, blob, cut, limb, mark, spikes, surfaceOf, boundsOf, TEXTURES, type Solid } from './sculpt.ts';

/*
 * Whatever stands around on the map: trees, lamp posts, people. Built from the same balls, limbs and shapes as the battle portraits,
 * but lit by the sun instead of by a dramatic composer. One drawing unit is one pixel of art, two of them are one unit of the map.
 */

export interface Figure {
  width: number;
  height: number;
  parts: readonly Solid[];
  /** It has been snowing since you came back up the stairs. */
  snowy?: boolean;
}
export const snowed = (figure: Figure): Figure => ({ ...figure, snowy: true });
export interface Drawing {
  width: number;
  height: number;
  pixels: Uint32Array;
}

const SUN = int('#fff4cf');
const SKY = int('#27335c');
/** Deep shade, shade, plain, light, shine. Much softer than in a fight. */
const daylight = (colour: number, tone: number): number =>
  tone <= 0 ? blend(colour, SKY, 0.52) : tone === 1 ? blend(colour, SKY, 0.27) : tone === 2 ? colour : blend(colour, SUN, tone === 3 ? 0.22 : 0.5);

/** Whatever sticks out gets more paper: at the top, and the same on both sides, so that the feet stay where they are. */
export function draw({ width: sheet, height: tall, parts: given, snowy }: Figure): Drawing {
  const boxes = given.filter((part) => !part.mark).map((part) => boundsOf(part.form));
  const up = Math.max(0, Math.ceil(1.5 - Math.min(...boxes.map((box) => box[1]))));
  const out = Math.max(0, Math.ceil(1.5 - Math.min(...boxes.map((box) => box[0]))), Math.ceil(Math.max(...boxes.map((box) => box[2])) + 1.5 - sheet));
  const [width, height] = [sheet + 2 * out, tall + up];
  const parts = up + out === 0 ? given : given.map((part) => ({ ...part, form: moved(part.form, out, up) }));
  const owner = new Int16Array(width * height).fill(-1);
  const tones = new Int8Array(width * height);
  const colours = new Uint32Array(width * height);
  const flat = new Uint8Array(width * height);
  parts.forEach((part, index) => {
    const surface = surfaceOf(part.form);
    const colour = int(part.colour);
    const [left, top, right, bottom] = boundsOf(part.form);
    for (let y = Math.max(0, Math.floor(top)); y <= Math.min(height - 1, Math.ceil(bottom)); y++) {
      for (let x = Math.max(0, Math.floor(left)); x <= Math.min(width - 1, Math.ceil(right)); x++) {
        const at = y * width + x;
        const normal = surface(x + 0.5, y + 0.5);
        if (!normal || (part.mark && owner[at]! < 0)) continue;
        if (!part.mark) {
          owner[at] = index;
          const light = normal[0] * -0.5 + normal[1] * -0.66 + normal[2] * 0.56;
          tones[at] = light > 0.93 ? 4 : light > 0.72 ? 3 : light > 0.3 ? 2 : light > -0.05 ? 1 : 0;
          if (part.tex) tones[at] = Math.max(0, Math.min(4, tones[at]! + TEXTURES[part.tex](x, y)));
        }
        colours[at] = colour;
        flat[at] = part.flat || part.glow ? 1 : 0;
        // Snow stays on whatever looks up. That is the whole rule, and it works for lamp posts and for trees.
        if (snowy && !part.glow && !part.mark && normal[1] < -0.34 - (hills(x, y, 5, 142) - 0.5) * 0.7) {
          colours[at] = snow(x, y, 0.2);
          tones[at] = Math.max(2, tones[at]!);
        }
      }
    }
  });
  const pixels = new Uint32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = y * width + x;
      const own = owner[at]!;
      const who = (dx: number, dy: number) => (x + dx < 0 || y + dy < 0 || x + dx >= width || y + dy >= height ? -1 : owner[at + dx + dy * width]!);
      if (own < 0) {
        // The outline is a dark version of what it goes around, not black: that is what keeps small pictures soft.
        const side = [who(-1, 0) >= 0 ? at - 1 : -1, who(1, 0) >= 0 ? at + 1 : -1, who(0, -1) >= 0 ? at - width : -1, who(0, 1) >= 0 ? at + width : -1].find((n) => n >= 0);
        if (side !== undefined) pixels[at] = blend(colours[side]!, int('#1d1830'), 0.74);
        continue;
      }
      const behind = (dx: number, dy: number) => who(dx, dy) >= 0 && who(dx, dy) < own;
      const line = !parts[own]!.soft && (behind(0, 1) || behind(1, 0) || behind(-1, 0));
      pixels[at] = flat[at] ? colours[at]! : line ? blend(colours[at]!, SKY, 0.5) : daylight(colours[at]!, tones[at]!);
    }
  }
  return { width, height, pixels };
}

/** `k` makes it bigger or smaller. */
function moved(form: Solid['form'], dx: number, dy: number, k = 1): Solid['form'] {
  if (form.kind === 'ball') return { ...form, x: form.x * k + dx, y: form.y * k + dy, rx: form.rx * k, ry: form.ry * k };
  if (form.kind === 'limb') return { ...form, points: form.points.map(([x, y, r]) => [x * k + dx, y * k + dy, Math.max(r * k, 0.6)] as const) };
  return { ...form, points: form.points.map(([x, y]) => [x * k + dx, y * k + dy] as const) };
}
// ---------------------------------------------------------------- trees

const LEAFY: Record<'oak' | 'birch' | 'gold' | 'rust' | 'rose' | 'may', readonly [string, string, string]> = {
  oak: ['#3f7d48', '#4f9450', '#6db05a'],
  birch: ['#5a9447', '#74ab4c', '#96c55c'],
  gold: ['#b9802c', '#d79c38', '#efbd58'],
  rust: ['#9c4a2a', '#bf6330', '#dc8540'],
  rose: ['#c9788f', '#eba6b4', '#fbd3d6'],
  may: ['#9fb47a', '#dfe3bd', '#fdf9ec'],
};
/** A crown is a heap of clumps, darker at the back and lighter in front, and no two trees throw the same dice. */
function broadleaf(kind: keyof typeof LEAFY, seed: number): Figure {
  const [dark, mid, light] = LEAFY[kind];
  const r = (i: number, from: number, to: number) => from + hash(i, seed, 81) * (to - from);
  const clumps = (count: number, colour: string, spread: number, size: number, lift: number, salt: number): Solid[] =>
    Array.from({ length: count }, (_, i) => {
      const angle = ((i + hash(i, seed, salt) * 0.7) / count) * Math.PI * 2;
      const reach = spread * (0.75 + hash(i, seed, salt + 1) * 0.4);
      return ball(colour, 24 + Math.cos(angle) * reach, 24 - lift + Math.sin(angle) * reach * 0.82, size * (0.85 + hash(i, seed, salt + 2) * 0.35), size * (0.75 + hash(i, seed, salt + 3) * 0.3), 0, { tex: 'leaves', soft: true });
    });
  const bark = kind === 'birch' ? '#cfc6b8' : '#7a5540';
  return {
    width: 48,
    height: 64,
    parts: [
      limb(bark, [[24, 34, 3.4], [24, 52, 3.6], [24.5, 59, 5]], { tex: 'fur' }),
      limb(bark, [[23, 58, 3], [17, 61, 1.4]], { soft: true }),
      limb(bark, [[25, 58, 3], [31, 61, 1.4]], { soft: true }),
      ...(kind === 'birch' ? [44, 49, 54].map((y, i) => mark(ball('#5a5048', 22 + i * 2, y, 2, 0.8))) : [mark(ball('#4d3428', 25, 49, 1.4, 2.2))]),
      ball(dark, 24, 25, 18, 16, 0, { tex: 'leaves' }),
      ...clumps(8, dark, 14, 8.5, 0, 82),
      ...clumps(6, mid, 9, 8, 4, 86),
      ball(mid, 23, 20, 11, 9, 0, { tex: 'leaves', soft: true }),
      ...clumps(4, light, 5.5, 5.6, 10, 90),
      ball(light, r(1, 16, 20), r(2, 11, 14), 5, 4, 0, { tex: 'leaves', soft: true }),
    ],
  };
}
/** All the leaves are on the road by now, so you can finally see how a tree does it. */
function bare(seed: number, bark: string): Figure {
  const r = (i: number, from: number, to: number) => from + hash(i, seed, 97) * (to - from);
  const boughs = Array.from({ length: 6 }, (_, i): Solid[] => {
    const side = i % 2 ? 1 : -1;
    const from = 40 - i * 4.4;
    const [x, y] = [24 + side * r(i, 10, 17) * (1 - i * 0.07), from - r(i + 10, 9, 15)];
    const [mx, my] = [24 + side * 6, from - 4];
    const twig = (k: number, up: number): Solid => limb(bark, [[mx + (x - mx) * k, my + (y - my) * k, 1.1], [mx + (x - mx) * k + side * r(i + 20, 1, 5), my + (y - my) * k - up, 0.6]], { soft: true });
    return [limb(bark, [[24, from, 2 - i * 0.12], [mx, my, 1.7 - i * 0.12], [x, y, 0.7]], { soft: true }), twig(0.35, r(i + 30, 6, 10)), twig(0.7, r(i + 40, 5, 8))];
  }).flat();
  return {
    width: 48,
    height: 64,
    snowy: true,
    parts: [
      limb(bark, [[23, 58, 3], [17, 61, 1.4]], { soft: true }), limb(bark, [[25, 58, 3], [31, 61, 1.4]], { soft: true }),
      limb(bark, [[24, 10, 0.8], [23.6, 24, 2], [24, 40, 3], [24, 52, 3.5], [24.5, 59, 4.8]], { tex: 'fur' }), ...boughs,
    ],
  };
}
function fir(seed: number, colours: readonly [string, string]): Figure {
  const skirt = (y: number, wide: number, tall: number, colour: string): Solid => {
    const teeth = 7;
    const rim = Array.from({ length: teeth * 2 + 1 }, (_, i) => [24 - wide + (i / (teeth * 2)) * wide * 2, y + (i % 2 ? 4 : 0) + hash(i, y, seed) * 2 - Math.abs(i / teeth - 1) * 3] as const);
    return cut(colour, [[24, y - tall], ...[...rim].reverse()], { tex: 'fur' });
  };
  const [dark, light] = colours;
  return {
    width: 48,
    height: 64,
    parts: [
      limb('#6b4a38', [[24, 48, 3], [24, 60, 3.8]], { tex: 'fur' }),
      skirt(51, 18, 25, dark), skirt(39, 14.5, 22, dark), skirt(28, 11, 19, light), skirt(17, 7, 14, light),
    ],
  };
}
export const TREES: readonly Figure[] = [
  broadleaf('oak', 1), broadleaf('oak', 2), broadleaf('birch', 3), fir(4, ['#2f6248', '#3f7a55']),
  // On the far side of the hills it is already autumn.
  broadleaf('gold', 5), broadleaf('rust', 6), broadleaf('gold', 7), fir(8, ['#33564a', '#466f58']),
  bare(9, '#7a5540'), bare(10, '#6d4f40'), bare(11, '#cfc6b8'), snowed(fir(4, ['#2f5a48', '#3a6e52'])),
  // And then all of them at once, as if they had talked about it.
  broadleaf('rose', 12), broadleaf('oak', 13), broadleaf('may', 14), fir(4, ['#35704f', '#4b8e62']),
];

/** Small things that grow where nobody walks. */
export const BUSHES: readonly Figure[] = [
  { width: 26, height: 20, parts: [ball('#3f7d48', 13, 12, 11, 7, 0, { tex: 'leaves' }), ball('#5a9c50', 9, 10, 6, 5, 0, { tex: 'leaves', soft: true }), ball('#6db05a', 16, 8, 5, 4, 0, { tex: 'leaves', soft: true }), ...[[7, 9], [13, 6], [18, 11], [11, 13]].map(([x, y]) => ball('#d3524a', x!, y!, 1.3, 1.3, 0, { soft: true }))] },
  { width: 24, height: 16, parts: [ball('#8f8890', 9, 10, 8, 5), ball('#a9a2a6', 16, 11, 6, 4), mark(ball('#7d9450', 7, 7, 4, 1.6))] },
  { width: 22, height: 18, parts: [limb('#8a6246', [[11, 9, 6], [11, 14, 6.6]], { tex: 'fur' }), ball('#d9b98a', 11, 7, 6, 3), mark(ball('#a9825a', 11, 7, 3.4, 1.6)), mark(ball('#d9b98a', 11, 7, 1.6, 0.8)), limb('#7d9450', [[4, 15, 2], [7, 16, 1.4]])] },
  { width: 20, height: 18, parts: [...[[6, 9, 3.6], [13, 7, 4.4]].flatMap(([x, y, s]) => [limb('#f3ead6', [[x!, y!, 1.4], [x!, 15, 1.8]]), blob('#cf5148', [[x! - s!, y!], [x!, y! - s! * 1.1], [x! + s!, y!], [x!, y! + 1]]), mark(ball('#fdf9f0', x! - 1, y! - 2, 0.9)), mark(ball('#fdf9f0', x! + 1.6, y! - 1, 0.7))])] },
];

export type Tuft = 'tall' | 'reeds' | 'wheat';
const BLADES: Record<Tuft, { dark: string; light: string; tip: string }> = {
  tall: { dark: '#3f7d3f', light: '#6fb556', tip: '#a6dc78' },
  reeds: { dark: '#5f8146', light: '#a0b866', tip: '#8a5a3a' },
  wheat: { dark: '#a0782f', light: '#d9b04e', tip: '#f6dc92' },
};
const FROZEN = { dark: '#7f8a86', light: '#c2cfd6', tip: '#ffffff' };
/** Drawn in front of your feet, which is what makes you look like you are *in* the grass. */
export function tuft(kind: Tuft, variant: number, snowy = false): Drawing {
  const [width, height] = [24, 24];
  const pixels = new Uint32Array(width * height);
  const { dark, light, tip } = snowy ? FROZEN : BLADES[kind];
  const put = (x: number, y: number, colour: string, factor = 1) => {
    if (x >= 0 && y >= 0 && x < width && y < height) pixels[Math.floor(y) * width + Math.floor(x)] = times(int(colour), factor);
  };
  const count = kind === 'wheat' ? 8 : 9;
  // From the back to the front: dark ones first.
  for (const back of [true, false]) {
    for (let i = 0; i < count; i++) {
      if ((i % 2 === 0) !== back) continue;
      const foot = 3 + (i / (count - 1)) * 17 + (hash(i, variant, 91) - 0.5) * 2;
      const tall = (kind === 'tall' ? 12 : 15) + hash(i, variant, 92) * 6 - Math.abs(i - (count - 1) / 2) * 0.8;
      const bend = (hash(i, variant, 93) - 0.4) * 7;
      for (let up = 0; up <= tall; up++) {
        const s = up / tall;
        const [x, y] = [foot + bend * s * s, height - 1 - up];
        const wide = kind === 'tall' && s < 0.55 ? 2 : 1;
        for (let k = 0; k < wide; k++) put(x + k, y, s > 0.82 && kind === 'tall' ? tip : back ? dark : light, back ? 0.92 : k ? 0.82 : 1);
        if (kind === 'wheat' && s > 0.62) {
          put(x - 1 + (up % 2) * 2, y, back ? light : tip);
          put(x, y, light);
        }
        if (kind === 'reeds' && back && s > 0.66 && s < 0.94) {
          put(x, y, tip);
          put(x + 1, y, tip, 0.75);
        }
      }
    }
  }
  return { width, height, pixels };
}

// ---------------------------------------------------------------- props

const POST = '#5d6480';
const lamp = (lit: boolean): Figure => ({
  width: 32,
  height: 52,
  parts: [
    ball('#4a5068', 16, 48.5, 7, 2.6),
    limb(POST, [[16, 24, 1.7], [16, 47, 2.2]]),
    ball(POST, 16, 40, 3, 1.8), ball(POST, 16, 26, 3.4, 1.6),
    limb(POST, [[16, 28, 1.1], [23, 25, 1], [25, 28, 0.9]]),
    cut(lit ? '#ffd87a' : '#7f8aa8', [[10.5, 10], [21.5, 10], [20, 24], [12, 24]], { flat: true }),
    ...(lit ? [ball('#fff6d0', 16, 18, 2.4, 4, 0, { glow: true, soft: true }), ball('#ff9a3c', 16, 21, 1.7, 1.6, 0, { glow: true, soft: true })] : [ball('#5a6382', 16, 20, 1, 3, 0, { flat: true, soft: true }), mark(limb('#a4b0c8', [[13, 12, 0.7], [14, 20, 0.7]]))]),
    limb('#3f4560', [[10.5, 10, 0.8], [12, 24, 0.8]]), limb('#3f4560', [[21.5, 10, 0.8], [20, 24, 0.8]]),
    cut('#4d5470', [[7.5, 10.5], [16, 3], [24.5, 10.5]]), ball('#737b99', 16, 3, 1.7),
    cut('#4d5470', [[10.5, 23.5], [21.5, 23.5], [19, 26], [13, 26]]),
  ],
});
const letters = (rows: readonly (readonly [number, number, number])[], colour: string): Solid[] =>
  rows.flatMap(([x, y, long]) => Array.from({ length: Math.floor(long / 3) }, (_, i) => mark(limb(colour, [[x + i * 3, y, 0.55], [x + i * 3 + 1.2 + hash(i, y, 95), y, 0.55]], { flat: true }))));

export const PROPS = {
  kettle: {
    width: 40,
    height: 38,
    parts: [
      ...[[5, 33], [11, 35.5], [19, 36], [27, 35.5], [34, 33]].map(([x, y]) => ball('#8d8794', x!, y!, 3.8, 2.6)),
      limb('#7a5238', [[9, 33, 1.8], [30, 29, 1.8]], { tex: 'fur' }), limb('#6b4631', [[10, 29, 1.8], [31, 33, 1.8]], { tex: 'fur' }),
      blob('#e8622c', [[11, 32], [13, 25], [16, 28], [19, 21], [23, 28], [26, 24], [29, 32]], { glow: true }), blob('#ffb84a', [[14, 32], [17, 27], [20, 24], [23, 29], [26, 32]], { glow: true, soft: true }), ball('#fff0b8', 20, 31, 3, 2, 0, { glow: true, soft: true }),
      limb('#4b3a36', [[5, 34, 1.3], [19, 1.5, 1.2]]), limb('#4b3a36', [[35, 34, 1.3], [21, 1.5, 1.2]]), limb('#3a3645', [[20, 2, 0.7], [20, 9, 0.7]]),
      limb('#5a6375', [[12, 14, 0.9], [14, 8.5, 0.9], [20, 7, 0.9], [26, 8.5, 0.9], [28, 14, 0.9]]),
      limb('#8fa3b5', [[27, 17, 2.6], [32, 14.5, 1.8], [34, 12, 1.5]]),
      ball('#8fa3b5', 20, 17.5, 9.4, 7.2, 0, { tex: 'metal' }), ball('#a9bccb', 20, 11.6, 5.4, 2), ball('#5a6375', 20, 9.8, 1.6),
    ],
  },
  pleas: {
    width: 34,
    height: 40,
    parts: [
      ...[[8, 34, 1], [24, 35, 2], [15, 30, 0], [27, 28, 1], [7, 25, 2], [18, 22, 1], [27, 19, 0], [11, 16, 2], [20, 12, 1], [15, 6, 0]].flatMap(([x, y, seal], i) => {
        const tilt = (hash(i, 1, 96) - 0.5) * 6;
        const paper = ['#f7ecd2', '#fdf6e6', '#ecdcb8'][i % 3]!;
        return [limb(paper, [[x! - 6, y! - tilt * 0.5, 3.2], [x! + 6, y! + tilt * 0.5, 3.2]]), ball('#c9b48a', x! + 7.4, y! + tilt * 0.6, 1.8, 2.8), mark(limb(['#d3423a', '#2f5f9e', '#c98a3a'][seal!]!, [[x! - 0.5, y! - 4, 1.1], [x! + 0.5, y! + 4, 1.1]]))];
      }),
    ],
  },
  lamp: lamp(false),
  lampLit: lamp(true),
  /** Lit by somebody who does it for fun, so it doesn't count as a lamp. */
  lantern: {
    width: 30,
    height: 50,
    parts: [
      ball('#5a9c50', 9, 47, 4, 1.8), limb('#8a6246', [[8, 47, 1.9], [8.6, 20, 1.6], [10, 5, 1.4]], { tex: 'fur' }), limb('#8a6246', [[9.6, 6, 1.3], [16, 4, 1.1], [21, 6.4, 0.9]], { tex: 'fur' }), limb('#3a3645', [[20.6, 6.6, 0.5], [20.6, 11, 0.5]]),
      ball('#ffcf7a', 20.6, 19, 8.6, 8.2, 0, { glow: true }), ...[-1, 0, 1].map((i) => limb('#e0803a', [[20.6 + i * 3, 11.4, 0.45], [20.6 + i * 6.6, 19, 0.5], [20.6 + i * 3, 26.6, 0.45]], { soft: true })), ball('#fff6d0', 19, 18, 3, 3.6, 0, { glow: true, soft: true }),
      limb('#9c3b46', [[17.4, 11, 1.1], [23.8, 11, 1.1]]), limb('#9c3b46', [[17.4, 27, 1.1], [23.8, 27, 1.1]]), ...[-2, 0, 2].map((i) => limb('#d3423a', [[20.6 + i, 28, 0.6], [20.6 + i * 1.2, 33 - Math.abs(i) * 0.6, 0.4]])),
    ],
  },
  sign: {
    width: 34,
    height: 34,
    parts: [
      limb('#7a5238', [[17, 6, 2.2], [17, 32, 2.6]], { tex: 'fur' }), ball('#5a9c50', 11, 32, 4, 2), ball('#4a8a48', 22, 32.4, 4, 1.8),
      cut('#b58458', [[2, 5], [28, 4], [32.5, 9], [28, 14], [2, 13]], { tex: 'planks' }), cut('#a9764f', [[6, 15], [31, 16], [30, 23], [5, 22]], { tex: 'planks' }),
      ...letters([[5, 8, 21], [5, 11, 15], [9, 19, 18]], '#4b3226'), ball('#3a3645', 17, 9, 0.9), ball('#3a3645', 17, 19, 0.9),
    ],
  },
  /** Where the scarecrow used to be. */
  pole: {
    width: 34,
    height: 48,
    parts: [
      limb('#8a6246', [[17, 6, 1.9], [17, 46, 2.4]], { tex: 'fur' }), limb('#8a6246', [[2, 16, 1.7], [32, 15, 1.7]], { tex: 'fur' }), limb('#d9c08a', [[14, 13, 1], [20, 18, 1]]), limb('#d9c08a', [[20, 13, 1], [14, 18, 1]]),
      ...[[4, 17], [30, 16], [8, 17]].map(([x, y], i) => limb('#e8c462', [[x!, y!, 1], [x! + (i - 1), y! + 6, 0.5]])),
      ball('#d9b45a', 17, 6.4, 11, 2.6, 0, { tex: 'straw' }), blob('#e8c462', [[11, 6], [12, 0.5], [17, -1], [22, 0.5], [23, 6]], { tex: 'weave' }), mark(limb('#9c3b46', [[10, 5, 1], [24, 5, 1]])),
    ],
  },
  floodStone: {
    width: 32,
    height: 38,
    parts: [
      ball('#4fabc8', 16, 34, 14, 3, 0, { flat: true }), ball('#8fd2dc', 15, 33.4, 11, 1.6, 0, { flat: true, soft: true }),
      blob('#9a95a2', [[6, 34], [5.5, 12], [10, 4], [17, 2], [23, 5], [26.5, 13], [26, 34]], { tex: 'crumbs' }),
      mark(limb('#4fabc8', [[5, 13, 0.9], [27, 13, 0.9]])), mark(limb('#6fa8bc', [[5, 20, 0.7], [27, 20, 0.7]])), mark(limb('#6fa8bc', [[5, 26, 0.7], [27, 26, 0.7]])),
      ...letters([[10, 10, 12], [10, 17, 9], [10, 23, 12]], '#565060'), mark(ball('#7d9450', 7, 31, 4, 3)), mark(ball('#7d9450', 24, 30, 3, 4)),
    ],
  },
  /** On a board outside the smithy, where nobody can say later that they didn't see it. */
  notice: {
    width: 32,
    height: 38,
    parts: [
      limb('#7a5238', [[7, 8, 1.9], [7, 36, 2.2]], { tex: 'fur' }), limb('#7a5238', [[25, 8, 1.9], [25, 36, 2.2]], { tex: 'fur' }), cut('#a9764f', [[2, 6], [30, 6], [30, 25], [2, 25]], { tex: 'planks' }), cut('#7a5238', [[0, 6], [16, 0.5], [32, 6], [32, 8], [0, 8]], { tex: 'planks' }),
      cut('#fdf6e6', [[7, 9.5], [21, 9], [21.6, 23], [7.4, 23.6]], { flat: true }), ...letters([[9, 12.6, 10], [9, 15.4, 8], [9, 18.2, 10]], '#4a4658'), mark(ball('#c0392f', 18.4, 20.6, 1.9)), cut('#ecdcb8', [[23, 11], [28, 11.6], [27.6, 18], [23, 17.6]], { flat: true }),
    ],
  },
  /** The noon cart. One donkey, two wheels, and no particular hurry. */
  cart: {
    width: 62,
    height: 44,
    parts: [
      limb('#6f6672', [[46, 32, 2.2], [45.6, 41, 1.8]]), limb('#6f6672', [[56, 32, 2.2], [56.4, 41, 1.8]]), blob('#8f8692', [[43, 26], [48, 22], [56, 22.6], [60, 27], [58, 33], [47, 34], [43, 31]], { tex: 'fur' }), limb('#8f8692', [[56, 26, 3.6], [59, 18, 3]], { tex: 'fur' }),
      limb('#8f8692', [[57, 13, 1.2], [55.6, 5.6, 0.7]]), limb('#8f8692', [[60, 13, 1.2], [61, 5.8, 0.7]]), ball('#9f96a2', 60, 16, 4.4, 3.6, 18, { tex: 'fur' }), ball('#d9d0d2', 62.6, 18, 2.2, 1.9), mark(ball('#2b2430', 60.6, 15, 0.8, 0.9)), limb('#8f8692', [[48, 40, 1.9], [48, 41.6, 2]]), limb('#8f8692', [[43, 27, 1], [41, 34, 0.7]]),
      limb('#6b4631', [[36, 29, 1.3], [52, 28, 1.1]]), ball('#c9b48a', 13, 17, 7.4, 7), ball('#e3d3b0', 24, 16, 8, 7.4), limb('#9c3b46', [[21, 10, 0.8], [27, 10, 0.8]]), ball('#a9764f', 32, 18, 5, 6, 0, { tex: 'planks' }), mark(limb('#5a6375', [[27, 16, 0.9], [37, 16, 0.9]])),
      cut('#a9764f', [[2, 20], [39, 20], [37, 32], [5, 32]], { tex: 'planks' }), limb('#7a5238', [[1, 20, 1.5], [40, 20, 1.5]]),
      ...Array.from({ length: 6 }, (_, i) => limb('#8f6244', [[18, 33, 0.9], [18 + Math.cos(i * 1.047) * 8, 33 + Math.sin(i * 1.047) * 8, 0.9]])), ...Array.from({ length: 18 }, (_, i) => limb('#6b4631', [[18 + Math.cos(i * 0.349) * 8.6, 33 + Math.sin(i * 0.349) * 8.6, 1.4], [18 + Math.cos((i + 1) * 0.349) * 8.6, 33 + Math.sin((i + 1) * 0.349) * 8.6, 1.4]], { soft: true })), ball('#5a6375', 18, 33, 2.2),
    ],
  },
  /** About as big as a plate. It has been scratched by exactly one kind of claw. */
  shield: {
    width: 22,
    height: 22,
    parts: [
      ball('#7c5238', 11, 12, 9, 8.6), ball('#c0392f', 11, 11.6, 7.6, 7.2, 0, { soft: true }), mark(cut('#f3e6cc', [[11, 3], [13.6, 3], [13.6, 21], [11, 21]])), mark(cut('#f3e6cc', [[2, 10.4], [20, 10.4], [20, 13], [2, 13]])),
      ball('#e0b04a', 12, 11.6, 2.7, 2.6, 0, { tex: 'metal' }), mark(limb('#7c2c28', [[5, 7, 0.4], [8.6, 9.6, 0.4]])), mark(limb('#7c2c28', [[5, 9, 0.4], [8, 11, 0.4]])),
    ],
  },
  rolledRug: {
    width: 34,
    height: 24,
    parts: [limb('#7c2c38', [[5, 16, 6.4], [28, 15, 6.4]]), mark(limb('#e0a94f', [[9, 8, 1], [9, 23, 1]])), mark(limb('#2f4a6e', [[12.5, 8, 1.6], [12.5, 23, 1.6]])), mark(limb('#e0a94f', [[24, 8, 1], [24, 23, 1]])), ball('#9c3b46', 28.6, 15, 4.6, 6.2), mark(ball('#e8d6ae', 28.6, 15, 3, 4.2)), mark(ball('#7c2c38', 28.6, 15, 1.9, 2.8)), mark(ball('#e8d6ae', 28.6, 15, 0.8, 1.2)), mark(limb('#d9c08a', [[18, 8, 0.8], [18, 23, 0.8]]))],
  },
  barrel: { width: 24, height: 30, parts: [blob('#a9764f', [[4, 6], [12, 4], [20, 6], [22, 16], [20, 26], [12, 28], [4, 26], [2, 16]], { tex: 'planks' }), mark(limb('#5a6375', [[1, 10, 1.1], [23, 10, 1.1]])), mark(limb('#5a6375', [[1, 21, 1.1], [23, 21, 1.1]])), ball('#c99a6c', 12, 6, 8, 2.6), mark(ball('#4fabc8', 12, 6, 6, 1.7, 0, { flat: true }))] },
  sacks: { width: 34, height: 26, parts: [blob('#d3c09a', [[3, 23], [4, 11], [9, 8], [14, 11], [16, 23]], { tex: 'crumbs' }), blob('#e3d3b0', [[15, 24], [16, 10], [22, 6], [28, 10], [31, 24]], { tex: 'crumbs' }), ball('#c4ae84', 22, 6.6, 3.6, 2), limb('#9c3b46', [[19, 9, 0.8], [25, 9, 0.8]]), mark(ball('#c9973a', 23, 17, 3, 3))] },
  crate: { width: 28, height: 28, parts: [cut('#c99a6c', [[2, 8], [14, 3], [26, 8], [14, 12]], { tex: 'planks' }), cut('#a9764f', [[2, 8], [14, 12], [14, 27], [2, 22]], { tex: 'planks' }), cut('#7f573d', [[14, 12], [26, 8], [26, 22], [14, 27]], { tex: 'planks' }), mark(limb('#6b4631', [[2, 9, 1], [14, 25, 1]]))] },
  fence: { width: 34, height: 24, parts: [limb('#8f6244', [[0, 11, 1.5], [34, 11, 1.5]], { tex: 'fur' }), limb('#8f6244', [[0, 18, 1.5], [34, 18, 1.5]], { tex: 'fur' }), limb('#a9764f', [[5, 5, 2], [5, 22, 2.2]], { tex: 'fur' }), limb('#a9764f', [[28, 5, 2], [28, 22, 2.2]], { tex: 'fur' })] },
  wheel: {
    width: 56,
    height: 56,
    parts: [
      ...Array.from({ length: 8 }, (_, i) => {
        const angle = (i / 8) * Math.PI * 2;
        const at = (r: number, off: number): readonly [number, number] => [28 + Math.cos(angle) * r - Math.sin(angle) * off, 28 + Math.sin(angle) * r + Math.cos(angle) * off];
        return [limb('#8f6244', [[28, 28, 1.6], [...at(21, 0), 1.6]]), cut('#7a5238', [at(19, -5), at(27.4, -5.6), at(27.4, 5.6), at(19, 5)], { tex: 'planks' })];
      }).flat(),
      ...Array.from({ length: 24 }, (_, i) => {
        const [from, to] = [(i / 24) * Math.PI * 2, ((i + 1) / 24) * Math.PI * 2];
        return limb('#a9764f', [[28 + Math.cos(from) * 20, 28 + Math.sin(from) * 20, 2.2], [28 + Math.cos(to) * 20, 28 + Math.sin(to) * 20, 2.2]], { soft: true });
      }),
      ball('#5a6375', 28, 28, 4.6, 4.6, 0, { tex: 'metal' }), ball('#c9d0da', 28, 28, 1.6),
    ],
  },
  marker: { width: 12, height: 22, parts: [blob('#ffd75a', [[2, 2], [6, 0.8], [10, 2], [8, 14], [4, 14]]), ball('#ffc23a', 6, 18.4, 2.6)] },
} satisfies Record<string, Figure>;
export type Prop = keyof typeof PROPS;

const seal = (paper: string, shade: string, wax: string): Figure => ({
  width: 30,
  height: 30,
  parts: [
    cut(paper, [[6, 5], [24, 5], [24, 25], [6, 25]]), limb(shade, [[4, 5, 3], [26, 5, 3]]), limb(shade, [[4, 25, 3], [26, 25, 3]]),
    ...letters([[9, 11, 13], [9, 14, 12], [9, 17, 7]], '#8a7a64'), spikes(wax, 20, 19.5, 3, 4.6, 9), mark(ball(wax === '#d3423a' ? '#ff8a7a' : '#8ab0e0', 19, 18.4, 1.3)),
  ],
});
/** The better the vow, the better the paper. */
export const SCROLLS = { vowPlain: seal('#f7ecd2', '#dcc9a0', '#b98a5a'), vowSolemn: seal('#dbe8f7', '#a9c4e2', '#2f5f9e'), vowGold: seal('#fff3c9', '#eab23c', '#d3423a') } satisfies Record<string, Figure>;

