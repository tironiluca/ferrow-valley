import type { ItemId } from '../core/types.ts';
import { curve, INK, mix, oval, sheet, type Brush, type P } from './brush.ts';

/*
 * What is in the satchel, painted with the same brush as the people who carry it. Every one of them has a shape of its own, because
 * in a menu you look for a shape long before you read a word. The middle of the sheet is 0,0, and it is 32 units wide.
 */

const [WOOD, STEEL, GOLD, CORK] = ['#a9713f', '#aab6c8', '#efbb3f', '#c99a62'];
const box = (x: number, y: number, w: number, h: number): Path2D => curve([[x, y, 1], [x + w, y, 1], [x + w, y + h, 1], [x, y + h, 1]]);
const steam = (b: Brush, x: number, y: number, colour = '#ffffffb0') => {
  for (const dx of [-2.4, 0.4, 3.2]) b.line([[x + dx, y], [x + dx + 1.5, y - 2.4], [x + dx, y - 4.8]], colour, 0.8);
};
const shine = (b: Brush, points: readonly P[], width = 0.9) => b.line(points, '#ffffffc0', width);
const sparkle = (b: Brush, x: number, y: number, r: number, colour = '#fffbe0') =>
  b.fill(curve([[x, y - r, 1], [x + r * 0.24, y - r * 0.24, 1], [x + r, y, 1], [x + r * 0.24, y + r * 0.24, 1], [x, y + r, 1], [x - r * 0.24, y + r * 0.24, 1], [x - r, y, 1], [x - r * 0.24, y - r * 0.24, 1]]), colour, { shade: false, line: 0 });

const PAINT: Record<ItemId, (b: Brush) => void> = {
  tea: (b) => {
    steam(b, 5.6, -5.6);
    b.fill(curve([[-9, -8, 1], [0, -8, 1], [0.6, 11], [-4.5, 12.4], [-9.6, 11]]), '#3f8a63', { shade: [2.2, 0.6] });
    for (const y of [-3, 3.6]) b.line([[-9.2, y], [-4.4, y + 0.9], [0.2, y]], '#f4e3b8', 1);
    b.line([[-4.6, -7.4], [-4.5, 11.8]], '#f4e3b8', 1);
    b.fill(curve([[-9.6, -8, 1], [-8.6, -13], [-4.5, -13.8], [-0.4, -13], [0.6, -8, 1]]), '#c2463a', { shade: [1.6, 0.8] });
    b.trace(oval(11, 7, 2, 2.4), '#c9b48a', 1.4);
    b.fill(curve([[2, 2.4, 1], [10.6, 2.4, 1], [9.6, 11], [6.3, 12], [3, 11]]), '#f7ecd2', { shade: [1.6, 0.6] });
    b.fill(oval(6.3, 2.6, 4.3, 1.2), '#a9632f', { shade: false });
  },
  nectar: (b) => {
    b.glow(0, 1, 15, '#ffd76a', 0.55);
    b.trace(curve([[-4, -7], [-9, -5], [-6.4, 0]], false), '#c98a2c', 1.5);
    b.trace(curve([[4, -7], [9, -5], [6.4, 0]], false), '#c98a2c', 1.5);
    b.fill(curve([[-3, -10, 1], [3, -10, 1], [2.6, -6], [7.4, 0], [5.4, 8], [2.4, 11.6, 1], [-2.4, 11.6, 1], [-5.4, 8], [-7.4, 0], [-2.6, -6]]), GOLD, { shade: [2, 0.8] });
    b.fill(curve([[-6.8, -0.6], [0, 0.6], [6.8, -0.6], [6.9, 2.8], [0, 4], [-6.9, 2.8]]), '#fff3c9', { shade: false, line: 0.3 });
    for (const x of [-4.4, -1.4, 1.6, 4.6]) b.line([[x - 0.8, 2.4], [x, 1], [x + 0.8, 2.4]], '#c2463a', 0.6);
    b.fill(box(-2.4, -13.6, 4.8, 4), CORK, { shade: [0.8, 0.4] });
    shine(b, [[-4.6, 5], [-3.6, 8]]);
    sparkle(b, 9.6, -9.6, 2.8);
  },
  stew: (b) => {
    steam(b, -1, -7);
    b.tube([[7, -3], [12.6, -12]], WOOD, 1.8);
    for (const x of [-7, 7]) b.tube([[x, 9], [x * 1.12, 12.6]], '#3c4154', 1.9);
    b.fill(curve([[-11, -3, 1], [11, -3, 1], [12, 4], [7, 11], [0, 12.4], [-7, 11], [-12, 4]]), '#4b5268', { shade: [2.6, 1] });
    b.fill(oval(0, -3, 11.6, 3), '#5f6780', { shade: false });
    b.fill(oval(0, -2.8, 9.8, 2.2), '#b0602c', { shade: false, line: 0.3 });
    b.fill(oval(-5, -3.4, 2.2, 1.1, 0.3), '#f08a34', { shade: false, line: 0.3 });
    b.fill(oval(0.6, -2.6, 1.8, 1), '#f3ead0', { shade: false, line: 0.3 });
    b.fill(oval(4.6, -3.4, 1.5, 0.9, -0.4), '#6da544', { shade: false, line: 0.3 });
    shine(b, [[-9.2, 2], [-7.4, 6.6]]);
  },
  salts: (b) => {
    for (const [x, r] of [[-3, 2.2], [1.4, 2.8], [5, 1.8]] as const) b.fill(oval(x, -11 + Math.abs(x) * 0.3, r, r * 0.8), '#cfe6c0', { shade: false, line: 0 });
    b.fill(curve([[-2.6, -5, 1], [2.6, -5, 1], [2.8, -2.4], [7.6, 1.6], [7.2, 10.4], [0, 12], [-7.2, 10.4], [-7.6, 1.6], [-2.8, -2.4]]), '#5a9fd0', { shade: [2, 0.6] });
    b.fill(curve([[-6.6, 5], [0, 6], [6.6, 5], [6.6, 9.8], [0, 11.2], [-6.6, 9.8]]), '#f4f8fb', { shade: [1.4, 0], line: 0.3 });
    b.fill(box(-3.6, -7, 7.2, 2.4), '#d7dde6', { shade: [0.8, 0.5] });
    b.line([[-3.4, -3], [0, -2.4], [3.4, -3]], '#c2463a', 1.3);
    shine(b, [[-5, 1.4], [-5.2, 4]]);
  },
  feather: (b) => {
    b.glow(0, -1, 16, '#ff9a3c', 0.5);
    b.fill(curve([[-7.6, 10, 1], [-7, 2], [-6.4, -4, 1], [-2.4, -6], [-1.4, -11, 1], [2.6, -9.6], [7.4, -14, 1], [8.4, -7], [6.4, -3.2, 1], [6.6, 1], [2.4, 2.6, 1], [1, 7], [-3.4, 7.6, 1]]), '#e2502c', { shade: [1.6, 0.4] });
    b.fill(curve([[-5.6, 7, 1], [-4.4, 0], [0.6, -5.4], [5.6, -10.4, 1], [4.4, -4], [0.8, 1.6], [-2.4, 5]]), '#ffb03c', { shade: false, line: 0 });
    b.line([[-9.4, 13], [-4, 4], [5.4, -9.6]], '#fff0c0', 0.9);
    for (const [x, y, k] of [[-3, 2, 1], [0, -2, 1], [2.6, -5.6, 1]] as const) b.line([[x, y], [x + 3.2 * k, y + 0.6]], '#b8331f', 0.5);
    sparkle(b, -8.6, -8, 2.2, '#ffd98a');
    sparkle(b, 10, 4, 1.8, '#ffd98a');
  },
  trumpet: (b) => {
    b.tube([[-12, -4.6], [6, 1]], GOLD, 2.2);
    b.trace(curve([[-6, -2], [-7.4, 4.6], [-1, 7], [3, 2.6]], false), '#c98a2c', 2.6);
    b.trace(curve([[-6, -2], [-7.4, 4.6], [-1, 7], [3, 2.6]], false), GOLD, 1.4);
    b.fill(curve([[4.4, -0.6, 1], [9, -1.6], [12.6, -6.4, 1], [13.6, 2], [8.8, 10.6, 1], [7, 5], [3.8, 2.4, 1]]), GOLD, { shade: [1.2, 1.4] });
    b.fill(oval(11.4, 2.1, 1.9, 8.4, 0.36), '#a9682a', { shade: false });
    for (const x of [-3.4, -0.4, 2.6]) b.tube([[x, -1.6 + x * 0.32], [x + 0.6, -5.6 + x * 0.32]], '#f7e3a0', 1.2);
    b.fill(oval(-12.4, -4.7, 1.2, 1.9, 0.3), '#f7e3a0', { shade: false });
    shine(b, [[6.4, 0.6], [9.6, -1.8]]);
  },
  porridge: (b) => {
    steam(b, -3, -5.6);
    b.tube([[4, -2], [11.6, -11.6]], STEEL, 1.6);
    b.fill(curve([[-12, -2, 1], [12, -2, 1], [9.6, 7], [4.6, 11, 1], [-4.6, 11, 1], [-9.6, 7]]), '#3f6fae', { shade: [2.4, 1] });
    b.line([[-10.8, 2.8], [0, 4.8], [10.8, 2.8]], '#f7ecd2', 1.2);
    b.fill(oval(0, -2, 12, 3.1), '#5b8cc8', { shade: false });
    b.fill(curve([[-10, -2.2], [-6, -4.4], [0, -5.2], [6, -4.2], [10, -2.2], [5, -0.4], [-5, -0.4]]), '#f1dfb4', { shade: [0.8, 0.5], line: 0.3 });
    b.fill(oval(-1.6, -3.4, 2.4, 0.9), '#f0a93a', { shade: false, line: 0.2 });
  },
  aegis: (b) => {
    b.fill(oval(0, 1, 12.6), '#7f8aa2', { shade: [1.6, 1.2] });
    b.fill(oval(0, 1, 10.2), STEEL, { shade: [1.8, 1.2] });
    b.trace(oval(0, 1, 6.6), '#7f8aa2', 0.7);
    for (let i = 0; i < 8; i++) {
      const [c, s] = [Math.cos((i / 8) * Math.PI * 2 + 0.4), Math.sin((i / 8) * Math.PI * 2 + 0.4)];
      b.line([[c * 3.4, 1 + s * 3.4], [c * 5 - s * 1.3, 1 + s * 5 + c * 1.3], [c * 6.6, 1 + s * 6.6]], '#5a7d5a', 0.8);
      b.fill(oval(c * 11.4, 1 + s * 11.4, 0.7), '#dfe6ef', { shade: false, line: 0.2 });
    }
    b.fill(oval(0, 0.6, 3.4, 3.2), '#2f3448', { shade: [0.8, 0.7] });
    shine(b, [[-8, -3], [-4.6, -6.8]], 1.3);
  },
  net: (b) => {
    const [cx, cy, r] = [0, 1.6, 11.4];
    b.fill(oval(cx, cy, r), '#efbb3f3a', { shade: false, line: 0 });
    b.ctx.save();
    b.ctx.clip(oval(cx, cy, r));
    for (let i = -4; i <= 4; i++) {
      for (const [colour, width] of [['#7a4f1a', 1.5], [GOLD, 0.8]] as const) {
        b.line([[cx + i * 4.4 - 11, cy - 12], [cx + i * 4.4 + 1.4, cy], [cx + i * 4.4 + 11, cy + 12]], colour, width);
        b.line([[cx + i * 4.4 + 11, cy - 12], [cx + i * 4.4 - 1.4, cy], [cx + i * 4.4 - 11, cy + 12]], colour, width);
      }
    }
    b.ctx.restore();
    b.trace(oval(cx, cy, r), '#7a4f1a', 2.4);
    b.trace(oval(cx, cy, r), '#f7d878', 1.4);
    for (let i = 0; i < 8; i++) b.fill(oval(cx + Math.cos((i / 8) * Math.PI * 2) * r, cy + Math.sin((i / 8) * Math.PI * 2) * r, 1.5), '#8f98ac', { shade: [0.5, 0.4], line: 0.3 });
    b.tube([[0, -9.8], [2.4, -13], [7.4, -12.6]], GOLD, 1.3);
  },
  bolt: (b) => {
    b.glow(0, 0, 16, '#8fd0ff', 0.6);
    b.fill(curve([[3.4, -14, 1], [-8.4, 1.6, 1], [-1.4, 1.6, 1], [-4.8, 13.6, 1], [8.6, -3.6, 1], [1.4, -3.6, 1], [8, -14, 1]]), '#ffd84a', { shade: [1.4, 0.8], line: 0.6 });
    b.line([[4.2, -12.2, 1], [-3.8, -1, 1]], '#fffbe0', 1.1);
    // It has been dropped before.
    b.fill(box(-0.6, -2.4, 4.6, 2.8), '#e8c9a0', { shade: false, line: 0.3 });
    b.fill(box(1, -2.4, 1.4, 2.8), '#f6e6cc', { shade: false, line: 0 });
    sparkle(b, -9.6, -8.4, 2.4, '#dff2ff');
    sparkle(b, 10.6, 7.6, 2, '#dff2ff');
  },
  biscuit: (b) => {
    b.fill(curve([[-2, -11.4], [5, -11], [7.4, -7.4, 1], [6.4, -3.6], [9.2, -2.8, 1], [11.4, -0.6, 1], [10.6, 6], [5, 11], [-3, 11.6], [-9.6, 7], [-11.4, 0], [-8.4, -7.6]]), '#d79a4e', { shade: [1.6, 1.4] });
    for (const [x, y, r] of [[-5.4, -5, 1.7], [0.6, -7, 1.4], [-1.4, -0.6, 1.8], [-7, 2, 1.4], [3.8, 1, 1.4], [-3, 6.6, 1.6], [4, 6.4, 1.8], [8, 2.4, 1.1]] as const) b.fill(oval(x, y, r, r * 0.86), '#5b3322', { shade: [0.4, 0.4], line: 0.3 });
    for (const [x, y] of [[9.6, -8.6], [11.8, -5.4], [7.8, -11]] as const) b.fill(oval(x, y, 0.8, 0.6), '#d79a4e', { shade: false, line: 0.3 });
  },
  apple: (b) => {
    b.glow(0, 1, 16, '#ffe27a', 0.6);
    b.fill(curve([[0, -6.4, 1], [4.6, -9], [10.4, -6], [11, 2], [6.4, 11], [2.4, 11.8], [0, 10.8, 1], [-2.4, 11.8], [-6.4, 11], [-11, 2], [-10.4, -6], [-4.6, -9]]), GOLD, { shade: [2.4, 1.2] });
    b.tube([[0, -6.4], [0.6, -9.6], [2.4, -12.6]], '#7a5238', 1.2);
    b.fill(curve([[1.4, -9.4, 1], [5, -13.6], [10.4, -13, 1], [7, -9.4]]), '#6da544', { shade: [0.6, 0.8] });
    // For whom it is, in case there was any doubt.
    b.line([[-3.8, 3.4], [-1.2, 4.2], [1.4, 3.6]], '#a9682a', 0.7);
    b.line([[-2.6, 5.8], [0.2, 6.4], [3, 5.6]], '#a9682a', 0.7);
    shine(b, [[-7.6, -1], [-7, -4.4], [-4.4, -6]], 1.5);
    sparkle(b, 10.4, 9, 2.6);
  },
  fig: (b) => {
    b.fill(curve([[2, -12.6, 1], [4.2, -11.6, 1], [3.6, -7], [9, 0], [8.4, 8.4], [2, 12], [-5.4, 10.6], [-8.8, 4], [-5.4, -3], [0.6, -7]]), '#6d3f78', { shade: [2.2, 1.2] });
    for (const [x, y, dx] of [[1, -7, -5], [2.4, -6, 0.6], [3.4, -5, 4]] as const) b.line([[x, y], [x + dx, y + 7], [x + dx * 0.9, y + 14]], '#8f5f9a', 0.6);
    b.fill(curve([[-8, 6], [-3.4, 1.8], [2.4, 4.4], [1.4, 10.4], [-4, 11.6]]), '#f3c9b0', { shade: false });
    b.fill(curve([[-6.4, 6.4], [-3, 3.4], [1, 5.2], [0.2, 9.4], [-3.8, 10.2]]), '#c2405a', { shade: false, line: 0 });
    for (const [x, y] of [[-4.6, 6.2], [-2.6, 5], [-0.8, 6.4], [-3, 7.8], [-1, 8.4], [-4.4, 8.4]] as const) b.fill(oval(x, y, 0.45), '#ffe3a8', { shade: false, line: 0 });
    shine(b, [[-4.6, -1.4], [-2.6, -3.6]]);
    b.fill(curve([[3.4, -10.6, 1], [8, -13], [12.4, -9.4, 1], [8, -8]]), '#5a9447', { shade: [0.6, 0.6] });
  },
  spark: (b) => {
    b.fill(curve([[-8, -6, 1], [8, -6, 1], [9.4, -2], [9, 9.6], [6, 12.4], [-6, 12.4], [-9, 9.6], [-9.4, -2]]), '#bfe0ea66', { shade: false, line: 0 });
    b.glow(0, 4, 13, '#ff9a3c', 0.85);
    b.fill(curve([[0, -4.6, 1], [2.6, 0], [5.4, 3.4], [4.4, 8.6], [0, 10.8], [-4.4, 8.6], [-5.4, 4], [-2.4, 1.6]]), '#ff8a2c', { shade: false, line: 0 });
    b.fill(curve([[0.2, 1.4, 1], [2.6, 5], [1.8, 8.8], [0, 9.8], [-2, 8.8], [-2.6, 5.6]]), '#ffe98a', { shade: false, line: 0 });
    b.trace(curve([[-8, -6, 1], [8, -6, 1], [9.4, -2], [9, 9.6], [6, 12.4], [-6, 12.4], [-9, 9.6], [-9.4, -2]]), '#5d8ea6', 0.8);
    shine(b, [[-7, -1.4], [-7, 5.4]], 1.2);
    b.fill(box(-8.4, -9.6, 16.8, 3.8), CORK, { shade: [1.2, 0.7] });
    b.line([[-8, -5.4], [0, -4.8], [8, -5.4]], '#c9a45c', 1);
    for (const x of [-4, 0, 4]) b.fill(oval(x, -7.7, 0.8), INK, { shade: false, line: 0 });
  },
  candle: (b) => {
    b.glow(0, -7, 12, '#ffd76a', 0.7);
    b.fill(oval(0, 10.4, 10.6, 2.6), GOLD, { shade: [1, 0.8] });
    b.trace(oval(11.4, 9.4, 2.2, 2), '#c98a2c', 1.4);
    b.fill(curve([[-4.4, -3, 1], [-1.6, -4], [2, -2.6], [4.4, -3.4, 1], [4.8, 9.6], [0, 10.8], [-4.8, 9.6]]), '#f7ecd2', { shade: [1.6, 0.6] });
    b.fill(curve([[-4.4, -3, 1], [-2.6, -2.6], [-2.6, 3], [-3.8, 4.4], [-5, 3]]), '#fffaf0', { shade: false, line: 0.3 });
    b.fill(curve([[1.4, -2.8, 1], [4.4, -3.4, 1], [4.8, 0], [3.6, 1.4], [2.4, 0]]), '#fffaf0', { shade: false, line: 0.3 });
    b.line([[0, -3], [0.2, -5.6]], INK, 0.9);
    b.fill(curve([[0.6, -14, 1], [3, -9.4], [2.4, -5.8], [0, -4.8], [-2.4, -6], [-2.4, -9]]), '#ff9a3c', { shade: false, line: 0 });
    b.fill(curve([[0.4, -10, 1], [1.4, -7.6], [0, -5.6], [-1.2, -7.4]]), '#ffe98a', { shade: false, line: 0 });
  },
  lantern: (b) => {
    b.glow(0, 2, 14, '#ffd76a', 0.75);
    b.trace(curve([[-5, -7], [0, -14], [5, -7]], false), '#6b7285', 1.4);
    b.fill(curve([[-7, -5, 1], [-3.4, -9.4, 1], [3.4, -9.4, 1], [7, -5, 1]]), '#59627a', { shade: [1, 0.6] });
    b.fill(box(-5.8, -5, 11.6, 14), '#ffe9a8', { shade: false });
    b.fill(curve([[0.2, -2.6, 1], [3, 2], [2.4, 6.4], [0, 7.8], [-2.6, 6.4], [-2.8, 2.6]]), '#ff9a3c', { shade: false, line: 0 });
    b.fill(curve([[0, 2, 1], [1.4, 5], [0, 7.2], [-1.4, 5]]), '#fff6cf', { shade: false, line: 0 });
    for (const x of [-5.8, 0, 5.8]) b.line([[x, -5], [x, 9]], '#59627a', 1.1);
    b.fill(box(-7.4, 9, 14.8, 3.2), '#59627a', { shade: [1.2, 0.5] });
    shine(b, [[-4.4, -3], [-4.4, 2]]);
  },
  cap: (b) => {
    // You can see it here because it would be a very short list of things otherwise.
    b.ctx.globalAlpha = 0.62;
    b.fill(curve([[-10, 5, 1], [-9.4, -3], [-4, -9.4], [3, -10], [8.4, -5], [9.6, 5, 1]]), '#8f86c8', { shade: [2.2, 1] });
    b.fill(curve([[-11, 4], [0, 6], [10.6, 4], [10.4, 8.6], [0, 10.6], [-11, 8.6]]), '#b8b0e4', { shade: [1.6, 0.8] });
    b.fill(oval(-0.6, -10.8, 2.6, 2.4), '#b8b0e4', { shade: [0.8, 0.6] });
    for (const y of [-6.6, -3.6]) b.line([[-6.6 + y * 0.2, y + 4], [0, y + 5.4], [7, y + 3.6]], '#7168ae', 0.6);
    b.ctx.globalAlpha = 1;
    b.ctx.setLineDash([1.6, 1.5]);
    b.trace(curve([[-11.6, 3.4], [-10.6, -4.6], [-5, -11], [-0.6, -14], [4, -11.6], [9.6, -6], [11.4, 3.4], [11, 9.4], [0, 11.6], [-11.6, 9.4]]), '#ffffffc8', 0.7);
    b.ctx.setLineDash([]);
  },
  sandal: (b) => {
    for (const [i, dy] of [[0, 0], [1, 3], [2, 5.6]] as const) {
      b.fill(curve([[-5, -1 + dy * 0.5, 1], [-7.4 + i, -8 + dy], [-13.4 + i * 1.6, -11 + dy * 1.5, 1], [-12 + i * 1.2, -4 + dy], [-7, 1.6 + dy * 0.4]]), mix('#ffffff', '#cfe0f4', i * 0.4), { shade: [0.8, 0.6] });
    }
    b.fill(curve([[-9.6, 6.4], [-3, 5.4], [5, 6.4], [12, 5.6], [13.2, 8.4], [10, 10.6], [-7.4, 10.6], [-10.4, 9]]), WOOD, { shade: [0.8, 1.2] });
    b.line([[-9.8, 9.4], [0, 10], [12, 9.2]], '#6b4326', 0.7);
    b.tube([[-7, 6], [-6.4, -3], [-3.4, -7]], '#c2463a', 1.7);
    b.tube([[-6.8, 1], [-1.4, -1], [1, 5.8]], '#c2463a', 1.6);
    b.tube([[-1, -0.4], [5, 1.4], [8.4, 5.8]], '#c2463a', 1.6);
    b.fill(oval(-1.4, -0.8, 1.4), GOLD, { shade: [0.4, 0.4], line: 0.3 });
  },
};

export const good = (item: ItemId, scale: number): HTMLCanvasElement => sheet(scale, { x: -16, y: -16, width: 32, height: 32 }, PAINT[item]);
