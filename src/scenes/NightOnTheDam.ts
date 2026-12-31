import Phaser from 'phaser';
import { prepareIllustrationActions } from '../art/illustrations.ts';
import { feetOf, look, PAINTED, stamp, texture } from '../art/textures.ts';
import { balanceOf, fitOf, isOver, nightfall, rested, takeTurn, type Night, type Preparation, type Trouble, type Turn } from '../core/night.ts';
import { MAX_SPEND } from '../core/battle.ts';
import type { Light } from '../core/light.ts';
import type { Creature, SpeciesId } from '../core/types.ts';
import type { Cell } from '../core/world.ts';
import { SPECIES } from '../data/creatures.ts';
import { t } from '../text/index.ts';
import type { Option, Ui } from '../ui/ui.ts';
import { calm, shake } from './screen.ts';
import { LivingCreature } from './Actors.ts';

/*
 * The last battle, on the same picture you have been walking around in. Everybody who is standing there is there because of
 * something you did, and it would be a pity to cut away to an arena.
 * The rules are in src/core/night.ts. This only shows them.
 */

export interface DamStage extends Phaser.Scene {
  /** How dark it is, and what is still burning. Undefined: whatever the map says. */
  setNight(night: { darkness: number; lights: readonly Light[] } | undefined): void;
  screenOf(cell: Cell): Cell;
  heroSpot(): Cell;
  spriteOf(npc: 'oxbough'): Phaser.GameObjects.Sprite | undefined;
}

/** Nell brought a hundred and forty. These are the ones you can see from here. */
const LANTERNS: readonly Light[] = [[3, 6], [7, 8], [12, 9], [16, 7], [19, 8], [23, 7], [10, 12], [15, 13], [5, 12]].map(([x, y], i) => ({ cell: { x: x!, y: y! }, radius: 2 + (i % 3) * 0.4 }));
const DARK = 0.74;
/** Where somebody stands to mend the wall. A different place every hour, so you can see that it is a long wall. */
const PLACES = [15, 7, 17, 5, 14, 18, 8, 4, 16, 6] as const;
/** What the weather does to the picture. */
const WEATHER: Record<Trouble, { tint: number; key: string; speed: number; fall: number; size: number }> = {
  tide: { tint: 0x9fd8ff, key: texture.glint, speed: 30, fall: 120, size: 0.9 },
  gale: { tint: 0xe8f4ff, key: texture.petal, speed: 260, fall: 40, size: 0.7 },
  stone: { tint: 0x8d8478, key: texture.puff, speed: 12, fall: 170, size: 0.9 },
  dusk: { tint: 0x2a2f55, key: texture.puff, speed: 18, fall: 10, size: 2.4 },
  iron: { tint: 0xdff2ff, key: texture.petal, speed: 14, fall: 60, size: 0.6 },
  ember: { tint: 0xff9a3c, key: texture.petal, speed: 24, fall: -70, size: 0.6 },
};

export class NightOnTheDam {
  private readonly scene: DamStage;
  private readonly ui: Ui;
  private readonly crew: readonly Creature[];
  private readonly ready: Preparation;
  private weather: Phaser.GameObjects.Particles.ParticleEmitter | undefined;

  constructor(scene: DamStage, ui: Ui, crew: readonly Creature[], ready: Preparation) {
    this.scene = scene;
    this.ui = ui;
    this.crew = crew;
    this.ready = ready;
  }

  async perform(): Promise<void> {
    const text = t().later.night;
    // What you did beforehand is told beforehand, in one breath.
    const { mended, lit, nailed, dry } = this.ready;
    const { ready } = text;
    const brought = [...(mended > 0 ? [ready.mended(mended)] : []), ...(lit ? [ready.lit] : []), ...(nailed ? [ready.nailed] : []), ...(dry ? [ready.dry] : [])];
    await this.ui.card(text.title, text.how, text.begin);
    if (brought.length > 0) await this.ui.card(ready.title, brought, ready.go);
    this.ui.showHud(false);
    this.look();
    await this.fade(0, DARK, 1600);

    let night = nightfall(Math.random, this.ready);
    while (!isOver(night)) {
      this.ui.showNight(night);
      this.blow(night.now);
      const who = await this.choose(night);
      const turn = takeTurn(night, this.crew, who.index, who.spend, Math.random);
      await this.show(night, turn, this.crew[who.index]!);
      night = turn.night;
    }
    this.weather?.destroy();
    this.ui.showNight(undefined);
    await this.dawn();
  }

  /** The wall in the upper half, and room for the menu in the lower one. */
  private look(): void {
    const { cameras } = this.scene;
    cameras.main.stopFollow();
    const { x, y } = this.scene.screenOf({ x: 11.5, y: 7.5 });
    const visible = cameras.main.displayHeight;
    cameras.main.pan(x, y + visible * 0.2, calm() ? 0 : 1500, 'Sine.easeInOut');
  }

  private fade(from: number, to: number, duration: number): Promise<void> {
    return new Promise((done) => {
      this.scene.tweens.addCounter({
        from,
        to,
        duration: calm() ? 10 : duration,
        onUpdate: (tween) => this.scene.setNight({ darkness: tween.getValue() ?? to, lights: LANTERNS }),
        onComplete: () => {
          this.scene.setNight(to > 0 ? { darkness: to, lights: LANTERNS } : undefined);
          done();
        },
      });
    });
  }

  private blow(trouble: Trouble): void {
    this.weather?.destroy();
    if (calm()) return;
    const { tint, key, speed, fall, size } = WEATHER[trouble];
    const [from, to] = [this.scene.screenOf({ x: 0, y: 2 }), this.scene.screenOf({ x: 27, y: 12 })];
    const area = new Phaser.Geom.Rectangle(from.x, from.y, to.x - from.x, to.y - from.y);
    this.weather = this.scene.add.particles(0, 0, key, {
      frequency: 45, lifespan: 1500, tint, speedX: { min: speed * 0.5, max: speed }, speedY: { min: fall * 0.6, max: fall }, alpha: { start: 0.85, end: 0 }, scale: { start: size * 0.6, end: size * 0.3 },
      emitZone: { type: 'random', source: { getRandomPoint: (point) => area.getRandomPoint(point as Phaser.Math.Vector2) } },
    }).setDepth(1_000_001);
  }

  // ---------------------------------------------------------------- one hour

  /** The best for this hour come first. Whether they should go now is up to you, so whoever would be just as good for the next one says so. */
  private async choose(night: Night): Promise<{ index: number; spend: number }> {
    const text = t().later.night;
    const able = rested(night, this.crew).sort((a, b) => balanceOf(night, this.crew, b, 0) - balanceOf(night, this.crew, a, 0));
    const asleep = this.crew.length - able.length;
    const prompt = [text.troubles[night.now].line, text.who, ...(asleep > 0 ? [`(${text.resting(asleep)})`] : [])].join(' ');
    for (;;) {
      const options = able.map((index): Option<number> => {
        const creature = this.crew[index]!;
        const { element } = SPECIES[creature.species];
        const fits = fitOf(creature, night.now, night.ready);
        return {
          label: t().common.creature(creature.species, creature.level),
          detail: [`${text[fits]}, ${this.outcome(night, index, 0)}`, ...(fitOf(creature, night.next, night.ready) === 'good' ? [text.alsoNext] : [])].join(' · '),
          element,
          active: fits === 'good',
          picture: () => stamp(creature.species),
          value: index,
        };
      });
      const index = await this.ui.choose(prompt, options, { roster: true });
      const spend = await this.glory(night, index);
      if (spend !== undefined) return { index, spend };
    }
  }

  private outcome(night: Night, index: number, spend: number): string {
    const text = t().later.night;
    const balance = balanceOf(night, this.crew, index, spend);
    return balance > 0 ? text.mends(balance) : balance < 0 ? text.loses(-balance) : text.even;
  }

  private async glory(night: Night, index: number): Promise<number | undefined> {
    const text = t().later.night;
    const most = Math.min(night.glory, MAX_SPEND);
    if (most === 0) return 0;
    return this.ui.choose<number | undefined>(text.glory(this.crew[index]!.species), [
      ...Array.from({ length: most + 1 }, (_, n): Option<number> => ({ label: n === 0 ? text.noGlory : text.withGlory(n), detail: this.outcome(night, index, n), value: n })),
      { label: t().common.back, back: true, value: undefined },
    ], { columns: 2 });
  }

  private async show(before: Night, { night, fits, lost, gained, leaned, allRested }: Turn, creature: Creature): Promise<void> {
    const text = t().later.night;
    const { species } = creature;
    await prepareIllustrationActions([species]);
    const worker = this.goToTheWall(species, before.hour);
    await this.ui.announce(`${SPECIES[species].name} ${text.does[before.now][fits]}`);
    if (lost > 0) shake(this.scene, 260, 0.004 + lost / 6000);
    this.ui.showNight({ ...night, hour: before.hour, now: before.now, next: before.next, glory: night.glory });
    if (leaned) {
      this.lean();
      await this.ui.say('', text.leaned);
    } else if (lost > 0 || gained > 0) await this.ui.announce(lost > 0 ? text.lost(lost) : text.gained(gained));
    await this.ui.announce(text.helpers[(before.hour - 1) % text.helpers.length]!);
    if (allRested && !isOver(night)) await this.ui.announce(text.rested);
    worker.leave();
  }

  /** Whoever has the turn walks to the wall and braces for work. */
  private goToTheWall(species: SpeciesId, hour: number) {
    const { scene } = this;
    const place = PLACES[(hour - 1) % PLACES.length]!;
    const at = scene.screenOf({ x: place, y: 6 });
    const from = scene.screenOf({ x: 12, y: 11 });
    const key = look.creature(scene, species);
    const sprite = scene.add.sprite(from.x, from.y + 4, key).setOrigin(0.5, feetOf(scene, key)).setScale(PAINTED.scale).setDepth(at.y + 2);
    sprite.setFlipX(at.x > from.x);
    const actor = new LivingCreature(scene, sprite, species, false, true, hour);
    actor.prepare(['step-left', 'step-right', 'ready', 'guard']);
    const light = scene.add.image(from.x, from.y - 6, texture.glow).setTint(0xffd75a).setAlpha(0.35).setDepth(1_000_002).setScale(0.9);
    let working: Phaser.Time.TimerEvent | undefined;
    let ready = false;
    scene.tweens.add({ targets: sprite, x: at.x, y: at.y + 4, duration: 520, ease: 'Sine.inOut',
      onUpdate: (tween) => actor.walk(tween.progress, false, 2),
      onComplete: () => {
        actor.pose('guard');
        if (!calm()) working = scene.time.addEvent({ delay: 270, loop: true, callback: () => { ready = !ready; actor.pose(ready ? 'ready' : 'guard'); } });
      },
    });
    scene.tweens.add({ targets: light, x: at.x, y: at.y - 8, duration: 520, ease: 'Sine.inOut' });
    return {
      leave: () => {
        working?.remove(false);
        scene.tweens.killTweensOf([sprite, light]);
        actor.rest();
        scene.tweens.add({ targets: [sprite, light], alpha: 0, duration: 300, onComplete: () => [sprite, light].forEach((object) => object.destroy()) });
      },
    };
  }

  /** It takes half a second, and it has taken a hundred years. */
  private lean(): void {
    const body = this.scene.spriteOf('oxbough');
    if (body) this.scene.tweens.add({ targets: body, y: '-=4', duration: 380, ease: 'Sine.out', yoyo: true, hold: 900 });
  }

  // ---------------------------------------------------------------- and then it is over

  private async dawn(): Promise<void> {
    const text = t().later.night;
    const body = this.scene.spriteOf('oxbough');
    await this.fade(DARK, 0, 3600);
    await this.ui.say('', text.dawn.slice(0, 2));
    if (body) this.scene.tweens.add({ targets: body, y: '+=5', duration: 1300, ease: 'Sine.inOut' });
    await this.ui.say('', text.dawn.slice(2));
    if (body) await this.walk(body, 0, 10, 1700);
    await this.wait(900);
    await this.ui.say('', text.holds);
    await this.ui.say('', text.bell.slice(0, 1));
    await this.ring();
    await this.ui.say('', text.bell.slice(1));
    // Everything hurts, so it takes its time.
    if (body) void this.walk(body, 60, 70, 7000);
    await this.ui.say('', text.walks);
  }

  /** There is no sound in this game, so you get to see it: three rings that get wider until they have reached everybody. */
  private async ring(): Promise<void> {
    if (calm()) return;
    const { scene } = this;
    const { x, y } = scene.heroSpot();
    for (let i = 0; i < 3; i++) {
      const wave = scene.add.ellipse(x, y - 12, 1, 1).setStrokeStyle(3 - i * 0.7, 0xffd75a).setDepth(1_000_003).setAlpha(0);
      scene.tweens.addCounter({
        from: 0, to: 1, delay: i * 380, duration: 2400, ease: 'Sine.out',
        onUpdate: (tween) => {
          const at = tween.getValue() ?? 1;
          wave.setSize(16 + at * 620, 10 + at * 390).setAlpha(1 - at);
        },
        onComplete: () => wave.destroy(),
      });
    }
    await this.wait(1500);
  }

  private walk(body: Phaser.GameObjects.Sprite, dx: number, dy: number, duration: number): Promise<void> {
    return new Promise((done) => this.scene.tweens.add({
      targets: body,
      x: body.x + dx,
      y: body.y + dy,
      duration: calm() ? 10 : duration,
      onUpdate: () => body.setDepth(body.y),
      onComplete: () => done(),
    }));
  }

  private wait(ms: number): Promise<void> {
    return new Promise((done) => this.scene.time.delayedCall(ms, done));
  }
}
