import type Phaser from 'phaser';
import type { View } from '../core/projection.ts';
import type { SpeciesId } from '../core/types.ts';
import { BATTLERS } from './battlers.ts';
import { AURA_FRAMES, auraOf, DETAIL, eyesOf, INK, PAD, render, type Picture } from './sculpt.ts';
import { CREATURE_SPRITES, PEOPLE, personSprite, PROP_SPRITES, type Facing, type MapCreature, type PersonId, type Sprite } from './sprites.ts';
import { BLOCKS, blockTile, GROUNDS, groundTile, hash, paint, tree, tuft, water, wheel, type Block, type Ground, type Tuft } from './tiles.ts';

const VIEWS: readonly View[] = ['topdown', 'iso'];

/** Texture names are built in one place, so a typo cannot silently show an empty sprite. */
export const texture = {
  ground: (view: View, name: keyof typeof GROUNDS) => `${view}/ground/${name}`,
  water: (view: View, frame: number, north: boolean, west: boolean) => `${view}/water/${frame}${+north}${+west}`,
  block: (view: View, name: keyof typeof BLOCKS) => `${view}/block/${name}`,
  person: (who: PersonId, facing: Facing) => `person/${who}/${facing}`,
  /** On the map: small, like everybody else there. */
  creature: (species: MapCreature) => `creature/${species}`,
  prop: (name: keyof typeof PROP_SPRITES) => `prop/${name}`,
  tree: (variant: number) => `tree/${variant}`,
  tuft: (kind: Tuft) => `tuft/${kind}`,
  wheel: 'wheel',
  shadow: 'shadow',
  bigShadow: 'bigShadow',
};

export function spriteCanvas({ rows, palette }: Sprite): HTMLCanvasElement {
  const full = rows.map((row) => (row.length <= 12 ? row + [...row].reverse().join('') : row));
  return paint(Math.max(...full.map((row) => row.length)), full.length, (x, y) => palette[full[y]?.[x] ?? '.']);
}

const bytes = new Map<string, readonly [number, number, number, number]>();
function rgba(hex: string): readonly [number, number, number, number] {
  let found = bytes.get(hex);
  if (!found) {
    const at = (i: number) => parseInt(hex.slice(i, i + 2), 16);
    bytes.set(hex, (found = [at(1), at(3), at(5), hex.length > 7 ? at(7) : 255]));
  }
  return found;
}

/** One write per picture instead of one per pixel. A portrait has more than twenty thousand of them. */
function print(size: number, pixels: readonly (string | undefined)[]): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const image = new ImageData(size, size);
  pixels.forEach((hex, at) => hex && image.data.set(rgba(hex), at * 4));
  canvas.getContext('2d')!.putImageData(image, 0, 0);
  return canvas;
}

/** Kept for as long as the game runs: a fight, the evolution and the Roll of Honour all want the same ones. */
const finished = new Map<string, { picture: Picture; canvas: HTMLCanvasElement }>();
function finish(species: SpeciesId, mirrored: boolean) {
  const key = `${species}/${mirrored}`;
  let found = finished.get(key);
  if (!found) {
    const picture = render(BATTLERS[species], mirrored);
    finished.set(key, (found = { picture, canvas: print(picture.size, picture.pixels) }));
  }
  return found;
}

/** In battle and in the Roll of Honour: eight times as much detail as on the map. */
export const portrait = (species: SpeciesId, mirrored = false): HTMLCanvasElement => finish(species, mirrored).canvas;

/** Drawn when somebody first needs it. Drawing a hundred at the start would make a phone wait for creatures it may never meet. */
export function battler(scene: Phaser.Scene, species: SpeciesId, mirrored: boolean): string {
  const key = `battler/${species}/${mirrored ? 'ally' : 'wild'}`;
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, portrait(species, mirrored));
  return key;
}

/** Where the feet are, for setOrigin(). A bigger picture grows upwards and to both sides, so this depends on its size. */
export const feetOf = (scene: Phaser.Scene, key: string): number => 1 - (PAD * DETAIL) / scene.textures.get(key).getSourceImage().height;

/** One picture of the light that burns around somebody. They are drawn one by one, while the fight is already going on. */
export function aura(scene: Phaser.Scene, species: SpeciesId, mirrored: boolean, frame: number): string {
  const key = `aura/${species}/${mirrored ? 'ally' : 'wild'}/${frame % AURA_FRAMES}`;
  if (!scene.textures.exists(key)) {
    const { picture } = finish(species, mirrored);
    scene.textures.addCanvas(key, print(picture.size, auraOf(picture, BATTLERS[species].aura, frame % AURA_FRAMES)));
  }
  return key;
}

/**
 * A panel cut out of a comic: a slanted strip with nothing in it but the eyes. It is on screen for
 * half a second, and it does more for a big hit than any number.
 */
export function cutIn(species: SpeciesId, mirrored: boolean, width: number, height: number): HTMLCanvasElement {
  const { canvas: face } = finish(species, mirrored);
  const { aura: light } = BATTLERS[species];
  const eyes = eyesOf(BATTLERS[species], mirrored);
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
  strip(4);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.clip();
  // Speed lines, away from where it is looking.
  ctx.fillStyle = light;
  for (let i = 0; i < 26; i++) {
    const y = hash(i, 1, 51) * height;
    const x = hash(i, 2, 51) * width;
    ctx.globalAlpha = 0.15 + hash(i, 3, 51) * 0.35;
    ctx.fillRect(x, y, width * (0.15 + hash(i, 4, 51) * 0.4), 1 + Math.floor(hash(i, 5, 51) * 3));
  }
  ctx.globalAlpha = 1;
  ctx.imageSmoothingEnabled = false;
  // Whole numbers only, so every pixel of the face stays square.
  const zoom = Math.max(2, Math.round(Math.min((height * 0.6) / eyes.height, (width * 0.5) / eyes.width)));
  const middle = width * (mirrored ? 0.4 : 0.6);
  ctx.drawImage(face, Math.round(middle - eyes.x * zoom), Math.round(height / 2 - eyes.y * zoom), face.width * zoom, face.height * zoom);
  return canvas;
}

export function registerTextures(scene: Phaser.Scene): void {
  const add = (key: string, canvas: HTMLCanvasElement) => scene.textures.addCanvas(key, canvas);

  for (const view of VIEWS) {
    for (const [name, ground] of Object.entries(GROUNDS) as [keyof typeof GROUNDS, Ground][]) {
      add(texture.ground(view, name), groundTile(view, ground));
    }
    for (const [name, block] of Object.entries(BLOCKS) as [keyof typeof BLOCKS, Block][]) {
      add(texture.block(view, name), blockTile(view, block));
    }
    for (const frame of [0, 1]) {
      for (const north of [false, true]) {
        for (const west of [false, true]) {
          add(texture.water(view, frame, north, west), groundTile(view, water(frame, north, west)));
        }
      }
    }
  }
  for (const who of PEOPLE) {
    for (const facing of ['down', 'up', 'side'] as const) add(texture.person(who, facing), spriteCanvas(personSprite(who, facing)));
  }
  for (const [id, sprite] of Object.entries(CREATURE_SPRITES)) add(texture.creature(id as MapCreature), spriteCanvas(sprite));
  for (const [name, sprite] of Object.entries(PROP_SPRITES)) add(texture.prop(name as keyof typeof PROP_SPRITES), spriteCanvas(sprite));
  for (const variant of [0, 1, 2, 3]) add(texture.tree(variant), tree(variant));
  for (const kind of ['tall', 'reeds', 'wheat'] as const) add(texture.tuft(kind), tuft(kind));
  add(texture.wheel, wheel());
  add(texture.bigShadow, paint(56, 11, (x, y) => (((x - 27.5) / 28) ** 2 + ((y - 5) / 5.5) ** 2 < 1 ? 'rgba(25, 35, 50, 0.35)' : undefined)));
  add(texture.shadow, paint(14, 6, (x, y) => (((x - 6.5) / 7) ** 2 + ((y - 2.5) / 3) ** 2 < 1 ? 'rgba(25, 35, 50, 0.35)' : undefined)));
}
