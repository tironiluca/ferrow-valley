import type { Creature, SpeciesId } from '../core/types.ts';
import type { Cell } from '../core/world.ts';
import { rootOf } from './creatures.ts';
import type { MapId, Tile } from './map.ts';

/*
 * Every line of story lives here. The quest is a set of yes/no flags, and everything else is derived from
 * them: what people say, what the goal is, who has a "!" over their head. Nothing can get out of step.
 */

export type Flag = 'introSeen' | 'steppedOut' | 'tookCart' | 'metOdda' | 'millRunning' | 'gateOpen' | 'chapterDone' | 'boostExplained' | 'parcelotRefused';
export type NpcId = 'odda' | 'pim' | 'bram';

export interface StoryState {
  flags: Record<Flag, boolean>;
  party: readonly Creature[];
  /** Those who joined you but are staying at the post office for now. */
  lodge: readonly Creature[];
}

export interface Npc {
  name: string;
  map: MapId;
  cell: Cell;
}

export interface Choice {
  label: string;
  detail: string;
  /** How the world answers. */
  lines: readonly string[];
  sets?: Flag;
}

/** Played in order: lines, then the choice and its answer, then `after`. A line in (brackets) is nobody's voice. */
export interface Talk {
  lines: readonly string[];
  choice?: { prompt: string; options: readonly Choice[] };
  after?: readonly string[];
  /** Flag to raise once everything has been read. */
  sets?: Flag;
}

export const NPCS: Record<NpcId, Npc> = {
  odda: { name: 'Odda', map: 'village', cell: { x: 17, y: 7 } },
  pim: { name: 'Pim', map: 'village', cell: { x: 10, y: 6 } },
  bram: { name: 'Bram', map: 'village', cell: { x: 13, y: 2 } },
};

/* Chapter one is the first act of a hero's journey. The beats are marked below; docs/STORY.md has the whole arc. */

/** Ordinary world: a small room, a new job, and a letter you are not opening. */
export const INTRO: readonly string[] = [
  'First morning. The post office smells of dust, glue and cat.',
  'The advert said “immediate start”. Now you know why: nine days ago, every creature in Ferrow Valley walked off the job.',
  'Same night, same hour, no note. The mill stopped. The lamps went out. The post piled up.',
  'One creature still comes to work: Parcelot, the post office cat. It has not explained itself.',
  'There is a letter in your bag that isn’t for the valley. It’s for you. You know the handwriting. You’ll open it later.',
  '(Arrow keys or WASD to walk, Space to look or talk. Or just tap where you want to go.)',
];

/** What you find when you look at something. The ending is hidden in here, in plain sight. */
export const EXAMINE: Partial<Record<Tile, readonly string[]>> = {
  A: [
    'The advert you answered. COURIER WANTED. IMMEDIATE START.',
    'It was made with rubber stamps, one letter at a time, all slightly crooked. There is a smudge in the corner.',
    '(Parcelot is looking at something else. Very hard.)',
  ],
  R: ['An ugly rug. It’s the only thing in here without dust on it.', '(Parcelot has gone the long way round.)'],
  D: ['The courier’s desk. Three drawers.', 'The second one is open. There is a cat-shaped dent in it.'],
  S: ['Pigeonholes for every house in the valley. All empty. Somebody left them very tidy.'],
  p: ['Nine days of post, for people who live close enough to shout.'],
};

/** Grown-up creatures count as what they were, and it doesn't matter who stayed at home. */
const has = (s: StoryState, species: SpeciesId) => [...s.party, ...s.lodge].some((c) => rootOf(c.species) === species);
const hasWeirling = (s: StoryState) => has(s, 'weirling');

const TALKS: Record<NpcId, (s: StoryState) => Talk> = {
  odda: (s) => {
    if (s.flags.millRunning) {
      return { lines: ['Hear that? That’s the sound of breakfast.', 'Take Bram his loaf. He’s up at the north gate, being hungry at people.'] };
    }
    if (s.flags.metOdda && hasWeirling(s)) {
      return {
        sets: 'millRunning',
        lines: [
          'Is that a Weirling? And it came on its own feet?',
          'Mornings only, it says. Fair. I’d have said yes to that nine days ago, if anyone had asked me.',
          'There. She’s turning. Bread in an hour. Take the first loaf up to Bram at the gate.',
          'One more thing. They left this on my step the night they went. It’s all paw prints. I can’t read it.',
          '(Parcelot reads it. It goes very still.)',
          '(They didn’t run away. They held a vote.)',
          'Well. Take this too. A gold-edged letter. For somebody important, my mother said. I never met anybody.',
          '(You got a gold-edged letter.)',
        ],
      };
    }
    // Call, refusal, mentor. Refusing is allowed, and the answer to it is a clue.
    return {
      sets: 'metOdda',
      lines: [
        'New courier, are you? Funny. I didn’t know we’d asked for one.',
        'There’s nothing to deliver. No wheel, no flour. No flour, no bread.',
        'The cart south leaves at noon. Nobody would blame you. The last courier didn’t even say goodbye.',
      ],
      choice: {
        prompt: 'The cart is waiting by the bridge.',
        options: [
          { label: 'Stay', detail: 'You did say immediate start', lines: ['Stubborn. Good. The wheel likes stubborn.'] },
          {
            label: 'Take the cart',
            detail: 'This isn’t your problem',
            sets: 'tookCart',
            lines: [
              '(You get as far as the bend. Parcelot is sitting there. It has carried your cap all the way, and puts it down.)',
              '(It isn’t blocking the road. It’s only waiting to see what you do.)',
              '(You put your cap back on.)',
              'Back already? I won’t ask. Well. Maybe that’s what’s wrong with us.',
            ],
          },
        ],
      },
      after: [
        ...(hasWeirling(s)
          ? ['And that’s a Weirling behind you. Give me a minute. I need to sit down. Then come and talk to me.']
          : ['A Weirling used to run my wheel. You’ll find them in the reeds, over the bridge.']),
        'You can’t just grab one. Spar with it until it respects you, then hand it a letter with an offer.',
        'And watch what it does. They always show you what they want. We just stopped looking.',
        'Here. The last courier’s handbook. He left it on my counter and couldn’t look at me.',
        '(You got the courier’s handbook. You can now learn skills: top right, or press K.)',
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
        // Threshold guardian: he doesn't want to fight you, he wants to know if you mean it.
        lines: [
          'Is that bread? Is that warm bread?',
          'You know that once you’re through there, it stops being our problem and starts being yours?',
          'Right. I never saw you. The gate was open when I got here.',
        ],
      };
    }
    return {
      lines: [
        ...(s.flags.tookCart ? ['Weren’t you on the noon cart?'] : []),
        'Road’s closed. No creature to lift the gate, and I’m not doing it on an empty stomach.',
        'Bring me bread and we’ll see how strong I feel.',
      ],
    };
  },
};

export const talkTo = (npc: NpcId, state: StoryState): Talk => TALKS[npc](state);

export interface Objective {
  text: string;
  npc?: NpcId;
}

/** The player should always be able to answer "what am I doing?" by glancing at one line. */
export function objective(s: StoryState): Objective {
  const { steppedOut, metOdda, millRunning, gateOpen, chapterDone } = s.flags;
  if (chapterDone && has(s, 'ballotross')) return { text: 'Chapter one complete. The road north is waiting.' };
  if (chapterDone) return { text: 'Rumour: a white bird with a ballot box, in the tall grass' };
  if (gateOpen) return { text: 'Take the north road' };
  if (millRunning) return { text: 'Bring bread to Bram at the north gate', npc: 'bram' };
  if (metOdda && hasWeirling(s)) return { text: 'Bring the Weirling to Odda at the mill', npc: 'odda' };
  if (metOdda) return { text: 'Recruit a Weirling in the reeds, over the bridge' };
  if (steppedOut) return { text: 'Find Odda at the mill, up by the river', npc: 'odda' };
  return { text: 'Your first day. Have a look around' };
}

/** Parcelot at level 10. One more thing it doesn't explain. */
export const PARCELOT_REFUSES: readonly string[] = [
  '(Parcelot begins to glow. For a moment it casts the shadow of something much bigger than a cat.)',
  '(Then it shakes itself, sits down, and is a cat again.)',
  '(Whatever it is waiting for, it isn’t a level.)',
];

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
    'You could still go home. Parcelot has already started up the hill.',
    'Whatever the creatures voted for, they are waiting for someone to ask.',
  ],
};
