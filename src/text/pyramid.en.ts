import { SPECIES } from '../data/creatures.ts';

/*
 * What is inside of the pyramid. The rooms are from the Popol Vuh, and so is the sense of humour: the lords down there enjoy a joke, as
 * long as it is on a hero. In the book they are a good deal less friendly about it.
 */

const [owl, jaguar, light] = [SPECIES.owlmighty.name, SPECIES.balamocha.name, SPECIES.wickit.name];

export const pyramid = {
  lords: {
    arrive: [
      '(A long, cool room. Six lords are sitting on six benches, and nobody says a word.)',
      '(There’s an old book in which two brothers walk into a room like this and wish everybody a good morning. Half of everybody was made of wood. People are still laughing.)',
      '(The mighty Hero has prepared an excellent good morning.)',
    ],
    stone: ['FIVE OF US ARE MADE OF WOOD. SAY GOOD MORNING TO THE OTHER ONE.', '(Under it, somebody is keeping score. Lords: four hundred. Heroes: a shell. That’s how they write nothing.)'],
    /** From the door inwards, on the right first. */
    each: [
      '(A lord with a nose of jade. A woodpecker has been at the forehead. The lord is taking it very well.)',
      '(A lord with a magnificent hat. Underneath, somebody has forgotten the ears.)',
      '(A lord in a cloak of feathers, with enormous eyes. There’s no dust on this one. It’s looking straight ahead, very hard.)',
      '(A lord with a stern face. If you count the rings on the elbow, it’s two hundred and six years old.)',
      '(A lord with a smile that goes all the way round. A spider has moved in at the left end of it.)',
      '(A lord with folded arms. On the back it says: THIS WAY UP.)',
    ],
    prompt: 'The other five are looking the other way.',
    greet: { label: 'Good morning, my lord!', detail: 'With a bow' },
    pass: { label: 'Walk on', detail: 'There are more lords', lines: [] as readonly string[] },
    wood: ['(You bow. It’s made of wood.)', '(Somewhere in the room somebody laughs. You turn round. Six faces have nothing to do with it.)'],
    awake: ['(You bow. It goes on looking straight ahead. Then it blinks.)', `(It’s an ${owl}. It laughs until it has lost two feathers and all of its dignity. At the back of the room, a door opens that didn’t have a handle.)`],
    woodAgain: ['(Still made of wood. You nod anyway, to be on the safe side.)'],
    awakeAgain: [`(The ${owl} winks at you. The other five haven’t noticed. They wouldn’t.)`],
    door: ['(A door without a handle. There’s a carving of six lords on it. One of them has been drawn with rather more care than the others.)'],
  },
  counting: {
    arrive: ['(Somebody has taken the floor away. In its place there are plates with numbers on them, and they wobble.)'],
    /** The first is next to the way in, the second further up. */
    stones: [
      ['A DOT IS ONE. A BAR IS FIVE. A SHELL IS NOTHING AT ALL, AND WE ARE VERY PROUD OF IT.', 'BEGIN WITH NOTHING. ADD ONE. GO ON LIKE THAT.', '(It’s the story of the mighty Hero, in three sentences.)'],
      ['UP HERE WE BEGIN AT ELEVEN. AFTER NINETEEN, PEOPLE RUN OUT OF TOES.', '(Under it there’s a drawing. A dot, one floor up: that’s one twenty. And below it a shell, because downstairs there’s nobody left.)'],
    ],
    fell: ['(The plate tips over, very politely, and you slide back to where you came in. Somebody has put out cushions.)', '(There’s a stone by the stairs, about how they count here. It looks as if it had been read by a lot of people with cushions on their heads.)'],
    again: (from: number, to: number) => `(${to}, straight after ${from}? The plate has its doubts. The cushions are still warm.)`,
    start: (to: number) => `(Nobody begins with ${to}. The cushions are still warm.)`,
  },
  dark: {
    arrive: [
      '(It’s dark, and there are two rivers. You can hear them. In the book, the brothers got a torch for the night, and had to give it back in the morning exactly as it was.)',
      `(They put it out and asked some fireflies to sit on the end. You have had the same idea, and brought somebody. Nobody has written a book about you and the ${light}.)`,
    ],
    crossed: ['(Behind you, somebody lays planks across both rivers. Getting in was supposed to be difficult. They’d like you to be able to leave.)', '(In front of you there’s a courtyard, and tall grass. The grass is purring.)'],
  },
  jaguars: {
    stone: ['HOUSE OF JAGUARS. DO NOT FEED.', '(The NOT has been scratched out. They’re deep scratches, four of them, side by side.)'],
    hello: [`(A ${jaguar} is lying across the only step. It hasn’t slept since the pyramid was built.)`, '(It looks at your bag. Then it looks at you. It’s the way people look at a menu.)'],
    dare: 'It isn’t angry. It hasn’t had breakfast.',
    beaten: ['(It rolls over, with all four paws in the air. Then it goes to see about breakfast somewhere else, and takes the step with the view.)'],
    later: ['(It’s lying in the sun. One eye is open, for the look of it.)'],
    feed: { label: 'Offer it a stew', detail: 'For one jaguar', lines: ['(It eats the stew, the spoon, and the better half of the bowl. Then it moves over by exactly one hero.)'] },
    nothing: { label: 'Offer it a stew', detail: 'You haven’t got any', lines: ['(You show it your empty hands. It counts the fingers. It takes its time over that.)'] },
  },
  roof: {
    arrive: ['(You’re on the roof. The forest is under you, and behind it most of the valley.)', '(You’ve been waved down from here before. It seems that nobody minds, as long as you come up on the inside.)'],
    stone: ['FOUR STAIRS OF NINETY-ONE STEPS, AND ONE MORE TO STAND ON. IF YOU HAVE LOST COUNT, IT IS PROBABLY SPRING.'],
  },
};
