import Phaser from 'phaser';
import { DETAIL } from '../art/sculpt.ts';
import { battler, clearStage, feetOf } from '../art/textures.ts';
import type { SpeciesId } from '../core/types.ts';
import { stageOf } from '../data/creatures.ts';
import { t } from '../text/index.ts';
import type { Ui } from '../ui/ui.ts';
import { calm, pageSize, usePageSize } from './screen.ts';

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
    this.events.once('shutdown', () => clearStage(this));
    void this.perform(from, into).then(() => {
      this.scene.stop();
      done();
    });
  }

  private async perform(from: SpeciesId, into: SpeciesId): Promise<void> {
    usePageSize(this);
    const { width, height } = pageSize(this);
    const x = width / 2;
    const y = height * 0.58;
    /** Pixels for one unit of the drawing. */
    const unit = Math.max(1.6, Math.min(8, width / 120, height / 170));
    const scale = unit / DETAIL;
    const look = { from: battler(this, from, false), into: battler(this, into, false) };
    this.cameras.main.setBackgroundColor(INK);
    const glow = this.add.circle(x, y - 30 * unit, 38 * unit, 0xffd75a, 0.18);
    // The two pictures differ in size, so the feet have to stay put every time they swap.
    const show = (key: string) => sprite.setTexture(key).setOrigin(0.5, feetOf(this, key));
    const sprite = this.add.image(x, y, look.from).setScale(scale);
    show(look.from);

    await this.ui.announce(stageOf(from) === 0 ? t().evolution.changing(from) : t().evolution.changingAgain(from));
    // Repeated flashing can be unpleasant or worse, so with reduced motion it simply fades from one to the other.
    if (calm()) {
      await this.tween({ targets: sprite, alpha: 0, duration: 500 });
      show(look.into);
      await this.tween({ targets: sprite, alpha: 1, duration: 500 });
    } else {
      this.tweens.add({ targets: glow, scale: 1.7, alpha: 0.4, duration: 2100, ease: 'Sine.in' });
      sprite.setTintMode(Phaser.TintModes.FILL).setTint(0xfdf9f0);
      // Never faster than three swaps a second.
      for (const pause of [520, 460, 400, 350, 340]) {
        show(look.into);
        await this.wait(pause / 2);
        show(look.from);
        await this.wait(pause / 2);
      }
      show(look.into).setScale(scale * 1.15);
      await this.wait(260);
      sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      this.sparks(x, y - 32 * unit, unit * 2.5);
      await this.tween({ targets: sprite, scale, duration: 260, ease: 'Back.out' });
    }
    await this.ui.say('', [t().evolution.changed(from, into), t().jobs[into]]);
  }

  private sparks(x: number, y: number, scale: number): void {
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2;
      const spark = this.add.rectangle(x, y, scale, scale, i % 2 ? 0xffd75a : 0xfdf9f0);
      this.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * scale * 22,
        y: y + Math.sin(angle) * scale * 17,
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
