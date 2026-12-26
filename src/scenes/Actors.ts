import type Phaser from 'phaser';
import type { CatPose } from '../art/folk.ts';
import type { Facing, PersonId } from '../art/cast.ts';
import { look, PAINTED } from '../art/textures.ts';
import { worldBreath, type ActorKind } from './actorPresentation.ts';
import { calm } from './screen.ts';

/*
 * Whoever stands on a map is doing something while you aren't looking: breathing, blinking, washing a paw. None of it means anything,
 * and without it a village is a shelf of dolls.
 */

/** Same lifecycle as the actor: the caller destroys its sprite and kills its tweens on a map redraw. */
export function breathe(scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, kind: ActorKind, delay = 0, age = 0): void {
  const pose = worldBreath(kind, calm(), age);
  if (!pose) return;
  scene.tweens.add({
    targets: sprite, scaleY: sprite.scaleY * pose.stretch, duration: pose.duration, yoyo: true, repeat: -1, delay, ease: 'Sine.inOut',
  });
}

const BLINK = 130;
const between = (from: number, to: number): number => from + Math.random() * (to - from);
/** Eyes open for a few seconds, shut for a moment. Now and then twice, like everybody. */
class Eyes {
  private next = between(800, 4000);
  private until = 0;
  shut(now: number): boolean {
    if (this.next < now - 5000) this.next = now + between(0, 3000);
    if (now > this.next) {
      this.until = now + BLINK;
      this.next = now + (Math.random() < 0.2 ? BLINK * 2.2 : between(1900, 5200));
    }
    return now < this.until;
  }
}

export class Person {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly scene: Phaser.Scene;
  private readonly who: PersonId;
  private readonly eyes = new Eyes();
  private facing: Facing = 'down';
  private stride = 0;

  constructor(scene: Phaser.Scene, who: PersonId, x: number, y: number, facing: Facing = 'down') {
    this.scene = scene;
    this.who = who;
    this.facing = facing;
    this.sprite = scene.add.sprite(x, y, this.picture(false, false)).setOrigin(0.5, PAINTED.feet).setScale(PAINTED.scale);
  }

  turn(facing: Facing, flip = false, stride = 0): void {
    this.facing = facing;
    this.stride = stride;
    this.sprite.setTexture(this.picture(false, false)).setFlipX(facing === 'side' && flip);
  }

  live(now: number, speaking = false): void {
    const talking = speaking && Math.floor(now / 110) % 2 === 0;
    const key = this.picture(!calm() && this.eyes.shut(now), talking);
    if (this.sprite.texture.key !== key) this.sprite.setTexture(key);
  }

  private picture(blink: boolean, talking: boolean): string {
    // Nobody can see a face from behind, so there is one picture for all of them.
    const seen = this.facing !== 'up';
    return look.person(this.scene, this.who, this.facing, { stride: this.stride, blink: blink && seen, talking: talking && seen });
  }
}

/** Stand still for a while, and it sits down. Stand still for longer, and it has other things to do. */
const SITS_AFTER = 2600;
const WASHES_EVERY = 9000;
const WASHES_FOR = 2200;

export class Cat {
  readonly image: Phaser.GameObjects.Image;
  private readonly scene: Phaser.Scene;
  private readonly eyes = new Eyes();
  private since = 0;
  private wasMoving = false;

  constructor(scene: Phaser.Scene, y: number) {
    this.scene = scene;
    this.image = scene.add.image(0, y, look.cat(scene, 'stand', 0, false)).setOrigin(0.5, PAINTED.feet).setScale(PAINTED.scale);
  }

  live(now: number, moving: boolean): void {
    if (moving !== this.wasMoving || this.since === 0) this.since = now;
    this.wasMoving = moving;
    const still = moving ? 0 : now - this.since;
    const pose: CatPose = moving ? (Math.floor(now / 90) % 2 ? 'left' : 'right') : still < SITS_AFTER ? 'stand' : !calm() && still % WASHES_EVERY > WASHES_EVERY - WASHES_FOR ? 'wash' : 'sit';
    const tail = calm() ? 0 : Math.round(Math.sin(now / 420) * 2) / 2;
    const key = look.cat(this.scene, pose, tail, !calm() && this.eyes.shut(now));
    if (this.image.texture.key !== key) this.image.setTexture(key);
  }
}
