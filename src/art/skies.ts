import type { Sky } from '../data/map.ts';
import { hash, hills } from './colour.ts';
import { step } from './sculpt.ts';

/*
 * What is behind a fight: a big sky, mountains that get bluer the further away they are, and a meadow with the wind in it.
 * It is always late afternoon, whatever the clock says. Pim's ballad does the same, and for the same reason.
 *
 * Painted at a third of the screen's pixels and then blown up softly: a background that is less sharp than what stands in front of it
 * is how a camera says "look here".
 */

type Rgb = readonly [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;

interface Weather {
  /** From the top of the picture down to the horizon. */
  sky: readonly Rgb[];
  /** Clouds: in the light, and in the shade. */
  cloud: readonly [Rgb, Rgb];
  /** Mountains, from far to near. */
  ridges: readonly Rgb[];
  /** Meadow: in the sun, in the shade of a cloud, and close to you. */
  grass: readonly [Rgb, Rgb, Rgb];
  /** The light at the horizon and on the tips of the grass. */
  sun: Rgb;
  flowers: readonly Rgb[];
  /** Where somebody has stood before. */
  ground: Rgb;
}
const shades = (...hexes: string[]) => hexes.map(rgb);
const weather = (sky: string[], cloud: [string, string], ridges: string[], grass: [string, string, string], sun: string, flowers: string[], ground: string): Weather =>
  ({ sky: shades(...sky), cloud: [rgb(cloud[0]), rgb(cloud[1])], ridges: shades(...ridges), grass: [rgb(grass[0]), rgb(grass[1]), rgb(grass[2])], sun: rgb(sun), flowers: shades(...flowers), ground: rgb(ground) });

const WEATHER: Record<Sky, Weather> = {
  meadow: weather(['#3f86c9', '#69abdd', '#a5d3e6', '#f3e6c0', '#ffd9a0'], ['#fffaf0', '#b7b6d6'], ['#a9bfdc', '#8aabc4', '#6d9a94'], ['#9cc95a', '#5c9a58', '#3e7a48'], '#ffe9a8', ['#fff6d8', '#ffd75a', '#f08a8a', '#c9a6f0'], '#c8b06e'),
  gold: weather(['#4a86c0', '#84b5d6', '#c4dbd9', '#ffe2a8', '#ffc27a'], ['#fff5e0', '#c9b0c4'], ['#b9b8d0', '#a6a59c', '#a89a5e'], ['#efcb62', '#c79a42', '#96702f'], '#fff0b4', ['#ffe48a', '#e85a4a', '#fff6d8', '#5a86d0'], '#c79a5a'),
  jungle: weather(['#2f7fae', '#58b0c4', '#a4dcc8', '#fff0b8', '#ffd48a'], ['#fff8e6', '#9fc3c9'], ['#8fc0bd', '#5fa08c', '#3f7f5e'], ['#7fc058', '#3f8a4e', '#245c3c'], '#fff0a4', ['#ff8a5a', '#ffd75a', '#f06aa0', '#8af0d0'], '#b89a5e'),
  town: weather(['#4a4a94', '#8a68aa', '#d98a9c', '#ffb98a', '#ffd99a'], ['#ffe6d4', '#9a78a8'], ['#a583b0', '#7c6796', '#5b5178'], ['#8fae68', '#5c7f62', '#3f5f55'], '#ffd9a0', ['#fff0d0', '#ffc25a', '#d8a0e8', '#ff9a8a'], '#b09a7a'),
  heights: weather(['#3a70b8', '#7aa8da', '#bcd4e6', '#ffe0c8', '#ffc9a4'], ['#fff4ea', '#bfa9cc'], ['#a9b4dc', '#8a92bc', '#7c7f8e'], ['#d3b45c', '#a98648', '#7d5f3e'], '#ffe4b0', ['#e0609a', '#fff0d0', '#ff9a4a', '#a88af0'], '#b8905e'),
  falls: weather(['#3f8fb8', '#6fbad2', '#a9dcdc', '#e6f3dc', '#ffeec0'], ['#ffffff', '#a4c6d2'], ['#8fb8cc', '#62909a', '#4a6f66'], ['#8fc06a', '#4f8f68', '#2f6656'], '#fff4c4', ['#ffffff', '#8fd8f0', '#ffd75a', '#f0a0c0'], '#a09a86'),
  winter: weather(['#5f7fae', '#8fa9cc', '#c0cde0', '#ecdfe0', '#ffd9bd'], ['#f6f6fb', '#a9b2cc'], ['#b9c5dc', '#a0aec9', '#8793ae'], ['#eef3fa', '#c3d0e6', '#a3b3d0'], '#fff0dc', ['#ffffff', '#dbe6f5', '#c9d6ec', '#fff6e8'], '#b9c4d8'),
  night: weather(['#0c1436', '#1a2a5c', '#30508a', '#5a80aa', '#8fb0bc'], ['#8fa6cc', '#26356a'], ['#2c4470', '#213658', '#192a44'], ['#3a6a66', '#254a50', '#18303c'], '#bfe8e0', ['#8af0d8', '#c8f0ff', '#f0e8a0', '#8ab8ff'], '#6a6a5e'),
  // Legends bring their own: a sunrise that is meant for somebody else, the one day on which the shadow comes down the stairs, the light at the bottom of the water, an evening on the wrong side of the river, and the last afternoon there is.
  summit: weather(['#7a4aa8', '#c878b0', '#f4a890', '#ffd890', '#fff0c0'], ['#fff6dc', '#d8a0b8'], ['#c8a0c8', '#a87ca0', '#8a6470'], ['#e8c86a', '#b88a4a', '#80583a'], '#fff2b0', ['#ffffff', '#ffb3c4', '#ffd75a', '#ff8a9a'], '#c8a05a'),
  equinox: weather(['#0f3a5c', '#1f7a80', '#6fc09a', '#ffe08a', '#fff2c0'], ['#fff2d0', '#7ab0a8'], ['#7fc0a4', '#3f8a78', '#235f56'], ['#8fcf5a', '#3f8f56', '#1f5a44'], '#fff0a0', ['#ffd75a', '#7affc8', '#ff8a5a', '#fff6d8'], '#c8a868'),
  abyss: weather(['#020a1c', '#04203a', '#08485e', '#128090', '#5ad8d0'], ['#2a7a8c', '#06283e'], ['#0c4a5a', '#083a4c', '#062a3c'], ['#14808a', '#0a4a5c', '#052a3e'], '#9afff0', ['#7af0ff', '#c8fff4', '#ffe6a0', '#3ab8ff'], '#1c5a64'),
  styx: weather(['#120c2c', '#2c1c50', '#5a3470', '#b05a6a', '#ffae70'], ['#7a5a90', '#241a40'], ['#4a3a6c', '#372b54', '#251e3c'], ['#7a7496', '#565078', '#363252'], '#ffc890', ['#ffffff', '#ffd9a0', '#c8b8ff', '#ff9a6a'], '#6a6078'),
  eclipse: weather(['#08040f', '#24081e', '#5a1226', '#b8321e', '#ff8a3a'], ['#7a2430', '#1c0a1c'], ['#4a1628', '#341020', '#200a18'], ['#6a2a2c', '#3c1624', '#1c0a18'], '#ffb060', ['#ff6a3a', '#ffd08a', '#c83a3a', '#8a5ac8'], '#4a2c34'),
};

const between = (a: Rgb, b: Rgb, share: number): Rgb => [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share, a[2] + (b[2] - a[2]) * share];
/** Slow noise with a bit of quick noise on top, from -0.5 to 0.5. */
const rough = (x: number, y: number, size: number, salt: number): number => hills(x, y, size, salt) * 0.6 + hills(x, y, size / 2.7, salt + 1) * 0.28 + hills(x, y, size / 6, salt + 2) * 0.12 - 0.5;

export interface Painting {
  width: number;
  height: number;
  pixels: Uint8ClampedArray<ArrayBuffer>;
}

/** How far down the picture the sky ends. */
export const HORIZON = 0.26;

/** The sky, and everything in front of it. They are two pictures, so that clouds can pass behind the mountains. */
export function paintScene(width: number, height: number, scenery: Sky): { sky: Painting; land: Painting } {
  const { sky, ridges, grass, sun, flowers } = WEATHER[scenery];
  const horizon = Math.round(height * HORIZON);
  const above = new Uint8ClampedArray(width * height * 4);
  const pixels = new Uint8ClampedArray(width * height * 4);
  /** No sun, or not the usual one. */
  const night = scenery === 'night' || scenery === 'abyss' || scenery === 'styx' || scenery === 'eclipse';
  /** Everything is measured against this, so a phone and a wide screen show the same valley. */
  const unit = Math.min(width, height * 1.4) / 260;
  const heart = { x: width * 0.72, y: horizon * (scenery === 'eclipse' ? 0.5 : night ? 0.3 : 0.86) };
  const crest = ridges.map((_, i) => Float32Array.from({ length: width }, (_, x) => {
    const u = x / unit + i * 173;
    const peak = i === 0 ? 40 : i === 1 ? 24 : 12;
    // The furthest range is all peaks, the closest one all hills.
    const sharp = 1 - Math.abs(hills(u, 5, 46 + i * 18, 31 + i) * 2 - 1);
    const hill = sharp * peak + rough(u, 9, 30, 40 + i) * peak * 0.5;
    return horizon - hill * unit * (night ? 0.9 : 1) + i * 5 * unit;
  }));
  /** Where the meadow begins: a few rolling hills in front of the mountains. */
  const brow = Float32Array.from({ length: width }, (_, x) => horizon + (4 + Math.sin(x / unit / 41 + 1) * 4 + Math.sin(x / unit / 17) * 1.4) * unit);

  const set = (into: Uint8ClampedArray, x: number, y: number, [r, g, b]: Rgb, alpha = 255) => into.set([r, g, b, alpha], (y * width + x) * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [u, v] = [x / unit, y / unit];
      /** How much of this pixel is meadow already. A hill with a jagged edge looks like a staircase. */
      const meadow = Math.min(1, y + 1 - brow[x]!);
      if (meadow < 1) {
        const band = Math.max(0, Math.min(sky.length - 1.001, (y / horizon) ** 1.15 * (sky.length - 1) + rough(u, v * 4, 90, 3) * 0.35));
        let colour = between(sky[Math.floor(band)]!, sky[Math.floor(band) + 1]!, band % 1);
        const far = Math.hypot(x - heart.x, (y - heart.y) * 1.1) / unit;
        if (night) {
          if (hash(x, y, 8) > 0.9972 && y < horizon * 0.8) colour = between(colour, [255, 250, 230], 0.5 + hash(x, y, 9) * 0.5);
          if (scenery === 'eclipse') colour = eclipsed(colour, far, x - heart.x, y - heart.y);
          else if (far < 13) colour = between(colour, [240, 246, 236], step(13, 11.6, far) * (0.95 - 0.22 * step(0.52, 0.66, hills(u, v, 5, 12))));
          colour = between(colour, scenery === 'eclipse' ? sun : [190, 220, 240], (scenery === 'eclipse' ? (far < 15 ? 0 : 0.42) : 0.5) * step(70, 10, far));
        } else colour = between(colour, sun, 0.9 * step(80, 0, far) + (far < 12 ? 0.1 : 0));
        set(above, x, y, colour);

        let stands = 0;
        ridges.forEach((ridge, i) => {
          if (i === 2 && scenery === 'jungle') {
            const stone = temple(u - (width / unit) * 0.3, (horizon - y) / unit + 6, ridge, sun);
            if (stone) [colour, stands] = [between(stone, sky[sky.length - 1]!, 0.22), 1];
          }
          const depth = y - crest[i]![x]!;
          if (depth < -0.5) return;
          if (i === 1 && scenery === 'falls') {
            const water = cascade(u - (width / unit) * 0.34, depth / unit, v);
            if (water > 0) [colour, stands] = [between(between(ridge, sun, 0.2), [250, 255, 255], water), 1];
            if (water > 0) return;
          }
          // Snow or light on the side of the sun, haze in the valleys.
          const slope = crest[i]![Math.min(width - 1, x + 2)]! - crest[i]![Math.max(0, x - 2)]!;
          const lit = i < 2 ? step(-1, 3, slope + rough(u, v, 9, 60 + i) * 6) * step(34, 0, depth / unit) : 0.25 * hills(u, v, 7, 70);
          const face = between(between(ridge, sun, lit * 0.42), sky[sky.length - 1]!, 0.5 * step(0, 34, depth / unit) * (i === 2 ? 0.4 : 1));
          const share = Math.min(1, depth + 0.5);
          colour = stands === 0 ? face : between(colour, face, share);
          stands = Math.max(stands, share);
        });
        if (stands > 0) set(pixels, x, y, colour, stands * 255);
      }
      if (meadow > 0) {
        // The meadow comes closer from the horizon down: small and pale back there, big strokes at your feet.
        const near = Math.max(0, (y - brow[x]!) / (height - horizon));
        const size = 3 + near * 26;
        const shade = step(0.44, 0.6, hills(u + v * 2, v * (3.4 - near * 2), 60, 80));
        let colour = between(grass[0], grass[1], shade * 0.85);
        colour = between(colour, grass[2], step(0.25, 1, near) * 0.75);
        // Too far away to see single blades. Drawn anyway, they would only be noise.
        const seen = step(0.02, 0.22, near);
        const blade = seen * (hills(u * 7 + v * 1.6, v * 0.9, size * 0.36, 82) - 0.5 + (hills(u * 16 + v * 4, v * 2.2, size * 0.36, 84) - 0.5) * 0.7);
        colour = blade > 0 ? between(colour, sun, blade * 0.62 * (1 - shade * 0.5)) : between(colour, grass[2], -blade * 0.95);
        // The first metres behind the edge of a hill catch all of the light.
        colour = between(colour, sun, 0.55 * step(5, 0, (y - brow[x]!) / unit) * (1 - shade * 0.6));
        const at = (y * width + x) * 4;
        if (meadow < 1 && pixels[at + 3]! > 0) colour = between([pixels[at]!, pixels[at + 1]!, pixels[at + 2]!], colour, meadow);
        set(pixels, x, y, colour);
      }
    }
  }
  sprinkle({ width, height, pixels }, brow, flowers, unit);
  return { sky: { width, height, pixels: above }, land: { width, height, pixels } };
}

/** A black sun. What burns around it is wider in some places than in others. */
function eclipsed(sky: Rgb, far: number, dx: number, dy: number): Rgb {
  if (far < 14) return [6, 4, 10];
  const angle = Math.atan2(dy, dx);
  const reach = 19 + 9 * hills(Math.cos(angle) * 12 + 20, Math.sin(angle) * 12 + 20, 5, 141);
  return between(sky, far < 15.4 ? [255, 244, 214] : [255, 120, 50], 0.95 * step(reach, 14.6, far));
}

/** Where somebody has stood before: a worn patch with a ragged edge. */
export function paintPatch(width: number, height: number, scenery: Sky): Painting {
  const { ground, grass, sun } = WEATHER[scenery];
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const d = Math.hypot(x / width - 0.5, y / height - 0.5) * 2.3 + rough(x, y * 3, 34, 88) * 0.35;
      if (d >= 1) continue;
      const light = 0.16 + (hills(x, y * 3, 11, 89) - 0.5) * 0.4;
      const [r, g, b] = d > 0.8 ? between(ground, grass[2], 0.35) : between(ground, sun, Math.max(0, light));
      pixels.set([r, g, b, 225 * step(1, 0.84, d)], (y * width + x) * 4);
    }
  }
  return { width, height, pixels };
}

/** A step pyramid far away: broad, low steps, a stairway up the middle, and a small house on top. `up` is measured from its foot. */
/** The way you have come down, and how much further it goes. How white it is, 0 to 1. */
function cascade(x: number, down: number, v: number): number {
  const ledge = Math.floor(down / 7);
  const middle = Math.sin(ledge * 2.1) * 2.4;
  const wide = 3 + ledge * 0.55;
  const off = Math.abs(x - middle);
  if (off > wide) return 0;
  const strand = 0.55 + hills(x * 6, v * 0.8, 5, 131) * 0.45;
  return (down % 7 < 1.2 ? 1 : strand) * step(wide, wide - 0.8, off);
}

function temple(x: number, up: number, ridge: Rgb, sun: Rgb): Rgb | undefined {
  const [steps, tall, deep] = [7, 4.4, 5.2];
  const off = Math.abs(x);
  const house = up - steps * tall;
  const tier = Math.floor(up / tall);
  if (up < 0 || house > 7.5 || off > (house >= 0 ? (house > 5.5 ? 8 : 6.5) : (steps - tier) * deep + 6)) return undefined;
  const stone = between(between(ridge, sun, 0.42), [120, 110, 120], 0.25);
  if (house >= 0) return house < 4.6 && Math.abs(off - 2.6) < 1.1 ? between(stone, [30, 50, 70], 0.7) : between(stone, sun, house > 5.5 ? 0.45 : x > 0 ? 0.3 : 0.1);
  // Every step catches the light on its edge and keeps the shade underneath. The sun is on the right.
  const rise = (up % tall) / tall;
  if (off < 4.4) return between(stone, sun, 0.4 + 0.25 * step(0.35, 0.65, (up * 1.5) % 1) - (off > 3.4 ? 0.35 : 0));
  const mossy = step(0.56, 0.7, hills(x, up * 2, 9, 77));
  return between(between(stone, sun, step(0.7, 0.95, rise) * 0.5 + (x > 0 ? 0.12 : -0.08)), ridge, 0.3 * (1 - rise) + mossy * 0.6);
}

/** Flowers, in patches, because that is how they grow. */
function sprinkle({ width, height, pixels }: Painting, brow: Float32Array, flowers: readonly Rgb[], unit: number): void {
  for (let i = 0; i < 900; i++) {
    const x = Math.floor(hash(i, 1, 95) * width);
    const near = hash(i, 2, 95) ** 1.4;
    const y = Math.floor(brow[x]! + 4 * unit + near * (height - brow[x]! - 6 * unit));
    if (hills(x / unit, (y / unit) * 2, 34, 96) < 0.56) continue;
    const colour = flowers[Math.floor(hills(x / unit, y / unit, 50, 97) * 1.6 * flowers.length) % flowers.length]!;
    const r = (0.35 + near * 1.15) * unit * 0.8;
    for (let dy = -Math.ceil(r); dy <= r; dy++) {
      for (let dx = -Math.ceil(r); dx <= r; dx++) {
        const share = Math.max(0, Math.min(1, r - Math.hypot(dx, dy) + 0.5)) * (dy > 0 ? 0.72 : 0.95);
        if (share <= 0 || x + dx < 0 || y + dy < 0 || x + dx >= width || y + dy >= height) continue;
        const at = ((y + dy) * width + x + dx) * 4;
        for (let c = 0; c < 3; c++) pixels[at + c] = pixels[at + c]! * (1 - share) + colour[c]! * share;
      }
    }
  }
}

/** One of those towers of cloud that only exist in August. `seed` changes its shape. */
export function paintCloud(seed: number, scenery: Sky, width: number, height: number): Painting {
  const [light, shade] = WEATHER[scenery].cloud;
  const pixels = new Uint8ClampedArray(width * height * 4);
  // A flat bottom, and heaps on top of heaps that get smaller towards the sides.
  const puffs = Array.from({ length: 26 }, (_, i) => {
    const along = (hash(i, seed, 101) - 0.5) * 1.5;
    const tall = Math.max(0.1, 1 - Math.abs(along) * 1.25) * (0.65 + hash(seed, 3, 102) * 0.35);
    const up = hash(i, seed, 103) ** 0.8 * tall;
    return { x: width * (0.5 + along * 0.5), y: height * (0.86 - up * 0.66), r: height * (0.1 + 0.15 * (1 - up) * tall + hash(i, seed, 104) * 0.07) };
  });
  /** How deep inside the cloud a point is. */
  const depth = (x: number, y: number) => {
    let most = -1;
    for (const { x: cx, y: cy, r } of puffs) most = Math.max(most, 1 - Math.hypot(x - cx, y - cy) / r);
    return most + rough(x, y, height * 0.17, 110 + seed) * 0.55;
  };
  for (let y = 0; y < height; y++) {
    const floor = step(height * 0.94, height * 0.8, y + rough(y, seed, 9, 120));
    for (let x = 0; x < width; x++) {
      const d = depth(x, y) - (1 - floor) * 0.9;
      const alpha = step(0, 0.2, d);
      if (alpha <= 0) continue;
      // Lit from the upper right, where the sun is. The further down, the more it is in its own shade.
      const facing = d - depth(x + height * 0.05, y - height * 0.06);
      const lit = Math.max(0, Math.min(1, step(-0.12, 0.2, facing) * 0.75 + 0.42 * (1 - y / height)));
      const colour = between(shade, light, lit);
      const at = (y * width + x) * 4;
      pixels[at] = colour[0];
      pixels[at + 1] = colour[1];
      pixels[at + 2] = colour[2];
      pixels[at + 3] = alpha * 245;
    }
  }
  return { width, height, pixels };
}
