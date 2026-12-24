/*
 * Battle portraits. Nobody paints a hundred of these by hand, so each creature is a list of simple solids: balls, limbs and cut-out
 * shapes, back to front. One renderer lights them all like the cover of a dark fantasy comic: a hard light from the top left,
 * shadows that go nearly black, a coloured edge on the far side, and eyes that are lamps.
 *
 * The light is what they share. Shape, pose and eyes are what they don't: see src/art/battlers.ts.
 * Everything here is plain arithmetic: no canvas, so the tests can look at the pictures too.
 */

export type Point = readonly [x: number, y: number];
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
  | { kind: 'limb'; points: readonly (readonly [x: number, y: number, r: number])[] }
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
export type Part = Solid | { glare: Glare };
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
export const limb = (colour: string, points: readonly (readonly [number, number, number])[], look: Look = {}): Solid => ({ colour, form: { kind: 'limb', points }, ...look });
/** Straight edges and sharp corners. */
export const cut = (colour: string, points: readonly Point[], look: Look = {}): Solid => ({ colour, form: { kind: 'shape', points }, ...look });
/** The same, with the corners rounded off. */
export const blob = (colour: string, points: readonly Point[], look: Look = {}): Solid => cut(colour, smooth(points), look);
export const mark = (part: Solid): Solid => ({ ...part, mark: true });

/** Spikes around a middle point: manes, ruffs, quills, crowns. Angles in degrees, 0 is to the right and 90 is down. `sweep` bends the tips. */
export function spikes(colour: string, x: number, y: number, inner: number, outer: number, count: number, from = 0, to = 360, look: Look & { sweep?: number; squash?: number } = {}): Solid {
  const { sweep = 0, squash = 1, ...rest } = look;
  const at = (angle: number, r: number): Point => [x + Math.cos((angle * Math.PI) / 180) * r, y + Math.sin((angle * Math.PI) / 180) * r * squash];
  const step = (to - from) / count;
  const rim = Array.from({ length: count }, (_, i) => [
    at(from + i * step, inner),
    at(from + (i + 0.5) * step + sweep, outer * (0.86 + 0.28 * noise(i, count))),
  ]).flat();
  return cut(colour, to - from >= 360 ? rim : [...rim, at(to, inner), [x, y]], rest);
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

// ---------------------------------------------------------------- colour

export const INK = '#0e0d1c';
export const WHITE = '#fdf9f0';

type Rgb = readonly [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;
const hexOf = (value: number): string => Math.round(value).toString(16).padStart(2, '0');

const mixed = new Map<string, string>();
function mix(a: string, b: string, share: number): string {
  const key = `${a}${b}${share.toFixed(2)}`;
  const known = mixed.get(key);
  if (known) return known;
  const [from, to] = [rgb(a), rgb(b)];
  const made = `#${from.map((v, i) => hexOf(v + (to[i]! - v) * share)).join('')}`;
  mixed.set(key, made);
  return made;
}
const NIGHT = '#120f2e';
const SUN = '#fff3d0';

/** Deep, shade, base, light, shine. The two dark ones do most of the work: a face that is half in shadow has something to hide. */
const ramp = (hex: string, tone: number): string =>
  tone <= 0 ? mix(hex, NIGHT, 0.8) : tone === 1 ? mix(hex, NIGHT, 0.5) : tone === 2 ? hex : mix(hex, SUN, tone === 3 ? 0.3 : 0.68);

// ---------------------------------------------------------------- light

const LIGHT = [-0.56, -0.62, 0.55] as const;

/** Where the surface points at this pixel, or undefined outside the form. */
type Surface = (x: number, y: number) => readonly [nx: number, ny: number, nz: number] | undefined;

function surfaceOf(form: Form): Surface {
  if (form.kind === 'ball') {
    const [cos, sin] = [Math.cos((form.tilt * Math.PI) / 180), Math.sin((form.tilt * Math.PI) / 180)];
    return (x, y) => {
      const [dx, dy] = [x - form.x, y - form.y];
      const u = (dx * cos + dy * sin) / form.rx;
      const v = (dy * cos - dx * sin) / form.ry;
      const r = u * u + v * v;
      return r > 1 ? undefined : [u * cos - v * sin, u * sin + v * cos, Math.sqrt(1 - r)];
    };
  }
  if (form.kind === 'limb') {
    const { points } = form;
    return (x, y) => {
      let best: readonly [number, number, number] | undefined;
      let closest = 1;
      points.forEach(([bx, by, br], i) => {
        const [ax, ay, ar] = points[Math.max(0, i - 1)]!;
        const length = (bx - ax) ** 2 + (by - ay) ** 2;
        const s = length === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / length));
        const r = ar + (br - ar) * s;
        const [dx, dy] = [(x - ax - (bx - ax) * s) / r, (y - ay - (by - ay) * s) / r];
        const far = Math.hypot(dx, dy);
        if (far > closest) return;
        closest = far;
        best = [dx, dy, Math.sqrt(1 - far * far)];
      });
      return best;
    };
  }
  const { points } = form;
  const edges = points.map((a, i) => [a, points[(i + 1) % points.length]!] as const);
  const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
  // Flat in the middle and rounded at the rim, like a cushion.
  const rim = Math.min(9, Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 0.42);
  return (x, y) => {
    let inside = false;
    let near = Infinity;
    let [gx, gy] = [0, 0];
    for (const [[ax, ay], [bx, by]] of edges) {
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
      const length = (bx - ax) ** 2 + (by - ay) ** 2;
      const s = length === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / length));
      const [dx, dy] = [ax + (bx - ax) * s - x, ay + (by - ay) * s - y];
      const far = dx * dx + dy * dy;
      if (far < near) [near, gx, gy] = [far, dx, dy];
    }
    if (!inside) return undefined;
    near = Math.sqrt(near);
    const lean = Math.max(0, 1 - near / rim) * 0.95;
    return [(gx / (near || 1)) * lean, (gy / (near || 1)) * lean, Math.sqrt(1 - lean * lean)];
  };
}

/** The box a form fits in, so that a whisker doesn't cost as much time as a whole bear. */
function boundsOf(form: Form): readonly [left: number, top: number, right: number, bottom: number] {
  const reach: readonly (readonly [number, number, number])[] =
    form.kind === 'ball' ? [[form.x, form.y, Math.max(form.rx, form.ry)]] : form.kind === 'limb' ? form.points : form.points.map(([x, y]) => [x, y, 0] as const);
  return [Math.min(...reach.map(([x, , r]) => x - r)), Math.min(...reach.map(([, y, r]) => y - r)), Math.max(...reach.map(([x, , r]) => x + r)), Math.max(...reach.map(([, y, r]) => y + r))];
}

const noise = (x: number, y: number, salt = 0): number => {
  const n = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
  return n - Math.floor(n);
};

/** In pixels, not in drawing units. */
const TEXTURES: Record<Texture, (x: number, y: number) => number> = {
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

function toneOf([nx, ny, nz]: readonly [number, number, number], { tex }: Look, x: number, y: number, depth: number): number {
  // It gets darker towards the feet, so you always end up at the face.
  const light = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2] - 0.3 * depth;
  // Metal has harder steps: bright next to dark.
  const [deep, shade, bright, shine] = tex === 'metal' ? [0.16, 0.42, 0.7, 0.88] : [0.06, 0.36, 0.8, 0.96];
  // Ink strokes where the shadow begins, instead of a smooth edge.
  const hatch = (x + y) % 5 === 0 ? 0.13 : 0;
  const tone = light - hatch > shade! ? (light > shine! ? 4 : light > bright! ? 3 : 2) : light - hatch > deep! ? 1 : 0;
  return Math.max(0, Math.min(4, tone + (tex && tone > 0 ? TEXTURES[tex](x, y) : 0)));
}

// ---------------------------------------------------------------- drawing

/** Pixels per drawing unit. */
export const DETAIL = 2;
/** Room around the drawing, in units, for the glow. */
export const PAD = 5;
/** How far a light reaches, in pixels. */
const REACH = 9;

export interface Picture {
  /** Width and height in pixels, padding included. */
  size: number;
  /** One colour per pixel, row by row. Undefined is transparent, and eight digits are see-through. */
  pixels: (string | undefined)[];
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

/** `mirrored` turns the creature around, but not the light. */
export function render(sculpture: Sculpture, mirrored = false): Picture {
  const { parts, aura, size: sheet = 64 } = sculpture;
  const extra = growthOf(sculpture);
  const units = sheet + extra;
  const size = (units + 2 * PAD) * DETAIL;
  const owner = new Int16Array(size * size).fill(-1);
  const tone = new Int8Array(size * size);
  const colour = new Array<string>(size * size).fill('');
  /** 0: lit like everything else. 1: ink. 2: a light. */
  const kind = new Uint8Array(size * size);

  /** Every pixel in a box given in units. `x` and `y` are pixels in the picture, `u` and `v` units in the drawing. */
  const each = ([left, top, right, bottom]: readonly [number, number, number, number], visit: (at: number, x: number, y: number, u: number, v: number) => void) => {
    const [dx, dy] = [PAD + extra / 2, PAD + extra];
    const px = (unit: number) => Math.max(0, Math.min(size - 1, Math.round(unit * DETAIL)));
    for (let y = px(top - 1 + dy); y <= px(bottom + 1 + dy); y++) {
      for (let column = px(left - 1 + dx); column <= px(right + 1 + dx); column++) {
        const x = mirrored ? size - 1 - column : column;
        visit(y * size + x, x, y, (column + 0.5) / DETAIL - dx, (y + 0.5) / DETAIL - dy);
      }
    }
  };

  parts.forEach((part, index) => {
    if ('glare' in part) {
      drawEye(part.glare, each, (at, paint, shines) => {
        if (owner[at]! < 0 && !shines) return;
        if (owner[at]! < 0) owner[at] = -2;
        colour[at] = paint;
        kind[at] = shines ? 2 : 1;
      });
      return;
    }
    const surface = surfaceOf(part.form);
    each(boundsOf(part.form), (at, x, y, u, v) => {
      const normal = surface(u, v);
      if (!normal || (part.mark && owner[at]! < 0)) return;
      if (part.mark) {
        if (part.tex && kind[at] === 0) tone[at] = Math.max(0, Math.min(4, tone[at]! + TEXTURES[part.tex](x, y)));
      } else {
        owner[at] = index;
        tone[at] = toneOf([mirrored ? -normal[0] : normal[0], normal[1], normal[2]], part, x, y, v / sheet - 0.35);
      }
      colour[at] = part.colour;
      kind[at] = part.glow ? 2 : part.flat ? 1 : 0;
    });
  });

  const near = lightsNearby(size, kind, colour);
  const body = Uint8Array.from(owner, (index) => (index >= 0 ? 1 : 0));
  const pixels = Array.from(owner, (index, at): string | undefined => {
    const [x, y] = [at % size, Math.floor(at / size)];
    const who = (dx: number, dy: number) => (x + dx < 0 || y + dy < 0 || x + dx >= size || y + dy >= size ? -1 : owner[at + dx + dy * size]!);
    const light = near.colour[at];
    if (index === -2) return colour[at];
    if (index < 0) {
      if (who(-1, 0) >= 0 || who(1, 0) >= 0 || who(0, -1) >= 0 || who(0, 1) >= 0) return INK;
      return light ? light + hexOf(150 * near.strength[at]! ** 2) : undefined;
    }
    if (kind[at] === 2) return colour[at];
    const lit = (hex: string) => (light ? mix(hex, light, Math.round(near.strength[at]! ** 2 * 12) / 20) : hex);
    if (kind[at] === 1) return lit(colour[at]!);

    const solid = parts[index] as Solid;
    const base = colour[at]!;
    // The far edge catches a second light, in the creature's own colour. This is what lifts it off a dark background.
    const edge = who(1, 0) < 0 || who(2, 0) < 0 ? 0.92 : who(3, 0) < 0 || who(2, 1) < 0 ? 0.62 : who(4, 1) < 0 ? 0.3 : 0;
    if (edge > 0) return mix(ramp(base, Math.max(1, tone[at]!)), edge > 0.9 ? mix(aura, WHITE, 0.35) : aura, edge);
    // A line where one part ends in front of another, heavier on the side away from the light.
    const behind = (dx: number, dy: number) => { const other = who(dx, dy); return other >= 0 && other < index; };
    if (!solid.soft && (behind(-1, 0) || behind(0, -1) || behind(1, 0) || behind(0, 1) || behind(2, 0) || behind(0, 2))) return lit(mix(base, INK, 0.86));
    // The same second light, softer, inside the picture.
    const inner = !solid.soft && (behind(3, 0) || behind(4, 0)) && tone[at]! < 3 ? 0.38 : 0;
    // Whatever is in front throws a shadow down and to the right.
    const over = (dx: number, dy: number) => { const other = who(dx, dy); return other > index && !(parts[other] as Solid).soft && kind[at + dx + dy * size] !== 2; };
    const shaded = over(-1, -2) || over(-2, -4) || over(0, -3) || over(-3, -2);
    const own = ramp(base, tone[at]! - (shaded ? 1 : 0));
    return lit(inner ? mix(own, aura, inner) : own);
  });
  return { size, pixels, body };
}

function drawEye(
  { x, y, w, h, tilt, colour, lid, pupil, round, gaze, trail }: Glare,
  each: (box: readonly [number, number, number, number], visit: (at: number, x: number, y: number, u: number, v: number) => void) => void,
  put: (at: number, paint: string, shines: boolean) => void,
): void {
  const [cos, sin] = [Math.cos((tilt * Math.PI) / 180), Math.sin((tilt * Math.PI) / 180)];
  /** 0 in the middle, 1 at the edge. `grow` makes room for the lashes. */
  const depth = (a: number, b: number, grow: number) => {
    const [p, q] = [a / (w + grow), b / (h + grow)];
    return round ? Math.hypot(p, q) : Math.abs(p) >= 1 ? 9 : Math.abs(q) / (1 - p * p);
  };
  if (trail) {
    const outer = tilt >= 0 ? -1 : 1;
    const [sx, sy] = [x + outer * w * 0.7 * cos, y + outer * w * 0.7 * sin];
    each([Math.min(sx, sx + trail[0]) - 2, Math.min(sy, sy + trail[1]) - 2, Math.max(sx, sx + trail[0]) + 2, Math.max(sy, sy + trail[1]) + 2], (at, _x, _y, u, v) => {
      const s = ((u - sx) * trail[0] + (v - sy) * trail[1]) / (trail[0] ** 2 + trail[1] ** 2);
      if (s < 0 || s > 1) return;
      const bend = Math.sin(s * Math.PI) * 1.4;
      const off = Math.abs(((u - sx) * trail[1] - (v - sy) * trail[0]) / Math.hypot(...trail) + bend);
      const thick = h * 0.55 * (1 - s);
      if (off < thick) put(at, off < thick * 0.4 ? mix(colour, WHITE, 0.6) : colour, true);
    });
  }
  each([x - w - 2, y - w - h - 1, x + w + 2, y + w + h + 1], (at, _x, _y, u, v) => {
    const [dx, dy] = [u - x, v - y];
    const [a, b] = [dx * cos + dy * sin, dy * cos - dx * sin];
    const d = depth(a, b, 0);
    const open = b > -h + 2 * h * lid;
    if (d > 1 || !open) {
      // Lashes and brow: a thick dark line above, a thin one below.
      if (depth(a, b, 1.1) < 1 && b > -h + 2 * h * lid - 1.5) put(at, INK, false);
      return;
    }
    const look = a - gaze * w * 0.5;
    const centre = h * lid * 0.6;
    const hole =
      pupil === 'slit' ? Math.abs(look) < Math.max(0.42, w * 0.16) * (1 - (b / h) ** 2 * 0.7)
      : pupil === 'bar' ? Math.abs(look) < w * 0.5 && Math.abs(b - centre) < Math.max(0.42, h * 0.22)
      : pupil === 'dot' ? Math.hypot(look, b - centre) < Math.max(0.6, h * 0.2)
      : pupil === 'wide' ? Math.hypot(look, b - centre) < h * 0.62
      : pupil === 'ring' ? Math.abs(Math.hypot(look, b) - h * 0.5) < 0.45
      : false;
    if (hole) {
      // Two glints in a big pupil. That is all it takes to look like it is about to cry.
      const wet = pupil === 'wide' && (Math.hypot(look + h * 0.22, b - centre + h * 0.26) < h * 0.22 || Math.hypot(look - h * 0.2, b - centre - h * 0.24) < h * 0.12);
      return put(at, wet ? WHITE : INK, wet);
    }
    const heat = pupil === 'wide' ? 0.2 + d * 0.5 : 0.95 - d * 0.75;
    put(at, mix(colour, WHITE, Math.max(0, Math.round(heat * 10) / 10)), true);
  });
}

/** For every pixel: the closest light, and how strongly it reaches this far. */
function lightsNearby(size: number, kind: Uint8Array, colour: readonly string[]) {
  const strength = new Float32Array(size * size);
  const from: (string | undefined)[] = new Array(size * size);
  kind.forEach((what, at) => {
    if (what !== 2) return;
    const [x, y] = [at % size, Math.floor(at / size)];
    if (x < 1 || y < 1 || x >= size - 1 || y >= size - 1) return;
    // Only the edge of a light can be the closest part of it.
    if (kind[at - 1] === 2 && kind[at + 1] === 2 && kind[at - size] === 2 && kind[at + size] === 2) return;
    for (let dy = -REACH; dy <= REACH; dy++) {
      for (let dx = -REACH; dx <= REACH; dx++) {
        if (x + dx < 0 || y + dy < 0 || x + dx >= size || y + dy >= size) continue;
        const reach = 1 - Math.hypot(dx, dy) / REACH;
        const there = at + dx + dy * size;
        if (reach <= strength[there]!) continue;
        strength[there] = reach;
        from[there] = colour[at];
      }
    }
  });
  return { strength, colour: from };
}

/** How many steps the aura has before it starts again. */
export const AURA_FRAMES = 6;

/** Tongues of light that rise from the outline. Drawn behind the creature, one picture per frame. */
export function auraOf({ size, body }: Picture, colour: string, frame: number): (string | undefined)[] {
  const turn = (frame / AURA_FRAMES) * Math.PI * 2;
  const pixels = new Array<string | undefined>(size * size);
  for (let x = 0; x < size; x++) {
    // Each column flickers at its own moment, and the columns next to it nearly at the same one.
    const height = 9 + 7 * Math.sin(x * 0.31 + turn) + 5 * Math.sin(x * 0.83 - turn * 2) + 4 * Math.sin(x * 0.12 + 2 * turn);
    let below = Infinity;
    for (let y = size - 1; y >= 0; y--) {
      const lean = Math.round(Math.sin(y * 0.16 + turn) * 2);
      const column = Math.max(0, Math.min(size - 1, x + lean));
      below = body[y * size + column] ? 0 : below + 1;
      const side = Math.min(...[1, 2, 3, 4].map((d) => (body[y * size + Math.min(size - 1, x + d)] || body[y * size + Math.max(0, x - d)] ? d : 9)));
      const reach = Math.max(height > 0 ? 1 - below / height : 0, side < 9 ? 0.62 - side * 0.13 : 0);
      if (reach <= 0) continue;
      pixels[y * size + x] = (reach > 0.62 ? mix(colour, WHITE, 0.4) : colour) + (reach > 0.62 ? 'c8' : reach > 0.32 ? '8c' : '46');
    }
  }
  return pixels;
}
