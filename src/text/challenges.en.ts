import type { RematchId } from '../data/rematches.ts';
import type { ManeuverEvent } from '../core/maneuvers.ts';
import type { ElementId, Way } from '../core/types.ts';

/*
 * Three duels with a rule of their own. The keepers explain the rule before anything happens, because a trap is only fair if you were told about it.
 * In the fight itself it says what has just happened, what comes next, and what you can do about it. Never what the other side is thinking.
 */

export interface Challenge {
  /** Instead of "Another round?", for as long as you haven't won it. */
  offer: string;
  label: string;
  rule: readonly string[];
  beaten: readonly string[];
}

const ways: Record<Way, string> = { body: 'Attack', spirit: 'Spirit' };
const other: Record<Way, Way> = { body: 'spirit', spirit: 'body' };
const turns = (n: number): string => `${n} turn${n === 1 ? '' : 's'}`;
const numbers = ['nobody', 'one', 'two', 'three'];

export const challenges = {
  detail: (level: number) => `Three against three, up to level ${level}`,
  keepers: {
    sphinx: {
      offer: 'I’ve written a new one, by the way. It’s in three parts, and so far nobody’s got to the second.',
      label: 'Let’s hear the new one',
      rule: [
        'What am I now? That’s the whole riddle. Each of mine pretends to be another element, and you have two turns to answer.',
        'Hit it with whatever beats that, and it’ll show you where it hurts. If nobody knows, it helps itself to a lot of glory.',
        '(Until somebody gets it right, only half of a hit gets through.)',
      ],
      beaten: ['Three right answers. I’ll have to write harder ones.', 'Or ask something I don’t know myself. I’ve never tried that.'],
    },
    labyrinth: {
      offer: 'I’ve drawn a smaller one. It has two doors, and one of them is always shut.',
      label: 'Show me the small one',
      rule: [
        'Shut to Attack, or shut to Spirit. After three turns they swap, and they don’t knock.',
        'A hit on the shut one is wasted, and gets them glory. But push it hard enough, and everything turns round.',
        '(Each glory in a hit is one push. So is an element they can’t stand. It takes two.)',
      ],
      beaten: ['You found the way through. Most people ask me for the exit.', '(There’s a hero on the vase now. It’s running into a door, and it’s a very good likeness.)'],
    },
    cyclops: {
      offer: 'I’ve got three here who do it properly. With a run-up.',
      label: 'With a run-up, then',
      rule: [
        'They hit, they back up, and then they come. There’s one turn in between, and I’d use it.',
        'Give them a push, and they trip. It takes two the first time, and three after that.',
        '(Each glory in a hit is one push. So is an element they can’t stand.)',
      ],
      beaten: ['All three, flat on their noses. I opened the other eye for that.', '(The Cyclops looks at the wall with both eyes, for some time.)', 'Right. I’ll shut it again.'],
    },
  } satisfies Record<RematchId, Challenge> as Record<RematchId, Challenge>,

  /** Three of yours. Whom you leave at home is half of the answer. */
  pick: {
    prompt: (left: number): string => (left > 0 ? `Who’s coming? Pick ${numbers[left] ?? left}${left === 3 ? '. The first one goes first' : ' more'}.` : 'Ready? The others will be watching.'),
    about: (fit: string, by: Way) => `${fit}, ${ways[by]}`,
    place: (n: number): string => ['Goes first', 'Second', 'Third'][n - 1]!,
    go: 'Off we go',
    goDetail: (left: number): string => (left > 0 ? `${left} more` : 'Pick somebody again to change your mind'),
  },

  /** On the other side's card. Two short lines, because on a phone there isn't room for three. */
  card: {
    charge: (ready: boolean, needs: number): string => (ready ? `Next: it charges\nA push of ${needs} stops it` : 'Next: hits, then backs up'),
    guard: (closed: Way, left: number): string => `Shut to ${ways[closed]}\nTurns round in ${turns(left)}`,
    riddle: (shows: string | undefined, left: number): string => (shows ? `Says it’s ${shows}\n${turns(left)} left to answer` : 'Next: a riddle'),
  },

  /** Above the menu: what has just happened, and what is about to. */
  just: (what: string) => `Just now: ${what}`,
  /** Something that is about to happen, or something that is so for a while. */
  next: (what: string) => `Next: ${what}`,
  now: (what: string) => `Now: ${what}`,
  was: {
    backsUp: 'it backed up.',
    charges: 'it came at you with everything it had.',
    stumbles: 'it tripped, and lost its glory.',
    bounces: 'that was the shut side. It got glory for it.',
    turns: 'it turned round.',
    asks: 'it changed its mind about what it is.',
    solved: 'that was the right answer. It has shown where it hurts.',
    unsolved: 'nobody knew. It has 3 glory now, and the next hit will be a big one.',
  } satisfies Record<ManeuverEvent['type'], string> as Record<ManeuverEvent['type'], string>,
  used: (move: string) => `it used ${move}.`,
  comes: {
    charge: (ready: boolean, needs: number): string =>
      ready ? `it charges, after your turn. A push of ${needs} stops it: each glory counts, and so does an element it can’t stand.` : 'it hits you once, and then it backs up.',
    guard: (closed: Way, left: number, needs: number): string => `it’s shut to ${ways[closed]} for ${turns(left)}, and then it turns round. A push of ${needs} does it at once.`,
    riddle: (shows: string | undefined, left: number): string => (shows ? `it says it’s ${shows}. You have ${turns(left)} to hit it with whatever beats that.` : 'it makes up a riddle.'),
  },

  /** On a move. */
  tags: { charge: 'stops it', guard: 'turns it round', riddle: 'answers it', shut: 'on the shut side', half: 'only half gets through' },

  /** As it happens. */
  says: {
    backsUp: (who: string) => `${who} backs up and lowers its head. Here it comes, unless something stops it.`,
    charges: (who: string) => `${who} comes running.`,
    stumbles: (who: string) => `${who} trips over its own feet. All that glory, gone.`,
    bounces: (who: string) => `That was the shut side. ${who} gets 1 glory for it.`,
    turns: (who: string, closed: Way, pushed: boolean) => `${pushed ? 'That was hard enough. ' : ''}${who} turns round. Now it’s shut to ${ways[closed]}, and open to ${ways[other[closed]]}.`,
    asks: (who: string, element: string) => `${who} is ${element} now, or so it says. What beats ${element}?`,
    solved: (who: string) => `That’s right! ${who} drops the act. The next hit on it will be a lucky one.`,
    unsolved: (who: string) => `Time’s up. ${who} is very proud of itself, and has 3 glory now.`,
  },
  maybe: (element: ElementId | string) => `${element}?`,

  guide: {
    title: 'Duels with a rule',
    about: 'Three keepers on the Waterfall have a second duel for you, once you have their laurel. Three against three, as strong as you are, and only if you feel like it.',
    push: { name: 'A push', text: (most: number) => `How hard a hit pushes: one for each glory in it, and one more if it’s an element the other side can’t stand. So never more than ${most + 1}.` },
    charge: { name: 'The run-up', text: (first: number, later: number) => `A hit, a few steps back, and then a charge with 3 glory. You always get one turn in between. A push of ${first} trips it up, and later it takes ${later}. Digging in helps as well, and so does somebody who doesn’t mind.` },
    guard: { name: 'The two doors', text: (percent: number, needs: number, every: number) => `Only ${percent}% of a hit gets through on the shut side, and it earns them glory. They turn round every ${every} turns, or when you push with ${needs}. Whatever finds the soft spot finds the open door.` },
    riddle: { name: 'What am I now?', text: (every: number) => `It pretends to be another element for ${every} turns. The right answer is whatever beats that element. As long as anybody still standing could know one, it only asks those.` },
  },
};
