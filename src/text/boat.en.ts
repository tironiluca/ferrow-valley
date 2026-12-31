import type { Way } from '../data/slipway.ts';
import { SPECIES } from '../data/creatures.ts';
import type { SpeciesId } from '../core/types.ts';

/*
 * Noa's boat. Everything about it is funny except for one thing, and nobody says what that is: she isn't afraid that the boat won't float.
 * She never says "please", and the Hero never says what they think.
 */

const name = (id: SpeciesId): string => SPECIES[id].name;

export const boat = {
  /** The pile at the Guild. */
  newPlea: ['(There’s a new plea on the pile. This one is damp.)'],
  plea: [
    '(The top one is damp.) SOMETHING IS KNOCKING ON MY WHEEL. IT STARTED WHEN THE MILL DID.',
    'I THINK IT WANTS TO COME IN. Noa, over the bridge, where the boats are. (The last S has been crossed out.)',
  ],
  arrive: ['(A shed, with one foot in the river. Something in the wheel goes: knock.)', '(You knock back. It seems polite.)'],

  noa: {
    hello: [
      'You’re from the Guild! It’s only about the knocking. It’s been going since the mill started.',
      'Don’t mind the boat in there. It isn’t finished.',
    ],
    prompt: 'Nine years I’ve been building it. It’s nearly there.',
    door: { label: 'It’s bigger than the door', detail: 'Somebody has to say it', lines: ['Everybody says that. Usually with a certain pride.', '(She looks at the front of the shed, and then quickly at something else.)'] },
    missing: { label: 'What’s still missing?', detail: 'After nine years', lines: ['Oh, this and that. You can’t rush a boat.'] },
    after: ['Have a look round. The wheel’s on the other side of the shed. Mind your fingers.'],
    waiting: ['It’s louder at night. Or I’m more awake.', '(Knock.)'],
    bolt: ['A bolt? In the wheel? It must have fallen in.', '(You mention that it’s been pushed in, from the inside, and tied with a bow.)', 'They do that. Bolts.'],
    ask: 'Somebody would have to get into the water. I can’t swim. Yes, I know. A boat.',
    somebody: { label: 'Ask somebody who’s with you', detail: 'They may say no' },
    notNow: { label: 'Not now', detail: 'It has knocked for a while', lines: ['It’s not going anywhere. That’s rather the point of a bolt.'] },
    stillAsking: ['It’s still knocking. Is there anybody else you could ask?'],
    turning: ['It’s so quiet. I’d got used to it.', '(In the shed a shaft is turning, all by itself. It isn’t connected to anything yet.)'],
    /** The front of the shed is up. Now she has run out of reasons. */
    light: ['It’s light in here. I’d never noticed the dust.', 'It isn’t finished, though.'],
    between: '(She’s standing between you and the boat.)',
    varnish: { label: 'It’s got nine coats of varnish', detail: 'You have seen the tins', lines: ['The first eight were for the damp.'] },
    pegs: { label: 'There isn’t a single nail in it', detail: 'You have seen the box', lines: ['It’s all pegs. You don’t need nails, for a boat.', '(Across the river, somebody is hammering. She listens until it stops.)'] },
    allRight: { label: 'All right', detail: 'It’s her boat', lines: ['Thank you.', '(She doesn’t move. But she’s looking at the water.)'] },
    question: ['If it’s in the water, it’s finished. And if it’s finished, I have to go and ask.'],
    sawNo: (id: SpeciesId) => `(She looks over at your ${name(id)}. It said no. It’s having a lovely day.)`,
    thinksOfNo: (id: SpeciesId) => `(She’s thinking about the ${name(id)}. It said no, and nothing fell down.)`,
    goOn: ['Go on, then. Before I give it another coat.'],
    ready: ['The winch is on the same board. I’ll stand here, and not look.', '(She’s looking.)'],
  },

  asking: {
    prompt: 'Who are you going to ask?',
    leave: 'Nobody, for now',
    said: 'It has said no',
    tired: 'Asleep on its feet',
    cat: ['(Lancelynx has said no before you’ve finished the question.)'],
    catDoesntCount: ['That’s a cat. That doesn’t count.'],
    no: (id: SpeciesId): readonly string[] => [`(${name(id)} looks at the wheel for a while. Then it sits down, with its back to it.)`, '(That’s a no.)'],
    water: (id: SpeciesId): readonly string[] => [`(${name(id)} looks at the river. Then it looks at you, the way a candle would.)`, '(That’s a no.)'],
    saidNo: '(It has said no.)',
    fine: { label: 'All right', detail: '', lines: ['(It leans against your leg. It hasn’t gone anywhere.)'] },
    push: { label: 'It’s only a small bolt', detail: '', lines: ['(It looks at you. It has still said no.)', '(You say that that’s all right, too. A bit late, but you say it.)'] },
    noaSees: ['It said no.', 'And… that’s it? It says no, and then you just go on standing there?', '(It has started to eat a flower.)'],
    again: ['So does that one, then.', '(It doesn’t seem to bother anybody.)'],
    nobodyLeft: ['(There’s nobody else with you that you could ask. There’s always somebody at the Guild, or in the grass.)'],
    ways: {
      dive: (id) => [`(${name(id)} is in the water before you’ve said “bolt”.)`, '(Bubbles. A knock. It comes up again with the bolt across its mouth, like a stick.)'],
      lift: (id) => [`(${name(id)} puts its back under the wheel, and stands up. Only by the width of a finger.)`, '(That’s all the bolt has been waiting for.)'],
      run: (id) => [`(${name(id)} climbs into the wheel, and starts to run.)`, '(Knock. Knock. Crack. The bolt goes past your ear. It takes a while until anybody can explain to it that it can stop.)'],
      bite: (id) => [`(${name(id)} bites the bolt in half, and chews.)`, '(You can tell that it’s nine years old, and that it has been kept somewhere damp.)'],
      look: (id) => [`(${name(id)} looks at the bolt for a long time. Then it taps it, once, on the left.)`, '(It falls out. Nobody had ever tried the left.)'],
    } satisfies Record<Way, (id: SpeciesId) => readonly string[]> as Record<Way, (id: SpeciesId) => readonly string[]>,
    free: ['(The wheel goes round. Inside the shed, something begins to click.)'],
    noaHears: ['Oh.', 'Well. That’s the knocking gone.'],
  },

  look: {
    wheel: ['(The river is pushing as hard as it can. The wheel moves by the width of a finger, and goes: knock.)', '(There’s a bolt through it, under the water. It’s been pushed in from the shed, and tied with a bow.)'],
    wheelTurns: ['(It’s turning. It has nine years to catch up on.)'],
    front: ['(The whole front of the shed is on hinges. You could get something very big out of there.)', '(The hinges were oiled this week.)'],
    frontUp: ['(The front of the shed is up. The shed looks a bit surprised.)'],
    boat: ['(A boat. You look for what’s missing. You find nine coats of varnish.)', '(It has two seats. One of them is worn. The other one still has its cover on.)'],
    nails: ['(A box of nails. There are four hundred and sixty-eight, and not one of them has been used.)', '(You go back and look at the boat. It’s all wooden pegs. There isn’t a nail in it.)'],
    nailsAgain: ['(A box of nails. It has got lighter.)'],
    mugs: ['(Two mugs. One has a brown ring in it. The other one still has the price on.)'],
    tins: ['(Varnish. Eight empty tins, and one with the brush still in it.)'],
    afloat: ['(It floats. It seems as surprised as everybody else.)'],
    print: (id: SpeciesId) => `(Somebody leaned on the last coat while it was wet. By the shape of it, a ${name(id)}.)`,
    signBoats: ['BOATS. ASK INSIDE.', '(And underneath, in smaller letters: OR JUST LOOK.)'],
    signOpen: ['OPEN.', '(That’s all it says. You can see where she’s rubbed out the opening hours.)'],
    timber: ['(Wood, for the next one. Somebody has already carved a name into it, and somebody else has asked them not to.)'],
    keel: ['(The next boat. So far it’s one long piece of wood, with ideas.)'],
    tableOut: ['(A table, and two chairs that don’t match. Somebody has left half a biscuit for somebody.)'],
    mugsOpen: ['(Eleven mugs. No two are the same, and none of them has the price on any more.)'],
    lantern: ['(A paper lantern. You can see it from the bridge.)'],
  },

  cogs: {
    title: { wall: 'The front of the shed', winch: 'The winch' },
    still: ['(Cogwheels, on a board full of holes. A shaft comes in from the wheel outside, and goes: knock.)'],
    hers: ['(The other half of the board works the winch. It’s her boat. You’d have to ask her.)'],
    away: ['(Noa has gone up to the dam, like everybody else. This can wait until she’s back.)'],
    invitation: { wall: '(The shaft is turning. The rest of the wheels are in a tray, and the label on the board says: FRONT.)', winch: '(The lower half of the board. The labels say WINCH and ROLLERS.)' },
    instructions: 'Press a hole to put a wheel in it. Wheels that touch turn each other, always in opposite directions. Everything with a label has to turn the way its arrow says.',
    tray: (small: number, large: number) => `In the tray: ${small} small, ${large} large`,
    river: 'River',
    goals: { wall: ['Front'], winch: ['Winch', 'Rollers'] },
    clockwise: 'clockwise',
    counter: 'anticlockwise',
    hole: (n: number) => `Hole ${n}`,
    empty: 'empty',
    small: 'small wheel',
    large: 'large wheel',
    turns: (way: string) => `turning ${way}`,
    stands: 'standing still',
    wants: (way: string) => `has to turn ${way}`,
    right: (label: string) => `${label}: right way round.`,
    wrong: (label: string) => `${label}: wrong way round.`,
    waits: (label: string) => `${label}: nothing is turning it.`,
    jammed: 'It’s jammed: one of them would have to turn both ways.',
    undo: 'Undo',
    reset: 'Empty the board',
    confirm: 'Pull the lever',
    leaveBoard: 'Leave (wheels go back in the tray)',
    wallDone: ['(It takes hold. The front of the shed goes up, and it doesn’t make a sound. It’s been oiled every week for nine years.)', '(The boat has never seen the river before. It’s very close.)'],
    winchDone: [
      '(The winch lets go, one hand’s width at a time. The boat rolls out into the light, down the slip, and doesn’t sink.)',
      '(Nobody says anything. It’s a very good boat.)',
      '(When you turn round, Noa is halfway across the bridge. She’s walking the way you walk before you can change your mind.)',
    ],
    done: ['(Cogwheels, going round. You could watch this for hours. Somebody has put a chair here.)'],
  },

  /** In front of the forge. */
  asked: {
    noa: ['I’ve asked her if she’d like to come out in the boat.', 'She said no.', '(She’s waiting for something terrible to happen. A duck goes by.)'],
    hild: '(“I get seasick in the bath”, says Hild. “But I’m free on Thursday. I could bring cake.”)',
    prompt: 'So now I’ve got a shed with nothing in it. What do people do with a shed?',
    builds: { label: 'Build the next one', detail: 'For whoever wants to get across', lines: ['Another one. For somebody else.', '(She’s already measuring you, to see how long an oar has to be.)'] },
    opens: { label: 'Leave the front open', detail: 'For whoever comes past', lines: ['Just… open? So that anybody could walk in?', 'I’ve got two mugs. That’s a start.'] },
    after: (nails: number): readonly string[] => ['Here. I won’t be needing all of these.', `(She counts out ${nails} nails for you, and a vow with a gold edge. Hild is pretending not to count along.)`],
  },
  hild: {
    before: 'Noa? One nail, every Thursday, for nine years. I keep telling her that they’re cheaper by the box.',
    askedOut: ['She’s asked me out in a boat. Me. I get seasick in the bath.', 'So I said no. She said “Oh, good.” I’ve never seen anybody so happy about a no.'],
    /** From then on, instead of what she always says. */
    thursday: 'Nails on the bench. Just not on Thursday: there’s cake.',
  },

  later: {
    builds: ['This one’s for somebody who likes boats. Two people have asked already. I said yes to one of them.'],
    opens: ['Eleven people came in today. One of them wanted to know what it’s for.', 'I said that I don’t know yet. He stayed for tea.'],
    autumn: 'Since the river came up, everybody asks me if I knew. And if there’s room for two of everything.',
    winter: 'Hild comes on Thursdays. She sits in the boat, as long as it’s tied up. With both hands on the edge.',
    spring: 'A Tickadee came by this morning with a twig. It seemed to think that I’d been waiting for it.',
  },
  dam: ['They’ve all asked me if I knew. I didn’t know. I just like boats.'],

  notebook: {
    knocking: 'Something is knocking on a wheel, over the bridge. Since when do wheels get visitors?',
    asking: 'Noa went over the bridge in a hurry. She must have somebody to see.',
    done: 'A boat came out of its shed after nine years. Somebody said no to it, and brought cake.',
  },
};
