import type { Cell } from '../core/world.ts';
import type { Season } from '../data/map.ts';
import { blend, hash, int, times } from './colour.ts';
import type { Drawing } from './figures.ts';

/** Four small, rooted sprites per encounter tile, drawn at twice the old resolution. */
export type Tuft = 'tall' | 'reeds' | 'wheat';
export const TUFT_VARIANTS = 12;
export const TUFT_RESOLUTION = 2;
const SIZE = 24 * TUFT_RESOLUTION;

type Pigments = readonly [shadow: string, leaf: string, highlight: string, seed: string];
const GREEN: Record<Season, Pigments> = {
  summer: ['#365c39', '#679749', '#a8bd72', '#c4b77a'],
  autumn: ['#5b6039', '#95934f', '#c8b675', '#dbc58d'],
  winter: ['#536d62', '#83968a', '#c1d0c7', '#dce4e4'],
  spring: ['#366440', '#73a454', '#b8cc86', '#d7cd98'],
};
const REEDS: Record<Season, Pigments> = {
  summer: ['#405f38', '#8c9c56', '#c1c18b', '#8c6844'],
  autumn: ['#635c3a', '#a99b62', '#d1be87', '#90704f'],
  winter: ['#61736c', '#9caa9b', '#c5d5cf', '#8a8071'],
  spring: ['#3f663c', '#85a15a', '#c0cb90', '#8c6844'],
};
const WHEAT: Record<Season, Pigments> = {
  summer: ['#806138', '#bf9850', '#e7ca83', '#ecd59a'],
  autumn: ['#795834', '#b58e4a', '#dcc087', '#e8d099'],
  winter: ['#747a69', '#a7a78e', '#d0d5c9', '#d6dcd8'],
  spring: ['#6b7942', '#aaa55e', '#d6ca8b', '#e7d49e'],
};
const PIGMENTS = { tall: GREEN, reeds: REEDS, wheat: WHEAT } as const;

const clamp = (n: number) => Math.max(0, Math.min(1, n));

/** Deterministic sub-tile placement breaks the checkerboard without changing tile semantics. */
export function tuftLayout({ x, y }: Cell) {
  return ([[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]] as const).map(([dx, dy], i) => ({
    dx: dx + (hash(x * 4 + i, y, 101) - 0.5) * 0.15,
    dy: dy + (hash(x, y * 4 + i, 102) - 0.5) * 0.15,
    variant: Math.floor(hash(x * 4 + i, y, 103) * TUFT_VARIANTS),
    flip: hash(x, y * 4 + i, 104) > 0.5,
  }));
}

/** Part away from the passer-by; a positive angle bends a bottom-anchored blade right. */
export function tuftSway(dx: number, i: number): number {
  return (dx === 0 ? (i % 2 ? 1 : -1) : Math.sign(dx)) * (8 + (i % 3) * 2);
}

/**
 * Paint overlapping, curved ribbons instead of rows of straight pixels.
 * The pixel buffer remains independent of canvas and Phaser, so the very same
 * art is used in each projection and can be verified without a browser.
 */
export function tuft(kind: Tuft, variant: number, season: Season = 'summer'): Drawing {
  const width = SIZE, height = SIZE;
  const pixels = new Uint32Array(width * height);
  const [shade, green, gold, seeds] = PIGMENTS[kind][season].map(int) as [number, number, number, number];
  const r = (i: number, salt: number) => hash(i, variant, salt);
  const winter = season === 'winter';

  // Coverage and source-over compositing keep thin tips, soft contact shadows and
  // snow caps clean on any terrain colour. There is no rectangular backing.
  const dab = (x: number, y: number, colour: number, opacity: number) => {
    if (x < 1 || x >= width - 1 || y < 1 || y >= height - 1 || opacity <= 0) return;
    const at = y * width + x;
    const old = pixels[at]!;
    const a = clamp(opacity), b = (old >>> 24) / 255 * (1 - a);
    const total = a + b;
    const channel = (shift: number) => Math.round((((colour >>> shift) & 255) * a + ((old >>> shift) & 255) * b) / total);
    pixels[at] = ((Math.round(total * 255) << 24) | (channel(16) << 16) | (channel(8) << 8) | channel(0)) >>> 0;
  };
  const oval = (cx: number, cy: number, rx: number, ry: number, colour: number, opacity = 1) => {
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
        dab(x, y, times(colour, 0.96 + hash(x, y, variant + 119) * 0.08), clamp((1 - d) * Math.min(rx, ry) + 0.5) * opacity);
      }
    }
  };

  const bases = 42.8 + r(0, 110) * 1.3;
  const drift = (r(1, 110) - 0.5) * 3;
  oval(24 + drift, bases + 1.2, 13 + r(2, 110) * 3, 2.8, shade, 0.24);
  if (winter) oval(24 + drift, bases + 0.6, 9.5, 2.1, int('#dfebe8'), 0.6);

  /** A blade thickens near the middle, tapers to a point, and carries a soft vein of light. */
  const ribbon = (i: number, foot: number, base: number, tall: number, bend: number, broad: number, colour: number, stalk = false) => {
    const curve = Math.max(4 - foot, Math.min(width - 4 - foot, bend));
    const center = (s: number) => foot + curve * (0.32 * s + 0.68 * s * s);
    for (let y = Math.ceil(base - tall - 1); y <= Math.ceil(base); y++) {
      const s = clamp((base - (y + 0.5)) / tall);
      const vertical = clamp(base - y + 0.3) * clamp(y + 1 - (base - tall));
      const cx = center(s);
      // The narrow base and rounded shoulder are what make the silhouette a leaf, rather than a stick.
      const half = stalk ? broad * (1 - 0.35 * s) : broad * (0.28 + 0.82 * Math.sin(s * Math.PI)) * (1 - Math.pow(s, 4));
      for (let x = Math.floor(cx - half - 1); x <= Math.ceil(cx + half + 1); x++) {
        const side = (x + 0.5 - cx) / Math.max(0.5, half);
        const coverage = clamp(half + 0.5 - Math.abs(x + 0.5 - cx)) * vertical;
        if (coverage <= 0) continue;
        const light = clamp(0.12 + s * 0.48 - side * 0.16 + (hash(x, y, i + variant * 17) - 0.5) * 0.15);
        const pigment = blend(blend(shade, colour, 0.32 + s * 0.68), gold, light * (stalk ? 0.4 : 0.7));
        const frosted = winter && s > 0.45 && side < 0.18 && r(i, 125) > 0.28
          ? blend(pigment, int('#e7efec'), 0.42 + s * 0.3) : pigment;
        dab(x, y, frosted, coverage * (0.68 + Math.min(1, s * 8) * 0.32));
      }
    }
    return center(1);
  };

  // A low understorey behind the taller leaves, varied by silhouette and season.
  const count = 9 + Math.floor(r(2, 111) * 4);
  for (let i = 0; i < count; i++) {
    const fan = (i / (count - 1) - 0.5) * 2;
    const foot = 24 + drift + fan * 7.5 + (r(i, 112) - 0.5) * 3.2;
    const base = bases + (r(i, 113) - 0.5) * 4;
    const tall = (kind === 'tall' ? 22 : 18) + r(i, 114) * 13 - Math.abs(fan) * 5;
    const bend = fan * (5 + r(i, 115) * 6) + (r(i, 116) - 0.5) * 5;
    const broad = (kind === 'tall' ? 2 : 1.35) + r(i, 117) * 1.15;
    ribbon(i, foot, base, tall, bend, broad, blend(shade, green, 0.32 + r(i, 118) * 0.68));
  }

  // The plants must remain recognisable at a glance: broad grass, tall
  // cattail heads for reeds, and paired golden kernels for wheat.
  if (kind !== 'tall') {
    const stems = kind === 'reeds' ? 3 : 5;
    for (let i = 0; i < stems; i++) {
      const fan = (i / (stems - 1) - 0.5) * 2;
      const foot = 24 + drift + fan * 9 + (r(i, 120) - 0.5) * 2;
      const base = bases + (r(i, 121) - 0.5) * 3;
      const tall = 29 + r(i, 122) * 6 - Math.abs(fan) * 2;
      const top = base - tall;
      const tip = ribbon(i + 40, foot, base, tall, fan * 4, 0.78, green, true);
      if (kind === 'reeds') {
        oval(tip, top + 2.5, 2.05, 4.5, seeds);
        oval(tip - 0.65, top + 1.7, 0.48, 3.3, blend(seeds, gold, 0.55), 0.82);
        if (winter) oval(tip, top - 1, 1.9, 0.9, int('#e5eeec'), 0.86);
      } else {
        for (let k = 0; k < 4; k++) {
          const y = top + k * 2.2;
          oval(tip - 1.4, y, 1.4, 1.9, blend(seeds, shade, 0.13));
          oval(tip + 1.2, y + 0.8, 1.35, 1.8, seeds);
        }
        oval(tip, top - 1.4, 0.9, 1.7, gold);
      }
    }
  } else {
    // Short, lighter blades sit in front and soften the cluster's root line.
    for (let i = 0; i < 4; i++) {
      const fan = i / 3 * 2 - 1;
      ribbon(60 + i, 24 + drift + fan * 5, bases + 1.5, 12 + r(i, 123) * 7, fan * 11, 1.8, green);
    }
    if (winter) {
      for (let i = 0; i < 4; i++) oval(18 + i * 4 + r(i, 124) * 2, bases + 1, 2.4, 1.3, int('#e3ebe9'), 0.84);
    }
  }
  return { width, height, pixels };
}
