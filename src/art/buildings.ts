import { blend, grain, hash, hills, int, palette, shaded, times, tone } from './colour.ts';
import { BELOW_MODELS } from './below.ts';
import { boatAfloat, boatDry, inTheShed, keel } from './boats.ts';
import { BEAM_MODELS } from './beam.ts';
import { OBSTACLE_MODELS } from './obstacles.ts';
import { SLAB_MODELS } from './slabs.ts';
import { TEMPLE_MODELS, withDoor } from './temple.ts';
import { T, type Face, type Model } from './voxels.ts';
import { WATERWORKS } from './waterworks.ts';

/*
 * Everything with walls, and the furniture. All sizes are in pixels of art: a tile is 32, a person about 34 high, a door 30.
 */

// ---------------------------------------------------------------- surfaces. `a` runs along the wall, `z` goes up.

type Wall = (a: number, z: number, high: number) => number;
type Roof = (a: number, s: number) => number;

const BEAM = int('#6f4a33');
const BEAM_DARK = int('#54372a');

const boardsOf = (base: string): Wall => {
  const colour = int(base);
  return (a, z) => {
    const plank = Math.floor(a / 7);
    if (a % 7 === 6) return times(colour, 0.62);
    return times(colour, 0.88 + hash(plank, 3, 5) * 0.2 - (hills(a * 4, z, 9, plank % 7) > 0.68 ? 0.12 : 0));
  };
};
/** Uneven stones with mortar in between. */
const stonesOf = (base: string, mortar: string): Wall => {
  const [stone, gap] = [int(base), int(mortar)];
  return (a, z) => {
    const row = Math.floor(z / 7);
    const from = a + (row % 2) * 7 + Math.floor(hash(row, 1, 6) * 5);
    const column = Math.floor(from / 13);
    const [u, v] = [from % 13, z % 7];
    if (v === 0 || u === 0) return gap;
    if (hash(column, row, 8) > 0.93) return times(int('#7d8f5a'), 0.9 + grain(a, z) * 0.2);
    return times(stone, (0.84 + hash(column, row, 7) * 0.26) * (v === 6 || u === 1 ? 1.1 : v === 1 ? 0.88 : 1) * (0.97 + grain(a, z) * 0.06));
  };
};
const plasterOf = (base: string): Wall => {
  const colour = int(base);
  return (a, z) => times(colour, 0.93 + hills(a, z, 15, 9) * 0.1 - (z < 12 ? (12 - z) * 0.012 : 0) + (grain(a, z) > 0.96 ? -0.07 : 0));
};
/** Plaster between dark beams, which is how you build a house when wood is cheaper than nails. */
const timberOf = (base: string): Wall => {
  const plaster = plasterOf(base);
  return (a, z, high) => {
    if (z < 8) return GREY(a, z, high);
    const u = a % T;
    const beam = u < 3 || u > T - 2 || z < 11 || z > high - 5;
    const brace = Math.abs(u - 3 - (z - 11) * 0.42) < 1.5 && u < 11 && z < 30;
    if (!beam && !brace) return plaster(a, z, high);
    return u === 2 || z === 8 ? BEAM_DARK : times(BEAM, 0.94 + grain(a >> 1, z, 2) * 0.14);
  };
};

const tilesOf = (base: string, dim = 0.72): Roof => {
  const colour = int(base);
  return (a, s) => {
    const row = Math.floor(s / 6);
    const from = a + (row % 2) * 4 + 800;
    const [u, v] = [from % 8, s % 6];
    const own = 0.88 + hash(Math.floor(from / 8), row, 12) * 0.22;
    if (v > 4.6 || (u === 0 && v > 1)) return times(colour, dim * own);
    return times(colour, own * (v < 1.3 ? 1.14 : u === 7 ? 0.9 : 1));
  };
};
const shinglesOf = (base: string): Roof => {
  const colour = int(base);
  return (a, s) => {
    const row = Math.floor(s / 8);
    const plank = Math.floor((a + hash(row, 4, 15) * 9 + 800) / 6);
    if (s % 8 > 6.6 || Math.floor(a + hash(row, 4, 15) * 9 + 800) % 6 === 0) return times(colour, 0.6);
    return times(colour, 0.8 + hash(plank, row, 16) * 0.36 + (hills(a * 3, s, 8, 17) > 0.7 ? -0.1 : 0));
  };
};

const DOOR = boardsOf('#7a4f36');
const BRICKS = stonesOf('#a0705c', '#6a4a42');
const GREY = stonesOf('#9a948c', '#6b6560');
const OLD = stonesOf('#a69f9a', '#6a6468');
const DAYLIGHT = palette('#5f8fae', '#86b9cc', '#b9dfe6', '#e8f7f5');
const UNLIT = palette('#232a40', '#2b344e', '#3b4766', '#566488');
const LAMPLIGHT = palette('#d98432', '#f0a840', '#ffcf6a', '#fff0b8');

// ---------------------------------------------------------------- houses

/** Materials of a house. */
const WALL = 1, ROOF = 2, GLASS = 3, FRAME = 4, LEAF = 5, STEP = 6, STACK = 7, TRIM = 8, SHUTTER = 9, BLOOM = 10, DARK = 11, SIGN = 12, EMBER = 13, IRON = 14, WOOD = 15;
const BRIGHT = new Set([ROOF, GLASS, EMBER]);

interface House {
  size: readonly [number, number];
  /** Which tile of the front has the door. */
  door: number;
  wall: number;
  pitch: number;
  walls: Wall;
  roof: Roof;
  glass: readonly number[];
  shutters?: string;
  /** Window boxes. Somebody has to live there for that. */
  blooms?: boolean;
  floors?: 1 | 2;
  stack?: { x: number; y: number; high: number };
  /** Boards along the edge of the roof. */
  trim: string;
  leaf?: string;
}

/** A window is a hole two pixels deep with glass at the back, or it looks like a sticker. */
const inWindow = (a: number, z: number, low: number) => {
  const u = a % T;
  return u >= 9 && u <= 22 && z >= low && z <= low + 14;
};

function house(plan: House, extra: Partial<Pick<Model, 'solid' | 'paint'>> & { high?: number } = {}): Model {
  const { size, door, wall, pitch, walls, roof, glass, blooms, floors = 1, stack, trim } = plan;
  const [W, D] = [size[0] * T, size[1] * T];
  const [inset, eave] = [3, 5];
  const [front, side] = [D - inset - 1, W - inset - 1];
  const middle = D / 2;
  const half = middle + eave;
  const top = wall + half * pitch;
  const slope = (y: number) => wall - 3 + (half - Math.abs(y + 0.5 - middle)) * pitch;
  const ledges = floors === 2 ? [13, 41] : [14];
  const shutters = plan.shutters ? int(plan.shutters) : undefined;
  const leaf = plan.leaf ? boardsOf(plan.leaf) : DOOR;
  const doorAt = (x: number, z: number) => Math.floor(x / T) === door && x % T >= 8 && x % T <= 23 && z <= 29;

  const solid = (x: number, y: number, z: number): number => {
    const more = extra.solid?.(x, y, z);
    if (more) return more;
    if (stack && Math.abs(x - stack.x) < 6 && Math.abs(y - stack.y) < 6 && z > wall && z <= stack.high) {
      return z > stack.high - 3 || Math.max(Math.abs(x - stack.x), Math.abs(y - stack.y)) < 5 ? STACK : 0;
    }
    // The roof is a sheet four thick that sticks out on all sides.
    if (x >= -2 && x < W + 2 && y >= -eave && y < D + eave) {
      const over = slope(y);
      if (z <= over && z > over - 5) return x < 1 || x > W - 2 || z < over - 3.4 ? TRIM : ROOF;
      if (z > over) return 0;
    }
    if (x < inset || x > side || y < inset || y > front + 2) return y > front && y <= front + 7 && doorAt(x, 1) && z < 3 ? STEP : 0;
    if (z < 3 && y <= front + 6 && y > front && doorAt(x, 1)) return STEP;
    if (y > front) {
      // Things on the front: sills, shutters, flower boxes and the frame of the door.
      if (doorAt(x, 1)) return (z === 30 || z === 31) && y <= front + 1 ? FRAME : 0;
      const u = x % T;
      for (const low of ledges) {
        if (Math.floor(x / T) === door && low < 32) continue;
        if (blooms && low === ledges[0] && z >= low - 5 && z <= low + 1 && u >= 8 && u <= 23) return z > low - 2 ? BLOOM : WOOD;
        if (z === low - 1 && u >= 8 && u <= 23 && y <= front + 1) return FRAME;
        if (shutters && y <= front + 1 && z >= low && z <= low + 14 && ((u >= 4 && u <= 8) || (u >= 23 && u <= 27))) return SHUTTER;
      }
      return 0;
    }
    if (z > Math.min(slope(y) - 4, top)) return 0;
    if (doorAt(x, z) && y > front - 2) return 0;
    if (doorAt(x, z)) return LEAF;
    for (const low of ledges) {
      if (inWindow(x, z, low) && !(Math.floor(x / T) === door && low < 32)) {
        if (y > front - 2) return 0;
        if (y > front - 4) return GLASS;
      }
      if (inWindow(y, z, low) && y < front) {
        if (x > side - 2) return 0;
        if (x > side - 4) return GLASS;
      }
    }
    return WALL;
  };

  const paint = (what: number, x: number, y: number, z: number, face: Face): number => {
    const a = face === 'east' ? y : x;
    const under = slope(face === 'east' ? y : D) - z;
    // The roof throws a shadow on the wall below it.
    const eaves = (colour: number) => (face !== 'top' && under < 13 && face === 'south' ? shaded(colour, 0.34 - under * 0.016) : colour);
    switch (what) {
      case WALL:
        return eaves(walls(a, z, wall));
      case ROOF: {
        const s = Math.abs(y + 0.5 - middle);
        const lit = y >= middle ? 1 : 0.76;
        if (s < 1.6) return times(int(trim), 1.05);
        return times(roof(x, s * 1.35), lit);
      }
      case GLASS: {
        const [u, v] = [a % T, (z - ledges[z >= 41 && ledges.length > 1 ? 1 : 0]!) % 28];
        if (u === 9 || u === 22 || v <= 0 || v >= 14 || u === 15 || u === 16 || v === 7) return times(BEAM, face === 'east' ? 0.8 : 1);
        const shine = (u + (14 - v)) / 27 + (grain(a >> 1, z >> 1, 3) - 0.5) * 0.08;
        return times(tone(glass, 1 - shine), face === 'east' ? 0.84 : 1);
      }
      case FRAME: return BEAM;
      case LEAF: {
        const u = x % T;
        if (u === 8 || u === 23 || z >= 28) return BEAM_DARK;
        if (z === 7 || z === 22) return int('#3d3a46');
        if (u >= 19 && u <= 20 && z >= 13 && z <= 15) return int('#f2c14e');
        return eaves(leaf(u - 9, z, 30));
      }
      case STEP: return times(int('#a9a3a0'), face === 'top' ? 1.06 : 0.86);
      case STACK: {
        if (z > stack!.high - 3) return int('#6d5a58');
        return BRICKS(a + 3, z, 0);
      }
      case TRIM: return times(int(trim), face === 'east' ? 1 : 0.9);
      case SHUTTER: return times(shutters!, z % 4 === 0 ? 0.72 : 1);
      case BLOOM: {
        const n = hash(x >> 1, z >> 1, 18);
        return int(n > 0.72 ? '#f7cf5e' : n > 0.48 ? '#ee6a6a' : n > 0.3 ? '#fdf9f0' : '#4d8a45');
      }
      case WOOD: return times(BEAM, 1.12);
      default: return extra.paint!(what, x, y, z, face);
    }
  };
  return { size, high: Math.max(Math.ceil(top) + 2, stack?.high ?? 0, extra.high ?? 0), margin: 9, solid, paint, bright: BRIGHT };
}

/** The lodgings of the Guild: red tiles, flowers under the windows, the only welcome the valley could afford. */
const hut = house({ size: [3, 2], door: 1, wall: 42, pitch: 0.72, walls: timberOf('#f3e6cc'), roof: tilesOf('#cf5148'), glass: DAYLIGHT, shutters: '#4f7f66', blooms: true, trim: '#8f3a38', stack: { x: 78, y: 20, high: 80 } });
const [MILL_STONE, MILL_WOOD] = [stonesOf('#b7b0a6', '#7c766f'), timberOf('#ece4d2')];
const mill = house({ size: [3, 2], door: 1, wall: 66, pitch: 0.72, floors: 2, walls: (a, z, high) => (z < 32 ? MILL_STONE(a, z, high) : z < 35 ? BEAM : MILL_WOOD(a, z, high)), roof: shinglesOf('#5b7fae'), glass: DAYLIGHT, trim: '#3b567c' });
const TOWN_WALLS = ['#cfc6b8', '#c4b7b0', '#b9bfb8', '#d0bfa6'];
const TOWN_ROOFS = ['#5f6a86', '#6d5f73', '#56707a', '#75635c'];
const town = (variant: number) => house({ size: [3, 2], door: 1, wall: 45, pitch: 0.86, walls: timberOf(TOWN_WALLS[variant % 4]!), roof: tilesOf(TOWN_ROOFS[variant % 4]!), glass: UNLIT, shutters: ['#4c5a78', '#6b4a58', '#4e6a62', '#6d5a44'][variant % 4]!, trim: '#3c4258', leaf: '#5a4438', stack: { x: variant % 2 ? 20 : 76, y: 18, high: 84 } });
const warm = house({ size: [3, 2], door: 1, wall: 45, pitch: 0.86, walls: timberOf('#e2d3b6'), roof: tilesOf('#6a6480'), glass: LAMPLIGHT, shutters: '#a8623a', blooms: true, trim: '#4a3c50', leaf: '#a0522f', stack: { x: 76, y: 18, high: 86 } });

/** The town hall: two rows of windows, stone pillars, and a bell nobody has rung in thirty years. */
const hall = (() => {
  const [W, D] = [7 * T, 2 * T];
  const middle = W / 2;
  const bell = 116;
  const plaster = plasterOf('#beb4a6');
  const slate = tilesOf('#4c5875');
  return house(
    { size: [7, 2], door: 3, wall: 70, pitch: 0.6, floors: 2, walls: (a, z, high) => (z < 10 || Math.abs((a % T) - 0.5) < 3 ? OLD(a, z, high) : z > 34 && z < 38 ? int('#8f8890') : plaster(a, z, high)), roof: slate, glass: UNLIT, trim: '#333b54', leaf: '#4a3a44' },
    {
      high: bell + 24,
      solid: (x, y, z) => {
        const [dx, dy] = [Math.abs(x + 0.5 - middle), Math.abs(y + 0.5 - D / 2)];
        if (dx < 13 && dy < 13 && z > 76 && z <= bell) {
          const open = z > 92 && z < 110 && (dx < 8 || dy < 8);
          if (open && Math.hypot(dx, dy) < 5.5 - (z - 95) * 0.2 && z > 95 && z < 108) return SIGN;
          if (open) return dx < 8 && dy < 8 ? 0 : Math.min(dx, dy) < 8 ? 0 : DARK;
          return DARK;
        }
        const cone = bell + (15 - Math.max(dx, dy)) * 1.5;
        return z > bell && z <= cone ? IRON : 0;
      },
      paint: (what, x, y, z, face) => {
        if (what === SIGN) return times(int('#c9973a'), 0.8 + (z - 95) * 0.03);
        if (what === IRON) return times(slate(face === 'east' ? y : x, z), face === 'east' ? 0.8 : 1.05);
        return z > 113 || z < 80 ? int('#8f8890') : OLD(face === 'east' ? y : x, z, 0);
      },
    },
  );
})();

/** The smithy. One side of it is a hole with a fire in it, because a wall there would only burn down again. */
const forge = (() => {
  const [W, D] = [3 * T, 2 * T];
  const stone = stonesOf('#8d8790', '#514c58');
  const [front, back] = [D - 4, D - 28];
  const inside = (x: number, z: number) => x >= 24 && x <= 74 && z <= 38 - Math.max(0, Math.abs(x - 49) - 17) * 0.9;
  const base = house({ size: [3, 2], door: 9, wall: 50, pitch: 0.6, walls: stone, roof: shinglesOf('#7c6656'), glass: LAMPLIGHT, trim: '#43363a', stack: { x: 49, y: 16, high: 102 } });
  return {
    ...base,
    high: 102,
    bright: new Set([ROOF, GLASS, EMBER]),
    solid: (x: number, y: number, z: number) => {
      // A horseshoe on a board, hung out where the road can see it.
      if (y >= D - 3 && y <= D + 4 && x >= 84 && x <= 85 && z >= 37 && z <= 39) return IRON;
      if (y === D + 1 && x >= 78 && x <= 92 && z >= 23 && z <= 36) return SIGN;
      if (y >= front - 1 && y <= front + 2 && (x === 22 || x === 23 || x === 75 || x === 76) && z <= 39) return WOOD;
      if (inside(x, z) && y > back) {
        // The hearth: a block of stone with coals on top, and a hood above it.
        if (y < back + 15 && x > 33 && x < 65) return z < 9 ? DARK : z < 11 + hills(x, y, 5, 3) * 13 * (1 - Math.abs(x - 49) / 19) && Math.abs(x - 49) < 13 ? EMBER : 0;
        return y > front ? 0 : z === 0 ? STEP : 0;
      }
      const what = base.solid(x, y, z);
      return what === GLASS || (what !== 0 && what !== ROOF && what !== TRIM && what !== STACK && x < W - 3) ? (y > front ? 0 : WALL) : what;
    },
    paint: (what: number, x: number, y: number, z: number, face: Face) => {
      if (what === EMBER) return tone(palette('#a8322a', '#e0612c', '#ff9a3c', '#ffd75a', '#fff3c0'), hills(x, y + z, 5, 4) * 0.7 + 0.35 - (z - 9) * 0.03);
      if (what === DARK) return times(stone(x, z, 0), face === 'top' ? 0.7 : 0.86);
      if (what === IRON) return int('#2c2b38');
      if (what === WOOD) return times(BEAM, 0.9);
      if (what === STEP) return blend(times(int('#6a5650'), 0.8 + hills(x, y, 6, 5) * 0.3), int('#ff9a3c'), Math.max(0, 0.5 - Math.hypot(x - 49, y - back - 12) / 60));
      if (what === SIGN) {
        const [dx, dz] = [x - 85, z - 30.5];
        const r = Math.hypot(dx, dz);
        if (x === 78 || x === 92 || z === 23 || z === 36) return BEAM_DARK;
        return r > 2.4 && r < 5 && !(dz < -1.5 && Math.abs(dx) < 2.4) ? int('#e6eaf2') : int('#9a6a47');
      }
      // Whatever the fire can see, the fire paints.
      if (what === WALL && y <= back && face === 'south' && inside(x, z)) return blend(shaded(stone(x, z, 0), 0.35), int('#ff9a3c'), Math.max(0, 0.75 - Math.hypot(x - 49, z - 14) / 34));
      if (what === WALL && face === 'south') return shaded(stone(x, z, 0), z > 26 ? 0.3 : 0);
      return base.paint(what, x, y, z, face);
    },
  } satisfies Model;
})();

/**
 * Noa's shed. The door is for people, and the rest of the front is for something else: it is on hinges, and it goes up like the lid of a box.
 * `inside`: what you see once it is open.
 */
const shed = (inside: 'shut' | 'boat' | 'empty' | 'keel' | 'table') => {
  const front = 2 * T - 4;
  const [left, right, top] = [6, 3 * T - 3, 39];
  const boards = boardsOf('#9a8466');
  const lid = boardsOf('#4f8a8c');
  const base = house({ size: [4, 2], door: 3, wall: 50, pitch: 0.62, walls: (a, z, high) => (z < 6 ? GREY(a, z, high) : boards(a, z, high)), roof: shinglesOf('#8a6a52'), glass: DAYLIGHT, trim: '#5d4436', leaf: '#8a5a3c' });
  const gate = (x: number, z: number) => x >= left && x <= right && z <= top;
  const hinge = (x: number) => Math.abs(((x - left) % 30) - 15) < 2.5;
  const back = 12;
  const [LID, STRAP, FLOOR, THING, LAMP] = [WOOD, IRON, STEP, DARK, EMBER];
  // As far forward as it goes, or all you see of it is the edge under the lid.
  const [deep, low] = [28, 3];
  const thing = (x: number, y: number, z: number): number => {
    const [v, h] = [y - deep - T / 2, z - low];
    if (h < 0) return 0;
    if (inside === 'boat') return inTheShed.hull(x, y - deep, h);
    // A beam on two blocks, and ribs on one half of it.
    if (inside === 'keel') return x > 12 && x < 88 && Math.abs(v) < 2 && h > 3 && h < 8 ? 1 : x > 20 && x < 58 && x % 9 < 3 && h > 7 && h < 24 && Math.abs(Math.abs(v) - 3 - Math.sqrt(h - 7) * 2) < 1.6 ? 3 : Math.abs(v) < 5 && h < 4 && (Math.abs(x - 22) < 4 || Math.abs(x - 78) < 4) ? 5 : 0;
    // One long table, and nobody has to sit at the end of it.
    if (inside === 'table') return x > 22 && x < 80 && Math.abs(v) < 9 ? (h > 11 && h < 15 ? 3 : h > 14 && h < 19 && x % 12 < 5 && Math.abs(Math.abs(v) - 4) < 2.5 ? 2 : h < 12 && (x < 27 || x > 75) ? 5 : 0) : 0;
    return 0;
  };
  return {
    ...base,
    margin: 14,
    bright: new Set([ROOF, GLASS, EMBER]),
    solid: (x: number, y: number, z: number) => {
      if (inside === 'shut') {
        if (gate(x, z) && y > front && y <= front + 2) return hinge(x) && z > top - 12 ? STRAP : y === front + 1 ? LID : 0;
        const what = base.solid(x, y, z);
        // No windows in the lid.
        return gate(x, z) && y > front - 5 && (what === GLASS || what === 0) && y <= front ? WALL : gate(x, z) && y > front ? 0 : what;
      }
      // Up, and held by two poles.
      if (x >= left && x <= right && y > front && y < front + 13 && z > top + 1 && z <= top + 3) return hinge(x) ? STRAP : LID;
      if ((Math.abs(x - left - 2) < 1.2 || Math.abs(x - right + 2) < 1.2) && y > front + 9 && y < front + 12 && z <= top + 1) return TRIM;
      if (gate(x, z) && y > back && y <= front) {
        if (inside === 'table' && Math.hypot(x - 50, (y - 40), (z - 31) * 0.9) < 3.4) return LAMP;
        return thing(x, y, z) ? THING : z === 0 ? FLOOR : 0;
      }
      if (gate(x, z) && y > front) return 0;
      const what = base.solid(x, y, z);
      return what === GLASS && gate(x, z) ? WALL : what;
    },
    paint: (what: number, x: number, y: number, z: number, face: Face) => {
      if (what === LID) return inside === 'shut' ? times(lid(x, z, 0), z === 2 || z === 20 ? 0.78 : 1) : times(lid(x, y * 2, 0), face === 'top' ? 1.04 : 0.8);
      if (what === STRAP) return int('#3d3a46');
      if (what === LAMP) return int('#ffcf6a');
      if (inside !== 'shut') {
        const lit = inside === 'table' ? 0.12 : 0.28;
        if (what === THING) return shaded(inTheShed.paintBoat(thing(x, y, z), x, y - deep, z - low, face === 'top'), lit * 0.3);
        if (what === FLOOR && y <= front && gate(x, 0)) return shaded(times(int('#a98a62'), 0.86 + grain(x >> 1, y) * 0.14 - (y % 8 === 7 ? 0.16 : 0)), lit * (1.5 - (y - back) / 60));
        if (what === WALL && y <= back && face === 'south' && gate(x, z)) return shaded(boards(x, z, 50), lit + 0.2);
      }
      return base.paint(what, x, y, z, face);
    },
  } satisfies Model;
};

// ---------------------------------------------------------------- the pyramid

/** Three storeys, a staircase, and a small house on top. The Hero has already been told not to climb it. */
const pyramid: Model = (() => {
  const S = 5 * T;
  const [storey, inset] = [22, 19];
  const floor = storey * 3;
  const middle = S / 2;
  const stone = stonesOf('#c8b98f', '#8f8262');
  const slab = (x: number, y: number) => {
    if (x % 16 === 0 || y % 16 === 0) return int('#a89a76');
    return hills(x, y, 9, 31) > 0.76 ? times(int('#8fa565'), 0.9 + grain(x, y) * 0.2) : times(int('#dccfa8'), 0.92 + grain(x, y) * 0.1);
  };
  return {
    size: [5, 5],
    high: floor + 46,
    margin: 4,
    solid: (x, y, z) => {
      const dx = Math.abs(x + 0.5 - middle);
      // The stairs are cut out of the south side and run between two low walls.
      if (dx < 19 && y >= S - floor && y < S) {
        const rise = Math.ceil((S - y) / 4) * 4;
        return z <= Math.min(floor, dx > 13 ? rise + 5 : rise) ? (dx > 13 ? 3 : 2) : 0;
      }
      if (z <= floor) {
        // Each storey is smaller than the one below, and leans in a little.
        const level = Math.min(2, Math.floor((z - 1) / storey));
        const lean = level * inset + Math.floor((z - level * storey) / 6);
        return x >= lean && y >= lean && x < S - lean && y < S - lean ? 1 : 0;
      }
      const dy = Math.abs(y + 0.5 - middle + 8);
      if (dx < 19 && dy < 14 && z <= floor + 27) {
        if (y > middle + 3 && dx < 7 && z < floor + 19) return y > middle + 4 ? 0 : 5;
        return z > floor + 21 ? 4 : dx < 17 && dy < 12 ? 1 : 0;
      }
      // The comb on the roof.
      return dx < 14 && dy < 3 && z <= floor + 45 && ((z - floor - 27) % 9 > 5 || dx % 9 > 5 || dx > 11) ? 4 : 0;
    },
    paint: (what, x, y, z, face) => {
      const a = face === 'east' ? y : x;
      if (what === 5) return int('#221f2c');
      if (what === 4) return times(int((a >> 2) % 3 === 0 && z % 9 < 4 ? '#e8c25a' : '#b9573f'), 0.92 + grain(a, z) * 0.14);
      if (what === 2) return times(int('#e6d9b4'), face === 'top' ? 1.03 : 0.78);
      if (what === 3) return times(int('#bfae84'), face === 'top' ? 1.12 : 0.95);
      if (face === 'top') return slab(x, y);
      if (hills(a, z * 0.4, 7, 33) > 0.8 && z % storey > 6) return int('#7d9450');
      return times(stone(a, z, 0), z < floor && z % storey === 0 ? 1.16 : 1);
    },
  };
})();

// ---------------------------------------------------------------- walls, rocks and the gate: one tile each

const INDOORS = 44;
const PLASTER = plasterOf('#efe2c6');
/** Plaster above, wooden panels below, and a rail where people hang their elbows. */
const room = (a: number, z: number): number => {
  if (z > INDOORS - 4) return int(z === INDOORS - 3 ? '#8a5f42' : '#6b4631');
  if (z > 17) return times(PLASTER(a, z, 0), z > INDOORS - 9 ? 0.86 : 1);
  if (z >= 15) return int(z === 17 ? '#b07f58' : '#7a5238');
  if (z < 3) return int('#5c3a2c');
  const u = a % 16;
  if (u === 0) return int('#5f3f2e');
  const panel = u > 3 && u < 13 && z > 5 && z < 13;
  return times(int('#94674a'), (panel ? (u === 4 || z === 12 ? 0.78 : 1.06) : 0.96) + hash(a, z >> 3, 34) * 0.06);
};
const CAPS = int('#4b3a36');
const wallWith = (picture?: (a: number, z: number) => number | undefined): Model => ({
  size: [1, 1],
  high: INDOORS,
  margin: 0,
  joins: true,
  solid: (x, y) => (x >= 0 && y >= 0 && x < T && y < T ? 1 : 0),
  paint: (_what, x, y, z, face) => (face === 'top' ? times(CAPS, y % 12 === 11 ? 0.8 : 0.94 + hills(x, y * 4, 20, 64) * 0.16) : (face === 'south' ? picture?.(x, z) : undefined) ?? room(face === 'east' ? y : x, z)),
});
/** As tall as the wall beside it, but with no face to show. */
const corner = wallWith(() => CAPS);
/** Crooked letters and a smudge. The smudge is a paw print, for anyone who goes back to look at it after the ending. */
const call = wallWith((a, z) => {
  const [u, v] = [a - 5, 40 - z];
  if (u < 0 || u > 21 || v < 0 || v > 24) return undefined;
  if (u === 0 || u === 21 || v === 0 || v === 24) return int('#cdbf9f');
  if ((u < 3 || u > 18) && v < 3) return int('#c0392f');
  const paw = Math.hypot((u - 16) / 1.3, v - 20) < 1.9 || [[13, 18], [15, 16], [17, 16], [19, 18]].some(([px, py]) => Math.hypot(u - px!, v - py!) < 1.1);
  if (paw) return int('#c9622a');
  const crooked = Math.round(Math.sin(u * 0.9) * 0.8);
  if (v - crooked >= 4 && v - crooked <= 7) return u > 2 && u < 19 && u % 4 !== 3 && !(v - crooked === 5 && u % 4 === 1) ? int('#8f2a2a') : int('#fdf9f0');
  const line = [10, 13, 16, 19].includes(v - (u % 5 === 0 ? 1 : 0));
  return line && u > 2 && u < (v > 15 ? 11 : 18) && hash(u, v, 35) > 0.2 ? int('#4a4658') : int(u + v > 38 ? '#e9e0ca' : '#fdf9f0');
});
/** A pale patch where something used to hang, narrow at the shoulders and wide at the hem. */
const hook = wallWith((a, z) => {
  const [dx, down] = [Math.abs(a - 15.5), INDOORS - 7 - z];
  if (down >= 0 && down < 3 && dx < 1.5) return int(down === 0 ? '#c9d0da' : '#3a3645');
  if (down === 3 && dx < 3) return int('#3a3645');
  return down > 5 && down < 31 && dx < 3.5 + (down - 5) * 0.34 ? int(dx > 2.4 + (down - 5) * 0.34 ? '#f3e9d2' : '#fdf6e6') : undefined;
});

/** Cogwheels on a board full of holes. Which of them are turning is something that you only see from close up. */
const cogs = wallWith((a, z) => {
  const [u, v] = [a - 3, 39 - z];
  if (u < 0 || u > 25 || v < 0 || v > 25) return undefined;
  if (u === 0 || u === 25 || v === 0 || v === 25) return int('#5d4030');
  for (const [cx, cy, r] of [[7, 8, 5.4], [16.4, 8, 3.4], [18, 17, 5.4], [7, 19, 3.4]] as const) {
    const [dx, dy] = [u - cx, v - cy];
    const far = Math.hypot(dx, dy);
    if (far < 1.3) return int('#3d3a46');
    if (far < r - 1 || (far < r + 0.9 && Math.cos(Math.atan2(dy, dx) * Math.round(r * 2)) > -0.1)) return times(int(r > 4 ? '#c9953f' : '#a9b2bd'), far < r - 2 ? 0.86 : 1.04);
  }
  return times(int('#8a6446'), u % 5 === 2 && v % 5 === 3 ? 0.55 : 0.94 + grain(u, v) * 0.1);
});

/** Nobody ever meant to show this one to anybody. */
const DAMP = stonesOf('#7d7787', '#454152');
const vault: Model = { ...wallWith(), paint: (_what, x, y, z, face) => (face === 'top' ? times(CAPS, 0.94 + hills(x, y * 4, 20, 64) * 0.16) : shaded(DAMP(face === 'east' ? y : x, z, 0), z < 9 ? 0.2 : 0)) };

/**
 * The wall. It is twenty-four tiles long, and everybody in the valley knows the crack in it: it looks like a tree.
 * Nobody has ever wondered why there is a branch wherever something has been pushing back.
 */
const LONG = 24 * T;
const CRACK: readonly (readonly [x0: number, z0: number, x1: number, z1: number, wide: number])[] = (() => {
  const lines: [number, number, number, number, number][] = [];
  const grow = (x: number, z: number, angle: number, long: number, wide: number, seed: number) => {
    if (long < 7 || lines.length > 70) return;
    const [x1, z1] = [x + Math.cos(angle) * long * 2.1, z + Math.sin(angle) * long * 0.62];
    lines.push([x, z, x1, z1, wide]);
    const turn = 0.32 + hash(seed, 1, 157) * 0.42;
    grow(x1, z1, angle + turn, long * 0.8, wide * 0.72, seed * 2 + 1);
    grow(x1, z1, angle - turn * 0.9, long * 0.76, wide * 0.7, seed * 2 + 2);
  };
  const middle = LONG / 2 - 16;
  grow(middle, 0, Math.PI / 2, 15, 2.4, 1);
  grow(middle, 9, 0.42, 34, 1.9, 5);
  grow(middle, 9, Math.PI - 0.42, 34, 1.9, 9);
  return lines;
})();
const crackAt = (a: number, z: number): number => {
  let near = 99;
  for (const [x0, z0, x1, z1, wide] of CRACK) {
    if (a < Math.min(x0, x1) - 8 || a > Math.max(x0, x1) + 8) continue;
    const [dx, dz] = [x1 - x0, z1 - z0];
    const s = Math.max(0, Math.min(1, ((a - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz)));
    near = Math.min(near, Math.hypot(a - x0 - dx * s, z - z0 - dz * s) + (hills(a, z, 5, 158) - 0.5) * 1.6 - wide);
  }
  return near;
};
const BLOCKS = stonesOf('#a49ca2', '#696270');
const damWall = (mended: boolean): Model => ({
  size: [24, 1], high: 54, margin: 0,
  solid: (x, y, z) => {
    if (x < 0 || x >= LONG || y < 0 || y >= T) return 0;
    // Buttresses, and a walk along the top with a low wall on both sides.
    if (y > 25) return x % 128 > 104 && x % 128 < 122 && z < 44 - (y - 25) * 2 ? 1 : 0;
    return z < 44 || (y > 19 && z < 54 && !(x % 16 < 5 && z > 49)) || (y < 4 && z < 50) ? 1 : 0;
  },
  paint: (_what, x, y, z, face) => {
    if (face === 'top') return times(int('#b5adb0'), 0.86 + hills(x, y, 9, 159) * 0.24 + (x % 32 === 0 ? -0.2 : 0));
    const a = face === 'east' ? y : x;
    const stone = BLOCKS(a, z, 0);
    const near = face === 'south' ? crackAt(a, z) : 99;
    if (mended) return near < 1.6 ? times(tone(palette('#e9dcc0', '#d9a873', '#c98a6a', '#e2c98f'), hash(Math.floor(a / 9), z >> 3, 160)), 0.94 + grain(a, z) * 0.12) : near < 2.6 ? int('#8a7f86') : stone;
    if (near < 0) return int('#231d2c');
    if (near < 1.2) return int('#4a4356');
    // It isn't dry behind there, and it hasn't been for a while.
    return near < 9 - z * 0.08 ? shaded(stone, 0.36 - near * 0.03) : hills(a, z * 0.3, 11, 161) > 0.76 ? times(int('#6f8f5c'), 0.86 + grain(a, z) * 0.2) : stone;
  },
});

/** `open` says on which sides there is no more rock. Only there it gets a round shoulder, so ten rocks in a row make one cliff. */
export interface Open { north: boolean; south: boolean; west: boolean; east: boolean }
const rock = (variant: number, open: Open): Model => {
  const greys = palette('#4d4656', '#625a69', '#7a7180', '#938a96', '#aea6ac', '#c4bdbd');
  const height = (x: number, y: number) => {
    let far = 40;
    if (open.north) far = Math.min(far, y);
    if (open.west) far = Math.min(far, x);
    if (open.south) far = Math.min(far, T - 1 - y);
    if (open.east) far = Math.min(far, T - 1 - x);
    // Away from the edges all rocks are equally high, or you would see where one tile ends.
    const inner = Math.min(x, y, T - 1 - x, T - 1 - y);
    const lump = (hills(x, y, 11, variant * 5 + 41) - 0.5) * 11 * Math.min(1, inner / 7);
    const shoulder = far > 11 ? 0 : (11 - far) * (0.7 + hills(x, y, 6, variant + 47) * 1.1);
    return far < hills(x + y, variant * 9, 5, 48) * 4 ? -1 : 27 + lump - shoulder;
  };
  const map = Float32Array.from({ length: T * T }, (_, i) => height(i % T, Math.floor(i / T)));
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= T || y >= T ? -1 : map[y * T + x]!);
  return {
    size: [1, 1],
    high: 34,
    margin: 0,
    joins: true,
    solid: (x, y, z) => (z <= at(x, y) ? 1 : 0),
    paint: (_what, x, y, z, face) => {
      if (face === 'top') {
        const lean = at(Math.max(0, x - 2), Math.max(0, y - 2)) - at(Math.min(T - 1, x + 2), Math.min(T - 1, y + 2));
        const moss = hills(x + variant * 40, y, 10, 49);
        if (moss > 0.74 && z > 24) return times(int('#6f8252'), 0.85 + grain(x, y) * 0.3);
        return tone(greys, 0.56 - lean * 0.05 + (hills(x + variant * 40, y, 7, 50) - 0.5) * 0.34 + (grain(x, y) - 0.5) * 0.16);
      }
      const a = (face === 'east' ? y + 40 : x) + variant * 64;
      // Layers that wander up and down, and cracks across them.
      const layer = (z + hills(a, 3, 12, 51) * 9) % 8;
      const crack = Math.abs(((a + hills(z, a >> 4, 6, 52) * 8) % 17) - 8) < 0.7;
      return crack || layer < 1 ? greys[0]! : tone(greys, 0.18 + layer * 0.055 + z * 0.008 + (grain(a, z) - 0.5) * 0.16);
    },
  };
};

const PALINGS = boardsOf('#b58458');
const gate: Model = {
  size: [1, 1],
  high: 32,
  margin: 0,
  solid: (x, y, z) => {
    if (x < 0 || x >= T) return 0;
    const post = x < 4 || x > T - 5;
    if (post) return y >= 12 && y <= 19 && z <= 31 ? 1 : 0;
    if (y >= 14 && y <= 16) return (x % 6 !== 0 && z >= 2 && z <= 24 + (x % 6 === 3 ? 2 : 0)) ? 2 : 0;
    return y >= 17 && y <= 18 && ((z >= 5 && z <= 8) || (z >= 18 && z <= 21) || Math.abs(z - 6 - (x - 4) * 0.55) < 2) ? 3 : 0;
  },
  paint: (what, x, _y, z, face) => {
    if (what === 3) return times(int('#8a5f42'), grain(x, z) > 0.9 ? 0.8 : 1);
    if (what === 1) return z > 28 ? int('#d9b45a') : times(BEAM, face === 'top' ? 1.2 : 0.95 + (x % 3) * 0.05);
    return PALINGS(x + 1, z, 0);
  },
};

// ---------------------------------------------------------------- furniture

const box = (x: number, y: number, z: number, [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], [z0, z1]: readonly [number, number]) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && z >= z0 && z <= z1;
const oak = (x: number, y: number) => times(int('#b07a50'), 0.88 + hash(Math.floor(y / 6), 2, 36) * 0.14 + (hills(x, y * 5, 12, 37) > 0.66 ? -0.1 : 0) - (y % 6 === 5 ? 0.25 : 0));

const table: Model = {
  size: [1, 1], high: 26, margin: 0,
  solid: (x, y, z) => {
    if (box(x, y, z, [0, 31], [3, 28], [15, 18])) return 1;
    // Two cups, although only one person lives here.
    for (const [cx, cy] of [[9, 19], [23, 10]] as const) {
      const r = Math.hypot(x - cx, y - cy);
      if (z > 18 && z < 24 && r < 3.6) return z === 23 && r < 2.6 ? 3 : 2;
    }
    if (box(x, y, z, [13, 20], [18, 25], [19, 19])) return 4;
    return z < 15 && (x < 5 || x > 26) && ((y > 4 && y < 9) || (y > 22 && y < 27)) ? 5 : 0;
  },
  paint: (what, x, y, z, face) => (what === 1 ? (face === 'top' ? oak(x, y) : int('#7a5238')) : what === 2 ? int(z === 21 ? '#5b8fb0' : '#f7f1e4') : what === 3 ? int('#a8672a') : what === 4 ? int((x - 16) ** 2 + (y - 21) ** 2 < 6 ? '#e0a94f' : '#f3e6cc') : int('#6b4631')),
};
const stove: Model = {
  size: [1, 1], high: 58, margin: 0, bright: new Set([2]),
  solid: (x, y, z) => {
    if (z > 30) return Math.hypot(x - 20, y - 9) < 4 ? 3 : z < 41 && Math.hypot(x - 10, y - 18) < (z > 36 ? 2 : 5.4 - (z - 31) * 0.2) ? 4 : 0;
    if (!box(x, y, z, [2, 29], [3, 28], [0, 30])) return 0;
    if (z < 4) return x < 7 || x > 24 ? 1 : 0;
    const door = x > 8 && x < 23 && z > 8 && z < 21;
    return door && y > 26 ? 0 : door && y > 24 ? 2 : 1;
  },
  paint: (what, x, y, z, face) => {
    if (what === 2) return x === 15 || z === 15 ? int('#2b2a35') : tone(palette('#c4402a', '#f08a3a', '#ffc04a', '#fff0b0'), hills(x, z, 5, 38) * 0.7 + (21 - z) * 0.03);
    if (what === 4) return times(int('#8fa3b5'), face === 'top' ? 1.15 : x < 9 ? 1.1 : 0.85);
    if (what === 3) return int(x < 19 ? '#5a5d72' : '#3a3c4d');
    if (face === 'top') return int(Math.abs(Math.hypot(x - 20, y - 21) - 5) < 1 ? '#23222d' : '#474a5c');
    return int(z === 29 || z === 5 ? '#5f6378' : x === 24 && z > 12 && z < 17 ? '#c9a24a' : '#35374a');
  },
};
/** Not every ballad is the same length. */
const shelvesWith = (thing: (a: number, row: number, v: number) => number | undefined): Model => ({
  size: [1, 1], high: 46, margin: 0,
  solid: (x, y, z) => {
    if (!box(x, y, z, [0, 31], [6, 26], [0, 45])) return 0;
    const frame = x < 2 || x > 29 || z % 14 < 2 || z > 43 || y < 12;
    if (frame) return 1;
    return y < 24 && thing(x - 2, Math.floor(z / 14), (z % 14) - 2) !== undefined ? 2 : 0;
  },
  paint: (what, x, y, z, face) => (what === 2 ? thing(x - 2, Math.floor(z / 14), (z % 14) - 2)! : y < 12 && face === 'south' ? int('#4b3226') : face === 'top' ? oak(x, y) : int(x === 1 || z % 14 === 1 ? '#a9764f' : '#7a5238')),
});
const SPINES = palette('#9c3b46', '#3f6b8c', '#5b7a52', '#c98a3a', '#7a5a8c', '#d9cdb4');
const ballads = shelvesWith((a, row, v) => {
  const book = Math.floor(a / 4);
  if (hash(book, row, 31) > 0.86 || v > 6 + hash(book, row, 33) * 4) return undefined;
  const spine = SPINES[Math.floor(hash(book, row, 32) * 6)]!;
  return a % 4 === 0 ? times(spine, 0.62) : v === 5 || v === 2 ? int('#f2c95e') : times(spine, a % 4 === 1 ? 1.12 : 1);
});
/** Every plea that was never answered, rolled up, with a ribbon around it. Nobody ever threw one away, and nobody ever read one. */
const RIBBONS = palette('#b5433c', '#3f6b8c', '#8a6a3a', '#6b5a7c');
const pleas = shelvesWith((a, row, v) => {
  const [column, u, layer] = [Math.floor(a / 5), a % 5, Math.floor(v / 4)];
  if (layer > 2 || (layer === 2 && hash(column, row, 154) > 0.55)) return undefined;
  const w = v % 4;
  if ((u === 0 || u === 4) && (w === 0 || w === 3)) return undefined;
  if (u === 2 && (w === 1 || w === 2)) return RIBBONS[Math.floor(hash(column, row + layer * 3, 155) * 4)]!;
  return times(int('#e9dcbb'), (0.78 + hash(column, row * 3 + layer, 156) * 0.24) * (w === 0 ? 0.8 : 1));
});
/** One of them is on top, unrolled, because somebody has been looking at it. It is a house, the sun, and four people holding hands. */
const drawing: Model = {
  ...pleas,
  high: 66,
  solid: (x, y, z) => (z > 45 ? (x > 5 && x < 27 && y === 16 && z < 65 ? 3 : 0) : pleas.solid(x, y, z)),
  paint: (what, x, y, z, face) => {
    if (what !== 3) return pleas.paint(what, x, y, z, face);
    const [u, v] = [x - 6, 64 - z];
    if (u === 0 || u === 20 || v === 0 || v === 18) return int('#d9cba6');
    if (Math.hypot(u - 16.5, v - 4) < 2.3) return int('#f0b429');
    if (u > 2 && u < 9 && ((v > 6 && v < 12 && (u === 3 || u === 8 || v === 11)) || Math.abs(u - 5.5) + 3 === v || (v === 7 && Math.abs(u - 5.5) < 4))) return int('#c0392f');
    if (u > 9 && u < 19 && v > 9 && v < 17) {
      const [who, w] = [Math.floor((u - 10) / 2.3), (u - 10) % 2.3 < 1];
      const tall = [10, 11, 13, 14][who] ?? 99;
      if (w && v === tall) return int('#e08a4a');
      if (w && v > tall) return int(['#3f6b8c', '#5b7a52', '#8a4a7a', '#c0392f'][who]!);
      if (v === 14 && !w) return int('#5a5048');
    }
    return int(v > 16 ? '#8fb56a' : '#fdf6e3');
  },
};
/** The only one that anybody ever took anything from. */
const empty = shelvesWith(() => undefined);
/** Oil jars. They are all empty, and all of them are clean. */
const jars = shelvesWith((a, row, v) => {
  const [jar, u] = [Math.floor(a / 9), a % 9];
  if (hash(jar, row, 39) > 0.8) return undefined;
  const wide = v < 6 ? 3.6 : v < 8 ? 1.8 : v < 9 ? 2.4 : 0;
  if (Math.abs(u - 4) > wide) return undefined;
  return v === 8 ? int('#7a5238') : times(int('#9fc4c4'), u < 3 ? 1.25 : u > 5 ? 0.72 : 0.95);
});
/** Somebody comes down here to work. A lamp, a stool pushed in, and one plea he hasn't put back yet. */
const bench: Model = {
  ...table,
  high: 44,
  bright: new Set([7]),
  solid: (x, y, z) => {
    if (box(x, y, z, [6, 18], [12, 22], [19, 19])) return 8;
    const r = Math.hypot(x - 25, y - 12);
    if (z > 18) return z < 21 ? (r < 4 ? 6 : 0) : z < 30 ? (r < 3.4 - Math.abs(z - 25) * 0.16 ? 7 : 0) : z < 33 && r < 3.4 - (z - 30) ? 6 : 0;
    return z > 14 || (x < 5 || x > 26) ? table.solid(x, y, z) : 0;
  },
  paint: (what, x, y, z, face) => (what === 7 ? int(z < 27 ? '#fff3c0' : '#ffc65a') : what === 6 ? int('#8a6a3a') : what === 8 ? int(y % 3 === 0 && x > 7 && x < 17 ? '#8a7f8c' : '#f7ecd2') : table.paint(what, x, y, z, face)),
};
const desk: Model = {
  size: [1, 1], high: 30, margin: 0,
  solid: (x, y, z) => {
    if (box(x, y, z, [0, 31], [4, 27], [18, 21])) return 1;
    if (box(x, y, z, [6, 17], [9, 21], [22, 22])) return 2;
    if (Math.hypot(x - 25, y - 11) < 2.6 && z < 26 && z > 21) return 4;
    if (z >= 26 && z < 31 && y === 10 && x - 25 === Math.floor((z - 26) / 2)) return 5;
    // One drawer is not quite shut. Something orange is asleep in there.
    if (box(x, y, z, [11, 20], [24, 29], [8, 13])) return y > 27 && z === 13 ? 0 : z > 11 && y < 29 && y > 24 ? 6 : 3;
    return box(x, y, z, [1, 30], [5, 25], [0, 17]) ? 3 : 0;
  },
  paint: (what, x, y, z, face) => {
    if (what === 1) return face === 'top' ? oak(x, y) : int('#8a5f42');
    if (what === 2) return int(y % 3 === 0 && x > 7 && x < 16 ? '#8a8494' : '#fdf9f0');
    if (what === 4) return int('#2b2a45');
    if (what === 5) return int('#f3ede0');
    if (what === 6) return int(x % 4 === 0 ? '#c9622a' : '#ee8a3c');
    if (face !== 'south') return int('#7a5238');
    const [u, v] = [x % 10, z % 8];
    return u === 0 || v === 0 ? int('#5c3a2c') : u === 5 && v === 4 ? int('#f2c95e') : int('#94674a');
  },
};
/** Somebody who can swing a hammer deserves something that doesn't move. */
const anvil: Model = {
  size: [1, 1], high: 26, margin: 0,
  solid: (x, y, z) => {
    if (z < 11) return Math.hypot(x - 16, y - 16) < 8.5 ? 1 : 0;
    const dy = Math.abs(y - 16);
    if (z < 14) return box(x, y, z, [9, 23], [11, 21], [11, 13]) ? 2 : 0;
    if (z < 18) return box(x, y, z, [12, 20], [13, 19], [14, 17]) ? 2 : 0;
    if (z < 24) return (x >= 8 && x <= 24 && dy <= 4) || (x > 1 && x < 8 && dy <= (x - 1) * 0.55 && z > 19) ? 2 : 0;
    return z === 24 && box(x, y, z, [12, 21], [15, 16], [24, 24]) ? 3 : 0;
  },
  paint: (what, x, y, z, face) => (what === 1 ? (face === 'top' ? int(Math.floor(Math.hypot(x - 16, y - 16)) % 3 === 0 ? '#a9764f' : '#c99a6c') : times(BEAM, 0.9 + (x % 4 === 0 ? -0.2 : 0))) : what === 3 ? int('#ff9a3c') : times(int('#6d7488'), face === 'top' ? 1.35 : z > 21 ? 1.1 : 0.82)),
};

// ---------------------------------------------------------------- things with a front, a side and a top. Flat pictures of them are only right from one side.

const boards = (base: string) => {
  const colour = int(base);
  return (a: number, z: number, wide = 6) => times(colour, a % wide === wide - 1 ? 0.7 : 0.9 + hash(Math.floor(a / wide), 5, 171) * 0.16 + (grain(a, z >> 1) - 0.5) * 0.1);
};
const [PINE, WALNUT] = [boards('#b8855a'), boards('#8a5f42')];

const crate: Model = {
  size: [1, 1], high: 19, margin: 0,
  solid: (x, y, z) => {
    if (!box(x, y, z, [4, 27], [8, 26], [0, 18])) return 0;
    // A frame around every side, and boards that sit a little deeper.
    const edges = [x < 7 || x > 24, y < 11 || y > 23, z < 3 || z > 15].filter(Boolean).length;
    return edges > 1 ? 1 : box(x, y, z, [5, 26], [9, 25], [0, 17]) ? 2 : 0;
  },
  paint: (what, x, y, z, face) => {
    const [a, b] = face === 'top' ? [x, y] : face === 'south' ? [x, z] : [y, z];
    if (what === 1) return WALNUT(b + 1, a, 40);
    return face !== 'top' && Math.abs(a - 5 - b) < 2 ? WALNUT(b + 1, a, 40) : PINE(face === 'top' ? b : a, face === 'top' ? a : b);
  },
};
const signpost: Model = {
  size: [1, 1], high: 35, margin: 1,
  solid: (x, y, z) => {
    if (box(x, y, z, [14, 17], [13, 16], [0, 34])) return 1;
    if (y < 17 || y > 18) return 0;
    // Two arrows. They have never agreed on anything.
    const [up, down] = [Math.abs(z - 27), Math.abs(z - 16)];
    if (up <= 4 && x >= 1 && x <= 31 - up) return 2;
    return down <= 4 && x <= 28 && x >= 2 + down ? 3 : 0;
  },
  paint: (what, x, y, z, face) => {
    if (what === 1) return WALNUT(x + y, z, 40);
    const [row, from, to] = what === 2 ? [z - 27, 5, 24] : [z - 16, 9, 25];
    const ink = face === 'south' && y === 18 && (row === 1 || row === -2) && x > from && x < to - (row < 0 ? 5 : 0) && (x + (row < 0 ? 2 : 0)) % 6 !== 0;
    return ink ? int('#4b3226') : PINE(z + 1, x, 40);
  },
};
const noticeBoard: Model = {
  size: [1, 1], high: 40, margin: 1,
  solid: (x, y, z) => {
    if ((x >= 2 && x <= 5) || (x >= 26 && x <= 29)) if (y >= 13 && y <= 16 && z < 33) return 1;
    if (box(x, y, z, [1, 30], [14, 17], [12, 31])) return 2;
    return z > 31 && y >= 10 && y <= 21 && z <= 39 - Math.abs(x - 15.5) * 0.45 && z > 36 - Math.abs(x - 15.5) * 0.45 ? 3 : 0;
  },
  paint: (what, x, y, z, face) => {
    if (what === 1) return WALNUT(x, z, 40);
    if (what === 3) return times(int('#7a5238'), face === 'top' && y % 4 === 0 ? 0.76 : 0.95 + grain(x, y) * 0.12);
    if (face !== 'south') return PINE(z + 1, x + y, 40);
    if (x > 5 && x < 20 && z > 13 && z < 30) {
      if (Math.hypot(x - 16.5, z - 16.5) < 2) return int('#c0392f');
      return (z === 26 || z === 23 || z === 20) && x > 7 && x < 18 && x % 5 !== 0 ? int('#6a6474') : int('#fdf6e6');
    }
    return x > 21 && x < 27 && z > 17 && z < 28 ? int(z % 3 === 0 && x > 22 && x < 26 ? '#a89878' : '#ecdcb8') : PINE(z + 1, x, 40);
  },
};
/** Somebody was going to come back for it. */
const chest: Model = {
  size: [1, 1], high: 22, margin: 0,
  solid: (x, y, z) => {
    if (box(x, y, z, [13, 18], [25, 26], [7, 13])) return 3;
    const lid = z >= 11;
    const round = lid ? ((y - 16) / 9) ** 2 + ((z - 11) / 9) ** 2 <= 1 : y >= 7 && y <= 24;
    if (!round || x < 3 || x > 28) return 0;
    const [strap, seam] = [(x >= 6 && x <= 8) || (x >= 23 && x <= 25), z === 10 || z === 11];
    return strap || seam ? 2 : box(x, y, z, [4, 27], [8, 23], [0, 20]) ? 1 : 0;
  },
  paint: (what, x, y, z, face) => {
    if (what === 3) return x > 14 && x < 17 && z > 8 && z < 12 ? int('#4a3226') : int('#f7d878');
    if (what === 2) return times(int('#e0b04a'), (face === 'top' ? 1.1 : 0.92) + (grain(x, z + y) - 0.5) * 0.12);
    return face === 'east' ? WALNUT(z + 1, y, 5) : WALNUT((z > 11 ? y : z) + 1, x, 5);
  },
};

/** How many pictures there are between one paddle and the next. */
export const WHEEL_FRAMES = 6;
const PADDLES = 8;
/**
 * It stands in the river, so it has to stand the way the river runs. From above you see it from the edge, and from the corner it
 * leans away from you. That is why it is a model and not a drawing: a drawing of a wheel is a circle, and this hardly ever is one.
 */
export const wheel = (frame: number): Model => {
  const [middle, up, far] = [16, 21, 25];
  const turned = (frame / WHEEL_FRAMES) * ((Math.PI * 2) / PADDLES);
  return {
    size: [1, 1], high: 48, margin: 12,
    solid: (x, y, z) => {
      const [dy, dz] = [y + 0.5 - middle, z + 0.5 - up];
      const r = Math.hypot(dy, dz);
      // The axle, and a post on each side that it rests on.
      if (r < 3 && x >= -3 && x <= 26) return 3;
      if ((x >= -3 && x <= 0) || (x >= 23 && x <= 26)) return z <= up + 4 && Math.abs(dy) < 2.2 ? 4 : 0;
      if (x < 3 || x > 20 || r > far + 3) return 0;
      const step = (Math.PI * 2) / PADDLES;
      const angle = Math.atan2(dz, dy) - turned;
      const off = (angle - Math.round(angle / step) * step) * r;
      // A drum of boards all the way round, or you would look through it and see nothing but beams.
      if (r > far - 5 && r <= far - 1) return x < 6 || x > 17 ? 2 : 5;
      if (r > far - 1) return Math.abs(off) < 1.6 ? 1 : 0;
      return x > 17 && (r < 5.5 || Math.abs(off) < 1.8) ? 2 : 0;
    },
    paint: (what, x, y, z, face) => {
      if (what === 3) return times(int('#6d7488'), face === 'top' ? 1.3 : 1);
      if (what === 4) return WALNUT(x + y, z, 40);
      const wet = z < 7 ? 0.72 : 1;
      if (what === 5) return times(WALNUT(x + 2, y, 6), 0.78 * wet);
      return times(int(what === 1 ? '#d0a070' : '#a9764f'), (0.92 + grain(y, z) * 0.14) * wet);
    },
  };
};

/**
 * Built by Thatchlings, for whoever turned up. Nobody told them that houses have corners.
 * Every one is somebody's own idea of a roof.
 */
const burrow = (roof: string, petals: readonly string[]): Model => {
  const [cx, cy] = [48, 33];
  const thatch = int(roof);
  const wall = plasterOf('#f6e7c8');
  const inDoor = (x: number, z: number) => Math.hypot(x - cx, (z - 13) * 0.9);
  const inWindow = (x: number, z: number) => Math.min(Math.hypot(x - 22, z - 17), Math.hypot(x - 74, z - 17));
  return {
    size: [3, 2], high: 68, margin: 0, bright: new Set([2, 4]),
    solid: (x, y, z) => {
      const round = ((x - cx) / 40) ** 2 + ((y - cy) / 25) ** 2;
      // A tuft on top, and a pipe that somebody bent on purpose.
      if (z > 58) return Math.hypot(x - cx, y - cy + 3) < 4 - (z - 58) * 0.4 ? 2 : 0;
      // The roof sits a little further back than the wall, so that you can see who is at the door.
      const brim = ((x - cx) / 46) ** 2 + ((y - cy + 3) / 27) ** 2;
      if (z >= 32) return brim + ((z - 32) / 28) ** 2 <= 1 ? 2 : 0;
      if (z >= 29 && brim <= 1 && brim > 0.88) return 2;
      if (round > 1) return Math.abs(x - cx) < 11 && z < 2 && y > cy && y < cy + 30 ? 5 : 0;
      // Holes with something at the back of them, or a door is only a drawing of a door.
      const front = y > cy + 14;
      if (front && inDoor(x, z) < 12) return ((x - cx) / 38) ** 2 + ((y - cy) / 22.5) ** 2 <= 1 ? 3 : 0;
      if (front && inWindow(x, z) < 6) return ((x - cx) / 38) ** 2 + ((y - cy) / 22.5) ** 2 <= 1 ? 4 : 0;
      return 1;
    },
    paint: (what, x, y, z, face) => {
      if (what === 5) return times(int('#b7b0a6'), 0.9 + grain(x, y) * 0.16);
      if (what === 3) return x === cx + 6 && Math.abs(z - 13) < 2 ? int('#f2c95e') : times(int('#5f8f7a'), Math.floor(x / 5) % 2 ? 0.94 : 1.04);
      if (what === 4) return tone(LAMPLIGHT, 0.35 + (z - 11) * 0.05 + (x === 22 || x === 74 || z === 17 ? -0.5 : 0));
      if (what === 1) {
        if (inDoor(x, z) < 14.4 && y > cy) return times(int('#8a5a3c'), 0.92 + grain(x, z) * 0.16);
        if (inWindow(x, z) < 7.8 && y > cy) return times(int('#8a5a3c'), 0.95);
        return z < 5 ? GREY(x, z, 32) : wall(x, z, 32);
      }
      // Straw, laid in rings from the bottom up, with things growing out of it.
      const ring = Math.floor((z + hills(x, y, 9, 71) * 3) / 5);
      const stalk = hash(Math.floor((x + y * 0.6) / 2), ring, 72);
      const patch = hills(x, y * 1.4, 13, 73);
      if (patch > 0.72 && hash(x >> 1, y >> 1, 74) > 0.86) return int(petals[Math.floor(hash(x >> 1, y >> 1, 75) * petals.length)]!);
      const base = patch > 0.68 ? int('#7fa552') : thatch;
      const edge = (z + Math.floor(hills(x, y, 9, 71) * 3)) % 5 === 0 ? 0.76 : 1;
      return times(base, edge * (0.82 + stalk * 0.3) * (face === 'top' ? 1.08 : 1) * (0.86 + ((x - cx) / -190) + z / 260));
    },
  };
};
const PETALS = ['#fff6d8', '#ffd75a', '#f08a9a', '#c9a6f0'];

export const BUILDINGS = {
  burrow0: burrow('#e0b45a', PETALS), burrow1: burrow('#c98a4a', PETALS), burrow2: burrow('#a3b45e', PETALS),
  hut, mill, warm, hall, forge, pyramid, pyramidOpen: withDoor(pyramid),
  town0: town(0), town1: town(1), town2: town(2), town3: town(3),
  shedShut: shed('shut'), shedBoat: shed('boat'), shedEmpty: shed('empty'), shedKeel: shed('keel'), shedTable: shed('table'), boatDry, boatAfloat, keel, cogs,
  crate, signpost, noticeBoard, chest, ...OBSTACLE_MODELS, ...SLAB_MODELS, ...BEAM_MODELS, ...TEMPLE_MODELS, ...WATERWORKS, ...BELOW_MODELS,
  wall: wallWith(), vault, dam: damWall(false), damMended: damWall(true), corner, call, hook, gate, table, stove, ballads, jars, pleas, drawing, empty, bench, desk, anvil,
} satisfies Record<string, Model>;
export type Building = keyof typeof BUILDINGS;
export const ROCKS = 3;
export const rockModel = rock;

/** Where there is a fire there is smoke. In the houses without any, nobody has cooked for a year. */
export const CHIMNEYS: Partial<Record<Building, readonly [x: number, y: number, z: number]>> = { hut: [78, 20, 80], warm: [76, 18, 86], forge: [49, 16, 102], burrow0: [48, 30, 64], burrow1: [48, 30, 64], burrow2: [48, 30, 64] };
