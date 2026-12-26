import type { Shade } from '../data/shades.ts';

/*
 * Chapter seven. The mock-epic voice goes down as far as the landing, and then it stops, because nobody down there is impressed. The people
 * may be funny: they have had three thousand years to get used to it. The five who are waiting never are, and nobody makes a joke about them.
 */

export const below = {
  card: {
    title: 'Chapter seven: The Way Down',
    lines: ['Every epic has one. The Hero goes down to the underworld, and comes back with something.', 'You have saved a whole valley, and nobody had noticed that yours was missing.', 'You aren’t going to fetch anything. You’re only bringing something.'],
    button: 'Down',
  },
  end: {
    title: 'End of chapter seven',
    lines: ['In which nobody is brought back, and everybody gets an answer.', 'The path south of the village has stayed. People go down there on Sundays, as far as the river, and sit for a while.', 'They aren’t alone. Somebody with three heads has been seen lying in the sun.'],
    button: 'Go home',
  },

  goals: {
    askJosper: 'Josper has something left over. He’s at the Guild',
    south: 'There’s a path south of the village now',
    askSharon: 'One river, one boat. Ask the ferrywoman',
    board: 'Down. It’s free',
    answers: (left: number) => `Five answers, and no names on them. ${left} to go`,
    gate: 'All five are waiting at the gate. So is the dog',
    climb: 'Up the stairs, and no looking back',
    tellJosper: 'Josper has only just put the kettle on. For the ninth time',
    tellOxbough: 'Somebody asleep on the Commons ought to know',
  },

  // ---------------------------------------------------------------- at the Guild

  josper: {
    hello: [
      'I’ve answered all of them. The whole pile. It took me until spring, and my spelling is dreadful.',
      'These five are left over. I know what to say to them. That’s not it.',
      'I put them on the shelf when I was about your age. Whoever asked isn’t here any more.',
    ],
    prompt: '(Five answers, folded very small. None of them says who it’s for.)',
    take: { label: 'I’ll take them down there', detail: 'Every epic has one of these', lines: ['That’s what I said, once. I got as far as the landing.', 'It’s very quiet there. I listened to it for a while. Then I went home, and never told anybody.'] },
    quest: { label: 'Is this a quest?', detail: 'It feels like one', lines: ['I’ve checked. It isn’t. There’s no dragon in it and no treasure, and it won’t rhyme.', 'It’s only that somebody ought to.'] },
    after: ['South of the village, where the path stops. It’ll go on a bit, if it’s you.', 'And don’t look back on the way up. I don’t know why. It’s in all the books.'],
    waiting: ['Did it go on? The path?', 'I’ll put the kettle on. It keeps me from looking at the door.'],
    back: ['There you are. I’ve only just put the kettle on.', '(There are nine cold cups on the desk.)', '(You tell him about the roof, the light, the wheel and the wall. He nods at each of them.)'],
    asks: '(He doesn’t ask about the fifth. He looks at the shelf.)',
    move: {
      label: '“Knight to f7.”',
      detail: 'It has had 31 years to think',
      lines: ['(He takes a board from the shelf. It’s dusty. It has been set up all along.)', '(He moves the knight. He looks at it for a very long time.)', 'That’s checkmate.', '(It takes you a moment to see that he’s laughing.)', 'Thirty-one years! It let me sit here for thirty-one years, thinking that I was winning!'],
    },
    rematch: ['I’ll want a rematch.', '(He sets up all the pieces again, one by one, for two.)', 'There’s no hurry.', 'Go and tell the big one in the field. It’ll want to know.'],
    later: ['I’ve thought of an opening. I’ve got time to think of another one.'],
  },

  // ---------------------------------------------------------------- on the shore

  landing: {
    arrive: ['(The path goes on for exactly as long as you do.)', '(Then there’s a river. It doesn’t make a sound. Josper must have stood about here.)'],
    cat: '(Lancelynx has stopped at the last house. It isn’t afraid. It sits down with its back to the path, like somebody who knows where it goes.)',
    sign: ['FERRY. EVERY DAY, WHETHER YOU LIKE IT OR NOT.', 'DOWN: FREE. UP: ASK.', 'NO CATS.'],
    styx: '(You put a finger in. It’s the Styx. The finger is now invulnerable, and extremely cold.)',
    boat: '(A boat. It’s made of nails, with a bit of boat in between. It would be rude to get in without asking.)',
    sharon: {
      hello: [
        '(You clear your throat, and ask if this is Charon.)',
        'Sharon. It’s a spelling mistake. It’s been a spelling mistake for three thousand years, and by now it’s on all the vases.',
        '(She’s hammering a nail into the boat. Most of the boat is nails.)',
        'That? That’s for the end of the world. There’s a raven who keeps coming by to ask. I say next week, and it writes that down.',
      ],
      prompt: 'So. Down?',
      down: { label: 'Down', detail: 'Like Odysseus, only by daylight', lines: ['Down’s free. It’s coming back that costs.', '(You ask how much.)', 'No idea. Nobody’s ever come back to ask.'] },
      many: { label: 'Do many people go?', detail: 'You’re only making conversation', lines: ['All of them, in the end. You’re the first this year who’s asked about the way back.'] },
      after: ['One more thing: no cats. They’ve got nine lives each, and they want a window seat for every one of them.', '(You look round, in case a cat has heard that. There’s nobody there. That’s how you can tell.)'],
      again: ['Mind the nails.'],
      back: ['You’re back.', '(She puts the hammer down. She turns the price list over. There’s nothing on the back.)', 'Never needed one. Get in, get out, whatever you like. But don’t tell the heroes.'],
      later: ['There are STAIRS?', '(She hits the same nail for a while. It’s already in.)'],
    },
  },

  // ---------------------------------------------------------------- the meadow

  asphodel: {
    arrive: [
      '(It’s a meadow. It’s evening, and has been for a while.)',
      '(Whoever was a hero goes left, and whoever was a villain goes right. This is for everybody else. It’s very large.)',
      '(Your team has stayed on the landing. Nobody said a word. They’ve all got somebody down here.)',
    ],
    table: ['(A board, and a game that’s four moves from the end. One of the two chairs is empty.)'],
  },
  founder: {
    hello: [
      '“Only until we mend it”, I said. I was going to fetch a hammer.',
      'It was a cold. An ordinary cold. There are people down here who were turned into constellations.',
      'So I’m holding this end. It’s only fair. It doesn’t know that there isn’t any wall, and I haven’t had the heart to tell it.',
    ],
    after: ['It’s let go. Did you see? I’ve still got my end. How do you stop?', '(You take it. It doesn’t weigh anything.)', 'Is there still one of us up there? Tell her it was never her turn.'],
    later: ['I keep thinking that I’ve left something somewhere.', 'It’s nice. I’d recommend it.'],
  },

  answers: {
    prompt: 'One of the five might be for this one.',
    keep: { label: 'Put them away again', detail: 'None of them looks right', lines: ['(It isn’t disappointed. It has got out of the habit.)'] },
    /** What Josper has written, and what somebody does who hears it by mistake. */
    says: {
      roofer: { label: '“Not a drop since.”', detail: 'And a drawing of a bucket. It’s empty', wrong: '(It looks up, to be polite. It wasn’t about anything up there.)' },
      candle: { label: '“Yes. Every night.”', detail: '“Until she stopped needing it.”', wrong: '(It listens to the end. It seems glad for whoever that is.)' },
      wheel: { label: '“It’s still turning.”', detail: '“Yours does it now.”', wrong: '(It has a look round for whatever is turning. It isn’t anything that it knows.)' },
      player: { label: '“Your turn.”', detail: 'That’s all. It took him a week', wrong: '(It looks at you. You look at it. Nobody moves.)' },
      ox: { label: '“It’s lying down.”', detail: 'Underlined twice', wrong: '(It looks at its feet, and then at yours. Nobody is lying down.)' },
    } satisfies Record<Shade, { label: string; detail: string; wrong: string }> as Record<Shade, { label: string; detail: string; wrong: string }>,
    goes: ['(When you look up, it has gone on ahead. It has somewhere to be now.)'],
    waits: ['(It’s standing at the gate with the others. It looks like somebody who has remembered what they came in for.)'],
  },
  shades: {
    roofer: {
      acts: ['(A Thatchling, so pale that you can see the hill through it. It has picked the highest place there is.)', '(It keeps holding out a paw, to feel if it’s raining. It never rains down here.)'],
      right: ['(You read it out: not a drop since.)', '(It had put a roof on in a great hurry, the evening before it left. It never found out.)', '(The Thatchling turns its paw over. Then it puts it away, like something that you won’t be needing again.)'],
    },
    candle: {
      acts: ['(A Wickit. Its flame is out. It’s standing on tiptoe, a little to one side, the way you stand next to somebody’s bed.)', '(It’s listening for whether somebody is asleep yet.)'],
      right: ['(You read it out: yes. Every night, until she stopped needing it.)', '(You tell it that Nell sells candles now. It isn’t in the answer, but it seems important.)', '(For a moment it’s so proud that it nearly burns.)'],
    },
    wheel: {
      acts: ['(A Weirling, older than any that you’ve ever seen. It’s walking in a circle, and leaning on something that isn’t there.)', '(Every few steps it stops, and listens.)'],
      right: ['(You read it out: it’s still turning. Yours does it now.)', '(Its little one has grey whiskers these days. It stops every few steps, and listens in exactly the same way. You show it how.)', '(It stops walking. It’s the first time that you’ve seen anybody sit down here.)'],
    },
    player: {
      acts: ['(A Tickadee is sitting in front of a board game. It’s looking past you, at the other chair.)', '(It isn’t impatient. It’s only been waiting for thirty-one years.)'],
      right: ['(You read it out: your turn.)', '(It has had a long time to think about this. It hops across the board, and pushes one piece to another square.)', '(Then it looks at you, very innocently. You’d better remember that one for Josper: knight to f7.)'],
    },
    ox: {
      acts: ['(Something very large is leaning against a wall. There isn’t any wall.)', '(You know that back. You’ve seen it for a whole night. But that one is asleep in a field, and this one never got the news.)'],
      right: [
        '(You read it out: it’s lying down.)',
        '(It takes a while. Whoever is that big hears slowly.)',
        '(Then it stops pushing. For the first time in a hundred years, it stops pushing. Nothing falls over.)',
        '(An oxbow is only half of a yoke. There were always two of them. And nobody up there ever asked where the other one was.)',
      ],
    },
  } satisfies Record<Shade, { acts: readonly string[]; right: readonly string[] }> as Record<Shade, { acts: readonly string[]; right: readonly string[] }>,

  gate: {
    counts: ['(A dog with three heads is lying in front of the gate. It counts you. All three of them count you, and they get three different numbers.)'],
    missing: (left: number) => `(Then it looks past you, over the meadow. It doesn’t open for one or two. ${left === 1 ? 'Somebody is' : `${left} of them are`} still missing.)`,
    all: ['(All five are here. The dog looks at them. Then it looks at you, and at you, and at you.)', '(It’s supposed to let nobody out. This is the first time that anybody has wanted to go in.)'],
    heads: [
      {
        prompt: '(The head on the left is looking at your bag, and swallows.)',
        right: ['(You promise it dinner. Every day, at six. It forgets what it was guarding.)'],
      },
      {
        prompt: '(The head on the right has been on watch since before there were mornings. One of its eyes closes, and opens again at once, very embarrassed.)',
        right: ['(You promise it a night off. It’s asleep before you’ve finished, and a third of the dog is asleep with it.)'],
      },
      {
        prompt: '(The one in the middle isn’t hungry, and it isn’t tired. It’s looking at the other two.)',
        right: ['(You promise it that you’ll be back, and not only for the usual reason. The tail belongs to all three of them. It hits the gate like a gong.)'],
      },
    ],
    wrong: ['(That would have been right for one of the others. They discuss it, all three at once. Then they begin again.)'],
    opens: [
      '(The gate opens. Nobody has ever heard it do that. It squeaks.)',
      '(They go in, one after the other. The last of them is much too big for the gate. Nobody mentions it, and so it fits.)',
      '(Right at the end, somebody in an old coat turns round, waves, and runs to catch up.)',
      '(Behind it, on the other side, there are stairs. They only go up. They’re for you.)',
    ],
    later: ['(One head is asleep, and one is thinking about dinner. The one in the middle wags all of it.)'],
  },

  // ---------------------------------------------------------------- the hill

  hill: {
    arrive: ['(A hill, two boulders, and two puddles between you and the top. They’re deeper than you are.)', '(If you change your mind: the round arrow takes you one step back, and the boulders with you. Sid never had one of those.)'],
    back: 'One step back',
    second: ['(That wasn’t the top. It never is.)'],
    done: { hillClimbed: ['(The top! You put a foot on it, to be sure.)', '(From down below, somebody shouts: “Nearly there!”)'], topReached: ['(So this is the top. There’s nothing above you except whatever they’ve got here instead of a sky.)'] },
    sid: {
      hello: ['Nearly there!', '(Sid has been nearly there since the Bronze Age.)', 'It always rolls back. People think I mind. But it’s a nice hill, and I get to walk down on my own.', 'Go on, have a try. Down here anybody can push. It’s more or less the only sport we’ve got.'],
      stayed: ['It stayed up there? By itself?', '(He looks up at it for a long time.)', 'Well. And what am I supposed to do now?'],
      later: ['I’ve had a look around. There’s another hill behind it.', 'Thank goodness.'],
    },
  },

  // ---------------------------------------------------------------- the loom

  loom: {
    arrive: ['(A loom as high as the evening. Three cloths have been begun on it, and not one of them is finished.)'],
    done: {
      firstWeave: ['(The last bead. The cloth pulls itself straight, and it’s a picture: a small house by a river, with somebody very round in front of it.)'],
      secondWeave: ['(This one is a road, and somebody walking along it. They’ve got a pan on their head.)'],
      loomWoven: ['(The last one is the biggest. It’s a field. There’s something lying in it, and it looks extremely comfortable.)', '(Down in the corner, somebody has already begun the next one.)'],
    },
    clotilde: {
      hello: ['I’m Clotilde. I spin. That’s Laura, she measures. And that’s Attie. You’ll like Attie. Nobody does at first.', 'One thread. Over every square, but only once, and past the beads in the right order. It isn’t difficult. It’s just a whole life.', 'If it goes wrong, walk back along it, and it comes undone. We don’t tell everybody that.'],
      later: ['It’s got a wobble in the middle. All the good ones do.'],
    },
    laura: {
      hello: ['I only have to look at people, and I know how long.', '(She looks at you. She smiles. That’s much worse.)', 'Oh, don’t worry. It’s longer than the ballad.'],
      later: ['I’ve measured it. It’s exactly as long as it is.'],
    },
    attie: {
      hello: ['(She’s holding a pair of scissors the size of a heron.)', 'People always go quiet when I come in. And I’m the one who ties the knots.'],
      later: ['I haven’t cut it. I only wanted to hold it for a bit.'],
    },
  },

  // ---------------------------------------------------------------- the river that forgets

  lethe: {
    arrive: ['(Lethe. Whoever drinks from it forgets everything. Whoever only wants to cross it forgets which way they were going.)', '(There’s somebody on the other side who looks like you. When you go up, they go right. They seem very sure about it.)'],
    second: ['(And here the river has holes in it. Your side hasn’t. You’ll have to look where somebody else is going.)'],
    done: { letheCrossed: ['(You both stop at the same moment. The other one frowns, and nearly remembers.)'], riverCrossed: ['(The other one looks at its hands, and then at yours. It has remembered. It bows, and lets you go first.)'] },
  },

  // ---------------------------------------------------------------- the stairs

  stairs: {
    arrive: ['(Stairs. Every step is there exactly once. As soon as you’re off it, it’s gone.)', '(There are candles on some of them. The door at the top wants to see all of them lit. And you know the rule: no looking back.)'],
    second: ['(More stairs. Behind you there’s nothing left at all.)', '(All the same, somebody is coming up them. They’re very light footsteps. You don’t look round.)'],
    door: (dark: number) => `(The door doesn’t open. ${dark === 1 ? 'One candle is' : `${dark} candles are`} still dark.)`,
    stranded: ['(There’s nowhere to go from here. You sit down on the last step that there is, and close your eyes.)', '(When you open them, you’re at the bottom, and all the steps are back. It’s that kind of staircase.)'],
    strandedAgain: '(And once more from the bottom. The candles don’t hold it against you.)',
    done: { firstFlight: ['(All of them are burning. The door opens by itself, the way doors do in epics.)'], upAgain: ['(The last candle. In front of you is the back of a shelf. You know that shelf. It’s the empty one.)', '(Behind you, the footsteps have stopped.)'] },
    prompt: 'You’re at the top. You’re allowed to look now. Probably.',
    look: { label: 'Look round', detail: 'Orpheus would have given a lot for this', lines: ['(You look round.)'] },
    wait: { label: 'Wait a little longer', detail: 'Better safe than Orpheus', lines: ['(You wait. Behind you, somebody yawns.)', '(You look round.)'] },
    cat: [
      '(It’s Lancelynx.)',
      '(It must have been on the boat. It had a window seat. It has been behind you the whole time, up steps that weren’t there any more, and it doesn’t see what’s so special about that.)',
      '(Somebody else went down to that landing once. He turned round, and nobody was there. It wasn’t going to let that happen twice.)',
      '(It walks past you, squeezes in behind the shelf, and pretends that it has only just got here.)',
    ],
  },

  // ---------------------------------------------------------------- and up again

  oxbough: [
    '(It’s asleep. You sit down next to its ear, and tell it that the other one is lying down as well.)',
    '(Nothing happens, for about as long as it takes a field to think.)',
    '(Then it moves over, without waking up. Half of the field is free now. It’s exactly the right size.)',
  ],
  oxboughLater: ['(It’s asleep, on its half of the field. Nobody walks across the other half. Nobody has told them not to.)'],
  adela: ['(You tell Adela what the first Ferrow said: it was never her turn.)', '(She looks out over the field for a while.)', 'I know. I just hadn’t heard it from anybody.'],
};
