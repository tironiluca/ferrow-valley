# Lesson 10: legends

*Gives away three of the beasts, where they wait and what they can do. A fourth came later, and has [a lesson of its own](11-rooms-that-teach.md), and a fifth, who is on holiday, turns up in [lesson 14](14-the-way-down.md).*

The request was one sentence: *three more legendary beasts, really cool, way above everybody else, no evolution, and make it clear that they are legendary.* Every part of it is easy to do and easy to
get wrong. This lesson is about power that you can feel, about what it does to everything around it, and about crowns.

## 1. How strong is "way above"?

A number on its own doesn't mean anything. The best grown-up creature in the valley has 147 in total. The beasts have 190, 195 and 200. Is that a lot? We asked the simulator, with six
creatures of the same level, played well, against one beast:

| | Total | A good team wins |
| --- | --- | --- |
| Fafnirvana, level 45 | 185, first try | 78% to 98% |
| Krakendelabra, level 75 | 185, first try | 79% to 98% |
| Fafnirvana | **190** | 55% to 95% |
| Krakendelabra | **195** | 46% to 82% |
| Ragnarook, level 100 | **200** | 18% to 36% |

At 185 they looked legendary in the table and lost like anybody else. **Tune the fight, not the number.** Whoever only presses buttons loses most of the time against all three, and one creature on its own is no match
for any of them. But you don't have to win. You have to convince them, and somebody who is losing slowly has more time to talk.

## 2. Then look at what it does to the rest

A beast doesn't only wait for you. It joins you, and then it is on *your* side of every fight that comes after it. A team eight levels below a keeper used to win about one fight in six. With a single beast in it,
it won **five in six**, and that would have been the end of the last Labours.

There were four ways out:

- **Make the beasts weaker.** Then they aren't what was asked for.
- **Hand them out at the very end.** Then you get the best toy in the game when there is nobody left to play with.
- **Ban them from the Labours.** Nothing feels worse than a dragon that you own and can't use.
- **Let the keepers answer.** For every beast at your side, their team is 10% better at everything.

We took the last one. A beast is still a great help. But you have to have trained the other five as well, and sometimes the better team is the one without the dragon: iron doesn't like fire.

Most important is that the game **says so**, before the fight, with the number. A rule that changes behind your back feels like cheating, even when it is fair.

## 3. A legend is a promise, so keep it visible

The Ballotross was a legend in name only: fully grown at level 8, and by level 30 half of the team was better. A player noticed at once. Making her stronger would have been easy, and the end of chapter two, so now she starts with 74% of what she is and has all of it at level 40. **A promise can take its time, but it has to be kept.**

She hides in tall grass, and there is a small chance every time. That is good for a rumour. For a beast we wanted the opposite: you can see it from across the meadow, it isn't going anywhere, and you know its level before you start. The
question isn't *will I be lucky?* but *am I ready?* That is also why losing costs nothing. It sits back down on its lotus and waits.

They come when the story is over. Ragnarook was meant for the night on which the dam should have broken. It was on time. You had spoiled the plan.

## 4. One sign, everywhere

"Make it clear" is a design task of its own. What worked was choosing **one** sign and never making an exception: gold and a crown. It is on the battle card, the team, the circles over the menu, the page with the stats, the
Roll of Honour. You learn it once, and from then on you can read it from the corner of your eye.

And once, only once per fight, there is a big moment. A black shape against the light. No card, because a card would give away the name. A pair of eyes. The name, as wide as the screen. Then the light goes on. Nobody else in the game
gets that, and that is the whole trick: **something is special because everything else isn't.** If every creature had an entrance, you would skip all of them.

The first version was cut off at the top, by the way. The battle screen had been built for creatures up to a certain size, and nobody had written that down, because nobody had ever been bigger. New things find old assumptions.

## Exercises

1. **Take the answer away.** Set `AWE` in `src/data/legends.ts` to 0 and run the tests. Which one complains, and would you have noticed while playing?
2. **A fourth beast.** One entry in `BEASTS`, one line in `SPECIES`, a drawing, and the texts. The type checker will tell you what is missing. It won't tell you what it wants. What has it been waiting for?
3. **Too much gold.** Give the crown to every creature with an S and play for ten minutes. How long does it take until you stop seeing it?
