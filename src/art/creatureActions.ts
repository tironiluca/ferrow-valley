import type { SpeciesId } from '../core/types.ts';
import { motionKind, type MotionKind } from './creatureMotion.ts';
import { PAD, render, type Part, type Picture, type Point, type RigGroup, type Sculpture } from './sculpt.ts';

export type ActionPose = 'ready' | 'strike' | 'guard' | 'recoil' | 'step-left' | 'step-right';
export type CreaturePose = ActionPose | 'rest' | 'passing';
export const ACTION_POSES = ['ready', 'strike', 'guard', 'recoil', 'step-left', 'step-right'] as const satisfies readonly ActionPose[];
const clamp = (n: number): number => Math.max(0, Math.min(1, n));
const smooth = (n: number): number => { const t = clamp(n); return t * t * (3 - 2 * t); };

/** Contact, passing, contact, passing. Movement along the ground belongs to the scene, never the pose. */
export function stepPose(progress: number, reverse = false, cycles = 1): CreaturePose {
  if (progress <= 0 || progress >= 1) return 'rest';
  const phase = Math.floor(progress * cycles * 4) % 4;
  return phase % 2 ? 'rest' : (phase === 0) !== reverse ? 'step-left' : 'step-right';
}

const rotate = (x: number, y: number, cx: number, cy: number, degrees: number, dx = 0, dy = 0): Point => {
  const a = degrees * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
};
/** A named group moves as one piece (including its painted marks); a limb bends from its anchored joint. */
function lynxPoint(group: RigGroup, pose: ActionPose, x: number, y: number): Point {
  const walking = pose === 'step-left' || pose === 'step-right';
  const stride = pose === 'step-left' ? -1 : pose === 'step-right' ? 1 : 0;
  const lean = pose === 'ready' ? 2.8 : pose === 'strike' ? -3.7 : pose === 'guard' ? 1.2 : pose === 'recoil' ? 3.5 : stride * 0.6;
  const dip = pose === 'ready' ? 2.6 : pose === 'strike' ? 1.8 : pose === 'guard' ? 4.0 : pose === 'recoil' ? 0.5 : 0;
  switch (group) {
    case 'head': return rotate(x, y, 26, 31, pose === 'strike' ? -4 : pose === 'recoil' ? 5 : pose === 'guard' ? 3 : 0, lean, dip);
    case 'scarf': return [x + lean * 0.85, y + dip * 0.8];
    case 'body': { const shoulder = smooth((58 - y) / 28); return [x + lean * shoulder, y + dip * shoulder]; }
    case 'cape': {
      const trail = smooth((x - 30) / 30);
      return [x + lean * (1 - trail) * 0.65 - trail * (pose === 'guard' ? 3 : 0), y + dip * (1 - trail) * 0.7 + trail * (walking ? stride * 2.6 : pose === 'strike' ? -3.5 : pose === 'guard' ? 3 : 1)];
    }
    case 'tail': { const end = smooth((48 - y) / 16); return [x + end * (walking ? stride * 2.3 : lean * 0.6), y + end * (walking ? -stride * 2 : dip * 0.4)]; }
    case 'nearLeg':
    case 'farLeg': {
      const near = group === 'nearLeg';
      const lower = smooth((y - (near ? 50 : 46)) / (near ? 11 : 15));
      const contact = walking ? (near ? stride : -stride) : 0;
      const step = walking ? contact * (near ? 5.2 : 4.6) : pose === 'strike' && near ? -3 : pose === 'ready' && !near ? 2 : 0;
      return [x + step * lower, y - (walking && contact === 1 ? 2.6 : 0) * lower];
    }
    case 'arm': {
      const grip = smooth((y - 36) / 11);
      return [x + lean * (1 - grip) + grip * (pose === 'strike' ? -5 : pose === 'guard' ? -3 : stride * 1.5), y + dip * (1 - grip) - grip * (pose === 'guard' ? 9 : pose === 'strike' ? 4 : 0)];
    }
    case 'shield':
      // The shield and its cross are rigid. In guard it is raised in front of the face.
      return rotate(x, y, 15, 47, pose === 'guard' ? -8 : pose === 'strike' ? -10 : walking ? stride * 3 : 0,
        pose === 'guard' ? 5 : pose === 'strike' ? -3.8 : pose === 'ready' ? 1.7 : stride * 1.8,
        pose === 'guard' ? -12 : pose === 'strike' ? -3 : pose === 'ready' ? -1 : 0);
  }
}

function lynxPart(part: Part, pose: ActionPose): Part {
  const group = part.rig;
  if (!group) return part;
  const point = (x: number, y: number) => lynxPoint(group, pose, x, y);
  if ('glare' in part) {
    const [x, y] = point(part.glare.x, part.glare.y);
    const tilt = part.glare.tilt + (pose === 'strike' ? -4 : pose === 'recoil' ? 5 : pose === 'guard' ? 3 : 0);
    return { ...part, glare: { ...part.glare, x, y, tilt, lid: Math.min(0.7, part.glare.lid + (pose === 'strike' || pose === 'guard' ? 0.18 : 0)) } };
  }
  const { form } = part;
  if (form.kind === 'ball') {
    const [x, y] = point(form.x, form.y);
    return { ...part, form: { ...form, x, y } };
  }
  if (form.kind === 'limb') return { ...part, form: { ...form, points: form.points.map(([x, y, r]) => [...point(x, y), r] as const) } };
  return { ...part, form: { ...form, points: form.points.map(([x, y]) => point(x, y)) } };
}
export const poseLancelynx = (sculpture: Sculpture, pose: ActionPose): Sculpture => ({ ...sculpture, parts: sculpture.parts.map((part) => lynxPart(part, pose)) });

/** Different proportions cause different anticipation, extension and defence, not a generic scale tween. */
const style: Record<MotionKind, { lean: number; dip: number; fold: number; step: number }> = {
  tail: { lean: 0.055, dip: 0.026, fold: 0.015, step: 0.032 },
  wings: { lean: 0.021, dip: 0.013, fold: 0.13, step: 0 },
  foliage: { lean: 0.04, dip: 0.022, fold: 0.075, step: 0.023 },
  water: { lean: 0.046, dip: 0.019, fold: 0.058, step: 0 },
  weighted: { lean: 0.024, dip: 0.013, fold: 0.018, step: 0.018 },
  breath: { lean: 0.033, dip: 0.023, fold: 0.028, step: 0.026 },
};

/** A bounded displacement field, in image fractions. At rest and in combat the base of the picture stays planted. */
export function actionOffset(kind: MotionKind, pose: ActionPose, x: number, y: number, foot: number): Point {
  const s = style[kind], upper = smooth((1 - y / foot - 0.18) / 0.76);
  const margin = smooth(Math.min(x, 1 - x, y, 1 - y) / 0.085);
  if (margin === 0) return [0, 0];
  const step = pose === 'step-left' ? -1 : pose === 'step-right' ? 1 : 0;
  if (step) {
    if (!s.step) {
      // Swimming and winged families flex their fins/wings instead of growing feet.
      return [margin * step * ((x - 0.5) * s.fold * upper + (kind === 'water' ? Math.sin(y * Math.PI * 2) * 0.016 * upper : 0)), 0];
    }
    const lower = smooth((y / foot - 0.70) / 0.25);
    const side = Math.tanh((x - 0.5) * 10);
    return [margin * (step * side * s.step * lower + step * (x - 0.5) * 0.015 * upper), -margin * lower * Math.max(0, step * side) * s.step * 0.55];
  }
  const lean = pose === 'ready' ? 0.66 : pose === 'strike' ? -1 : pose === 'guard' ? 0.25 : 0.9;
  const down = pose === 'guard' ? 1.7 : pose === 'ready' ? 1 : pose === 'strike' ? 0.1 : 0.5;
  const spread = pose === 'guard' ? -1 : pose === 'strike' ? 1 : pose === 'ready' ? -0.5 : -0.3;
  const wave = kind === 'water' ? Math.sin(y * Math.PI * 2) * 0.014 * lean : 0;
  return [margin * upper * (s.lean * lean + (x - 0.5) * spread * s.fold + wave), margin * upper * s.dip * down];
}

/** Two inverse iterations and alpha-weighted bilinear sampling retain soft painted edges without smearing the canvas. */
export function familyActionFrame(pixels: Uint8ClampedArray<ArrayBuffer>, size: number, foot: number, kind: MotionKind, pose: ActionPose, mirrored: boolean): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(pixels.length);
  const offset = (u: number, v: number): Point => {
    const [dx, dy] = actionOffset(kind, pose, mirrored ? 1 - u : u, v, foot);
    return [mirrored ? -dx : dx, dy];
  };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + 0.5) / size, v = (y + 0.5) / size;
    const [dx, dy] = offset(u, v), [ox, oy] = offset(u - dx, v - dy);
    const sx = Math.max(0, Math.min(size - 1, (u - ox) * size - 0.5));
    const sy = Math.max(0, Math.min(size - 1, (v - oy) * size - 0.5));
    const at = (y * size + x) * 4;
    if (Math.abs(sx - x) + Math.abs(sy - y) < 0.0001) { out.set(pixels.subarray(at, at + 4), at); continue; }
    const l = Math.floor(sx), t = Math.floor(sy), r = Math.min(size - 1, l + 1), b = Math.min(size - 1, t + 1);
    const fx = sx - l, fy = sy - t;
    const a = (t * size + l) * 4, c = (t * size + r) * 4, d = (b * size + l) * 4, e = (b * size + r) * 4;
    const wa = pixels[a + 3]! * (1 - fx) * (1 - fy), wc = pixels[c + 3]! * fx * (1 - fy), wd = pixels[d + 3]! * (1 - fx) * fy, we = pixels[e + 3]! * fx * fy;
    const alpha = wa + wc + wd + we;
    out[at + 3] = alpha;
    if (alpha > 0) for (let k = 0; k < 3; k++) out[at + k] = (pixels[a + k]! * wa + pixels[c + k]! * wc + pixels[d + k]! * wd + pixels[e + k]! * we) / alpha;
  }
  return out;
}

/** A source-geometry rig for the squire, family poses for the rest. The frame dimensions always match the neutral painting. */
export function actionPicture(species: SpeciesId, sculpture: Sculpture, base: Pick<Picture, 'size' | 'pixels'>, detail: number, pose: ActionPose, mirrored = false): Uint8ClampedArray<ArrayBuffer> {
  if (species === 'lancelynx') return render(poseLancelynx(sculpture, pose), mirrored, detail, false, base.size).pixels;
  return familyActionFrame(base.pixels, base.size, 1 - PAD * detail / base.size, motionKind(species), pose, mirrored);
}
