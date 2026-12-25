/* The last way up. It may be funny as long as people are falling over, and it stops being funny at the kettle. */

export const gorge = {
  first: [
    '(This is where the river comes down, whenever it does. Today it’s standing still, all the way up.)',
    '(There’s a long, straight groove in the ice. It looks very sure of itself, and it ends at a rock. Somebody in front of you has found out how this works.)',
  ],
  second: [
    '(More ice, and two boulders that nobody has ever managed to put down.)',
    '(Down here on the ledge, somebody has left a kettle on. A great many people have been here before you, and every one of them has filled it up again.)',
  ],
  /** Audhumla, from the Edda. She is the first cow in the world, and the only one in there who does anything useful. */
  stone: [
    '(A very old stone. In the beginning, it says, there was nothing but ice, and a cow. She licked the ice until there were people in it.)',
    '(Underneath, in a newer hand: “Did anybody ask her?”)',
  ],
  note: ['“For whoever comes next. It likes to be filled up again.”', '(It isn’t signed. Under it there are forty-one paw prints, two hooves, and a very small drawing of a cup.)'],
  /** Nobody has to be good at this to get to the dam. */
  prompt: 'On the back: “There are steps on the right. They’re for knees.”',
  steps: { label: 'Look for the steps', detail: 'Nobody is keeping count', lines: ['(They’ve been there the whole time, behind the snow. Somebody has cut every single one of them a bit lower than usual.)'] as readonly string[] },
  ice: { label: 'Over the ice', detail: 'You have a reputation to lose', lines: ['(You put the note back where it was.)'] as readonly string[] },
  noteAgain: ['“For whoever comes next.”', '(You fill up the kettle.)'],
  /** The cat doesn't do ice. */
  wayRound: '(There’s a path along the side now. After a night of everybody going up and down, there would be.)',
};
