import Phaser from 'phaser';
import { texture } from '../art/textures.ts';
import { ART } from '../art/voxels.ts';
import type { Shadow } from '../core/field.ts';
import type { Projection } from '../core/projection.ts';
import type { Cell, Direction } from '../core/world.ts';
import { Person } from './Actors.ts';
import { calm } from './screen.ts';
import { footfall } from './actorPresentation.ts';

/*
 * The hero on the other side of the glass. It is the same picture as yours, a little wetter, and it only ever moves when you do.
 */

const WET = 0xa6e0f0;
const FEET = 4;

/** What the scene lends it: somewhere to hang things that go when the map does, and which way people look from here. */
interface World {
  scene: Phaser.Scene;
  projection: Projection;
  track: <T extends Phaser.GameObjects.GameObject>(object: T) => T;
  seen: (direction: Direction) => { facing: 'down' | 'up' | 'side'; flip: boolean };
}

export class Double {
  private readonly world: World;
  private readonly body: Phaser.GameObjects.Container;
  private readonly person: Person;
  private foot: -1 | 1 = 1;

  constructor(world: World, cell: Cell, direction: Direction) {
    this.world = world;
    const { scene, projection, track } = world;
    const { x, y } = projection.toScreen(cell);
    this.person = new Person(scene, 'player', 0, FEET);
    this.person.sprite.setTint(WET);
    this.body = track(scene.add.container(x, y, [scene.add.image(0, 3, texture.shadow).setScale(1 / ART), this.person.sprite]).setDepth(y).setAlpha(0.8));
    this.turn(direction);
  }

  turn(direction: Direction, stride = 0): void {
    const { facing, flip } = this.world.seen(direction);
    this.person.turn(facing, flip, stride);
  }

  live(now: number): void {
    this.person.live(now);
  }

  /** Against a wall it goes through the motions, and doesn't get anywhere. It doesn't seem to mind. */
  step({ to, falls }: Shadow, direction: Direction, duration: number): void {
    const { scene, projection } = this.world;
    const { x, y } = projection.toScreen(to);
    this.foot = this.foot === 1 ? -1 : 1;
    let stride = footfall(this.foot, 0);
    this.turn(direction, stride);
    scene.tweens.add({
      targets: this.body, x, y, duration,
      onUpdate: (tween) => {
        const pose = footfall(this.foot, tween.progress);
        if (pose !== stride) {
          stride = pose;
          this.turn(direction, stride);
        }
        this.body.setDepth(this.body.y);
      },
      onComplete: () => {
        this.turn(direction);
        if (falls) scene.tweens.add({ targets: this.body, y: '+=12', scale: 0.4, alpha: 0, duration: calm() ? 1 : 320, ease: 'Quad.in' });
      },
    });
  }

  /** Straight through where the door is, and gone. */
  leave(): void {
    this.world.scene.tweens.add({ targets: this.body, alpha: 0, duration: calm() ? 1 : 420, ease: 'Sine.in' });
  }
}
