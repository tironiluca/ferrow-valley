import type { ElementId, MoveId, SpeciesId, TrainedStat, VowKind, Want } from '../core/types.ts';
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

const vows: Record<VowKind, string> = { plain: 'Plain vow', solemn: 'Solemn vow', gold: 'Gold-edged vow' };

/** The note is shown on the button when the numbers alone don't explain the move. */
const moves: Record<MoveId, { name: string; note?: string }> = {
  nudge: { name: 'Nudge' },
  burningZeal: { name: 'Burning Zeal' },
  wickFlick: { name: 'Wick Flick' },
  strawWhip: { name: 'Straw Whip' },
  sluice: { name: 'Sluice' },
  castVote: { name: 'Cast a Vote' },
  pothole: { name: 'Pothole' },
  brushOff: { name: 'Brush Off' },
  cinders: { name: 'Cinders' },
  grandFinale: { name: 'Grand Finale' },
  roofSlam: { name: 'Roof Slam' },
  lighthouse: { name: 'Lighthouse' },
  millrace: { name: 'Millrace' },
  roadworks: { name: 'Roadworks' },
  cleanSweep: { name: 'Clean Sweep' },
  heroicPose: { name: 'Heroic Pose', note: 'gain 3 glory' },
  patchUp: { name: 'Patch Up', note: 'heal' },
  longShot: { name: 'Long Shot', note: 'often misses' },
  floodgate: { name: 'Floodgate', note: 'spoils its next roll' },
  recount: { name: 'Recount', note: 'rolls twice, keeps the best' },
  landslide: { name: 'Landslide', note: 'often misses' },
  digIn: { name: 'Dig In', note: 'softens the next hit' },
  upTheFlue: { name: 'Up the Flue', note: 'always goes first' },
};

const skills: Record<SkillId, { name: string; detail: string }> = {
  softShoes: { name: 'Soft Shoes', detail: 'Half as many encounters' },
  loudWhistle: { name: 'Loud Whistle', detail: 'Twice as many encounters' },
  steadyHand: { name: 'Steady Hand', detail: 'Damage rolls twice, keeps the best' },
  silverTongue: { name: 'Silver Tongue', detail: 'Vows are 30% more convincing' },
  smallTalk: { name: 'Small Talk', detail: 'A wrong vow still half works' },
  earlyBird: { name: 'Early Bird', detail: 'Start battles with 1 more glory' },
  nightSchool: { name: 'Night School', detail: '50% more XP' },
  oldStories: { name: 'Old Stories', detail: 'Legendary three times as likely' },
};

const jobs: Record<SpeciesId, string> = {
  lancelynx: 'Squire. The only creature in the valley still turning up for work.',
  thatchling: 'Roofer. Patches thatch and naps under it.',
  gableback: 'Shelter. In bad weather, small creatures queue up outside.',
  wickit: 'Lamplighter. Does the whole village in four minutes.',
  lampyre: 'Night watch. You can read by it from across the river.',
  weirling: 'Mill hand. Keeps the wheel turning and the river polite.',
  weirwolf: 'River warden. At full moon it turns the wheel by itself.',
  potmole: 'Road mender. Fills in holes. Digs slightly more than it fills.',
  tarmole: 'Road crew. Flattens things by sitting on them.',
  sootkit: 'Chimney sweep. Goes up grey and comes down black.',
  smokestoat: 'Master sweep. Every chimney in Tallow draws better when it is in a good mood.',
  ballotross: 'Returning officer. She counted the votes, and she is not telling.',
};

/** The three things you can vow, and the behaviour that gives away which one it wants. */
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
  vows,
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
    vows: (held: Record<VowKind, number>) => `Vows: ${held.plain} plain, ${held.solemn} solemn, ${held.gold} gold-edged.`,
    team: 'Team',
    teamDetail: (toTrain: number) => (toTrain > 0 ? `${toTrain} to train (T)` : 'Train and swap (T)'),
    skills: 'Skills',
    skillsDetail: (toSpend: number) => (toSpend > 0 ? `${toSpend} to spend (K)` : 'Swap for free (K)'),
    noHandbook: 'You need the Handbook',
    book: 'Roll of Honour',
    bookDetail: (met: number, all: number) => `${met} of ${all} met`,
    language: 'Language',
    restart: 'New game',
    restartDetail: 'The legend starts over',
  },

  restart: { prompt: 'Start again from the first day? This deletes your save.', no: 'Keep playing', yes: 'Start again' },

  book: {
    title: (met: number, all: number, seen: number) => `Roll of Honour. ${met} of ${all} met, ${seen} seen.`,
    unknown: '???',
    onlySeen: 'Seen, not met',
  },

  team: {
    title: (count: number, limit: number) => `${count} of ${limit} travel with you.`,
    atHome: 'At the Guild',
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
    sendHomeDetail: 'Waits at the Guild',
    squireStays: 'It looks at you. No',
    nobodyElse: 'Nobody else can stand',
    change: 'Let it change',
    changeDetail: 'It has been waiting',
    lead: 'Put in the lead',
    leadDetail: 'Goes first in battle',
    sentHome: (id: SpeciesId) => `Your party is full, so the ${name(id)} goes ahead to the Guild. You can swap in the team menu.`,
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
      'You gain 1 glory every turn. Press Boost to spend up to 3 on one action.',
      'Boosted moves hit harder and miss less. Boosted vows are more convincing.',
    ],
    boost: (spend: number) => (spend > 0 ? `Boost ×${spend}` : 'Boost (B)'),
    boostLabel: (spend: number, held: number) => `Boost. Using ${spend} of ${held} glory`,
    savingLesson: [
      'Up here, they save up glory too. You can see it on the card.',
      'With 3, the next hit is a big one. Switch to somebody who can take it, soften the blow, or finish first.',
    ],
    savedUp: 'It has saved up 3 glory. The next hit will be a big one.',
    savedLabel: (held: number) => `Glory saved up: ${held}`,
    strongHere: 'strong here',
    weakHere: 'weak here',

    offer: 'Make a vow',
    mood: { listening: 'It is listening', curious: 'It is curious', unmoved: 'It is not impressed yet' },
    known: (id: SpeciesId) => `You already work with a ${name(id)}`,
    noVows: 'No vows left. Write more at your desk',
    underContract: 'It’s under contract',
    /** Nothing gives away what these want, because nobody has asked. */
    contractTells: ['It looks at Tobin before every move.', 'It does what the contract says. Not one thing more.'],
    stepsForward: (id: SpeciesId) => `Tobin nods. The ${name(id)} steps forward.`,
    backInLine: (who: string) => `${who} steps back into line.`,
    whatToVow: 'What do you vow?',
    vowButton: (kind: VowKind, left: number, canChange: boolean) => `${vows[kind]}, ${left} left${canChange ? ' (V)' : ''}`,

    switch: 'Switch',
    switchDetail: 'Costs a turn',
    sendWho: 'Send in who?',
    whoNext: 'Who goes next?',
    fit: (element: ElementId, hp: number) => `${elements[element]}, ${hp} HP`,
    needsKettle: 'Needs the kettle',
    leave: 'Walk away',
    leaveDetail: 'No hard feelings',

    uses: (who: string, move: MoveId, glory: number) => `${who} uses ${moves[move].name}${'!'.repeat(glory) || '.'}`,
    misses: 'It misses.',
    strong: 'That really worked.',
    weak: 'That barely did anything.',
    heals: (who: string) => `${who} looks better already.`,
    gainsGlory: (n: number) => `Nobody asked for that. It was magnificent. ${n} more glory.`,
    digsIn: (who: string) => `${who} digs in. The next hit will barely hurt.`,
    jinxed: (who: string) => `${who} is soaked. Its next hit will go badly.`,
    wildFaints: (who: string) => `${who} has had enough and wanders off.`,
    allyFaints: (who: string) => `${who} needs a rest.`,
    switchIn: (id: SpeciesId) => `${name(id)}, you’re up.`,
    vow: (offer: Want, kind: VowKind) => `You vow: ${offers[offer].label.toLowerCase()}. ${vows[kind]}, hand on heart.`,
    accepts: (who: string) => `${who} rolls it up and puts it away. It’s part of the team!`,
    notYet: 'It hands the vow back. Tempting, but you haven’t earned it yet.',
    wrongOffer: 'It hands the vow back. That isn’t what it’s after.',
    finds: (kind: VowKind) => `It leaves something in the grass: one ${vows[kind].toLowerCase()}.`,
    levelUp: (id: SpeciesId, level: number) => `${name(id)} is now level ${level}!`,
    learns: (id: SpeciesId, move: MoveId) => `${name(id)} learned ${moves[move].name}!`,
    fled: 'You leave with a swirl of your cape. It catches on a bush.',
    lost: 'Nobody left standing. The ballad will skip this part.',
  },

  world: {
    kettle: ['You put the kettle on. Everybody sits down for a bit.', 'The whole party feels better.'],
    wakeUp: ['You wake up next to the kettle. Somebody put a blanket on you.', 'Everyone is rested. Maybe try a different approach.'],
    /** Works whether or not you have met whose blanket it is. */
    wakeUpAtStove: ['You wake up next to a stove, under a blanket that smells of lamp oil.', 'Everyone is rested. Maybe try a different approach.'],
    lampOut: ['A lamp post. Nobody has lit it since the night they left.'],
    lampBurning: ['It’s burning nicely. The moths are back already.'],
    lampLit: (id: SpeciesId) => `(${name(id)} climbs the post, sneezes, and the lamp is lit.)`,
    lampSafe: '(In the light, nobody jumps out at you. They like to see who is coming.)',
    lampFound: (kind: VowKind) => `(Somebody dropped something here in the dark: one ${vows[kind].toLowerCase()}.)`,
    tooDark: ['(You can’t see your own boots. Your squire isn’t moving either.)', '(You need somebody who glows.)'],
    glowsAtHome: '(You know somebody who glows. They’re at the Guild. You can swap in the team menu.)',
    catWaits: ['(Lancelynx sits down on the doorstep. It isn’t coming in.)'],
    enoughVows: 'You have plenty of vows with you.',
    writeVows: (n: number) => `You sit down and vow until the ink runs out. You now have ${n} plain vows.`,
  },

  /*
   * A mock-epic: it borrows the big voice of the old hero poems for small things, such as a loaf of bread. The joke is always on
   * the Hero, never on whoever needs something. When each part is said is decided in src/data/story.ts.
   */
  story: {
    /** Ordinary world: a small room, a new job, and a letter you are not opening. */
    intro: [
      'Sing, O Muse, of the mighty Hero of Ferrow Valley!',
      '(The Muse isn’t in today.)',
      'First morning. The Heroes’ Guild, valley branch, smells of dust, brass polish and cat.',
      'The advert said “immediate start”. Now you know why: nine days ago, every creature in Ferrow Valley walked off the job.',
      'Same night, same hour, no note. The mill stopped. The lamps went out. The pleas for a hero piled up.',
      'One creature still comes to work: Lancelynx, the Guild cat. It’s your squire. It has not explained itself.',
      'There is a letter in your bag that isn’t for the valley. It’s for you. You know the handwriting. You’ll open it later.',
      '(Arrow keys or WASD to walk, Space to look or talk. Or just tap where you want to go.)',
    ],

    /** What you find when you look at something. The ending is hidden in here, in plain sight. */
    examine: {
      advert: [
        'The advert you answered. HERO WANTED. IMMEDIATE START. Own sword preferred.',
        'It was made with rubber stamps, one letter at a time, all slightly crooked. There is a smudge in the corner.',
        '(You don’t have a sword. Nobody has asked.)',
        '(Lancelynx is looking at something else. Very hard.)',
      ],
      rug: ['An ugly rug. It’s the only thing in here without dust on it.', '(Lancelynx has gone the long way round.)'],
      desk: ['The Hero’s desk. Three drawers.', 'The second one is open. There is a cat-shaped dent in it.'],
      shelves: ['Ballads, one for every hero this branch has had. Somebody left them very tidy.', 'The last one stops halfway through.'],
      pleas: [
        'Nine days of pleas for a hero. Most of them are about gutters. Every one has been stamped: QUEST.',
        '(One says there was a cat stuck up a tree. Lancelynx would like it known that it was not stuck.)',
      ],
      sign: [
        'TALLOW, 2 HOURS. Under it, in chalk: BRING A LIGHT. Under that, in paw prints, something much longer.',
        '(Lancelynx reads it, and snorts. It doesn’t pass it on.)',
      ],
      floodStone: ['A flood stone. Every line has a year next to it. The highest one is as old as the dam.', 'The water is over all of them.'],
      townDoor: ['Nobody answers. A curtain moves.'],
      hall: ['The town hall. A notice on the door says: NOTICES MUST BE APPROVED BEFORE THEY ARE PUT ON THIS DOOR.', 'It hasn’t been approved.'],
      oil: ['Lamp oil. Eleven bottles.', 'There is one lamp in the room.'],
      hook: ['A hook on the wall. There is nothing on it.', 'The wallpaper underneath is a different colour, in the shape of a cape.'],
      table: ['Two cups of tea. One is for you.', 'It was poured before you knocked.'],
    },

    odda: {
      breakfast: ['Hear that? That’s the sound of breakfast.', 'Take Bram his loaf. He’s up at the north gate, being hungry at people.'],
      millTurns: [
        'Is that a Weirling? And it came on its own feet?',
        'Mornings only, it says. Fair. I’d have said yes to that nine days ago, if anyone had asked me.',
        'There. She’s turning. Bread in an hour. Take the first loaf up to Bram at the gate.',
        'One more thing. They left this on my step the night they went. It’s all paw prints. I can’t read it.',
        '(Lancelynx reads it. It goes very still.)',
        '(They didn’t run away. They held a vote.)',
        'Well. Take this too. A vow with a gold edge, never used. For somebody important, my mother said. I never met anybody.',
        '(You got a gold-edged vow.)',
      ],
      hello: [
        'New hero, are you? Funny. I didn’t know we’d asked for one.',
        'We haven’t got a dragon. We’ve got a wheel that won’t turn. No wheel, no flour, no bread.',
        'The cart south leaves at noon. Nobody would blame you. The last hero didn’t even say goodbye.',
      ],
      cart: 'The cart is waiting by the bridge.',
      stay: { label: 'Stay', detail: 'You did say immediate start', lines: ['Stubborn. Good. The wheel likes stubborn.'] },
      leave: {
        label: 'Take the cart',
        detail: 'This isn’t your problem',
        lines: [
          '(You get as far as the bend. Lancelynx is sitting there. It has dragged your cape all the way, and puts it down.)',
          '(It isn’t blocking the road. It’s only waiting to see what you do.)',
          '(You put the cape back on. There is a leaf on it.)',
          'Back already? I won’t ask. Well. Maybe that’s what’s wrong with us.',
        ],
      },
      alreadyWeirling: ['And that’s a Weirling behind you. Give me a minute. I need to sit down. Then come and talk to me.'],
      findWeirling: ['A Weirling used to run my wheel. You’ll find them in the reeds, over the bridge.'],
      advice: [
        'You can’t just grab one. Spar with it until it respects you, then make it a vow. In writing.',
        'And watch what it does. They always show you what they want. We just stopped looking.',
        'Here. The last hero’s handbook. He left it on my counter and couldn’t look at me.',
        '(You got the Hero’s Handbook. You can now learn skills: open the menu, or press K.)',
      ],
    },

    pim: {
      metHer: ['You TALKED to her? What did it say? What was in the box?', '...Oh. That’s not a secret. That’s just manners.'],
      rumour: [
        'I saw a bird. Huge. White. It had a box with a slot in the top.',
        'It only comes out in tall grass, and not often. Whistling helps. So does knowing the old stories.',
        'Mum says I made it up. I only make things up in ballads.',
      ],
      thatchling: ['You got a Thatchling! That’s a whole verse.', 'Weirlings hate those. Moss just drinks them up.'],
      song: [
        'I’m writing your ballad. You haven’t done anything yet, so it’s mostly about the elements.',
        'Ember burns moss! Moss drinks tide! Tide puts out ember!',
        'Your squire is ember. So don’t take it near the reeds on its own. That’s the second verse.',
        'Thatchlings are moss. They nap in the tall grass right here.',
      ],
    },

    bram: {
      open: ['Best bread in nine days.', 'Road’s yours. If you find out what they voted for, come back and tell me.'],
      bread: [
        'Halt! Who goes... is that bread? Is that warm bread?',
        'You know that once you’re through there, it stops being our problem and starts being yours?',
        'Right. I never saw you. The gate was open when I got here.',
      ],
      tookCart: ['Weren’t you on the noon cart?'],
      closed: [
        'Halt! Road’s closed. No creature to lift the gate, and I’m not doing it on an empty stomach.',
        'Bring me bread and we’ll see how strong I feel.',
      ],
    },

    nell: {
      hello: [
        'A hero? That’s nice. What I ordered was lamp oil.',
        'I sell candles. You’d think this was my big moment. I ran out on the second day.',
        'Only old Mr Quill still has oil. Eleven bottles a month, for one lamp. I don’t ask.',
        'There are three lamps in the square, if somebody you know is in the mood.',
      ],
      thanks: [
        'All three! Look at that. People are standing in the street just to stand in the street.',
        'This has been in my window for years. It’s too good to sell. Give it to somebody difficult.',
        '(You got a gold-edged vow.)',
      ],
      later: ['I had a customer today. He didn’t buy anything. He just wanted to say good evening.'],
    },

    josper: {
      hello: [
        'Come in, quick. You’re letting the dark in.',
        'Quill. Josper Quill. Sit by the stove.',
        'You’ll be the new hero. Your cape is caught in my door. They always do that.',
        'Does the Guild roof still leak? It always leaked on the ballads.',
        'And the cat? Does it still sleep in the second drawer?',
      ],
      drawer: 'You have never told him about a drawer.',
      itDoes: { label: 'It does', detail: 'He seems to need a yes', lines: ['(He nods at his cup for a while.)', 'Good. That’s the warm one.'] },
      howDoYouKnow: {
        label: 'How do you know that?',
        detail: 'You have only just met',
        lines: ['(He pours you more tea. Your cup was full.)', 'Oh, well. Every guild has a cat. Every cat has a drawer.'],
      },
      goodbye: [
        'It didn’t want to come in, I suppose. No. I wouldn’t, either.',
        'You’ll be looking for young Rook, in the square. He has nine of them back at work already. All signed for.',
        'Take some of my paper if you run short. A vow wants good paper. And come back when you’re cold.',
      ],
      later: ['Cold again? Sit. The stove likes company.', '(He looks past you, at the window. There is nobody there. There is a tail.)'],
      order: ['So she gave it to you to carry. And stamped it, too.', 'There are two stamps in that box. That’s the one that says QUEST.', '(He doesn’t tell you what the other one says.)'],
    },

    tobin: {
      hello: [
        'Ah, the new hero. Tobin Rook, Knight-Clerk, second class. You may stand down. It’s solved.',
        'Nine creatures, nine contracts. They signed. Look. Paw print, bottom right.',
        '(You notice that the contract is upside down.)',
        'That Thatchling is level eleven and still small. They usually grow. I have filled in a form.',
      ],
      again: ['You’re back. I kept the form open.'],
      demonstration: 'A duel, then? It’s only a formality. They do exactly what they’re told.',
      show: { label: 'Show me', detail: 'Four of his, one after the other', lines: ['Thatchling, Weirling, Wickit, Sootkit. In that order. It’s in the contract.'] },
      notNow: { label: 'Not now', detail: 'Have a rest first', lines: ['The office closes at five. I don’t.'] },
      beaten: [
        'They did everything I said. Everything!',
        '(One of them hasn’t stepped back into line. The Sootkit takes out its contract and tears it carefully down the middle.)',
        '(It looks at you, and waits.)',
        'Can it do that? There’s no form for that.',
      ],
      later: ['I’ve turned one of them the other way up. It makes more sense now. That’s what worries me.'],
    },

    contracts: {
      thatchling: ['(The Thatchling looks straight ahead. There is a number pinned to it: 4.)'],
      weirling: ['(The Weirling is standing in a puddle, and only in the puddle. It must be in the contract.)'],
      wickit: ['(The Wickit could light every lamp in this square. Nobody has told it to.)'],
      sootkit: ['(The Sootkit looks at Tobin before it looks at you. Its number is 9.)'],
      waiting: ['(The Sootkit is holding the two halves of its contract. It isn’t leaving. It isn’t coming, either.)'],
      itIsWaiting: 'It looks at you, and waits.',
      wait: { label: 'Say nothing yet', detail: 'Think about it first', lines: ['(You wait. It waits. It’s better at it than you are.)'] },
      welcome: {
        label: 'Welcome to the team!',
        detail: 'It’s obvious what it wants',
        lines: [
          '(Its ears go down. It has heard that before, in a different voice.)',
          '(It puts the two halves on the ground, one next to the other, and walks away up the hill.)',
        ],
      },
      free: {
        label: 'You’re free. Go home',
        detail: 'Nobody should own you',
        lines: ['(It looks at the road. It looks at you, a little longer.)', '(Then it does as it’s told. It has had practice.)'],
      },
      ask: {
        label: 'What would you like?',
        detail: 'And then stop talking',
        lines: [
          '(Nobody says anything for quite a while. A shutter opens, to see what the silence is.)',
          '(The Sootkit thinks it over. Then it gives you one half of the contract, and keeps the other.)',
        ],
      },
    },

    registrar: {
      busy: ['The office is closed to the public. My clerk is in the square. He has a folder.', '(She says it to the hill, not to you.)'],
      goAndGetWarm: ['You’re blue, hero. Quill keeps a stove. The house with the light. The law can wait ten minutes.'],
      order: [
        'You beat Rook. He’ll want to write that down.',
        'Then listen. DECREE: from the first snow, every creature in Ferrow Valley returns to its post. Signed, A. Ferrow.',
        '(She keeps looking up the hill, towards the dam.)',
        'It has to reach them before the snow does. You’re the hero. That makes it a quest.',
        '(She has a stamp for that. She uses it.)',
      ],
      holdsItOut: 'She holds out the decree.',
      take: { label: 'Take it', detail: 'It says QUEST', lines: ['Good. So somebody in this valley still does their job.'] },
      cantRead: {
        label: 'They can’t read it',
        detail: 'Does she know that?',
        lines: ['(For a moment she looks at you, and not at the hill.)', 'No. I don’t suppose anybody ever told them what any of it said.'],
      },
      goodbye: ['(You put the decree in your bag, next to the letter that isn’t for the valley.)', 'The gate is open. Don’t be long.', '(It almost sounds like a question.)'],
      later: ['The river was on the second step this morning.', '(She isn’t talking to you.)'],
    },

    goals: {
      lookAround: 'Day one of the legend. Have a look around',
      findOdda: 'Find Odda at the mill, up by the river',
      recruit: 'Recruit a Weirling in the reeds, over the bridge',
      bringWeirling: 'Bring the Weirling to Odda at the mill',
      bringBread: 'Bring bread to Bram at the north gate',
      goNorth: 'Take the north road',
      rumour: 'Rumour: a white bird with a ballot box, in the tall grass',
      findLight: 'Too dark to go on. Find somebody who glows: a Wickit, in the tall grass',
      bringLight: 'Too dark to go on. Bring somebody who glows (team menu)',
      followRoad: 'Follow the road up to Tallow, and light the lamps on your way',
      getWarm: 'Tallow is dark and cold. One door has a light under it',
      meetTobin: 'Meet Tobin Rook in the square',
      seeRegistrar: 'See the Registrar, up by the gate',
      uphill: 'Take the decree up the hill',
      complete: 'Chapter two complete. The meadow is waiting.',
    },

    /** Lancelynx at level 10. One more thing it doesn't explain. */
    lancelynxRefuses: [
      '(Lancelynx begins to glow. For a moment it casts the shadow of something much bigger than a cat.)',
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
        'In which there is no dragon, the Hero delivers a loaf, and a wheel turns.',
        'The road climbs out of the valley. You could still go home. Lancelynx has already started up the hill.',
        'Whatever the creatures voted for, they are waiting for someone to ask.',
      ],
      button: 'Keep walking',
    },
    chapterTwo: {
      title: 'Chapter two: The Unlit Road',
      lines: ['In which the Hero climbs towards the light, and there isn’t any.', 'Early autumn. Tallow is two hours up the mountain, as long as you can see your feet.', 'You can’t see your feet.'],
      button: 'Go on',
    },
    tallow: ['Tallow. A whole town built for making light, and every window is dark.', '(Except one, on the right.)'],
    chapterTwoEnd: {
      title: 'End of chapter two',
      lines: [
        'In which the Hero wins a duel, and nobody feels any better.',
        'Above Tallow the road turns into a meadow, and the mud is full of tracks. Paws, claws, hooves. Hundreds of them.',
        'They all go up. None of them come back.',
        'There are two papers in your bag. One they can’t read. One you won’t.',
      ],
      button: 'Back to Tallow',
    },
  },
};

export type Messages = typeof en;
