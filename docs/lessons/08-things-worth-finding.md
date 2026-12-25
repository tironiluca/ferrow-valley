# Lesson 8: things worth finding

*Harmless, apart from one sentence about chapter four.*

The satchel used to hold four things, and nobody ever opened it. Now there are eighteen kinds, and fifty-four places in the valley where something is lying around. This lesson is about
the difference between an item and a number, about corners, and about a mill wheel that was wrong from every side.

## 1. An item is an answer

It is easy to make more items: a small tea, a big tea, a huge tea. But a big tea answers the same question as a small one, so you always use the biggest you have, and there is nothing to
decide. We wrote down the questions first:

| "What do I do if…" | Answer |
| --- | --- |
| somebody is nearly down? | Flask of Tea |
| somebody is nearly down *and* a complete mess? | Vintage Nectar |
| everybody is a bit down? | Valkyries' Stew |
| it is going to hit me hard next turn? | Aegis (a Pot Lid) |
| I need two quiet turns? | Net of Hephaestus |
| it has far too many HP? | Second-Hand Thunderbolt |
| I'd like to get home without meeting anybody? | Cap of Hades |

That is the test for the next one: **write down its question. If another item has it already, you have a number, not an item.**

## 2. Strong, with a catch

"More effective" is a nice thing to ask for, and a dangerous one to give. If an item is simply strong, the fight turns into opening the satchel. So the strong ones have a catch, and every
catch leaves you with a decision:

- **It costs a turn.** All of them do.
- **It stops.** The porridge makes you hit 50% harder, until you switch. So who gets it, and can they stay in?
- **It works once on everybody.** The net and the thunderbolt. When?
- **It is rare.** There are two golden apples in the whole valley, and each is a certain yes. Whom would you never forgive yourself for missing?

The last kind has an old problem: people save the best things for later, and then the game is over. It helps if the line in the menu says exactly what will happen. Nobody
uses up something precious to find out what it does.

## 3. A corner is a question

"Is there anything in that corner?" is the cheapest question that a map can ask, and it only works if the answer is sometimes yes. So:

- **The first one is in the first room**, behind the pile of pleas. Whoever walks around the pile has learned how to play this game, and nobody had to tell them.
- **Some you can see from far away.** Then the question is how to get there.
- **Twelve are buried.** They glitter when you are close, and Lancelynx notices them from five steps away. Without a cat, you have to stand right next to them. In chapter four
  that makes an empty place in the party into something you can feel in your feet.
- **Some turn up later,** on maps you know by heart. There is no point in coming home if home is the same as before.
- **Some you can see and not reach.** Not yet, anyway. That is what [lesson 9](09-slower-and-over-the-wall.md) is about.
- **None of them is needed.** A treasure you have to find is a key, and a key that is hidden in a corner is just mean.

There is a test for the last thing that can go wrong: it walks to all fifty-four of them, and complains if there is one it cannot reach.

## 4. The wheel

A player told us that some things looked wrong, *like the wheel, in both views*. The wheel was a nice drawing of a wheel. That was the problem: a drawing shows you one side, and it shows you
that side wherever you stand. The river runs from north to south, so from above you should see the wheel from its edge, and from the corner it should lean away from you. What we had was a round thing facing you,
stuck to a wall.

There were more of them. A crate that was drawn for one view and used in both. A signpost, a notice board. And the round houses threw square shadows, because the shadow was
painted for "a house" and nobody had asked which one.

All of them are small models now, like the houses, and both views are pictures of the same thing. The shadow is the model again, pushed over: every part lands further
away, the higher up it was. So a round house has a round shadow and a table has one with legs, and nobody has to draw either.

**When the same mistake turns up twice, don't correct the drawings. Ask what is drawing them.**

## Exercises

1. **Write the seventeenth item.** Start with its question. Then an effect in `src/data/items.ts`, a picture in `src/art/goods.ts`, and a line in both languages. The tests tell you what you forgot.
2. **Make the thunderbolt work every time.** Take `'halve'` out of `isOncePerFoe`. Then fight the last keeper on the stairs. What happened to all your other decisions?
3. **Bury something.** One line in `TREASURES` in `src/data/treasures.ts`. Then ask somebody to play that map, say nothing, and watch where they walk.
4. **Give somebody else a nose.** `glitters` only asks about Lancelynx. Which other creature should be good at this, and what would you lose?
