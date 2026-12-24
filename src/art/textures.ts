import type Phaser from 'phaser';
import type { View } from '../core/projection.ts';
import type { SpeciesId } from '../core/types.ts';
import { CREATURE_SPRITES, PEOPLE, personSprite, PROP_SPRITES, type Facing, type PersonId, type Sprite } from './sprites.ts';
import { BLOCKS, blockTile, GROUNDS, groundTile, paint, tree, tuft, water, wheel, type Block, type Ground } from './tiles.ts';

const VIEWS: readonly View[] = ['topdown', 'iso'];

/** Texture names are built in one place, so a typo cannot silently show an empty sprite. */
export const texture = {
  ground: (view: View, name: keyof typeof GROUNDS) => `${view}/ground/${name}`,
  water: (view: View, frame: number, north: boolean, west: boolean) => `${view}/water/${frame}${+north}${+west}`,
  block: (view: View, name: keyof typeof BLOCKS) => `${view}/block/${name}`,
  person: (who: PersonId, facing: Facing) => `person/${who}/${facing}`,
  creature: (species: SpeciesId) => `creature/${species}`,
  prop: (name: keyof typeof PROP_SPRITES) => `prop/${name}`,
  tree: (variant: number) => `tree/${variant}`,
  tuft: (kind: 'tall' | 'reeds') => `tuft/${kind}`,
  wheel: 'wheel',
  shadow: 'shadow',
};

export function spriteCanvas({ rows, palette }: Sprite): HTMLCanvasElement {
  const full = rows.map((row) => (row.length <= 12 ? row + [...row].reverse().join('') : row));
  return paint(Math.max(...full.map((row) => row.length)), full.length, (x, y) => palette[full[y]?.[x] ?? '.']);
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
  for (const [id, sprite] of Object.entries(CREATURE_SPRITES)) add(texture.creature(id as SpeciesId), spriteCanvas(sprite));
  for (const [name, sprite] of Object.entries(PROP_SPRITES)) add(texture.prop(name as keyof typeof PROP_SPRITES), spriteCanvas(sprite));
  for (const variant of [0, 1, 2, 3]) add(texture.tree(variant), tree(variant));
  for (const kind of ['tall', 'reeds'] as const) add(texture.tuft(kind), tuft(kind));
  add(texture.wheel, wheel());
  add(texture.shadow, paint(14, 6, (x, y) => (((x - 6.5) / 7) ** 2 + ((y - 2.5) / 3) ** 2 < 1 ? 'rgba(25, 35, 50, 0.35)' : undefined)));
}
