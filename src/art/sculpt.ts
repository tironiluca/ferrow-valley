/*
 * Battle portraits. Nobody paints a hundred of these by hand, so each creature is a list of simple solids: balls, limbs and cut-out
 * shapes, back to front. A storybook paint pass favours matte colour washes, warm light and coloured ink.
 * Organic surfaces join at shared pigments rather than looking like separate moulded pieces; made objects keep their seams.
 *
 * The light is what they share. Shape, pose and eyes are what they don't: see src/art/battlers.ts.
 * Everything here is plain arithmetic: no canvas, so the tests can look at the pictures too.
 */

import type { Grade } from '../core/gifts.ts';
import { hills } from './colour.ts';

export type Point = readonly [x: number, y: number];
/** A point on a limb, and how thick it is there. */
type Joint = readonly [x: number, y: number, r: number];
/** A pattern pushes single pixels one tone up or down. */
export type Texture = 'fur' | 'straw' | 'feather' | 'scales' | 'planks' | 'roof' | 'weave' | 'leaves' | 'crumbs' | 'metal';

interface Look {
  tex?: Texture;
  /** One even tone, for ink and paper. */
  flat?: boolean;
  /** Shines by itself, and onto whatever is next to it. */
  glow?: boolean;
  /** No line where it meets what is behind it. */
  soft?: boolean;
}
type Form =
  | { kind: 'ball'; x: number; y: number; rx: number; ry: number; tilt: number }
  | { kind: 'limb'; points: readonly Joint[] }
  | { kind: 'shape'; points: readonly Point[] };
export interface Solid extends Look {
  colour: string;
  form: Form;
  /** Painted onto what is already there: it takes over the colour and keeps the light. */
  mark?: boolean;
}

/** An eye. Half the character is in here, so no two creatures should get the same numbers. */
export interface Glare {
  x: number;
  y: number;
  /** Half the width and half the height. */
  w: number;
  h: number;
  /** In degrees. For the eye on the left, more means angrier. */
  tilt: number;
  colour: string;
  /** How much of it is covered from above: 0 is wide open, 1 is shut. */
  lid: number;
  /** 'bar' is for goats. Goats are like that. */
  pupil: 'slit' | 'bar' | 'dot' | 'none' | 'ring' | 'wide';
  /** An almond by default. */
  round: boolean;
  /** Where it looks: -1 is all the way to the left. */
  gaze: number;
  /** The light it leaves behind when it moves, from the outer corner. */
  trail?: Point;
}
/** Named articulation groups are optional; the ordinary painter ignores them. */
export type RigGroup = 'cape' | 'tail' | 'farLeg' | 'body' | 'nearLeg' | 'arm' | 'head' | 'scarf' | 'shield';
export type Part = (Solid | { glare: Glare }) & { rig?: RigGroup };
export const rigged = (rig: RigGroup, ...parts: readonly Part[]): Part[] => parts.map((part) => ({ ...part, rig }));
export interface Sculpture {
  parts: readonly Part[];
  /** The light on the far side, and the aura. */
  aura: string;
  /** Width and height. 64 unless somebody has to be bigger. */
  size?: number;
  /** Where a close-up looks when the eyes are not really eyes: a smile, a pair of goggles, a keyhole. Middle, half width, half height. */
  face?: readonly [x: number, y: number, w: number, h: number];
}

// ---------------------------------------------------------------- building blocks

export const ball = (colour: string, x: number, y: number, rx: number, ry = rx, tilt = 0, look: Look = {}): Solid => ({ colour, form: { kind: 'ball', x, y, rx, ry, tilt }, ...look });
/** Arms, legs, tails, ropes: a line with a thickness at every point. */
export const limb = (colour: string, points: readonly Joint[], look: Look = {}): Solid => ({ colour, form: { kind: 'limb', points: MADE.includes(look.tex) || look.flat ? points : bend(points) }, ...look });
const outline = (colour: string, points: readonly Point[], look: Look): Solid => ({ colour, form: { kind: 'shape', points }, ...look });
/** Things that somebody made have straight edges. Everything that grew is round, except where it is pointed. */
const MADE: readonly (Texture | undefined)[] = ['planks', 'roof', 'weave'];
export const cut = (colour: string, points: readonly Point[], look: Look = {}): Solid => outline(colour, relax(points, look.flat === true || MADE.includes(look.tex)), look);
/** One round line through all the points, with no corners at all. */
export const blob = (colour: string, points: readonly Point[], look: Look = {}): Solid => outline(colour, smooth(points), look);
export const mark = (part: Solid): Solid => ({ ...part, mark: true });

/** Spikes around a middle point: manes, ruffs, quills, crowns. Angles in degrees, 0 is to the right and 90 is down. `sweep` bends the tips. */
export function spikes(colour: string, x: number, y: number, inner: number, outer: number, count: number, from = 0, to = 360, look: Look & { sweep?: number; squash?: number } = {}): Solid {
  const { sweep = 0, squash = 1, ...rest } = look;
  const at = (angle: number, r: number): Point => [x + Math.cos((angle * Math.PI) / 180) * r, y + Math.sin((angle * Math.PI) / 180) * r * squash];
  const step = (to - from) / count;
  // Both sides of a spike bend the same way, so it looks like a tuft and not like a saw.
  const rim = Array.from({ length: count }, (_, i) => {
    const tip = outer * (0.86 + 0.28 * noise(i, count));
    const middle = inner + (tip - inner) * 0.5;
    return [at(from + i * step, inner), at(from + (i + 0.17) * step + sweep * 0.25, middle), at(from + (i + 0.5) * step + sweep, tip), at(from + (i + 0.72) * step + sweep * 0.45, middle)];
  }).flat();
  return outline(colour, to - from >= 360 ? rim : [...rim, at(to, inner), [x, y]], rest);
}

export const eye = (x: number, y: number, w: number, h: number, tilt: number, colour: string, more: Partial<Glare> = {}): Part =>
  ({ glare: { x, y, w, h, tilt, colour, lid: 0.3, pupil: 'slit', round: false, gaze: -0.25, ...more } });

/** Left and right at once, around a middle line. */
export function both(middle: number, ...parts: readonly Solid[]): Solid[] {
  const flip = (x: number) => 2 * middle - x;
  const other = ({ form, ...rest }: Solid): Solid => {
    if (form.kind === 'ball') return { ...rest, form: { ...form, x: flip(form.x), tilt: -form.tilt } };
    if (form.kind === 'limb') return { ...rest, form: { ...form, points: form.points.map(([x, y, r]) => [flip(x), y, r] as const) } };
    return { ...rest, form: { ...form, points: form.points.map(([x, y]) => [flip(x), y] as const) } };
  };
  return parts.flatMap((part) => [part, other(part)]);
}

/** A closed curve through all the points (Catmull-Rom). */
function smooth(points: readonly Point[]): Point[] {
  const n = points.length;
  const at = (i: number) => points[(i + n) % n]!;
  return points.flatMap((_, i) => {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    return Array.from({ length: 6 }, (_, step): Point => {
      const s = step / 6;
      const on = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * s + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * s * s + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * s ** 3);
      return [on(0), on(1)];
    });
  });
}

/** The same for a limb, which has two ends. Knees and elbows become bends. */
function bend(points: readonly Joint[]): readonly Joint[] {
  if (points.length < 3) return points;
  const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))]!;
  return points.flatMap((p, i) => {
    if (i === points.length - 1) return [p];
    const [a, c, d] = [at(i - 1), at(i + 1), at(i + 2)];
    return [0, 0.25, 0.5, 0.75].map((q): Joint => {
      const on = (k: 0 | 1) => 0.5 * (2 * p[k] + (c[k] - a[k]) * q + (2 * a[k] - 5 * p[k] + 4 * c[k] - d[k]) * q * q + (3 * p[k] - a[k] - 3 * c[k] + d[k]) * q ** 3);
      return [on(0), on(1), p[2] + (c[2] - p[2]) * q];
    });
  });
}

/**
 * Takes the edges off a shape somebody drew with straight lines. Pointed corners stay pointed (ears, wing tips), square corners get
 * a small radius (boxes stay boxes), and wide ones turn into a curve.
 */
function relax(points: readonly Point[], made: boolean): Point[] {
  const n = points.length;
  if (n < 3) return [...points];
  const at = (i: number) => points[(i + n) % n]!;
  const length = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6;
  const unit = (a: Point, b: Point): Point => [(b[0] - a[0]) / length(a, b), (b[1] - a[1]) / length(a, b)];
  /** The angle at each corner, 180 for no corner at all. */
  const angles = points.map((p, i) => {
    const [a, b] = [unit(p, at(i - 1)), unit(p, at(i + 1))];
    return (Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) * 180) / Math.PI;
  });
  const round = (i: number) => !made && angles[(i + n) % n]! > 104;
  const filled: Point[] = [];
  points.forEach((p, i) => {
    const next = at(i + 1);
    const long = length(p, next);
    if (!round(i)) {
      const before = length(at(i - 1), p);
      const radius = angles[i]! < 58 ? 0 : Math.min(made ? 0.7 : 2.2, before * 0.3, long * 0.3);
      const [back, on] = [unit(p, at(i - 1)), unit(p, next)];
      if (radius === 0) filled.push(p);
      else filled.push([p[0] + back[0] * radius, p[1] + back[1] * radius], [p[0] + (back[0] + on[0]) * radius * 0.25, p[1] + (back[1] + on[1]) * radius * 0.25], [p[0] + on[0] * radius, p[1] + on[1] * radius]);
    } else filled.push(p);
    if (!round(i) && !round(i + 1)) return;
    // A Hermite curve from one corner to the next. At a corner that stays, it starts along the straight line.
    const along = unit(p, next);
    const [from, to] = [round(i) ? unit(at(i - 1), next) : along, round(i + 1) ? unit(p, at(i + 2)) : along];
    for (let step = 1; step < 5; step++) {
      const q = step / 5;
      const [h1, h2, h3, h4] = [2 * q ** 3 - 3 * q * q + 1, q ** 3 - 2 * q * q + q, -2 * q ** 3 + 3 * q * q, q ** 3 - q * q];
      filled.push([h1 * p[0] + h2 * from[0] * long + h3 * next[0] + h4 * to[0] * long, h1 * p[1] + h2 * from[1] * long + h3 * next[1] + h4 * to[1] * long]);
    }
  });
  return filled;
}

// ---------------------------------------------------------------- colour

export const INK = '#0e0d1c';
export const WHITE = '#fdf9f0';

type Rgb = readonly [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;

/** What is left of red, green and blue in each tone: deep shade, shade, full colour, light, shine. Shadows keep the most blue. */
const TONES = [[0.62, 0.57, 0.67], [0.81, 0.76, 0.85], [1, 1, 1], [1, 1, 1], [1, 1, 1]] as const;
/** How much sunlight is added on top. */
const SUNNY = [0, 0, 0, 0.15, 0.30] as const;
const SUN = rgb('#f6e2ba');
const PAPER_TONE = rgb('#c6b28a');
const STRUCTURED: readonly (Texture | undefined)[] = ['planks', 'roof', 'weave', 'metal'];

// ---------------------------------------------------------------- light

const LIGHT = [-0.56, -0.62, 0.55] as const;

/** How far a point is from the edge of a form (more than 0 is inside), and where the surface points there. */
type Field = (x: number, y: number, out: Float64Array) => void;

function fieldOf(form: Form): Field {
  if (form.kind === 'ball') {
    const [cos, sin] = [Math.cos((form.tilt * Math.PI) / 180), Math.sin((form.tilt * Math.PI) / 180)];
    const thick = Math.min(form.rx, form.ry);
    return (x, y, out) => {
      const [dx, dy] = [x - form.x, y - form.y];
      const u = (dx * cos + dy * sin) / form.rx;
      const v = (dy * cos - dx * sin) / form.ry;
      const r = Math.min(1, Math.hypot(u, v));
      out[0] = (1 - Math.hypot(u, v)) * thick;
      out[1] = u * cos - v * sin;
      out[2] = u * sin + v * cos;
      out[3] = Math.sqrt(1 - r * r);
    };
  }
  // Plain loops over plain numbers from here on: this runs a few million times per portrait.
  if (form.kind === 'limb') {
    const n = form.points.length;
    const xs = Float64Array.from(form.points, (p) => p[0]);
    const ys = Float64Array.from(form.points, (p) => p[1]);
    const rs = Float64Array.from(form.points, (p) => p[2]);
    return (x, y, out) => {
      let closest = Infinity;
      for (let i = n === 1 ? 0 : 1; i < n; i++) {
        const k = i === 0 ? 0 : i - 1;
        const ax = xs[k]!;
        const ay = ys[k]!;
        const ex = xs[i]! - ax;
        const ey = ys[i]! - ay;
        const long = ex * ex + ey * ey;
        let s = long === 0 ? 0 : ((x - ax) * ex + (y - ay) * ey) / long;
        s = s < 0 ? 0 : s > 1 ? 1 : s;
        const r = Math.max(0.05, rs[k]! + (rs[i]! - rs[k]!) * s);
        const dx = (x - ax - ex * s) / r;
        const dy = (y - ay - ey * s) / r;
        const far = dx * dx + dy * dy;
        if (far >= closest) continue;
        closest = far;
        out[0] = (1 - Math.sqrt(far)) * r;
        out[1] = dx;
        out[2] = dy;
        out[3] = far < 1 ? Math.sqrt(1 - far) : 0;
      }
    };
  }
  const { points } = form;
  const n = points.length;
  const xs = Float64Array.from({ length: n + 1 }, (_, i) => points[i % n]![0]);
  const ys = Float64Array.from({ length: n + 1 }, (_, i) => points[i % n]![1]);
  const long = Float64Array.from(points, (_, i) => (xs[i + 1]! - xs[i]!) ** 2 + (ys[i + 1]! - ys[i]!) ** 2);
  // Flat in the middle and rounded at the rim, like a cushion.
  const rim = Math.min(12, Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 0.5);
  return (x, y, out) => {
    let inside = false;
    let near = Infinity;
    let gx = 0;
    let gy = 0;
    let total = 0;
    for (let i = 0; i < n; i++) {
      const ax = xs[i]!;
      const ay = ys[i]!;
      const ex = xs[i + 1]! - ax;
      const ey = ys[i + 1]! - ay;
      if (ay > y !== ys[i + 1]! > y && x < (ex * (y - ay)) / ey + ax) inside = !inside;
      let s = long[i] === 0 ? 0 : ((x - ax) * ex + (y - ay) * ey) / long[i]!;
      s = s < 0 ? 0 : s > 1 ? 1 : s;
      const dx = ax + ex * s - x;
      const dy = ay + ey * s - y;
      const far = dx * dx + dy * dy;
      if (far < near) near = far;
      // Every edge pulls a little, the closest one most. With only the closest one, the light would show a crease where two edges are equally far.
      const pull = Math.sqrt(long[i]!) / ((far + 0.4) * Math.sqrt(far + 0.4));
      gx += dx * pull;
      gy += dy * pull;
      total += Math.sqrt(far) * pull;
    }
    near = Math.sqrt(near);
    const lean = ((inside ? Math.max(0, 1 - near / rim) : -1) * 0.95) / (total || 1);
    out[0] = inside ? near : -near;
    out[1] = gx * lean;
    out[2] = gy * lean;
    out[3] = Math.sqrt(Math.max(0, 1 - out[1]! ** 2 - out[2]! ** 2));
  };
}

/** Where the surface points at this spot, or undefined outside the form. */
export function surfaceOf(form: Form): (x: number, y: number) => readonly [nx: number, ny: number, nz: number] | undefined {
  const field = fieldOf(form);
  const out = new Float64Array(4);
  return (x, y) => {
    field(x, y, out);
    return out[0]! > 0 ? [out[1]!, out[2]!, out[3]!] : undefined;
  };
}

/** The box a form fits in, so that a whisker doesn't cost as much time as a whole bear. */
export function boundsOf(form: Form): readonly [left: number, top: number, right: number, bottom: number] {
  const reach: readonly (readonly [number, number, number])[] =
    form.kind === 'ball' ? [[form.x, form.y, Math.max(form.rx, form.ry)]] : form.kind === 'limb' ? form.points : form.points.map(([x, y]) => [x, y, 0] as const);
  return [Math.min(...reach.map(([x, , r]) => x - r)), Math.min(...reach.map(([, y, r]) => y - r)), Math.max(...reach.map(([x, , r]) => x + r)), Math.max(...reach.map(([, y, r]) => y + r))];
}

const noise = (x: number, y: number, salt = 0): number => {
  const n = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
  return n - Math.floor(n);
};

/** For the small figures on the map. In pixels, not in drawing units. */
export const TEXTURES: Record<Texture, (x: number, y: number) => number> = {
  fur: (x, y) => {
    const strand = Math.floor(x - y * 0.45);
    const n = noise(strand, Math.floor((y + noise(strand, 1) * 11) / 11), 3);
    return n > 0.88 ? 1 : n < 0.13 ? -1 : 0;
  },
  straw: (x, y) => {
    const n = noise(x >> 1, Math.floor((y + noise(x >> 1, 1) * 16) / 15), 5);
    return n > 0.76 ? 1 : n < 0.28 ? -1 : 0;
  },
  feather: (x, y) => {
    const row = Math.floor(y / 9);
    const across = (x + (row % 2) * 7) % 14;
    return y % 9 === (across < 2 || across > 11 ? 3 : across < 4 || across > 9 ? 6 : 8) ? -1 : 0;
  },
  scales: (x, y) => {
    const row = Math.floor(y / 7);
    const across = (x + (row % 2) * 5) % 10;
    const edge = across < 1 || across > 8 ? 1 : across < 3 || across > 6 ? 4 : 6;
    return y % 7 === edge ? -1 : y % 7 === edge - 2 && across === 3 ? 1 : 0;
  },
  planks: (x, y) => (y % 11 === 10 ? -1 : noise(x >> 3, y, 7) > 0.87 ? -1 : 0),
  roof: (x, y) => (y % 9 === 8 || (x + (Math.floor(y / 9) % 2) * 6) % 13 === 0 ? -1 : 0),
  weave: (x, y) => ((x + y) % 10 === 0 || (x - y + 400) % 10 === 0 ? -1 : (x + y) % 10 === 5 && (x - y + 400) % 10 === 5 ? 1 : 0),
  leaves: (x, y) => {
    const n = noise((x + (y >> 1)) >> 2, y >> 2, 11);
    return n > 0.8 ? 1 : n < 0.24 ? -1 : 0;
  },
  crumbs: (x, y) => (noise(x >> 1, y >> 1, 13) > 0.94 ? -1 : 0),
  metal: (x, y) => (noise(x >> 4, y, 17) > 0.93 ? 1 : noise((x + 5) >> 3, y, 19) > 0.95 ? -1 : 0),
};

/** Noise without steps, for everything that a brush does. From -0.5 to 0.5. */
const cloud = (x: number, y: number, salt: number): number => hills(x, y, 1, salt) - 0.5;
/** 0 up to `from`, 1 after `to`, and a soft slope in between. Works backwards too. */
export const step = (from: number, to: number, v: number): number => {
  const t = Math.max(0, Math.min(1, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
/** A thin dark line where `v` comes close to a whole number. `v` has a period of 1. */
const groove = (v: number, width: number): number => -step(width, 0, Math.abs(v - Math.round(v)));

/** Brush strokes for the portraits, in drawing units: how many tones lighter or darker. */
const STROKES: Record<Texture, (x: number, y: number) => number> = {
  fur: (x, y) => cloud((x - y * 0.4) * 1.1, y * 0.17, 3) * 1.5 + cloud((x - y * 0.4) * 2.6, y * 0.3, 4) * 0.7,
  straw: (x, y) => cloud(x * 1.3, y * 0.09, 5) * 2 + cloud(x * 2.9, y * 0.16, 6) * 1.2,
  feather: (x, y) => {
    const row = Math.floor(y / 4.6);
    const across = ((((x + (row % 2) * 3.4) % 6.8) + 6.8) % 6.8) / 6.8 - 0.5;
    const down = y / 4.6 - row - (0.92 - across * across * 1.9);
    return -1.1 * step(0.16, 0, Math.abs(down)) + (down < 0 ? 0.35 * down + 0.15 : 0) + cloud(x * 0.7, y * 0.7, 7) * 0.4;
  },
  scales: (x, y) => {
    const row = Math.floor(y / 3.4);
    const across = ((((x + (row % 2) * 2.3) % 4.6) + 4.6) % 4.6) / 4.6 - 0.5;
    const down = y / 3.4 - row - (0.95 - across * across * 2);
    return -0.9 * step(0.2, 0, Math.abs(down)) + (down < 0 ? 0.55 * step(-0.9, -0.2, down) - 0.2 : 0);
  },
  planks: (x, y) => groove(y / 5.5, 0.07) * 1.3 + cloud(x * 0.22, y * 1.7, 8) * 0.9,
  roof: (x, y) => groove(y / 4.4, 0.09) * 1.3 + groove((x + (Math.floor(y / 4.4 + 0.5) % 2) * 3) / 6.3, 0.05) * 0.9 + cloud(Math.floor((x + (Math.floor(y / 4.4 + 0.5) % 2) * 3) / 6.3 + 0.5) * 3.7, Math.floor(y / 4.4 + 0.5) * 2.3, 9) * 0.8,
  weave: (x, y) => (groove((x + y) / 4.6, 0.09) + groove((x - y) / 4.6, 0.09)) * 0.6 + cloud(x * 0.5, y * 0.5, 10) * 0.5,
  leaves: (x, y) => cloud(x * 0.55, y * 0.55, 11) * 1.9 + cloud(x * 1.3, y * 1.3, 12) * 0.9,
  crumbs: (x, y) => -1.2 * step(0.34, 0.44, cloud(x * 1.15, y * 1.15, 13)) + cloud(x * 0.3, y * 0.3, 14) * 0.7,
  metal: (x, y) => cloud((x + y) * 0.16, (x - y) * 0.05, 15) * 1.6 + 0.5 * step(0.3, 0.42, cloud(x * 0.12, y * 1.5, 16)),
};

// ---------------------------------------------------------------- painting

/** Pixels per drawing unit. */
export const DETAIL = 4;
/** Room around the drawing, in units, for the glow. */
export const PAD = 5;

export interface Picture {
  /** Width and height in pixels, padding included. */
  size: number;
  /** Red, green, blue and alpha, one byte each, row by row. */
  pixels: Uint8ClampedArray<ArrayBuffer>;
  /** 1 where the creature is, 0 where there is only light or nothing. */
  body: Uint8Array;
}

/** Whoever has antlers gets a bigger picture. It grows upwards and to both sides, so the feet stay where they are. */
function growthOf({ parts, size: sheet = 64 }: Sculpture): number {
  const boxes = parts.map((part) => ('glare' in part ? ([sheet / 2, 0, sheet / 2, 0] as const) : part.mark ? ([0, 0, sheet, 0] as const) : boundsOf(part.form)));
  const reach = (side: 0 | 1 | 2) => Math.max(0, ...boxes.map((box) => (side === 2 ? box[2] - sheet : -box[side])));
  return Math.max(Math.ceil(reach(1)), 2 * Math.ceil(Math.max(reach(0), reach(2))));
}

/** The middle of all its eyes and how tall they are, in pixels of the finished picture. For close-ups. */
export function eyesOf(sculpture: Sculpture, mirrored = false): { x: number; y: number; width: number; height: number } {
  const { parts, size: sheet = 64, face } = sculpture;
  const extra = growthOf(sculpture);
  const eyes = face ? [{ x: face[0], y: face[1], w: face[2], h: face[3] }] : parts.flatMap((part) => ('glare' in part ? [part.glare] : []));
  const [left, right] = [Math.min(...eyes.map((e) => e.x - e.w)), Math.max(...eyes.map((e) => e.x + e.w))];
  const [top, bottom] = [Math.min(...eyes.map((e) => e.y - e.h)), Math.max(...eyes.map((e) => e.y + e.h))];
  const x = ((left + right) / 2 + PAD + extra / 2) * DETAIL;
  const size = (sheet + extra + 2 * PAD) * DETAIL;
  return { x: mirrored ? size - x : x, y: ((top + bottom) / 2 + PAD + extra) * DETAIL, width: (right - left) * DETAIL, height: (bottom - top) * DETAIL };
}

/**
 * First every part writes down what it is made of: colour, how much light it gets, where its lines are. Nothing has a final colour yet,
 * so a stripe can be painted onto a round belly afterwards and still be round. Then one pass mixes the paint.
 *
 * `mirrored` turns the creature around, but not the light. `detail` is the number of pixels per unit: small pictures are much quicker.
 */
export function render(sculpture: Sculpture, mirrored = false, detail = DETAIL, blink = false, frameSize?: number): Picture {
  const { parts, aura, size: sheet = 64 } = sculpture;
  // Articulated frames use the neutral portrait's exact canvas and ground origin.
  const extra = frameSize === undefined ? growthOf(sculpture) : frameSize / detail - sheet - 2 * PAD;
  const size = (sheet + extra + 2 * PAD) * detail;
  const count = size * size;
  const [red, green, blue] = [new Float32Array(count), new Float32Array(count), new Float32Array(count)];
  /** How much of the pixel is covered, from 0 to 1. */
  const cover = new Float32Array(count);
  /** 0 to 4: see TONES. */
  const tone = new Float32Array(count);
  /** How much of a line runs through here. */
  const line = new Float32Array(count);
  /** 1: takes no light. For ink, paper, and everything that shines. */
  const plain = new Float32Array(count);
  const shine = new Float32Array(count);
  /** Coverage by natural, non-flat material: wood/metal never fuse into fur. */
  const organic = new Float32Array(count);
  const [dx, dy] = [PAD + extra / 2, PAD + extra];

  /** Every pixel in a box given in units. `u` and `v` are where it is in the drawing. */
  const each: Each = ([left, top, right, bottom], visit) => {
    const px = (unit: number) => Math.max(0, Math.min(size - 1, Math.round(unit * detail)));
    const [x0, x1, y1] = [px(left - 1 + dx), px(right + 1 + dx), px(bottom + 1 + dy)];
    for (let y = px(top - 1 + dy); y <= y1; y++) {
      for (let column = x0; column <= x1; column++) visit(y * size + (mirrored ? size - 1 - column : column), (column + 0.5) / detail - dx, (y + 0.5) / detail - dy);
    }
  };
  /** Paints over what is there. `share` is how much of the pixel. */
  const put = (at: number, paint: Rgb, share: number, light: number, ink: number, flat: number, shines: number, living = 0) => {
    const keep = 1 - share;
    red[at] = red[at]! * keep + paint[0] * share;
    green[at] = green[at]! * keep + paint[1] * share;
    blue[at] = blue[at]! * keep + paint[2] * share;
    cover[at] = cover[at]! * keep + share;
    tone[at] = tone[at]! * keep + light * share;
    line[at] = line[at]! * keep + ink * share;
    plain[at] = plain[at]! * keep + flat * share;
    shine[at] = shine[at]! * keep + shines * share;
    organic[at] = organic[at]! * keep + living * share;
  };

  // Sample the underpainting at a shoulder/hip/neck. A gradually merged wash makes connected anatomy read as one surface.
  const joins = (at: number, colour: Rgb): number => {
    const full = cover[at]!;
    if (full < 0.75 || plain[at]! / full > 0.5 || organic[at]! / full < 0.6) return 0;
    const difference = (Math.abs(red[at]! / full - colour[0]) + Math.abs(green[at]! / full - colour[1]) + Math.abs(blue[at]! / full - colour[2])) / 3;
    return step(49, 18, difference) * step(0.75, 0.96, full);
  };

  const out = new Float64Array(4);
  for (const part of parts) {
    if ('glare' in part) {
      paintEye(part.glare, each, detail, (at, colour, share, shines) => put(at, colour, share, 2, 0, 1, shines), blink);
      continue;
    }
    const { form, tex, flat = false, glow = false, soft = false } = part;
    const field = sampled(form, detail);
    const colour = glow || flat ? rgb(part.colour) : blend(rgb(part.colour), PAPER_TONE, 0.07);
    const natural = !STRUCTURED.includes(tex) && !flat && !glow;
    const box = boundsOf(form);
    if (part.mark) {
      each(box, (at, u, v) => {
        field(u, v, out);
        const share = Math.max(0, Math.min(1, out[0]! * detail + 0.5)) * Math.min(1, cover[at]!);
        if (share <= 0) return;
        put(at, colour, share, tone[at]! + (tex ? STROKES[tex](u, v) * 0.6 : 0), line[at]!, glow || flat ? 1 : 0, glow ? 1 : 0, organic[at]! / Math.max(0.001, cover[at]!));
      });
      continue;
    }
    // Whatever is in front throws a soft shadow down and to the right.
    if (!soft && !glow) {
      const side = mirrored ? -1 : 1;
      each([box[0] - 1, box[1], box[2] + 1, box[3] + 2.4], (at, u, v) => {
        if (cover[at]! < 0.5) return;
        field(u - 0.9 * side, v - 1.7, out);
        if (out[0]! > 0) tone[at] = tone[at]! - (0.53 - (natural ? joins(at, colour) * 0.48 : 0)) * step(0, 1.3, out[0]!);
      });
    }
    const thickness = thicknessOf(form);
    const width = Math.min(0.43, thickness * 0.28);
    const joinWidth = Math.max(0.7, Math.min(3.4, thickness * 0.55));
    const bright = tex === 'metal' ? 0.56 : 0.6;
    const best = tex === 'metal' ? 0.86 : 0.93;
    each(box, (at, u, v) => {
      field(u, v, out);
      const inside = out[0]!;
      const share = Math.max(0, Math.min(1, glow ? inside * 1.6 + 0.3 : inside * detail + 0.5));
      if (share <= 0) return;
      if (glow || flat) return put(at, colour, share, 2, 0, 1, glow ? 1 : 0);
      const nx = mirrored ? -out[1]! : out[1]!;
      // It gets a little darker towards the feet, so you always end up at the face. The slow noise is water in the paint.
      const light = nx * LIGHT[0] + out[2]! * LIGHT[1] + out[3]! * LIGHT[2] - 0.17 * (v / sheet - 0.35) + cloud(u * 0.13, v * 0.13, 21) * 0.2;
      const strokes = tex ? STROKES[tex](u, v) * 0.38 : cloud(u * 0.5, v * 0.5, 22) * 0.22;
      const lit = 0.45 + step(-0.18, 0.12, light) * 0.9 + step(0.14, 0.48, light) * 0.8 + step(bright, bright + 0.24, light) * 0.42 + step(best, best + 0.12, light) * 0.18;
      // The line is a brush too: thicker here, thinner there.
      const ink = soft ? 0 : step(width, width * 0.35, inside + cloud(u * 0.45, v * 0.45, 23) * width * 0.9);
      const joint = natural ? joins(at, colour) : 0;
      const fusion = joint * step(joinWidth, 0, inside) * 0.9;
      const shade = fusion ? (lit + strokes) * (1 - fusion) + tone[at]! / cover[at]! * fusion : lit + strokes;
      const pigment = fusion ? blend(colour, [red[at]! / cover[at]!, green[at]! / cover[at]!, blue[at]! / cover[at]!], fusion * 0.55) : colour;
      // Only a true exterior or a different material needs a full outline. Preserve the underpainting's contour at a meeting edge.
      const seam = ink * (1 - joint * 0.96);
      put(at, pigment, share, shade, seam, 0, 0, natural ? 1 : 0);
    });
  }

  return { size, ...mixPaint({ size, detail, red, green, blue, cover, tone, line, plain, shine, aura: rgb(aura), sheet }) };
}
type Each = (box: readonly [number, number, number, number], visit: (at: number, u: number, v: number) => void) => void;

/** How thick a form is at its thinnest. A whisker would be nothing but line. */
const thicknessOf = (form: Form): number => {
  if (form.kind === 'ball') return Math.min(form.rx, form.ry) * 2;
  if (form.kind === 'limb') return Math.min(...form.points.map(([, , r]) => r)) * 2;
  const [left, top, right, bottom] = boundsOf(form);
  return Math.min(right - left, bottom - top);
};

/**
 * Finding the distance to every edge of a shape is the slow part. It changes slowly, so half a unit apart is close enough,
 * and the pixels in between get what lies in between.
 */
function sampled(form: Form, detail: number): Field {
  const field = fieldOf(form);
  if (form.kind === 'ball' || detail < 3 || thicknessOf(form) < (form.kind === 'limb' ? 3 : 5)) return field;
  const [left, top, right, bottom] = boundsOf(form);
  const [ox, oy] = [left - 3, top - 4];
  const [w, h] = [Math.ceil((right + 3 - ox) * 2) + 2, Math.ceil((bottom + 4 - oy) * 2) + 2];
  const grid = new Float32Array(w * h * 4);
  const one = new Float64Array(4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      field(ox + x / 2, oy + y / 2, one);
      grid.set(one, (y * w + x) * 4);
    }
  }
  return (u, v, out) => {
    const gx = Math.max(0, Math.min(w - 1.001, (u - ox) * 2));
    const gy = Math.max(0, Math.min(h - 1.001, (v - oy) * 2));
    const cx = Math.floor(gx);
    const cy = Math.floor(gy);
    const fx = gx - cx;
    const fy = gy - cy;
    const at = (cy * w + cx) * 4;
    const below = at + w * 4;
    for (let k = 0; k < 4; k++) {
      out[k] = (grid[at + k]! * (1 - fx) + grid[at + 4 + k]! * fx) * (1 - fy) + (grid[below + k]! * (1 - fx) + grid[below + 4 + k]! * fx) * fy;
    }
  };
}

interface Paint {
  size: number;
  detail: number;
  sheet: number;
  aura: Rgb;
  red: Float32Array;
  green: Float32Array;
  blue: Float32Array;
  cover: Float32Array;
  tone: Float32Array;
  line: Float32Array;
  plain: Float32Array;
  shine: Float32Array;
}

/** Turns "brown, half in shadow, with a line through it" into a colour. */
function mixPaint(paint: Paint): Pick<Picture, 'pixels' | 'body'> {
  const { size, detail, red, green, blue, cover, tone, line, plain, shine, aura } = paint;
  const near = lightsNearby(paint);
  const pixels = new Uint8ClampedArray(size * size * 4);
  const body = new Uint8Array(size * size);
  const reach = 1.9 * detail;
  const contour = contourOf(paint);
  for (let y = 0; y < size; y++) {
    /** Pixels since the last empty one on the right: the far edge catches a second light, in the creature's own colour. */
    let edge = 0;
    for (let x = size - 1; x >= 0; x--) {
      const at = y * size + x;
      const full = cover[at]!;
      edge = full < 0.5 ? 0 : edge + 1;
      body[at] = full >= 0.5 ? 1 : 0;
      const glow = near.strength[at]!;
      let [r, g, b, a] = [0, 0, 0, 0];
      if (full > 0) {
        const cr = red[at]! / full;
        const cg = green[at]! / full;
        const cb = blue[at]! / full;
        const level = Math.max(0, Math.min(3.999, tone[at]! / full));
        const low = Math.floor(level);
        const part = level - low;
        const from = TONES[low]!;
        const to = TONES[low + 1]!;
        const sun = SUNNY[low]! + (SUNNY[low + 1]! - SUNNY[low]!) * part;
        r = cr * (from[0] + (to[0] - from[0]) * part) * (1 - sun) + SUN[0] * sun;
        g = cg * (from[1] + (to[1] - from[1]) * part) * (1 - sun) + SUN[1] * sun;
        b = cb * (from[2] + (to[2] - from[2]) * part) * (1 - sun) + SUN[2] * sun;
        const rim = edge > reach ? 0 : 0.12 * step(reach, reach * 0.25, edge) * step(1.2, 3, detail);
        r += (aura[0] - r) * rim;
        g += (aura[1] - g) * rim;
        b += (aura[2] - b) * rim;
        // The line is a dark version of whatever it goes around.
        const ink = Math.min(1, line[at]! / full) * 0.65;
        r += (cr * 0.47 + 15 - r) * ink;
        g += (cg * 0.40 + 10 - g) * ink;
        b += (cb * 0.45 + 13 - b) * ink;
        const lit = glow > 0 ? glow ** 1.5 * 0.55 * (1 - Math.min(1, shine[at]! / full)) : 0;
        r += (near.red[at]! - r) * lit;
        g += (near.green[at]! - g) * lit;
        b += (near.blue[at]! - b) * lit;
        const flat = Math.min(1, plain[at]! / full);
        r += (cr - r) * flat;
        g += (cg - g) * flat;
        b += (cb - b) * flat;
        a = full;
      }
      const from = contour.from[at]!;
      if (a < 1 && (from >= 0 || glow > 0)) {
        // Outside: a thin contour, and around lights a glow.
        const under = from >= 0 ? contour.share[at]! * 0.78 : 0;
        const halo = glow ** 2 * 0.62 * (1 - under);
        const c = from >= 0 ? cover[from]! : 1;
        const rest = 1 - a;
        const whole = a + (under + halo) * rest;
        r = (r * a + ((from >= 0 ? ((red[from]! / c) * 0.45 + 12) * under : 0) + near.red[at]! * halo) * rest) / whole;
        g = (g * a + ((from >= 0 ? ((green[from]! / c) * 0.38 + 8) * under : 0) + near.green[at]! * halo) * rest) / whole;
        b = (b * a + ((from >= 0 ? ((blue[from]! / c) * 0.42 + 12) * under : 0) + near.blue[at]! * halo) * rest) / whole;
        a = whole;
      }
      if (a <= 0) continue;
      pixels[at * 4] = r;
      pixels[at * 4 + 1] = g;
      pixels[at * 4 + 2] = b;
      pixels[at * 4 + 3] = a * 255;
    }
  }
  return { pixels, body };
}

/** The thin dark line just outside: how much of it runs through a pixel, and which pixel it takes its colour from. */
function contourOf({ size, detail, cover, shine }: Paint) {
  const thin = Math.max(1, Math.round(detail * 0.30));
  const share = new Float32Array(size * size);
  const from = new Int32Array(size * size).fill(-1);
  for (let at = size * thin; at < size * (size - thin); at++) {
    const full = cover[at]! * (1 - shine[at]!);
    const x = at % size;
    if (full < 0.3 || x < thin || x >= size - thin) continue;
    if (cover[at - 1]! >= 1 && cover[at + 1]! >= 1 && cover[at - size]! >= 1 && cover[at + size]! >= 1) continue;
    for (let dy = -thin; dy <= thin; dy++) {
      for (let dx = -thin; dx <= thin; dx++) {
        const there = at + dx + dy * size;
        if (cover[there]! >= 1) continue;
        const much = full * step(thin + 1, thin * 0.4, Math.hypot(dx, dy));
        if (much > share[there]!) [share[there], from[there]] = [much, at];
      }
    }
  }
  return { share, from };
}

/** For every pixel: the colour of the light around here, and how much of it. Lights are blurred at one pixel per unit, which nobody can see. */
function lightsNearby({ size, detail, red, green, blue, cover, shine }: Paint) {
  const small = Math.ceil(size / detail);
  let sums = new Float32Array(small * small * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const at = y * size + x;
      if (shine[at]! <= 0) continue;
      const to = (Math.floor(y / detail) * small + Math.floor(x / detail)) * 4;
      const w = shine[at]! / (detail * detail);
      const full = cover[at]!;
      sums[to] = sums[to]! + (red[at]! / full) * w;
      sums[to + 1] = sums[to + 1]! + (green[at]! / full) * w;
      sums[to + 2] = sums[to + 2]! + (blue[at]! / full) * w;
      sums[to + 3] = sums[to + 3]! + w;
    }
  }
  for (const stride of [1, small, 1, small, 1, small]) {
    const next = new Float32Array(sums.length);
    for (let i = 0; i < small * small; i++) {
      for (let k = -2; k <= 2; k++) {
        const from = i + k * stride;
        if (from < 0 || from >= small * small) continue;
        for (let c = 0; c < 4; c++) next[i * 4 + c] = next[i * 4 + c]! + sums[from * 4 + c]! / 5;
      }
    }
    sums = next;
  }
  const [r, g, b, strength] = [new Float32Array(size * size), new Float32Array(size * size), new Float32Array(size * size), new Float32Array(size * size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [sx, sy] = [Math.max(0, Math.min(small - 1.001, (x + 0.5) / detail - 0.5)), Math.max(0, Math.min(small - 1.001, (y + 0.5) / detail - 0.5))];
      const [cx, cy] = [Math.floor(sx), Math.floor(sy)];
      const [fx, fy] = [sx - cx, sy - cy];
      const at = y * size + x;
      const pick = (c: number) => {
        const i = (cy * small + cx) * 4 + c;
        return (sums[i]! * (1 - fx) + sums[i + 4]! * fx) * (1 - fy) + (sums[i + small * 4]! * (1 - fx) + sums[i + small * 4 + 4]! * fx) * fy;
      };
      const w = pick(3);
      if (w < 0.004) continue;
      [r[at], g[at], b[at], strength[at]] = [pick(0) / w, pick(1) / w, pick(2) / w, Math.min(1, w * 2.6)];
    }
  }
  return { red: r, green: g, blue: b, strength };
}

const LASH = rgb('#241a33');
const PAPER = rgb(WHITE);
const blend = (a: Rgb, b: Rgb, share: number): Rgb => [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share, a[2] + (b[2] - a[2]) * share];

function paintEye(
  { x, y, w, h, tilt, colour, lid, pupil, round, gaze, trail }: Glare,
  each: Each,
  detail: number,
  put: (at: number, colour: Rgb, share: number, shines: number) => void,
  blink = false,
): void {
  const luminous = pupil === 'none' || pupil === 'ring';
  const iris = luminous ? rgb(colour) : blend(rgb(colour), PAPER_TONE, 0.19);
  const [cos, sin] = [Math.cos((tilt * Math.PI) / 180), Math.sin((tilt * Math.PI) / 180)];
  /** 0 in the middle, 1 at the edge. `grow` makes room for the lashes. */
  const depth = (a: number, b: number, grow: number) => {
    const [p, q] = [a / (w + grow), b / (h + grow)];
    return round ? Math.hypot(p, q) : Math.abs(p) >= 1 ? 9 : Math.abs(q) / (1 - p * p);
  };
  /** 1 inside, 0 outside, and in between on the pixel where the edge is. */
  const within = (far: number, radius: number) => Math.max(0, Math.min(1, (radius - far) * detail + 0.5));
  // An organic closed lid is painted onto the face, rather than flattening the iris like a sticker.
  if (blink && !luminous && !trail) {
    each([x - w - h, y - w - h, x + w + h, y + w + h], (at, u, v) => {
      const [dx, dy] = [u - x, v - y];
      const [a, b] = [dx * cos + dy * sin, dy * cos - dx * sin];
      const along = Math.abs(a) / w;
      if (along > 1) return;
      const curve = h * 0.30 * (1 - along * along);
      const share = within(Math.abs(b - curve), Math.min(0.65, h * 0.25) * (0.4 + 0.6 * (1 - along)));
      if (share > 0) put(at, LASH, share, 0);
    });
    return;
  }
  if (trail) {
    const outer = tilt >= 0 ? -1 : 1;
    const [sx, sy] = [x + outer * w * 0.7 * cos, y + outer * w * 0.7 * sin];
    each([Math.min(sx, sx + trail[0]) - 2, Math.min(sy, sy + trail[1]) - 2, Math.max(sx, sx + trail[0]) + 2, Math.max(sy, sy + trail[1]) + 2], (at, u, v) => {
      const s = ((u - sx) * trail[0] + (v - sy) * trail[1]) / (trail[0] ** 2 + trail[1] ** 2);
      if (s < 0 || s > 1) return;
      const bend = Math.sin(s * Math.PI) * 1.4;
      const off = Math.abs(((u - sx) * trail[1] - (v - sy) * trail[0]) / Math.hypot(...trail) + bend);
      const thick = h * 0.5 * (1 - s) ** 1.2;
      const share = within(off, thick);
      if (share > 0) put(at, blend(iris, PAPER, 0.7 * step(thick, 0, off)), share * (1 - s * 0.6) * (luminous ? 1 : 0.35), luminous ? 1 - s : 0);
    });
  }
  each([x - w - 2, y - w - h - 1, x + w + 2, y + w + h + 1], (at, u, v) => {
    const [dx, dy] = [u - x, v - y];
    const [a, b] = [dx * cos + dy * sin, dy * cos - dx * sin];
    const top = -h + 2 * h * lid;
    // Lashes and brow: a soft dark line, thicker above than below.
    const lash = Math.max(0, Math.min(1, (1 - depth(a, b, 1.05)) * h * 2.2)) * Math.max(0, Math.min(1, (b - top + 1.35) * 1.6)) * (b > 0 ? 0.6 : 1);
    if (lash > 0) put(at, LASH, lash, 0);
    const d = depth(a, b, 0);
    const open = Math.max(0, Math.min(1, (1 - d) * h * detail * 0.8 + 0.5)) * Math.max(0, Math.min(1, (b - top) * detail + 0.5));
    if (open <= 0) return;
    const look = a - gaze * w * 0.5;
    const centre = h * lid * 0.6;
    // Dark at the top, where the lid throws its shadow, and bright at the bottom, where the light collects.
    const low = step(-h, h, b);
    put(at, blend(blend(iris, LASH, 0.33 * (1 - low)), PAPER, (luminous ? 0.48 : 0.18) * low * (1 - d * 0.6)), open, luminous ? 0.75 : 0);
    const hole =
      pupil === 'slit' ? within(Math.abs(look), Math.max(0.5, w * 0.17) * (1 - (b / h) ** 2 * 0.7))
      : pupil === 'bar' ? Math.min(within(Math.abs(look), w * 0.5), within(Math.abs(b - centre), Math.max(0.45, h * 0.22)))
      : pupil === 'dot' ? within(Math.hypot(look, b - centre), Math.max(0.75, h * 0.26))
      : pupil === 'wide' ? within(Math.hypot(look, b - centre), h * 0.6)
      : pupil === 'ring' ? within(Math.abs(Math.hypot(look, b) - h * 0.5), 0.45)
      : 0;
    if (hole > 0) put(at, LASH, hole * open, 0);
    // One glint, always on the side of the sun, and a small one across from it. That is the difference between a lamp and a look.
    const spark = luminous ? 0 : h * 0.13;
    const [gx, gy] = [look + Math.min(w * 0.3, h * 0.34), b - centre + h * 0.32];
    const glint = within(Math.hypot(gx, gy), Math.max(0.24, spark));
    if (spark > 0 && glint > 0) put(at, PAPER, glint * open * 0.85, 0);
  });
}

/** How many steps the aura has before it starts again. */
export const AURA_FRAMES = 6;

/**
 * How hard somebody burns. You can see what you are up against before you have read a single number: an F has no light of its own,
 * and an S burns gold on the inside. The letter itself stays a secret until somebody joins you, so this is the only hint.
 */
const FIRE: Record<Grade, { tall: number; wide: number; strong: number; core: string }> = {
  F: { tall: 0, wide: 0, strong: 0, core: WHITE },
  E: { tall: 0.3, wide: 1, strong: 0.45, core: WHITE },
  D: { tall: 0.5, wide: 2, strong: 0.6, core: WHITE },
  C: { tall: 0.8, wide: 3, strong: 0.8, core: WHITE },
  B: { tall: 1.1, wide: 4, strong: 1, core: WHITE },
  A: { tall: 1.5, wide: 5, strong: 1.15, core: WHITE },
  S: { tall: 1.9, wide: 6, strong: 1.3, core: '#ffd75a' },
  'S+': { tall: 2.3, wide: 8, strong: 1.4, core: '#ffe9a0' },
};
/** The aura has this many times fewer pixels than the portrait. */
export const AURA_SCALE = 2;
/** Flames need more room than the creature does. This much is added on every side. */
export const AURA_ROOM = 34;

/** Tongues of light that rise from the outline. Drawn behind the creature, one picture per frame. */
export function auraOf({ size: full, body: fine }: Picture, colour: string, frame: number, grade: Grade = 'B'): { size: number; pixels: Uint8ClampedArray<ArrayBuffer> } {
  // Light has no sharp edges, so half of the portrait's pixels will do.
  const size = Math.floor(full / AURA_SCALE);
  const body = Uint8Array.from({ length: size * size }, (_, at) => fine[(Math.floor(at / size) * full + (at % size)) * AURA_SCALE]!);
  const turn = (frame / AURA_FRAMES) * Math.PI * 2;
  const wideAll = size + 2 * AURA_ROOM;
  const pixels = new Uint8ClampedArray(wideAll * wideAll * 4);
  const { tall, wide, strong, core } = FIRE[grade];
  if (tall === 0) return { size: wideAll, pixels };
  const filled = (x: number, y: number) => x >= 0 && y >= 0 && x < size && y < size && body[y * size + x] === 1;
  const outer = rgb(colour);
  const inner = blend(outer, rgb(core), core === WHITE ? 0.5 : 0.8);
  for (let x = -AURA_ROOM; x < size + AURA_ROOM; x++) {
    // Each column flickers at its own moment, and the columns next to it nearly at the same one.
    const height = tall * (9 + 7 * Math.sin(x * 0.31 + turn) + 5 * Math.sin(x * 0.83 - turn * 2) + 4 * Math.sin(x * 0.12 + 2 * turn));
    let below = Infinity;
    for (let y = size - 1; y >= -AURA_ROOM; y--) {
      const column = x + Math.round(Math.sin(y * 0.16 + turn) * 2);
      below = filled(column, y) ? 0 : below + 1;
      let side = 1;
      while (side <= wide && !filled(x + side, y) && !filled(x - side, y)) side += 1;
      const reach = Math.max(height > 0 ? 1 - below / height : 0, side <= wide ? 0.6 - side * (0.5 / (wide + 1)) : 0);
      if (reach <= 0) continue;
      const [r, g, b] = blend(outer, inner, step(0.25, 0.8, reach));
      pixels.set([r, g, b, 205 * strong * step(0, 0.75, reach)], ((y + AURA_ROOM) * wideAll + x + AURA_ROOM) * 4);
    }
  }
  return { size: wideAll, pixels };
}
