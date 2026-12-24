import Phaser from 'phaser';
import { texture } from '../art/textures.ts';
import type { SpeciesId } from '../core/types.ts';
import { SPECIES } from '../data/creatures.ts';
import type { Ui } from '../ui/ui.ts';

export interface EvolutionData {
  from: SpeciesId;
  into: SpeciesId;
  done: () => void;
}

const INK = 0x23263a;

/**
 * The reward for sticking with somebody, so it gets its own stage.
 * Anticipation, change, reveal: the two shapes trade places faster and faster, then everything stops.
 */
export class EvolutionScene extends Phaser.Scene {
  private readonly ui: Ui;

  constructor(ui: Ui) {
    super('evolution');
    this.ui = ui;
  }

  create({ from, into, done }: EvolutionData): void {
    void this.perform(from, into).then(() => {
      this.scene.stop();
      done();
    });
  }

  private async perform(from: SpeciesId, into: SpeciesId): Promise<void> {
    const { width, height } = this.scale;
    const x = width / 2;
    const y = height * 0.58;
    const scale = Math.max(4, Math.round(Math.min(width, height) / 90));
    this.cameras.main.setBackgroundColor(INK);
    const glow = this.add.circle(x, y - 8 * scale, 10 * scale, 0xffd75a, 0.18);
    const sprite = this.add.image(x, y, texture.creature(from)).setOrigin(0.5, 1).setScale(scale);

    await this.ui.announce(`${SPECIES[from].name} is changing...`);
    // Repeated flashing can be unpleasant or worse, so with reduced motion it simply fades from one to the other.
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      await this.tween({ targets: sprite, alpha: 0, duration: 500 });
      sprite.setTexture(texture.creature(into));
      await this.tween({ targets: sprite, alpha: 1, duration: 500 });
    } else {
      this.tweens.add({ targets: glow, scale: 1.7, alpha: 0.4, duration: 2100, ease: 'Sine.in' });
      sprite.setTintMode(Phaser.TintModes.FILL).setTint(0xfdf9f0);
      // Never faster than three swaps a second.
      for (const pause of [520, 460, 400, 350, 340]) {
        sprite.setTexture(texture.creature(into));
        await this.wait(pause / 2);
        sprite.setTexture(texture.creature(from));
        await this.wait(pause / 2);
      }
      sprite.setTexture(texture.creature(into)).setScale(scale * 1.25);
      await this.wait(260);
      sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      this.sparks(x, y - 9 * scale, scale);
      await this.tween({ targets: sprite, scale, duration: 260, ease: 'Back.out' });
    }
    await this.ui.say('', [`${SPECIES[from].name} is now a ${SPECIES[into].name}!`, SPECIES[into].job]);
  }

  private sparks(x: number, y: number, scale: number): void {
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2;
      const spark = this.add.rectangle(x, y, scale, scale, i % 2 ? 0xffd75a : 0xfdf9f0);
      this.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * scale * 19,
        y: y + Math.sin(angle) * scale * 15,
        alpha: 0,
        duration: 650,
        ease: 'Quad.out',
      });
    }
  }

  private tween(config: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise((resolve) => this.tweens.add({ ...config, onComplete: () => resolve() }));
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve));
  }
}
