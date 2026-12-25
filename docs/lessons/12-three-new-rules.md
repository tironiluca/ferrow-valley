# Lesson 12: three new rules

*Gives away how the cave, the mill and the gorge work. Not how you get through them.*

Somebody finished this game in forty minutes, and told us why: in some of the chapters there was practically nothing to do. We had been counting the wrong thing. Chapter three had four beats of story,
and so did chapter one. But in chapter one there is something to do between two of them: a cart to pull, clues to find, a mill to get going. In chapter three there was a walk.

So we counted again, and this time not what the story does but what *you* do. Then we built three places, one in each of the thin chapters.

## 1. A new place needs a new verb

You can make a game longer by adding more of the same. It takes an afternoon, and you can feel it from the other side as well. So each of the three got one rule that didn't exist before:

| Place | The rule | What it does to your head |
| --- | --- | --- |
| The Echo Cave | Somebody does everything you do, mirrored | You have to look at two places at once |
| The mill | There is water in exactly one of three channels | You don't solve it, you move it somewhere else |
| The gorge | You choose a direction, and something else decides where you stop | You think backwards, from the rock you would like to hit |

All three are one sentence long. **If you need a second sentence for the rule, you have two rules**, and one of them belongs in another room.

## 2. What the rule says about the story

A puzzle in front of a story is a lock. It gets better if it says the same thing as the story behind it.

- In the cave everything comes back to you: your voice, your steps, and in the end your whole team. Behind it there is a village that asks what you are doing here.
- In the mill, the water you get rid of is in somebody's way somewhere else. Then you go down to a cellar full of letters that somebody *put somewhere else*.
- In the gorge everybody goes up a hill together, and nobody can stop. The next thing that happens is that somebody is asked whether they would like to.

Nobody has to notice. But a place that has nothing to do with what comes after it feels like a waiting room, even to people who couldn't tell you why.

## 3. Generate, then choose

No room in here was drawn by hand. For each rule we wrote a small program that makes thousands of random rooms, solves every one of them, and throws most of them away. The important part is what you ask it for:

| Room | The shortest way | Positions | Dead ends |
| --- | --- | --- | --- |
| The first glass | 12 steps | 1,231 | none |
| The second glass | 23 steps | 1,141 | 1 in 130 |
| The mill | 47 steps, 5 levers | 248 | none |
| The first ice | 16 moves | 41 | none |
| The second ice | 19 moves | 2,091 | 86% |

Length is the first thing everybody asks for, and it is the least important. We asked for rooms where **the first idea is wrong**: where you have to walk away from the door, or give up a channel that you have only just got through. And we asked
the first room of each pair to have no dead ends at all, because that is where you are still learning what the rule is.

## 4. Look at the last column again

In the second room of ice, nearly everything you can do with the boulders is a mistake. That is normal for boulders. It would be fine on the waterfall, where nobody makes you go. But this one is on the way to the end of the story, and up there people are waiting.

**Hard is for the places you can walk past.** On the way of the story there has to be a second answer:

- at the pool, you can win a duel or throw a pebble,
- in front of the drain, you can win a duel or play the trumpet,
- in the mirror, your reflection has had enough after the fifth hole, and sits down on its mark,
- on the ice, there is a note at the kettle that tells you about some steps.

None of them is called "easy", and none of them is a menu. They are things that could happen there. Whoever uses them gets the same story, and leaves a few things lying around.

## 5. Everything on one screen

In most of the valley, the camera follows you. In these rooms it doesn't: they are small enough to fit on a phone in one piece. Half of what you do in the mirror happens on the other side, and a lever in the mill changes four places at once. You can't
plan around something you can't see. It is the first thing we would check in any puzzle: **can I see what I have just done?**

The channels have a colour, and they also have one, two or three strokes. About one man in twelve can't tell some of those colours apart. It costs nothing to say it twice.

## 6. Old saves

If you put a mountain in front of a village, what happens to the people who are in the village already? The rocks in the cave are gone, the rug in the Guild stays folded back, and there is a path beside the ice. **An update must never take
something away from somebody who has earned it.** All three places are open to them anyway, with everything that is lying around in there.

## Try it yourself

1. Take a chapter of your own game and write down what the player *decides* between two scenes. If the list is empty, you have found the place.
2. Think of a rule in one sentence that changes how walking works. Now make the smallest room in which it is a problem.
3. In `src/data/mill.ts`, change `AT_FIRST` to 2 and run `npx vitest run mill`. It will tell you whether anybody can still get to the drain, and what you have done to the puzzle.
