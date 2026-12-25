/*
 * Under Odda's mill. The last funny place before the cellar, so it is allowed to be very funny, and it has to stop in time: the draught at
 * the end smells of lamp oil.
 */

export const mill = {
  /** What the Guild has to do with it. */
  gurgle: ['(Every plea in here is a quest, the same as always.)', '(Under the rug, something is gurgling.)'],
  gurglingRug: ['(An ugly rug. It gurgles.)', '(Lancelynx has gone the long way round, and a bit faster than usual.)'],
  padlock: ['(A padlock, by order of the Temple. It’s on the inside of the handle, so whoever locked the door had to climb out of the window.)'],
  odda: {
    key: ['They never asked me if there’s a second key. I’d have told them. Nobody asks.', 'Three channels under the mill, and one river. It can only be in one of them at a time, whatever it tells you.', 'The drain’s right at the back. If you can get there, you can get the water out. Mind the levers. They’re older than I am, and they know it.'],
    waiting: ['Still wet, is it? The drain’s right at the back. The river can only be in one place at a time. That’s the only thing it’s ever been bad at.'],
    dry: ['You’ve pulled the plug. Thirty years I’ve been walking past it, and I never knew where it went.', 'It went under the square, and then it went “clonk” under your Guild. You might want to have a look at that.'],
  },
  arrive: [
    '(Under the mill it’s dark, and it’s loud. There are three channels. The river is running through the first one, as if it were late for something.)',
    '(Every channel has its number on it, and so has every lever. Somebody liked order. Then somebody else let the river in.)',
  ],
  /** Lancelynx doesn't come along. It's the only one here who knows what is at the other end of the drain. */
  catWaits: '(Lancelynx looks at the water, then at the drain, then at nothing in particular. It’ll wait at the door.)',
  tally: [
    '(Notches in the wall, one for each year, to show how high the water came. Somebody has cut them with a claw.)',
    '(Every one is a little higher than the last. Next to the last ten there’s a paw print, and it’s been underlined. This year’s would be above the door.)',
  ],
  narwrench: {
    hello: [
      '(A Narwrench is sitting in front of the drain. It has the hiccups. Whenever it hiccups, all of the water in the mill changes its mind.)',
      '(There’s an old story about somebody who swallowed the sea three times a day and gave it back again. Nobody has ever asked how she felt in between.)',
    ],
    dare: 'It would be very grateful for a distraction.',
    trumpet: {
      label: 'Blow a small trumpet right next to it',
      detail: 'You have one with you',
      lines: ['(You play the only note you know. It isn’t a nice one. The Narwrench goes up, and comes down somewhere else.)', '(Silence. No hiccup. It holds its breath for a while longer, just to be sure.)'],
    },
    boo: { label: 'Say “Boo”', detail: 'A trumpet would be better', lines: ['(“Boo”, you say. It looks at you politely, and hiccups.)'] as readonly string[] },
    beaten: ['(It sits down next to the drain, quite out of breath. Then it listens. Nothing. It listens a bit longer. Still nothing.)', '(It would like to shake your hand. It has only a flipper, and a wrench. You take the flipper.)'],
    later: ['(The Narwrench is sitting next to the drain, breathing very carefully.)'],
  },
  drained: ['(You pull. For a moment nothing happens. Then all of the water in the mill remembers that it has to be somewhere else.)', '(It goes down the drain, under the wall, under the square, a long way off.)'],
  /** Only if nobody has opened it yet. */
  clonk: ['(Somewhere on the other side of the village, something wooden goes “clonk”.)', '(A draught comes up out of the drain. It smells of lamp oil.)'],
};
