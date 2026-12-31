import { lightsOn, MAPS, seasonOf, tilesOf, type Flags, type MapId } from '../data/map.ts';
import { hash } from './colour.ts';

/*
 * One place, from very high up, the way somebody would paint it who has been there. It is painted from the same letters that the game walks on, so when
 * the river moves, it has moved in here as well. Trees and rocks have no ground of their own: that is what makes the edges look torn.
 */

/** Pixels per tile. It is drawn at less than half of this on most screens, and that is where the brush strokes come from. */
const T = 10;

const INK = '#4a3b35';
const GRASS = { summer: '#a3bd6c', autumn: '#cbb066', winter: '#eceae2', spring: '#aecb74', below: '#a9ae9a' };
const TALL = { summer: '#6f9147', autumn: '#a3883f', winter: '#c3c8bd', spring: '#7fa750', below: '#8b9280' };
const TREES = {
  summer: ['#5c8448', '#6d9450', '#4f7743'], autumn: ['#c27537', '#d09a3f', '#8d8440', '#b05a35'], winter: ['#8ea39c', '#a4b3ac', '#7d948f'],
  spring: ['#76a351', '#8bb55c', '#dba6ae', '#6a964d'], below: ['#75807b', '#828b84', '#6a7672'],
};
/** What stands around. Two letters that belong together are one roof. */
const ROOFS: readonly (readonly [letters: string, roof: string])[] = [
  ['hd', '#b9543c'], ['mM', '#4f6f96'], ['nN', '#8a5a4a'], ['jJ', '#a8743c'], ['HI', '#5f5a7d'], ['fF', '#6b5b55'], ['zZ', '#a9713f'],
];
const HARD: Record<string, string> = {
  ':': '#e0c795', '=': '#a9805a', 'G': '#a9805a', '~': '#7fb2c4', '|': '#a5cdd8', '-': '#d8e8ec', '%': '#a3988a', 't': '#d9c9a6', '+': '#b7ab9b',
  '_': '#b9ad9b', 'v': '#5a5058', 'Q': '#5a5058', 'a': '#cdbb8d', 'b': '#c0ad7f', 'P': '#d8c798', 's': '#b5a274',
};

export function miniature(map: MapId, flags: Flags, burning: readonly string[]): HTMLCanvasElement {
  const rows = tilesOf(map, flags);
  const { below, darkness = 0 } = MAPS[map];
  const season = below ? 'below' : seasonOf(map, flags);
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [rows[0]!.length * T, rows.length * T];
  const paint = canvas.getContext('2d')!;
  const at = (x: number, y: number): string => rows[y]?.[x] ?? 'T';
  const cells = rows.flatMap((row, y) => [...row].map((tile, x) => ({ tile, x, y, luck: hash(x, y, 77) })));
  const dot = (x: number, y: number, r: number, colour: string) => {
    paint.fillStyle = colour;
    paint.beginPath();
    paint.arc(x * T, y * T, r * T, 0, Math.PI * 2);
    paint.fill();
  };
  const stroke = (x: number, y: number, dx: number, dy: number, colour: string, wide = 0.12) => {
    paint.strokeStyle = colour;
    paint.lineWidth = wide * T;
    paint.beginPath();
    paint.moveTo(x * T, y * T);
    paint.lineTo((x + dx) * T, (y + dy) * T);
    paint.stroke();
  };
  paint.lineCap = 'round';

  // The ground, a little larger than it is, so that there are no seams.
  for (const { tile, x, y } of cells) {
    if ('T^'.includes(tile)) continue;
    paint.fillStyle = HARD[tile] ?? GRASS[season];
    paint.fillRect(x * T - 1, y * T - 1, T + 2, T + 2);
  }
  for (const { tile, x, y, luck } of cells) {
    if (tile === '~' || tile === '|') stroke(x + luck * 0.5, y + 0.5, tile === '|' ? 0 : 0.5, tile === '|' ? 0.6 : 0, '#ffffff80');
    if (tile === '-' && luck > 0.6) stroke(x + 0.2, y + 0.7, 0.6, -0.4, '#a9c6d0');
    if (tile === ',' ) dot(x + 0.5, y + 0.5, 0.2, season === 'winter' ? '#ffffff' : luck > 0.5 ? '#e59a7e' : '#f3e3a0');
    if (tile === 'o') for (const i of [0.2, 0.5, 0.8]) stroke(x + i, y + 0.95, (luck - 0.5) * 0.3, -0.7, TALL[season], 0.2);
    if (tile === 'r') for (const i of [0.25, 0.7]) stroke(x + i, y + 1, 0.05, -0.9, season === 'winter' ? '#b9b39a' : '#8a8a4e', 0.16);
    if (tile === 'c') for (const i of [0.2, 0.5, 0.8]) stroke(x + i, y + 0.95, 0.05, -0.75, season === 'winter' ? '#d8cfae' : '#d9a83c', 0.24);
    if ('ab'.includes(tile) && at(x, y - 1) !== tile) stroke(x, y, 1, 0, '#8f7f58');
    if (tile === '%') stroke(x + 0.2, y + 0.2, 0.1, 0.6, '#7f7568');
  }

  // Row by row, so that whatever is in front is in front.
  for (const { tile, x, y, luck } of cells) {
    if (tile === 'T') {
      const greens = TREES[season];
      const colour = greens[Math.floor(luck * greens.length)]!;
      dot(x + 0.5, y + 0.62, 0.72, '#4a3b3540');
      dot(x + 0.5, y + 0.4, 0.68, colour);
      dot(x + 0.34, y + 0.2, 0.34, season === 'winter' ? '#ffffffd0' : '#ffffff38');
    }
    if (tile === '^') {
      paint.fillStyle = luck > 0.5 ? '#9b9187' : '#8b8179';
      paint.beginPath();
      paint.moveTo((x - 0.2) * T, (y + 1.05) * T);
      paint.lineTo((x + 0.3 + luck * 0.3) * T, (y - 0.25) * T);
      paint.lineTo((x + 1.2) * T, (y + 1.05) * T);
      paint.fill();
      stroke(x + 0.3 + luck * 0.3, y - 0.2, 0.45, 0.9, season === 'winter' ? '#ffffffc0' : '#ffffff40', 0.2);
    }
    if (tile === '*') {
      stroke(x + 0.5, y + 1, 0, -1, INK, 0.16);
      dot(x + 0.5, y - 0.1, 0.24, burning.includes(`${map}:${x},${y}`) ? '#ffd35c' : '#8b8179');
    }
    if (tile === 'k') dot(x + 0.5, y + 0.5, 0.42, '#d9633a');
    if (tile === 'w') dot(x + 0.5, y + 0.5, 0.6, '#7d5a3f');
    const roof = ROOFS.find(([letters]) => letters.includes(tile));
    if (!roof || roof[0].includes(at(x - 1, y)) || roof[0].includes(at(x, y - 1))) continue;
    let [wide, high] = [1, 1];
    while (roof[0].includes(at(x + wide, y))) wide++;
    while (roof[0].includes(at(x, y + high))) high++;
    paint.fillStyle = '#efe0be';
    paint.fillRect((x + 0.15) * T, (y + high * 0.4) * T, (wide - 0.3) * T, (high * 0.6) * T);
    paint.fillStyle = INK;
    paint.fillRect((x + wide / 2 - 0.25) * T, (y + high - 0.7) * T, 0.5 * T, 0.7 * T);
    paint.fillStyle = roof[1];
    paint.beginPath();
    paint.moveTo((x - 0.15) * T, (y + high * 0.55) * T);
    paint.lineTo((x + 0.35) * T, (y - 0.35) * T);
    paint.lineTo((x + wide - 0.35) * T, (y - 0.35) * T);
    paint.lineTo((x + wide + 0.15) * T, (y + high * 0.55) * T);
    paint.fill();
    if (season === 'winter') stroke(x + 0.4, y - 0.2, wide - 0.8, 0, '#ffffff', 0.5);
  }

  // Dusk, only where there is something, and a hole in it for every light.
  if (darkness > 0) {
    paint.globalCompositeOperation = 'source-atop';
    paint.fillStyle = `rgba(52, 46, 84, ${darkness * 0.5})`;
    paint.fillRect(0, 0, canvas.width, canvas.height);
    for (const { cell, radius } of lightsOn(map, burning)) {
      const [x, y, r] = [(cell.x + 0.5) * T, (cell.y + 0.5) * T, radius * T];
      const glow = paint.createRadialGradient(x, y, 0, x, y, r);
      glow.addColorStop(0, '#ffd98ab0');
      glow.addColorStop(1, '#ffd98a00');
      paint.fillStyle = glow;
      paint.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  return canvas;
}
