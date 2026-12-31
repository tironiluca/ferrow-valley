import Phaser from 'phaser';
import { hash } from '../art/colour.ts';
import { texture } from '../art/textures.ts';
import type { Scenery } from '../data/map.ts';
import { DRIFT, MAX_CLOUDS, MAX_PARTICLES, WEATHER, weatherVisibility } from './atmosphere.ts';
import { calm } from './screen.ts';

/** Over the trees, and under the night. Things that glow are over the night, because that is what glowing is for. */
const OVER_TREES = 900_000;
const OVER_NIGHT = 1_100_000;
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
  private quiet = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const image = (key: string, depth: number) => scene.add.image(0, 0, key).setDepth(depth).setVisible(false);
    this.clouds = Array.from({ length: MAX_CLOUDS }, () => image(texture.shade, OVER_TREES).setTint(0x14264e));
    this.light = image(texture.sun, OVER_TREES + 1).setOrigin(0).setBlendMode(Phaser.BlendModes.ADD);
    this.petals = Array.from({ length: MAX_PARTICLES }, () => image(texture.petal, OVER_TREES + 2));
  }

  /** Call it on every new map. Indoors there is no weather. */
  settle(place: Scenery | undefined): void {
    this.place = place;
    this.quiet = calm();
    const weather = place && WEATHER[place];
    if (weather) {
      for (const cloud of this.clouds) cloud.setTint(weather.shade[0]).setAlpha(weather.shade[1]);
      this.light.setTint(weather.sun[0]).setAlpha(weather.sun[1]);
      this.petals.forEach((petal, i) => {
        const { colours } = DRIFT[place!];
        petal.setTexture(texture[weather.carrier === 'mist' ? 'puff' : weather.carrier]).setTint(colours[i % colours.length]!)
          .setDepth(weather.carrier === 'glow' ? OVER_NIGHT : OVER_TREES + 2);
      });
    }
    this.visibility();
  }

  private visibility(): void {
    const { clouds, particles, sun } = weatherVisibility(this.place, this.quiet);
    this.clouds.forEach((cloud, i) => cloud.setVisible(i < clouds));
    this.petals.forEach((petal, i) => petal.setVisible(i < particles));
    this.light.setVisible(sun);
  }

  move(now: number): void {
    if (!this.place) return;
    const { x: left, y: top, width, height } = this.scene.cameras.main.worldView;
    const quiet = calm();
    if (quiet !== this.quiet) {
      this.quiet = quiet;
      this.visibility();
    }
    const seconds = quiet ? 0 : now / 1000;
    const weather = WEATHER[this.place];
    const around = (at: number, from: number, room: number, margin: number) => from - margin + Phaser.Math.Wrap(at - from, 0, room + margin * 2);
    this.light.setPosition(left, top).setDisplaySize(width, height);
    this.clouds.forEach((cloud, i) => {
      if (!cloud.visible) return;
      const luck = (salt: number) => hash(i, salt, 71);
      // Far enough apart that there is always more sun than shade.
      const [roomX, roomY] = [Math.max(width, 520), Math.max(height, 420)];
      cloud.setPosition(around(luck(1) * 2000 + seconds * (5 + luck(2) * 2), left, roomX, 150), around(luck(3) * 2000 + seconds * 1.4, top, roomY, 90));
      cloud.setDisplaySize(190 + luck(4) * 100, 90 + luck(5) * 50);
    });
    const glows = weather.carrier === 'glow';
    const mist = weather.carrier === 'mist';
    const sample = ([min, max]: readonly [number, number], share: number) => min + (max - min) * share;
    this.petals.forEach((petal, i) => {
      if (!petal.visible) return;
      const luck = (salt: number) => hash(i, salt, 72);
      const fast = sample(weather.wind, luck(1));
      const fall = sample(weather.fall, luck(2));
      const x = around(luck(3) * 1000 + seconds * fast, left, width, mist ? 32 : 12);
      const y = around(luck(4) * 1000 + seconds * fall, top, height, mist ? 32 : 12) + Math.sin(seconds * (0.7 + luck(5)) + i) * weather.sway;
      petal.setPosition(x, y).setScale(sample(weather.size, luck(6))).setRotation(mist ? 0 : seconds * (luck(7) - 0.3) * 1.6 + i);
      petal.setAlpha(weather.opacity * (glows ? 0.20 + 0.8 * Math.max(0, Math.sin(seconds * (0.7 + luck(8)) + i * 2)) : 1));
    });
  }
}
