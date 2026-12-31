import { leapsAt, practise } from '../src/core/practice.ts';
import { seededRng } from '../src/core/rng.ts';
import { simulateTeams, type Player } from '../src/core/simulate.ts';
import { createCreature, grownAt } from '../src/core/formulas.ts';
import { rematchTeam } from '../src/core/team.ts';
import type { Creature, SpeciesId } from '../src/core/types.ts';
import { rematch, REMATCH_IDS } from '../src/data/rematches.ts';

/*
 * npm run challenges [battles] [who]
 * The three duels with a rule of their own, against the kinds of team that people really turn up with. Cell = win rate / average turns.
 * `blind` is the careful player of every other table: it knows the elements and saves up glory, but never reads the other card.
 */

const battles = Number(process.argv[2] ?? 200);

/** Three ordinary friends, each as far grown as their level allows. */
const grown = (levels: readonly number[], who: readonly SpeciesId[]): Creature[] =>
  levels.map((level, i) => practise(createCreature(grownAt(who[i]!, level), level), leapsAt(level) - Math.min(4, leapsAt(level)), seededRng(i + 5)).creature);
const MIXED = ['weirling', 'thatchling', 'potmole'] as const;
const three = (level: number): number[] => [level, level - 1, level - 1];

const PARTIES: Record<string, (top: number) => Creature[]> = {
  'four levels below': (top) => grown(three(top - 4), MIXED),
  'same level': (top) => grown(three(top), MIXED),
  'same level, other three': (top) => grown(three(top), ['lancelynx', 'wickit', 'clockatoo']),
  'thirty above': (top) => grown(three(Math.min(100, top + 30)), MIXED),
  'one strong, two not': (top) => grown([top + 12, top - 8, top - 10], MIXED),
  'only Attack': (top) => grown(three(top), ['thatchling', 'potmole', 'hedgelock']),
  'only Spirit': (top) => grown(three(top), ['wickit', 'weirling', 'stewt']),
  'with a legend': (top) => [createCreature('fafnirvana', 45), ...grown(three(top), MIXED).slice(1)],
};

const PLAYERS: Player[] = ['attentive', 'careful', 'careless'];
for (const id of REMATCH_IDS.filter((one) => !process.argv[3] || one === process.argv[3])) {
  const { maneuver, team } = rematch(id);
  const top = Math.max(...team.map(({ level }) => level));
  console.log(`\n${id}: ${maneuver}, level ${top} and up`);
  console.table(Object.fromEntries(Object.entries(PARTIES).map(([name, make]) => {
    const party = make(top);
    const against = (player: Player, rule = true) => {
      const { winRate, turns } = simulateTeams(party, rematchTeam(id, party), { foe: 'rival', ...(rule && { maneuver }) }, battles, player);
      return `${Math.round(winRate * 100)}% / ${turns.toFixed(1)}`;
    };
    return [name, { ...Object.fromEntries(PLAYERS.map((player) => [player === 'careful' ? 'blind' : player, against(player)])), 'without the rule': against('careful', false) }];
  })));
}
