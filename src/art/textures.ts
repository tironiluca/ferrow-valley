import type Phaser from 'phaser';
import type { Grade } from '../core/gifts.ts';
import type { View } from '../core/projection.ts';
import type { ItemId, SpeciesId } from '../core/types.ts';
import { editionOf, seasonOf, tilesOf, type Flags, type MapId, type Season, type Sky } from '../data/map.ts';
import { BATTLERS } from './battlers.ts';
import { BUILDINGS, rockModel, ROCKS, wheel, type Building, type Open } from './buildings.ts';
import type { Facing, PersonId } from './cast.ts';
import { hash, hills } from './colour.ts';
import { BLINK_FRAME, canBlink, livingFrame, MOTION_POSES, motionKind } from './creatureMotion.ts';
import { actionPicture, type ActionPose } from './creatureActions.ts';
import { BUSHES, draw, PROPS, SCROLLS, snowed, TREES, type Drawing, type Prop, type Tuft } from './figures.ts';
import { good } from './goods.ts';
import { paintOmen, type Omen } from './omens.ts';
import { hasIllustration, illustrationCanvas, illustrationEyes, illustrationPicture, isSharp, loadIllustration } from './illustrations.ts';
import { bust, cat, catBust, SHEET, standing, type CatPose, type Pose } from './folk.ts';
import { landOf } from './land.ts';
import { SPRING, tiltLand } from './ledges.ts';
import { OXBOUGH, OXBOUGH_ASLEEP } from './oxbough.ts';
import { AURA_FRAMES, AURA_ROOM, AURA_SCALE, auraOf, DETAIL, eyesOf, INK, PAD, render, type Picture } from './sculpt.ts';
import { paintCloud, paintPatch, paintScene } from './skies.ts';
import { CLUMP, FRINGE, FULL, GRASS_FINER, paintGrass } from './grass.ts';
import { paintLand, type Plane } from './terrain.ts';
import { ART, shoot, type Shot } from './voxels.ts';

/** One colour per pixel, or nothing. Slow, and good enough for small things. */
function paint(width: number, height: number, colour: (x: number, y: number) => string | undefined): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const fill = colour(x, y);
      if (!fill) continue;
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return canvas;
}

function develop({ width, height, pixels }: { width: number; height: number; pixels: ArrayBufferView }): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer as ArrayBuffer), width, height), 0, 0);
  return canvas;
}

/** Drawn when somebody first needs it, and kept. Everything on the map goes through here, so a typo cannot silently show an empty sprite. */
function once(scene: Phaser.Scene, key: string, make: () => Drawing): string {
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, develop(make()));
  return key;
}

/** Whoever is alive is painted, four times as fine as the ground they stand on. That is how you find them. */
const FINER = 4;
/** For setScale() and setOrigin(). */
export const PAINTED = { scale: 1 / (ART * FINER), feet: SHEET.feet / SHEET.height };
/** The same for grass. */
export const GROWN = { scale: 1 / (ART * GRASS_FINER), feet: CLUMP.foot / CLUMP.height };
/** A portrait has twice as many units as somebody on a map has pixels. */
const STAMP = 2;

export const look = {
  person: (scene: Phaser.Scene, who: PersonId, facing: Facing, { stride = 0, blink = false, talking = false }: Pose = {}) =>
    hang(scene, `person/${who}/${facing}/${stride}/${blink ? 'blink' : ''}${talking ? 'talk' : ''}`, () => standing(who, facing, { stride, blink, talking }, FINER)),
  cat: (scene: Phaser.Scene, pose: CatPose, tail: number, blink: boolean) => hang(scene, `cat/${pose}/${tail}/${blink}`, () => cat(pose, tail, blink, FINER)),
  creature: (scene: Phaser.Scene, species: SpeciesId) => hang(scene, `creature/${species}`, () => stamp(species)),
  prop: (scene: Phaser.Scene, name: Prop, snowy = false) => once(scene, `prop/${name}${snowy ? '/snow' : ''}`, () => draw(snowy ? snowed(PROPS[name]) : PROPS[name])),
  item: (scene: Phaser.Scene, item: ItemId) => hang(scene, `item/${item}`, () => itemPicture(item)),
  omen: (scene: Phaser.Scene, omen: Omen) => hang(scene, `omen/${omen.shape}/${omen.sign}`, () => paintOmen(omen)),
  scroll: (scene: Phaser.Scene, name: keyof typeof SCROLLS) => once(scene, `scroll/${name}`, () => draw(SCROLLS[name])),
  tree: (scene: Phaser.Scene, variant: number) => once(scene, `tree/${variant}`, () => draw(TREES[variant]!)),
  bush: (scene: Phaser.Scene, variant: number, snowy = false) => once(scene, `bush/${variant}${snowy ? '/snow' : ''}`, () => draw(snowy ? snowed(BUSHES[variant]!) : BUSHES[variant]!)),
  /** One sheet for each kind and season. The frames are numbered, see tuftsAt(). */
  grass: (scene: Phaser.Scene, kind: Tuft, season: Season) => {
    const key = hang(scene, `grass/${kind}/${season}`, () => paintGrass(kind, season));
    const sheet = scene.textures.get(key);
    const [wide, high] = [CLUMP.width * GRASS_FINER, CLUMP.height * GRASS_FINER];
    if (!sheet.has('0')) for (let i = 0; i < FULL + FRINGE; i++) sheet.add(String(i), 0, i * wide, 0, wide, high);
    return key;
  },
  oxbough: (scene: Phaser.Scene, asleep: boolean) =>
    hang(scene, `oxbough/${asleep ? 'asleep' : 'awake'}`, () => {
      const { size, pixels } = render(asleep ? OXBOUGH_ASLEEP : OXBOUGH, false, DETAIL);
      return print(size, size, pixels);
    }),
};

const anchors = new Map<string, Shot['anchor']>();
function model(scene: Phaser.Scene, key: string, make: () => Shot) {
  once(scene, key, () => {
    const shot = make();
    anchors.set(key, shot.anchor);
    return shot;
  });
  return { key, anchor: anchors.get(key)! };
}
export const building = (scene: Phaser.Scene, name: Building, view: View, snowy = false) => model(scene, `building/${view}/${name}${snowy ? '/snow' : ''}`, () => shoot(BUILDINGS[name], view, snowy));
export function rock(scene: Phaser.Scene, view: View, luck: number, open: Open, snowy = false) {
  const variant = Math.floor(luck * ROCKS);
  return model(scene, `rock/${view}/${variant}/${Object.values(open).map(Number).join('')}${snowy ? '/snow' : ''}`, () => shoot(rockModel(variant, open), view, snowy));
}

/** The mill wheel, a few degrees further each time. */
export function wheelAt(scene: Phaser.Scene, view: View, frame: number, snowy = false) {
  return model(scene, `wheel/${view}/${frame}${snowy ? '/snow' : ''}`, () => shoot(wheel(frame), view, snowy));
}

/** The ground of a map is one big picture. Three of them are kept: where you are, where you came from, and one for luck. */
const grounds = new Map<string, Plane>();
/** `rise` is how much of the picture is above the northern corner of the map. */
export function ground(scene: Phaser.Scene, map: MapId, view: View, flags: Flags): { key: string; plane: Plane; rise: number } {
  const key = `ground/${view}/${map}/${editionOf(map, flags)}/${seasonOf(map, flags)}`;
  const land = landOf(map, view, flags);
  const plane = grounds.get(key) ?? paintLand(land, view);
  grounds.delete(key);
  grounds.set(key, plane);
  once(scene, key, () => (view === 'iso' ? tiltLand(plane, land) : { ...plane, pixels: plane.pixels.slice() }));
  for (const old of [...grounds.keys()].slice(0, -3)) {
    grounds.delete(old);
    scene.textures.remove(old);
  }
  return { key, plane, rise: view === 'iso' && tilesOf(map, flags)[0]!.includes('|') ? SPRING : 0 };
}

/** Water running down a wall that faces south-west, in as many pictures as it takes to get back to the first. */
export const FLOW = 16;
export function flow(scene: Phaser.Scene, wide: number, high: number): string {
  const key = `flow/${wide}/${high}`;
  if (scene.textures.exists(key)) return key;
  const [width, height] = [wide, high + wide / 2];
  const pixels = new Uint8ClampedArray(width * FLOW * height * 4).fill(255);
  for (let frame = 0; frame < FLOW; frame++) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const from = y - Math.floor(x / 2);
        const seen = from >= 3 && from < high - 6;
        pixels[(y * width * FLOW + frame * width + x) * 4 + 3] = seen ? strandAt(x % 64, (from - frame * (64 / FLOW) + 64) % 64) : 0;
      }
    }
  }
  const texture = scene.textures.addCanvas(key, print(width * FLOW, height, pixels))!;
  for (let frame = 0; frame < FLOW; frame++) texture.add(frame, 0, frame * width, 0, width, height);
  return key;
}
/** Strands of falling water, 64 by 64. The bottom fits on the top, so it can run for ever. */
function strandAt(x: number, y: number): number {
  const strand = Math.floor(x / 2 + hash(x >> 3, 1, 131));
  const from = (y + hash(strand, 2, 131) * 64) % 64;
  const long = 14 + hash(strand, 3, 131) * 30;
  return hash(strand, 4, 131) > 0.62 || from > long ? 0 : 150 * Math.sin((from / long) * Math.PI);
}

/** A piece of forest floor that can be laid next to itself, for everything past the edge of the map. */
export function forestFloor(scene: Phaser.Scene, season: Season): string {
  const size = { x: 16, y: 8 };
  const snowy = season === 'winter';
  return once(scene, `woods/${snowy}`, () => paintLand({ size, material: () => 'woods', shades: [], things: [], trees: [], flowers: () => false, snowy }, 'topdown'));
}

export const texture = { shadow: 'shadow', bigShadow: 'bigShadow', glint: 'glint', puff: 'puff', leaf: 'leaf', petal: 'petal', glow: 'glow', gust: 'gust', shade: 'shade', sun: 'sun', cascade: 'cascade', star: 'star', drop: 'drop', ring: 'ring', bank: 'bank' };

type Rgba = Uint8ClampedArray<ArrayBuffer>;
function print(width: number, height: number, pixels: Rgba): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')!.putImageData(new ImageData(pixels, width, height), 0, 0);
  return canvas;
}

/** Paintings may be stretched without turning into little squares. Pixels may not, and that is what the game does with everything else. */
function hang(scene: Phaser.Scene, key: string, make: () => HTMLCanvasElement): string {
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, make())!.setFilter(LINEAR);
  return key;
}
const LINEAR = 0;

/** The last few portraits. A fight, the evolution and the info page all want the same ones, but a hundred of them would fill a phone. */
const finished = new Map<string, { picture: Picture; canvas: HTMLCanvasElement; sharp: boolean }>();
const KEPT = 16;
function finish(species: SpeciesId, mirrored: boolean) {
  const key = `${species}/${mirrored}`;
  let found = finished.get(key);
  // An enlarged stamp only counts until the real thing is here.
  if (!found || (!found.sharp && isSharp(species))) {
    const sharp = !hasIllustration(species) || isSharp(species);
    const illustrated = illustrationCanvas(species, 'rest', mirrored, DETAIL);
    const picture = illustrated ? illustrationPicture(illustrated) : render(BATTLERS[species], mirrored);
    found = { picture, canvas: illustrated ?? print(picture.size, picture.size, picture.pixels), sharp };
  }
  finished.delete(key);
  finished.set(key, found);
  for (const old of [...finished.keys()].slice(0, -KEPT)) finished.delete(old);
  return found;
}

export const portrait = (species: SpeciesId, mirrored = false): HTMLCanvasElement => finish(species, mirrored).canvas;

/** For a page, which is opened at once and doesn't wait: what there is now, and the finished painting as soon as it arrives. */
export function pagePortrait(species: SpeciesId): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const hangUp = () => {
    const { canvas: painting } = finish(species, false);
    [canvas.width, canvas.height] = [painting.width, painting.height];
    canvas.getContext('2d')!.drawImage(painting, 0, 0);
  };
  hangUp();
  if (hasIllustration(species) && !isSharp(species)) void loadIllustration(species).then(() => { if (isSharp(species)) hangUp(); });
  return canvas;
}

/** For the Roll of Honour, which shows a hundred of them at the size of a stamp. */
const stamps = new Map<SpeciesId, HTMLCanvasElement>();
export function stamp(species: SpeciesId): HTMLCanvasElement {
  let found = stamps.get(species);
  if (!found) {
    found = illustrationCanvas(species, 'rest', false, STAMP);
    if (!found) {
      const { size, pixels } = render(BATTLERS[species], false, STAMP);
      found = print(size, size, pixels);
    }
    stamps.set(species, found);
  }
  return found;
}

/** Head and shoulders, for the box in which somebody is talking. Open mouth and closed eyes are pictures of their own. */
export interface Face {
  quiet: HTMLCanvasElement;
  talking?: HTMLCanvasElement;
  blink?: HTMLCanvasElement;
}
const FACE_DETAIL = 10;
const faces = new Map<string, Face>();
const face = (key: string, make: () => Face): Face => {
  const found = faces.get(key) ?? make();
  faces.set(key, found);
  return found;
};
export const personFace = (who: PersonId): Face =>
  face(who, () => ({ quiet: bust(who, {}, FACE_DETAIL), talking: bust(who, { talking: true }, FACE_DETAIL), blink: bust(who, { blink: true }, FACE_DETAIL) }));
export const catFace = (): Face => face('cat', () => ({ quiet: catBust({}, FACE_DETAIL), blink: catBust({ blink: true }, FACE_DETAIL) }));
export const creatureFace = (species: SpeciesId): Face => ({ quiet: stamp(species) });

/** Big enough to lean on a box, and small enough for a button. */
const GOOD_DETAIL = 7;
const goods = new Map<ItemId, HTMLCanvasElement>();
export function itemPicture(item: ItemId): HTMLCanvasElement {
  const found = goods.get(item) ?? good(item, GOOD_DETAIL);
  goods.set(item, found);
  return found;
}

/** The same scroll that flies over in a fight. */
export const scrollPicture = (name: keyof typeof SCROLLS): HTMLCanvasElement => develop(draw(SCROLLS[name]));

/** Drawn when somebody first needs it. Drawing a hundred at the start would make a phone wait for creatures it may never meet. */
/**
 * On a bad line, somebody goes on stage as an enlarged stamp. As soon as the big sheet is here, the same texture is painted once more.
 * So whoever shows it, needn't know.
 */
function sharpenLater({ textures }: Phaser.Scene, key: string, species: SpeciesId, repaint: (ctx: CanvasRenderingContext2D) => void): void {
  if (!hasIllustration(species) || isSharp(species)) return;
  void loadIllustration(species).then(() => {
    if (!isSharp(species) || !textures.exists(key)) return;
    const texture = textures.get(key) as Phaser.Textures.CanvasTexture;
    repaint(texture.getContext());
    // A refreshed texture forgets how it was filtered.
    texture.refresh().setFilter(LINEAR);
  });
}

export function battler(scene: Phaser.Scene, species: SpeciesId, mirrored: boolean): string {
  const key = `stage/battler/${species}/${mirrored ? 'ally' : 'wild'}`;
  if (scene.textures.exists(key)) return key;
  hang(scene, key, () => portrait(species, mirrored));
  sharpenLater(scene, key, species, (ctx) => {
    const painting = portrait(species, mirrored);
    ctx.clearRect(0, 0, painting.width, painting.height);
    ctx.drawImage(painting, 0, 0);
  });
  return key;
}

/** Six small, equally sized frames per active creature; nothing is repainted on the game update loop. */
export function livingCreature(scene: Phaser.Scene, species: SpeciesId, mirrored: boolean, world: boolean): string {
  const key = `${world ? 'world' : 'stage'}/living/${species}/${mirrored}`;
  if (scene.textures.exists(key)) return key;
  const detail = world ? STAMP : DETAIL;
  const picture = () => world ? stamp(species) : portrait(species, mirrored);
  const size = picture().width;
  const foot = 1 - PAD * detail / size;
  const canvas = document.createElement('canvas');
  // A compact 3 × 2 atlas also fits the largest legendary portraits on mobile GPUs.
  canvas.width = size * 3;
  canvas.height = size * 2;
  const fill = (ctx: CanvasRenderingContext2D) => {
    const image = picture().getContext('2d')!.getImageData(0, 0, size, size);
    const put = (frame: number, pixels: Uint8ClampedArray<ArrayBuffer>) =>
      ctx.putImageData(new ImageData(pixels, size, size), frame % 3 * size, Math.floor(frame / 3) * size);
    if (hasIllustration(species)) {
      // Illustrated figures hold their proportions instead of stretching or warping the painting.
      MOTION_POSES.forEach((_, frame) => put(frame, image.data));
      const blink = illustrationCanvas(species, 'blink', mirrored, detail);
      put(BLINK_FRAME, blink ? blink.getContext('2d')!.getImageData(0, 0, size, size).data : image.data);
    } else {
      MOTION_POSES.forEach((amount, frame) => put(frame, livingFrame(image.data, size, foot, motionKind(species), amount, mirrored)));
      if (canBlink(BATTLERS[species])) {
        const closed = render(BATTLERS[species], mirrored, detail, true);
        put(BLINK_FRAME, closed.pixels);
      } else put(BLINK_FRAME, image.data);
    }
  };
  fill(canvas.getContext('2d')!);
  const texture = scene.textures.addCanvas(key, canvas)!;
  texture.setFilter(LINEAR);
  for (let frame = 0; frame <= BLINK_FRAME; frame++) texture.add(frame, 0, frame % 3 * size, Math.floor(frame / 3) * size, size, size);
  if (!world) sharpenLater(scene, key, species, fill);
  return key;
}

/** Map actors are discarded on a redraw; so are their animated atlases. Battle atlases use clearStage. */
export function clearLivingWorld(scene: Phaser.Scene): void {
  for (const key of scene.textures.getTextureKeys()) if (key.startsWith('world/living/') || key.startsWith('world/action/')) scene.textures.remove(key);
}

const actionPrefix = (species: SpeciesId, mirrored: boolean, world: boolean) => `${world ? 'world' : 'stage'}/action/${species}/${mirrored}/`;

/** Render/calculate each action once on demand; the same frame can be used repeatedly without repainting. */
export function creatureAction(scene: Phaser.Scene, species: SpeciesId, mirrored: boolean, world: boolean, pose: ActionPose | 'passing'): string {
  const key = actionPrefix(species, mirrored, world) + pose;
  // A missing painted action should never deform the finished figure into its old procedural anatomy. It stands still, and nobody
  // writes that down, because the sheet may arrive before the next step.
  if (hasIllustration(species) && !scene.textures.exists(key) && !isSharp(species)) return world ? look.creature(scene, species) : battler(scene, species, mirrored);
  return hang(scene, key, () => {
    const detail = world ? STAMP : DETAIL;
    const painted = illustrationCanvas(species, pose, mirrored, detail);
    if (painted) return painted;
    const base = world ? stamp(species) : portrait(species, mirrored);
    if (pose === 'passing') return base;
    const size = base.width;
    const pixels = base.getContext('2d')!.getImageData(0, 0, size, size).data;
    return print(size, size, actionPicture(species, BATTLERS[species], { size, pixels }, detail, pose, mirrored));
  });
}

export function clearCreatureActions(scene: Phaser.Scene, species: SpeciesId, mirrored: boolean): void {
  const prefix = actionPrefix(species, mirrored, false);
  for (const key of scene.textures.getTextureKeys()) if (key.startsWith(prefix)) scene.textures.remove(key);
}

/** Where the feet are, for setOrigin(). A bigger picture grows upwards and to both sides, so this depends on its size. */
export const feetOf = (scene: Phaser.Scene, key: string): number =>
  1 - (key.startsWith('stage/aura/') ? (PAD * DETAIL) / AURA_SCALE + AURA_ROOM : PAD * (key.startsWith('creature/') ? STAMP : DETAIL)) / scene.textures.get(key).getSourceImage().height;

/** One picture of the light that burns around somebody. They are drawn one by one, while the fight is already going on. */
export const aura = (scene: Phaser.Scene, species: SpeciesId, mirrored: boolean, grade: Grade, frame: number): string =>
  hang(scene, `stage/aura/${species}/${mirrored ? 'ally' : 'wild'}/${grade}/${frame % AURA_FRAMES}`, () => {
    const { size, pixels } = auraOf(finish(species, mirrored).picture, BATTLERS[species].aura, frame % AURA_FRAMES, grade);
    return print(size, size, pixels);
  });

/** Sky, clouds and meadow. `wide` is how many times wider than high the screen is; the picture is stretched the rest of the way. */
const PAINT = 150_000;
export function scenery(scene: Phaser.Scene, place: Sky, wide: number) {
  // In steps, or a phone would paint a new valley every time its address bar slides away.
  const ratio = 1.25 ** Math.round(Math.log(wide) / Math.log(1.25));
  const [width, height] = [Math.round(Math.sqrt(PAINT * ratio)), Math.round(Math.sqrt(PAINT / ratio))];
  const name = `${place}/${width}`;
  if (!scene.textures.exists(`sky/${name}`)) {
    for (const key of scene.textures.getTextureKeys()) if (/^(sky|land|cloud|patch)\//.test(key)) scene.textures.remove(key);
    const { sky, land } = paintScene(width, height, place);
    hang(scene, `sky/${name}`, () => print(width, height, sky.pixels));
    hang(scene, `land/${name}`, () => print(width, height, land.pixels));
  }
  const cloud = (seed: number) => hang(scene, `cloud/${place}/${seed}`, () => develop(paintCloud(seed, place, 230, 120)));
  return { sky: `sky/${name}`, land: `land/${name}`, clouds: [1, 2, 3].map(cloud), patch: hang(scene, `patch/${place}`, () => develop(paintPatch(240, 60, place))) };
}

/** Portraits are big, so a fight clears its stage when it is over. */
export function clearStage(scene: Phaser.Scene): void {
  for (const key of scene.textures.getTextureKeys()) if (key.startsWith('stage/')) scene.textures.remove(key);
}

/**
 * A panel cut out of a comic: a slanted strip with nothing in it but the eyes. It is on screen for
 * half a second, and it does more for a big hit than any number.
 */
export function cutIn(scene: Phaser.Scene, species: SpeciesId, mirrored: boolean, width: number, height: number): string {
  const { canvas: face } = finish(species, mirrored);
  const { aura: light } = BATTLERS[species];
  const eyes = illustrationEyes(species, mirrored) ?? eyesOf(BATTLERS[species], mirrored);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const slant = height * 0.35;
  const strip = (inset: number) => {
    ctx.beginPath();
    ctx.moveTo(0, slant + inset);
    ctx.lineTo(width, inset);
    ctx.lineTo(width, height - slant - inset);
    ctx.lineTo(0, height - inset);
    ctx.closePath();
  };
  strip(0);
  ctx.fillStyle = light;
  ctx.fill();
  strip(height * 0.02);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.clip();
  // Speed lines, away from where it is looking.
  ctx.fillStyle = light;
  for (let i = 0; i < 26; i++) {
    ctx.globalAlpha = 0.15 + hash(i, 3, 51) * 0.35;
    ctx.fillRect(hash(i, 2, 51) * width, hash(i, 1, 51) * height, width * (0.15 + hash(i, 4, 51) * 0.4), (1 + hash(i, 5, 51) * 3) * (height / 160));
  }
  ctx.globalAlpha = 1;
  ctx.imageSmoothingQuality = 'high';
  const zoom = Math.min((height * 0.6) / eyes.height, (width * 0.5) / eyes.width);
  const middle = width * (mirrored ? 0.4 : 0.6);
  ctx.drawImage(face, middle - eyes.x * zoom, height / 2 - eyes.y * zoom, face.width * zoom, face.height * zoom);
  if (scene.textures.exists('stage/closeUp')) scene.textures.remove('stage/closeUp');
  return hang(scene, 'stage/closeUp', () => canvas);
}

/** The few things that are needed everywhere. */
export function registerTextures(scene: Phaser.Scene): void {
  const add = (key: string, canvas: HTMLCanvasElement) => scene.textures.addCanvas(key, canvas);
  const oval = (width: number, height: number, colour: string) =>
    paint(width, height, (x, y) => (((x + 0.5 - width / 2) / (width / 2)) ** 2 + ((y + 0.5 - height / 2) / (height / 2)) ** 2 < 1 ? colour : undefined));
  /** Soft things, given as how solid they are at each spot between -1 and 1. White, so they can be tinted. */
  const haze = (key: string, width: number, height: number, solid: (x: number, y: number) => number) =>
    hang(scene, key, () => {
      const pixels = new Uint8ClampedArray(width * height * 4).fill(255);
      for (let at = 0; at < width * height; at++) pixels[at * 4 + 3] = 255 * Math.max(0, Math.min(1, solid((((at % width) + 0.5) / width) * 2 - 1, ((Math.floor(at / width) + 0.5) / height) * 2 - 1)));
      return print(width, height, pixels);
    });
  haze(texture.bigShadow, 120, 24, (x, y) => (1 - Math.hypot(x, y)) * 1.6);
  haze(texture.glow, 48, 48, (x, y) => Math.max(0, 1 - Math.hypot(x, y)) ** 2);
  haze(texture.petal, 14, 14, (x, y) => (0.92 - Math.hypot(x * 0.8 + y * 0.35, y * 1.5 - x * 0.5)) * 6);
  // A gust of wind is only light that runs over the grass.
  haze(texture.gust, 220, 90, (x, y) => (1 - Math.hypot(x, y)) * (0.35 + 0.65 * Math.max(0, Math.sin((x * 1.6 + y * 0.7) * 9 + Math.sin(y * 5)))));
  // The shadow of a cloud, and sunlight that comes in from the top right.
  haze(texture.shade, 160, 90, (x, y) => (1 - Math.hypot(x, y) + (hills((x + 1) * 80, (y + 1) * 45, 26, 5) - 0.5) * 0.9) * 2.4 * Math.min(1, (1 - Math.max(Math.abs(x), Math.abs(y))) * 4));
  haze(texture.sun, 64, 64, (x, y) => (Math.max(0, x - y) / 2) ** 1.4 * (0.72 + 0.28 * Math.sin((x + y) * 7 + Math.sin((x + y) * 17))));
  // Weather: a streak of rain with its thick end down, what it leaves on the ground, and a bank of fog.
  haze(texture.drop, 3, 26, (x, y) => (1 - Math.abs(x) * 0.8) * ((y + 1) / 2) ** 1.5);
  haze(texture.ring, 24, 12, (x, y) => 1 - Math.abs(Math.hypot(x, y) - 0.72) * 5);
  haze(texture.bank, 200, 90, (x, y) => (1 - Math.hypot(x, y)) ** 1.3 * (0.75 + 0.5 * hills((x + 1) * 90, (y + 1) * 42, 30, 9)));
  add(texture.shadow, oval(24, 10, 'rgba(20, 26, 46, 0.38)'));
  add(texture.puff, oval(12, 11, '#f4efe6'));
  add(texture.leaf, paint(4, 3, (x, y) => ((x + y) % 4 === 0 ? undefined : x > 1 ? '#e0913a' : '#c9622a')));
  const strands = new Uint8ClampedArray(64 * 64 * 4).fill(255);
  for (let at = 0; at < 64 * 64; at++) strands[at * 4 + 3] = strandAt(at % 64, at >> 6);
  add(texture.cascade, print(64, 64, strands));
  // Four points, like something that wants to be found.
  haze(texture.star, 32, 32, (x, y) => (0.09 / (Math.abs(x) * Math.abs(y) * 9 + 0.05) - 0.35) * (1 - Math.hypot(x, y)) * 1.5);
  add(texture.glint, paint(11, 2, (x, y) => (y === 0 ? (x > 1 && x < 9 ? '#eafaf4' : undefined) : x < 3 || x > 7 ? '#a6dfe0' : undefined)));
}
