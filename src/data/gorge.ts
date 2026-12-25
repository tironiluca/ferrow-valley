/*
 * The gorge between the High Meadow and the dam. In chapter six everybody goes up there, and nobody can stop.
 *
 * On ice you don't decide where you are going, only in which direction. So a room like this is not a room at all, it is a handful of places where
 * something stops you, and the puzzle is which of them you can get to from which. In the second one there are two boulders, and you can put
 * them where you would like something to stop you. It is the same rock that has been in your way since chapter two.
 *
 * Both were found by the small program that has been drawing all of our floors: sixteen moves, and nineteen.
 *
 * The door of the second room is over the ice. You have to be on your way up already when you get there.
 *
 *   -  ice      .  snow, where you stop      @  a boulder on the ice
 */
const GORGE_WITH_ICE = [
  '^^^^^^^^^^^:^',
  '^-------^--.^',
  '^----------^^',
  '^-----------^',
  '^--^--------^',
  '^^^----^----^',
  '^-----^----.^',
  '^-----.^----^',
  '^^^^^^.^^^^^^',
  '^^?..,......^',
  '^^^^^^:^^^^^^',
] as const;
/** After everybody has been up and down once, there is a path along the side. You could have waited for that. */
const TRODDEN = GORGE_WITH_ICE.map((row, y) => (y === 9 ? '^^?..,:::::::' : row));

export const ICEFALL_WITH_BOULDERS = [
  '^^^^^^^^^:^^^',
  '^-----------^',
  '^----------.^',
  '^-----^-----^',
  '^^----------^',
  '^-@---------^',
  '^------^----^',
  '^----@---^--^',
  '^----.--^---^',
  '^^^^k.^^^^^^^',
  '^^i.....^^^^^',
  '^^^^^:^^^^^^^',
] as const;

const icefall = ICEFALL_WITH_BOULDERS.map((row) => row.replaceAll('@', '-'));
/** Nearly everything you can do with two boulders on ice is a mistake, and people are waiting up there. So there is a way round, for whoever reads the note. */
const steps = icefall.map((row, y) => (y === 10 ? '^^i.....:::::' : row));
export const GORGES = { gorge: GORGE_WITH_ICE, trodden: TRODDEN, icefall, steps };
