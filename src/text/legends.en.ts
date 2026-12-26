import type { SpeciesId } from '../core/types.ts';
import { SPECIES } from '../data/creatures.ts';
import type { BeastId, LegendId } from '../data/legends.ts';

/*
 * The legends. They come when the story is over, so the mock-epic voice may be as loud as it likes again, and the joke is on the Hero
 * again too. None of the five is a monster, and none of them is angry. They have only been waiting for much longer than you have.
 */

const name = (id: SpeciesId): string => SPECIES[id].name;

interface Beast {
  /** What the valley says, on the day it wakes up. */
  heard: readonly string[];
  /** What you see when you stand in front of it. */
  hello: readonly string[];
  /** And when it stands up. */
  arrives: readonly string[];
  joined: readonly string[];
  /** You have won, and it is still there. */
  stays: readonly string[];
  /** What it wants to know before anything else happens. See riddles.ts. */
  questions: readonly { prompt: string; right: Reply; wrong: readonly Reply[]; /** Instead of the right one, if you can't pay for it. */ empty?: Reply }[];
  /** After a wrong answer, and once it has heard all the right ones. */
  wrong: readonly string[];
  solved: readonly string[];
  /** What the shelf in the Guild says about it, for whoever does their reading first. */
  page: readonly string[];
}
interface Reply {
  label: string;
  detail?: string;
  lines: readonly string[];
}

export const legends = {
  /** On the card, under the crown. */
  tag: 'Legendary',
  /** Under the name, when the name fills the screen. */
  titles: {
    ballotross: 'She who counted the votes',
    fafnirvana: 'The dragon that let go',
    itzamnesia: 'The one who wrote it all down',
    krakendelabra: 'The light at the bottom',
    cerberest: 'The dog with a day off',
    ragnarook: 'The end of the world',
  } satisfies Record<LegendId, string> as Record<LegendId, string>,
  total: (mine: number, others: number) => `${mine} in total. Without a crown, nobody gets past ${others}.`,
  /** The Ballotross. She is a legend from the first day, and it takes her a while to prove it. */
  counting: (percent: number, by: number) => `Still counting: ${percent}% of the votes are in. By level ${by} it’s all of them.`,
  goal: (id: BeastId) => `${name(id)} is waiting. It’s in no hurry`,

  listen: { prompt: 'It isn’t in anybody’s way. It wants to know something.', label: 'Have a closer look', detail: 'You can always say you were just passing', lines: [] as readonly string[] },
  /** After the first wrong answer. */
  hint: '(On the shelf in the Guild there’s a book about nearly everybody. The mighty Hero has never been seen near it.)',

  /** In the Guild, in spring. Josper has been carrying books up from the cellar. */
  shelf: { prompt: 'Next to them is a thick book: “Who Is Waiting for Me, and Why?”', close: { label: 'Close the book', detail: 'Heroes don’t read', lines: [] as readonly string[] } },

  prompt: 'It has seen you. It’s waiting to see what you do.',
  yes: { label: 'Step forward', detail: (level: number) => `Level ${level}, and it counts for several`, lines: [] as readonly string[] },
  no: { label: 'Not today', detail: 'It has waited longer than this', lines: ['(You step back, heroically.)'] as readonly string[] },

  /** A keeper has seen who is standing next to you. */
  awe: (more: number) => `(A legend, on your side. Nobody down here holds back any more: the other team is ${more}% better at everything.)`,

  beasts: {
    fafnirvana: {
      heard: [
        '(There’s a dragon after all. It’s sitting on the High Meadow, between the two houses at the top, and it glows.)',
        '(The ballad already has you defeating it. The ballad was finished this morning.)',
      ],
      hello: [
        '(A golden dragon is sitting on a lotus. It guarded a hoard for a thousand years, and then it gave it away. One coin is left.)',
        '(It looks at your purse. Then it looks at you, with great sympathy.)',
      ],
      page: ['(“Dragons, and How to Keep Them.” Somebody has crossed out everything after page one.)', '(What’s left is: “It doesn’t want what you have. It wants to see whether you can put it down.”)'],
      questions: [
        {
          prompt: '(It puts the last coin on the ground between you.) What is it worth?',
          right: { label: 'Whatever you’d give up for it', lines: ['(One of its eyes opens. Not far.)'] },
          wrong: [{ label: 'Two and a half nails', lines: ['(It looks at the coin with pity. It used to see it that way, too.)'] }, { label: 'A fortune, in the right hands', lines: ['(It looks at your hands for quite a while.)'] }],
        },
        {
          prompt: '(It breathes out a small cloud. In the cloud there’s a mountain of gold, and somebody is sitting on top of it. It’s you.) What’s it like up there?',
          right: { label: 'Quiet', lines: ['(It nods. A thousand years of that. The view was excellent, and there was nobody to show it to.)'] },
          wrong: [{ label: 'Comfortable', lines: ['(It used to think so, too. It still has the pattern of a crown on its stomach.)'] }, { label: 'Finally, some respect', lines: ['(In the cloud, you wave. Nobody waves back. It’s only a very small cloud.)'] }],
        },
        {
          prompt: '(It opens a claw and holds it out to you. The claw is empty.) What’s in there?',
          right: { label: 'Room', lines: ['(It closes the claw around it, very carefully.)'] },
          wrong: [{ label: 'Nothing', lines: ['(That’s what the dwarves said. It was a long afternoon.)'] }, { label: 'It’s up the other sleeve', lines: ['(It turns the other claw over. There’s nothing in there either. It seems proud of that.)'] }],
        },
        {
          prompt: '(It has given away a whole hoard, one piece to everybody it met.) How many of them came back to say thank you?',
          right: { label: 'Were you counting?', lines: ['(It looks for the number. It hasn’t got it any more. It seems to have given that away as well.)'] },
          wrong: [{ label: 'Nobody. That’s people for you', lines: ['(It nods. Then it notices that it’s been nodding for quite a while, and stops.)'] }, { label: 'All of them, surely', lines: ['(It looks at you as if you came from somewhere very nice.)'] }],
        },
        {
          prompt: '(It looks at your purse. It doesn’t say anything. It’s very good at that.)',
          right: { label: 'Put the purse down', detail: 'With everything in it', lines: ['(You put it on the ground. It’s harder than the Labours.)', '(The dragon pushes it back to you with one claw. It never wanted your nails. It wanted to see whether you could.)'] },
          wrong: [{ label: 'Hold on to it', detail: 'Better safe than sorry', lines: ['(You hold on to the purse. The purse holds on to you.)'] }, { label: 'Offer it half', detail: 'The smaller half', lines: ['(It looks at the half that you’re keeping.)'] }],
        },
      ],
      wrong: ['(It closes its eyes again. There’s no hurry. That’s the whole idea.)'],
      solved: ['(It breathes out. A thousand years ago, that would have been a village.)', '(You may try. It doesn’t mind how it ends. That’s what makes it so hard to beat.)'],
      arrives: ['The lotus stays where it is. Everything else takes a step back.', 'Fafnirvana opens its eyes. It isn’t angry. Somehow that’s worse.'],
      joined: ['(It looks at the last coin for a long time. Then it puts it in your hand.)', '(It looks lighter now. You don’t. The coin weighs as much as you do.)'],
      stays: ['(Fafnirvana sits down on its lotus again. It has lost before. It has let go of that, too.)'],
    },
    itzamnesia: {
      heard: [
        '(Slightly Further, the sun has come round the corner of the pyramid. A snake made of shadow is on its way down the stairs, all ninety-one of them.)',
        '(Where its head touches the ground, there’s a door. In winter there wasn’t. Somebody has put out a doormat.)',
      ],
      hello: [
        '(An iguana as long as the roof is sitting among its own pages. It invented writing, and then it wrote everything down: the rain, the maize, the days, and who owes whom a turkey.)',
        '(It looks up from the last page. It has forgotten what all of this was for.)',
      ],
      page: ['(“Counting for Beginners.” It’s made of stone, and it’s holding up the shelf.)', '(On the last page: “Everything else is written on the walls.” It doesn’t say on which.)'],
      questions: [
        {
          prompt: '(It draws six lords on six benches, and looks at you.) How many of them were at home?',
          right: { label: 'One', lines: ['(It puts down a single dot, and seems to know that one from somewhere.)'] },
          wrong: [{ label: 'All six, and very polite', lines: ['(You bow a little, from memory.)'] }, { label: 'Nobody', lines: ['(It draws a shell, and then an owl next to it, looking hurt.)'] }],
        },
        {
          prompt: '(It draws three bars, and four dots on top of them. Then it leaves a space.) What comes next?',
          right: { label: 'A dot, and a shell under it', lines: ['(It draws them, one above the other. It’s very fond of the shell. You can tell.)'] },
          wrong: [{ label: 'Another dot', lines: ['(It draws a fifth dot. There’s no room for it. There has never been any room for it.)'] }, { label: 'Four bars', lines: ['(It draws a fourth bar, and has to lie down for a moment.)'] }],
        },
        {
          prompt: '(It draws a room, and then it paints the whole room black. Now it can’t find its pen.) What was in there?',
          right: { label: 'Two rivers. You could hear them', lines: ['(It puts its head on one side and listens to the page. Then it draws two wavy lines.)'] },
          wrong: [{ label: 'No idea. It was dark', lines: ['(It writes: no idea. It has a whole shelf of those.)'] }, { label: 'Nothing', lines: ['(It looks at your boots. They’re still wet.)'] }],
        },
        {
          prompt: '(It draws a jaguar lying across a step, and a hero in front of it. In between it leaves some room for a word.) What did the jaguar want?',
          right: { label: 'Dinner', lines: ['(It draws a spoon. All the books say that it wanted a hero. All the books were written by heroes.)'] },
          wrong: [{ label: 'Me', lines: ['(It measures you with its pen. You’d hardly have been a starter.)'] }, { label: 'To guard the treasure', lines: ['(It draws a treasure. The jaguar goes on looking at the hero’s bag.)'] }],
        },
        {
          prompt: '(It draws a pyramid with four stairs, ninety-one steps each, and the roof that you’re both sitting on.) How many is that altogether?',
          right: { label: 'Three hundred and sixty-five', lines: ['(It writes that down. Its pen stops.)'] },
          wrong: [{ label: 'Three hundred and sixty-four', lines: ['(It looks at the roof. It looks at you. It seems that you’re both sitting on nothing.)'] }, { label: 'I came up on the inside', lines: ['(It nods for a long time. It would have, too.)'] }],
        },
      ],
      wrong: ['(It writes down what you’ve said, very carefully, and looks at it. Then it turns the page and has forgotten that it ever asked.)'],
      solved: [
        '(It turns back to the first page. Then it looks out over the forest, where everything has started to grow.)',
        '(It’s a year. That’s what all of it was for: so that somebody would always know when it’s going to be spring again. It had only been waiting for somebody to ask.)',
      ],
      arrives: ['All the pages go up at once. Every single one of them is about today.', 'Itzamnesia remembers you. You’ve never met. That’s how good it is.'],
      joined: ['(It writes your name on the last page, so that it won’t forget you. Then it writes down where it has put the page.)', '(It’s coming with you. It looks that up, twice, and it’s true both times.)'],
      stays: ['(Itzamnesia makes a note of how that went. Then it sits down in the sun, until it has forgotten.)'],
    },
    krakendelabra: {
      heard: [
        '(Slightly Further, there are lights in the lagoon. Seven of them, next to the island, and they are a long way down.)',
        '(Somebody has left an invitation on the shore. It’s for the Hero. It says “and guest”, with a question mark.)',
      ],
      hello: [
        '(The water turns blue from below. First come the candles, one after the other. Then comes everything that’s holding them.)',
        '(An arm pulls out a chair for you. You are the first guest in nine hundred years, and you are standing in the soup.)',
      ],
      page: ['(“Table Manners of the Deep.” It’s still a little damp.)', '(“Praise the soup. Take whatever you’re handed. Wait for your host, and ask about them, and not only about yourself.”)', '(“And bring a candle: there’s always one missing, and nobody ever mentions it.”)'],
      questions: [
        {
          prompt: '(It fills your plate. It’s soup. You’re standing in the rest of it.) How is it?',
          right: { label: 'Excellent, thank you', lines: ['(Seven flames get a little taller.)'] },
          wrong: [{ label: 'Rather wet', lines: ['(It makes a note. That’s the only complaint in nine hundred years. You’re also the only guest.)'] }, { label: 'There’s an arm in it', lines: ['(It takes the arm out. It had been looking for that one.)'] }],
        },
        {
          prompt: '(An arm hands you the salt. You’re both standing in the sea.)',
          right: { label: 'Take it, and say thank you', lines: ['(You take a very small pinch. Nobody has ever got through a whole shaker with so much dignity.)'] },
          wrong: [{ label: '“I think there’s enough in it”', lines: ['(It tastes the lagoon. It turns red, all the way up to the candles.)'] }, { label: 'Pour it all in', lines: ['(You pour it all in. A fish looks up at you.)'] }],
        },
        {
          prompt: '(There are eleven forks next to your plate. The last one is on the far side of the island.) Which one do you start with?',
          right: { label: 'After you', lines: ['(It takes the fourth from the left. So do you. It has never been so happy.)'] },
          wrong: [{ label: 'From the outside in', lines: ['(That’s correct. You’re back with the fork by evening. The soup is cold.)'] }, { label: 'I’ll use my fingers', lines: ['(It looks at your ten fingers, and then along its own arms. It wouldn’t know where to begin.)'] }],
        },
        {
          prompt: '(Then nobody says anything. It’s that moment that there is at every dinner. An arm moves the plates about a bit.)',
          right: { label: 'Ask how its day was', lines: ['(It has to think. Nobody has ever wanted to know. Quiet, on the whole. There was a ship on Tuesday, but it didn’t stop.)'] },
          wrong: [{ label: 'Tell it about your deeds', detail: 'There are verses', lines: ['(You get as far as the second verse. By then, seven flames have gone very small.)'] }, { label: 'Say that it’s getting late', lines: ['(It looks up through the water. The sun is right overhead.)'] }],
        },
        {
          prompt: '(One arm is holding an empty candlestick, and trying to do it behind its back.)',
          right: { label: 'Put a candle in it', detail: 'One Candle of Hestia', lines: ['(It’s burning. The arm doesn’t know where to look.)'] },
          empty: { label: 'Put a candle in it', detail: 'You haven’t got one', lines: ['(You go through all your pockets, for the look of it. It says that it’s quite all right. It isn’t.)'] },
          wrong: [{ label: 'Say nothing', detail: 'You’re well brought up', lines: ['(You say nothing. It says nothing. The candlestick says it for both of you.)'] }, { label: 'Say it’s cosier like this', detail: 'It’s well meant', lines: ['(It thanks you. That’s what it has been telling itself for nine hundred years.)'] }],
        },
      ],
      wrong: ['(It clears the table, and lays it again from the beginning. It has had nine hundred years to practise.)'],
      solved: ['(Eight candles. It has never seen the whole table before.)', '(Then it looks for the main course, and it looks at you. You both notice at the same moment.)'],
      arrives: ['The lagoon rises. No. That was somebody standing up.', 'Krakendelabra lights the last candle. You may begin.'],
      joined: ['(It blows out the candles, one by one. The last one it gives to you, for the way back.)', '(Then it comes along anyway. Nobody has ever stayed until dessert before.)'],
      stays: ['(Krakendelabra sinks back into the lagoon, candles last. The table stays laid.)'],
    },
    cerberest: {
      heard: [
        '(South of the village, on the shore, somebody very large is lying in the sun. All three of its heads are lying in the sun.)',
        '(It has a day off. It’s the first one in three thousand years, and it isn’t sure whether it’s doing it right.)',
      ],
      hello: [
        '(You know each other. It lifts one head, to be polite, and the other two go on sleeping.)',
        '(Nobody wants to get out from down there. Nobody ever wanted to. It has been thinking about that all morning.)',
      ],
      page: ['(“Keeping a Dog.” All the good parts have been chewed.)', '(“It’s one dog. Count the heads if you like, but whatever you do for one, do it for all three. And the name on the collar is not a joke.”)'],
      questions: [
        {
          prompt: '(Three heads look at you, all at once.) Which one is in charge?',
          right: { label: 'Whoever’s awake', lines: ['(They look at each other. That’s how they’ve always done it. Nobody had ever noticed.)'] },
          wrong: [{ label: 'The one in the middle', lines: ['(The one in the middle looks very proud. The other two look at the one in the middle.)'] }, { label: 'All of them', lines: ['(They did try that. It took four hundred years, and it was about which way to walk round a tree.)'] }],
        },
        {
          prompt: '(There’s a tag on the collar. The lord of the underworld, before whom kings tremble, had a dog, and he named it. The tag says SPOT.)',
          right: { label: '“That’s a good name.”', lines: ['(It holds its necks a little straighter, all three of them. He had thought about it for a whole week.)'] },
          wrong: [{ label: 'Laugh', detail: 'Everybody does', lines: ['(Two heads laugh along. The third one looks at the tag. You stop laughing.)'] }, { label: 'Look for the spot', detail: 'There has to be one', lines: ['(You look. It turns round to help. Then it goes on turning round, for quite a while.)'] }],
        },
        {
          prompt: '(It puts a stick at your feet. Then it puts down another one. Then the third head puts down a third.)',
          right: { label: 'Throw all three', detail: 'Three ways at once', lines: ['(It runs off in three directions and falls flat on its stomach. It has never been so happy.)'] },
          wrong: [{ label: 'Throw the biggest one', detail: 'Fair is fair', lines: ['(It brings it back. One head is holding it. The other two aren’t speaking to you.)'] }, { label: 'Say you haven’t got time', detail: 'The ballad is waiting', lines: ['(It picks up all three sticks again and carries them back to where they were. It’s used to that.)'] }],
        },
        {
          prompt: '(It draws a gate in the sand, and lies down in front of it.) What was it guarding, all that time?',
          right: { label: 'Whoever was waiting', lines: ['(So that nobody would have to do it alone. It had never thought of it like that. It thinks of it like that now.)'] },
          wrong: [{ label: 'The way out', lines: ['(That’s what they told it, too. Three thousand years, and not one single person tried the handle.)'] }, { label: 'A very big bone', lines: ['(All three of them look at you, very suddenly. Where?)'] }],
        },
        {
          prompt: '(The sun goes behind a cloud. It gets up, looks down the river, and then at you.) And who’s keeping an eye on the gate today?',
          right: { label: 'Nobody. It’s your day off', lines: ['(It thinks about that. Then it lies down again, very slowly, first the front and then the back, the way you get into a bath.)'] },
          wrong: [{ label: 'You should go and check', lines: ['(It goes and checks. It comes back. Nothing. It would like you to know that there was nothing.)'] }, { label: 'Me', lines: ['(It looks at your sword, and at your helmet. It’s very kind about it.)'] }],
        },
      ],
      wrong: ['(It yawns, one after the other. Then it begins again from the left.)'],
      solved: ['(It wags its tail. On the other side of the river, somebody drops a hammer.)', '(You may try. It would like to play, and nobody has ever dared. It says so in all of the books, as if that were a good thing.)'],
      arrives: ['Somebody is getting up. It takes a while, because there’s a lot of it, and two of them had been asleep.', 'Cerberest has never chased anybody who was coming towards it. All three of them are delighted.'],
      joined: ['(You take off the collar. It scratches three necks at the same time, and it needs help with that.)', '(Then it puts the collar back into your hand, and sits down next to you. It wasn’t about the gate. It only wants to be somewhere where somebody comes home.)'],
      stays: ['(Cerberest brings you back your sword. Two of the heads can’t agree on who’s carrying it.)'],
    },
    ragnarook: {
      heard: [
        '(It’s noon, and it’s getting dark over the dam. There’s a black sun above the wall, and something underneath it with a castle on its head.)',
        '(The ballad says that the Hero will be there at the end of the world. It doesn’t say what for.)',
      ],
      hello: [
        '(A raven, as tall as the wall, exactly where the Oxbough stood. It’s the end of the world. It came for the night on which the dam should have broken.)',
        '(It was on time. The world wasn’t. Now it has a whole apocalypse on its hands and nobody to give it to. It looks at you.)',
      ],
      page: ['(“The End of the World: A Timetable.” First, three winters in a row. Then a ship made of nails, which has never once been ready on time.)', '(The last two pages are stuck together. You pull them apart, and there’s only one line: “And then it all turns green again.”)'],
      questions: [
        {
          prompt: '(It unrolls a timetable as long as the wall, and puts a claw on the first line.) How many winters have you had?',
          right: { label: 'One, and it’s over', lines: ['(It crosses something out. It takes its time.)'] },
          wrong: [{ label: 'Three in a row', lines: ['(It looks at the meadow. There’s a butterfly on it. It looks at you.)'] }, { label: 'I wasn’t counting', lines: ['(It was. It has been counting since the beginning of time.)'] }],
        },
        {
          prompt: '(Second line: a ship made of nails. It shows you what there is so far. It’s an anchor, and not a big one.) What does it need?',
          right: { label: 'More time', lines: ['(It thinks about that. It has rather a lot of it. It had never looked at it as something you could use.)'] },
          wrong: [{ label: 'My nails', lines: ['(It hammers for a while. Now there are two anchors. It gives you back what’s left, and that’s all of them.)'] }, { label: 'A captain', lines: ['(It looks you up and down. Then it writes your name next to CABIN BOY.)'] }],
        },
        {
          prompt: '(Third line: the wall breaks. There’s a big exclamation mark next to it. It looks at the wall. The wall is still there.) What went wrong?',
          right: { label: 'Somebody asked', lines: ['(It looks that up. It isn’t in this timetable. It isn’t in any of them.)'] },
          wrong: [{ label: 'I held it up myself', lines: ['(It was there. It saw who was carrying the buckets, and it saw who was standing in the way.)'] }, { label: 'It’s only been postponed', lines: ['(It writes that down at once. Then it sees how well the wall has been mended, and crosses it out again.)'] }],
        },
        {
          prompt: '(A small note falls out of the timetable: “Before the end of the world, say goodbye.” It looks down at the valley, and doesn’t seem to know where to begin.)',
          right: { label: 'Start with hello', lines: ['(It bows to the valley, to try it out. The castle slides over one eye. Down there, somebody waves back with a tea towel.)'] },
          wrong: [{ label: 'Start with me', lines: ['(It says goodbye to you, very solemnly. Then you both stand there. It’s a bit awkward.)'] }, { label: 'Leave it out. Nobody will notice', lines: ['(It has a look to see whether anybody would notice. Then it goes on looking, for longer than it needs to.)'] }],
        },
        {
          prompt: '(The last line says THE END. It turns the paper over. There’s nothing on the back.) What comes after that?',
          right: { label: 'Spring', lines: ['(It looks round. At the meadow, and the wall, and the washing that somebody has put out in spite of everything.)'] },
          wrong: [{ label: 'Nothing', lines: ['(It nods. That’s what it has always thought. It looks disappointed all the same.)'] }, { label: 'The credits', lines: ['(It doesn’t know what those are. It has heard the music, though.)'] }],
        },
      ],
      wrong: ['(It rolls up the timetable and begins again, at the beginning of time.)'],
      solved: ['(It folds up the timetable, very small.)', '(It would rather like to see that. But it has come to end the world, and you have come to stop it, and neither of you wants to be the first to say so.)'],
      arrives: ['The sun goes out. All over the valley, people look up from their lunch.', 'Ragnarook has rehearsed this since the beginning of time. You have rehearsed it since breakfast.'],
      joined: ['(The sun comes back on. Ragnarook watches it for a while. It has never seen what happens afterwards.)', '(The end of the world has been postponed. It’s coming with you, so you’ll be the first to know.)'],
      stays: ['(Ragnarook folds up its wings, and then the sky. This wasn’t the end of the world. It would know.)'],
    },
  } satisfies Record<BeastId, Beast> as Record<BeastId, Beast>,

  /** On the page "How it works". */
  guide: {
    title: 'Who is a legend',
    about: (count: number) => `There are ${count}. You can’t miss them: a crown and a golden frame on every card, and a name that fills the screen.`,
    power: { name: 'How strong', text: (least: number, most: number, others: number) => `The five beasts have ${least} to ${most} in total. The best of everybody else has ${others}.` },
    growing: { name: 'Growing up', text: 'They never change shape. This is as big as it gets. Only the Ballotross is still counting at first: at level 40, every vote is in.' },
    where: { name: 'Where', text: 'They don’t hide. They wait in spring, for whoever has enough laurels. The Roll of Honour says where.' },
    awe: { name: 'In the Labours', text: (more: number) => `Bring one, and the keeper’s team is ${more}% better at everything. Bring two, and it’s twice that.` },
    losing: { name: 'If it says no', text: 'It stays where it is, whoever wins. Come back with better vows.' },
  },
};
