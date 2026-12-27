import type { SpeciesId } from '../core/types.ts';
import type { Sculpture } from './sculpt.ts';

/** A living illustration, not a hop. The family tells the picture which flexible part catches the breeze. */
export type MotionKind = 'tail' | 'wings' | 'foliage' | 'water' | 'weighted' | 'breath';
const kinds: Partial<Record<MotionKind, readonly SpeciesId[]>> = {
  tail: ['lancelynx', 'sootkit', 'smokestoat', 'stoatosphere', 'doughmouse', 'bruinoche', 'ursourdough', 'tinkerrier', 'ironmongrel', 'cerburnace', 'weirling', 'weirwolf', 'fenriver', 'ocelatte', 'jaguarnache', 'balamocha', 'turnibble', 'harevest', 'jackalantern', 'acorntant', 'squirrency', 'treasurrel'],
  wings: ['lampyre', 'beamoth', 'beeswhacks', 'bumblaze', 'waxcalibur', 'sparrocket', 'crackaw', 'peacrackatoa', 'tickadee', 'clockatoo', 'grandfeather', 'dingbat', 'belfright', 'cathedracula', 'owlphabet', 'owlmanac', 'owlmighty', 'ballotross', 'quetzel', 'quetzalcoat', 'quetzalcoatlas', 'ragnarook'],
  foliage: ['peatchick', 'compostrich', 'mulchiraptor', 'thatchling', 'gableback', 'scaredycrow', 'scarecrew', 'scarecrowd', 'fawneral', 'cariburial', 'moosoleum', 'tadstool', 'croakabinet', 'toadthrone'],
  water: ['canoodle', 'barkentine', 'dreadnoodle', 'stewt', 'axoladle', 'gourmander', 'apothecarp', 'barracurer', 'sturgeneral', 'shrimpoo', 'lobstyler', 'crabarossa', 'drizzelly', 'umbrellyfish', 'tempestacle', 'squidoodle', 'calamarchive', 'manuskraken', 'dripphin', 'narwrench', 'leviatap', 'krakendelabra'],
  weighted: ['mansaurd', 'potmole', 'tarmole', 'moletorway', 'hedgelock', 'portcupine', 'drawbristle', 'claygator', 'crockodile', 'kilnosaur', 'ibexplosion', 'cerberest', 'fafnirvana', 'itzamnesia'],
};
const bySpecies = new Map<SpeciesId, MotionKind>(Object.entries(kinds).flatMap(([kind, ids]) => ids.map((id) => [id, kind as MotionKind] as const)));
export const motionKind = (species: SpeciesId): MotionKind => bySpecies.get(species) ?? 'breath';

/** Five extremes/passing poses plus a single closed-lid drawing. */
export const MOTION_POSES = [-1, -0.5, 0, 0.5, 1] as const;
export const STILL_FRAME = 2;
export const BLINK_FRAME = 5;
export const canBlink = (sculpture: Sculpture): boolean => sculpture.parts.some((part) => 'glare' in part && part.glare.pupil !== 'none' && part.glare.pupil !== 'ring' && !part.glare.trail);
const period: Record<MotionKind, number> = { tail: 1500, wings: 1750, foliage: 2450, water: 2100, weighted: 3600, breath: 2600 };
const clamp = (n: number): number => Math.max(0, Math.min(1, n));
const smooth = (n: number): number => { const t = clamp(n); return t * t * (3 - 2 * t); };
/** A stable stagger keeps neighbours, and two sides of a battle, from blinking in unison. */
export function motionSeed(species: SpeciesId, salt = 0): number {
  let value = salt + 17;
  for (const char of species) value = (Math.imul(value, 31) + char.charCodeAt(0)) >>> 0;
  return (value % 997) / 997;
}
export function creatureFrame(now: number, kind: MotionKind, seed: number, blinking: boolean, reducedMotion: boolean): number {
  if (reducedMotion) return STILL_FRAME;
  const interval = 3400 + seed * 2200;
  if (blinking && ((now + seed * interval) % interval + interval) % interval < 125) return BLINK_FRAME;
  const angle = (now / period[kind] + seed) * Math.PI * 2;
  return Math.round(2 + 2 * Math.sin(angle));
}

/** Horizontal motion in image fractions. The base and the border remain fixed; props move with their markings. */
export function motionOffset(kind: MotionKind, x: number, y: number, foot: number, amount: number): number {
  const high = clamp(1 - y / foot);
  const planted = smooth((high - 0.15) / 0.42);
  const margin = smooth(Math.min(x, 1 - x) / 0.12);
  let bend: number;
  switch (kind) {
    case 'tail': bend = 0.038 * smooth((x - 0.47) / 0.36) * (0.45 + high * 0.55) + 0.006 * high; break;
    case 'wings': bend = (x - 0.5) * 0.10 * (0.35 + high * 0.65); break;
    case 'foliage': bend = 0.043 * high * high; break;
    case 'water': bend = 0.026 * Math.sin(high * Math.PI * 1.65) * (0.5 + Math.abs(x - 0.5)); break;
    case 'weighted': bend = 0.010 * high; break;
    case 'breath': bend = (x - 0.5) * 0.029 * high; break;
  }
  return amount * bend * planted * margin;
}

/**
 * Deform the finished painting, not the sculpture. A bounded, horizontal inverse warp is much cheaper than repainting
 * layers every frame; it cannot move the planted feet or expand the texture. Premultiplied interpolation avoids dark halos.
 */
export function livingFrame(pixels: Uint8ClampedArray<ArrayBuffer>, size: number, foot: number, kind: MotionKind, amount: number, mirrored = false): Uint8ClampedArray<ArrayBuffer> {
  if (amount === 0) return pixels;
  const output = new Uint8ClampedArray(pixels.length);
  for (let y = 0; y < size; y++) {
    if (y / size >= foot * 0.85) {
      output.set(pixels.subarray(y * size * 4, (y + 1) * size * 4), y * size * 4);
      continue;
    }
    const shift = (at: number) => motionOffset(kind, mirrored ? 1 - at : at, y / size, foot, amount) * (mirrored ? -1 : 1);
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      // Two inverse iterations keep the narrow features close to their intended position.
      const source = Math.max(0, Math.min(size - 1, (u - shift(u - shift(u))) * size - 0.5));
      const left = Math.floor(source), right = Math.min(size - 1, left + 1), f = source - left;
      const a = (y * size + left) * 4, b = (y * size + right) * 4, at = (y * size + x) * 4;
      const wa = pixels[a + 3]! * (1 - f), wb = pixels[b + 3]! * f, alpha = wa + wb;
      output[at + 3] = alpha;
      if (alpha > 0) for (let c = 0; c < 3; c++) output[at + c] = (pixels[a + c]! * wa + pixels[b + c]! * wb) / alpha;
    }
  }
  return output;
}
