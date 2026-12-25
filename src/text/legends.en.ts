import type { SpeciesId } from '../core/types.ts';
import { SPECIES } from '../data/creatures.ts';
import type { BeastId, LegendId } from '../data/legends.ts';

/*
 * The legends. They come when the story is over, so the mock-epic voice may be as loud as it likes again, and the joke is on the Hero
 * again too. None of the three is a monster, and none of them is angry. They have only been waiting for much longer than you have.
 */

const name = (id: SpeciesId): string => SPECIES[id].name;

interface Beast {
  /** What the valley says, on the day it wakes up. */
  heard: readonly string[];
  /** What you see when you stand in front of it. */
  hello: readonly string[];
  /** And when it stands up. */
  arrives: readonly string[];
  joined: readonly string[];
  /** You have won, and it is still there. */
  stays: readonly string[];
}

export const legends = {
  /** On the card, under the crown. */
  tag: 'Legendary',
  /** Under the name, when the name fills the screen. */
  titles: {
    ballotross: 'She who counted the votes',
    fafnirvana: 'The dragon that let go',
    krakendelabra: 'The light at the bottom',
    ragnarook: 'The end of the world',
  } satisfies Record<LegendId, string> as Record<LegendId, string>,
  total: (mine: number, others: number) => `${mine} in total. Without a crown, nobody gets past ${others}.`,
  /** The Ballotross. She is a legend from the first day, and it takes her a while to prove it. */
  counting: (percent: number, by: number) => `Still counting: ${percent}% of the votes are in. By level ${by} it’s all of them.`,
  goal: (id: BeastId) => `${name(id)} is waiting. It’s in no hurry`,

  prompt: 'It has seen you. It’s waiting to see what you do.',
  yes: { label: 'Step forward', detail: (level: number) => `Level ${level}, and it counts for several`, lines: [] as readonly string[] },
  no: { label: 'Not today', detail: 'It has waited longer than this', lines: ['(You step back, heroically.)'] as readonly string[] },

  /** A keeper has seen who is standing next to you. */
  awe: (more: number) => `(A legend, on your side. Nobody down here holds back any more: the other team is ${more}% better at everything.)`,

  beasts: {
    fafnirvana: {
      heard: [
        '(There’s a dragon after all. It’s sitting on the High Meadow, between the two houses at the top, and it glows.)',
        '(The ballad already has you defeating it. The ballad was finished this morning.)',
      ],
      hello: [
        '(A golden dragon is sitting on a lotus. It guarded a hoard for a thousand years, and then it gave it away. One coin is left.)',
        '(It looks at your purse. Then it looks at you, with great sympathy.)',
      ],
      arrives: ['The lotus stays where it is. Everything else takes a step back.', 'Fafnirvana opens its eyes. It isn’t angry. Somehow that’s worse.'],
      joined: ['(It looks at the last coin for a long time. Then it puts it in your hand.)', '(It looks lighter now. You don’t. The coin weighs as much as you do.)'],
      stays: ['(Fafnirvana sits down on its lotus again. It has lost before. It has let go of that, too.)'],
    },
    krakendelabra: {
      heard: [
        '(Slightly Further, there are lights in the lagoon. Seven of them, next to the island, and they are a long way down.)',
        '(Somebody has left an invitation on the shore. It’s for the Hero. It says “and guest”, with a question mark.)',
      ],
      hello: [
        '(The water turns blue from below. First come the candles, one after the other. Then comes everything that’s holding them.)',
        '(An arm pulls out a chair for you. You are the first guest in nine hundred years, and you are standing in the soup.)',
      ],
      arrives: ['The lagoon rises. No. That was somebody standing up.', 'Krakendelabra lights the last candle. You may begin.'],
      joined: ['(It blows out the candles, one by one. The last one it gives to you, for the way back.)', '(Then it comes along anyway. Nobody has ever stayed until dessert before.)'],
      stays: ['(Krakendelabra sinks back into the lagoon, candles last. The table stays laid.)'],
    },
    ragnarook: {
      heard: [
        '(It’s noon, and it’s getting dark over the dam. There’s a black sun above the wall, and something underneath it with a castle on its head.)',
        '(The ballad says that the Hero will be there at the end of the world. It doesn’t say what for.)',
      ],
      hello: [
        '(A raven, as tall as the wall, exactly where the Oxbough stood. It’s the end of the world. It came for the night on which the dam should have broken.)',
        '(It was on time. The world wasn’t. Now it has a whole apocalypse on its hands and nobody to give it to. It looks at you.)',
      ],
      arrives: ['The sun goes out. All over the valley, people look up from their lunch.', 'Ragnarook has rehearsed this since the beginning of time. You have rehearsed it since breakfast.'],
      joined: ['(The sun comes back on. Ragnarook watches it for a while. It has never seen what happens afterwards.)', '(The end of the world has been postponed. It’s coming with you, so you’ll be the first to know.)'],
      stays: ['(Ragnarook folds up its wings, and then the sky. This wasn’t the end of the world. It would know.)'],
    },
  } satisfies Record<BeastId, Beast> as Record<BeastId, Beast>,

  /** On the page "How it works". */
  guide: {
    title: 'Who is a legend',
    about: (count: number) => `There are ${count}. You can’t miss them: a crown and a golden frame on every card, and a name that fills the screen.`,
    power: { name: 'How strong', text: (least: number, most: number, others: number) => `The three beasts have ${least} to ${most} in total. The best of everybody else has ${others}.` },
    growing: { name: 'Growing up', text: 'They never change shape. This is as big as it gets. Only the Ballotross is still counting at first: at level 40, every vote is in.' },
    where: { name: 'Where', text: 'They don’t hide. They wait in spring, for whoever has enough laurels. The Roll of Honour says where.' },
    awe: { name: 'In the Labours', text: (more: number) => `Bring one, and the keeper’s team is ${more}% better at everything. Bring two, and it’s twice that.` },
    losing: { name: 'If it says no', text: 'It stays where it is, whoever wins. Come back with better vows.' },
  },
};
