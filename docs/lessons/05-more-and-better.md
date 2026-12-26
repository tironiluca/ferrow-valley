# Lesson 5: more, and better

Ten elements, a hundred levels, a hundred creatures, five moves each. It is easy to add numbers to a game. This lesson is about
adding them without making every single one worth less.

## 1. Points need somewhere to go

The first version gave out a skill point after almost every battle, and had six skills to spend them on. After an hour the
counter said *14 to spend*, and nothing in the game wanted them. A player spotted it with one screenshot.

A resource has **sources** and **sinks**. When the sources win, the number stops meaning anything. There are two ways out: give
less, or ask for more. Giving less feels like a punishment, so the sinks grew:

| | Before | Now |
| --- | --- | --- |
| Skills | 6, bought once | 14, most in three ranks that cost more each time |
| Everything together costs | 6 points | far more than any playthrough pays |
| Slots | 3 | 5 |

Points decide what you *can* do. Slots decide what you do *today*. A test makes sure that you can never afford everything
(*cost far more than one adventure pays, so you have to choose*): once you can, the choice is over.

### When the shop is empty

We wrote it down as a rule: all skills together cost far more than anybody will ever have. It was in a comment, and there was a test for it. The
test counted creatures. It didn't count what somebody does who likes the game: go on playing.

> I've unlocked all of them, but I'm still earning points.

A currency makes a promise each time it goes up. If there is nothing left to buy, the promise is broken, and it is broken at the worst moment,
to the player who has been there the longest. There are two ways out, and it takes both:

- **Something new, late.** Four skills that nobody mentions before the dam, about as expensive as all the others together. They don't make a hit
  harder, because by then you hit hard enough. They change whom you meet, what a fight teaches, and what is left in the satchel.
- **Something endless.** Offerings: points for candles, figs and golden vows. It is never the best thing to do with a point while there is a skill to learn, and
  it is always something. Economists call it a *sink*. Every currency needs one at the bottom.

And the small thing that annoyed most: the red badge on the menu button went on saying "6 to spend". A badge is somebody tapping you on the
shoulder. Now it stops when there is nothing left to learn.

### When a skill has done its job

*Old Sagas* makes the legend in the tall grass more likely. Then she joins you, and from that moment the skill does nothing at all. It still sat in one of the
five slots, it still said "twice as likely", and the shop still sold the next rank. Somebody sent a screenshot of it and asked what it was for.

It wasn't a wrong number. It was a rule that ends, with nobody there to say so. Look for these: a reward for something you can only do once, a key after the door is
open. You can refund it, or hide it, or give it a second job. A second job is the friendliest, if it is the same idea: the sagas now make the
rarest creature of every place more likely (`favourRare` in `src/core/encounter.ts`), and the text changes on the day she joins.

## 2. Two of a kind are not the same

Every creature is born with gifts: each stat is somewhere between 80% and 120% of what is normal for its kind. The average of
those is its grade.

| F | E | D | C | B | A | S | S+ |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 4% | 11% | 19% | 33% | 19% | 11% | 3% | under 1% |

Three decisions make this fun and not cruel:

- **The grade is a secret until somebody joins you.** Before that, the plate says *?*. If you could read it in the grass, you
  would walk away from most of the valley, and this is a game about asking people anyway.
- **You can guess.** Everybody has a glow in battle, and a better grade burns brighter. Pillar 2: watch, then decide.
- **A bad grade is a nuisance, not a sentence.** An F starts about a tenth below normal. Three levels make up for most of it.

This is also why **you may have as many of a kind as you like**. There used to be a rule against it. It protected you from boredom when
all Thatchlings were equal. Once they weren't, the same rule only stood between the player and a better Thatchling, so it went.
Rules have a job. When the job is gone, let the rule go too.

### Three kinds of better

For a long time there was one thing that made a grade better, a spark, and it was always worth exactly one grade. A player noticed, and
was bored by it. They were right: if you know the result before you press the button, the button is only paperwork.

Now there are three, and the difference is not the size:

- **A spark is certain.** 3% on everything. Keep it for somebody who is one step away from an S.
- **A candle is a gamble.** Between 1% and 9%. Sometimes nothing happens, sometimes it is three grades, and both make a better story than one.
- **A lantern is a question.** It takes the two weakest gifts to the top. On somebody who is good at everything it does little. On
  somebody with one terrible flaw it does more than anything else in the game. So you have to go and look at your people first.

And once you can have many, you need a way to have fewer. On the Guild page you say which grade you are looking for. Anybody below it can be let
go, one at a time or all at once, and nobody is ever gone without a question first.

## 3. A circle is easy, a net is work

With three elements, everybody beats one and loses to one. It is a circle, and you learn it in a minute. With ten, a circle
would mean that nine matchups out of ten do nothing. So every element (except plain) **beats two and loses to two**, and nobody
ever beats somebody who beats them back.

- **The reasons matter more than the arrows.** *Brew turns water into tea, and professors into poets.* You remember the joke, and the rule
  comes with it. The chart in the menu shows one reason per element.
- **Say it where it is needed.** Your move buttons say *weak here* or *strong here*. Nobody should have to learn a table by heart to
  press the right button.
- **Everybody needs an answer.** A test walks through all families and fails if one of them can never learn a move that gets
  through to whoever resists it.

Try to draw the net yourself in SQL: one table `beats(winner, loser)`, eighteen rows. "Two out, two in, no pairs" is three queries, and the test
in `tests/design.test.ts` is exactly those three.

## 4. Learning means choosing

Every family has something new to learn all the way to level 85: every few levels at first, about every dozen later on. But only
five moves come to mind in a fight. When a sixth comes along, the game asks which one goes. It is the same trick as the skill
slots, and it is the oldest one there is: **a limit creates the decision.**

What is different here is that nothing is lost. Whatever you leave out stays in the drawer, and you can swap it back in the
menu, for free. Permanent choices make careful players stop playing and open a guide.

## 5. An attack in three beats

Watch one attack slowly. It has three parts, like any joke:

1. **Anticipation.** The attacker leans back. With glory, light gathers first. It takes a tenth of a second, and it tells you who is about to move.
2. **Contact.** Something arrives, and everything stops for a moment. Stronger hits stop for longer.
3. **What is left.** Sparks fall, rings fade, and the game already goes on underneath. Nobody ever waits for an ending.

There are two hundred moves, and nobody painted two hundred animations. Each is a **gesture** (a bite, a wave, something that falls on your head) in the colours
and particles of an **element**. Thirteen gestures times ten elements is 130 looks for the price of 23. See `src/data/strikes.ts`: it is only data,
and a test checks that what an element teaches never looks the same twice.

People who prefer reduced motion get none of it. The words say everything that the picture says.

## 6. Borrow the mood, not the character

"Could it look like that film?" is a good question, and there is a good answer and a bad one. What you can learn from work that you love is **how it does
things**: big skies, grass that moves, light from one side, blue windows with a thin pale edge, food that looks delicious. What you can't take
is **what it made**: characters, places, names, music. A style is a set of decisions, and you can make those yourself. A character is
somebody's work.

The same goes for real cultures, and more so. A few creatures here owe something to the Maya world: a jaguar (*b'alam* in
several Mayan languages), step pyramids, maize, cacao. **Quetzalcoatl** is the Nahuatl name, used by the Aztecs among others. The Maya called the
feathered serpent **Kukulkan**. It takes two minutes to look up, and it is the difference between influence and wallpaper. And the joke stays where it always
is in this game: on the Hero.

## Exercises

1. **Count.** After ten battles, how many skill points do you have, and what can you buy? Change `SKILL_POINTS` in `src/state.ts` so that it feels
   better to you. Which test complains first?
2. **Add a gesture.** A hug, perhaps. One entry in `src/data/strikes.ts`, one function in `src/scenes/Strikes.ts`, and the compiler shows you the way.
3. **An eleventh element.** Which two would it beat, and why? If you can't find two funny reasons, you have your answer.
4. **Remove something.** Find a rule in this game whose job is gone.
