import type Phaser from 'phaser';
import { PROJECTIONS, TILE, type View } from '../core/projection.ts';
import type { Cell } from '../core/world.ts';

const KEY = 'darkness';
const NIGHT = '#0c0f22';
const GLOW = 'rgba(255, 176, 72, 0.09)';
const EMBERS = 'rgba(255, 164, 70, 0.13)';
/** The camera can move a little between drawing this and showing it. */
const MARGIN = 24;

/** In pixels on the map. The radius is in tiles, like in the rules. */
export interface Glow {
  x: number;
  y: number;
  radius: number;
}

/**
 * A sheet of night over the picture, with holes where there is light. It is drawn at the size of the art, a few hundred
 * pixels across, and only when something has moved. Standing still costs nothing, and phones are grateful for that.
 */
export class Darkness {
  private readonly scene: Phaser.Scene;
  private readonly sheet: Phaser.GameObjects.Image;
  private drawn = '';

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.sheet = scene.add.image(0, 0, '__DEFAULT').setOrigin(0).setDepth(1_000_000).setVisible(false);
  }

  hide(): void {
    this.sheet.setVisible(false);
  }

  /** `size` is that of the map, in tiles. `glints` are things you can just about make out from far away: the next lamp post,
   * for example. Snow would be blinding under a lamp, so there it stays darker, and takes on more of the colour. */
  draw(view: View, size: Cell, darkness: number, glows: readonly Glow[], glints: readonly Glow[], onSnow = false): void {
    const camera = this.scene.cameras.main;
    const width = Math.ceil(camera.displayWidth) + MARGIN * 2;
    const height = Math.ceil(camera.displayHeight) + MARGIN * 2;
    const scrollX = camera.useBounds ? camera.clampX(camera.scrollX) : camera.scrollX;
    const scrollY = camera.useBounds ? camera.clampY(camera.scrollY) : camera.scrollY;
    const left = Math.floor(scrollX + (camera.width - camera.displayWidth) / 2) - MARGIN;
    const top = Math.floor(scrollY + (camera.height - camera.displayHeight) / 2) - MARGIN;

    const now = JSON.stringify([view, size, darkness, glows, glints, onSnow, left, top, width, height]);
    this.sheet.setPosition(left, top).setVisible(true);
    if (now === this.drawn) return;
    this.drawn = now;

    const texture = this.canvas(width, height);
    const ctx = texture.context;
    // A circle on the ground is an ellipse in isometric: that is what the projection does to it.
    const [wide, high] = view === 'iso' ? [Math.SQRT2, Math.SQRT1_2] : [1, 1];
    const spot = ({ x, y }: Glow, tiles: number) => {
      ctx.beginPath();
      ctx.ellipse(x - left, y - top, tiles * TILE * wide, tiles * TILE * high, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha = darkness;
    ctx.fillStyle = NIGHT;
    ctx.fillRect(0, 0, width, height);
    // Three steps instead of a smooth gradient: it suits the pixels.
    ctx.globalCompositeOperation = 'destination-out';
    for (const glow of glows) {
      for (const [extra, alpha] of [[0.95, 0.4], [0.5, 0.6], [0, 1]] as const) {
        ctx.globalAlpha = alpha * (onSnow ? 0.42 : 1);
        spot(glow, glow.radius + extra);
      }
    }
    ctx.globalAlpha = 0.45;
    for (const glint of glints) spot(glint, glint.radius);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = onSnow ? EMBERS : GLOW;
    // Lamplight colours the ground, not the nothing next to it.
    ctx.save();
    ctx.beginPath();
    for (const [x, y] of [[0, 0], [size.x, 0], [size.x, size.y], [0, size.y]] as const) {
      const corner = PROJECTIONS[view].toScreen({ x: x - 0.5, y: y - 0.5 });
      ctx.lineTo(corner.x - left, corner.y - top);
    }
    ctx.clip();
    for (const glow of glows) for (const share of [0.9, 0.55, 0.25]) spot(glow, glow.radius * share);
    ctx.restore();
    texture.refresh();
  }

  private canvas(width: number, height: number): Phaser.Textures.CanvasTexture {
    const { textures } = this.scene;
    const old = textures.exists(KEY) ? (textures.get(KEY) as Phaser.Textures.CanvasTexture) : undefined;
    if (old && old.width === width && old.height === height) return old;
    if (old) textures.remove(KEY);
    const texture = textures.createCanvas(KEY, width, height)!;
    this.sheet.setTexture(KEY);
    return texture;
  }
}
