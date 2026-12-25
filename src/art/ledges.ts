import { blend, hills, int, palette, shaded, snow, times, tone } from './colour.ts';
import { boulderFace, fallFace, foam, rockFace, rubble, type Land, type Plane } from './terrain.ts';
import { T } from './voxels.ts';

/*
 * The painted ground, seen from the corner. Where it is flat, every pixel of the diamond looks up its place on the plane, and that's it.
 *
 * Where a map has cliffs, that isn't enough: a waterfall that lies down is a very cold carpet. So the ground goes down in ledges here,
 * and on the way from one to the next there is a wall, with rock or water on it. Two things are higher than the ground they stand on and
 * need more than that, the stairs and the place at the very top where the river comes from. Those are done the way buildings are done.
 */

/** How high the first fall is. The rocks to the left and right of it are a little higher, or it wouldn't be a river. */
export const SPRING = 25;
/** Eight to a flight, all of them the same height. Somebody was very sure about this part. */
const TREADS = 8;
/** Whatever faces south is a little darker than what faces the sky, and the east has to wait for the morning. */
const [SOUTH, EAST] = [0.94, 0.66];
const STONE = palette('#a3967a', '#b8a987', '#c4b592', '#cfc19d', '#dbcfae');

export interface Tilted {
  width: number;
  height: number;
  pixels: Uint32Array;
  /** How much of the picture is above the northern corner of the map. */
  rise: number;
}

export function tiltLand({ width, height, pixels }: Plane, land: Land): Tilted {
  const down = land.down ?? [];
  const rows = Array.from({ length: height / T }, (_, row) => !!down[row]);
  const drop = rows.filter(Boolean).length * T;
  const cells = rows.map((_, y) => Array.from({ length: width / T }, (_, x) => land.material({ x, y })));
  // Where the water is still up there. Everything else that falls does it at the edge of a ledge.
  const spring = cells[0]!.flatMap((what, x) => (what === 'falls' ? [x] : []));
  const rise = spring.length > 0 ? SPRING : 0;

  // From the corner you look down along a staircase of ledges and walls. For each step along it: which line of the plane that is, and how
  // far below an edge, if it is on a wall. It is the same everywhere from left to right.
  const line = new Int32Array(height + drop);
  const below = new Int32Array(height + drop).fill(-1);
  const deep = new Int32Array(height);
  const lip = new Int32Array(height).fill(-1);
  /** Next to an edge, above it or below. Everywhere else the ground is just what has been painted. */
  const special = new Uint8Array(height);
  if (spring.length > 0) special.fill(1, T, T * 3);
  for (let v = 0, at = 0, depth = 0, edge = -1; v < height; v++) {
    const row = v / T;
    if (Number.isInteger(row) && rows[row] && !rows[row - 1]) {
      let high = T;
      while (rows[row + high / T]) high += T;
      for (let from = 0; from < high; from++) [line[at], below[at++]] = [v, from];
      depth += high;
      edge = v;
      special.fill(1, v - T, v + T * 2);
    }
    [deep[v], lip[v]] = [depth, edge];
    line[at++] = v;
  }
  const highOf = (v: number) => deep[v]! - (deep[v - 1] ?? 0);
  const isFall = (u: number, v: number) => cells[Math.floor(v / T)]![Math.floor(u / T)] === 'water';
  const isStep = (u: number, v: number) => cells[Math.floor(v / T)]![Math.floor(u / T)] === 'steps';

  const ground = (u: number, v: number): number => {
    const colour = pixels[v * width + u]!;
    if (!special[v]) return colour;
    const edge = lip[v]!;
    // The first few pixels under a wall: foam if water has just landed there, shade if not.
    if (spring.includes(Math.floor(u / T)) && v < T * 3) return foam(u, v, v - T) ?? colour;
    if (edge >= 0 && v < edge + T * 2) {
      if (isFall(u, edge)) return isFall(u, v) ? (foam(u, v, v - edge) ?? colour) : colour;
      const foot = v - edge < 9 ? shaded(colour, 0.46 - (v - edge) * 0.045) : colour;
      // What the stairs keep the sun off.
      const beside = u % T;
      return u >= T && isStep(u - T, edge) && !isStep(u, edge) && beside < (1 - (v - edge) / (T * 2)) * 20 ? shaded(foot, 0.34) : foot;
    }
    const next = Math.ceil((v + 1) / T) * T;
    if (next >= height || !rows[next / T] || rows[next / T - 1]) return colour;
    const left = next - 1 - v;
    if (!isFall(u, next)) return isFall(u, v) && left < 5 + hills(u, 3, 7, 129) * 5 ? times(int(land.snowy ? '#e6eff6' : '#6f6873'), left < 2 ? 1.12 : 0.9) : colour;
    // It speeds up before it goes over, and it gets lighter.
    return left < 12 ? blend(colour, int('#b4e2e6'), (1 - left / 12) * 0.75) : colour;
  };
  const wall = (u: number, v: number, from: number): number =>
    isFall(u, v) ? fallFace(u, v + from, from, highOf(v)) : times(rockFace(u, v + from, from, highOf(v), land.snowy), SOUTH);

  const [wide, high] = [width + height, (width + height) / 2 + drop + rise];
  const tilted = new Uint32Array(wide * high);
  for (let y = 0; y < high; y++) {
    for (let x = 0; x < wide; x++) {
      const across = (x + 0.5 - height) / 2;
      const at = Math.floor(y - rise + 0.5 - across);
      if (at < 0 || at >= line.length) continue;
      const [v, from] = [line[at]!, below[at]!];
      const u = Math.floor(y - rise + 0.5 + across) - (at - v);
      if (u < 0 || u >= width) continue;
      tilted[y * wide + x] = from < 0 ? ground(u, v) : wall(u, v, from);
    }
  }

  /** Something that stands out. We walk along the line of sight until we are inside it, the same as for a house. */
  const stand = (left: number, right: number, top: number, bottom: number, most: number, least: number, heightAt: (u: number, v: number) => number, paint: (u: number, v: number, z: number, face: 'top' | 'south' | 'east') => number) => {
    const solid = (u: number, v: number, z: number) => u >= left && u < right && v >= top && v < bottom && z <= heightAt(u, v);
    for (let y = Math.floor((left + top) / 2 - most + rise); y <= (right + bottom) / 2 - least + rise && y < high; y++) {
      for (let x = left - bottom + height; x < right - top + height; x++) {
        const [across, along] = [(x + 0.5 - height) / 2, y - rise + 0.5];
        // Only the part of the line that is over its own ground.
        const reach = Math.min(most, Math.ceil(Math.min(right - across, bottom + across) - along));
        const end = Math.max(least, Math.floor(Math.max(left - across, top + across) - along) - 1);
        for (let z = reach; z > end; z--) {
          const [u, v] = [Math.floor(along + z + across), Math.floor(along + z - across)];
          if (!solid(u, v, z)) continue;
          tilted[y * wide + x] = paint(u, v, z, !solid(u, v, z + 1) ? 'top' : !solid(u, v + 1, z) ? 'south' : 'east');
          break;
        }
      }
    }
  };

  if (spring.length > 0) {
    const [left, right] = [spring[0]! * T, (spring.at(-1)! + 1) * T];
    stand(left, right, 0, T, SPRING, 0, () => SPRING, (u, v, z, face) => {
      if (face !== 'top') return fallFace(u, T + SPRING - z, SPRING - z, SPRING);
      const streak = hills(u * 2.4, v * 0.3, 9, 130);
      return blend(int(streak > 0.62 ? '#86cbd8' : '#3f93b0'), int('#b4e2e6'), Math.max(0, (v - T + 12) / 12) * 0.75);
    });
  }
  const boulders = rubble(23);
  rows.forEach((isDown, row) => {
    if (!isDown || rows[row - 1]) return;
    const [top, tall] = [row * T, highOf(row * T)];
    const [rung, depth] = [tall / TREADS, deep[top - 1]!];

    // What has come down so far leans against the wall. Nobody walks here, and now it looks like it.
    const wide = T * 2;
    const heap = new Float32Array(width * wide);
    const luck = new Float32Array(width * wide);
    const lean = new Float32Array(width * wide);
    for (let v = 0; v < wide; v++) {
      for (let u = 0; u < width; u++) {
        if (cells[Math.floor((v + top) / T)]![Math.floor(u / T)] !== 'scree') continue;
        const [near, at] = [boulders(u, v + top), v * width + u];
        [luck[at], lean[at]] = [near.luck, (near.dx * 1.5 + near.dy * 0.5) / 13];
        // Dry land only, and no stone sticks out over the water or the grass.
        const [cx, cy] = [Math.floor((u - near.dx) / T), Math.floor((v + top - near.dy) / T)];
        if (cells[cy]?.[cx] !== 'scree' || near.gap < 1) continue;
        const size = (0.35 + near.luck * 0.65) * (1 - (v - near.dy) / (wide * 1.25));
        const round = 1 - (near.dx ** 2 + near.dy ** 2) / 300;
        heap[at] = Math.max(0, size * 22 * Math.min(0.86, Math.sqrt(Math.max(0, round))));
      }
    }
    const heapAt = (u: number, v: number) => (heap[(v - top) * width + u]! || -1) - depth - tall;
    // One light for the whole stone, whichever side of it you look at. It is round, more or less.
    stand(0, width, top, top + wide, 22 - depth - tall, -depth - tall, heapAt, (u, v, z, face) => {
      const at = (v - top) * width + u;
      const low = z + depth + tall < 4 ? 0.72 : 1;
      return boulderFace(u, v, z, Math.max(0.6, Math.min(1.2, 1.04 - lean[at]! * 0.36)) * low, luck[at]!, land.snowy && face === 'top');
    });

    for (let x = 0; x < land.size.x; x++) {
      if (!isStep(x * T, top)) continue;
      const stepAt = (v: number) => Math.floor((v - top) / rung);
      stand(x * T, (x + 1) * T, top, top + tall, -depth, -depth - tall, (_, v) => -depth - (stepAt(v) + 1) * rung, (u, v, z, face) => {
        const [side, along] = [u % T, (v - top) % rung];
        const worn = 0.34 + hills(u, v, 9, 125) * 0.6;
        if (face === 'east') {
          // Built from blocks, one row to a step, and every other row begins in the middle of one.
          const course = Math.floor((-depth - z) / rung);
          const joint = (v + (course % 2) * 8) % 16 === 0 || (-depth - z) % rung === 0;
          return times(joint ? int('#8d8169') : tone(STONE, 0.2 + hills(v, z + 400, 9, 131) * 0.5), EAST);
        }
        if (face === 'south') return times(tone(STONE, worn - 0.12), 0.66);
        if (land.snowy && hills(u, v, 11, 132) > 0.42) return snow(u, v);
        return times(tone(STONE, worn), along > rung - 3 ? 1.1 : side < 3 || side > T - 4 ? 0.9 : 1);
      });
    }
  });
  return { width: wide, height: high, pixels: tilted, rise };
}
