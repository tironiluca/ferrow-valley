import type { ElementId, LetterKind, MoveId, SpeciesId, TrainedStat, Want } from '../core/types.ts';
import { SPECIES } from '../data/creatures.ts';
import type { SkillId, SkillStatus } from '../data/skills.ts';

/*
 * Every word the player can read, in English. This file also decides which texts exist: the other languages have the type
 * `Messages`, so a missing translation does not compile.
 *
 * Texts with something to fill in are functions, because grammar differs: Italian needs articles, English needs plurals.
 * Lines in (brackets) are nobody's voice. Creature names are proper names, so they stay the same in every language.
 */

const name = (id: SpeciesId): string => SPECIES[id].name;
const points = (n: number, kind = ''): string => `${n} ${kind}point${n === 1 ? '' : 's'}`;

const elements: Record<ElementId, string> = { ember: 'ember', moss: 'moss', tide: 'tide', plain: 'plain' };

const letters: Record<LetterKind, string> = { plain: 'Plain letter', express: 'Express letter', gold: 'Gold-edged letter' };

/** The note is shown on the button when the numbers alone don't explain the move. */
const moves: Record<MoveId, { name: string; note?: string }> = {
  nudge: { name: 'Nudge' },
  hotStamp: { name: 'Hot Stamp' },
  wickFlick: { name: 'Wick Flick' },
  strawWhip: { name: 'Straw Whip' },
  sluice: { name: 'Sluice' },
  castVote: { name: 'Cast a Vote' },
  specialDelivery: { name: 'Special Delivery' },
  roofSlam: { name: 'Roof Slam' },
  lighthouse: { name: 'Lighthouse' },
  millrace: { name: 'Millrace' },
  sortPost: { name: 'Sort the Post', note: 'gain 3 stamps' },
  patchUp: { name: 'Patch Up', note: 'heal' },
  longShot: { name: 'Long Shot', note: 'often misses' },
  floodgate: { name: 'Floodgate', note: 'spoils its next roll' },
  recount: { name: 'Recount', note: 'rolls twice, keeps the best' },
  landslide: { name: 'Landslide', note: 'often misses' },
};

const skills: Record<SkillId, { name: string; detail: string }> = {
  softShoes: { name: 'Soft Shoes', detail: 'Half as many encounters' },
  loudWhistle: { name: 'Loud Whistle', detail: 'Twice as many encounters' },
  steadyHand: { name: 'Steady Hand', detail: 'Damage rolls twice, keeps the best' },
  silverTongue: { name: 'Silver Tongue', detail: 'Offers are 30% more convincing' },
  smallTalk: { name: 'Small Talk', detail: 'A wrong offer still half works' },
  earlyBird: { name: 'Early Bird', detail: 'Start battles with 1 more stamp' },
  nightSchool: { name: 'Night School', detail: '50% more XP' },
  oldStories: { name: 'Old Stories', detail: 'Legendary three times as likely' },
};

const jobs: Record<SpeciesId, string> = {
  parcelot: 'Courier. The only creature in the valley still turning up for work.',
  thatchling: 'Roofer. Patches thatch and naps under it.',
  gableback: 'Shelter. In bad weather, small creatures queue up outside.',
  wickit: 'Lamplighter. Does the whole village in four minutes.',
  lampyre: 'Night watch. You can read by it from across the river.',
  weirling: 'Mill hand. Keeps the wheel turning and the river polite.',
  weirwolf: 'River warden. At full moon it turns the wheel by itself.',
  ballotross: 'Returning officer. She counted the votes, and she is not telling.',
};

/** The three things you can put on the table, and the behaviour that gives each one away. */
const offers: Record<Want, { label: string; detail: string; tells: readonly string[] }> = {
  meal: {
    label: 'A hot meal',
    detail: 'Every day, on time',
    tells: ['It keeps glancing at your lunch.', 'Its stomach growls. It pretends that was thunder.'],
  },
  rest: {
    label: 'Proper rest',
    detail: 'Sundays and evenings off',
    tells: ['It yawns in the middle of glaring at you.', 'It is leaning on a tree and hoping you won’t notice.'],
  },
  company: {
    label: 'Good company',
    detail: 'Nobody works alone',
    tells: ['It keeps looking over its shoulder for someone.', 'It edges closer whenever you talk.'],
  },
};

const train: Record<TrainedStat, string> = { attack: 'Train attack', defence: 'Train defence', speed: 'Train speed' };

export const en = {
  elements,
  letters,
  moves,
  skills,
  jobs,
  offers,

  common: {
    level: (n: number) => `Lv ${n}`,
    creature: (id: SpeciesId, level: number) => `${name(id)}, Lv ${level}`,
    hp: (hp: number, max: number) => `${hp}/${max} HP`,
    back: 'Back',
    done: 'Done',
    close: 'Close',
  },

  hud: {
    leads: 'Leads the party',
    makeLead: 'Tap to put in the lead',
    view: { topdown: 'View: top-down', iso: 'View: isometric' },
    menu: (toSpend: number) => (toSpend > 0 ? `Menu (${toSpend} to spend)` : 'Menu'),
  },

  menu: {
    letters: (held: Record<LetterKind, number>) => `Letters: ${held.plain} plain, ${held.express} express, ${held.gold} gold-edged.`,
    team: 'Team',
    teamDetail: (toTrain: number) => (toTrain > 0 ? `${toTrain} to train (T)` : 'Train and swap (T)'),
    skills: 'Skills',
    skillsDetail: (toSpend: number) => (toSpend > 0 ? `${toSpend} to spend (K)` : 'Swap for free (K)'),
    noHandbook: 'You need a handbook',
    book: 'Address book',
    bookDetail: (met: number, all: number) => `${met} of ${all} met`,
    language: 'Language',
    restart: 'New game',
    restartDetail: 'Start from the first day',
  },

  restart: { prompt: 'Start again from the first day? This deletes your save.', no: 'Keep playing', yes: 'Start again' },

  book: {
    title: (met: number, all: number, seen: number) => `Address book. ${met} of ${all} met, ${seen} seen.`,
    unknown: '???',
    onlySeen: 'Seen, not met',
  },

  team: {
    title: (count: number, limit: number) => `${count} of ${limit} travel with you.`,
    atHome: 'At the post office',
    toTrain: (n: number) => `${n} to train`,
    member: (id: SpeciesId, level: number, toTrain: number) => `${name(id)}, level ${level}. ${points(toTrain, 'training ')}.`,
    nextLevel: (xp: number) => `Next level in ${xp} XP.`,
    fullyGrown: 'Fully grown.',
    stirs: (level: number) => `Something stirs at level ${level}.`,
    train,
    trainDetail: (now: number) => `Now ${now.toFixed(1)}, +4%`,
    bring: 'Bring along',
    bringDetail: 'Joins the party',
    full: 'The party is full',
    sendHome: 'Send home',
    sendHomeDetail: 'Waits at the post office',
    parcelotStays: 'It looks at you. No',
    nobodyElse: 'Nobody else can stand',
    change: 'Let it change',
    changeDetail: 'It has been waiting',
    lead: 'Put in the lead',
    leadDetail: 'Goes first in battle',
    sentHome: (id: SpeciesId) => `Your party is full, so the ${name(id)} goes ahead to the post office. You can swap in the team menu.`,
  },

  skillBook: {
    title: (free: number, used: number, slots: number) => `${points(free, 'skill ')}. ${used} of ${slots} slots in use. Swapping is free.`,
    status: (status: SkillStatus, cost: number) =>
      ({ locked: `Needs ${points(cost)}`, affordable: `Learn for ${points(cost)}`, learned: 'Learned', equipped: 'Equipped' })[status],
  },

  evolution: {
    ask: (id: SpeciesId) => `${name(id)} is standing very straight. It wants to show you something.`,
    yes: 'Go on, then',
    yesDetail: (id: SpeciesId) => `${name(id)} will change`,
    no: 'Not yet',
    noDetail: 'It can wait. Ask it from the team menu',
    changing: (id: SpeciesId) => `${name(id)} is changing...`,
    changed: (from: SpeciesId, into: SpeciesId) => `${name(from)} is now a ${name(into)}!`,
  },

  battle: {
    /** Always starts a sentence. */
    who: (id: SpeciesId, wild: boolean) => (wild ? `The ${name(id)}` : name(id)),
    appears: (id: SpeciesId) => `A wild ${name(id)} steps out to see what you’re made of.`,
    legendary: [
      'The grass goes quiet. Something very large and very white looks down at you.',
      'It’s the Ballotross. She has a ballot box, and she is guarding it.',
    ],
    boostLesson: [
      'You gain a stamp every turn. Press Boost to put up to three on one action.',
      'Boosted moves hit harder and miss less. Boosted offers are more convincing.',
    ],
    boost: (spend: number) => (spend > 0 ? `Boost ×${spend}` : 'Boost (B)'),
    boostLabel: (spend: number, held: number) => `Boost. Using ${spend} of ${held} stamps`,
    strongHere: 'strong here',
    weakHere: 'weak here',

    offer: 'Make an offer',
    mood: { listening: 'It is listening', curious: 'It is curious', unmoved: 'It is not impressed yet' },
    known: (id: SpeciesId) => `You already work with a ${name(id)}`,
    noLetters: 'No letters. Write more at your desk',
    whatToWrite: 'What do you write?',
    letterButton: (kind: LetterKind, left: number, canChange: boolean) => `${letters[kind]}, ${left} left${canChange ? ' (L)' : ''}`,

    switch: 'Switch',
    switchDetail: 'Costs a turn',
    sendWho: 'Send in who?',
    whoNext: 'Who goes next?',
    fit: (element: ElementId, hp: number) => `${elements[element]}, ${hp} HP`,
    needsKettle: 'Needs the kettle',
    leave: 'Walk away',
    leaveDetail: 'No hard feelings',

    uses: (who: string, move: MoveId, stamps: number) => `${who} uses ${moves[move].name}${'!'.repeat(stamps) || '.'}`,
    misses: 'It misses.',
    strong: 'That really worked.',
    weak: 'That barely did anything.',
    heals: (who: string) => `${who} looks better already.`,
    gainsStamps: (n: number) => `Everything in order. ${n} more stamps.`,
    jinxed: (who: string) => `${who} is soaked. Its next hit will go badly.`,
    wildFaints: (who: string) => `${who} has had enough and wanders off.`,
    allyFaints: (who: string) => `${who} needs a rest.`,
    switchIn: (id: SpeciesId) => `${name(id)}, you’re up.`,
    writes: (offer: Want, kind: LetterKind) => `You write: ${offers[offer].label.toLowerCase()}. ${letters[kind]}, handed over with care.`,
    accepts: (who: string) => `${who} folds it and puts it away. It’s part of the team!`,
    notYet: 'Return to sender. Tempting, but you haven’t earned it yet.',
    wrongOffer: 'Return to sender. That isn’t what it’s after.',
    finds: (kind: LetterKind) => `It leaves something in the grass: one ${letters[kind].toLowerCase()}.`,
    levelUp: (id: SpeciesId, level: number) => `${name(id)} is now level ${level}!`,
    learns: (id: SpeciesId, move: MoveId) => `${name(id)} learned ${moves[move].name}!`,
    fled: 'You tip your cap and walk away.',
    lost: 'Nobody left standing. You sit down in the grass for a moment.',
  },

  world: {
    kettle: ['You put the kettle on. Everybody sits down for a bit.', 'The whole party feels better.'],
    wakeUp: ['You wake up next to the kettle. Somebody put a blanket on you.', 'Everyone is rested. Maybe try a different approach.'],
    enoughLetters: 'You have plenty of letters with you.',
    writeLetters: (n: number) => `You sit down and write until the ink runs out. You now have ${n} plain letters.`,
  },

  /* Chapter one is the first act of a hero's journey. When each part is said is decided in src/data/story.ts. */
  story: {
    /** Ordinary world: a small room, a new job, and a letter you are not opening. */
    intro: [
      'First morning. The post office smells of dust, glue and cat.',
      'The advert said “immediate start”. Now you know why: nine days ago, every creature in Ferrow Valley walked off the job.',
      'Same night, same hour, no note. The mill stopped. The lamps went out. The post piled up.',
      'One creature still comes to work: Parcelot, the post office cat. It has not explained itself.',
      'There is a letter in your bag that isn’t for the valley. It’s for you. You know the handwriting. You’ll open it later.',
      '(Arrow keys or WASD to walk, Space to look or talk. Or just tap where you want to go.)',
    ],

    /** What you find when you look at something. The ending is hidden in here, in plain sight. */
    examine: {
      advert: [
        'The advert you answered. COURIER WANTED. IMMEDIATE START.',
        'It was made with rubber stamps, one letter at a time, all slightly crooked. There is a smudge in the corner.',
        '(Parcelot is looking at something else. Very hard.)',
      ],
      rug: ['An ugly rug. It’s the only thing in here without dust on it.', '(Parcelot has gone the long way round.)'],
      desk: ['The courier’s desk. Three drawers.', 'The second one is open. There is a cat-shaped dent in it.'],
      shelves: ['Pigeonholes for every house in the valley. All empty. Somebody left them very tidy.'],
      post: ['Nine days of post, for people who live close enough to shout.'],
    },

    odda: {
      breakfast: ['Hear that? That’s the sound of breakfast.', 'Take Bram his loaf. He’s up at the north gate, being hungry at people.'],
      millTurns: [
        'Is that a Weirling? And it came on its own feet?',
        'Mornings only, it says. Fair. I’d have said yes to that nine days ago, if anyone had asked me.',
        'There. She’s turning. Bread in an hour. Take the first loaf up to Bram at the gate.',
        'One more thing. They left this on my step the night they went. It’s all paw prints. I can’t read it.',
        '(Parcelot reads it. It goes very still.)',
        '(They didn’t run away. They held a vote.)',
        'Well. Take this too. A gold-edged letter. For somebody important, my mother said. I never met anybody.',
        '(You got a gold-edged letter.)',
      ],
      hello: [
        'New courier, are you? Funny. I didn’t know we’d asked for one.',
        'There’s nothing to deliver. No wheel, no flour. No flour, no bread.',
        'The cart south leaves at noon. Nobody would blame you. The last courier didn’t even say goodbye.',
      ],
      cart: 'The cart is waiting by the bridge.',
      stay: { label: 'Stay', detail: 'You did say immediate start', lines: ['Stubborn. Good. The wheel likes stubborn.'] },
      leave: {
        label: 'Take the cart',
        detail: 'This isn’t your problem',
        lines: [
          '(You get as far as the bend. Parcelot is sitting there. It has carried your cap all the way, and puts it down.)',
          '(It isn’t blocking the road. It’s only waiting to see what you do.)',
          '(You put your cap back on.)',
          'Back already? I won’t ask. Well. Maybe that’s what’s wrong with us.',
        ],
      },
      alreadyWeirling: ['And that’s a Weirling behind you. Give me a minute. I need to sit down. Then come and talk to me.'],
      findWeirling: ['A Weirling used to run my wheel. You’ll find them in the reeds, over the bridge.'],
      advice: [
        'You can’t just grab one. Spar with it until it respects you, then hand it a letter with an offer.',
        'And watch what it does. They always show you what they want. We just stopped looking.',
        'Here. The last courier’s handbook. He left it on my counter and couldn’t look at me.',
        '(You got the courier’s handbook. You can now learn skills: open the menu, or press K.)',
      ],
    },

    pim: {
      metHer: ['You TALKED to her? What did it say? What was in the box?', '...Oh. That’s not a secret. That’s just manners.'],
      rumour: [
        'I saw a bird. Huge. White. It had a box with a slot in the top.',
        'It only comes out in tall grass, and not often. Whistling helps. So does knowing the old stories.',
        'Mum says I made it up. I did NOT make it up.',
      ],
      thatchling: ['You got a Thatchling! Weirlings hate those. Moss just drinks them up.'],
      song: [
        'I made up a song. Ember burns moss! Moss drinks tide! Tide puts out ember!',
        'Your cat is ember. So don’t take it near the reeds on its own. That’s the second verse.',
        'Thatchlings are moss. They nap in the tall grass right here.',
      ],
    },

    bram: {
      open: ['Best bread in nine days.', 'Road’s yours. If you find out what they voted for, come back and tell me.'],
      bread: [
        'Is that bread? Is that warm bread?',
        'You know that once you’re through there, it stops being our problem and starts being yours?',
        'Right. I never saw you. The gate was open when I got here.',
      ],
      tookCart: ['Weren’t you on the noon cart?'],
      closed: [
        'Road’s closed. No creature to lift the gate, and I’m not doing it on an empty stomach.',
        'Bring me bread and we’ll see how strong I feel.',
      ],
    },

    goals: {
      lookAround: 'Your first day. Have a look around',
      findOdda: 'Find Odda at the mill, up by the river',
      recruit: 'Recruit a Weirling in the reeds, over the bridge',
      bringWeirling: 'Bring the Weirling to Odda at the mill',
      bringBread: 'Bring bread to Bram at the north gate',
      goNorth: 'Take the north road',
      rumour: 'Rumour: a white bird with a ballot box, in the tall grass',
      complete: 'Chapter one complete. The road north is waiting.',
    },

    /** Parcelot at level 10. One more thing it doesn't explain. */
    parcelotRefuses: [
      '(Parcelot begins to glow. For a moment it casts the shadow of something much bigger than a cat.)',
      '(Then it shakes itself, sits down, and is a cat again.)',
      '(Whatever it is waiting for, it isn’t a level.)',
    ],

    legendaryJoined: [
      'She sets the ballot box down in front of you and opens the lid.',
      'Every slip has the same word on it, in every kind of handwriting, paw and claw.',
      '“Please.”',
      'That was the whole vote. Not more pay, not less work. They wanted to be asked.',
    ],

    chapterEnd: {
      title: 'End of chapter one',
      lines: [
        'The road climbs out of the valley. Behind you, the mill is turning.',
        'You could still go home. Parcelot has already started up the hill.',
        'Whatever the creatures voted for, they are waiting for someone to ask.',
      ],
      button: 'Back to the valley',
    },
  },
};

export type Messages = typeof en;
