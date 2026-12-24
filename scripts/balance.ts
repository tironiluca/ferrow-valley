import { battlesToReach, encountersUntilLegendary, simulate } from '../src/core/simulate.ts';
import { SPECIES } from '../src/data/creatures.ts';
import { LEGENDARY } from '../src/data/map.ts';
import { modifiersOf, SKILLS, type Ranks, type SkillId } from '../src/data/skills.ts';
import type { SpeciesId } from '../src/core/types.ts';

/*
 * npm run balance [yourLevel] [wildLevel] [names] [skill:rank,skill:rank]
 * Who beats whom, over thousands of simulated battles. With a hundred creatures the whole table doesn't fit on any screen, so name the
 * ones you care about. Example: npm run balance 5 6 lancelynx,weirling,wickit steadyHand:2,earlyBird
 */

const allyLevel = Number(process.argv[2] ?? 5);
const wildLevel = Number(process.argv[3] ?? 5);
const everybody = Object.keys(SPECIES) as SpeciesId[];
const ids = (process.argv[4]?.split(',') ?? ['lancelynx', 'thatchling', 'wickit', 'weirling', 'potmole', 'tickadee', LEGENDARY.species]) as SpeciesId[];
const ranks = Object.fromEntries((process.argv[5]?.split(',') ?? []).map((entry) => entry.split(':')).map(([id, rank = '1']) => [id!, Number(rank)])) as Ranks;
const unknown = [...ids.filter((id) => !(id in SPECIES)), ...Object.keys(ranks).filter((id) => !(id in SKILLS))];
if (unknown.length > 0) throw new Error(`Nothing is called ${unknown.join(', ')}.\nCreatures: ${everybody.join(', ')}\nSkills: ${Object.keys(SKILLS).join(', ')}`);

const modifiers = modifiersOf({ ranks, equipped: Object.keys(ranks) as SkillId[] });

console.log(`\nRow = yours (level ${allyLevel}), column = wild (level ${wildLevel}), skills: ${process.argv[5] ?? 'none'}.`);
console.log('Cell = win rate / average turns.\n');
const table: Record<string, Record<string, string>> = {};
for (const ally of ids) {
  const row: Record<string, string> = {};
  for (const wild of ids) {
    const { winRate, turns } = simulate({ species: ally, level: allyLevel }, { species: wild, level: wildLevel }, modifiers);
    row[SPECIES[wild].name] = `${Math.round(winRate * 100)}% / ${turns.toFixed(1)}`;
  }
  table[SPECIES[ally].name] = row;
}
console.table(table);

console.log('Battles won until evolution, fighting level 5 creatures:');
for (const id of ids) {
  const { evolution, name } = SPECIES[id];
  if (!evolution?.into) continue;
  const from = Math.max(4, evolution.level - 4);
  const [active, bench] = [false, true].map((b) => battlesToReach(from, evolution.level, 5, b));
  console.log(`  ${name} (level ${from}) to ${SPECIES[evolution.into].name} (level ${evolution.level}): ${active} in front, ${bench} on the bench`);
}
const [half, most] = [0.5, 0.95].map((share) => encountersUntilLegendary(share, modifiers));
console.log(`\nLegendary: half of players meet her within ${half} encounters, 95% within ${most}.\n`);
