# Lesson 1: from rules to a game

Play chapter one before reading this. The rest will mean more.

## 1. The loop

A game is a small cycle that you want to repeat. Here: walk, meet, spar, make a vow, get stronger, go further.
If one lap is fun, you have a game. If it isn't, more content will not save it. That is why this repo has
a few finished chapters and not ten empty towns.

## 2. Interesting decisions

A choice is interesting when no option is always right and you can make an informed guess.

| Choice | Boring version | What this game does |
| --- | --- | --- |
| Recruiting | Throw a ball, hope | Read the behaviour, pick one of three vows |
| Attacking | Always the strongest move | The strong one is resisted here, so the weak one is better |
| Glory | "Press for more damage" | Spending also costs you the next one, so *when* matters |
| Skills | Collect them all, use them all | Five slots |

Notice the pattern: **a limit creates the decision.** Take away the five slots and skills become a checklist.

## 3. Luck

You asked for skills that change the randomness, so here are the tools. All of them are in this repo.

- **Weights** (`src/data/map.ts`): how common each creature is. It works like a weighted `ORDER BY random()`.
- **Advantage** (`rollLuck` in `src/core/formulas.ts`): roll twice, keep the best. The average goes from 0.50 to 0.67,
  but the maximum stays the same. That makes it much safer than "+30% damage". Steady Hand uses it.
- **Disadvantage**: the same thing, keeping the worst. Floodgate does this to the enemy.
- **Pity timer** (`legendaryChance` in `src/core/encounter.ts`): the chance grows every time you miss. With a flat 3%,
  one player in twenty would still be looking after 98 encounters. With the timer, 95% have met her within 22.
- **Grace period** (`rollEncounter`): four safe steps after each battle. Truly random encounters *feel* broken,
  because sometimes two come in a row.

The lesson: players don't experience probability, they experience streaks.

## 4. Walls and doors

Nothing stops you from walking into the reeds with only Lancelynx. You will probably lose, because tide beats ember.
Bring a Thatchling and it is easy. That is a **soft gate**: the player finds the key by understanding the game.
The wooden gate up north is a **hard gate**: it simply stays shut until the story says so. Use hard gates for the
plot and soft gates for teaching.

## 5. Balance is measured

The rules don't know about the screen, so a script can play thousands of battles in a second (`npm run balance`).
Three things it caught while this chapter was being built:

1. **One level decided everything.** In an even match, being one level behind meant a 1% chance to win. The first two
   fixes barely helped, because they were guesses. Trying variants against the real rules showed two causes:
   levels grew too steeply, and damage had so little randomness that the same side won every time.
2. **A broken combo.** Boosted opening hit plus Long Shot won in exactly 1.0 turns. Fun once, then the only thing
   anyone does. Early Bird now gives 1 glory, not 2.
3. **A wall that had become a door.** Adding glory took Lancelynx's chances against a level 5 Weirling from 9% to 38%.
   The reeds are home to higher levels now.

The intentions are written down as tests in `tests/design.test.ts`. When one fails, the question isn't "what broke?"
but "did I mean to change the game like this?"

Numbers can't tell you whether something is *fun*. For that, watch somebody play and don't help them.

## 6. Juice

When a hit lands, the sprite flashes white, the screen shakes, and everything stops for a moment. Stronger hits get
more of it. None of that is a rule, and yet the battle feels dead without it. To see for yourself, make `impact()` in
`src/scenes/BattleScene.ts` return immediately, and play one battle.

## 7. How it is built

- `step(state, action, rng)` in `src/core/battle.ts` is a **reducer**, as in NgRx. It resolves a whole turn at once
  and returns the new state plus a list of events. The scene then plays the events as animations.
- `rng` is **injected**, like a clock, so a seeded one makes any battle repeatable.
- Skills never appear in the formulas. Each one edits a `Modifiers` record, and the formulas read only that
  (`src/core/modifiers.ts`). A new skill is usually one line of data, plus its
  name in `src/text`.

## Exercises

1. **Break it.** Give Early Bird 2 glory in `src/data/skills.ts` and run `npm test`. Which intention did you violate?
2. **Tune it.** Change one stat of the Weirling. Predict the effect, then run `npm run balance`. How close were you?
3. **Write a skill.** Add "Underdog" with a drawback, for example more XP but less convincing vows. Skills with a price are
   often the most interesting ones.
4. **Design a rule.** Add critical hits. Decide first what they are *for*: excitement, or hope for the underdog?
5. **Add a creature.** Give it a job in the valley first, then stats that fit the job.

## Next lessons

2. [Catching and growing](02-catching-and-growing.md): why people play "just one more"
3. [Light and warnings](03-light-and-warnings.md): teaching without text
4. [Changing the costume](04-changing-the-costume.md): what a theme is for
5. [More, and better](05-more-and-better.md): numbers that keep meaning something
