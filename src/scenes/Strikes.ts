import Phaser from 'phaser';
import { ELEMENT_COLOURS } from '../art/colour.ts';
import { mote, MOTE_SIZE, shape, SHAPE_SIZE, type Shape } from '../art/sparks.ts';
import { texture } from '../art/textures.ts';
import type { ElementId, Move } from '../core/types.ts';
import { gestureOf, type Gesture } from '../data/strikes.ts';

/** Somebody on the stage: where their feet are, and how much room they take up. */
export interface Spot {
  x: number;
  feet: number;
  width: number;
  height: number;
}

/** What one attack looks like. `might` is around 1 for a good move, and goes up to 2 with glory. */
interface Blow {
  element: ElementId;
  from: Spot;
  to: Spot;
  might: number;
}

const ABOVE = 10;
/** Over the grass, but under everybody's feet. */
const BELOW = -1;
const WHITE = 0xffffff;
const colourOf = (element: ElementId): number => parseInt(ELEMENT_COLOURS[element].slice(1), 16);
const heart = ({ feet, height }: Spot): number => feet - height * 0.48;
const random = (range: number): number => (Math.random() - 0.5) * range;
/** Falls, or rises, or neither. */
const WEIGHT: Record<ElementId, number> = { plain: 0, ember: -160, moss: 120, tide: 520, gale: -40, stone: 620, iron: 560, dusk: -70, lore: 160, brew: -120 };

/** Draws attacks and small wonders. It knows nothing about the rules, and nothing here ever changes them. */
export class Strikes {
  private readonly scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /** Resolves at the moment it lands, so the flash and the shake come at the right time. What is left over fades by itself. */
  strike(move: Move, from: Spot, to: Spot, glory: number): Promise<void> {
    const blow = { element: move.element, from, to, might: Math.min(2, (move.power / 84) * (1 + glory * 0.16)) };
    return this.gestures[gestureOf(move.id)](blow);
  }

  private readonly gestures: Record<Gesture, (blow: Blow) => Promise<void>> = {
    thump: async (blow) => this.crash(blow),

    dash: async (blow) => {
      const { from, to } = blow;
      for (let i = 0; i < 9; i++) {
        const y = heart(to) + random(to.height * 0.8);
        const line = this.image('cut', (from.x + to.x) / 2, y, blow.element).setDisplaySize(Math.abs(to.x - from.x) * (0.5 + Math.random() * 0.6), 26 + Math.random() * 22);
        this.fade(line, 200 + i * 12, { x: to.x });
      }
      await this.wait(70);
      this.crash(blow);
    },

    slash: async (blow) => {
      const { to, might } = blow;
      const size = Math.max(to.width, to.height) * (0.95 + might * 0.25);
      for (let i = 0; i < (might > 1.1 ? 3 : 2); i++) {
        const angle = [-38, 42, 4][i]! + random(14);
        for (const [key, wide] of [[blow.element, 1], [undefined, 0.55]] as const) {
          const cut = this.image('cut', to.x, heart(to), key).setAngle(angle).setDisplaySize(size * 0.35, size * wide * 0.7);
          this.scene.tweens.add({ targets: cut, displayWidth: size * 1.25, duration: 110, ease: 'Quad.out' });
          this.fade(cut, 260);
        }
        this.spray(blow, 7);
        await this.wait(105);
      }
    },

    slam: async (blow) => {
      const { to, element, might } = blow;
      const size = to.height * (0.5 + might * 0.3);
      const falling = this.image('crystal', to.x, to.feet - to.height * 2.1, element).setDisplaySize(size, size * 1.2).setAngle(180);
      await this.tween({ targets: falling, y: heart(to), duration: 190, ease: 'Quad.in' });
      this.fade(falling, 260, { alpha: 0, scaleX: falling.scaleX * 1.5, scaleY: falling.scaleY * 0.6 });
      this.ripple(to, element, might);
      this.dust(to, 12);
      this.crash(blow);
    },

    bite: async (blow) => {
      const { to, element, might } = blow;
      const size = to.width * (0.85 + might * 0.2);
      const jaws = [1, -1].map((side) => {
        const jaw = this.image('jaw', to.x, heart(to) - side * to.height * 0.8, element).setDisplaySize(size, size * 0.62).setFlipY(side < 0).setAlpha(0);
        this.scene.tweens.add({ targets: jaw, alpha: 1, y: heart(to) - side * to.height * 0.62, duration: 130 });
        return { jaw, side };
      });
      await this.wait(170);
      await Promise.all(jaws.map(({ jaw, side }) => this.tween({ targets: jaw, y: heart(to) - side * size * 0.13, duration: 90, ease: 'Quad.in' })));
      for (const { jaw } of jaws) this.fade(jaw, 240);
      this.crash(blow);
    },

    flurry: async (blow) => {
      const { to, might } = blow;
      for (let i = 0; i < 4 + Math.round(might * 3); i++) {
        this.crash({ ...blow, might: might * 0.45 }, to.x + random(to.width * 0.8), heart(to) + random(to.height * 0.7));
        await this.wait(55);
      }
    },

    bolt: async (blow) => {
      const { from, to, element, might } = blow;
      const size = to.height * (0.2 + might * 0.12);
      const ball = this.scene.add.image(0, 0, mote(this.scene, element)).setTint(colourOf(element)).setDisplaySize(size, size).setDepth(ABOVE);
      const glow = this.light(from.x, heart(from), element, size * 2.6);
      const start = { x: from.x + Math.sign(to.x - from.x) * from.width * 0.3, y: heart(from) };
      const trail = this.scene.add.particles(0, 0, mote(this.scene, element), {
        lifespan: 300, speed: { min: 5, max: 40 }, scale: { start: (size / MOTE_SIZE) * 0.55, end: 0 }, alpha: { start: 0.9, end: 0 }, rotate: { min: 0, max: 360 }, tint: colourOf(element), frequency: 14,
      }).setDepth(ABOVE);
      await this.travel(310, (at) => {
        const [x, y] = [start.x + (to.x - start.x) * at, start.y + (heart(to) - start.y) * at - Math.sin(at * Math.PI) * to.height * 0.42];
        ball.setPosition(x, y).setRotation(at * 9 * Math.sign(to.x - from.x));
        glow.setPosition(x, y);
        trail.setPosition(x, y);
      });
      trail.stop();
      this.scene.time.delayedCall(320, () => trail.destroy());
      ball.destroy();
      glow.destroy();
      this.crash(blow);
    },

    stream: async (blow) => {
      const { from, to, element, might } = blow;
      const way = Math.sign(to.x - from.x);
      const mouth = { x: from.x + way * from.width * 0.3, y: mouthOf(from) };
      const spread = to.height * 0.32;
      const jet = this.scene.add.particles(mouth.x, mouth.y, mote(this.scene, element), {
        lifespan: 330,
        moveToX: { min: to.x - mouth.x - spread, max: to.x - mouth.x + spread },
        moveToY: { min: heart(to) - mouth.y - spread, max: heart(to) - mouth.y + spread },
        scale: { start: (to.height / MOTE_SIZE) * 0.1, end: (to.height / MOTE_SIZE) * (0.22 + might * 0.12) },
        alpha: { start: 1, end: 0.25 },
        rotate: { min: 0, max: 360 },
        tint: [colourOf(element), colourOf(element), WHITE],
        frequency: 9,
        quantity: Math.max(1, Math.round(might * 1.4)),
      }).setDepth(ABOVE);
      const glow = this.light(mouth.x, mouth.y, element, from.height * 0.7);
      await this.wait(420);
      jet.stop();
      this.fade(glow, 200);
      this.scene.time.delayedCall(400, () => jet.destroy());
      this.crash(blow);
    },

    rain: async (blow) => {
      const { to, element, might } = blow;
      const drops = Math.round(16 + might * 14);
      for (let i = 0; i < drops; i++) {
        this.scene.time.delayedCall((i / drops) * 380, () => {
          const x = to.x + random(to.width * 1.3);
          const size = to.height * (0.09 + Math.random() * 0.07 + might * 0.03);
          const drop = this.scene.add.image(x - 26, to.feet - to.height * 2, mote(this.scene, element)).setTint(i % 3 ? colourOf(element) : WHITE).setDisplaySize(size, size * (element === 'tide' || element === 'gale' ? 1.8 : 1)).setDepth(ABOVE);
          if (element !== 'tide') drop.setRotation(random(6));
          this.scene.tweens.add({ targets: drop, x, y: to.feet - Math.random() * to.height * 0.5, rotation: element === 'tide' ? 0 : random(9), duration: 230, ease: 'Quad.in', onComplete: () => this.fade(drop, 160, { alpha: 0, y: drop.y - size }) });
        });
      }
      await this.wait(430);
      this.ripple(to, element, might * 0.8);
      this.crash(blow);
      await this.wait(90);
    },

    wave: async (blow) => {
      const { from, to, element, might } = blow;
      const way = Math.sign(to.x - from.x);
      const tall = to.height * (0.75 + might * 0.35);
      const swell = [0.8, 1].map((share, i) =>
        this.image('swell', from.x, to.feet, i ? element : undefined).setOrigin(0.5, 0.94).setDisplaySize(tall * 1.5 * share, tall * share).setFlipX(way < 0).setAlpha(i ? 0.92 : 0.6));
      await this.travel(330, (at) => {
        swell.forEach((image, i) => image.setPosition(from.x + (to.x + way * to.width * 0.1 - from.x) * at - way * (1 - i) * tall * 0.3, from.feet + (to.feet - from.feet) * at + 6).setScale(image.scaleX, (tall / SHAPE_SIZE) * (0.35 + 0.65 * Math.sin(Math.min(1, at * 1.15) * Math.PI * 0.5)) * [0.8, 1][i]!));
        if (Math.random() < 0.5) this.scatter(element, swell[1]!.x + way * tall * 0.3, to.feet - tall * 0.7, 2, to.height * 0.11, 120);
      });
      for (const image of swell) this.fade(image, 280, { alpha: 0, x: image.x + way * to.width * 0.6, scaleY: image.scaleY * 0.5 });
      this.ripple(to, element, might);
      this.crash(blow);
    },

    rings: async (blow) => {
      const { from, to, element, might } = blow;
      const rings = 3 + Math.round(might);
      for (let i = 0; i < rings; i++) {
        const ring = this.image('ring', from.x, heart(from), i % 2 ? undefined : element).setDisplaySize(from.height * 0.2, from.height * 0.2);
        const size = (to.height * (0.8 + might * 0.35)) / SHAPE_SIZE;
        this.scene.tweens.add({ targets: ring, x: to.x, y: heart(to), scale: size, duration: 330, ease: 'Sine.in', onComplete: () => this.fade(ring, 200, { alpha: 0, scale: size * 1.7 }) });
        await this.wait(75);
      }
      await this.wait(250);
      this.crash(blow);
    },

    whirl: async (blow) => {
      const { to, element, might } = blow;
      const turns = Array.from({ length: 9 }, (_, i) => this.image('turn', to.x, to.feet, i % 3 === 1 ? undefined : element).setAlpha(0));
      const motes = Array.from({ length: Math.round(9 + might * 7) }, () =>
        ({ image: this.scene.add.image(to.x, to.feet, mote(this.scene, element)).setTint(colourOf(element)).setDepth(ABOVE), at: Math.random(), up: Math.random(), fast: 2 + Math.random() * 2 }));
      await this.travel(560, (at) => {
        const there = Math.min(1, at * 4, (1 - at) * 5);
        turns.forEach((turn, i) => {
          const up = i / turns.length;
          const wide = to.width * (0.4 + up * 0.95) * (0.8 + might * 0.25);
          turn.setPosition(to.x + Math.sin(at * 15 + i * 0.8) * to.width * 0.07, to.feet - up * to.height * 1.3).setDisplaySize(wide, wide * 0.62).setFlipX(Math.floor(at * 16 + i * 0.7) % 2 === 0).setAlpha(there * 0.9);
        });
        for (const { image, at: start, up, fast } of motes) {
          const angle = (start + at * fast) * Math.PI * 2;
          const high = (up + at * 0.6) % 1;
          image.setPosition(to.x + Math.cos(angle) * to.width * (0.25 + high * 0.5), to.feet - high * to.height * 1.25 + Math.sin(angle) * 9).setDepth(Math.sin(angle) > 0 ? ABOVE : BELOW).setDisplaySize(to.height * 0.13, to.height * 0.13).setRotation(angle).setAlpha(there);
        }
      });
      for (const image of [...turns, ...motes.map((m) => m.image)]) image.destroy();
      this.crash(blow);
    },

    burst: async (blow) => {
      const { to, element, might } = blow;
      this.circle(to, element, 760, 1 + might * 0.25);
      this.gather(to, element, 8);
      await this.wait(300);
      const [wide, tall] = [to.width * (0.75 + might * 0.35), to.height * (1.7 + might * 0.35)];
      for (const [key, share] of [[element, 1], [undefined, 0.5]] as const) {
        const beam = this.image('beam', to.x, to.feet + 8, key).setOrigin(0.5, 1).setDisplaySize(wide * share * 0.2, tall);
        this.scene.tweens.add({ targets: beam, scaleX: (wide * share) / SHAPE_SIZE, duration: 110, ease: 'Quad.out', onComplete: () => this.fade(beam, 330, { alpha: 0, scaleX: 0 }) });
      }
      for (let i = 0; i < 6; i++) {
        const side = (i - 2.5) / 2.5;
        const size = to.height * (0.3 + Math.random() * 0.25) * might;
        const crystal = this.image('crystal', to.x + side * to.width * 0.52, to.feet + 6 - Math.abs(side) * 5, element).setOrigin(0.5, 0.95).setAngle(side * 24).setDisplaySize(size * 0.7, size * 0.1);
        this.scene.tweens.add({ targets: crystal, scaleY: (size * 1.15) / SHAPE_SIZE, duration: 130, ease: 'Back.out', onComplete: () => this.fade(crystal, 320) });
      }
      this.ripple(to, element, might);
      this.scatter(element, to.x, to.feet - 10, 16, to.height * 0.14, 330);
      await this.wait(60);
      this.crash(blow);
    },
  };

  // ---------------------------------------------------------------- everything that isn't an attack

  /** Glory, on its way into the next action. */
  async charge(at: Spot, element: ElementId, glory: number): Promise<void> {
    this.circle(at, element, 420 + glory * 90, 0.8 + glory * 0.15);
    this.gather(at, element, 6 + glory * 5);
    await this.wait(200 + glory * 70);
  }

  /** Straight down, from somebody who was aiming at something else. */
  smite(at: Spot): Promise<void> {
    return this.gestures.burst({ element: 'gale', from: at, to: at, might: 1.4 });
  }

  /** Good news: small lights that go up, and a glow. */
  bless(at: Spot, element: ElementId, lights = 14): void {
    const glow = this.light(at.x, heart(at), element, at.height * 1.7);
    this.fade(glow, 620);
    for (let i = 0; i < lights; i++) {
      this.scene.time.delayedCall(i * 24, () => {
        const size = at.height * (0.07 + Math.random() * 0.08);
        const spark = this.scene.add.image(at.x + random(at.width), at.feet - Math.random() * at.height * 0.5, mote(this.scene, i % 3 ? element : 'plain')).setTint(i % 3 ? colourOf(element) : WHITE).setDisplaySize(size, size).setDepth(ABOVE);
        this.fade(spark, 620, { alpha: 0, y: spark.y - at.height * 0.6, rotation: random(3) });
      });
    }
  }

  /** Like the sun on a window, a long way off: over before you can be sure. */
  gleam(at: Spot): void {
    this.fade(this.light(at.x, heart(at), 'lore', at.height * 2.2), 420);
    for (const [x, y, size] of [[-0.3, 0.86, 0.34], [0.34, 0.66, 0.24], [-0.1, 0.38, 0.18]] as const) {
      const star = this.scene.add.image(at.x + x * at.width, at.feet - y * at.height, mote(this.scene, 'plain')).setDepth(ABOVE).setDisplaySize(at.height * size, at.height * size);
      this.fade(star, 420, { alpha: 0, scale: star.scale * 0.3, rotation: 0.8 });
    }
  }

  /** The big one, for a new level: light from the ground, and stars. */
  triumph(at: Spot): void {
    this.circle(at, 'lore', 900, 1.1);
    const beam = this.image('beam', at.x, at.feet + 8, 'lore').setOrigin(0.5, 1).setDisplaySize(at.width * 0.3, at.height * 2).setAlpha(0.8);
    this.scene.tweens.add({ targets: beam, scaleX: (at.width * 1.2) / SHAPE_SIZE, alpha: 0, duration: 700, ease: 'Quad.out', onComplete: () => beam.destroy() });
    this.bless(at, 'lore', 20);
  }

  /** A dome that is only there for a moment. Ask the next hit whether it was real. */
  shield(at: Spot, element: ElementId): void {
    for (const [i, key] of [element, undefined].entries()) {
      const dome = this.image('ring', at.x, heart(at), key).setDisplaySize(at.height * 0.5, at.height * 0.5);
      this.scene.tweens.add({ targets: dome, scale: (at.height * (1.3 - i * 0.12)) / SHAPE_SIZE, duration: 220, ease: 'Back.out', onComplete: () => this.fade(dome, 420) });
    }
  }

  /** A circle that closes in on somebody. */
  aim(at: Spot, element: ElementId): void {
    const circle = this.image('circle', at.x, heart(at), element).setDisplaySize(at.height * 2.2, at.height * 2.2).setAlpha(0);
    this.scene.tweens.add({ targets: circle, scale: (at.height * 0.7) / SHAPE_SIZE, alpha: 1, angle: 150, duration: 380, ease: 'Quad.out', onComplete: () => this.fade(circle, 300) });
  }

  /** Dizzy: things that go round and round over a head. */
  async daze(at: Spot, element: ElementId): Promise<void> {
    const motes = Array.from({ length: 5 }, () => this.scene.add.image(at.x, at.feet, mote(this.scene, element)).setTint(colourOf(element)).setDisplaySize(at.height * 0.13, at.height * 0.13));
    await this.travel(620, (now) => motes.forEach((image, i) => {
      const angle = (i / motes.length + now * 1.3) * Math.PI * 2;
      image.setPosition(at.x + Math.cos(angle) * at.width * 0.36, at.feet - at.height * 0.98 + Math.sin(angle) * at.height * 0.1).setDepth(Math.sin(angle) > 0 ? ABOVE : BELOW).setAlpha(Math.min(1, now * 6, (1 - now) * 5));
    }));
    for (const image of motes) image.destroy();
  }

  /** What was theirs is now yours. */
  async drain(from: Spot, to: Spot, element: ElementId): Promise<void> {
    for (let i = 0; i < 9; i++) {
      const size = to.height * 0.12;
      const bit = this.scene.add.image(from.x + random(from.width * 0.6), heart(from) + random(from.height * 0.5), mote(this.scene, element)).setTint(colourOf(element)).setDisplaySize(size, size).setDepth(ABOVE);
      const [x, y] = [bit.x, bit.y];
      const bend = random(from.height);
      void this.travel(340 + i * 28, (at) => bit.setPosition(x + (to.x - x) * at, y + (heart(to) - y) * at + Math.sin(at * Math.PI) * bend).setRotation(at * 5)).then(() => bit.destroy());
    }
    await this.wait(420);
  }

  // ---------------------------------------------------------------- the pieces

  /** The moment of contact: a jagged star, a ring, and bits of whatever it was. */
  private crash(blow: Blow, x = blow.to.x + random(blow.to.width * 0.2), y = heart(blow.to) + random(blow.to.height * 0.15)): void {
    const { to, element, might } = blow;
    const size = to.height * (0.6 + might * 0.4);
    for (const [key, share] of [[element, 1], [undefined, 0.6]] as const) {
      const star = this.image('crash', x, y, key).setAngle(Math.random() * 90).setDisplaySize(size * share * 0.4, size * share * 0.4);
      this.scene.tweens.add({ targets: star, scale: (size * share) / SHAPE_SIZE, duration: 80, ease: 'Quad.out', onComplete: () => this.fade(star, 140) });
    }
    const ring = this.image('ring', x, y, element).setDisplaySize(size * 0.4, size * 0.4);
    this.fade(ring, 300, { alpha: 0, scale: (size * 1.7) / SHAPE_SIZE });
    this.fade(this.light(x, y, element, size * 2), 260);
    this.scatter(element, x, y, Math.round(5 + might * 9), to.height * 0.12, 190 + might * 90);
  }

  private spray({ element, to, might }: Blow, count: number): void {
    this.scatter(element, to.x, heart(to), Math.round(count * might), to.height * 0.1, 210);
  }

  private scatter(element: ElementId, x: number, y: number, count: number, size: number, speed: number): void {
    const bits = this.scene.add.particles(x, y, mote(this.scene, element), {
      speed: { min: speed * 0.35, max: speed * 1.3 }, angle: { min: 0, max: 360 }, gravityY: WEIGHT[element], lifespan: { min: 260, max: 560 },
      scale: { start: size / MOTE_SIZE, end: 0 }, rotate: { start: 0, end: 260 }, tint: [colourOf(element), colourOf(element), WHITE], emitting: false,
    }).setDepth(ABOVE);
    bits.explode(count);
    this.scene.time.delayedCall(600, () => bits.destroy());
  }

  /** Small lights that come out of the grass and rise around somebody. */
  private gather(at: Spot, element: ElementId, count: number): void {
    for (let i = 0; i < count; i++) {
      const size = at.height * (0.06 + Math.random() * 0.07);
      const bit = this.scene.add.image(at.x + random(at.width * 1.3), at.feet + random(8), mote(this.scene, element)).setTint(colourOf(element)).setDisplaySize(size, size).setDepth(i % 2 ? ABOVE : BELOW).setAlpha(0);
      this.scene.tweens.add({ targets: bit, alpha: 1, y: bit.y - at.height * (0.4 + Math.random() * 0.6), x: at.x + (bit.x - at.x) * 0.5, duration: 260 + Math.random() * 160, delay: i * 14, onComplete: () => bit.destroy() });
    }
  }

  private dust(at: Spot, count: number): void {
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1;
      const puff = this.scene.add.image(at.x + side * at.width * 0.25, at.feet, texture.glow).setTint(0xf2e6cc).setDisplaySize(at.height * 0.2, at.height * 0.2).setDepth(ABOVE).setAlpha(0.8);
      this.fade(puff, 340 + Math.random() * 160, { alpha: 0, x: puff.x + side * at.width * (0.2 + Math.random() * 0.6), y: at.feet - Math.random() * at.height * 0.25, scale: puff.scaleX * 2 });
    }
  }

  /** A ring that runs over the ground. */
  private ripple(at: Spot, element: ElementId, might: number): void {
    for (const [i, key] of [element, undefined].entries()) {
      const ring = this.image('ring', at.x, at.feet, key).setDepth(BELOW).setDisplaySize(at.width * 0.4, at.width * 0.12);
      this.fade(ring, 380 + i * 90, { alpha: 0, scaleX: (at.width * (1.5 + might * 0.5)) / SHAPE_SIZE, scaleY: (at.width * (0.42 + might * 0.14)) / SHAPE_SIZE });
    }
  }

  /** The circle turns inside a flat box, which is what makes it look as if it was lying on the grass. */
  private circle(at: Spot, element: ElementId, ms: number, share: number): void {
    const size = (at.width * 1.35 * share) / SHAPE_SIZE;
    const wheel = this.scene.add.image(0, 0, shape(this.scene, 'circle')).setTint(colourOf(element));
    const inner = this.scene.add.image(0, 0, shape(this.scene, 'circle')).setScale(0.62).setAlpha(0.7);
    const box = this.scene.add.container(at.x, at.feet, [wheel, inner]).setScale(size * 0.4, size * 0.13).setDepth(BELOW).setAlpha(0);
    this.scene.tweens.add({ targets: wheel, angle: 100, duration: ms });
    this.scene.tweens.add({ targets: inner, angle: -140, duration: ms });
    this.scene.tweens.add({ targets: box, alpha: 1, scaleX: size, scaleY: size * 0.33, duration: ms * 0.35, ease: 'Quad.out', onComplete: () => this.scene.tweens.add({ targets: box, alpha: 0, duration: ms * 0.4, delay: ms * 0.25, onComplete: () => box.destroy() }) });
  }

  private image(name: Shape, x: number, y: number, element?: ElementId): Phaser.GameObjects.Image {
    return this.scene.add.image(x, y, shape(this.scene, name)).setTint(element ? colourOf(element) : WHITE).setDepth(ABOVE);
  }

  private light(x: number, y: number, element: ElementId, size: number): Phaser.GameObjects.Image {
    return this.scene.add.image(x, y, texture.glow).setTint(colourOf(element)).setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(size, size).setDepth(ABOVE - 1).setAlpha(0.75);
  }

  /** Changes into something on its way out, and is gone after that. */
  private fade(target: Phaser.GameObjects.Image, duration: number, into: Record<string, number> = { alpha: 0 }): void {
    this.scene.tweens.add({ targets: target, alpha: 0, ...into, duration, onComplete: () => target.destroy() });
  }

  private travel(duration: number, step: (at: number) => void): Promise<void> {
    return new Promise((resolve) => this.scene.tweens.addCounter({ from: 0, to: 1, duration, onUpdate: (tween) => step(tween.getValue()!), onComplete: () => resolve() }));
  }

  private tween(config: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise((resolve) => this.scene.tweens.add({ ...config, onComplete: () => resolve() }));
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.scene.time.delayedCall(ms, resolve));
  }
}

/** About where a mouth would be. */
const mouthOf = ({ feet, height }: Spot): number => feet - height * 0.55;
