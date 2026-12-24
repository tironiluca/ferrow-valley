import { battlesToReach, encountersUntilLegendary, simulate } from '../src/core/simulate.ts';
import { SPECIES } from '../src/data/creatures.ts';
import { modifiersOf, SKILLS, type SkillId } from '../src/data/skills.ts';
import type { SpeciesId } from '../src/core/types.ts';

/*
 * npm run balance [yourLevel] [wildLevel] [skill,skill]
 * Who beats whom, over thousands of simulated battles. Example: npm run balance 5 6 steadyHand,earlyBird
 */

const allyLevel = Number(process.argv[2] ?? 5);
const wildLevel = Number(process.argv[3] ?? 5);
const skills = (process.argv[4]?.split(',') ?? []) as SkillId[];
const unknown = skills.find((id) => !(id in SKILLS));
if (unknown) throw new Error(`No skill called "${unknown}". Try: ${Object.keys(SKILLS).join(', ')}`);

const modifiers = modifiersOf(skills);
const ids = Object.keys(SPECIES) as SpeciesId[];

console.log(`\nRow = yours (level ${allyLevel}), column = wild (level ${wildLevel}), skills: ${skills.join(', ') || 'none'}.`);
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
  const from = id === 'weirling' ? 6 : 4;
  const [active, bench] = [false, true].map((b) => battlesToReach(from, evolution.level, 5, b));
  console.log(`  ${name} (level ${from}) to ${SPECIES[evolution.into].name} (level ${evolution.level}): ${active} in front, ${bench} on the bench`);
}
const [half, most] = [0.5, 0.95].map((share) => encountersUntilLegendary(share, modifiers));
console.log(`\nLegendary: half of players meet her within ${half} encounters, 95% within ${most}.\n`);
