/**
 * All randomness in the rules goes through an injected Rng, never Math.random() directly.
 * Same reason you inject a clock: a seeded Rng makes a battle reproducible, so it can be tested.
 */
export type Rng = () => number;

/** mulberry32: tiny, fast, good enough for games (never for security). */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick<T>(items: readonly T[], rng: Rng): T {
  const item = items[Math.floor(rng() * items.length)];
  if (item === undefined) throw new Error('pick() needs a non-empty list');
  return item;
}

export function pickWeighted<T extends { weight: number }>(rows: readonly T[], rng: Rng): T {
  const total = rows.reduce((sum, row) => sum + row.weight, 0);
  let roll = rng() * total;
  for (const row of rows) {
    roll -= row.weight;
    if (roll < 0) return row;
  }
  return pick(rows, rng);
}

/** Inclusive on both ends. */
export function between(min: number, max: number, rng: Rng): number {
  return min + Math.floor(rng() * (max - min + 1));
}
