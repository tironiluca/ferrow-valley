/*
 * The paint box. Flat colours, one shadow with a hard edge, and a thin line in a darker version of whatever it goes around.
 * People, the cat and everything in your satchel are painted with it. See folk.ts and goods.ts.
 */

/** A point, and whether the line has a corner there. */
export type P = readonly [x: number, y: number, corner?: 1];

type Rgb = readonly [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;
export const mix = (a: string, b: string, share: number): string => {
  const [from, to] = [rgb(a), rgb(b)];
  return `#${from.map((v, i) => Math.round(v + (to[i]! - v) * share).toString(16).padStart(2, '0')).join('')}`;
};
/** Shade is never grey. Outdoors it has some of the sky in it. */
const shadeOf = (colour: string): string => mix(mix(colour, '#6a4a9a', 0.2), '#2a1c3c', 0.16);
export const inkOf = (colour: string): string => mix(colour, '#3a1f26', 0.66);
export const INK = '#38222c';

/** A soft line through all the points. A corner is where it stops being soft. */
export function curve(points: readonly P[], closed = true): Path2D {
  const path = new Path2D();
  // Three points are a smile, not a corner with two legs.
  if (!closed && points.length === 3) {
    const [from, over, to] = points as [P, P, P];
    path.moveTo(from[0], from[1]);
    path.quadraticCurveTo(over[0] * 2 - (from[0] + to[0]) / 2, over[1] * 2 - (from[1] + to[1]) / 2, to[0], to[1]);
    return path;
  }
  const at = (i: number) => (closed ? points[(i + points.length) % points.length]! : points[Math.max(0, Math.min(points.length - 1, i))]!);
  path.moveTo(at(0)[0], at(0)[1]);
  for (let i = 0; i < points.length - (closed ? 0 : 1); i++) {
    const [before, from, to, after] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const pull = 1 / 6;
    const out = from[2] ? [0, 0] : [(to[0] - before[0]) * pull, (to[1] - before[1]) * pull];
    const into = to[2] ? [0, 0] : [(after[0] - from[0]) * pull, (after[1] - from[1]) * pull];
    path.bezierCurveTo(from[0] + out[0]!, from[1] + out[1]!, to[0] - into[0]!, to[1] - into[1]!, to[0], to[1]);
  }
  if (closed) path.closePath();
  return path;
}
export const oval = (x: number, y: number, rx: number, ry = rx, tilt = 0): Path2D => {
  const path = new Path2D();
  path.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2);
  return path;
};

export class Brush {
  readonly ctx: CanvasRenderingContext2D;
  private readonly storybook: boolean;
  constructor(ctx: CanvasRenderingContext2D, storybook = false) {
    this.ctx = ctx;
    this.storybook = storybook;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  /** One shape: its colour, its shade on the side away from the sun, and its line. */
  fill(path: Path2D, colour: string, { shade = [1.5, 0.8], line = 0.42 }: { shade?: readonly [number, number] | false; line?: number } = {}): void {
    const { ctx } = this;
    ctx.fillStyle = shade ? this.shadow(colour) : colour;
    ctx.fill(path);
    if (shade) {
      ctx.save();
      ctx.clip(path);
      ctx.translate(-shade[0], -shade[1]);
      ctx.fillStyle = colour;
      ctx.fill(path);
      ctx.restore();
    }
    if (line > 0) this.trace(path, this.outline(colour), line * (this.storybook ? 0.78 : 1));
  }
  private shadow(colour: string): string {
    return this.storybook ? mix(colour, '#716573', 0.28) : shadeOf(colour);
  }
  private outline(colour: string): string {
    return this.storybook ? mix(colour, '#493d37', 0.55) : inkOf(colour);
  }
  trace(path: Path2D, colour: string, width: number): void {
    this.ctx.strokeStyle = colour;
    this.ctx.lineWidth = width;
    this.ctx.stroke(path);
  }
  line(points: readonly P[], colour: string, width: number): void {
    this.trace(curve(points, false), colour, width);
  }
  /** Something long and round: an arm, a leg, a handle. */
  tube(points: readonly P[], colour: string, width: number): void {
    const path = curve(points, false);
    this.trace(path, this.outline(colour), width + (this.storybook ? 0.42 : 0.76));
    this.trace(path, this.shadow(colour), width);
    this.ctx.save();
    this.ctx.translate(-width * 0.14, -width * 0.08);
    this.trace(path, colour, width * (this.storybook ? 0.84 : 0.68));
    this.ctx.restore();
  }
  /** A continuous tailored or anatomical shape, not a string of round beads. Each joint has a half-width. */
  taper(joints: readonly (readonly [number, number, number])[], colour: string): void {
    if (joints.length < 2) return;
    const edge = (side: number): P[] => joints.map(([x, y, width], i) => {
      const a = joints[Math.max(0, i - 1)]!;
      const z = joints[Math.min(joints.length - 1, i + 1)]!;
      const dx = z[0] - a[0], dy = z[1] - a[1];
      const length = Math.hypot(dx, dy) || 1;
      const point: P = [x - side * dy * width / length, y + side * dx * width / length, i === 0 || i === joints.length - 1 ? 1 : undefined];
      return point;
    });
    this.fill(curve([...edge(1), ...edge(-1).reverse()]), colour, { shade: [0.65, 0.6], line: 0.34 });
  }
  glow(x: number, y: number, r: number, colour: string, alpha: number): void {
    const light = this.ctx.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, `${colour}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`);
    light.addColorStop(1, `${colour}00`);
    this.ctx.fillStyle = light;
    this.ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

/** Paints on a transparent sheet, and puts a dark edge around everything, so that nobody gets lost in the grass. */
export function sheet(scale: number, area: { x: number; y: number; width: number; height: number }, work: (b: Brush) => void, storybook = false): HTMLCanvasElement {
  const make = () => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(area.width * scale);
    canvas.height = Math.round(area.height * scale);
    return canvas;
  };
  const [painted, finished] = [make(), make()];
  const ctx = painted.getContext('2d')!;
  ctx.scale(scale, scale);
  ctx.translate(-area.x, -area.y);
  work(new Brush(ctx, storybook));
  const out = finished.getContext('2d')!;
  const edge = (storybook ? 0.22 : 0.42) * scale;
  for (let i = 0; i < 12; i++) out.drawImage(painted, Math.cos((i / 12) * Math.PI * 2) * edge, Math.sin((i / 12) * Math.PI * 2) * edge);
  out.globalCompositeOperation = 'source-in';
  out.fillStyle = storybook ? '#493d37' : INK;
  out.fillRect(0, 0, finished.width, finished.height);
  out.globalCompositeOperation = 'source-over';
  out.drawImage(painted, 0, 0);
  return finished;
}
