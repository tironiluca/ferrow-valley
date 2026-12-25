import type { Facing, PersonId } from './cast.ts';

/*
 * People, painted the way animated films paint them: flat colours, one shadow with a hard edge, a thin line in a darker version of
 * whatever it goes around. The world behind them is full of texture. They aren't, and that is why you look at them first.
 *
 * What gives somebody a soul isn't the number of pixels. It is a shape you would recognise as a shadow, eyebrows with an opinion,
 * and something in their hands. So everybody here gets all three. One drawing unit is one pixel of the map's art.
 */

type P = readonly [x: number, y: number, corner?: 1];

interface Look {
  skin: string;
  hair: string;
  iris?: string;
  build: 'small' | 'slim' | 'plain' | 'broad' | 'round';
  /** Longer legs, or shorter ones. */
  tall?: number;
  eyes: 'bright' | 'calm' | 'keen' | 'tired' | 'smiling';
  brows: 'soft' | 'bushy' | 'stern' | 'worried' | 'raised';
  nose?: 'dot' | 'round' | 'long';
  mouth: 'smile' | 'small' | 'flat' | 'grin' | 'smirk';
  style: 'mop' | 'crop' | 'bob' | 'long' | 'bun' | 'braid' | 'curls' | 'wild' | 'tufts';
  freckles?: true;
  old?: true;
  glasses?: true;
  /** One eye shut, for good. */
  wink?: true;
  beard?: 'full' | 'moustache' | 'stubble';
  hat?: readonly [kind: 'helmet' | 'pan' | 'kerchief' | 'cap' | 'slouch' | 'magician' | 'band' | 'hood' | 'nemes' | 'horns' | 'crown' | 'wings' | 'crest' | 'laurel', colour: string];
  top: string;
  legs: string;
  shoes: string;
  skirt?: string;
  apron?: string;
  coat?: true;
  /** Something draped over one shoulder. Nobody who wears one has ever had to do up a button. */
  toga?: string;
  scarf?: string;
  cape?: string;
  chain?: true;
  arms?: 'down' | 'hips' | 'front' | 'raised';
  holds?: Thing;
}
type Thing =
  | 'basket' | 'spear' | 'candle' | 'mug' | 'scroll' | 'seal' | 'hammer' | 'spoon' | 'sword' | 'suitcase' | 'branch' | 'stack' | 'spindle' | 'plans' | 'purse'
  | 'trowel' | 'horn' | 'mallet' | 'jar';

const LOOKS: Record<PersonId, Look> = {
  // The helmet is a size too big and the plume is taller than the career. The eyes have read every ballad there is.
  player: { skin: '#f6cfa8', hair: '#6e4028', iris: '#3f6fa8', build: 'plain', eyes: 'bright', brows: 'raised', mouth: 'smile', style: 'mop', freckles: true, hat: ['helmet', '#b9c7d6'], top: '#3f78bd', legs: '#54597c', shoes: '#7a4e34', cape: '#d8453a' },

  odda: { skin: '#e2ae86', hair: '#efeae0', build: 'round', eyes: 'smiling', brows: 'soft', nose: 'round', mouth: 'grin', style: 'bun', old: true, hat: ['kerchief', '#cf6a4a'], top: '#c06f48', skirt: '#8a5a48', legs: '#7a5a4a', shoes: '#553828', apron: '#f8f2e4', arms: 'front', holds: 'basket' },
  pim: { skin: '#f6cfa8', hair: '#cf6428', iris: '#4f8a4a', build: 'small', eyes: 'bright', brows: 'raised', mouth: 'grin', style: 'wild', freckles: true, hat: ['cap', '#5fa55c'], top: '#f3c552', legs: '#5a7fa8', shoes: '#7a4e34', scarf: '#d8603a', arms: 'raised' },
  bram: { skin: '#b27a55', hair: '#33303f', build: 'broad', eyes: 'tired', brows: 'bushy', nose: 'round', mouth: 'flat', style: 'crop', beard: 'moustache', hat: ['slouch', '#5a5478'], top: '#7d6296', legs: '#474a68', shoes: '#3a2c3c', coat: true, holds: 'spear' },
  nell: { skin: '#cc9468', hair: '#e8a83e', iris: '#8a5a2a', build: 'plain', eyes: 'calm', brows: 'soft', mouth: 'small', style: 'braid', top: '#97505f', skirt: '#77404f', legs: '#6a3f4c', shoes: '#553828', apron: '#f8efdc', arms: 'front', holds: 'candle' },
  // His tunic is your tunic, after forty years in the sun.
  josper: { skin: '#f0c9a8', hair: '#f2efe8', build: 'slim', tall: -2, eyes: 'smiling', brows: 'bushy', nose: 'long', mouth: 'smile', style: 'tufts', old: true, beard: 'full', top: '#93abca', legs: '#8f8a9a', shoes: '#7a5a44', scarf: '#b86a5a', arms: 'front', holds: 'mug' },
  tobin: { skin: '#efc3a2', hair: '#37323c', iris: '#5a6a52', build: 'slim', tall: 2, eyes: 'calm', brows: 'worried', nose: 'long', mouth: 'flat', style: 'crop', hat: ['cap', '#466459'], top: '#e2dbc6', legs: '#566658', shoes: '#3f323f', coat: true, scarf: '#c98a3a', arms: 'front', holds: 'scroll' },
  adela: { skin: '#e8c6ac', hair: '#aab0c2', iris: '#4a5f86', build: 'slim', tall: 3, eyes: 'keen', brows: 'stern', nose: 'long', mouth: 'small', style: 'bun', old: true, top: '#3c4266', skirt: '#33385a', legs: '#2b2e45', shoes: '#23222d', chain: true, holds: 'seal' },
  smith: { skin: '#a36a48', hair: '#2e2733', iris: '#6a4028', build: 'broad', eyes: 'keen', brows: 'bushy', mouth: 'smirk', style: 'bun', hat: ['band', '#d04a40'], top: '#6b7890', legs: '#544a58', shoes: '#33293a', apron: '#8a5636', arms: 'hips', holds: 'hammer' },

  wilmot: { skin: '#f8d3ae', hair: '#e0953f', iris: '#5a7a3a', build: 'small', tall: 2, eyes: 'bright', brows: 'worried', nose: 'round', mouth: 'smile', style: 'mop', freckles: true, hat: ['pan', '#8b95a8'], top: '#73994f', legs: '#7a6450', shoes: '#553828', cape: '#d2ab50', holds: 'spoon' },
  ottoline: { skin: '#efc4a2', hair: '#2b2838', iris: '#7a3a5a', build: 'slim', tall: 2, eyes: 'keen', brows: 'raised', mouth: 'smirk', style: 'long', top: '#8f3553', legs: '#4f4666', shoes: '#2f2836', cape: '#37788f', holds: 'sword' },
  corvin: { skin: '#cc9468', hair: '#262230', iris: '#4a3a7a', build: 'slim', tall: 3, eyes: 'calm', brows: 'raised', nose: 'long', mouth: 'smirk', style: 'crop', beard: 'moustache', hat: ['magician', '#332b46'], top: '#5a478c', legs: '#33375a', shoes: '#231f2c', cape: '#7a3a80', holds: 'suitcase' },

  // The Labours. Everybody has dressed for the myth, out of whatever was in the wardrobe.
  oracle: { skin: '#f6cfa8', hair: '#cf6a30', iris: '#4a7a8a', build: 'slim', eyes: 'bright', brows: 'raised', mouth: 'grin', style: 'curls', hat: ['hood', '#8a63b8'], top: '#f4ead4', skirt: '#e8dcc0', toga: '#8a63b8', legs: '#5f6480', shoes: '#b07a4a', arms: 'raised', holds: 'branch' },
  sphinx: { skin: '#94623f', hair: '#2e2733', build: 'round', eyes: 'calm', brows: 'stern', mouth: 'flat', style: 'bun', glasses: true, hat: ['nemes', '#efb93f'], top: '#f1e2bd', skirt: '#dcb968', toga: '#3f7fb0', legs: '#3d3f5c', shoes: '#b07a4a', arms: 'front', holds: 'stack' },
  norn: { skin: '#f2caa8', hair: '#efece4', build: 'small', tall: 3, eyes: 'smiling', brows: 'bushy', nose: 'round', mouth: 'smile', style: 'bun', old: true, glasses: true, hat: ['hood', '#4f7f86'], top: '#5fb0a8', skirt: '#4f7f86', legs: '#55665f', shoes: '#4b3a48', arms: 'raised', holds: 'spindle' },
  labyrinth: { skin: '#e2ae86', hair: '#8c3558', iris: '#3a3a4a', build: 'slim', tall: 3, eyes: 'tired', brows: 'raised', mouth: 'small', style: 'bob', glasses: true, hat: ['horns', '#b8453f'], top: '#f0e6d6', skirt: '#e4d6c0', toga: '#33303f', legs: '#33303f', shoes: '#231f2c', holds: 'plans' },
  loki: { skin: '#e8c6ac', hair: '#8d8894', build: 'round', eyes: 'tired', brows: 'worried', nose: 'round', mouth: 'flat', style: 'crop', hat: ['crown', '#f0c04a'], top: '#4f7a58', legs: '#454868', shoes: '#2b2733', chain: true, coat: true, holds: 'purse' },
  cyclops: { skin: '#b27a55', hair: '#453026', build: 'broad', eyes: 'keen', wink: true, brows: 'bushy', nose: 'round', mouth: 'grin', style: 'crop', beard: 'stubble', hat: ['band', '#c8473a'], top: '#d77038', legs: '#53688a', shoes: '#553828', apron: '#8a6448', arms: 'hips', holds: 'trowel' },
  rainbow: { skin: '#f4cdaa', hair: '#eaa93f', iris: '#3f78a8', build: 'plain', eyes: 'bright', brows: 'worried', mouth: 'smile', style: 'braid', hat: ['wings', '#e6b649'], top: '#8fc4e0', skirt: '#6fa9cc', toga: '#fbf6ea', legs: '#63527a', shoes: '#b07a4a', arms: 'raised', holds: 'horn' },
  heel: { skin: '#a36a48', hair: '#262230', iris: '#5a3a28', build: 'plain', eyes: 'keen', brows: 'raised', mouth: 'smirk', style: 'crop', hat: ['crest', '#d39a4a'], top: '#fbf6ea', legs: '#8a6448', shoes: '#4b3a48', apron: '#b5643a', holds: 'mallet' },
  pandora: { skin: '#efc4a2', hair: '#57362a', iris: '#5a4a7a', build: 'slim', eyes: 'tired', brows: 'worried', mouth: 'grin', style: 'wild', top: '#b79ad0', skirt: '#8a74b0', toga: '#f4ead4', legs: '#3d4168', shoes: '#b07a4a', arms: 'front', holds: 'jar' },
  atlas: { skin: '#dfae8c', hair: '#dedad2', build: 'round', tall: 1, eyes: 'calm', brows: 'soft', nose: 'round', mouth: 'smile', style: 'braid', old: true, hat: ['laurel', '#7db04a'], top: '#668a57', skirt: '#4f6f48', legs: '#55665f', shoes: '#553828', apron: '#efe6d0', arms: 'front', holds: 'mug' },
};

export interface Pose {
  /** -1, 0 or 1: the left foot, standing still, the right foot. */
  stride?: number;
  blink?: boolean;
  /** Mouth open. Quickly closed again, and somebody is talking. */
  talking?: boolean;
}

/** The sheet of paper: this many units, with the feet in the middle of the bottom edge. */
export const SHEET = { width: 48, height: 58, feet: 55 };

// ---------------------------------------------------------------- paint

type Rgb = readonly [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;
const mix = (a: string, b: string, share: number): string => {
  const [from, to] = [rgb(a), rgb(b)];
  return `#${from.map((v, i) => Math.round(v + (to[i]! - v) * share).toString(16).padStart(2, '0')).join('')}`;
};
/** Shade is never grey. Outdoors it has some of the sky in it. */
const shadeOf = (colour: string): string => mix(mix(colour, '#6a4a9a', 0.2), '#2a1c3c', 0.16);
const inkOf = (colour: string): string => mix(colour, '#3a1f26', 0.66);
const INK = '#38222c';

/** A soft line through all the points. A corner is where it stops being soft. */
function curve(points: readonly P[], closed = true): Path2D {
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
const oval = (x: number, y: number, rx: number, ry = rx, tilt = 0): Path2D => {
  const path = new Path2D();
  path.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2);
  return path;
};

class Brush {
  readonly ctx: CanvasRenderingContext2D;
  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  /** One shape: its colour, its shade on the side away from the sun, and its line. */
  fill(path: Path2D, colour: string, { shade = [1.5, 0.8], line = 0.42 }: { shade?: readonly [number, number] | false; line?: number } = {}): void {
    const { ctx } = this;
    ctx.fillStyle = shade ? shadeOf(colour) : colour;
    ctx.fill(path);
    if (shade) {
      ctx.save();
      ctx.clip(path);
      ctx.translate(-shade[0], -shade[1]);
      ctx.fillStyle = colour;
      ctx.fill(path);
      ctx.restore();
    }
    if (line > 0) this.trace(path, inkOf(colour), line);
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
    this.trace(path, inkOf(colour), width + 0.76);
    this.trace(path, shadeOf(colour), width);
    this.ctx.save();
    this.ctx.translate(-width * 0.14, -width * 0.08);
    this.trace(path, colour, width * 0.68);
    this.ctx.restore();
  }
  glow(x: number, y: number, r: number, colour: string, alpha: number): void {
    const light = this.ctx.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, `${colour}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`);
    light.addColorStop(1, `${colour}00`);
    this.ctx.fillStyle = light;
    this.ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

// ---------------------------------------------------------------- bodies

const BUILDS = {
  small: { legs: 6.5, body: 9, shoulder: 4.5, hip: 4.6, head: 1.02 },
  slim: { legs: 10, body: 11, shoulder: 5, hip: 4.6, head: 0.95 },
  plain: { legs: 9, body: 11, shoulder: 5.7, hip: 5.4, head: 1 },
  broad: { legs: 8.5, body: 13, shoulder: 8, hip: 6.8, head: 0.98 },
  round: { legs: 6, body: 13, shoulder: 6.6, hip: 9, head: 1 },
};

/** Paints somebody with their feet at 0, 0. */
function paintPerson(b: Brush, who: PersonId, facing: Facing, { stride = 0, blink = false, talking = false }: Pose): void {
  const look = LOOKS[who];
  const build = BUILDS[look.build];
  const [side, back] = [facing === 'side', facing === 'up'];
  const bob = stride === 0 ? 0 : -0.9;
  const hip = -(build.legs + (look.tall ?? 0)) + bob;
  const neck = hip - build.body;
  const [sw, hw] = side ? [build.shoulder * 0.72, build.hip * 0.78] : [build.shoulder, build.hip];
  const lean = look.old && side ? 1.4 : 0;
  const [hx, hy] = [(side ? 0.8 : 0) + lean, neck - 5.2];

  const cape = () => {
    if (!look.cape) return;
    const [w, sway] = [sw + 1.6, stride * 1.2];
    if (side) b.fill(curve([[1, neck + 0.6], [-sw - 0.6, neck + 1.4], [-sw - 3 - Math.abs(stride) * 2.4, hip + 1], [-sw - 4.6 - Math.abs(stride) * 2.8, hip + 5.6, 1], [-1, hip + 4.4, 1], [1, hip]]), look.cape);
    else b.fill(curve([[0, neck], [w, neck + 1.6], [w + 1.8, hip], [w + 2.6 + sway, hip + 5, 1], [w * 0.4 + sway, hip + 6.2], [-w * 0.4 + sway, hip + 5.2], [-w - 2.6 + sway, hip + 5.8, 1], [-w - 1.8, hip], [-w, neck + 1.6]]), look.cape, { shade: [2.2, 1] });
  };

  if (!back) cape();
  if (!back && look.style === 'long') longHair(b, look, hx, hy, neck, side);
  legs(b, look, hip, hw, stride, side, bob);
  // From the side, one arm is behind everything and one is in front.
  const arms = (which: -1 | 1) => arm(b, look, which, { neck, hip, sw, stride, side, back });
  if (side) arms(1);
  torso(b, look, { neck, hip, sw, hw, side, back, stride });
  if (back) {
    arms(-1);
    arms(1);
    cape();
  } else if (side) arms(-1);
  else {
    arms(-1);
    arms(1);
  }
  if (look.scarf) {
    b.fill(curve([[-sw * 0.82, neck + 0.4], [0, neck - 1.2], [sw * 0.82, neck + 0.4], [sw * 0.6, neck + 2.8], [0, neck + 3.4], [-sw * 0.6, neck + 2.8]]), look.scarf, { shade: [0.8, 0.8] });
    if (!back) b.fill(curve([[-3.2, neck + 2.4], [-0.8, neck + 2.8], [-1.4, neck + 8.2, 1], [-4.2, neck + 7.6, 1]]), look.scarf, { shade: [0.8, 0.4] });
  }

  b.ctx.save();
  b.ctx.translate(hx, hy);
  b.ctx.scale(build.head, build.head);
  if (back) headFromBehind(b, look);
  else if (side) profile(b, look, blink, talking);
  else face(b, look, blink, talking);
  b.ctx.restore();
}

function legs(b: Brush, { legs: trousers, shoes, skirt }: Look, hip: number, hw: number, stride: number, side: boolean, bob: number): void {
  const leg = (x: number, swing: number, lift: number) => {
    b.tube([[x, hip - 1], [x + swing * 0.4, (hip - lift) / 2 + bob * 0.4], [x + swing, -2.4 - lift]], trousers, 3.6);
    b.fill(side ? curve([[x + swing - 2, -2.8 - lift], [x + swing + 1, -3.2 - lift], [x + swing + 4, -1.4 - lift], [x + swing + 3.8, -0.1 - lift, 1], [x + swing - 2.2, -0.1 - lift, 1]]) : curve([[x - 2.2, -2.2 - lift], [x, -3.4 - lift], [x + 2.2, -2.2 - lift], [x + 2.3, -0.1 - lift], [x - 2.3, -0.1 - lift]]), shoes, { shade: [0.8, 0.5] });
  };
  const apart = skirt ? 2 : Math.max(2.4, hw * 0.48);
  if (side) {
    leg(0.6, stride * 3.6, stride < 0 ? 1 : 0);
    leg(-0.4, stride * -3.6, stride > 0 ? 1 : 0);
  } else {
    leg(-apart, 0, stride < 0 ? 1.8 : 0);
    leg(apart, 0, stride > 0 ? 1.8 : 0);
  }
}

interface Trunk {
  neck: number;
  hip: number;
  sw: number;
  hw: number;
  stride: number;
  side: boolean;
  back: boolean;
}
function torso(b: Brush, look: Look, { neck, hip, sw, hw, side, back, stride }: Trunk): void {
  const waist = (neck + hip) / 2 + 0.6;
  const belly = look.build === 'round' ? hw : (sw + hw) / 2 - 0.4;
  if (look.skirt) {
    const [hem, wide] = [-3, hw + 2.2];
    b.fill(curve([[-belly * 0.8, hip - 3], [0, hip - 4], [belly * 0.8, hip - 3], [wide, hem - 1.4], [wide - 0.6 + stride * 0.6, hem, 1], [wide * 0.35, hem + 0.9], [-wide * 0.35, hem + 0.3], [-wide + 0.6 + stride * 0.6, hem, 1], [-wide, hem - 1.4]]), look.skirt, { shade: [2, 0.6] });
    for (const x of [-0.45, 0.1, 0.55]) b.line([[x * belly, hip - 1], [x * wide, hem - 0.8]], inkOf(look.skirt), 0.3);
  }
  const hem = look.coat ? hip + 4 : hip + 1.2;
  const flare = look.coat ? 0.9 : 0;
  b.fill(curve([[-sw * 0.6, neck - 0.2], [0, neck - 0.8], [sw * 0.6, neck - 0.2], [sw, neck + 1.8], [belly, waist], [hw + flare, hem - 1], [hw * 0.6, hem + 0.5], [0, hem + 0.8], [-hw * 0.6, hem + 0.5], [-hw - flare, hem - 1], [-belly, waist], [-sw, neck + 1.8]]), look.top, { shade: [side ? 1.3 : 2, 0.7] });
  if (back) {
    if (look.apron) {
      b.line([[-hw, hip - 2.4], [0, hip - 2], [hw, hip - 2.4]], look.apron, 1.1);
      b.line([[0, hip - 2], [-1.6, hip + 1.6]], look.apron, 1);
      b.line([[0, hip - 2], [1.4, hip + 1.8]], look.apron, 1);
    }
    return;
  }
  const front = side ? sw * 0.35 : 0;
  if (look.coat) b.line([[front, neck + 1], [front + 0.2, waist], [front, hem + 0.4]], inkOf(look.top), 0.45);
  if (look.coat || (!look.apron && !look.cape && !look.toga)) for (const y of [neck + 3.4, neck + 6.2, neck + 9]) if (y < hip) b.fill(oval(front - (look.coat ? 1.1 : 0), y, 0.5), mix(look.top, '#fff2c8', 0.65), { shade: false, line: 0.25 });
  if (look.toga) {
    const w = side ? sw * 0.9 : sw;
    b.fill(curve([[-w * 0.95, neck + 1.6], [-w * 0.35, neck - 0.6], [w * 0.5, waist - 0.6], [hw + 0.5, hip - 1.4], [hw + 0.7, hip + 2.6, 1], [0, hip + 2.4], [-hw - 0.5, hip + 3, 1], [-belly - 0.2, waist]]), look.toga, { shade: [1.6, 0.8] });
    for (const at of [0.2, 0.6]) b.line([[-w * (0.8 - at * 0.5), neck + 2.6], [-belly * (0.5 - at), waist + 1], [hw * (at - 0.1), hip + 1.6]], inkOf(look.toga), 0.32);
  } else if (!look.scarf) {
    // A collar. Somebody irons them.
    const paper = mix(look.top, '#fffaf0', 0.5);
    if (side) b.fill(curve([[0.4, neck - 0.4], [sw * 0.8, neck + 0.4], [sw * 0.9, neck + 2.6, 1]]), paper, { shade: false, line: 0.35 });
    else for (const s of [-1, 1]) b.fill(curve([[0, neck - 0.4, 1], [s * 3.2, neck - 0.2], [s * 2.6, neck + 2.6, 1]]), paper, { shade: false, line: 0.35 });
  }
  if (look.apron) {
    const [w, low] = [side ? sw * 0.8 : belly * 0.78, look.skirt ? -4.6 : hip + 4];
    const x = side ? sw * 0.32 : 0;
    if (!side) for (const s of [-1, 1]) b.line([[s * sw * 0.55, neck + 0.4], [s * w * 0.62, neck + 4]], look.apron, 1.1);
    b.fill(curve([[x - w * 0.62, neck + 3.8, 1], [x + w * 0.62, neck + 3.8, 1], [x + w * 0.8, waist], [x + w * 1.08, hip], [x + w * 1.1, low - 0.6], [x + w * 0.5, low + 0.6], [x - w * 0.5, low + 0.6], [x - w * 1.1, low - 0.6], [x - w * 1.08, hip], [x - w * 0.8, waist]]), look.apron, { shade: [1.6, 0.8] });
    if (!side) b.line([[-w * 0.5, hip - 0.6], [-w * 0.4, hip + 1.6], [w * 0.4, hip + 1.6], [w * 0.5, hip - 0.6]], mix(look.apron, INK, 0.35), 0.4);
  } else if (!look.coat && !look.skirt) {
    b.line([[-belly + 0.3, hip - 1.2], [0, hip - 0.5], [belly - 0.3, hip - 1.2]], '#6b4630', 1.5);
    b.fill(oval(front, hip - 0.6, 1.1, 0.95), '#f0c85c', { shade: false, line: 0.35 });
  }
  if (look.chain) {
    b.line([[-sw * 0.7, neck + 0.8], [front, neck + 5.6], [sw * 0.7, neck + 0.8]], '#e3bb55', 0.8);
    b.fill(oval(front, neck + 6.2, 1.6), '#f4d06a', { shade: [0.5, 0.3], line: 0.4 });
  }
}

function arm(b: Brush, look: Look, which: -1 | 1, { neck, hip, sw, stride, side, back }: Omit<Trunk, 'hw'>): void {
  const sleeve = look.top;
  const from: P = side ? [which * 0.4, neck + 2.4] : [which * (sw - 0.4), neck + 2.2];
  const holding = which === (side ? -1 : 1);
  const raised = look.arms === 'raised' && holding;
  let elbow: P;
  let hand: P;
  if (side) {
    const swing = stride * which * 3.2;
    [elbow, hand] = [[from[0] + swing * 0.4 - 0.4, neck + 6.4], [from[0] + swing + 0.8, hip - 0.6]];
    if (look.arms === 'front' && holding) [elbow, hand] = [[0, neck + 7], [sw + 2, neck + 7.4]];
    if (raised) [elbow, hand] = [[sw + 1.4, neck + 5], [sw + 4, neck + 0.6]];
  } else if (look.arms === 'front' && !back) [elbow, hand] = [[which * (sw + 1.8), neck + 7], [which * 2.4, neck + 8.8]];
  else if (raised) [elbow, hand] = [[which * (sw + 3.2), neck + 5], [which * (sw + 3.8), neck - 1.6]];
  else if (look.arms === 'hips' && !(holding && look.holds === 'hammer')) [elbow, hand] = [[which * (sw + 3.8), neck + 6.6], [which * (sw - 0.6), hip - 1.6]];
  else [elbow, hand] = [[which * (sw + 1.3), neck + 6.4], [which * (sw + 1.4), hip - 0.4 - stride * which * 1.2]];
  // Things on a back are behind it.
  if (holding && look.holds && back) thing(b, look.holds, hand, side, neck);
  b.tube([from, elbow, hand], sleeve, 3.1);
  if (holding && look.holds && !back && !IN_FRONT.has(look.holds)) thing(b, look.holds, hand, side, neck);
  b.fill(oval(hand[0], hand[1], 1.6, 1.5), look.skin, { shade: [0.5, 0.4], line: 0.42 });
  if (holding && look.holds && !back && IN_FRONT.has(look.holds)) thing(b, look.holds, side ? hand : look.arms === 'front' ? [0, hand[1]] : hand, side, neck);
}

const IN_FRONT: ReadonlySet<Thing> = new Set<Thing>(['basket', 'scroll', 'stack', 'mug', 'suitcase', 'purse', 'plans', 'jar']);

/** What somebody carries around says what they'd rather be doing. */
function thing(b: Brush, what: Thing, [x, y]: P, side: boolean, neck: number): void {
  const wood = '#b07a4a';
  const steel = '#aab6c8';
  const s = side ? 0.8 : 1;
  const paper = (px: number, py: number, w: number, h: number, colour = '#fffaf0') => b.fill(curve([[px, py, 1], [px + w, py, 1], [px + w, py + h, 1], [px, py + h, 1]]), colour, { shade: [0.5, 0.4], line: 0.4 });
  const paint: Record<Thing, () => void> = {
    basket: () => {
      for (const [dx, tilt] of [[-2.6, -0.5], [0.4, -0.1], [3, 0.4]] as const) b.fill(oval(x + dx * s, y - 3.2, 1.7, 3.2, tilt), '#e2a257', { shade: [0.7, 0.5] });
      for (const [dx, dy] of [[-2.8, -4], [0.3, -4.4], [3, -4]] as const) b.line([[x + dx * s - 0.6, y + dy], [x + dx * s + 0.6, y + dy + 0.8]], '#fbe0a8', 0.45);
      b.fill(curve([[x - 5 * s, y - 1.4, 1], [x + 5 * s, y - 1.4, 1], [x + 4 * s, y + 3.2], [x, y + 4], [x - 4 * s, y + 3.2]]), '#c98f50');
      for (const dy of [0.4, 2]) b.line([[x - 4.4 * s, y + dy], [x, y + dy + 0.5], [x + 4.4 * s, y + dy]], '#8f6034', 0.4);
    },
    spear: () => {
      b.tube([[x + 0.4, 0], [x + 0.2, neck - 11]], wood, 1);
      b.fill(curve([[x + 0.2, neck - 17, 1], [x + 1.8, neck - 12.6], [x + 0.2, neck - 10.6, 1], [x - 1.4, neck - 12.6]]), steel, { shade: [0.8, 0] });
      b.fill(curve([[x + 0.6, neck - 9.6, 1], [x + 6.4, neck - 8.4], [x + 5, neck - 7, 1], [x + 6, neck - 5.2], [x + 0.6, neck - 5.4, 1]]), '#d8603a', { shade: [0, 0.8] });
    },
    candle: () => {
      b.fill(curve([[x - 1.4, y - 6, 1], [x + 1.4, y - 6, 1], [x + 1.5, y - 0.6, 1], [x - 1.5, y - 0.6, 1]]), '#fdf3da', { shade: [0.8, 0] });
      b.line([[x, y - 6], [x + 0.5, y - 7.4]], INK, 0.45);
      b.fill(oval(x, y - 0.4, 3.4, 1.1), '#d9a441', { shade: [0.6, 0.3] });
      b.trace(oval(x + 3.9, y - 0.6, 0.9), '#a9792c', 0.5);
    },
    mug: () => {
      b.trace(oval(x + 2.6, y + 0.2, 1.3, 1.5), '#a9563f', 0.9);
      b.fill(curve([[x - 2.4, y - 2, 1], [x + 2.4, y - 2, 1], [x + 2.2, y + 2.4], [x, y + 2.8], [x - 2.2, y + 2.4]]), '#cf6a4a', { shade: [0.9, 0.4] });
      for (const dx of [-0.8, 0.9]) b.line([[x + dx, y - 3], [x + dx + 0.8, y - 4.4], [x + dx, y - 5.8]], '#ffffffb0', 0.5);
    },
    // The paw print goes in the bottom right corner. Look where it is.
    scroll: () => {
      paper(x - 3.2 * s, y - 5.6, 6.4 * s, 8.6, '#f6ead0');
      for (const dy of [-1.4, 0.2, 1.6]) b.line([[x - 2.2 * s, y + dy], [x + 0.4, y + dy + 0.3], [x + 2.2 * s, y + dy]], '#8a6a5a', 0.45);
      b.fill(oval(x - 1.6 * s, y - 3.4, 0.9, 0.75), '#c0483a', { shade: false, line: 0.25 });
      for (const dx of [-1, 0, 1]) b.fill(oval(x + (dx * 0.85 - 1.6) * s, y - 2.3 + Math.abs(dx) * 0.2, 0.34), '#c0483a', { shade: false, line: 0 });
      for (const dy of [-5.8, 3.2]) b.tube([[x - 3.8 * s, y + dy], [x + 3.8 * s, y + dy]], '#e2c890', 1.3);
    },
    seal: () => {
      b.fill(oval(x, y + 1, 1.3), wood, { shade: [0.4, 0.3] });
      b.tube([[x, y + 1.6], [x, y + 4]], wood, 1.1);
      b.fill(curve([[x - 2.2, y + 4, 1], [x + 2.2, y + 4, 1], [x + 2.6, y + 6.2, 1], [x - 2.6, y + 6.2, 1]]), '#7a3a34', { shade: [0.9, 0.3] });
    },
    // Over the shoulder, like other people carry a coat.
    hammer: () => {
      b.tube([[x, y + 3], [x + (side ? -1 : 0.6), y - 12]], wood, 1.2);
      b.fill(curve([[x - 3.8, y - 15, 1], [x + 4.6, y - 15.4, 1], [x + 4.8, y - 11, 1], [x - 3.6, y - 10.6, 1]]), steel, { shade: [0.8, 1.2] });
    },
    spoon: () => {
      b.tube([[x, y + 2], [x + 1, y - 7]], wood, 0.9);
      b.fill(oval(x + 1.2, y - 9, 1.7, 2.3, 0.1), '#c98f58', { shade: [0.7, 0.5] });
    },
    // The real thing. You can tell, because she keeps it pointing at the floor.
    sword: () => {
      b.fill(curve([[x - 0.9, y + 1.4, 1], [x + 0.9, y + 1.4, 1], [x + 1.1, y + 8], [x + 0.1, y + 10.8, 1], [x - 0.9, y + 8]]), '#dfe8f2', { shade: [0.8, 0], line: 0.4 });
      b.line([[x - 2.6, y + 1.2], [x + 2.6, y + 1.2]], '#d9a441', 1.2);
      b.tube([[x, y + 0.6], [x, y - 2]], '#6b4630', 1);
      b.fill(oval(x, y - 2.8, 0.9), '#e3bb55', { shade: false, line: 0.35 });
    },
    suitcase: () => {
      b.line([[x - 1.6, y + 1.6], [x - 1.2, y], [x + 1.2, y], [x + 1.6, y + 1.6]], '#5a3a28', 0.8);
      b.fill(curve([[x - 4.6 * s, y + 1.6, 1], [x + 4.6 * s, y + 1.6, 1], [x + 4.6 * s, y + 7.6, 1], [x - 4.6 * s, y + 7.6, 1]]), '#a8693c', { shade: [1.2, 0.8] });
      for (const dx of [-2.6, 2.6]) b.line([[x + dx * s, y + 1.8], [x + dx * s, y + 7.4]], '#e7bd72', 0.7);
      b.fill(oval(x, y + 5, 1.2, 0.9, 0.4), '#7fc0c8', { shade: false, line: 0.25 });
    },
    branch: () => {
      b.line([[x - 0.4, y + 2.4], [x, y - 3], [x + 1, y - 8]], '#7a5a34', 0.8);
      for (const [dy, reach] of [[-1.4, 2.6], [-3.6, 2.4], [-5.8, 2]] as const) for (const t of [-1, 1]) b.fill(oval(x + t * reach * 0.62 + 0.2, y + dy, reach * 0.72, 0.85, t * -0.7), '#7db04a', { shade: [0.4, 0.4], line: 0.35 });
      b.fill(oval(x + 1.1, y - 8.6, 0.85, 1.6, 0.15), '#8fc05a', { shade: [0.4, 0.3], line: 0.35 });
    },
    stack: () => {
      for (let i = 0; i < 6; i++) paper(x - 4.4 * s + (i % 3) * 0.5 - 0.4, y + 1 - i * 1.7, 8.4 * s, 1.7, i % 2 ? '#fffaf0' : '#f0e4c8');
      b.line([[x + 1.4, y - 7.6], [x + 1.4, y + 2.8]], '#c0483a', 0.7);
    },
    spindle: () => {
      b.line([[x, y - 1], [x + 0.6, y + 3], [x + 0.4, y + 6]], '#e8b83a', 0.55);
      b.tube([[x + 0.4, y + 5.4], [x + 0.4, y + 11.6]], wood, 0.7);
      b.fill(oval(x + 0.4, y + 8, 1.5, 2), '#f2cf62', { shade: [0.6, 0.4] });
      for (const dy of [7.2, 8.4]) b.line([[x - 0.8, y + dy], [x + 0.4, y + dy + 0.5], [x + 1.6, y + dy]], '#b98a2c', 0.35);
    },
    plans: () => {
      b.tube([[x - 3.6 * s, y - 4.6], [x + 3 * s, y + 3.4]], '#8fb8dc', 2.4);
      b.fill(oval(x - 3.8 * s, y - 4.8, 1, 1.3, -0.7), '#dcecf8', { shade: false, line: 0.35 });
    },
    // Upside down, to be on the safe side.
    purse: () => {
      b.fill(curve([[x - 0.9, y + 4.4, 1], [x - 2.4, y + 1.6], [x, y - 0.2], [x + 2.4, y + 1.6], [x + 0.9, y + 4.4, 1]]), '#9a6a4a', { shade: [0.8, 0.4] });
      b.line([[x - 1, y + 4.2], [x + 1, y + 4.2]], '#e3bb55', 0.7);
    },
    trowel: () => {
      b.tube([[x, y + 0.4], [x + 0.4, y + 2.2]], wood, 1.1);
      b.fill(curve([[x - 1.4, y + 3, 1], [x + 2, y + 3, 1], [x + 0.6, y + 7.4, 1]]), steel, { shade: [0.7, 0] });
    },
    // For announcing the gods. So far it has mostly been used for lunch.
    horn: () => {
      b.fill(curve([[x - 1.4, y + 0.8, 1], [x - 0.6, y - 3], [x + 2.6, y - 6.6], [x + 6.6, y - 9.4, 1], [x + 9, y - 5.6, 1], [x + 4, y - 3.2], [x + 0.8, y + 0.6, 1]]), '#f4e6c8', { shade: [0.6, 1.2] });
      b.line([[x + 6.7, y - 9.4], [x + 9, y - 5.7]], '#e6b649', 1.4);
      b.line([[x + 1.4, y - 5.2], [x + 3.6, y - 3]], '#e6b649', 0.9);
    },
    mallet: () => {
      b.tube([[x, y - 1], [x + 0.4, y + 4.6]], wood, 1.1);
      b.fill(curve([[x - 2.8, y + 4.4, 1], [x + 3.4, y + 4.2, 1], [x + 3.6, y + 7.6, 1], [x - 2.6, y + 7.8, 1]]), '#d8a066', { shade: [0.9, 0.7] });
    },
    jar: () => {
      for (const [dx, dy, r] of [[-1.8, -8.2, 0.5], [1.4, -9.6, 0.7], [3.4, -7.6, 0.4]] as const) b.fill(oval(x + dx, y + dy, r), '#ffe48a', { shade: false, line: 0.25 });
      for (const t of [-1, 1]) b.trace(curve([[x + t * 1.4, y - 4.2], [x + t * 4.2, y - 4], [x + t * 3.2, y - 0.8]], false), '#a8502c', 0.8);
      b.fill(curve([[x - 1.8, y - 5, 1], [x + 1.8, y - 5, 1], [x + 1.4, y - 3.4], [x + 3.9, y - 0.4], [x + 2.6, y + 3.4], [x + 1.3, y + 5, 1], [x - 1.3, y + 5, 1], [x - 2.6, y + 3.4], [x - 3.9, y - 0.4], [x - 1.4, y - 3.4]]), '#d2703e', { shade: [1.1, 0.5] });
      b.line([[x - 3.7, y - 0.2], [x, y + 0.5], [x + 3.7, y - 0.2]], '#3a2430', 1);
      b.line([[x - 2.9, y + 2.4], [x, y + 3], [x + 2.9, y + 2.4]], '#3a2430', 0.5);
      // The lid isn't quite on.
      b.fill(oval(x + 0.6, y - 5.8, 2.1, 0.7, -0.22), '#a8502c', { shade: [0.4, 0.3], line: 0.35 });
    },
  };
  paint[what]();
}

// ---------------------------------------------------------------- heads

/** Both eyes, or one. This is where a drawing starts to look back at you. */
function eyeAt(b: Brush, look: Look, x: number, y: number, s: -1 | 1, blink: boolean, thin = 1): void {
  const lash = mix(INK, look.hair, 0.12);
  const { ctx } = b;
  if (blink || look.eyes === 'smiling') {
    const up = look.eyes === 'smiling' && !blink ? -1.1 : 0.7;
    b.line([[x - 1.6 * thin, y + 0.4], [x, y + 0.4 + up], [x + 1.6 * thin, y + 0.4]], lash, 0.62);
    return;
  }
  const shapes = { bright: [1.65, 2.05, 0], calm: [1.65, 1.75, 0.3], keen: [1.75, 1.6, 0.1], tired: [1.65, 1.7, 0.46], smiling: [0, 0, 0] } as const;
  const [rx, ry, lid] = shapes[look.eyes];
  const [w, h] = [rx * thin, ry];
  const white = oval(x, y, w, h);
  ctx.fillStyle = '#fffdf6';
  ctx.fill(white);
  ctx.save();
  ctx.clip(white);
  const iris = look.iris ?? '#5a3a28';
  const gaze = x - (thin < 1 ? -0.25 : s * 0.12);
  ctx.fillStyle = mix(iris, INK, 0.45);
  ctx.fill(oval(gaze, y + 0.05, 1.32 * thin, ry * 0.88));
  ctx.fillStyle = mix(iris, '#ffe9c0', 0.12);
  ctx.fill(oval(gaze, y + ry * 0.4, 0.98 * thin, ry * 0.46));
  ctx.fillStyle = '#23141a';
  ctx.fill(oval(gaze, y, 0.7 * thin, ry * 0.46));
  // The upper lid throws a shadow. Without it everybody looks surprised to be here.
  ctx.fillStyle = '#6a4a6a55';
  ctx.fillRect(x - 3, y - ry - 1, 6, 1.5);
  if (lid > 0) {
    ctx.fillStyle = look.skin;
    ctx.fillRect(x - 3, y - ry - 1, 6, 1 + ry * lid);
  }
  ctx.fillStyle = '#ffffff';
  ctx.fill(oval(gaze - 0.45 * thin, y - ry * (0.38 - lid * 0.5), 0.42 * thin, 0.46));
  ctx.restore();
  const top = y - ry + ry * lid;
  const tilt = look.eyes === 'keen' ? 0.5 : look.eyes === 'tired' ? -0.35 : 0;
  b.line([[x - s * (w - 0.1), top + 0.85 + tilt], [x, top - 0.02], [x + s * (w + 0.2), top + 0.95 - tilt]], lash, 0.56);
  if (look.eyes === 'tired') b.line([[x - w * 0.7, y + ry + 0.5], [x + w * 0.7, y + ry + 0.5]], mix(look.skin, '#6a3a5a', 0.35), 0.35);
}

function browAt(b: Brush, { brows, hair, style }: Look, x: number, y: number, s: -1 | 1, thin = 1): void {
  const colour = style === 'tufts' ? hair : mix(hair, INK, 0.35);
  const shape: Record<Look['brows'], readonly [inner: number, outer: number, thick: number]> = { soft: [0, 0.4, 0.55], bushy: [0.4, 0.2, 1.15], stern: [0.9, -0.3, 0.7], worried: [-0.7, 0.7, 0.6], raised: [-0.7, 0, 0.55] };
  const [inner, outer, thick] = shape[brows];
  // One of them goes up a little further. Nobody's face is a mirror.
  const lift = brows === 'raised' && s === 1 ? -0.7 : 0;
  b.line([[x - s * 1.5 * thin, y + inner + lift], [x + s * 0.4 * thin, y - 0.55 + lift], [x + s * 1.9 * thin, y + outer + lift]], colour, thick);
}

function mouthAt(b: Brush, { mouth, beard }: Look, x: number, y: number, talking: boolean, half: boolean): void {
  const lip = '#8a3f3a';
  if (talking) {
    b.ctx.fillStyle = '#7a2c34';
    b.ctx.fill(oval(x, y + 0.4, half ? 0.9 : 1.35, 1.25));
    b.ctx.fillStyle = '#e88a84';
    b.ctx.fill(oval(x, y + 1.05, half ? 0.6 : 0.85, 0.5));
    b.trace(oval(x, y + 0.4, half ? 0.9 : 1.35, 1.25), lip, 0.3);
    return;
  }
  const w = (mouth === 'small' ? 0.8 : mouth === 'grin' ? 2.1 : 1.5) * (half ? 0.62 : 1);
  if (mouth === 'grin' && beard !== 'moustache') {
    const open = curve([[x - w, y - 0.4, 1], [x, y - 0.1], [x + w, y - 0.4, 1], [x + w * 0.62, y + 1.05], [x, y + 1.5], [x - w * 0.62, y + 1.05]]);
    b.ctx.fillStyle = '#8f3238';
    b.ctx.fill(open);
    b.ctx.save();
    b.ctx.clip(open);
    b.ctx.fillStyle = '#fffaf2';
    b.ctx.fillRect(x - w, y - 0.6, w * 2, 0.8);
    b.ctx.restore();
    b.trace(open, lip, 0.35);
    return;
  }
  const bend = mouth === 'smile' ? 0.75 : mouth === 'smirk' ? 0.35 : mouth === 'small' ? 0.25 : -0.05;
  b.line([[x - w, y - (mouth === 'smile' ? 0.2 : 0)], [x, y + bend], [x + w, y - (mouth === 'smirk' ? 0.8 : mouth === 'smile' ? 0.2 : 0)]], lip, 0.52);
}

function glassesAt(b: Brush, spots: readonly P[], side: boolean): void {
  for (const [x, y] of spots) {
    b.ctx.fillStyle = '#ffffff30';
    b.ctx.fill(oval(x, y, side ? 1.7 : 2.6, 2.6));
    b.trace(oval(x, y, side ? 1.7 : 2.6, 2.6), '#4a3440', 0.5);
  }
  if (!side) b.line([[-0.6, 0.9], [0, 0.6], [0.6, 0.9]], '#4a3440', 0.5);
  else b.line([[2.2, 0.9], [-1.4, 0.4]], '#4a3440', 0.5);
}

function face(b: Brush, look: Look, blink: boolean, talking: boolean): void {
  const { skin, build } = look;
  const jaw = build === 'broad' ? 0.9 : build === 'small' || build === 'round' ? 0.5 : -0.2;
  if (look.style !== 'long') backHair(b, look);
  for (const s of [-1, 1]) b.fill(oval(s * 7.1, 1.6, 1.5, 2), skin, { shade: [0.5, 0.5], line: 0.45 });
  b.fill(curve([[0, -7.6], [5.4, -5.8], [7.3, -0.6], [7 + jaw * 0.4, 3.2], [4.7 + jaw, 6.2], [1.6, 7.5], [-1.6, 7.5], [-4.7 - jaw, 6.2], [-7 - jaw * 0.4, 3.2], [-7.3, -0.6], [-5.4, -5.8]]), skin, { shade: [0.9, 0.7], line: 0.36 });
  for (const s of [-1, 1]) b.glow(s * 4.9, 4, 2.5, '#f0705a', look.old ? 0.42 : 0.5);
  if (look.freckles) for (const [x, y] of [[-5, 3.3], [-3.9, 3.9], [-4.6, 4.5], [5, 3.3], [3.9, 3.9], [4.6, 4.5]] as const) b.fill(oval(x, y, 0.24), '#c07a50', { shade: false, line: 0 });
  if (look.old) for (const s of [-1, 1]) b.line([[s * 2.2, 3.9], [s * 3.1, 4.8], [s * 3.1, 5.7]], mix(skin, '#7a3a3a', 0.4), 0.32);
  if (look.beard === 'stubble') b.glow(0, 6.4, 4.4, look.hair, 0.36);
  for (const s of [-1, 1] as const) {
    eyeAt(b, look, s * 3.15, 1.3, s, blink || (look.wink === true && s === 1));
    browAt(b, look, s * 3.2, look.eyes === 'bright' ? -2.4 : -1.9, s);
  }
  // Noses are where a drawing decides how old somebody is.
  const nose = mix(skin, '#a03c3a', 0.45);
  if (look.nose === 'round') b.fill(oval(0, 3.4, 1.55, 1.25), mix(skin, '#f0806a', 0.22), { shade: [0.5, 0.4], line: 0.35 });
  else if (look.nose === 'long') b.line([[0.3, 0.8], [1, 3.4], [-0.3, 3.9]], nose, 0.5);
  else b.line([[-0.5, 3.3], [0.1, 3.62], [0.6, 3.3]], nose, 0.42);
  if (look.beard === 'full') b.fill(curve([[-6.9, 1.4, 1], [-4.4, 4.2], [0, 4.6], [4.4, 4.2], [6.9, 1.4, 1], [6.8, 6.4], [3.8, 11], [0, 13.6, 1], [-3.8, 11], [-6.8, 6.4]]), look.hair, { shade: [1.8, 1.2] });
  mouthAt(b, look, 0, 5.4, talking, false);
  if (look.beard === 'full' || look.beard === 'moustache') b.fill(curve([[0, 4, 1], [2.6, 3.9], [5, 5.8, 1], [2.4, 5.7], [0, 5.1, 1], [-2.4, 5.7], [-5, 5.8, 1], [-2.6, 3.9]]), look.hair, { shade: [0.6, 0.5], line: 0.4 });
  if (look.glasses) glassesAt(b, [[-3.15, 1.4], [3.15, 1.4]], false);
  frontHair(b, look);
  hatOn(b, look, 'down');
}

function profile(b: Brush, look: Look, blink: boolean, talking: boolean): void {
  const { skin } = look;
  const long = look.nose === 'long' ? 1 : look.nose === 'round' ? 0.6 : 0;
  if (look.style !== 'long') backHair(b, look, true);
  b.fill(curve([[-0.6, -7.6], [4.4, -6], [6.3, -2], [6.5, 0.9], [7.9 + long, 3], [7.2 + long * 0.6, 3.9], [6.3, 4.4], [6.4, 5.6], [5, 7.4], [1.4, 7.5], [-3.6, 5.6], [-6.6, 1], [-5.8, -4.6]]), skin, { shade: [0.8, 0.9] });
  b.glow(3.6, 4, 2.3, '#f0705a', 0.5);
  if (look.freckles) for (const [x, y] of [[3, 3.4], [4, 4], [4.8, 3.3]] as const) b.fill(oval(x, y, 0.24), '#c07a50', { shade: false, line: 0 });
  if (look.beard === 'stubble') b.glow(3.4, 6.4, 3.4, look.hair, 0.36);
  eyeAt(b, look, 4.3, 1.2, 1, blink, 0.66);
  browAt(b, look, 4.4, look.eyes === 'bright' ? -2.3 : -1.8, 1, 0.75);
  if (look.beard === 'full') b.fill(curve([[-1.6, 1.4, 1], [2, 4.4], [6.6, 4.6], [7.6, 6.6], [6.4, 11], [3.6, 13.4, 1], [0.6, 10], [-1.8, 6]]), look.hair, { shade: [1.4, 1] });
  mouthAt(b, look, 5.4, 5.4, talking, true);
  if (look.beard === 'full' || look.beard === 'moustache') b.fill(curve([[7.2, 4.2, 1], [5, 4.1], [2.6, 6.2, 1], [5, 5.9], [7.3, 5.4]]), look.hair, { shade: [0.4, 0.4], line: 0.4 });
  if (look.glasses) glassesAt(b, [[4.4, 1.4]], true);
  b.fill(oval(-1.6, 1.8, 1.4, 1.9), skin, { shade: [0.4, 0.5], line: 0.45 });
  sideHair(b, look);
  hatOn(b, look, 'side');
}

function headFromBehind(b: Brush, look: Look): void {
  const { hair, style, skin } = look;
  for (const s of [-1, 1]) b.fill(oval(s * 7.1, 1.6, 1.4, 1.9), skin, { shade: [0.5, 0.5], line: 0.45 });
  if (style === 'tufts') {
    b.fill(curve([[0, -7.8], [5.6, -5.8], [7.2, 0], [5, 6], [0, 7], [-5, 6], [-7.2, 0], [-5.6, -5.8]]), skin);
    b.fill(curve([[-7.6, -1], [0, 1.4], [7.6, -1], [8.4, 3.4, 1], [5, 6.6], [0, 7.4], [-5, 6.6], [-8.4, 3.4, 1]]), hair);
  } else {
    const down = style === 'long' ? 15 : style === 'bob' || style === 'mop' ? 7.6 : 6;
    const wide = style === 'curls' ? 8.8 : 7.9;
    b.fill(curve([[0, -9], [5.8, -7], [wide, -0.8], [wide - 0.4, down * 0.62], [4.6, down], [2, down - 1.2], [0, down + 0.5], [-2.4, down - 1], [-4.6, down], [-wide + 0.4, down * 0.62], [-wide, -0.8], [-5.8, -7]]), hair, { shade: [1.8, 1] });
    for (const x of [-3.4, 0.4, 3.8]) b.line([[x * 0.6, -6], [x, 0], [x * 1.05, down - 2]], inkOf(hair), 0.32);
  }
  if (style === 'bun') b.fill(oval(0, -8, 4.2, 3.6), hair);
  if (style === 'braid') braid(b, hair, 0, 5);
  hatOn(b, look, 'up');
}

function braid(b: Brush, hair: string, x: number, y: number): void {
  for (let i = 0; i < 4; i++) b.fill(oval(x + (i % 2 ? 0.5 : -0.5), y + i * 2.5, 2 - i * 0.18, 1.6), hair, { shade: [0.6, 0.5], line: 0.42 });
  b.fill(oval(x, y + 9.6, 1.1, 0.7), '#d8603a', { shade: false, line: 0.35 });
  b.fill(curve([[x - 0.9, y + 10, 1], [x + 0.9, y + 10, 1], [x + 1.2, y + 12.4], [x - 0.6, y + 12.8, 1]]), hair, { shade: false, line: 0.4 });
}

/** Behind the shoulders, so it is painted before them. */
function longHair(b: Brush, { hair }: Look, hx: number, hy: number, neck: number, side: boolean): void {
  if (side) b.fill(curve([[hx, hy - 8.6], [hx - 6, hy - 7], [hx - 8.4, hy], [hx - 8.4, neck + 5], [hx - 9.6, neck + 11, 1], [hx - 5, neck + 9.4], [hx - 3, neck + 10.6, 1], [hx, neck + 2], [hx + 2, hy]]), hair);
  else b.fill(curve([[hx, hy - 9], [hx + 7, hy - 6.6], [hx + 9.4, hy + 2], [hx + 9.4, neck + 6], [hx + 10.4, neck + 11, 1], [hx + 5, neck + 9], [hx, neck + 4], [hx - 5, neck + 9.4], [hx - 10.4, neck + 10.4, 1], [hx - 9.4, neck + 6], [hx - 9.4, hy + 2], [hx - 7, hy - 6.6]]), hair, { shade: [2, 0.8] });
}

function backHair(b: Brush, { hair, style }: Look, side = false): void {
  if (style === 'bun') b.fill(oval(side ? -5.4 : 0, side ? -6.6 : -9.4, 3.9, 3.4), hair, { shade: [0.9, 0.7] });
  if (style === 'bob' && !side) b.fill(curve([[0, -9], [7.4, -5.6], [9, 1], [8.4, 6.6], [5, 7.8, 1], [0, 5], [-5, 7.8, 1], [-8.4, 6.6], [-9, 1], [-7.4, -5.6]]), hair);
  if (style === 'braid' && side) braid(b, hair, -5.4, 5);
  if (style === 'curls') for (const [x, y] of side ? [[-7, -3], [-8, 0.6], [-7, 4], [-4.6, 6]] : [[-8.2, -2.6], [-8.8, 1], [-7.8, 4.4], [8.2, -2.6], [8.8, 1], [7.8, 4.4]]) b.fill(oval(x!, y!, 2.6), hair, { shade: [0.8, 0.7] });
}

/** Fringes. They grow from one point, and end in points of their own. */
function frontHair(b: Brush, { hair, style }: Look): void {
  const over: readonly P[] = [[7.6, 0.6, 1], [8.1, -4], [5, -8.4], [0, -9.5], [-5, -8.4], [-8.1, -4], [-7.6, 0.6, 1]];
  const shapes: Record<Look['style'], readonly P[]> = {
    mop: [...over.slice(0, 6), [-8.3, 3.2, 1], [-6.3, -0.6], [-5.6, -2.6], [-3.6, -0.5, 1], [-2.2, -3.4], [-0.4, -0.9, 1], [1.4, -3.6], [3.4, -0.7, 1], [5, -3.2], [6.6, 0.8], [7.9, 3, 1]],
    crop: [...over, [-6.2, -2.4], [-3.2, -4, 1], [-1.6, -5.2], [1.6, -3.4, 1], [3, -5], [5.6, -3.6]],
    wild: [[8, 2.4, 1], [8.6, -2], [10.6, -5, 1], [7.4, -7], [7, -11, 1], [3, -9.6], [0.4, -12.4, 1], [-2.2, -9.6], [-6.4, -11.4, 1], [-7.2, -7], [-10.6, -5.4, 1], [-8.4, -2], [-8, 2.4, 1], [-6, -1.6], [-4, 0, 1], [-2.4, -3.4], [0.2, -0.9, 1], [1.8, -3.6], [4.4, -0.4, 1], [6, -2.2]],
    bob: [...over.slice(0, 6), [-9, 2], [-7.4, 6.4, 1], [-6.4, 0], [-6, -1.4], [0, -2], [6, -1.4], [6.4, 0], [7.4, 6.4, 1], [9, 2]],
    long: [...over.slice(0, 6), [-9, 3], [-8, 8, 1], [-6.6, 1], [-5, -2.6], [1.8, -6.2, 1], [5, -2.6], [6.6, 1], [8, 8, 1], [9, 3]],
    bun: [...over, [-6, -2.6], [-1, -6.4, 1], [5.6, -2.8]],
    braid: [...over.slice(0, 6), [-8.2, 3.6, 1], [-6, -0.8], [-3, -2.4, 1], [-1.6, -4.4], [1.4, -1.9, 1], [3.4, -4], [6, -1], [8.2, 3.6, 1]],
    curls: [],
    tufts: [],
  };
  if (style === 'curls') for (const [x, y, r] of [[-7, -4.6, 2.8], [-4, -7.2, 3], [0, -8.4, 3.2], [4, -7.2, 3], [7, -4.6, 2.8], [-4.6, -4.4, 2], [-1.4, -5, 2.1], [2, -4.8, 2.1], [4.8, -4.2, 1.9]] as const) b.fill(oval(x, y, r), hair, { shade: [0.9, 0.7] });
  else if (style === 'tufts') for (const s of [-1, 1]) b.fill(curve([[s * 6.6, -2.4, 1], [s * 9.4, -3.4, 1], [s * 9.4, -0.4], [s * 10.6, 1.4, 1], [s * 8.6, 4.4], [s * 6.8, 2.4, 1]]), hair, { shade: [0.7, 0.6] });
  else {
    b.fill(curve(shapes[style]), hair, { shade: [1.4, 1] });
    // Light on the crown.
    b.line([[-5, -5.8], [-2.4, -7.6], [0.8, -8]], mix(hair, '#fff4dc', 0.42), 0.8);
  }
  if (style === 'braid') braid(b, hair, 6.4, 7.4);
}

function sideHair(b: Brush, { hair, style }: Look): void {
  const crown: readonly P[] = [[6.6, -3, 1], [5, -7.4], [0, -9.5], [-5.4, -8], [-8.4, -3]];
  const shapes: Partial<Record<Look['style'], readonly P[]>> = {
    mop: [...crown, [-8, 3], [-6, 6.4, 1], [-3.4, 3.6], [-3, -0.6], [0, -2.6], [1.6, 0, 1], [3, -3], [4.8, -0.8, 1]],
    crop: [...crown, [-7.4, 2.6], [-4.6, 5, 1], [-3, 0.6], [-1.4, -1.8], [1, -2.6], [3, -5]],
    wild: [[7.6, -1.4, 1], [7, -5.6], [7.4, -9.6, 1], [3, -9.4], [0, -12.4, 1], [-3, -9.4], [-7.4, -11, 1], [-7.8, -6], [-11.4, -4.6, 1], [-8.4, -1], [-9.8, 3, 1], [-6, 4], [-3, 0], [0, -2.4], [2, -0.2, 1], [3.6, -3], [5.4, -0.8, 1]],
    bob: [...crown, [-9, 3], [-6.4, 8, 1], [-1.4, 6.8, 1], [0.2, 1], [2, -2], [6, -1.6, 1]],
    long: [...crown, [-8.6, 4], [-4, 8], [-0.4, 6, 1], [0, 0], [2.6, -4.6]],
    bun: [...crown, [-7, 2.4], [-3.4, 2, 1], [-1, -2.4], [3.4, -5]],
    braid: [...crown, [-8, 3], [-5, 6.4], [-3, 1], [0, -2], [2.6, -0.8, 1], [4, -3.2], [5.6, -1.4, 1]],
  };
  if (style === 'curls') for (const [x, y, r] of [[-6.6, -5.6, 3], [-3, -7.6, 3.2], [1.4, -7.8, 3], [5, -5.6, 2.6], [-4.6, -2.6, 2.6], [-1.4, -4, 2.4], [2.6, -4.6, 2.2]] as const) b.fill(oval(x, y, r), hair, { shade: [0.9, 0.7] });
  else if (style === 'tufts') b.fill(curve([[-2.4, -2.6, 1], [-6, -4, 1], [-8.4, -1.4], [-9.8, 1.6, 1], [-7.4, 4.6], [-3.6, 4.4, 1], [-3.4, 1]]), hair, { shade: [0.7, 0.6] });
  else {
    b.fill(curve(shapes[style]!), hair, { shade: [1.2, 1] });
    b.line([[-4.4, -6.4], [-1.4, -7.9], [1.6, -7.6]], mix(hair, '#fff4dc', 0.42), 0.8);
  }
}

function hatOn(b: Brush, { hat }: Look, facing: Facing): void {
  if (!hat) return;
  const [kind, colour] = hat;
  const [side, back] = [facing === 'side', facing === 'up'];
  const shine = mix(colour, '#ffffff', 0.55);
  const plume = (x: number, y: number) => {
    b.fill(side ? curve([[x + 1, y + 1, 1], [x + 1.6, y - 3], [x - 1.6, y - 5.4], [x - 6, y - 4.4], [x - 9.4, y - 0.4], [x - 10, y + 4, 1], [x - 7, y + 1.4], [x - 5.4, y + 2.4, 1], [x - 3.6, y - 0.4]]) : curve([[x - 1.2, y + 1, 1], [x - 2.6, y - 3], [x - 0.8, y - 6.4], [x + 3, y - 7], [x + 5.8, y - 4.4], [x + 6, y - 0.6, 1], [x + 3.8, y - 2], [x + 3, y + 0.4, 1], [x + 1.4, y - 1]]), '#e04a3c', { shade: [1, 1] });
  };
  switch (kind) {
    case 'helmet':
      plume(side ? -0.6 : 0, -10);
      if (back) b.fill(curve([[0, -10.8], [6.4, -8.4], [9.2, -2], [9.4, 4, 1], [4, 6], [-4, 6], [-9.4, 4, 1], [-9.2, -2], [-6.4, -8.4]]), colour, { shade: [2, 1] });
      else if (side) b.fill(curve([[0.4, -10.8], [6.4, -8.2], [8.6, -3.4], [8.4, -2.2, 1], [2, -2.8], [-2.4, -1.6], [-3.6, 4.4, 1], [-8, 4.6, 1], [-9.4, -1.8], [-6.4, -8.6]]), colour, { shade: [1.4, 1] });
      else b.fill(curve([[0, -10.8], [6.4, -8.4], [9.2, -2.4], [9.2, 3.4, 1], [6.9, 3.8, 1], [6.6, -1.4], [0, -3], [-6.6, -1.4], [-6.9, 3.8, 1], [-9.2, 3.4, 1], [-9.2, -2.4], [-6.4, -8.4]]), colour, { shade: [1.8, 1] });
      if (!back) b.line(side ? [[-1, -2.7], [3.6, -3.6], [8.2, -3]] : [[-7.6, -2], [0, -4], [7.6, -2]], '#8a97ac', 1.3);
      b.line([[-5.4, -6], [-3, -8.2], [-0.4, -9]], shine, 1.1);
      break;
    // A saucepan. It has a lid at home.
    case 'pan':
      b.tube(side ? [[-7, -4.6], [-14, -5.6]] : [[7, -4.6], [14.4, -6]], '#5a4038', 1.6);
      b.fill(curve([[-8, -9.6, 1], [0, -10.6], [8, -9.6, 1], [8.8, -3, 1], [0, -1.9], [-8.8, -3, 1]]), colour, { shade: [2, 0.9] });
      b.line([[-8.8, -3.2], [0, -2.1], [8.8, -3.2]], mix(colour, INK, 0.3), 1);
      b.line([[-6, -8], [-6.2, -4.8]], shine, 1.1);
      break;
    case 'kerchief':
      b.fill(side ? curve([[5.8, -5, 1], [2, -9.6], [-4, -9.6], [-8.6, -4], [-8, 1.6], [-5, 2, 1], [-1.4, -2.6]]) : curve([[0, -10.2], [6, -8.6], [8.6, -2.4], [7.4, 0.4, 1], [4.6, -4.2], [0, -5.6], [-4.6, -4.2], [-7.4, 0.4, 1], [-8.6, -2.4], [-6, -8.6]]), colour, { shade: [1.6, 1] });
      if (back) b.fill(curve([[-8, -3], [0, -6], [8, -3], [5, 3], [0, 6.4, 1], [-5, 3]]), colour, { shade: [1.6, 1] });
      if (side || back) for (const dx of [-2.4, 0.6]) b.fill(curve([[(side ? -7 : 0) + dx, 1.4, 1], [(side ? -5.6 : 1.4) + dx, 2, 1], [(side ? -7.4 : 1.8) + dx, 6.4, 1]]), colour, { shade: [0.4, 0.4] });
      for (const [x, y] of [[-4, -7], [0, -8.4], [4, -7], [-6.4, -3.6], [6.4, -3.6]] as const) b.fill(oval(x * (side ? 0.8 : 1) - (side ? 1.4 : 0), y, 0.6), '#fff2d8', { shade: false, line: 0 });
      break;
    case 'cap':
      b.fill(curve([[-8.6, -4.6, 1], [-8.4, -8], [-3, -11.4], [4, -11.2], [8.8, -8], [8.6, -4.6, 1], [0, -5.6]]), colour, { shade: [1.8, 1] });
      if (!back) b.fill(side ? curve([[3.6, -5.6, 1], [9, -5.6], [11.4, -3.4, 1], [6, -3.8]]) : curve([[-6.6, -5.2, 1], [0, -6.4], [6.6, -5.2, 1], [5, -3], [0, -2.3], [-5, -3]]), mix(colour, INK, 0.15), { shade: [0.6, 0.6] });
      b.fill(oval(0.4, -11.3, 0.9, 0.6), colour, { shade: false, line: 0.4 });
      break;
    case 'slouch':
      b.fill(oval(0, -4.9, 12.6, 2.9), mix(colour, INK, 0.12), { shade: [0.5, 1.2] });
      b.fill(curve([[-7, -5, 1], [-6.6, -10], [-2, -13], [1.6, -11.8], [6, -12.2], [7, -5, 1], [0, -4]]), colour, { shade: [1.8, 0.8] });
      b.line([[-7, -5.6], [0, -4.6], [7, -5.6]], '#d9a441', 1.2);
      break;
    case 'magician':
      b.fill(oval(0, -5, 12, 2.4, side ? 0.06 : -0.06), mix(colour, INK, 0.2), { shade: [0.4, 1] });
      b.fill(curve([[-6.6, -5.2, 1], [-7.2, -14.6, 1], [0, -15.6], [7.2, -14.6, 1], [6.6, -5.2, 1], [0, -4.2]]), colour, { shade: [2, 0.4] });
      b.line([[-6.8, -6.4], [0, -5.4], [6.8, -6.4]], '#c04a7a', 1.6);
      b.line([[-5.4, -13], [-5, -8]], shine, 0.7);
      b.fill(curve([[5.4, -6.6, 1], [9, -10], [10.4, -15.4, 1], [6.4, -12]]), '#7fd0c8', { shade: [0.5, 0.5] });
      break;
    case 'band':
      b.line(side ? [[-7.4, -2.6], [-1, -4.8], [5.8, -4.6]] : [[-7.6, -3], [0, -5.2], [7.6, -3]], inkOf(colour), 2.9);
      b.line(side ? [[-7.4, -2.6], [-1, -4.8], [5.8, -4.6]] : [[-7.6, -3], [0, -5.2], [7.6, -3]], colour, 2.1);
      if (side || back) b.fill(curve([[side ? -7 : 0, -2.6, 1], [side ? -11 : 3, -1, 1], [side ? -10 : 2, 2.4, 1], [side ? -7.4 : 0, -0.6, 1]]), colour, { shade: [0.4, 0.6] });
      break;
    case 'hood': {
      const shape: readonly P[] = side
        ? [[1, -11.8], [6.2, -8.8], [7.4, -4.4, 1], [3, -5], [-0.4, -1], [-0.8, 4], [1.4, 8.4, 1], [-6, 9.4], [-10, 4], [-10, -4], [-6, -10.2]]
        : back
          ? [[0, -12], [7, -9.6], [10, -2], [9.6, 5], [6, 9.6], [0, 10.6], [-6, 9.6], [-9.6, 5], [-10, -2], [-7, -9.6]]
          : [[0, -12], [7, -9.6], [10, -2], [9.7, 5], [7.2, 9.4, 1], [6.7, 4], [7, -0.6], [5.4, -5], [0, -6.6], [-5.4, -5], [-7, -0.6], [-6.7, 4], [-7.2, 9.4, 1], [-9.7, 5], [-10, -2], [-7, -9.6]];
      b.fill(curve(shape), colour, { shade: [1.8, 0.9] });
      b.line([[-6.6, -6.6], [-4.6, -9], [-2, -10.3]], shine, 0.9);
      break;
    }
    case 'nemes': {
      const stripe = '#3f6fb0';
      const shape: readonly P[] = side
        ? [[1, -10.8], [6, -7.6], [6.8, -4, 1], [1.6, -4.6], [-1.4, -1], [-0.6, 9, 1], [-7.4, 10, 1], [-10.4, 3], [-9, -5], [-5, -9.8]]
        : back
          ? [[0, -10.8], [6, -9], [8.8, -4], [11, 5], [10, 10, 1], [0, 11.6], [-10, 10, 1], [-11, 5], [-8.8, -4], [-6, -9]]
          : [[0, -10.8], [6, -9], [8.8, -4], [10.8, 4], [11.2, 10, 1], [6.8, 10, 1], [7, 2], [6.7, -3.4, 1], [0, -5], [-6.7, -3.4, 1], [-7, 2], [-6.8, 10, 1], [-11.2, 10, 1], [-10.8, 4], [-8.8, -4], [-6, -9]];
      const cloth = curve(shape);
      b.fill(cloth, colour, { shade: [1.8, 0.8] });
      b.ctx.save();
      b.ctx.clip(cloth);
      for (const y of [-8.6, -5.8, -2.6, 0.6, 3.8, 7]) b.line([[-12, y + 2.4], [0, y - 0.6], [12, y + 2.4]], stripe, 1.1);
      b.ctx.restore();
      b.trace(cloth, inkOf(colour), 0.42);
      if (!back) b.line(side ? [[6.6, -4.5], [2, -5.1], [-1.4, -1.4]] : [[-6.7, -3.9], [0, -5.6], [6.7, -3.9]], '#fbe39a', 1.1);
      break;
    }
    // From the wardrobe, like everything else. They come off if you sneeze.
    case 'horns': {
      const horn = (t: number) => b.fill(curve([[t * 4.4, -8.6, 1], [t * 9, -8.8], [t * 11.6, -11.6], [t * 11.2, -14.6, 1], [t * 9, -11.6], [t * 4.8, -11, 1]]), '#f4ecd8', { shade: [0.7, 0.6] });
      if (side) b.fill(curve([[0.4, -9, 1], [4.6, -10], [7.2, -12.6], [6.8, -15, 1], [4, -12.6], [-1.4, -11.4, 1]]), '#f4ecd8', { shade: [0.7, 0.6] });
      else for (const t of [-1, 1]) horn(t);
      const line: readonly P[] = side ? [[-7.6, -4.4], [-1, -7.4], [5.6, -6.2]] : [[-7.6, -4.6], [0, -8], [7.6, -4.6]];
      b.line(line, inkOf(colour), 2.1);
      b.line(line, colour, 1.4);
      break;
    }
    // The last piece of the hoard. It is made of tin.
    case 'crown':
      b.fill(curve([[-6, -6.8, 1], [-7, -12.2, 1], [-3.4, -9.8, 1], [0, -13.6, 1], [3.4, -9.8, 1], [7, -12.2, 1], [6, -6.8, 1], [0, -5.8]]), colour, { shade: [1.4, 0.6] });
      for (const [x, y, gem] of [[-3.6, -7.8, '#d8453a'], [0, -7.6, '#4a90c0'], [3.6, -7.8, '#5aa84a']] as const) b.fill(oval(x, y, 0.9), gem, { shade: false, line: 0.35 });
      break;
    case 'wings': {
      const wing = (t: number) => b.fill(curve([[t * 6.8, -2.6, 1], [t * 7.4, -7.4], [t * 11, -12.6, 1], [t * 11, -9.4], [t * 12.6, -8.4, 1], [t * 10.8, -6.2], [t * 11.4, -4.4, 1], [t * 9, -2.4]]), '#fffaf0', { shade: [0.9, 0.7] });
      if (side) b.fill(curve([[-1.6, -3, 1], [-3.4, -8], [-8.6, -12.8, 1], [-8, -9.6], [-10.4, -8.2, 1], [-8, -6], [-9, -4.2, 1], [-5, -1.8]]), '#fffaf0', { shade: [0.7, 0.7] });
      const line: readonly P[] = side ? [[-7.4, -2.6], [-1, -4.8], [5.8, -4.6]] : [[-7.6, -3], [0, -5.2], [7.6, -3]];
      b.line(line, inkOf(colour), 2.1);
      b.line(line, colour, 1.4);
      if (!side) for (const t of [-1, 1]) wing(t);
      break;
    }
    case 'crest': {
      const brush = '#d0402f';
      if (side) b.fill(curve([[5.4, -9.8, 1], [3.4, -14], [-3, -14.6], [-9.4, -10], [-11, -2.4, 1], [-8, -5.4], [-4, -10], [0, -11]]), brush, { shade: [0.8, 1] });
      else b.fill(back ? curve([[-1.8, -14.4], [1.8, -14.4], [2.2, -4], [0, 4, 1], [-2.2, -4]]) : curve([[-6.4, -8.4, 1], [-8.8, -11.4, 1], [-4.6, -14.2], [0, -15], [4.6, -14.2], [8.8, -11.4, 1], [6.4, -8.4, 1], [0, -10.6]]), brush, { shade: [0.8, 0.6] });
      const dome: readonly P[] = side
        ? [[7.8, -3.4, 1], [6.8, -7.6], [1, -11.2], [-5.6, -9.4], [-8.9, -3.6], [-8.2, 2.4, 1], [-4.4, 1.6], [-2.6, -3.4]]
        : back
          ? [[0, -11.2], [6, -9.2], [8.8, -3.4], [8.4, 3.4, 1], [0, 5], [-8.4, 3.4, 1], [-8.8, -3.4], [-6, -9.2]]
          : [[0, -11.2], [5.6, -9.4], [8.7, -4], [8.8, 2.6, 1], [6.9, 3.8, 1], [6.8, -2.6], [3.4, -4.6], [1, -4.2], [0, -1.8, 1], [-1, -4.2], [-3.4, -4.6], [-6.8, -2.6], [-6.9, 3.8, 1], [-8.8, 2.6, 1], [-8.7, -4], [-5.6, -9.4]];
      b.fill(curve(dome), colour, { shade: [1.8, 0.9] });
      if (back) b.fill(curve([[-1.8, -11], [1.8, -11], [2, -3], [0, 3.6, 1], [-2, -3]]), brush, { shade: [0.8, 0.6] });
      b.line([[-5.6, -6.6], [-3.6, -8.8]], shine, 1);
      break;
    }
    case 'laurel': {
      const leaves = side ? [[-7.4, -1.8, 0.3], [-5.6, -4, -0.3], [-3, -5.4, -0.2], [-0.2, -6, 0], [2.6, -5.8, 0.3], [5, -4.8, 0.5]] : [[7.2, -2, 1.1], [6.4, -4.2, 0.8], [4.6, -5.8, 0.5], [2.2, -6.8, 0.2], [-7.2, -2, -1.1], [-6.4, -4.2, -0.8], [-4.6, -5.8, -0.5], [-2.2, -6.8, -0.2]];
      leaves.forEach(([x, y, tilt], i) => b.fill(oval(x!, y!, 1.9, 0.95, tilt!), i % 2 ? colour : mix(colour, '#fff4b0', 0.22), { shade: [0.4, 0.4], line: 0.38 }));
      break;
    }
  }
}

// ---------------------------------------------------------------- Lancelynx

export type CatPose = 'stand' | 'left' | 'right' | 'sit' | 'wash';

/** Looks to the right. The scarf was a present. Nobody has asked for it back. `tail` goes from -1 to 1. */
function paintCat(b: Brush, pose: CatPose, tail: number, blink: boolean): void {
  const [fur, dark, cream] = ['#f0913f', '#c8602a', '#fdeacb'];
  const sits = pose === 'sit' || pose === 'wash';
  const step = pose === 'left' ? 1 : pose === 'right' ? -1 : 0;
  const lift = step ? -0.6 : 0;
  const tube = (points: readonly P[], width: number, colour = fur) => b.tube(points, colour, width);
  // The tail does its own thing.
  if (sits) tube([[-5, -2.4], [-10, -1.6], [-12.4, -4 - tail], [-11, -7 - tail * 1.6]], 2.6);
  else tube([[-7.4, -8 + lift], [-11.4, -10], [-12.8 + tail * 1.2, -15], [-10 + tail * 2.6, -18.6]], 2.6);
  const tip: P = sits ? [-11, -7 - tail * 1.6] : [-10 + tail * 2.6, -18.6];
  b.fill(oval(tip[0], tip[1], 1.5), dark, { shade: false, line: 0.35 });
  if (sits) {
    b.fill(curve([[-1, -13], [3.4, -10], [4.4, -4], [3.6, -0.3, 1], [-6, -0.3, 1], [-8, -4], [-5.6, -9.4]]), fur, { shade: [1.4, 0.8] });
    b.fill(curve([[2.4, -10], [4, -7], [3.4, -2.6], [1, -4.6]]), cream, { shade: false, line: 0 });
    for (const [x, y] of [[-5.6, -8], [-6.8, -5.4]] as const) b.line([[x, y], [x + 2.4, y + 0.6]], dark, 0.9);
    if (pose === 'wash') tube([[2.6, -6.4], [5.8, -7.6], [6.4, -11.4]], 2.2);
    else tube([[2.8, -6], [3.4, -1.3]], 2.3);
    tube([[0.8, -5.4], [1, -1.2]], 2.3);
    b.fill(oval(1.6, -0.9, 1.7, 0.9), cream, { shade: false, line: 0.4 });
  } else {
    tube([[-5.4, -5], [-5.8 - step * 2, -1.2 + (step > 0 ? -0.8 : 0)]], 2.2, dark);
    tube([[4, -5], [4.2 + step * 2, -1.2 + (step < 0 ? -0.8 : 0)]], 2.2, dark);
    b.fill(curve([[-7.6, -8.4 + lift], [-3, -10.6 + lift], [3, -10.4 + lift], [6.4, -8 + lift], [5.6, -4], [0, -3.2], [-6, -3.6], [-8.4, -6]]), fur, { shade: [0.8, 1.6] });
    for (const x of [-4.8, -1.8, 1.2]) b.line([[x, -10.2 + lift], [x + 0.6, -7.4 + lift]], dark, 0.9);
    for (const [x, s] of [[-4, 1], [5.4, -1]] as const) {
      tube([[x, -5], [x + s * step * 2, -1.2]], 2.3);
      b.fill(oval(x + s * step * 2 + 0.4, -0.9, 1.6, 0.9), cream, { shade: false, line: 0.4 });
    }
  }
  const [hx, hy] = sits ? [3.4, -16 + (pose === 'wash' ? 0.8 : 0)] : [7.4, -13 + lift];
  // One end of the scarf is always somewhere else.
  b.fill(curve([[hx - 5, hy + 3.4], [hx - 7.4, hy + 5], [hx - 10 - tail, hy + 8.4, 1], [hx - 6.6, hy + 8], [hx - 3, hy + 5.6]]), '#c23a32', { shade: [0.6, 0.8] });
  b.fill(curve([[hx - 5.4, hy + 3], [hx, hy + 4.2], [hx + 4, hy + 3], [hx + 3.4, hy + 6], [hx - 1, hy + 7.2], [hx - 5, hy + 6]]), '#e04a3c', { shade: [0.8, 0.9] });
  b.ctx.save();
  b.ctx.translate(hx, hy);
  for (const s of [-1, 1]) {
    b.fill(curve([[s * 5.4 + 0.4, -1.8, 1], [s * 5.6 + 0.4, -7.4], [s * 5 + 0.4, -8.4, 1], [s * 1.6 + 0.4, -4.6, 1]]), fur, { shade: [0.8, 0.4] });
    b.fill(curve([[s * 4.5 + 0.4, -3, 1], [s * 4.7 + 0.4, -6.6, 1], [s * 2.6 + 0.4, -4.2, 1]]), '#f7b0a0', { shade: false, line: 0 });
  }
  b.fill(curve([[0.4, -5.4], [4.6, -4.2], [6.8, 0], [5.4, 3.4], [0.8, 4.8], [-4, 3.6], [-6, 0], [-4, -4.2]]), fur, { shade: [0.9, 0.9] });
  for (const x of [-1, 0.4, 1.8]) b.line([[x * 1.2 + 0.2, -5], [x + 0.3, -3]], dark, 0.7);
  b.fill(curve([[1.4, 1], [4.4, 1.8], [4.6, 3.6], [1.4, 4.4], [-1.8, 3.6], [-1.4, 1.8]]), cream, { shade: false, line: 0 });
  const eyes: Look = { ...LOOKS.player, eyes: 'bright', iris: '#5a9a3c', hair: '#3a2430', skin: fur };
  eyeAt(b, eyes, -1.9, -0.3, -1, blink || pose === 'wash', 0.86);
  eyeAt(b, eyes, 4.1, -0.3, 1, blink || pose === 'wash', 0.72);
  b.fill(curve([[0.8, 1.6, 1], [2.4, 1.6, 1], [1.6, 2.6, 1]]), '#d9605a', { shade: false, line: 0.3 });
  b.line([[0.2, 3.3], [0.9, 3.5], [1.6, 2.8], [2.3, 3.5], [3, 3.3]], '#7a3a34', 0.4);
  for (const [s, y] of [[-1, 2.4], [-1, 3.4], [1, 2.4], [1, 3.4]] as const) b.line([[s * 3 + 1, y - 0.2], [s * 7.4 + 1, y - 0.7 + (y - 2.4) * 0.9]], '#fffaf0cc', 0.28);
  b.ctx.restore();
}

// ---------------------------------------------------------------- paper

/** Paints on a transparent sheet, and puts a dark edge around everything, so that nobody gets lost in the grass. */
function sheet(scale: number, area: { x: number; y: number; width: number; height: number }, work: (b: Brush) => void): HTMLCanvasElement {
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
  work(new Brush(ctx));
  const out = finished.getContext('2d')!;
  const edge = 0.42 * scale;
  for (let i = 0; i < 12; i++) out.drawImage(painted, Math.cos((i / 12) * Math.PI * 2) * edge, Math.sin((i / 12) * Math.PI * 2) * edge);
  out.globalCompositeOperation = 'source-in';
  out.fillStyle = INK;
  out.fillRect(0, 0, finished.width, finished.height);
  out.globalCompositeOperation = 'source-over';
  out.drawImage(painted, 0, 0);
  return finished;
}

const FULL = { x: -SHEET.width / 2, y: -SHEET.feet, width: SHEET.width, height: SHEET.height };

export const standing = (who: PersonId, facing: Facing, pose: Pose, scale: number): HTMLCanvasElement => sheet(scale, FULL, (b) => paintPerson(b, who, facing, pose));
export const cat = (pose: CatPose, tail: number, blink: boolean, scale: number): HTMLCanvasElement => sheet(scale, FULL, (b) => paintCat(b, pose, tail, blink));

/** Head and shoulders, for when somebody is talking to you. */
export function bust(who: PersonId, pose: Pose, scale: number): HTMLCanvasElement {
  const { build, tall = 0 } = LOOKS[who];
  const { legs, body } = BUILDS[build];
  const middle = -(legs + tall + body) - 5.2;
  return sheet(scale, { x: -13, y: middle - 15, width: 26, height: 26 }, (b) => paintPerson(b, who, 'down', pose));
}
export const catBust = (pose: Pose, scale: number): HTMLCanvasElement => sheet(scale, { x: -9, y: -28, width: 25, height: 25 }, (b) => paintCat(b, 'sit', 0, !!pose.blink));
