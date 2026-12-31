import Phaser from 'phaser';
import { hash } from '../art/colour.ts';
import { HORIZON } from '../art/skies.ts';
import { scenery, texture } from '../art/textures.ts';
import type { Air } from '../core/air.ts';
import type { Sky } from '../data/map.ts';
import { DRIFT, FALLING, gradeOf } from './atmosphere.ts';
import { calm, pageSize } from './screen.ts';

const PETALS = 22;
const GUSTS = 4;
const DROPS = 70;
const BANKS = 5;
/** Up here everything is about this much bigger than on the map. */
const CLOSER = 3;

/** Sky, clouds, mountains and meadow, and the wind that goes through all of it. Everything moves by the clock, so nothing has to be remembered. */
export class Backdrop {
  private readonly scene: Phaser.Scene;
  private readonly place: Sky;
  private readonly sky: Phaser.GameObjects.Image;
  private readonly land: Phaser.GameObjects.Image;
  private readonly clouds: Phaser.GameObjects.Image[];
  private readonly gusts: Phaser.GameObjects.Image[];
  private readonly petals: Phaser.GameObjects.Image[];
  readonly patches: Record<'wild' | 'ally', Phaser.GameObjects.Image>;
  private readonly air: Air | undefined;
  private readonly light: Phaser.GameObjects.Rectangle;
  private readonly drops: Phaser.GameObjects.Image[];
  private readonly banks: Phaser.GameObjects.Image[];

  /** `air`: what the sky was doing when it began. A fight is short, so it stays like that. */
  constructor(scene: Phaser.Scene, place: Sky, air?: Air) {
    this.scene = scene;
    this.place = place;
    this.air = air;
    const image = (depth: number) => scene.add.image(0, 0, '__DEFAULT').setOrigin(0).setDepth(depth);
    this.sky = image(-9);
    this.clouds = [0, 1, 2].map(() => image(-8).setOrigin(0.5, 1));
    this.land = image(-7);
    const windy = calm() ? 0 : 1;
    this.gusts = Array.from({ length: GUSTS * windy }, () => image(-6).setTexture(texture.gust).setOrigin(0.5).setBlendMode(Phaser.BlendModes.ADD));
    this.patches = { wild: image(-5).setOrigin(0.5), ally: image(-5).setOrigin(0.5) };
    const { colours, glows } = DRIFT[place];
    this.petals = Array.from({ length: PETALS * windy }, (_, i) =>
      image(i % 3 === 0 ? 9 : -4).setTexture(glows ? texture.glow : texture.petal).setOrigin(0.5).setTint(colours[i % colours.length]!));
    // Behind everybody: what is going on out there is no reason to lose sight of who you are talking to.
    const [red, green, blue] = air ? gradeOf(air) : [1, 1, 1];
    this.light = scene.add.rectangle(0, 0, 16, 16, Phaser.Display.Color.GetColor(red * 255, green * 255, blue * 255)).setOrigin(0).setDepth(-4.5).setBlendMode(Phaser.BlendModes.MULTIPLY).setVisible(red < 1);
    const snowy = place === 'winter';
    this.drops = Array.from({ length: Math.round(DROPS * windy * (air?.wet ?? 0)) }, (_, i) => image(i % 5 === 0 ? 9 : -4).setTexture(snowy ? texture.petal : texture.drop).setOrigin(0.5).setTint(snowy ? 0xffffff : 0xcfe8ff));
    this.banks = Array.from({ length: air && air.fog > 0.05 ? BANKS : 0 }, () => image(-4.2).setTexture(texture.bank).setOrigin(0.5).setTint(0xe9f1f2));
  }

  layout(): void {
    const { width, height } = pageSize(this.scene);
    const { sky, land, clouds, patch } = scenery(this.scene, this.place, width / height);
    this.sky.setTexture(sky).setDisplaySize(width, height);
    this.land.setTexture(land).setDisplaySize(width, height);
    this.clouds.forEach((cloud, i) => cloud.setTexture(clouds[i]!));
    for (const spot of Object.values(this.patches)) spot.setTexture(patch);
    this.light.setSize(width, height);
    this.move(this.scene.time.now);
  }

  move(now: number): void {
    const { width, height } = pageSize(this.scene);
    const seconds = calm() ? 0 : now / 1000;
    const horizon = height * HORIZON;
    this.clouds.forEach((cloud, i) => {
      const size = [1.25, 0.85, 1.05][i]! * Math.max(horizon * 0.95, Math.min(width * 0.32, horizon * 1.5));
      const room = width + size * 2;
      const x = ((width * [0.16, 0.56, 0.9][i]! + size + seconds * [3.2, 2.1, 2.6][i]!) % room) - size;
      cloud.setPosition(x, horizon * [1.02, 0.7, 0.98][i]!).setDisplaySize(size * 1.9, size);
    });
    this.gusts.forEach((gust, i) => {
      const at = (seconds * 0.11 + i / GUSTS) % 1;
      const near = hash(i, Math.floor(seconds * 0.11 + i / GUSTS), 7);
      gust.setPosition(width * (-0.4 + at * 1.8), horizon * 1.15 + near * (height - horizon) * 0.6).setDisplaySize(width * (0.35 + near * 0.5), 46 + near * 90).setAlpha(Math.sin(at * Math.PI) * (this.place === 'night' ? 0.1 : 0.2));
    });
    const { glows } = DRIFT[this.place];
    const { wet = 0, dark = 0, fog = 0 } = this.air ?? {};
    const snowy = this.place === 'winter';
    const { fall: falls, wind, size: big, sway: sways, opacity } = FALLING[snowy ? 'snow' : 'rain'];
    this.drops.forEach((drop, i) => {
      const luck = (salt: number) => hash(i, salt, 14);
      const [speed, drift] = [falls, wind].map(([min, max], n) => (min + (max - min) * luck(n + 1)) * CLOSER) as [number, number];
      const x = Phaser.Math.Wrap(luck(3) * (width + 80) + seconds * drift, 0, width + 80) - 40 + Math.sin(seconds * (0.6 + luck(5)) + i) * sways * CLOSER;
      drop.setPosition(x, Phaser.Math.Wrap(luck(4) * (height + 80) + seconds * speed, 0, height + 80) - 40).setAlpha(opacity * 0.8);
      const size = big[0] + (big[1] - big[0]) * luck(6);
      if (snowy) drop.setScale(size * CLOSER);
      else drop.setDisplaySize(2.4, 46 * size).setRotation(-drift / speed);
    });
    this.banks.forEach((bank, i) => {
      const luck = (salt: number) => hash(i, salt, 15);
      const wide = Math.max(width * 0.7, 420);
      bank.setPosition(Phaser.Math.Wrap(luck(1) * (width + wide) + seconds * (5 + luck(2) * 8), 0, width + wide) - wide / 2, horizon * (0.95 + (i / BANKS) * 0.9)).setDisplaySize(wide, horizon * 0.7).setAlpha(fog * 0.5);
    });
    // As on the map: no petals in the rain, and hardly any at night.
    const flying = glows || snowy ? 1 : (1 - wet) * (1 - dark * 0.8);
    this.petals.forEach((petal, i) => {
      const luck = (salt: number) => hash(i, salt, 13);
      const speed = glows ? 6 : 26 + luck(1) * 34;
      const x = ((luck(2) * (width + 60) + seconds * speed) % (width + 60)) - 30;
      const fall = glows ? luck(3) * height : (luck(3) * height + seconds * (9 + luck(4) * 10)) % (height + 40);
      const sway = Math.sin(seconds * (0.7 + luck(5)) + i) * (glows ? 16 : 10);
      petal.setPosition(x, fall + sway).setScale(glows ? 0.2 + luck(6) * 0.3 : 0.4 + luck(6) * 0.5).setRotation(seconds * (luck(7) - 0.3) * 1.6 + i);
      petal.setAlpha(glows ? 0.2 + 0.75 * Math.max(0, Math.sin(seconds * (0.8 + luck(8)) + i * 2)) : 0.9 * flying);
    });
  }
}
