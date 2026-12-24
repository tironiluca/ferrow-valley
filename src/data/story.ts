import type { Creature, SpeciesId } from '../core/types.ts';
import type { Cell } from '../core/world.ts';

/*
 * Every line of story lives here. The quest is a set of yes/no flags, and everything else is derived from
 * them: what people say, what the goal is, who has a "!" over their head. Nothing can get out of step.
 */

export type Flag = 'introSeen' | 'metOdda' | 'millRunning' | 'gateOpen' | 'chapterDone' | 'boostExplained';
export type NpcId = 'odda' | 'pim' | 'bram';

export interface StoryState {
  flags: Record<Flag, boolean>;
  party: readonly Creature[];
}

export interface Npc {
  name: string;
  cell: Cell;
}

export interface Talk {
  lines: readonly string[];
  /** Flag to raise once the lines have been read. */
  sets?: Flag;
}

export const NPCS: Record<NpcId, Npc> = {
  odda: { name: 'Odda', cell: { x: 17, y: 7 } },
  pim: { name: 'Pim', cell: { x: 10, y: 6 } },
  bram: { name: 'Bram', cell: { x: 13, y: 2 } },
};

export const INTRO: readonly string[] = [
  'Nine days ago, every creature in Ferrow Valley walked off the job.',
  'Same night, same hour, no note. The mill stopped. The lamps went out. The post piled up.',
  'You are the new courier. The advert said “immediate start”, and now you know why.',
  'One creature still turned up for work: Parcelot, the post office cat. It has not explained itself.',
  '(Arrow keys or WASD to walk, Space to talk. Or just tap where you want to go.)',
];

const has = (s: StoryState, species: SpeciesId) => s.party.some((c) => c.species === species);
const hasWeirling = (s: StoryState) => has(s, 'weirling');

const TALKS: Record<NpcId, (s: StoryState) => Talk> = {
  odda: (s) => {
    if (s.flags.millRunning) {
      return { lines: ['Hear that? That’s the sound of breakfast.', 'Take Bram his loaf. He’s up at the north gate, being hungry at people.'] };
    }
    if (hasWeirling(s)) {
      return {
        sets: 'millRunning',
        lines: [
          'Is that a Weirling? And it came on its own feet?',
          'Mornings only, it says. Fair. I’d have said yes to that nine days ago, if anyone had asked me.',
          'There. She’s turning. Bread in an hour. Take the first loaf up to Bram at the gate.',
          'One more thing. They left this on my step the night they went. It’s all paw prints. I can’t read it.',
          '(Parcelot reads it. It goes very still.)',
          '(They didn’t run away. They held a vote.)',
        ],
      };
    }
    return {
      sets: 'metOdda',
      lines: [
        'New courier, are you? There’s nothing to deliver. No wheel, no flour. No flour, no bread.',
        'A Weirling used to run the wheel. You’ll find them in the reeds, over the bridge.',
        'You can’t just grab one. Spar with it until it respects you, then make it an offer.',
        'And watch what it does. They always show you what they want. We just stopped looking.',
      ],
    };
  },
  pim: (s) => {
    if (has(s, 'ballotross')) return { lines: ['You TALKED to her? What did it say? What was in the box?', '...Oh. That’s not a secret. That’s just manners.'] };
    if (s.flags.millRunning) {
      return {
        lines: [
          'I saw a bird. Huge. White. It had a box with a slot in the top.',
          'It only comes out in tall grass, and not often. Whistling helps. So does knowing the old stories.',
          'Mum says I made it up. I did NOT make it up.',
        ],
      };
    }
    if (has(s, 'thatchling')) return { lines: ['You got a Thatchling! Weirlings hate those. Moss just drinks them up.'] };
    return {
      lines: [
        'I made up a song. Ember burns moss! Moss drinks tide! Tide puts out ember!',
        'Your cat is ember. So don’t take it near the reeds on its own. That’s the second verse.',
        'Thatchlings are moss. They nap in the tall grass right here.',
      ],
    };
  },
  bram: (s) => {
    if (s.flags.gateOpen) return { lines: ['Best bread in nine days.', 'Road’s yours. If you find out what they voted for, come back and tell me.'] };
    if (s.flags.millRunning) {
      return {
        sets: 'gateOpen',
        lines: ['Is that bread? Is that warm bread?', 'I never saw you. The gate was open when I got here.'],
      };
    }
    return { lines: ['Road’s closed. No creature to lift the gate, and I’m not doing it on an empty stomach.', 'Bring me bread and we’ll see how strong I feel.'] };
  },
};

export const talkTo = (npc: NpcId, state: StoryState): Talk => TALKS[npc](state);

export interface Objective {
  text: string;
  npc?: NpcId;
}

/** The player should always be able to answer "what am I doing?" by glancing at one line. */
export function objective(s: StoryState): Objective {
  const { metOdda, millRunning, gateOpen, chapterDone } = s.flags;
  if (chapterDone && has(s, 'ballotross')) return { text: 'Chapter one complete. The road north is waiting.' };
  if (chapterDone) return { text: 'Rumour: a white bird with a ballot box, in the tall grass' };
  if (gateOpen) return { text: 'Take the north road' };
  if (millRunning) return { text: 'Bring bread to Bram at the north gate', npc: 'bram' };
  if (hasWeirling(s)) return { text: 'Bring the Weirling to Odda at the mill', npc: 'odda' };
  if (metOdda) return { text: 'Recruit a Weirling in the reeds, over the bridge' };
  return { text: 'Find Odda at the mill, up by the river', npc: 'odda' };
}

export const LEGENDARY_JOINED: readonly string[] = [
  'She sets the ballot box down in front of you and opens the lid.',
  'Every slip has the same word on it, in every kind of handwriting, paw and claw.',
  '“Please.”',
  'That was the whole vote. Not more pay, not less work. They wanted to be asked.',
];

export const CHAPTER_END = {
  title: 'End of chapter one',
  lines: [
    'The road climbs out of the valley. Behind you, the mill is turning.',
    'Whatever the creatures voted for, they are waiting for someone to ask.',
  ],
};
