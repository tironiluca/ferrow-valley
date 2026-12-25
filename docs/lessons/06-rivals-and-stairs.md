# Lesson 6: rivals, stairs and faces

*Some spoilers for chapter three.*

Until now, everybody who fought you either had no plan (wild creatures) or somebody else's plan (Tobin's four). This lesson is about people who
want to win, about measuring how far you have come, and about why we had to draw everybody again.

## 1. An opponent who thinks, but not too well

A rival looks at every move it has, works out what each would do to you, saves up glory and spends it. That is easy for a computer, and it is the
problem: something that always finds the best move isn't a character, it's a calculator. So a rival spots it about seven times out of ten.
The rest of the time it does what it feels like. Three things came out of that:

- **You can plan, but you can't be sure.** That is the same deal the dice offer you.
- **It plays by your rules.** Same moves, same glory, same limit of three. When you lose, you can see why.
- **It tells you what you are in for.** *Three creatures, up to level 15.* Losing is only a lesson if you could have known.

## 2. Difficulty is a gap

"Hard" doesn't mean that people lose. It means that **playing well matters**. So there are two simulated players: a careful one, who picks the right move and
uses glory, and a careless one, who presses buttons. For every keeper on the stairs, a test sends both down four levels too early:

| | Has to win |
| --- | --- |
| The careful one | more than 55% of the time |
| The careless one | less than 85%, and at least 10 points less than the careful one |

If both always win, it is a corridor. If both always lose, it is a wall. The gap between them is the game. See the tests called *can be beaten four levels
early by thinking, and not by pressing buttons*.

## 3. Showing progress means deciding what counts

The progress page shows a **waterfall chart**: every bar starts where the one above it stopped, so you can see what the total is made of. You may know it from
finance reports, where it explains how last year's profit turned into this year's. Here it explains your legend.

The chart was the easy half. The hard half is one line of code, `WORTH` in `src/core/progress.ts`:

| The Labours | The story | The Roll of Honour | Other duels | Everything else |
| --- | --- | --- | --- | --- |
| 30 | 24 | 16 | 10 | 20 |

Those numbers are a statement. Make the Roll of Honour worth 60, and you have told every player that this is a game about collecting. **People do what the bar
rewards,** even when they were enjoying something else. So before you add a progress bar, ask what you would like people to do if there were no bar.

Two small rules keep it honest. It never goes down, whatever you do, and it only counts whole points, so that the bars add up to the number at the bottom.

## 4. What gives a face a soul

A player said that the people in the valley looked as if they had none. The people had the right number of pixels and the right shading, and it was true. What was
missing wasn't detail:

- **A shape of their own.** Fill in everybody in black: can you still tell who it is? The Hero's plume is taller than the career.
- **Eyebrows with an opinion.** Eyes say where somebody is looking. Eyebrows say what they think about it.
- **Something in their hands.** A basket, a spear, a scroll that is upside down. You know what somebody does before they have said a word.
- **Less texture, not more.** The world behind them is full of it. People are flat colours with one hard shadow, so they are what you look at first.

## 5. A rule turned round

For two chapters, tall grass means that you go looking for creatures. In the High Meadow there is none. They come to you, walk round you once, and decide. Nobody
explains it, and most players will feel it before they notice it. A rule that somebody has learned by heart is the best stage you have: **you can say something
by changing one thing about it.**

## Exercises

1. **Tune the wits.** Set `RIVAL_WITS` in `src/core/battle.ts` to 1, and then to 0.4. Fight Wilmot both times. Which one is more fun to lose to?
2. **Move the points.** Change `WORTH` so that lamps are worth 30. Play for ten minutes. What did you do differently?
3. **Add a challenger.** An entry in `src/data/challengers.ts`, a place in `src/data/story.ts`, a few lines in both languages. The compiler and the tests will tell you what
   you forgot.
4. **Draw somebody.** One entry in `LOOKS` in `src/art/folk.ts`. Start with the eyebrows.
