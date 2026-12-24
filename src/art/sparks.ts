import type Phaser from 'phaser';
import type { ElementId } from '../core/types.ts';
import { hash } from './colour.ts';

/*
 * Everything that flies around in a fight. White with a grey rim, so that a tint gives it a colour and a darker edge of the same colour:
 * without the edge, light on a sunny meadow is hardly there at all.
 */
type Brush = (ctx: CanvasRenderingContext2D, size: number) => void;

const LIGHT = '#ffffff';
const EDGE = '#8c8c8c';
/** Fills a shape and gives it its rim. The shape is drawn around the middle, from -1 to 1. */
const solid = (shape: (ctx: CanvasRenderingContext2D) => void, rim = 0.16): Brush => (ctx, size) => {
  ctx.translate(size / 2, size / 2);
  ctx.scale(size / 2.3, size / 2.3);
  ctx.beginPath();
  shape(ctx);
  ctx.closePath();
  const shine = ctx.createRadialGradient(-0.25, -0.3, 0, 0, 0, 1.2);
  shine.addColorStop(0, LIGHT);
  shine.addColorStop(1, '#cfcfcf');
  ctx.fillStyle = shine;
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = rim;
  ctx.lineJoin = 'round';
  ctx.fill();
  ctx.stroke();
};
const polygon = (...points: readonly (readonly [number, number])[]) => (ctx: CanvasRenderingContext2D) => points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
const star = (tips: number, inner: number) =>
  polygon(...Array.from({ length: tips * 2 }, (_, i) => {
    const [r, angle] = [i % 2 ? inner : 1, (i / tips) * Math.PI - Math.PI / 2];
    return [Math.cos(angle) * r, Math.sin(angle) * r] as const;
  }));
/** Round at the bottom, pointed at the top. Upside down it is a drop, the other way up a flame. */
const tear = (lean: number) => (ctx: CanvasRenderingContext2D) => {
  ctx.moveTo(lean, -1);
  ctx.bezierCurveTo(0.35 + lean, -0.3, 0.75, 0, 0.62, 0.45);
  ctx.bezierCurveTo(0.45, 1.05, -0.45, 1.05, -0.62, 0.45);
  ctx.bezierCurveTo(-0.75, 0, -0.35, -0.3, lean, -1);
};

/** One small thing per element. */
const MOTES: Record<ElementId, Brush> = {
  plain: solid(star(4, 0.32)),
  ember: solid(tear(0.3)),
  moss: solid((ctx) => {
    ctx.moveTo(-1, 0.1);
    ctx.quadraticCurveTo(-0.2, -0.9, 1, -0.1);
    ctx.quadraticCurveTo(0, 0.8, -1, 0.1);
    ctx.moveTo(-0.8, 0.08);
    ctx.lineTo(0.7, -0.08);
  }),
  tide: solid(tear(0)),
  gale: solid((ctx) => {
    ctx.moveTo(-1, 0.25);
    ctx.quadraticCurveTo(0.1, -0.6, 1, -0.2);
    ctx.quadraticCurveTo(0.1, -0.1, -1, 0.25);
  }, 0.08),
  stone: solid(polygon([-0.8, -0.3], [-0.2, -0.9], [0.75, -0.55], [0.95, 0.35], [0.2, 0.9], [-0.7, 0.6])),
  iron: solid(polygon([-1, -0.45], [-0.75, -0.45], [-0.75, -0.16], [0.6, -0.16], [1, 0], [0.6, 0.16], [-0.75, 0.16], [-0.75, 0.45], [-1, 0.45])),
  dusk: solid((ctx) => {
    ctx.arc(0, 0, 0.95, 0.6, Math.PI * 1.55);
    ctx.quadraticCurveTo(-0.5, 0.1, 0.78, 0.54);
  }),
  lore: (ctx, size) => {
    solid(polygon([-0.65, -0.85], [0.75, -0.75], [0.65, 0.85], [-0.75, 0.75]), 0.1)(ctx, size);
    ctx.lineWidth = 0.09;
    for (let y = -0.45; y < 0.6; y += 0.3) ctx.strokeRect(-0.42, y, 0.8 - hash(y, 1) * 0.4, 0.001);
  },
  brew: (ctx, size) => {
    solid((c) => c.arc(0, 0, 0.85, 0, Math.PI * 2), 0.2)(ctx, size);
    ctx.fillStyle = LIGHT;
    ctx.beginPath();
    ctx.ellipse(-0.3, -0.35, 0.26, 0.16, -0.7, 0, Math.PI * 2);
    ctx.fill();
  },
};

const fade = (ctx: CanvasRenderingContext2D, stops: readonly (readonly [number, number])[], gradient: CanvasGradient): CanvasGradient => {
  for (const [at, alpha] of stops) gradient.addColorStop(at, `rgba(255, 255, 255, ${alpha})`);
  ctx.fillStyle = gradient;
  return gradient;
};

const SHAPES = {
  ring: (ctx, size) => {
    const half = size / 2;
    fade(ctx, [[0.62, 0], [0.8, 0.45], [0.88, 1], [0.93, 0.85], [1, 0]], ctx.createRadialGradient(half, half, 0, half, half, half));
    ctx.fillRect(0, 0, size, size);
  },
  /** A cut: a crescent of light, thick in the middle and gone at both ends. */
  cut: (ctx, size) => {
    ctx.translate(size / 2, size / 2);
    ctx.scale(size / 2, size / 2);
    ctx.beginPath();
    ctx.moveTo(-0.95, 0.35);
    ctx.quadraticCurveTo(0, -0.75, 0.95, 0.35);
    ctx.quadraticCurveTo(0, -0.38, -0.95, 0.35);
    fade(ctx, [[0, 0], [0.3, 0.9], [0.6, 1], [1, 0.1]], ctx.createLinearGradient(-1, 0, 1, 0));
    ctx.fill();
  },
  /** Light that stands on the ground. */
  beam: (ctx, size) => {
    const across = ctx.createLinearGradient(0, 0, size, 0);
    fade(ctx, [[0.08, 0], [0.35, 0.55], [0.5, 1], [0.65, 0.55], [0.92, 0]], across);
    ctx.fillRect(0, 0, size, size);
    ctx.globalCompositeOperation = 'destination-in';
    fade(ctx, [[0, 0], [0.35, 0.8], [1, 1]], ctx.createLinearGradient(0, 0, 0, size));
    ctx.fillRect(0, 0, size, size);
  },
  /** A flash with long, uneven rays. No outline: it is light, and not a sticker. */
  crash: (ctx, size) => {
    const half = size / 2;
    ctx.translate(half, half);
    ctx.scale(half, half);
    ctx.beginPath();
    polygon(...Array.from({ length: 26 }, (_, i) => {
      const [r, angle] = [i % 2 ? 0.26 : 0.55 + hash(i, 4, 33) * 0.45, (i / 26) * Math.PI * 2];
      return [Math.cos(angle) * r, Math.sin(angle) * r] as const;
    }))(ctx);
    ctx.closePath();
    fade(ctx, [[0, 1], [0.35, 1], [0.7, 0.7], [1, 0]], ctx.createRadialGradient(0, 0, 0, 0, 0, 1));
    ctx.fill();
  },
  crystal: (ctx, size) => {
    solid(polygon([0, -1], [0.42, -0.45], [0.36, 0.8], [0, 1], [-0.36, 0.8], [-0.42, -0.45]), 0.08)(ctx, size);
    ctx.fillStyle = 'rgba(110, 110, 110, 0.45)';
    ctx.beginPath();
    polygon([0, -1], [0.42, -0.45], [0.36, 0.8], [0, 1], [0.08, -0.35])(ctx);
    ctx.fill();
  },
  jaw: solid((ctx) => {
    ctx.moveTo(-1, 0.05);
    ctx.quadraticCurveTo(0, -1.25, 1, 0.05);
    for (const [x, down, back] of [[0.84, 0.32, 0.7], [0.52, 0.85, 0.36], [0.2, 0.3, 0], [-0.2, 0.3, -0.36], [-0.52, 0.85, -0.7], [-0.84, 0.32, -1]] as const) {
      ctx.lineTo(x, down);
      ctx.lineTo(back, back === -1 ? 0.05 : -0.18);
    }
  }, 0.06),
  /** Seen from the side, one turn of a whirlwind. */
  turn: (ctx, size) => {
    ctx.translate(size / 2, size / 2);
    ctx.scale(size / 2, size / 2);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 1.7;
      ctx.beginPath();
      ctx.ellipse(0, 0, 0.92, 0.3, 0, a, a + 0.24);
      ctx.strokeStyle = `rgba(255, 255, 255, ${i / 26})`;
      ctx.lineWidth = 0.03 + (i / 26) * 0.09;
      ctx.stroke();
    }
  },
  swell: (ctx, size) => {
    ctx.translate(size / 2, size / 2);
    ctx.scale(size / 2, size / 2);
    ctx.beginPath();
    ctx.moveTo(-1, 1);
    ctx.bezierCurveTo(-0.55, 0.5, -0.45, -0.75, 0.35, -0.9);
    ctx.bezierCurveTo(0.8, -0.95, 0.95, -0.6, 0.72, -0.38);
    ctx.bezierCurveTo(0.55, -0.6, 0.2, -0.5, 0.18, -0.05);
    ctx.bezierCurveTo(0.16, 0.45, 0.5, 0.8, 0.95, 1);
    fade(ctx, [[0, 1], [0.35, 0.85], [1, 0.25]], ctx.createLinearGradient(0, -1, 0, 1));
    ctx.fill();
  },
  /** The circle on the ground. The signs around it mean nothing, but they mean it very seriously. */
  circle: (ctx, size) => {
    ctx.translate(size / 2, size / 2);
    ctx.scale(size / 2.1, size / 2.1);
    ctx.strokeStyle = LIGHT;
    const round = (r: number, wide: number) => {
      ctx.lineWidth = wide;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    };
    round(0.97, 0.035);
    round(0.76, 0.02);
    round(0.3, 0.02);
    ctx.lineWidth = 0.022;
    for (const turn of [0, Math.PI / 4]) {
      ctx.beginPath();
      polygon(...[0, 1, 2, 3].map((i) => [Math.cos((i / 4) * Math.PI * 2 + turn) * 0.76, Math.sin((i / 4) * Math.PI * 2 + turn) * 0.76] as const))(ctx);
      ctx.closePath();
      ctx.stroke();
    }
    for (let i = 0; i < 20; i++) {
      ctx.save();
      ctx.rotate((i / 20) * Math.PI * 2);
      ctx.translate(0.865, 0);
      ctx.lineWidth = 0.024;
      ctx.beginPath();
      for (let k = 0; k < 4; k++) ctx[k ? 'lineTo' : 'moveTo']((hash(i, k, 21) - 0.5) * 0.11, (hash(i, k, 22) - 0.5) * 0.13);
      ctx.stroke();
      ctx.restore();
    }
  },
} satisfies Record<string, Brush>;
export type Shape = keyof typeof SHAPES;

function paint(scene: Phaser.Scene, key: string, size: number, brush: Brush): string {
  if (!scene.textures.exists(key)) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    brush(canvas.getContext('2d')!, size);
    scene.textures.addCanvas(key, canvas)!.setFilter(0);
  }
  return key;
}
export const SHAPE_SIZE = 192;
export const MOTE_SIZE = 40;
export const shape = (scene: Phaser.Scene, name: Shape): string => paint(scene, `shape/${name}`, SHAPE_SIZE, SHAPES[name]);
export const mote = (scene: Phaser.Scene, element: ElementId): string => paint(scene, `mote/${element}`, MOTE_SIZE, MOTES[element]);
