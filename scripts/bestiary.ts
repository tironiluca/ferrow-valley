import { readFileSync, writeFileSync } from 'node:fs';
import { growth, MAX_LEVEL } from '../src/core/formulas.ts';
import type { SpeciesId, Stats } from '../src/core/types.ts';
import { LESSONS_FOR_A_LEAP, teaches } from '../src/core/practice.ts';
import { mortalBest, rootOf, SPECIES, stageOf, totalOf } from '../src/data/creatures.ts';
import { beast, isBeast, type LegendId } from '../src/data/legends.ts';
import { hauntsOf, LEGENDARY } from '../src/data/map.ts';
import { en } from '../src/text/en.ts';
import { ILLUSTRATED_SPECIES, isIllustratedSpecies } from '../src/art/illustrationFrames.ts';

/*
 * npm run bestiary
 * Writes docs/BESTIARY.md from the same table that the game plays with. A list that somebody has to keep up to date by hand is wrong
 * from the second week on, so nobody does: a test fails if the file on disk isn't what this makes.
 */

const STATS = ['hp', 'attack', 'defence', 'spirit', 'resolve', 'speed', 'luck', 'charm'] as const satisfies readonly (keyof Stats)[];
const SHORT: Record<(typeof STATS)[number], string> = { hp: 'HP', attack: 'Atk', defence: 'Def', spirit: 'Spi', resolve: 'Res', speed: 'Spe', luck: 'Lck', charm: 'Cha' };
const ALL = Object.keys(SPECIES) as SpeciesId[];

const number = (n: number): string => n.toFixed(1);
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
    `### ${members.map(crowned).join(', ')}`,
    `*${element(root)}.* ${root === 'lancelynx' ? 'At the Guild, from the first morning' : hauntsOf(root).map((haunt) => en.book.where[haunt]).join('. ')}.`,
    table(
      ['', 'Name', ...STATS.map((stat) => SHORT[stat]), '**Total**', 'Teaches', 'Grows into'],
      [':---:', ':---', ...STATS.map(() => '---:'), '---:', ':---', ':---'],
      members.map((id) => [picture(id, 72), `**${SPECIES[id].name}**`, ...STATS.map((stat) => number(SPECIES[id].stats[stat])), `**${number(totalOf(id))}**`, en.stats[teaches(id)].name, growsInto(id)]),
    ),
    members.map((id) => `- **${SPECIES[id].name}:** ${en.jobs[id]}`).join('\n'),
  ].join('\n\n');
}

const LEGENDS = ALL.filter((id): id is LegendId => !!SPECIES[id].legendary);
const crowned = (id: SpeciesId): string => `${SPECIES[id].legendary ? '👑 ' : ''}${SPECIES[id].name}`;

/** Bigger pictures, a title, and what makes them worth the trouble. */
function legends(): string {
  const cards = LEGENDS.map((id) => `<td align="center" width="25%">${picture(id, 180)}<br><b>👑 ${SPECIES[id].name}</b><br><i>${en.legends.titles[id]}</i><br>${element(id)}, <b>${number(totalOf(id))}</b></td>`);
  const moves = (id: SpeciesId): string => SPECIES[id].moves.filter(({ id: move }) => ALL.every((other) => other === id || !SPECIES[other].moves.some((known) => known.id === move))).map(({ id: move }) => en.moves[move]).join(', ');
  return [
    '## 👑 Legends',
    `There are ${LEGENDS.length}, and they don’t grow into anything. Three of them are beasts, far above everybody else: the best total without a crown is **${number(mortalBest())}**. They don’t hide. They wait in spring, for whoever has enough laurels, and they stay until one of your vows convinces them.`,
    `<table><tr>${cards.join('')}</tr></table>`,
    table(['Name', 'Level', 'Where', 'Moves that nobody else has'], [':---', '---:', ':---', ':---'], LEGENDS.map((id) => [`**${SPECIES[id].name}**`, isBeast(id) ? beast(id).level : LEGENDARY.level, hauntsOf(id).map((haunt) => en.book.where[haunt]).join('. '), moves(id)])),
    'The Ballotross joins at level 8 and is part of the story, so she starts with 74% of her stats. The rest arrives with her levels, and at 40 she is all there. Whoever brings a beast to the Labours will find the keepers better prepared.',
  ].join('\n\n');
}

/** The best three in something, for whoever is putting a team together. Legends would be all three of them, every time. */
function best(stat: (typeof STATS)[number]): string {
  return ALL.filter((id) => !SPECIES[id].legendary).sort((a, b) => SPECIES[b].stats[stat] - SPECIES[a].stats[stat]).slice(0, 3).map((id) => `${SPECIES[id].name} (${number(SPECIES[id].stats[stat])})`).join(', ');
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
    `All ${ALL.length} creatures of Ferrow Valley with their base stats, in the order of the Roll of Honour. **This gives away who grows into what**, who is waiting at the end of chapter three, and where the legends are.`,
    `**Illustration progress: ${ILLUSTRATED_SPECIES.length}/${ALL.length} species with nine individually drawn frames.** ${ILLUSTRATED_SPECIES.length === ALL.length ? 'Every species has its own action atlas.' : `${ALL.length - ILLUSTRATED_SPECIES.length} retain their procedural poses for now.`} See [visual polish](VISUAL_POLISH.md) for before-and-after comparisons and animation previews.`,
    'Portraits use the current game renderer or approved illustrated atlas. To refresh them after artwork changes, run `npm run bestiary:art` (ImageMagick with WebP support).',
    '### Illustration progress by evolution family',
    table(['Family', 'Illustrated', 'Remaining'], [':---', ':---', ':---'], roots.map(root => {
      const family = ALL.filter(id => rootOf(id) === root);
      // Keep the remaining list typed for future additions even when today's registry covers all species.
      const ready = family.filter(isIllustratedSpecies), remaining = family.filter((id): boolean => !isIllustratedSpecies(id));
      return [SPECIES[root].name, ready.length ? ready.map(id => SPECIES[id].name).join(', ') : '—', remaining.length ? remaining.map(id => SPECIES[id].name).join(', ') : '✓ Complete'];
    })),
    legends(),
    '## How to read it',
    [
      '- **Base stats** are what a perfectly average one has at level 5. The game shows the same numbers on a creature\'s page.',
      `- **They grow with the level:** base × (0.85 + 0.03 × level). At level ${MAX_LEVEL} that is ${growth(MAX_LEVEL).toFixed(2)} times the number in the table.`,
      '- **No two are the same.** Each one is born with 80% to 120% of every stat, and that decides its grade, from F to S+. On top of that come the leaps that it takes while levelling up.',
      `- **Teaches** is what somebody gets better at by beating one of these. Every lesson makes it more likely that the next leap goes there, and every leap wipes the slate. Whoever joined late makes up for a missed leap after ${LESSONS_FOR_A_LEAP} wins.`,
      '- **Total** is all eight stats added up. It says how much somebody has, not how well it fits together: elements, moves and speed decide more fights than ten points of total.',
      `- **Growing up** is worth a lot. The average total is ${number(averages[0]!)} for a first stage, ${number(averages[1]!)} for a second and ${number(averages[2]!)} for a third.`,
    ].join('\n'),
    table(['Stat', 'What it does', 'The top three without a crown'], [':---', ':---', ':---'], STATS.map((stat) => [stat === 'hp' ? '**HP**' : `**${SHORT[stat]}** (${en.stats[stat].name})`, en.stats[stat].detail, best(stat)])),
    '## Everybody',
    ...roots.map(family),
    '## By total',
    table(['#', '', 'Name', 'Element', 'Stage', 'Total'], ['---:', ':---:', ':---', ':---', '---:', '---:'], ranking.map((id, i) => [i + 1, picture(id, 36), crowned(id), element(id), SPECIES[id].legendary ? '–' : stageOf(id) + 1, `**${number(totalOf(id))}**`])),
  ].join('\n\n')}\n`;
}

/** Mirror the count into hand-written guides without replacing their prose or examples. */
export const PROGRESS_DOCS = [
  { path: '../README.md', noun: 'species' },
  { path: '../README.it.md', noun: 'specie' },
  { path: '../docs/GAME_DESIGN.md', noun: 'species' },
] as const;
export function withIllustrationProgress(text: string, noun: string): string {
  const pattern = /<!-- bestiary-progress -->.*?<!-- \/bestiary-progress -->/g;
  if (Array.from(text.matchAll(pattern)).length !== 1) throw new Error('Expected exactly one bestiary-progress marker');
  return text.replace(pattern, `<!-- bestiary-progress -->**${ILLUSTRATED_SPECIES.length}/${ALL.length} ${noun}**<!-- /bestiary-progress -->`);
}

if (import.meta.main ?? process.argv[1]?.endsWith('bestiary.ts')) {
  writeFileSync(new URL('../docs/BESTIARY.md', import.meta.url), bestiary());
  for (const { path, noun } of PROGRESS_DOCS) {
    const file = new URL(path, import.meta.url);
    const previous = readFileSync(file, 'utf8');
    const current = withIllustrationProgress(previous, noun);
    if (previous !== current) writeFileSync(file, current);
  }
  console.log(`docs/BESTIARY.md: ${ALL.length} creatures, ${ILLUSTRATED_SPECIES.length} illustrated; guide counts synced.`);
}
