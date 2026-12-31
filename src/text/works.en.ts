import { SPECIES } from '../data/creatures.ts';
import type { SpeciesId } from '../core/types.ts';

/*
 * The odd jobs. Somebody has read a plea out loud, and that was the easy part.
 *
 * Nobody here works because they have been told to. The Hero holds something, or fetches something, or stands where they won't be in the way,
 * and the one who asked does the rest. Nobody says "please" either: that has been said.
 */

const name = (id: SpeciesId): string => SPECIES[id].name;

export const works = {
  bench: {
    undo: 'Take it back',
    reset: 'Start again',
    leave: 'Come back later',
    left: ['(It’ll stay the way it is until you’re back. Nobody minds.)'],
  },

  /** What the promise is called, once it is one. */
  goals: {
    wheel: 'It’s Thursday: hold the river still for the old Weirling',
    gate: 'Build the gate something that holds it up at night',
    verse: 'Help Pim find the missing verse',
    roof: 'Go and see about the snow on Tobin’s roof',
  },

  wheel: {
    offer: {
      prompt: 'It’s Thursday. Somebody is standing by the wheel with a toolbox.',
      go: {
        label: 'Hold the river still',
        detail: 'It says when',
        lines: (id: SpeciesId) => [`(You ask who’d like to get wet. ${name(id)} looks at the river, and at the wheel, and at you. Then it goes ahead of you.)`],
      },
      no: { label: 'Not today', detail: 'There’s one every week', lines: ['It’ll wait. It’s good at that. That’s what worries me.'] },
    },
    weirling: ['(The old Weirling is sitting on its toolbox. It points at the wheel, then at the gates, and then at you.)'],
    title: 'Thursday',
    how: [
      'Every gate turns the wheel a little. The paddle with the chalk cross has to stop at nine o’clock, where the hammer is, without going through the river at six. Somebody can lean on the wheel as well, but only once.',
      'Three loose ones. Each of them has to stop at nine once. None that is still loose may go through the river at six.',
      'Two loose ones first. Then the axle: both arrows have to point at nine at the same time. The stone in the middle turns faster than the wheel.',
    ],
    before: [
      ['(The old Weirling draws a chalk cross on one of the paddles. It taps the wheel once. That means stop.)'],
      ['(It walks along the wheel, tapping, and listens. Two more crosses.)', 'I could’ve told it about those two. I’ve been shouting at them for years.'],
      ['(It takes out something small and round, wrapped in a cloth. It’s a bearing. It must have made that itself, a long time ago.)'],
    ],
    after: [
      ['(Two taps. It puts its ear to the wood, and then it looks at you, and nods.)'],
      ['(Odda has come out to hold the lamp. She isn’t shouting at anything.)'],
      ['(It slides the bearing in. One tap. Then it steps back, and wipes its paws, for longer than it has to.)'],
    ],
    gate: (n: number) => `Gate ${n}`,
    turns: (paddles: number, clockwise: boolean) => `${paddles} ${clockwise ? 'clockwise ↻' : 'back ↺'}`,
    lean: (id: SpeciesId) => `${name(id)} leans on it`,
    loose: (hours: readonly number[]) => (hours.length === 1 ? `Loose: the one at ${hours[0]} o’clock.` : `Loose: at ${hours.slice(0, -1).join(', ')} and ${hours.at(-1)} o’clock.`),
    noneLoose: 'Nothing is loose any more.',
    axle: (wheel: number, stone: number) => `Arrow on the wheel: at ${wheel} o’clock. Arrow on the stone: ${stone === 0 ? 'at nine' : `${stone} more, clockwise`}.`,
    fits: 'It fits. One tap.',
    river: '(One tap, and quickly. A loose paddle would go through the river, and it wouldn’t come out again.)',
    breath: (id: SpeciesId) => `(${name(id)} is still getting its breath back.)`,
    done: 'Tap twice',
    end: [
      '(It pulls the last gate up itself. The wheel goes round, and all of you listen.)',
      '(Nothing.)',
      'I thought that was the sound of a mill.',
      '(The old Weirling holds out the hammer to her, with the handle first.)',
      'That’s my hammer.',
      '(She doesn’t take it.)',
      'Would you like to keep it?',
      '(It would.)',
    ],
    later: ['I asked what it wants for it. It wants Sundays. So now it’s got Sundays.', 'I wake up at five because it’s so quiet. I’m not complaining. I’m telling you.'],
  },

  gate: {
    offer: {
      prompt: 'I’ve been telling everybody that it stays open. I’ve only just looked at who’s holding it.',
      go: {
        label: 'Build it a prop',
        detail: 'For the nights, so that it can go home',
        lines: (id: SpeciesId) => ['(You ask the Portcupine if it would mind. It looks up at the gate. Then it shakes its head, very carefully, so that nothing slips.)', `(${name(id)} has already gone to find a rope.)`],
      },
      no: { label: 'Not now', detail: 'It has been eight years', lines: ['We’ll take turns, then. I can do four minutes. I’ve timed it.'] },
    },
    lifter: ['(The Portcupine has come out from behind the wall. One paw is still on the gate. It doesn’t seem to notice.)'],
    title: 'A prop for the nights',
    how: [
      'Half a gate pulls on one end of the beam. Hang weights on the other end. The further out one hangs, the harder it pulls: a 3 on hook 4 pulls 12.',
      'Both halves now, each with hooks of its own, and only one pile of weights between them. A weight can only hang in one place.',
      'The same again, with snow on it. Both halves are heavier, and the thin rope on hook 4 can’t take more than a 2.',
    ],
    before: [
      ['Hild’s lent us her weights. She wants to know what they’re for. I said, for the gate. She said, about time.', '(You put a beam across the wall, next to the hinges. It’s only a beam. It doesn’t get tired.)'],
      ['(The Portcupine takes one paw away. It looks at the paw as if it were somebody else’s.)', 'That’s one half. The other one’s got the big hinge.'],
      ['It’s going to snow tonight. That’s what gates do in winter. They get heavier, and nobody tells you.', '(It shovels some on to the top, to be on the safe side. It knows exactly where it lands.)'],
    ],
    after: [
      ['(It creaks, and stays where it is.)'],
      ['(Both halves hang in the air, and nobody is touching them. Bram walks through, and back, and through.)'],
      ['(It snows. The beam doesn’t say anything about it.)'],
    ],
    half: (wing: number) => ['Left half', 'Right half'][wing]!,
    pulls: (half: string, gate: number, yours: number) => `${half}: the gate pulls ${gate}, you pull ${yours}${gate === yours ? '. Level' : ''}.`,
    weight: (n: number) => `Weight ${n}`,
    lies: 'On the ground',
    hangs: (half: string, hook: number) => `${half}, ${hook}`,
    held: 'In your hands',
    hook: (half: string, hook: number, weight?: number) => `${half}, hook ${hook}: ${weight ? `weight ${weight}` : 'empty'}`,
    empty: '(There’s nothing on that hook. Pick up a weight first.)',
    thin: '(The rope makes a small, high noise. You take the weight off again.)',
    holds: 'It holds.',
    done: 'Let go',
    end: [
      '(The Portcupine lets go with one paw. Then with the other one. It stands there, and doesn’t know what to do with them.)',
      'You can go home now. If you like. It holds by itself.',
      '(It goes home. It takes the long way round, and looks at everything.)',
      'Eight years. I don’t even know where that is, home. I never asked.',
    ],
    /** The beam, next to the gate. */
    look: ['A beam, with two weights on one end of it. The gate hangs on the other end.', '(There’s a paw print carved into the post. Bram has carved GOOD MORNING next to it, in case that’s what it says.)'],
    later: ['It doesn’t have to come any more. I told it so. This morning at six, there it was.', 'We said good morning. Then we both leaned on the wall for a while. It’s a good wall.'],
  },

  verse: {
    offer: {
      prompt: 'It’s written it all down for me, out there in the snow. I just can’t tell what comes after what.',
      go: {
        label: 'Read the snow',
        detail: 'It’s all in the tracks',
        lines: (id: SpeciesId) => [`(You ask the Thatchling if you may. It steps aside, backwards, in its own footprints. ${name(id)} walks all the way round, so as not to spoil anything.)`],
      },
      no: { label: 'Later', detail: 'It’ll keep, in this cold', lines: ['All right. We’ll hum until then. We’ve got lots of verse one.'] },
    },
    singer: ['(The Thatchling is standing at the edge of a field of tracks. It looks at them, and then at you, and then at them.)'],
    title: 'Verse three',
    how: [
      'Somebody has walked the tune: up where it goes up, and down where it goes down. In verse one, every track begins at the height where the last one stopped. Put verse two together the same way.',
      'Verse three, and the rule is still the same. There’s a drawing next to every track. You start at 3, and the last one has to stop at 4.',
    ],
    before: [
      ['(Verse one is still whole. You walk along next to it and hum, and the tune goes up exactly where the paws do.)', 'And that’s verse two! Only, I went to have a closer look at it. With my boots on.'],
      ['(The Thatchling has been watching you. Now it runs off, and walks six new tracks, one after the other, all over the place. It’s out of breath at the end.)', 'That isn’t one of mine. I never wrote that.'],
    ],
    after: [
      ['That’s it! That’s the bit with the tide! It’s got it down to the last note.', '(The Thatchling sings it, to check. It’s a little flat. So is the original.)'],
      ['(A wheel. A box with a slot in it. A lamp, a hill, a table with a lot of legs under it. And somebody small, in a helmet that’s much too big.)', '(After the last track, the snow has been swept flat. There’d be room there for one more.)'],
    ],
    start: (height: number) => `You start at ${height}.`,
    now: (height: number) => `The last one stopped at ${height}.`,
    track: (n: number) => `Track ${n}`,
    walks: (from: number, to: number) => `${from} → ${to}`,
    drawn: { wheel: 'A wheel', lamp: 'A lamp', box: 'A box', hill: 'A hill', table: 'A table', helmet: 'A helmet' },
    used: (n: number) => `(Track ${n} is already in there. You can only walk it once.)`,
    jumps: (from: number, at: number) => `(That one begins at ${from}, and you’re at ${at}. Nobody sings like that. Pim tries.)`,
    stuck: 'Nothing goes on from here, and there are tracks left over. Take one back.',
    whole: 'It goes on all the way to the end.',
    example: 'Verse one',
    done: 'Hum it',
    end: [
      '(You look around for the last one. The Thatchling shakes its head, and draws a box around the empty place. It takes a lot of trouble over the corners.)',
      'It’s left the end out. Why has it left the end out?',
      '(The Thatchling looks at you. Then Pim looks at you as well.)',
      'Oh. It hasn’t been yet.',
    ],
    /** On the dam, once somebody has asked. */
    hums: ['(The Thatchling has stopped humming. It’s looking at the Oxbough, and its lips are moving. It’s counting syllables.)'],
    later: ['There’s a wheel in it, and a lamp, and somebody with a pan on their head. And then there’s a box.', 'I always write the end first. That’s why mine never fit.'],
  },

  roof: {
    offer: {
      prompt: 'There’s snow on the roof. There’s rather a lot of snow on the roof. What do I tell them?',
      go: {
        label: 'Nothing',
        detail: 'You sit down, and I’ll go up',
        lines: (id: SpeciesId) => ['Nothing?', '(He sits down on the chair, and holds on to it with both hands.)', 'For how long?', `(You ask who’s coming. Two of them are on the ladder before you’ve finished. ${name(id)} holds it.)`],
      },
      no: { label: 'Not today', detail: 'It’s only snow', lines: ['Good. Then I’ll go on thinking about it.', '(There’s a list in his hand. It has eleven orders on it. He hasn’t said a single one.)'] },
    },
    title: 'Nobody says go',
    how: [
      'Choose where you shovel. Then you can see where everybody else would go. The Gableback goes where there’s the most snow, and clears 2. The Weirling goes where there’s the least, and clears 1. So do you.',
      'Two more, and both clear 1. The Thatchling goes to the first part where nobody is. The Potmole goes wherever you are. There’s room for two on every part, and you count.',
      'The Doughmouse has come up as well. It goes where somebody is on their own, and clears 1. Everything else is as it was. There’s only more of it.',
    ],
    before: [
      ['(The Gableback and the Weirling are up there already. They look at you, and then at each other. Nobody says anything.)'],
      ['(Two more come up the ladder. Nobody called them.)'],
      ['(It’s snowing harder now. The Doughmouse comes up last. It has brought a very small shovel.)'],
    ],
    after: [
      ['(Down below, somebody counts to ten. And then to ten again.)'],
      ['I didn’t say anything!', '(He’s calling it up the ladder. He sounds surprised.)'],
      ['(The roof is bare, and steams a little. All of you stay up there for a bit. You can see the whole of Tallow from here.)'],
    ],
    part: (n: number, snow: number, there: string) => `Part ${n}: snow ${snow}. ${there}`,
    you: 'You',
    who: (names: readonly string[]) => names.join(', '),
    nobody: 'Nobody',
    waits: (id: SpeciesId) => `${name(id)} waits`,
    round: (now: number, all: number) => `Turn ${now} of ${all}.`,
    falls: (part: number) => `After that, 1 more falls on part ${part}.`,
    stops: 'After that, it’s dark.',
    holds: (most: number) => `No part can take more than ${most}.`,
    shovel: 'Shovel',
    shovelDetail: 'And see what the others do',
    clear: 'All clear.',
    cracks: (part: number) => `(Part ${part} creaks. That’s too much for it. Everybody gets off the roof, and nobody is cross. Take something back, or start again.)`,
    dark: '(It’s dark, and there’s still snow up there. Somebody has made tea. Take something back, or start again.)',
    over: '(Nobody shovels in the dark.)',
    done: 'Climb down',
    end: [
      '(Tobin is still sitting on the chair. He’s quite pale.)',
      'I didn’t say anything. The whole time.',
      'They look at each other. Did you know that? They look at each other, and then they just go.',
      'I’d like to ask them how they do it. I don’t know how you begin.',
      '(The Gableback puts something down next to him. It’s a chair. It’s a bit crooked, and it’s new.)',
    ],
    later: ['There are six chairs now. Nobody told them how many. They counted.', 'I’ve still got the list. I’m using the back of it for drawing.'],
  },

  /** West of the High Meadow. Nobody up here says what any of it was for: they are waiting to see whether you will wonder. */
  path: {
    sign: ['A SLAB FOR YOU. A SLAB FOR ME. ONE TO SIT DOWN. THEN YOU AGAIN.', '(Below that, three pictures: a hand, a hoof and a cup. An arrow goes from the cup back to the hand.)'],
    signDone: ['A SLAB FOR YOU. A SLAB FOR ME. ONE TO SIT DOWN. THEN YOU AGAIN.', '(None of the slabs moves any more. They only wanted somebody to do it properly, once.)'],
    signs: { hand: 'a hand', hoof: 'a hoof', cup: 'a cup' },
    fell: ['(The slab tips. It’s very polite about it, and waits until you have both feet on it.)', '(The river puts you down where you came in. You’re wet, and nothing else.)'],
    start: (sign: string) => `(You began with ${sign}. Somebody else begins with that one.)`,
    again: (last: string, next: string) => `(First ${last}, and then ${next}. That isn’t how it goes.)`,
    stone: [
      '(A stone with a six on it. In front of it there’s a wooden axle, as thick as your arm, and nothing on it.)',
      '(Under the axle, where it’s dry, there’s half a sheet of paper. Somebody has put a stone on it, and come back later to put it straight.)',
      '(It’s covered in lines, and they all stop at the torn edge. In the middle there’s a large round mark. Something was leaning on it.)',
    ],
    stoneLater: ['(A stone with a six on it, and an axle with nothing on it. It’s the end of the path. It used to be the middle.)'],
    looseWheel: ['(You look behind the hub. There’s a round mark on this side, too, and in the middle of it the other half of the sheet.)'],
    /** What the Tollwether does about it. */
    goAndLook: ['(The Tollwether points at its eyes. Then it points at the far end of the meadow, where the old path begins.)', '(Lancelynx reads it out: go and look first.)', '(It adds that this isn’t an order. They don’t do those up here.)'],
    looking: ['(The Tollwether looks past you, at the old path. It’s good at waiting. That’s what the whole meadow is for.)'],
    waits: 'It looks at you, to see whether you’re going.',
    go: { label: 'I’ll have a look', detail: 'It’s only a path' },
    half: ['(You show it your half of the sheet. It turns it round, and looks at the torn edge for longer than at the rest.)', '(It gives it back. Lancelynx says that it says: that’s half.)'],
    showIt: [
      '(You hold out the page. It doesn’t take it. It reads it where it is, right down to the bottom.)',
      '(Then it puts its own hoof next to the one on the paper. It’s a good deal smaller.)',
      '(It folds the page up, and puts it away in its wool, where it’s warm. You ask what it’s a page of.)',
      '(Lancelynx says that it didn’t say.)',
    ],
    goals: {
      look: 'Go and see what’s at the end of the old path, west of the High Meadow',
      half: 'Half a sheet, with a round mark on it. What was leaning on it?',
      show: 'Show the page to the old ram',
    },
  },

  page: {
    title: 'Twelve pieces',
    how: ['Every piece is where it belongs, but most of them are the wrong way round. Press one to turn it. The lines have to go on from piece to piece, and nothing goes on past the edge.'],
    before: [['(You put the two halves next to each other. A mouse has been at them. It took its time, and it was very tidy.)']],
    after: [
      [
        '(PAGE ONE OF ELEVEN. TO MEND THE. And then there’s a hole, with small teeth marks round it.)',
        '(FIRST TELL EVERYBODY. THEN ONE PAGE FOR EACH OF TEN. THEN COME BACK UP, AND PUT THEM TOGETHER.)',
        '(Under it there are two prints in the ink, side by side. One is a hand. The other one is a hoof, and it only just fits on the page.)',
      ],
    ],
    piece: (n: number, [top, right, bottom, left]: readonly number[]) => `Piece ${n}: lines at the top ${top}, right ${right}, bottom ${bottom}, left ${left}`,
    breaks: (n: number) => (n === 1 ? 'There is one place where the lines don’t go on.' : `There are ${n} places where the lines don’t go on.`),
    whole: 'All the lines go on.',
    done: 'Read it',
    end: ['(You fold it up. Somebody ought to see this. Somebody with a slate.)'],
  },

  /** On the dam. Nobody is in the mood for jokes, and nobody has to be told what to do. */
  pages: {
    tollwether: ['(The Tollwether is standing guard over eleven sheets of paper, so that none of them blows away.)'],
    waits: ['(The Oxbough is looking over its shoulder. So is everybody else. The Tollwether is taking something out of its wool.)'],
    unfold: [
      '(The Tollwether unfolds page one, and puts it down in the snow. It taps the last line with its hoof. PUT THEM TOGETHER.)',
      '(The ten from the stairs look at each other. Then they start going through their pockets.)',
      '(Eleven pages, side by side. The last time they lay like that, the ink was still wet.)',
      '(It isn’t ten labours. It never was. It’s one wall.)',
    ],
    goals: {
      pages: 'The Tollwether has taken something out of its wool',
      spillways: 'Page two: the water has to go somewhere else first',
      crack: 'Page seven: shut the crack before it gets dark',
    },
  },

  spillways: {
    offer: {
      prompt: 'Page two. Before anybody can stand down there, the water has to go somewhere else.',
      go: { label: 'Turn the boards', detail: 'Page two of eleven' },
      no: { label: 'Not yet', detail: 'One more breath' },
    },
    title: 'Page two: the water',
    how: [
      'The water comes in at the top. At every post there’s a board that sends it left or right: press it to turn it. Keep the places dry where people are going to stand. No channel can take more than it says.',
      'The same again, where the wall is wider. One of the places down there is where the Oxbough stands. It has only ever been wet, so it won’t complain. The people have to be dry. The hooves could be, too.',
    ],
    before: [
      ['“One night, if everybody comes.” He wrote that. It’s right here at the top.', '(Adela Ferrow is holding page two by the edges, as if it were hot.)', 'And then he didn’t ask anybody.'],
      ['(You move along to where the wall is wider. Somebody is in the way. It has been in the way for a hundred years.)', 'I measured that water every morning. I never once wrote down who was standing in it.'],
    ],
    after: [
      ['(The boards groan, and turn. For the first time in a hundred years there’s ground in front of the wall.)'],
      ['(People climb down, one after the other, and put their lanterns on the stones.)'],
    ],
    dry: ['(The Oxbough looks down. It lifts one hoof, the left one at the back, and puts it down again on dry ground. It leaves it there.)'],
    wet: ['(The Oxbough is still standing in the water. It doesn’t mention it.)'],
    post: (n: number, right: boolean) => `Board ${n}: sends the water to the ${right ? 'right' : 'left'}`,
    below: 'Below, from left to right:',
    channel: (water: number, most: number) => `channel ${water} of ${most}${water > most ? ', too much' : ''}`,
    crew: (water: number) => (water === 0 ? 'people, dry' : `people, ${water} too much`),
    hooves: (water: number): string => (water === 0 ? 'hooves, dry' : 'hooves, still wet'),
    done: 'Leave it like that',
    end: ['(It’s quieter without the water. You can hear the wall now. It sounds like somebody breathing.)'],
  },

  crack: {
    offer: {
      prompt: 'Page seven is a drawing of a branch. I always thought it was a branch.',
      go: { label: 'Shut the crack', detail: 'Page seven of eleven' },
      no: { label: 'Not yet', detail: 'One more breath' },
    },
    title: 'Page seven: the crack',
    how: [
      'The stones that have come down off the hill fit into it, if you turn them. Press a stone to pick it up, and press it again to turn it. The corner with the dot goes where you press in the crack.',
      'This one is deeper. There’s a gap at the top that is taken: leave that one alone.',
    ],
    before: [
      ['(Somebody holds the page up next to the wall. It isn’t a branch.)'],
      ['(This one goes all the way through. Adela Ferrow puts in her hand, to see how deep it is. She takes it out again without the glove.)', 'Leave it. It’s the first thing that I have ever put in there.'],
    ],
    after: [
      ['(The Gableback knocks on the last stone, and listens. Then it goes on to the next crack. It doesn’t say anything, and nobody has to ask what that means.)'],
      ['(The last stone goes in. For as long as it takes to breathe out, the whole hill is quiet.)'],
    ],
    stone: (n: number) => `Stone ${n}`,
    pile: 'On the pile',
    held: 'Press again to turn it',
    laid: 'In the wall',
    gap: (row: number, column: number, stone?: number) => `Row ${row}, column ${column}: ${stone ? `stone ${stone}` : 'a gap'}`,
    empty: '(Your hands are empty. Pick up a stone first.)',
    wont: '(It doesn’t fit there. Turn it, or try another gap.)',
    inTheWall: (n: number) => `(Stone ${n} is in the wall already. Press it there to take it out.)`,
    left: (n: number) => (n === 0 ? 'No gaps left.' : n === 1 ? '1 gap left.' : `${n} gaps left.`),
    glove: 'One is taken. There’s a glove in it.',
    done: 'Step back',
    end: ['(It isn’t mended. But now it’s something that can be.)', 'The other pages only say what to do with your hands. That will take all night.', '(The sun is very low. Somebody has begun to light the lanterns.)'],
  },
};
