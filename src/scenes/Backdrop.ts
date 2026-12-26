import Phaser from 'phaser';
import { hash } from '../art/colour.ts';
import { HORIZON } from '../art/skies.ts';
import { scenery, texture } from '../art/textures.ts';
import type { Sky } from '../data/map.ts';
import { calm, pageSize } from './screen.ts';

/** What the wind carries: in which colours, and whether it falls or floats. */
export const DRIFT: Record<Sky, { colours: readonly number[]; glows?: true }> = {
  meadow: { colours: [0xffffff, 0xffd9e6, 0xfff0c0] },
  gold: { colours: [0xffe9a0, 0xf5cf6a, 0xffffff] },
  jungle: { colours: [0xc8f07a, 0xffd36a, 0xff9ab0] },
  town: { colours: [0xffb060, 0xffd9a0, 0xe88a5a] },
  heights: { colours: [0xffb868, 0xf08a5a, 0xfff0c8, 0xe0609a] },
  falls: { colours: [0xffffff, 0xd8f6ff, 0xb8e8f4] },
  winter: { colours: [0xffffff, 0xf2f6ff, 0xe4ecfa] },
  night: { colours: [0x9af5d8, 0xe8ffa8, 0xaee6ff], glows: true },
  summit: { colours: [0xffd34a, 0xfff2b8, 0xffb3c4], glows: true },
  equinox: { colours: [0xffe9a0, 0x7affc8, 0xfff6d8], glows: true },
  abyss: { colours: [0x7af0ff, 0xc8fff4, 0x3ab8ff], glows: true },
  styx: { colours: [0xffb46a, 0xfff0d0, 0xb8a0ff], glows: true },
  eclipse: { colours: [0xff6a2a, 0xffc060, 0xff3a1a], glows: true },
};
const PETALS = 22;
const GUSTS = 4;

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

  constructor(scene: Phaser.Scene, place: Sky) {
    this.scene = scene;
    this.place = place;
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
  }

  layout(): void {
    const { width, height } = pageSize(this.scene);
    const { sky, land, clouds, patch } = scenery(this.scene, this.place, width / height);
    this.sky.setTexture(sky).setDisplaySize(width, height);
    this.land.setTexture(land).setDisplaySize(width, height);
    this.clouds.forEach((cloud, i) => cloud.setTexture(clouds[i]!));
    for (const spot of Object.values(this.patches)) spot.setTexture(patch);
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
    this.petals.forEach((petal, i) => {
      const luck = (salt: number) => hash(i, salt, 13);
      const speed = glows ? 6 : 26 + luck(1) * 34;
      const x = ((luck(2) * (width + 60) + seconds * speed) % (width + 60)) - 30;
      const fall = glows ? luck(3) * height : (luck(3) * height + seconds * (9 + luck(4) * 10)) % (height + 40);
      const sway = Math.sin(seconds * (0.7 + luck(5)) + i) * (glows ? 16 : 10);
      petal.setPosition(x, fall + sway).setScale(glows ? 0.2 + luck(6) * 0.3 : 0.4 + luck(6) * 0.5).setRotation(seconds * (luck(7) - 0.3) * 1.6 + i);
      petal.setAlpha(glows ? 0.2 + 0.75 * Math.max(0, Math.sin(seconds * (0.8 + luck(8)) + i * 2)) : 0.9);
    });
  }
}
