# Lesson 11: rooms that teach

*Gives away how to get through the pyramid, and what is on top of it.*

There was a pyramid behind the thorns from the first day, with stairs, a door at the top and moss on it, and no way in. At the end of the story a player walked up to it and expected to be able to visit it. That is
the best kind of complaint. A place that looks as if it had an inside is a promise, and somebody had waited six chapters for us to keep it.

This lesson is about dungeons: why a room should have one idea, how you explain a rule without explaining it, and what you do with somebody who is stuck.

## 1. One room, one idea

| Room | The idea | What you already know |
| --- | --- | --- |
| Six lords | Look before you talk | Everything |
| The counting floor | Read the floor | How to walk |
| The dark house | Two wonders in the right order | Boulders and leaps, from the Waterfall |
| The jaguars | A fight, or a dinner | Duels, and what a stew is for |
| The roof | Show that you were paying attention | The four rooms below |

A room with two new ideas is a room in which nobody knows which of the two they got wrong. So the first two rooms bring something new and ask for nothing else, the third brings nothing new and makes it hard, and the
last one asks what you have seen. Most good dungeons have this shape: **introduce, combine, examine.**

## 2. Teach the rule, not the answer

The floor counts the way the Maya did: a dot is one, a bar is five, a shell is nothing, and from twenty on there is a second digit above the first. A stone next to the stairs says so in three lines. It doesn't say which
way to go.

- The first floor counts from 0 to 9, so you learn the signs where a mistake is cheap.
- The second counts from 11 to 22, because of **twenty**. By then you are sure that you know how it works: add a dot, and when there are five of them, make a bar. After nineteen that stops working, the number moves up a
  floor, and there is a shell where you didn't expect one. You only learn a rule properly at the place where your own version of it breaks.
- Between the two there is solid ground, and that is where you start again. Whoever has understood something shouldn't have to prove it twice.

We didn't draw the floors ourselves. A program made several hundred thousand of them and threw away every one with a shortcut, and then we took those on which the plate next to the right one is the one you would have
been sure about.

## 3. A puzzle nobody can get lost in

The dark house has two rivers, three boulders and stones that sink once you have stood on them. Our solver, which has done nothing else since [lesson 9](09-slower-and-over-the-wall.md), says:

- 35 steps, and there is no way with only one of the two wonders,
- about 12,500 ways the room can look, and **more than a third of them are dead ends**.

A puzzle needs dead ends, or it is a corridor. It is only unfair if they cost you something. Here you walk out, come back in, and every boulder is where it was. And then we asked the solver the question that is easy to
forget: *can you get out again from the other side?* You couldn't. So when you arrive, somebody lays planks behind you.

The first version had bats in it, and a fight every few steps, because caves have bats. We took them out as soon as we had played it. **You can't hold a plan in your head and defend yourself at the same time.** They move in
once you are done.

## 4. Two answers to the same question

A jaguar is lying across the only step. You can fight it, and it is a proper fight, or you can give it a stew. The stew isn't the clever solution and the fight isn't the stupid one: they cost different things. One takes a
good team, and the other takes dinner.

If you have neither, there is a bag in the corner of the same room. When only one door leads on, **the key belongs on this side of it.**

## 5. Why a riddle

Until now, a legend asked one question: how strong are you? You answer that with hours. Now each of them asks five others first, and you answer those by having looked around. Itzamnesia asks about the rooms you have
just come through: how many of the lords were at home, what comes after nineteen, what you heard in the dark, what the jaguar really wanted, how many steps there are. For the others there is a book on the shelf in the Guild, which nobody makes you read.

The questions are also the quickest way to say who somebody is. A dragon that has given everything away wants to see you put down your purse, and gives it back. A kraken that has been laying the table for nine hundred
years doesn't ask for anything, and one of its candlesticks is empty. **If a riddle would fit any monster, it isn't finished.**

It used to be three questions each. A player asked for more, and we found out that three is a password and five is a conversation: there is room for one question that is only there because you would like them.

A wrong answer costs nothing except for the way back to the first question. It is an examination and not a lottery, and in an examination you may think for as long as you like.

## 6. Borrowing from somebody

The rooms are from the *Popol Vuh*, the book of the K'iche' Maya: the lords made of wood, the house of darkness, the house of jaguars. The pyramid is a small, crooked relative of the one in Chichén Itzá, where the shadow of a
snake comes down the stairs twice a year. The numbers are real ones, and you can write your age with them.

Two things we try to keep to. **Say where it is from**, because it belongs to people who are still around, and there are about a million speakers of K'iche' today. And **leave the joke on the Hero**: nobody in the room is ridiculous, except for the one
who bows to a piece of wood.

## Try it yourself

1. Write your age with dots and bars. Then the year.
2. Look at the last dungeon you enjoyed. What was the one idea of each room? If you find two, was it the room you got stuck in?
3. In `src/data/houses.ts`, change one letter of `DARK_HOUSE` and run `npx vitest run pyramid`. It will tell you if anybody could still get through.
