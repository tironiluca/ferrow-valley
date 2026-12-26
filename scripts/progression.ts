import { attention, battleXp, createCreature, gainXp, xpToNext, xpReward } from '../src/core/formulas.ts';
import { powerOf } from '../src/core/gifts.ts';
import { seededRng } from '../src/core/rng.ts';
import { KEEPERS, challenger } from '../src/data/challengers.ts';

/** Explicit baseline for the pre-rebalance XP formula. The same saved thresholds are used on both sides. */
const oldReward = (level: number) => {
  const foe = createCreature('thatchling', level);
  return Math.round(8 * level * powerOf(foe));
};
const cost = (from: number, to: number, revised: boolean) => {
  let wins = 0;
  for (let level = from; level < to; level++) wins += xpToNext(level) / (revised ? xpReward(createCreature('thatchling', level)) : oldReward(level));
  return wins;
};
const top = KEEPERS.map((id) => Math.max(...challenger(id).team.map((c) => c.level)));
const stages = [[5, 20], ...top.slice(1).map((level, i) => [top[i]!, level])];
console.log('Equivalent active, same-level wins (not a playthrough; no skills, recruitment or milestone bonuses):');
console.table(stages.map(([from, to]) => ({
  interval: `${from} → ${to}`, before: cost(from!, to!, false).toFixed(1), after: cost(from!, to!, true).toFixed(1),
})));
const before = cost(20, 96, false), after = cost(20, 96, true);
console.log(`Level 20 → 96: ${before.toFixed(1)} → ${after.toFixed(1)} equivalent wins, ${Math.round((1 - after / before) * 100)}% fewer.\n`);
console.log('Seeded training-only experiment: starting levels [40,35,30,25,20,20], 25 wins against level 40, lead stays in front.');
const row = (revised: boolean) => {
  const rng = seededRng(31);
  const foe = createCreature('thatchling', 40);
  let crew = [40,35,30,25,20,20].map((level) => createCreature('thatchling', level));
  for (let n = 0; n < 25; n++) crew = crew.map((c, i) => gainXp(c,
    revised ? battleXp(c.level, foe, i === 0) : Math.max(1, Math.round(oldReward(foe.level) * (i === 0 ? 1 : 0.5) * attention(c.level, foe.level))), rng).creature);
  const levels = crew.map((c) => c.level);
  return { levels: levels.join(', '), spread: Math.max(...levels) - Math.min(...levels) };
};
console.table({ before: row(false), after: row(true) });
