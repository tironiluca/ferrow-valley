# Lesson 9: slower, and over the wall

*Gives away where four old stones are, and nothing else.*

A player told us: *it's too easy. With the Hero's skills I was halfway up the levels in thirty minutes. And it needs platforms, like the hidden moves in Pokémon.* Those are two complaints, but
they are one problem. Numbers went up by themselves, and nothing in the valley was ever in the way. This lesson is about brakes, about locks, and about a player who never gets bored.

## 1. Measure the complaint first

We didn't start by changing numbers. We wrote a simulated player who does nothing but fight, one battle after the other, and always learns the skill that pays best. That is the fastest anybody
could ever be:

| Level after… | 30 minutes | 60 minutes |
| --- | --- | --- |
| Before, no skills | 25 | 43 |
| Before, with the skills for experience | **48** | 85 |
| Now, no skills | 14 | 19 |
| Now, with the skills for experience | 15 | 22 |

So the player was right to the minute, and we could see the reason, which wasn't any single number. It was four things that multiplied each other. A level took between one and three fights, all the way up to 100.
Experience skills were worth 60%, and a bigger share for the bench on top. Every victory paid a skill point, which bought more of the same skills. And wild creatures kept
up with you, so the experience kept growing.

**When something runs away, look for the loop.** Making one number smaller only means that it runs away later.

## 2. Four small brakes

One big brake feels like a wall. So there are four, and you hardly notice any of them:

- **A curve that is a curve.** At the time of this lesson: two fair fights for a level at the start, four at 25, eight at the end. It is written in fights and not in points (`fightsFor`), because fights are what you can feel. A later [progression pass](../PROGRESSION.md) kept the early curve and saved XP targets, but increased the reward for strong opponents so that the late cost stays near four.
- **Attention.** You learn everything from somebody your own size, and hardly anything from somebody ten levels below you. An easy place stops being worth your time, and nobody had to
  put up a sign. It works the other way round as well: whoever is behind catches up.
- **The story is the speed limit.** Wild creatures only get stronger when something has happened. There is nothing to gain from standing in the first field for an evening, and nothing to lose either.
- **Points for new things.** Somebody you have never had in the Guild, a duel, a chapter. Six ordinary victories make one point.

And challengers train as well. If you are more than four levels above them, they make up seven tenths of the rest. The later progression pass checks the travelling party’s readiness rather than its single strongest member; the strongest three count in a 2:1:1 ratio. Not all of it: if everybody were always exactly as strong as you, why would you
ever get stronger?

## 3. A lock with a face

A locked door and a key are easy to make. Hidden moves were the best idea anybody has had about them: **the key is somebody in your team.** So we looked at what was good about it, and at what people
have been complaining about ever since:

| Then | Here |
| --- | --- |
| It takes up one of the few moves, for ever | It is not a move. They just can |
| So one poor creature gets all of them, and nobody likes it | Each of the four that you learn has two elements for it, and nobody can do two of them |
| You get the key as an item | You read an old stone, and then you ask |
| Forgot somebody at home? Walk back | You can swap in the menu, wherever you are |

There are six. Four of them you learn: the Gordian Knot, the Rock of Sisyphus, Charon's Ferry and the Leap of Icarus. Two of them nobody has to teach you, because you have been using them all along: somebody who glows, and somebody who has
doubts.

A good lock comes **before** its key. On the first day you see thorns at the edge of the village, and a chest on an island in the pond. You can't do anything about either. But now you know what you are looking for,
and when you find it, places you had finished with have something left in them.

## 4. Platforms without a jump button

There is a grid here, and one step takes as long as the next. Nobody can jump badly. So a platform puzzle can't be about your thumbs, and has to be about the order you do things in. Four things turned out to be plenty:

1. **A gap** that you can leap. One tile, never two.
2. **A stone with cracks.** It holds once, so you can't come back the same way.
3. **A boulder.** You can push it and never pull it, and in the water it turns into a step.
4. **A stone that isn't there.** Somebody of lore or dusk will tell you. The river will tell you too.

The ten ledges of the waterfall have one puzzle each, and new things arrive one at a time before they all meet. The first one can't be done wrong. The last one has 2,936 different states,
and in three out of ten of them there is no way left.

That number is why there is **a way out**. "Try again from the start" is the first thing on the page of wonders, and it costs nothing. You can be wrong as often as you like. You just can't be stuck.

## 5. A player who never gets bored

You can't test a puzzle by trying it, because you know the answer. So we wrote somebody who doesn't: `solve()` in `tests/explore.ts` does everything you could possibly do, in every order, and never does the same thing twice. It
uses the rules of the game and not a copy of them. It goes through all ten ledges, the broken bridge and the valley on every push, and asks three questions:

- **Is there a way?** With exactly the helpers that you can have at that point.
- **Is there a way that we didn't mean?** There was. On the north road you could push the boulder into the river one tile further left and walk across there. It is a nice idea, so we kept it.
  But that way wasn't permanent, and whoever took it could have come home to a river without a bridge.
- **Can you get back?** From every single tile, without anybody's help. This one is for old saves. The gap in the hedge used to be a path. Whoever had saved there would have woken up inside of the
  thorns, for ever.

Then a robot plays the solver's answers with real taps on a real page, and finds what no rule can know. On a phone, the fourth stone was exactly behind the row of buttons. It was there. It worked.
You just couldn't touch it. And in winter, all the stones were under snow, so you couldn't see which ones had cracks.

**A test tells you that it can be done. It doesn't tell you that anybody would enjoy it.** For that you still need a person, and they still have to be allowed to say that it was too easy.

## Exercises

1. **Take out one brake.** Let `attention` in `src/core/formulas.ts` always return 1, and run the tests. Which of the other three is doing the most work?
2. **Draw an eleventh ledge.** The drawings are in `src/data/trials.ts`: `~` is water, `1` holds, `2` holds once, `3` isn't there, `@` is a boulder. Change one that exists, and let the solver tell you if it is still possible.
3. **Break the solver.** Draw a ledge that it can solve and that nobody would want to play. What is wrong with it, and could a test have known?
4. **A seventh wonder.** What is in the way, who can help, and which two elements? Then the difficult part: where does the player see the lock before they have the key?
