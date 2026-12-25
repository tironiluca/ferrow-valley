# Lesson 2: catching and growing

Play until something evolves before reading this. It takes about four won battles with a Thatchling in front.

## 1. Loops inside loops

Lesson 1 had one loop. A game that keeps you playing has several, of different lengths, running at the same time:

| How often | Loop | What you get |
| --- | --- | --- |
| Every turn | Pick a move | A hit, and 1 glory |
| Every battle | Win, or find a new colleague | XP, a blank vow, perhaps a friend |
| Every battle or two | A level | A leap in one of its stats, sometimes a new move |
| Every handful of battles | A creature grows up | A new shape, a new entry in the Roll of Honour |
| The whole game | The Roll of Honour, the story | "Who else is out there?" |

"Just one more" happens when a longer loop is nearly done at the moment a shorter one ends. The thin blue XP bar is
there for exactly that: it shows you how close you are.

## 2. Catching is a bet

A vow is used up whether the answer is yes or no. These are the real chances for a wild Thatchling:

| Its condition | Right thing, plain vow | Right thing, gold-edged vow | Wrong thing, plain vow |
| --- | --- | --- | --- |
| Fresh | 15% | 37% | 5% |
| Half its HP | 59% | 95% | 19% |
| Nearly beaten | 94% | 95% | 30% |

- **Vowing the right thing is worth about three vows.** Watching beats spending, and that is pillar 2.
- **Waiting is a risk too.** One hit too many, and it leaves. That tension is the whole mechanic.
- **The gold-edged vow is wasted on a tired Thatchling,** where 94% was already fine. On the tired legendary it turns 40%
  into 95%. Nobody tells the player that. Discovering what a rare thing is *for* is a pleasure, so don't explain it away.

**Never let the player get stuck.** If vows could simply run out, a careless player would have to start again. The desk
in the Guild always fills you up to eight, for free. The cost is the walk.

## 3. Honest suspense

After you hand over a vow, the creature reads it in up to three beats before it decides. Those beats come from the real
roll: three means yes, two means you were close. Many slot machines show near misses that never happened, because "almost"
keeps people paying. It works, and it is a lie. Here a near miss is information: try again, you are close.

## 4. Numbers that grow

- **A level** gives a little of everything, so you never regret one.
- **A leap** is 4% in one of seven stats, on top. It comes by itself with a level, and dice decide where it goes. The dice are loaded: what a
  creature is good at comes up more often, so a quick one usually gets quicker, and now and then somebody surprises you.
- **A lesson** loads them a bit more. Whoever stands in front learns from the creature it beats: ten bats, and the next leap is probably in
  Speed. Pokémon calls these *effort values*. There they are a secret, and here the Roll of Honour says who teaches what.
- **The bench earns half.** With nothing, you would only ever use one creature. With everything, it wouldn't matter who fights.

The danger is the **grind**: repeating something that stopped being interesting because the number has to go up. A test
guards against it, *gives you the first evolution within chapter one, without grinding*: five battles at most.

Leaps used to be points that you handed out yourself. It looked like a decision. But with six in the party that was a form to fill in after
every battle, and nearly always with the same answer. **A choice that is always the same isn't a choice, it's a chore.** Now it is a small
surprise instead, and two Thatchlings still grow up differently. The choices that were interesting are still yours: who comes along, which five
moves, which skills, and who fights whom.

### The grade that lied

A player had two Beamoths. The one with an S looked worse than the one with a B, only three levels apart. Nothing was broken. The grade is what
somebody was *born* with, and a leap is worth almost as much as the whole distance between a B and an S. The B had taken twelve of them in the one stat it
fights with. There were two real mistakes behind that question, and neither was in the numbers:

1. **The page showed the birth in big letters, and the life in small ones.** Now there is a second number next to the grade: Strength, all eight
   stats added up. The bars have three parts: born with, leaps, and what is still possible.
2. **Late arrivals never caught up.** Creatures in the wild take fewer leaps, and nothing gave them back. So the best grade in the game was worth less than
   an early start. Now three wins make up for one missed leap.

Then the same player came back, and was right again: *with Strength I still can't compare two of them, unless they have the same level.* A number that
grows with time mostly measures time. So there is a third one, **at level 100**: the same creature, with the same birth and the leaps it already has, and the ones
that are still to come spread the way the dice are loaded. The two Beamoths are 310 and 318 today, and 682 and 665 at the top. Same question, opposite answer, and
now you can see both at once.

In SQL terms: never compare two totals over different periods. Bring them to the same period first.

**When a player says a number is wrong, first find out what they expected it to mean.**

## 5. Evolution

It is one of the strongest rewards there is, because everything changes at once: shape, name, moves, stats. So it gets its
own scene, built like a joke: **anticipation** (the shapes trade places, faster and faster), a **pause**, then the **reveal**.

Two decisions behind it:

- **It asks you first.** In a game about asking, the creature has to be the one who asks here. "Not yet" is a real answer.
- **One creature won't.** Take Lancelynx to level 10. A rule that is broken exactly once stops being a rule and becomes a story.

An evolved creature beats its younger self more than 85% of the time, but the elements still decide: a Lampyre almost
never beats a Weirwolf.

## 6. Three bugs worth knowing

1. **Two of the same.** For a while you could only have one of each kind. It sounded simple. But a Thatchling grows into a Gableback, then you
   recruit another Thatchling, and that one grows up too. So the rule became one of each *family*, and then it became nothing at all: now you can have
   as many as you like. But two of a kind still caused one more bug. They shared one portrait on the team page, so one of the two was
   always invisible (`unshared` in `src/ui/ui.ts`).
2. **An empty party.** Lancelynx had fainted, and everyone healthy was sent home: the next battle had nobody in it.
   See `canSendHome`.
3. **Old saves.** Every new system changes what a save looks like. `MIGRATIONS` in `src/state.ts` upgrades them one version
   at a time, just like database migrations. Once a version is out, its step is never edited again.

None of these is about graphics or balance. They come from two good systems meeting each other. Whenever you add a third,
ask what it does to the first two.

## Exercises

1. **Tune it.** Double `TRAINING` in `src/core/formulas.ts` and run `npm test`. Everything still
   passes. Is that right, or is a test missing? If one is missing, write it: what should leaps never be able to do?
2. **Add a vow.** A "New Year's vow" in `src/data/creatures.ts` (the compiler then lists everything else it needs): weak,
   but it comes back when it is refused. What does it do to the decision?
3. **Give Ballotross an evolution**, or explain why she shouldn't have one.
4. **Design a rule.** Two creatures that evolve only while travelling together. How would a player find out, without a guide?
