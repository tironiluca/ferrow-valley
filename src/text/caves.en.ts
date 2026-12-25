/*
 * What is under the mountain. Echo only ever says the end of what you have said, so every answer in here has to be hidden at the end of a
 * sentence that makes sense without her. That is a lot of fun to write, and a warning to everybody who translates it.
 */

export const caves = {
  echo: {
    arrive: [
      '(The road goes into the mountain. You say “Hello?”, because that’s what one says to a mountain.)',
      '(“Hello?”, says the mountain. It sounds exactly as unsure as you do.)',
      '(On the right there’s daylight, behind a heap of rocks that used to be the ceiling. Somebody must have said something louder.)',
    ],
    prompt: 'The mighty Hero clears the throat. So does the cave.',
    /** The last one is about the pool, and the second one about the glass. Nobody has to notice. */
    calls: [
      {
        label: 'Is there anybody here?',
        detail: 'Politely',
        lines: ['… body here?', '(There’s an old story about somebody who could only ever say the end of what others had said. It’s a sad one. She has never been able to tell it herself.)'],
      },
      { label: 'You can’t be in two places at once!', detail: 'With conviction', lines: ['… be in two places at once!', '(It sounds like an order.)'] },
      { label: 'Nobody beats me except me!', detail: 'Boasting', lines: ['… except me!', '(You laugh. A little later the cave laughs as well. It has thought about it.)'] },
    ],
    quiet: { label: 'Say nothing', detail: 'For once', lines: ['(The cave says nothing back. It’s the first time that the two of you have agreed.)'] as readonly string[] },
  },
  glass: {
    first: [
      '(Water, standing upright, right across the room. Behind it there’s a hero in a helmet that’s a size too big.)',
      '(You lift your left hand. The hero over there lifts the right one. You take a step. So does the hero over there, without looking where it leads.)',
      '(There’s a round mark on the floor on your side, and another one over there. The way out is over there as well.)',
    ],
    second: [
      '(More water, and the same hero. This time you’re upside down to each other: when you go up, the other one goes down.)',
      '(Over there, the floor has holes in it. The other hero hasn’t noticed. One of the two of you should really look where you’re going.)',
    ],
    fell: ['(The other hero steps into a hole, very upright, and looks you in the eye the whole way down.)', '(You’ve always said you would follow yourself anywhere. A moment later you’re both back where you came in.)'],
    fellAgain: '(The other hero has found a hole. It was your idea.)',
    /** The fifth time. Nobody should have to miss a village because of a puddle. */
    tired: ['(The other hero climbs out of the hole, sits down on its mark, folds its arms, and shakes its head.)', '(You didn’t shake yours.)'],
    met: {
      firstGlass: ['(You’re both standing where you’re supposed to stand. For a moment nobody could say which of you is the reflection.)', '(Then the water remembers that it’s water, and runs out over your shoes. On the other side there’s a door, and nobody.)'],
      secondGlass: ['(Both of you, both at once. You bow. The other hero bows. It takes a while before one of you manages to stop.)', '(Then the water comes down, and leaves you alone with the holes. They’re easier to walk around if they’re yours.)'],
    },
  },
  pool: {
    hello: ['(Somebody is standing in front of the last door. You know that helmet.)', '(You say good evening. The other hero moves its lips at the same time, and has nothing to say for itself.)'],
    dare: 'It has your whole team behind it. They look just as surprised as yours.',
    beaten: ['(The other hero salutes, with the wrong hand, and sits down by the water to think about it.)', '(You’ve won against somebody who knew all of your tricks. You didn’t think you had that many.)'],
    later: ['(The other hero is sitting by the pool, and looking at whoever is in there. It seems to be you.)'],
    pebble: {
      label: 'Throw a pebble into the pool',
      detail: 'It’s only water',
      lines: ['(Plop. The other hero gets rings, then waves, then a very long face. When the water is smooth again it’s sitting somewhere else, and it’s a little offended.)'],
    },
  },
};
