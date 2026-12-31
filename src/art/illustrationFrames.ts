import type { SpeciesId } from '../core/types.ts';
import type { ActionPose, CreaturePose } from './creatureActions.ts';

/** Drawn frame sheet. Cells share the scale and 20px ground inset of the procedural battle portraits. */
export const ILLUSTRATED_SIZE = 308;
export const ILLUSTRATED_FOOT = 288;
export const ILLUSTRATED_FRAMES = ['rest', 'ready', 'strike', 'guard', 'recoil', 'step-left', 'step-right', 'passing', 'blink'] as const;
export type IllustrationPose = (typeof ILLUSTRATED_FRAMES)[number];
interface EyeRegion { x: number; y: number; width: number; height: number }
/** Single registry of illustrated species and the centre/span of their actual neutral eyes, in atlas pixels. */
const EYES = {
  lancelynx: { x: 117, y: 104, width: 76, height: 27 },
  thatchling: { x: 138, y: 172, width: 78, height: 28 },
  gableback: { x: 93, y: 200, width: 65, height: 23 },
  mansaurd: { x: 78, y: 103, width: 35, height: 19 },
  peatchick: { x: 139, y: 108, width: 119, height: 46 },
  compostrich: { x: 138, y: 81, width: 36, height: 21 },
  mulchiraptor: { x: 98, y: 70, width: 40, height: 24 },
  weirling: { x: 116, y: 69, width: 81, height: 28 },
  weirwolf: { x: 113, y: 97, width: 45, height: 24 },
  fenriver: { x: 107, y: 156, width: 65, height: 24 },
  wickit: { x: 94, y: 181, width: 46, height: 48 },
  lampyre: { x: 80, y: 135, width: 66, height: 24 },
  beamoth: { x: 92, y: 117, width: 51, height: 23 },
  tickadee: { x: 78, y: 109, width: 72, height: 36 },
  clockatoo: { x: 125, y: 113, width: 37, height: 34 },
  grandfeather: { x: 122, y: 114, width: 49, height: 23 },
  turnibble: { x: 144, y: 143, width: 70, height: 32 },
  harevest: { x: 147, y: 122, width: 32, height: 18 },
  jackalantern: { x: 132, y: 117, width: 57, height: 24 },
  canoodle: { x: 119, y: 87, width: 68, height: 34 },
  barkentine: { x: 105, y: 144, width: 70, height: 25 },
  dreadnoodle: { x: 94, y: 135, width: 50, height: 20 },
  hedgelock: { x: 91, y: 191, width: 35, height: 27 },
  portcupine: { x: 92, y: 177, width: 59, height: 23 },
  drawbristle: { x: 110, y: 165, width: 70, height: 27 },
  bobbinsect: { x: 104, y: 134, width: 65, height: 34 },
  arachknit: { x: 119, y: 126, width: 66, height: 31 },
  tarantuloom: { x: 128, y: 161, width: 63, height: 24 },
  doughmouse: { x: 118, y: 140, width: 68, height: 24 },
  bruinoche: { x: 125, y: 87, width: 46, height: 18 },
  ursourdough: { x: 93, y: 147, width: 58, height: 16 },
  scaredycrow: { x: 129, y: 103, width: 74, height: 39 },
  scarecrew: { x: 137, y: 96, width: 60, height: 22 },
  scarecrowd: { x: 141, y: 94, width: 57, height: 16 },
  beeswhacks: { x: 109, y: 126, width: 86, height: 40 },
  bumblaze: { x: 126, y: 132, width: 77, height: 27 },
  waxcalibur: { x: 123, y: 110, width: 39, height: 22 },
  paprigka: { x: 132, y: 146, width: 91, height: 28 },
  hamburner: { x: 125, y: 132, width: 75, height: 21 },
  swinferno: { x: 100, y: 155, width: 70, height: 24 },
  sparrocket: { x: 89, y: 100, width: 70, height: 29 },
  crackaw: { x: 126, y: 100, width: 81, height: 30 },
  peacrackatoa: { x: 140, y: 113, width: 40, height: 22 },
  stewt: { x: 146, y: 119, width: 88, height: 29 },
  axoladle: { x: 139, y: 101, width: 76, height: 24 },
  gourmander: { x: 130, y: 129, width: 96, height: 21 },
  apothecarp: { x: 83, y: 168, width: 90, height: 46 },
  barracurer: { x: 110, y: 189, width: 30, height: 17 },
  sturgeneral: { x: 134, y: 125, width: 29, height: 18 },
  shrimpoo: { x: 141, y: 150, width: 66, height: 36 },
  lobstyler: { x: 139, y: 126, width: 86, height: 31 },
  crabarossa: { x: 130, y: 127, width: 37, height: 23 },
  tadstool: { x: 109, y: 72, width: 135, height: 48 },
  croakabinet: { x: 141, y: 98, width: 133, height: 31 },
  toadthrone: { x: 121, y: 128, width: 112, height: 27 },
  drizzelly: { x: 132, y: 122, width: 73, height: 27 },
  umbrellyfish: { x: 139, y: 150, width: 78, height: 28 },
  tempestacle: { x: 145, y: 134, width: 52, height: 34 },
  tinkerrier: { x: 100, y: 137, width: 60, height: 24 },
  ironmongrel: { x: 94, y: 102, width: 36, height: 16 },
  cerburnace: { x: 148, y: 97, width: 180, height: 28 },
  kindlekid: { x: 103, y: 135, width: 54, height: 20 },
  cabrazier: { x: 109, y: 137, width: 33, height: 13 },
  ibexplosion: { x: 116, y: 103, width: 48, height: 13 },
  potmole: { x: 139, y: 124, width: 83, height: 37 },
  tarmole: { x: 115, y: 150, width: 30, height: 16 },
  moletorway: { x: 141, y: 94, width: 55, height: 18 },
  cathedracula: { x: 133, y: 108, width: 42, height: 13 },
  belfright: { x: 126, y: 143, width: 46, height: 17 },
  quetzel: { x: 128, y: 101, width: 51, height: 30 },
  quetzalcoat: { x: 129, y: 112, width: 32, height: 15 },
  dingbat: { x: 130, y: 222, width: 67, height: 28 },
  moosoleum: { x: 134, y: 104, width: 23, height: 11 },
  quetzalcoatlas: { x: 145, y: 104, width: 70, height: 17 },
  fawneral: { x: 126, y: 78, width: 53, height: 24 },
  cariburial: { x: 139, y: 101, width: 19, height: 10 },
  acorntant: { x: 111, y: 120, width: 77, height: 27 },
  recordadder: { x: 172, y: 119, width: 89, height: 32 },
  narwrench: { x: 106, y: 192, width: 32, height: 20 },
  ragnarook: { x: 142, y: 145, width: 22, height: 13 },
  crockodile: { x: 145, y: 80, width: 37, height: 25 },
  squirrency: { x: 141, y: 122, width: 42, height: 23 },
  jaguarnache: { x: 136, y: 115, width: 45, height: 22 },
  sootkit: { x: 107, y: 137, width: 24, height: 18 },
  manuskraken: { x: 138, y: 150, width: 94, height: 27 },
  owlmighty: { x: 140, y: 133, width: 58, height: 27 },
  dripphin: { x: 115, y: 137, width: 28, height: 26 },
  ballotross: { x: 137, y: 95, width: 25, height: 18 },
  balamocha: { x: 136, y: 123, width: 67, height: 22 },
  tollwether: { x: 88, y: 100, width: 26, height: 19 },
  kilnosaur: { x: 117, y: 79, width: 31, height: 16 },
  cerberest: { x: 111, y: 108, width: 44, height: 21 },
  claygator: { x: 150, y: 131, width: 80, height: 38 },
  leviatap: { x: 133, y: 114, width: 32, height: 19 },
  calamarchive: { x: 146, y: 155, width: 79, height: 34 },
  ocelatte: { x: 120, y: 122, width: 95, height: 43 },
  oboa: { x: 126, y: 116, width: 65, height: 18 },
  squidoodle: { x: 138, y: 161, width: 97, height: 46 },
  stoatosphere: { x: 118, y: 114, width: 28, height: 15 },
  owlmanac: { x: 141, y: 111, width: 88, height: 30 },
  itzamnesia: { x: 133, y: 129, width: 65, height: 29 },
  treasurrel: { x: 121, y: 116, width: 73, height: 21 },
  krakendelabra: { x: 146, y: 166, width: 75, height: 25 },
  owlphabet: { x: 127, y: 119, width: 103, height: 47 },
  symphython: { x: 143, y: 94, width: 67, height: 19 },
  fafnirvana: { x: 143, y: 135, width: 51, height: 24 },
  smokestoat: { x: 160, y: 105, width: 27, height: 16 },
} satisfies Partial<Record<SpeciesId, EyeRegion>>;

// Kept separate from the browser loader so the documentation exporter and tests can use the same coordinates.
export type IllustratedSpecies = keyof typeof EYES;
export const ILLUSTRATED_SPECIES = Object.keys(EYES) as IllustratedSpecies[];
export const isIllustratedSpecies = (species: SpeciesId): species is IllustratedSpecies =>
  Object.hasOwn(EYES, species);
export const illustrationPath = (species: SpeciesId): string | undefined =>
  isIllustratedSpecies(species) ? `src/art/illustrated/${species}.webp` : undefined;

/**
 * Every sheet has cells of the same size, so in there a mouse is as tall as a dragon. For almost everybody that is close enough.
 * A legend has to tower over the rest: this is how much taller it stands. Its sheet has twice the pixels, or you could count them.
 */
const LEGENDS: Partial<Record<SpeciesId, number>> = { ballotross: 1.85, krakendelabra: 2.25, itzamnesia: 2.25, cerberest: 2.3, fafnirvana: 2.55, ragnarook: 2.65 };
export const TOWERING = Object.keys(LEGENDS) as SpeciesId[];
export const growthOf = (species: SpeciesId): number => LEGENDS[species] ?? 1;
/** Width and height of one cell on the sheet of a species. */
export const cellSizeOf = (species: SpeciesId): number => (growthOf(species) > 1 ? 2 * ILLUSTRATED_SIZE : ILLUSTRATED_SIZE);

/** Room under the feet, in a cell and in every finished picture. feetOf() counts on it. */
const INSET = ILLUSTRATED_SIZE - ILLUSTRATED_FOOT;
export interface Framing {
  /** Width and height of the finished picture. */
  size: number;
  /** Where a whole cell goes on it, and how big. A legend's cell sticks out at the sides, where nothing is drawn. */
  left: number;
  top: number;
  span: number;
}
/** `detail` is pixels per unit of the drawing: 4 in a fight, 2 on a map. */
export function framingOf(species: SpeciesId, detail: number): Framing {
  const growth = growthOf(species), fine = detail / 4;
  const size = Math.round((ILLUSTRATED_FOOT * growth + INSET) * fine), span = ILLUSTRATED_SIZE * growth * fine;
  return { size, left: (size - span) / 2, top: size - INSET * fine - ILLUSTRATED_FOOT * growth * fine, span };
}

/** The eyes on the sheet, in cells of ILLUSTRATED_SIZE. */
export function illustratedEyeRegion(species: IllustratedSpecies, mirrored: boolean): EyeRegion {
  const eyes = EYES[species];
  return { ...eyes, x: mirrored ? ILLUSTRATED_SIZE - eyes.x : eyes.x };
}

/** The eyes on the finished picture of a fight. */
export function framedEyes(species: IllustratedSpecies, mirrored: boolean): EyeRegion {
  const { x, y, width, height } = illustratedEyeRegion(species, mirrored), { left, top } = framingOf(species, 4), growth = growthOf(species);
  return { x: left + x * growth, y: top + y * growth, width: width * growth, height: height * growth };
}

export function frameCell(pose: IllustrationPose, size = ILLUSTRATED_SIZE): { x: number; y: number; size: number } {
  const frame = ILLUSTRATED_FRAMES.indexOf(pose);
  return { x: frame % 3 * size, y: Math.floor(frame / 3) * size, size };
}

/**
 * Everybody at the size of a stamp, on one sheet that is part of the game itself. Menus and maps show a hundred of them at once and
 * can't wait for a hundred downloads. Tall ones first, in rows, like books on a shelf.
 */
export const STAMP_DETAIL = 2;
const SHELF = 11 * ILLUSTRATED_SIZE / 2;
export const STAMPS: { width: number; height: number; at: ReadonlyMap<SpeciesId, { x: number; y: number; size: number }> } = (() => {
  const at = new Map<SpeciesId, { x: number; y: number; size: number }>();
  let x = 0, y = 0, tall = 0;
  for (const { id, size } of ILLUSTRATED_SPECIES.map((id) => ({ id, size: framingOf(id, STAMP_DETAIL).size })).sort((a, b) => b.size - a.size)) {
    if (x + size > SHELF) [x, y, tall] = [0, y + tall, 0];
    at.set(id, { x, y, size });
    x += size;
    tall = Math.max(tall, size);
  }
  return { width: SHELF, height: y + tall, at };
})();

/** A continuous contact/passing/contact/passing cycle (swim strokes for water-bound creatures), neutral at the ends. */
export function illustratedWalkPose(progress: number, reverse = false, cycles = 1): CreaturePose {
  if (progress <= 0 || progress >= 1) return 'rest';
  const phase = Math.floor(progress * cycles * 4) % 4;
  if (phase % 2) return 'passing';
  return (phase === 0) !== reverse ? 'step-left' : 'step-right';
}

export function needsPassing(poses: readonly ActionPose[]): boolean {
  return poses.includes('step-left') || poses.includes('step-right');
}
