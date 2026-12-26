import { attention, battleXp, createCreature, gainXp, grownAt, xpToNext, xpReward } from '../src/core/formulas.ts';
import { powerOf } from '../src/core/gifts.ts';
import { seededRng } from '../src/core/rng.ts';
import { KEEPERS, challenger } from '../src/data/challengers.ts';
import { simulateTeams } from '../src/core/simulate.ts';
import { seasoned } from '../src/core/practice.ts';
import { levelOf, partyReadiness, teamOf } from '../src/core/team.ts';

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

console.log('Adaptive challenger example (Cyclops, base level 50, same lead effort rule):');
const adaptive = ([...levels]: number[]) => {
  const crew = levels.map((level) => createCreature('thatchling', level));
  const baseline = 50;
  const before = Math.min(100, Math.round(baseline + Math.max(0, Math.max(...levels) - baseline - 4) * 0.7));
  return { party: levels.join(', '), readiness: partyReadiness(crew), before, after: levelOf('cyclops', crew) };
};
console.table([[80,26,24,20,20,20], [80,80,80,80,80,80], [50,49,48,48,47,45]].map(adaptive));

console.log('Seeded battle sample (80 matches per cell, identical revised XP rules; isolates old vs new adaptive team scaling):');
const samples = [
  { label: 'Uneven Cyclops', rival: 'cyclops', levels: [80,26,24,20,20,20] },
  { label: 'Balanced Cyclops', rival: 'cyclops', levels: [50,49,49,48,48,47] },
  { label: 'Atlas, ordinary', rival: 'atlas', levels: [92,91,91,91,90,90] },
  { label: 'Atlas, one beast', rival: 'atlas', levels: [95,91,91,91,90,90], legend: true },
] as const;
const species = ['thatchling', 'weirling', 'wickit', 'potmole', 'clockatoo', 'quetzel'] as const;
console.table(samples.map((sample) => {
  const party = sample.levels.map((level, i) => {
    const who = 'legend' in sample && i === 0 ? 'fafnirvana' : grownAt(species[i]!, level);
    return seasoned(createCreature(who, level), seededRng(i + 5));
  });
  // Recreate old adaptive max without changing party makeup, and keep the same awe for the fully awake beast.
  const peak = Math.max(...sample.levels);
  const old = teamOf(sample.rival, party.map((c) => ({ ...c, level: peak })));
  const next = teamOf(sample.rival, party);
  const one = (foes: typeof next, player: 'careful' | 'careless') => {
    const { winRate, turns } = simulateTeams(party, foes, { foe: 'rival' }, 80, player);
    return `${Math.round(winRate * 100)}% / ${turns.toFixed(1)}`;
  };
  return { sample: sample.label, before: one(old, 'careful'), after: one(next, 'careful'), careless: one(next, 'careless') };
}));
console.log('Cells: win rate / mean turns. No skills, mid-fight items, recruitment or human decisions beyond the two policies.');
