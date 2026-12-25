# Lesson 13: things nobody has to find

*Says how secrets work, and gives one of them away. The others are in `src/data/secrets.ts`, for whoever can't help it.*

## 1. A secret is a conversation with somebody curious

Everything else in this game says what it wants: a line at the bottom, a mark on the map, a number on a bar. A secret is the opposite. It is a promise that **you can try something nobody told you to try, and somebody
has thought about it**. It takes one line of text to make that promise, and after that people look at everything a bit more closely, including the things where there is nothing.

That is why it pays. Hardly anybody finds a given secret. Everybody feels that there might be one.

## 2. Never give the same answer twice

There is a scarecrow in a field. If you talk to it, it is a scarecrow. If you talk to it again, it is *still* a scarecrow, but the sentence is a different one. That is the whole trick:

| What you do | What the game says | What you think |
| --- | --- | --- |
| Talk to it | It's a scarecrow | It's a scarecrow |
| Again | It's a scarecrow, and you've said good morning to it | Somebody wrote a second line? |
| Again | A little straw comes out of its sleeve | There's something here |
| Again, a few times | It gets less and less good at being a scarecrow | *I knew it* |

Most games repeat themselves as soon as they have nothing more to say, and players have learned what that means: you can stop now. So **the first line that isn't repeated is the hint**. You don't need another one, and you should never need a guide.

The other half: if there is nothing more to come, repeat yourself. It would be mean not to.

## 3. How often is often?

Between five and nine times. Fewer, and it happens to people who press the button too often by accident. More, and you are testing patience instead of curiosity.

If you can, let the number mean something. One of them had a number pinned to it once, and that is how many visits it takes. Another one writes "until six" on a slate. Nobody has to notice, but whoever does will tell somebody.

## 4. What do you get?

Something you'll be glad of, and nothing you need. All the creatures you can win over like this are good company: a grade between B and S, a few levels behind your best, so that they can come along right away.
None of them is a legend. If the best creature in the game were behind a scarecrow, everybody would have to look it up, and then it isn't a secret any more, it's a chore with a rumour attached.

**The present is the last line, not the creature.** The scarecrow has been standing in that field since the night when everybody left. Nobody had told it. You get a creature for that, but it isn't what you'll remember.

## 5. It must not break anything

- **It fits the story.** In this one, creatures come if you ask them and leave if you assume. So nobody here is caught, or bought, or rewarded for being clicked. They have been doing something the whole time, and one day they would rather do it with you.
- **It takes nothing away.** You can still have a duel with somebody who is thinking about coming along. There is a test for that.
- **It doesn't get in the way.** If you press the button at the end of a conversation once too often, nothing should happen. The game waits for a moment before it believes that you meant the cat.
- **It doesn't count.** There is no "2 of 9 found" anywhere. As soon as there is a list, people who didn't care are missing something.

## 6. Somebody else's day

A few things only happen on certain days of the real year. It is the cheapest way there is to make a game feel as if somebody were at home in it. Two rules: they never matter, because half of the players will never open the game on that day,
and next year it all happens again, so nobody has missed it for good.

## Try it yourself

1. Pick the most boring object in your game. Write five lines for it. The third one is where it has to turn.
2. Find out what your game says when somebody does the same thing ten times. That is what your most curious player gets to read.
3. In `src/text/secrets.en.ts`, add a visit to one of them, and run `npx vitest run secrets`. It will tell you whether that number was allowed to change.
