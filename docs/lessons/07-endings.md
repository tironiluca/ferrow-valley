# Lesson 7: endings, and rules that break

***Spoilers for the whole game, the last page included.** Play it first. It is short.*

For three chapters we have been adding things: creatures, vows, light, rivals. An ending works the other way round. It spends what you have saved. This lesson is
about how to take something away, when to keep quiet, and what to do with a final battle when there is nobody to fight.

## 1. Rules are promises, so you can break them once

A player doesn't read your rules. They learn them by heart, with their hands, and after a few hours a rule feels like a fact. That makes it the strongest thing you
have for telling a story, because a broken rule isn't something that you are told. It happens **to you**:

| For three chapters | And then |
| --- | --- |
| The cat follows you, and walks around the rug | It walks across the rug, and it isn't following you |
| A line at the bottom tells you what to do next | *Nobody tells you what to do any more* |
| There are three vows, and one of them is right | None of them is |
| If you keep asking, they say yes in the end | *No* |

Each of them works only once, and only because it was true for so long. If the line at the bottom had been missing now and then before, nobody would have
noticed that it was gone.

## 2. How to take something away

Lancelynx leaves in chapter four, with everything you have taught it. Players hate losing things, and they are right. Four decisions make it a story and not a theft:

- **You could have seen it coming.** It walked around that rug from the first minute.
- **You can see what is missing.** Its place in the party isn't filled up. It is crossed out, and nobody else can have it.
- **Nothing is broken.** Its levels, its moves and its gifts are kept, and the progress page still counts them. The loss is in the story, and not in the save.
- **Nobody gets stuck.** If it was the only creature you had, somebody is waiting on the doorstep. A test plays exactly that case.

The third one is worth a rule of its own: **hurt the character, not the player.**

## 3. The quiet part

The cellar has no battle, no arrow and no joke. In a game full of jokes, that is what makes it loud. We didn't add anything to that room. We took everything
out that was in all the others.

The room does the rest by its shape. It is one long corridor with a single lamp at the far end, so you can't get to the person without walking past the shelves.
Nobody has to say how many there are.

## 4. An exam that nobody announces

In chapter five there is no translator any more. A creature acts out what is on a piece of paper, and you say what it means. That sounds like a new system, but it is the oldest
one in the game: since the first meadow you have been reading behaviour to find out what a creature wants. So the exam doesn't need a tutorial. And if you get it wrong, you
get a scene and not a penalty, because a player who is afraid of mistakes stops looking and starts guessing.

## 5. A battle without an enemy

The last battle had to feel like a battle, and there was nobody to beat. So we asked what a battle is made of, and kept those parts:

| In a battle | On the dam |
| --- | --- |
| An enemy who hits you | A river, which gets stronger every hour |
| A warning that you can answer | You see what comes *next* |
| Elements | The same ten |
| Glory: now or later? | The same glory, but everybody shares it |
| Your best six | **Everybody**, and nobody gets a second turn before all the others have had one |

The last line does the work. "Who is strongest?" is an easy question, and you have answered it for three chapters. "Who can wait?" is a new one, and you can only answer it if
you look at your whole team. It is also the first time that it matters how many you asked, which is what the game was about.

And then it has to stop. In chapter three the Tollwether gave you its bell, and in our first version that was the last you heard of it. A player asked for it to be
rung here. They were right: whatever you put into somebody's bag is a promise as well. For forty years that bell has meant *get up*. At dawn on the dam it is rung
once more, and everybody sits down. There is no button for it and it changes no number. It only had to be the same bell.

## 6. Letting people fail without sending them away

You can't lose the night. When the wall gives, the Oxbough holds it, and you go on. Is that cheating? Look at what is at stake. In a normal battle, losing costs you a short walk, and that is fine,
because you'll want to try again. Here, you have just been told *thank you for asking*. A screen that says *try again* would be the worst joke in the game.

So the cost is a different one. You see somebody who wanted to rest get up again, because of you. The numbers say that this is not a formality: thinking ahead keeps the wall
standing in more than nine nights out of ten, and picking at random in about five.

## 7. Ending on a button

The last thing that happens is that you open a letter. The game could do that for you. It doesn't, because then it would be the Hero who has learned something. **The player has to press it.**
Ask yourself of every important moment in a game: who is doing this, the character or the person holding the phone?

And we never show what the letter says. You'll have thought of somebody. We couldn't have written that.

## Exercises

1. **Break a rule on paper.** Write down three things that every player of your favourite game knows by heart. For each: what would it mean if it stopped being true, once?
2. **Make the river harder.** `RISING` and `HIGHEST` in `src/core/night.ts`. Then run the tests. Which one complains first, and what is it protecting?
3. **Hide the forecast.** Take the *Next* out of `showNight` in `src/ui/ui.ts`, and play the night again. What kind of game is it now?
4. **Write a sixth plea.** An entry in `PLEAS` in `src/data/story.ts`, an act, two wrong readings and a right one. Who hasn't been asked yet?
