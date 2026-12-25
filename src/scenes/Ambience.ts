import Phaser from 'phaser';
import { hash } from '../art/colour.ts';
import { texture } from '../art/textures.ts';
import type { Scenery } from '../data/map.ts';
import { DRIFT } from './Backdrop.ts';
import { calm } from './screen.ts';

const CLOUDS = 5;
const PETALS = 20;
/** Over the trees, and under the night. Things that glow are over the night, because that is what glowing is for. */
const OVER_TREES = 900_000;
const OVER_NIGHT = 1_100_000;
/** The colour of the light, and how much of it. A town at sunset is mostly light. */
const SUN: Record<Scenery, readonly [colour: number, alpha: number]> = { meadow: [0xffeeb0, 0.2], gold: [0xffe08a, 0.26], jungle: [0xfff0a4, 0.2], town: [0xffa870, 0.34], heights: [0xffc890, 0.28], falls: [0xeaffff, 0.18], winter: [0xffe6d2, 0.16], night: [0, 0] };

/**
 * Weather for the map: shadows of clouds you can't see, whatever the wind has picked up, and light from one side.
 * It hangs in the world and not on the glass, so it stays where it is when you walk past. When it drifts out on one side, it comes back in on the other.
 */
export class Ambience {
  private readonly scene: Phaser.Scene;
  private readonly clouds: Phaser.GameObjects.Image[];
  private readonly petals: Phaser.GameObjects.Image[];
  private readonly light: Phaser.GameObjects.Image;
  private place: Scenery | undefined;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const image = (key: string, depth: number) => scene.add.image(0, 0, key).setDepth(depth).setVisible(false);
    this.clouds = Array.from({ length: CLOUDS }, () => image(texture.shade, OVER_TREES).setTint(0x14264e));
    this.light = image(texture.sun, OVER_TREES + 1).setOrigin(0).setBlendMode(Phaser.BlendModes.ADD);
    this.petals = Array.from({ length: PETALS }, () => image(texture.petal, OVER_TREES + 2));
  }

  /** Call it on every new map. Indoors there is no weather. */
  settle(place: Scenery | undefined): void {
    this.place = place;
    const sunny = place && place !== 'night';
    for (const cloud of this.clouds) cloud.setVisible(!!sunny).setAlpha(0.2);
    this.light.setVisible(!!sunny);
    if (place) this.light.setTint(SUN[place][0]).setAlpha(SUN[place][1]);
    this.petals.forEach((petal, i) => {
      petal.setVisible(!!place && !calm());
      if (!place) return;
      const { colours, glows } = DRIFT[place];
      petal.setTexture(glows ? texture.glow : texture.petal).setTint(colours[i % colours.length]!).setDepth(glows ? OVER_NIGHT : OVER_TREES + 2);
    });
  }

  move(now: number): void {
    if (!this.place) return;
    const { x: left, y: top, width, height } = this.scene.cameras.main.worldView;
    const seconds = calm() ? 0 : now / 1000;
    const around = (at: number, from: number, room: number, margin: number) => from - margin + Phaser.Math.Wrap(at - from, 0, room + margin * 2);
    this.light.setPosition(left, top).setDisplaySize(width, height);
    this.clouds.forEach((cloud, i) => {
      const luck = (salt: number) => hash(i, salt, 71);
      // Far enough apart that there is always more sun than shade.
      const [roomX, roomY] = [Math.max(width, 520), Math.max(height, 420)];
      cloud.setPosition(around(luck(1) * 2000 + seconds * (5 + luck(2) * 2), left, roomX, 150), around(luck(3) * 2000 + seconds * 1.4, top, roomY, 90));
      cloud.setDisplaySize(190 + luck(4) * 100, 90 + luck(5) * 50);
    });
    const { glows } = DRIFT[this.place];
    this.petals.forEach((petal, i) => {
      const luck = (salt: number) => hash(i, salt, 72);
      const [fast, fall] = glows ? [2.5, 0] : [9 + luck(1) * 14, 4 + luck(2) * 5];
      const x = around(luck(3) * 1000 + seconds * fast, left, width, 12);
      const y = around(luck(4) * 1000 + seconds * fall, top, height, 12) + Math.sin(seconds * (0.7 + luck(5)) + i) * (glows ? 7 : 4);
      petal.setPosition(x, y).setScale(glows ? 0.09 + luck(6) * 0.13 : 0.14 + luck(6) * 0.16).setRotation(seconds * (luck(7) - 0.3) * 1.6 + i);
      petal.setAlpha(glows ? 0.95 * Math.max(0, Math.sin(seconds * (0.7 + luck(8)) + i * 2)) : 0.85);
    });
  }
}
