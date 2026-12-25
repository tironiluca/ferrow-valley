# Lesson 3: light and warnings

Play chapter two before reading this. Get to Tallow at least once without lighting a lamp, if you can stand it.

## 1. Teach with the place, not with text

The road to Tallow has one new idea: light. This is the order in which you meet it, and almost none of it is written down.

| Where | What you see | What you learn |
| --- | --- | --- |
| The camp | A warm circle, and black around it | Here is safe. There is not |
| The first dark step, without a Wickit | "You need somebody who glows" | The rule |
| The tall grass next to the kettle | Mostly Wickits, and no way to miss it | The answer is within reach |
| Beyond the camp | A lamp post you can just about make out | Where to go |
| The first lamp | A new circle, a vow | Lamps are worth it |
| The way back | A lit road, and nobody jumps out | They stay lit |

This is a common recipe for a level: **show an idea where it is safe, use it where it isn't, then let the player own it.**

The wall is only fair because the key is next to it. A test checks that: every piece of grass at the camp can be reached
in the light, by somebody who arrives with nothing.

## 2. One rule instead of two

The first draft had two rules: light lets you see, and tall grass has creatures. So a lit road could still attack you, and
an unlit one could be harmless. Now the darkness *is* the tall grass. What you see on the screen is the rule.

| Lamps lit | Steps from the camp to Tallow | Of those in the dark |
| --- | --- | --- |
| None | 41 | 34 |
| All four | 41 | 6 |

Each lamp is a small investment: a risky detour now for a safe road later. The four vows are there for players who
haven't worked that out yet.

## 3. Warn before you hit

In chapter one, wild creatures only attack. The road should be harder, and the obvious idea is "sometimes they hit twice as
hard". But a big hit out of nowhere isn't difficult, it is bad luck. So they save up glory like you do, **where you can see
them**, and spend three at once. Designers call this a *telegraph*: the game tells you what is
coming, and leaves you one turn to do something about it.

A telegraph only works if there is an answer to it. You have several: switch to somebody who doesn't mind, knock it out first,
or dig in with a Potmole. But the first version of Dig In was a trap. It left 40% of the hit, and that wasn't enough to pay
for the lost turn. These are wins for a Potmole against another Potmole:

| When it digs in | 40% gets through | 25% gets through |
| --- | --- | --- |
| Never | 72% | 72% |
| When the other has 3 glory | 66% | **86%** |
| At the wrong moment | 50% | 55% |
| All the time, until it has 3 glory itself | 4% | 13% |

On the left, the clever move loses. A player who reads the warning correctly is punished for it, and learns to stop
reading. On the right, timing is worth 14 points, and hiding is still no strategy. **Both columns look fine in the code.** You
only find out by measuring.

## 4. A mechanic nobody sees doesn't exist

At first, wild creatures started with no glory, so the big hit came on turn four. Most fights were over by then:

| Lancelynx, level 8, against a level 8 Wickit | Starts with 0 glory | Starts with 1 |
| --- | --- | --- |
| Fights in which you see the big hit | 3% | 100% |
| Fights you win | 96% | 65% |

A whole system, written and tested, was invisible because of one number. When you add something, first ask how often it
actually happens.

65% sounds harsh, but that is for one creature on its own, with a player who ignores the warning.

It happened to us again much later, and a player had to tell us. *"What is the difference between the vows?"* The answer had been on the screen from the start: "It
yawns while glaring at you" wants a proper rest. But on a phone, one line in the stylesheet hid that sentence as soon as the menu with the vows opened, to save
some room. So on the screen most people play on, the choice had become a guess. Three things came out of that:

- **The hint is back,** in the one menu where it decides something.
- **The menu shows the odds:** what you get if you are right, and if you are wrong. It still doesn't say which is which. A test checks that they are what the dice
  use.
- **There is a page that explains it all,** for whoever wants to look something up. It takes its numbers from the rules, so it can't get old.

If somebody asks how a thing works, don't answer first. Look at their screen first.

## 5. A rule can tell a story

Tobin's creatures use the same battle system as everybody else, with three things taken away. They always use their first
move. They never save any glory. You can't make them a vow. Their row of stars is there, and it stays empty.

Nobody says "these creatures have given up". You fight them for five minutes and you know. This is the strongest tool
games have, and other media don't: the player doesn't hear it, the player works it out.

It also means that a sad battle has to be a good battle. Two kinds of simulated player keep it honest:

| Your team | Careful player | Any move, no glory |
| --- | --- | --- |
| Lancelynx alone, level 9 | 0% | 0% |
| Three young ones, level 6 and 7 | 16% | 0% |
| Four young ones, level 6 to 8 | 95% | 47% |
| Four, one of them grown up, level 7 and 8 | 98% | 69% |

So the door is "have a team", and not "be level 12". Real players are somewhere between those two columns.

## 6. A choice you can get wrong

After the duel, a Sootkit tears up its pact, looks at you, and waits. Two of the four answers lose it for good, and
both are kind: *welcome to the legend* and *you're free, go home*. Both also decide for it. Only *What would you like?* is
a question.

Losing something for good is a heavy tool. Three things make it fair:

- **The game has been teaching it since the first meadow.** Ask, don't assume. This is the exam.
- **It can't happen by accident.** The first option, the one you hit when you press Space too often, does nothing.
- **It isn't needed.** The story goes on, and so does the team. It costs you something you wanted, not something you must have.

## 7. Old saves, again

Players who had finished chapter one have a save without lamps and without a road. Version 4 of the save adds both, and the test
*lets somebody who finished chapter one walk straight on* loads one. A finished chapter is a promise to whoever played it.

## Exercises

1. **Move a lamp.** They are the `*` in `ROAD`, in `src/data/map.ts`. Can you find four places that leave no dark steps at all?
   Would that be better?
2. **Break the telegraph.** Hide the foe's glory: `showFoeGlory` in `src/ui/ui.ts`. Play three fights in the dark. Nothing about the
   rules has changed. What has?
3. **Add an answer.** Invent a move that *steals* glory. Who should have it, and which fight does it ruin?
4. **Write a fifth answer for the Sootkit.** It has to be kind, and it has to be wrong.
