# Lesson 14: the way down

*Gives away all of chapter seven, and who the sixth legend is.*

A player had seen everything and wrote two sentences: *nice*, and *I think the story and the puzzles could be longer.* Longer is the easiest wish to misunderstand. You can make any game longer by putting the doors
further apart. This lesson is about what else it could mean.

## 1. Look for what is missing, not for what comes next

The story had an ending, and it was a good one. Anything after "and then they answered the letter" would have made that a chapter like any other. So we didn't ask what happens next. We asked what had been left lying around.

- Josper owes answers to a whole pile of pleas. What about the ones who died waiting?
- Somebody has been playing a board game with him for thirty-one years, and hasn't moved.
- An oxbow is half of a yoke. There were always two, and in six chapters nobody had asked about the other one. We hadn't either.

None of that is new. It was all in the texts already, and that is why the chapter feels as if it had been planned. **The best place to look for a sequel is the things you forgot to answer.**

And every epic has a trip to the underworld. It would have been odd if this one had gone without.

## 2. A punishment is a puzzle that nobody enjoys

Sisyphus pushes a boulder uphill, and it rolls back. That is a level with a bug in it. The whole chapter comes from this one thought:

| Who | What they can't stop doing | The rule |
| --- | --- | --- |
| Sisyphus | Pushing | Boulders again, but with twice as many moves as anything upstairs |
| The three Fates | Spinning | One thread over every square, once, past the beads in the right order |
| Lethe | Forgetting | The reflection from the cave, only that this one turns everything by a quarter |
| Orpheus | Not looking back | Every step is there once |

Two of the rules are old ones, harder. Two are new. The new ones come with an easy first room, and the old ones don't need one.

## 3. How do you make a puzzle longer?

Not by making the room bigger. A big room is mostly walking. What makes a puzzle long is the number of things you have to do *in the right order*, and what makes it good is that you can see why the first idea doesn't work.

A small program drew the rooms, the solver from [lesson 9](09-slower-and-over-the-wall.md) played them, and we kept the ones that took the most pushes for the fewest squares:

| Room | Shortest way |
| --- | --- |
| The hill | 22 pushes |
| The top of the hill | 35 pushes |
| The third cloth | 47 squares, every one of them once |
| Lethe, the far bank | 37 steps, and your other self has four holes to fall into |
| The last stairs | 33 steps, four candles, and nothing behind you |

## 4. Take back a step, not the evening

Long puzzles have a price: a mistake at push 30 costs 30 pushes. Up to here, the only way to undo something was to start the room again, and with 12 moves that is fine. With 35 it is a punishment, and there was already
somebody in that room who had one.

So there is a round arrow now. It takes back one step, as many times as you like. People worry that this makes puzzles too easy. It doesn't make them *easier*, only less *expensive*: you still have to find the way, but you are
allowed to think with your hands. We liked it so much that all the older rooms got one as well.

There are two exceptions, and both are on purpose. On the loom you don't need it, because walking back undoes the thread by itself. And on the stairs there isn't one, because of what the stairs are about.

## 5. When the rule is the story

You could write *Orpheus lost her because he looked back* on a sign. Or you could take away every step behind the player, and then let them hear footsteps.

At the top you are allowed to look. That is a choice with two options, and both of them do the same thing, because nobody at that point would want a game that lets them go up without looking. **A choice can also be there to give
you a moment.**

## 6. Five answers, and no names

None of the answers says who it is for, so you have to look at people instead of at a list. Every one is right for one of them and wrong for four. A wrong one costs nothing and gets a line of its own: they listen to the end, and it wasn't for
them. **If being wrong is never embarrassing, people dare to guess, and guessing right feels like having known.**

## Try it yourself

1. Write down three questions your own story never answered. Which of them would *somebody in the story* like to know?
2. Take a figure from a myth that has to do something for ever. What is the rule? Could you win?
3. In `src/data/below.ts`, move one boulder and run `npx vitest run below`. It will tell you whether Sid still has a hobby.
