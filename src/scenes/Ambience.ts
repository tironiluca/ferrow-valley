import Phaser from 'phaser';
import { hash } from '../art/colour.ts';
import { texture } from '../art/textures.ts';
import { toward, type Air } from '../core/air.ts';
import type { MapId, Scenery } from '../data/map.ts';
import { DRIFT, FALLING, gradeOf, MAX_BANKS, MAX_CLOUDS, MAX_DROPS, MAX_FIREFLIES, MAX_PARTICLES, MAX_RINGS, WEATHER, weatherVisibility } from './atmosphere.ts';
import { Daylight, type Glowing } from './Daylight.ts';
import { calm } from './screen.ts';

/** Over the trees, and under the night. Things that glow are over the night, because that is what glowing is for. */
const OVER_TREES = 900_000;
const OVER_NIGHT = 1_100_000;
/** How long the sky takes for most of the way to something new, if the story is what has changed it. */
const TURNS_MS = 4_000;
/** After this long you have been somewhere else, and it has changed in the meantime. */
const AWAY_MS = 3_000;
const FLAME = 0xffa04a;

export interface Surroundings {
  map: MapId;
  /** Undefined indoors: there is no weather. */
  place: Scenery | undefined;
  /** What the sky is doing right now, or undefined if this map has no part in it. */
  air: () => Air | undefined;
  lights: readonly Glowing[];
}

/**
 * Weather for the map: shadows of clouds you can't see, whatever the wind has picked up, light from one side, and whatever the sky is up to.
 * It hangs in the world and not on the glass, so it stays where it is when you walk past. When it drifts out on one side, it comes back in on the other.
 */
export class Ambience {
  private readonly scene: Phaser.Scene;
  private readonly clouds: Phaser.GameObjects.Image[];
  private readonly petals: Phaser.GameObjects.Image[];
  private readonly light: Phaser.GameObjects.Image;
  private readonly banks: Phaser.GameObjects.Image[];
  private readonly drops: Phaser.GameObjects.Image[];
  private readonly rings: Phaser.GameObjects.Image[];
  private readonly fireflies: Phaser.GameObjects.Image[];
  private readonly daylight: Daylight;
  /** The air around a flame, which is all of a lamp that you see from the front. */
  private readonly flames: Phaser.GameObjects.Image[] = [];
  private around: Surroundings | undefined;
  /** What you see, which takes a moment to catch up with what is. */
  private shown: Air | undefined;
  private seen = 0;
  private quiet = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const image = (key: string, depth: number) => scene.add.image(0, 0, key).setDepth(depth).setVisible(false);
    this.clouds = Array.from({ length: MAX_CLOUDS }, () => image(texture.shade, OVER_TREES).setTint(0x14264e));
    this.light = image(texture.sun, OVER_TREES + 1).setOrigin(0).setBlendMode(Phaser.BlendModes.ADD);
    this.petals = Array.from({ length: MAX_PARTICLES }, () => image(texture.petal, OVER_TREES + 2));
    this.rings = Array.from({ length: MAX_RINGS }, () => image(texture.ring, OVER_TREES + 3).setTint(0xe6f6ff));
    this.drops = Array.from({ length: MAX_DROPS }, () => image(texture.drop, OVER_TREES + 4));
    this.banks = Array.from({ length: MAX_BANKS }, () => image(texture.bank, OVER_TREES + 5).setTint(0xe9f1f2));
    this.daylight = new Daylight(scene, OVER_TREES + 6);
    this.fireflies = Array.from({ length: MAX_FIREFLIES }, () => image(texture.glow, OVER_NIGHT));
  }

  /** What the sky looks like at the moment, for whoever is about to draw the same place from closer up. */
  get air(): Air | undefined {
    return this.shown;
  }

  /** Call it on every new map, and whenever this one is drawn again. */
  settle(around: Surroundings): void {
    const { map, place, air, lights } = around;
    // The same map after something has happened on it: then the sky turns slowly. Through a door, it simply is what it is.
    if (map !== this.around?.map) this.shown = air();
    this.around = around;
    this.quiet = calm();
    const weather = place && WEATHER[place];
    if (weather) {
      for (const cloud of this.clouds) cloud.setTint(weather.shade[0]).setAlpha(weather.shade[1]);
      this.light.setTint(weather.sun[0]).setAlpha(weather.sun[1]);
      this.petals.forEach((petal, i) => {
        const { colours } = DRIFT[place];
        petal.setTexture(texture[weather.carrier === 'mist' ? 'puff' : weather.carrier]).setTint(colours[i % colours.length]!)
          .setDepth(weather.carrier === 'glow' ? OVER_NIGHT : OVER_TREES + 2);
      });
      const { colours } = DRIFT.night;
      this.fireflies.forEach((fly, i) => fly.setTint(colours[(i + 1) % colours.length]!));
      for (const drop of this.drops) drop.setTexture(place === 'winter' ? texture.petal : texture.drop).setTint(place === 'winter' ? 0xffffff : 0xcfe8ff);
    }
    while (this.flames.length < lights.length) this.flames.push(this.scene.add.image(0, 0, texture.glow).setDepth(OVER_TREES + 7).setBlendMode(Phaser.BlendModes.ADD).setTint(FLAME));
    this.flames.forEach((flame, i) => {
      flame.setVisible(false);
      const spot = lights[i];
      if (spot) flame.setPosition(spot.x, spot.y).setDisplaySize(spot.size * 0.4, spot.size * 0.4);
    });
    this.visibility();
  }

  private visibility(): void {
    const { clouds, particles, sun } = weatherVisibility(this.around?.place, this.quiet);
    this.clouds.forEach((cloud, i) => cloud.setVisible(i < clouds));
    this.petals.forEach((petal, i) => petal.setVisible(i < particles));
    this.light.setVisible(sun);
  }

  /** `carried` is the light that walks with you, if somebody in the party has one. */
  move(now: number, carried?: Glowing): void {
    const { around } = this;
    if (!around) return;
    const passed = now - this.seen;
    this.seen = now;
    const real = around.air();
    this.shown = real && this.shown && passed < AWAY_MS ? toward(this.shown, real, 1 - Math.exp(-passed / TURNS_MS)) : real;
    const { place } = around;
    if (!place) return this.rest();
    const { x: left, y: top, width, height } = this.scene.cameras.main.worldView;
    const quiet = calm();
    if (quiet !== this.quiet) {
      this.quiet = quiet;
      this.visibility();
    }
    const seconds = quiet ? 0 : now / 1000;
    const weather = WEATHER[place];
    const wrap = (at: number, from: number, room: number, margin: number) => from - margin + Phaser.Math.Wrap(at - from, 0, room + margin * 2);
    const sample = ([min, max]: readonly [number, number], share: number) => min + (max - min) * share;
    const { dark, cloud: grey, wet, fog } = this.shown ?? { dark: 0, cloud: 0, wet: 0, fog: 0 };
    /** No sun, no shadows. In fog and rain that is also two big sheets less to draw, just when there are others. */
    const sunny = (1 - dark) * (1 - Math.max(grey, fog));

    this.light.setPosition(left, top).setDisplaySize(width, height).setAlpha(weather.sun[1] * sunny);
    this.clouds.forEach((cloud, i) => {
      if (!cloud.visible) return;
      const luck = (salt: number) => hash(i, salt, 71);
      // Far enough apart that there is always more sun than shade.
      const [roomX, roomY] = [Math.max(width, 520), Math.max(height, 420)];
      cloud.setPosition(wrap(luck(1) * 2000 + seconds * (5 + luck(2) * 2), left, roomX, 150), wrap(luck(3) * 2000 + seconds * 1.4, top, roomY, 90));
      cloud.setDisplaySize(190 + luck(4) * 100, 90 + luck(5) * 50).setAlpha(weather.shade[1] * sunny);
    });
    const glows = weather.carrier === 'glow';
    const mist = weather.carrier === 'mist';
    // Petals don't fly in the rain, and at night other things do.
    const flying = weather.opacity * (mist || glows || place === 'winter' ? 1 : (1 - wet) * (1 - dark * 0.9));
    this.petals.forEach((petal, i) => {
      if (!petal.visible) return;
      const luck = (salt: number) => hash(i, salt, 72);
      const fast = sample(weather.wind, luck(1));
      const fall = sample(weather.fall, luck(2));
      const x = wrap(luck(3) * 1000 + seconds * fast, left, width, mist ? 32 : 12);
      const y = wrap(luck(4) * 1000 + seconds * fall, top, height, mist ? 32 : 12) + Math.sin(seconds * (0.7 + luck(5)) + i) * weather.sway;
      petal.setPosition(x, y).setScale(sample(weather.size, luck(6))).setRotation(mist ? 0 : seconds * (luck(7) - 0.3) * 1.6 + i);
      petal.setAlpha(flying * (glows ? 0.20 + 0.8 * Math.max(0, Math.sin(seconds * (0.7 + luck(8)) + i * 2)) : 1));
    });

    const winter = place === 'winter';
    const falling = quiet ? 0 : wet;
    const { fall, wind, size, sway, opacity } = FALLING[winter ? 'snow' : 'rain'];
    this.drops.forEach((drop, i) => {
      // It begins with a few, and not with all of them, only paler.
      const there = Phaser.Math.Clamp(falling * MAX_DROPS - i, 0, 1);
      drop.setVisible(there > 0);
      if (there === 0) return;
      const luck = (salt: number) => hash(i, salt, 73);
      const [speed, drift] = [sample(fall, luck(1)), sample(wind, luck(2))];
      const x = wrap(luck(3) * 1000 + seconds * drift, left, width, 16) + Math.sin(seconds * (0.6 + luck(5)) + i) * sway;
      drop.setPosition(x, wrap(luck(4) * 1000 + seconds * speed, top, height, 16)).setAlpha(there * opacity);
      if (winter) drop.setScale(sample(size, luck(6))).setRotation(i);
      else drop.setDisplaySize(1.5, 17 * sample(size, luck(6))).setRotation(-drift / speed);
    });
    this.rings.forEach((ring, i) => {
      const there = winter ? 0 : Phaser.Math.Clamp(falling * MAX_RINGS - i, 0, 1);
      ring.setVisible(there > 0);
      if (there === 0) return;
      const beat = seconds / 0.7 + i / MAX_RINGS;
      const [round, share] = [Math.floor(beat), beat % 1];
      ring.setPosition(wrap(hash(i, round % 997, 74) * 3000, left, width, 4), wrap(hash(i, round % 991, 75) * 3000, top, height, 4));
      ring.setDisplaySize(2 + share * 6, 1 + share * 3).setAlpha(there * 0.6 * (1 - share));
    });
    this.banks.forEach((bank, i) => {
      bank.setVisible(fog > 0.01);
      if (fog <= 0.01) return;
      const luck = (salt: number) => hash(i, salt, 76);
      const [roomX, roomY] = [Math.max(width, 420), Math.max(height, 300)];
      bank.setPosition(wrap(luck(1) * 2000 + seconds * (3 + luck(2) * 5), left, roomX, 160), wrap(((i + luck(3) * 0.6) / MAX_BANKS) * (roomY + 120), top, roomY, 60));
      bank.setDisplaySize(260 + luck(4) * 140, 90 + luck(5) * 60).setAlpha(fog * (0.4 + luck(6) * 0.16));
    });
    this.fireflies.forEach((fly, i) => {
      const there = quiet || winter || glows ? 0 : dark * (1 - wet) * (1 - fog * 0.5);
      fly.setVisible(there > 0.01);
      if (there <= 0.01) return;
      const luck = (salt: number) => hash(i, salt, 77);
      const x = wrap(luck(1) * 1000 + Math.sin(seconds * (0.2 + luck(2) * 0.2) + i) * 26, left, width, 12);
      const y = wrap(luck(3) * 1000 + Math.sin(seconds * (0.3 + luck(4) * 0.2) + i * 2) * 16, top, height, 12);
      fly.setPosition(x, y).setScale(0.1 + luck(5) * 0.1).setAlpha(there * Math.max(0, Math.sin(seconds * (0.6 + luck(6)) + i * 2)));
    });

    // A lamp doesn't wait for midnight. It comes on when you'd start looking for the switch.
    const lit = Math.min(1, dark * 1.6);
    const { lights } = around;
    if (this.shown) this.daylight.draw(gradeOf(this.shown), carried ? [...lights, carried] : lights, lit * 0.92);
    else this.daylight.hide();
    this.flames.forEach((flame, i) => flame.setVisible(lit > 0.01 && i < lights.length).setAlpha(lit * 0.4));
  }

  /** Indoors. */
  private rest(): void {
    for (const each of [...this.drops, ...this.rings, ...this.banks, ...this.fireflies, ...this.flames]) each.setVisible(false);
    this.daylight.hide();
  }
}
