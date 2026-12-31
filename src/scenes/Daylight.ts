import Phaser from 'phaser';

const KEY = 'daylight';
/** One dot of light for this many pixels on the map. Light has no edges, so nobody can tell. */
const DOT = 4;
/** The camera moves on after this has been put in its place, and nobody should see where the night ends. */
const MARGIN = 32;
/** What a lamp makes of white. It takes the place of the night instead of coming on top of it, or two lamps next to each other would bleach the snow. */
const LAMPLIGHT = '255, 228, 178';

type Rgb = readonly [red: number, green: number, blue: number];
/** On the map, in pixels. `size` is how far it lights the ground, across. */
export interface Glowing {
  x: number;
  y: number;
  size: number;
}

/**
 * The light on everything, as a small picture that the big one is multiplied with: one colour for the whole sky, and brighter where there is a
 * lamp. That way a lamp gives the grass its green back. If it only shone on top, it would cover the grass with a yellow haze.
 * It is drawn again when something about it has changed, and then it is a hundred dots across.
 */
export class Daylight {
  private readonly scene: Phaser.Scene;
  private readonly sheet: Phaser.GameObjects.Image;
  private drawn = '';

  constructor(scene: Phaser.Scene, depth: number) {
    this.scene = scene;
    this.sheet = scene.add.image(0, 0, '__DEFAULT').setOrigin(0).setDepth(depth).setBlendMode(Phaser.BlendModes.MULTIPLY).setVisible(false);
  }

  hide(): void {
    this.sheet.setVisible(false);
  }

  /** `strength`: how much of the lamplight you can see. By day that is nothing at all. */
  draw(sky: Rgb, lamps: readonly Glowing[], strength: number): void {
    if (Math.min(...sky) > 0.995) return this.hide();
    const view = this.scene.cameras.main.worldView;
    // Always on the same dots of the map, or the light would crawl over the ground as you walk.
    const [left, top] = [view.x, view.y].map((at) => Math.floor((at - MARGIN) / DOT) * DOT) as [number, number];
    const [across, down] = [view.width, view.height].map((size) => Math.ceil((size + MARGIN * 2) / DOT) + 1) as [number, number];
    const near = strength > 0.01 ? lamps.filter(({ x, y, size }) => x + size > left && x - size < left + across * DOT && y + size > top && y - size < top + down * DOT) : [];
    const base = sky.map((share) => Math.round(share * 255)).join(', ');
    const now = JSON.stringify([base, across, down, ...(near.length ? [left, top, Math.round(strength * 100), near.map(({ x, y, size }) => [Math.round(x), Math.round(y), size])] : [])]);
    this.sheet.setPosition(left, top).setVisible(true);
    if (now === this.drawn) return;
    this.drawn = now;

    const texture = this.canvas(across, down);
    const ctx = texture.context;
    ctx.fillStyle = `rgb(${base})`;
    ctx.fillRect(0, 0, across, down);
    for (const { x, y, size } of near) {
      const [cx, cy, radius] = [(x - left) / DOT, (y - top) / DOT, size / 2 / DOT];
      const light = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      for (const [at, share] of [[0, 1], [0.35, 0.72], [0.7, 0.22], [1, 0]] as const) light.addColorStop(at, `rgba(${LAMPLIGHT}, ${share * strength})`);
      ctx.fillStyle = light;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    }
    // Every time: a new picture goes back to hard edges, as everything else here has them.
    texture.refresh().setFilter(Phaser.Textures.FilterMode.LINEAR);
  }

  private canvas(width: number, height: number): Phaser.Textures.CanvasTexture {
    const { textures } = this.scene;
    const old = textures.exists(KEY) ? (textures.get(KEY) as Phaser.Textures.CanvasTexture) : undefined;
    if (old && old.width === width && old.height === height) {
      this.sheet.setTexture(KEY).setScale(DOT);
      return old;
    }
    if (old) textures.remove(KEY);
    const texture = textures.createCanvas(KEY, width, height)!;
    this.sheet.setTexture(KEY).setScale(DOT);
    return texture;
  }
}
