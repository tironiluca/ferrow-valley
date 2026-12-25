import { writeFileSync } from 'node:fs';
import { growth, MAX_LEVEL } from '../src/core/formulas.ts';
import type { SpeciesId, Stats } from '../src/core/types.ts';
import { rootOf, SPECIES, stageOf } from '../src/data/creatures.ts';
import { hauntsOf } from '../src/data/map.ts';
import { en } from '../src/text/en.ts';

/*
 * npm run bestiary
 * Writes docs/BESTIARY.md from the same table that the game plays with. A list that somebody has to keep up to date by hand is wrong
 * from the second week on, so nobody does: a test fails if the file on disk isn't what this makes.
 */

const STATS = ['hp', 'attack', 'defence', 'spirit', 'resolve', 'speed', 'luck', 'charm'] as const satisfies readonly (keyof Stats)[];
const SHORT: Record<(typeof STATS)[number], string> = { hp: 'HP', attack: 'Atk', defence: 'Def', spirit: 'Spi', resolve: 'Res', speed: 'Spe', luck: 'Lck', charm: 'Cha' };
const ALL = Object.keys(SPECIES) as SpeciesId[];

const number = (n: number): string => n.toFixed(1);
/** Everything added up. It says how much somebody has, and not how good they are at using it. */
export const totalOf = (species: SpeciesId): number => STATS.reduce((sum, stat) => sum + SPECIES[species].stats[stat], 0);
const capital = (text: string): string => `${text[0]!.toUpperCase()}${text.slice(1)}`;
const element = (species: SpeciesId): string => capital(en.elements[SPECIES[species].element]);
const picture = (species: SpeciesId, size: number): string => `<img src="images/bestiary/${species}.webp" width="${size}" alt="${SPECIES[species].name}">`;
const row = (cells: readonly (string | number)[]): string => `| ${cells.join(' | ')} |`;
const table = (head: readonly string[], align: readonly string[], rows: readonly (readonly (string | number)[])[]): string => [row(head), row(align), ...rows.map(row)].join('\n');

function growsInto(species: SpeciesId): string {
  const { evolution } = SPECIES[species];
  if (!evolution) return '–';
  return evolution.into ? `${SPECIES[evolution.into].name}, Lv ${evolution.level}` : `Lv ${evolution.level}, and then it doesn’t`;
}

function family(root: SpeciesId): string {
  const members = ALL.filter((id) => rootOf(id) === root);
  return [
    `### ${members.map((id) => SPECIES[id].name).join(', ')}`,
    `*${element(root)}.* ${root === 'lancelynx' ? 'At the Guild, from the first morning' : hauntsOf(root).map((haunt) => en.book.where[haunt]).join('. ')}.`,
    table(
      ['', 'Name', ...STATS.map((stat) => SHORT[stat]), '**Total**', 'Grows into'],
      [':---:', ':---', ...STATS.map(() => '---:'), '---:', ':---'],
      members.map((id) => [picture(id, 72), `**${SPECIES[id].name}**`, ...STATS.map((stat) => number(SPECIES[id].stats[stat])), `**${number(totalOf(id))}**`, growsInto(id)]),
    ),
    members.map((id) => `- **${SPECIES[id].name}:** ${en.jobs[id]}`).join('\n'),
  ].join('\n\n');
}

/** The best three in something, for whoever is putting a team together. */
function best(stat: (typeof STATS)[number]): string {
  return [...ALL].sort((a, b) => SPECIES[b].stats[stat] - SPECIES[a].stats[stat]).slice(0, 3).map((id) => `${SPECIES[id].name} (${number(SPECIES[id].stats[stat])})`).join(', ');
}

export function bestiary(): string {
  const roots = ALL.filter((id) => rootOf(id) === id);
  const ranking = [...ALL].sort((a, b) => totalOf(b) - totalOf(a));
  const averages = [0, 1, 2].map((stage) => {
    const some = ALL.filter((id) => stageOf(id) === stage && ALL.some((other) => other !== id && rootOf(other) === rootOf(id)));
    return some.reduce((sum, id) => sum + totalOf(id), 0) / some.length;
  });
  return `${[
    '# Bestiary',
    `<!-- Made by scripts/bestiary.ts. Don't edit this file: change src/data/creatures.ts and run "npm run bestiary". -->`,
    `All ${ALL.length} creatures of Ferrow Valley with their base stats, in the order of the Roll of Honour. **This gives away who grows into what**, and who is waiting at the end of chapter three.`,
    '## How to read it',
    [
      '- **Base stats** are what a perfectly average one has at level 5. The game shows the same numbers on a creature\'s page.',
      `- **They grow with the level:** base × (0.85 + 0.03 × level). At level ${MAX_LEVEL} that is ${growth(MAX_LEVEL).toFixed(2)} times the number in the table.`,
      '- **No two are the same.** Each one is born with 80% to 120% of every stat, and that decides its grade, from F to S+. On top of that come the leaps that it takes while levelling up.',
      '- **Total** is all eight stats added up. It says how much somebody has, not how well it fits together: elements, moves and speed decide more fights than ten points of total.',
      `- **Growing up** is worth a lot. The average total is ${number(averages[0]!)} for a first stage, ${number(averages[1]!)} for a second and ${number(averages[2]!)} for a third.`,
    ].join('\n'),
    table(['Stat', 'What it does', 'The top three'], [':---', ':---', ':---'], STATS.map((stat) => [stat === 'hp' ? '**HP**' : `**${SHORT[stat]}** (${en.stats[stat].name})`, en.stats[stat].detail, best(stat)])),
    '## Everybody',
    ...roots.map(family),
    '## By total',
    table(['#', '', 'Name', 'Element', 'Stage', 'Total'], ['---:', ':---:', ':---', ':---', '---:', '---:'], ranking.map((id, i) => [i + 1, picture(id, 36), SPECIES[id].name, element(id), stageOf(id) + 1, `**${number(totalOf(id))}**`])),
  ].join('\n\n')}\n`;
}

if (import.meta.main ?? process.argv[1]?.endsWith('bestiary.ts')) {
  writeFileSync(new URL('../docs/BESTIARY.md', import.meta.url), bestiary());
  console.log(`docs/BESTIARY.md: ${ALL.length} creatures.`);
}
