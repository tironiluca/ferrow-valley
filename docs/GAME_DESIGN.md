# Game design

One page, kept up to date. When an idea comes up, check it against the pillars before building it.

## Pitch

In Ferrow Valley, creatures are colleagues: they run the mill, light the lamps, sweep the chimneys.
Nine days ago they all walked out on the same night. You are the new Hero, with a tin helmet, no sword, and a cat for a
squire. There is no dragon. You have to find out why they left and convince them, one at a time, to come back.

**The tone** is mock-epic: the grandest voice available, used for a loaf of bread. The joke is on the Hero, never on whoever
needs something. People here talk as if Olympus were just over the hill: pacts, oracles, prophecies, ten labours. Why it is more than a
costume is explained in [STORY.md](STORY.md#the-tone-a-mock-epic) (spoilers).

**The secret, for us:** they held a vote, and every slip said "Please." They wanted to be asked.
The whole plot, with spoilers, is in [STORY.md](STORY.md). It follows the hero's journey, and all seven chapters are playable.

## Pillars

1. **You ask, you don't capture.** Story and mechanic say the same thing. Catching a creature means making it a vow
   and waiting for its answer. Nothing is ever taken by force.
2. **Watch, then decide.** The information you need is on screen, if you pay attention.
3. **Luck you can manage.** Dice make things exciting. Glory, skills and good reading make them yours.

## Presentation

The interface should feel like a register kept at the Guild: dark ink-blue panels, warm brass edges, light lettering and
icons beside words rather than instead of them. The world and the creatures remain the illustrations. The Roll of Honour is a parchment register, and creature profiles put identity, grade and strength above optional detailed statistics. The party HUD uses
portraits on all screens, with numeric and bar details where space allows and compact rings on phones. Small houses are
framed in full, without borrowing the camera rules of larger maps or puzzles. Battle portraits breathe only between actions,
and the reaction to a hit reflects its direction and strength. People, creatures and giants have distinct idle rhythms on the map;
reduced-motion preferences suppress decorative breathing and leave the information intact. Regional weather uses different light,
wind and particles without changing visibility rules or combat, and so do the time of day, rain, fog and snow. Seasons belong to the story, days to the clock. A new game opens like an illustrated book, with the original call
for a hero and the squire on its cover; returning saves go directly to the world. Camera geometry and map-edge rendering
are isolated from the movement and story controller in `WorldCamera`, which rebuilds bounds before following the player in a new projection. See
[visual polish notes](VISUAL_POLISH.md) for implementation decisions.

## Core loop

Walk, meet a creature, spar, read what it wants, make a vow, get a stronger team, reach somewhere new.

## Systems in chapter one

| System | How it works | Why it is there |
| --- | --- | --- |
| Elements | Ten. Each beats two others and loses to two, and plain stays out of it. There is a chart in the menu, with reasons | No creature is best at everything |
| Three vows | A hot meal, proper rest or good company: one is right, and behaviour gives it away | Turns catching from a dice roll into a decision |
| Paper to vow on | Every vow uses one up. Solemn is worth 1.5 plain ones, gold-edged 2.5. Wins and your desk give more | "Now, or wear it down first?" |
| Odds on the button | The chance of a yes if you are right, and if you are wrong. Never which one is right | You can compare a gold-edged vow with one more round |
| The team above the menu | Six faces, with their HP as a ring. Swiping looks at the next one and costs nothing; only the button sends somebody in | You decide on a switch before you pay for it |
| A light, once or twice | An S lights up once when you meet it, an S+ twice | A reason to get out the good paper, before you know why |
| Levels and leaps | XP for the whole standing party, normally half on the bench; late opponents teach more and behind-level companions catch up. On the way up, stats take small leaps by themselves, mostly the ones a creature is good at. The last level is 100 | Two Thatchlings grow up differently, and nobody has to do sums |
| Lessons and strength | Whoever stands in front learns from those it beats, and that decides where its next leap probably goes. Late arrivals make up for missed leaps the same way. Strength is everything added up, next to a chart of what is still possible. The number behind it leaves the level out: the same creature at level 100, grown up, with average luck from here on | The grade is who you were born as, strength is who you are. Who fights whom becomes a decision |
| Four brakes | A level takes more fights the higher you are, from two at the start to eight. You learn little from somebody far below you. Wild creatures only get stronger when the story moves on. Challengers who are behind catch up most of the way | It should take an adventure to get to 100, not an evening next to a field |
| Evolution | Families of three: somebody small, somebody grown, somebody to look up to. They ask you first, and you can say "not yet" | A reward you can see from a distance |
| Gifts and grades | Every stat is born between 80% and 120% of normal. The average is a grade from F to S+, and a secret until somebody joins you. The aura gives you a hint | Two of a kind are never the same |
| Sparks, candles, lanterns | Three ways to a better grade. A spark is a sure 3%, which is one grade. A candle is anything from 1% to 9%, and the dice decide: none to three grades. A lantern takes the two weakest gifts to 120% | The same step every time stops being news. And "who gets it?" now has three different answers |
| Moves | Something new to learn all the way to level 85, five ready at a time, swapped for free in the menu | A limit creates the decision |
| Party and Guild | Six travel with you, the others wait at the Guild. As many of a kind as you like. One page to sort, search, swap, or say goodbye. Say which grade you are looking for, and it offers to let go of anybody below it. A favourite never leaves before you take the mark off. Put any two next to each other, and write down up to six parties, with their skills, to call them back together | Who comes along is a decision too |
| Languages | English and Italian. Jokes are adapted, clues are protected by tests | A story has to work in your own language |
| Roll of Honour | Everybody you have seen or met. The rest are shapes | Curiosity |
| Glory (boost) | Gain 1 per turn, hold 5, spend up to 3 on one move or vow | Now or later? |
| Hero skills | Eighteen, in ranks. Four of them only turn up after the dam: they change whom you meet and what you keep, never how hard you hit. Points come from new things: somebody new in the Guild, a duel, a chapter, and every sixth victory. Use 5 at a time, swap for free | Prepare for what you plan to do |
| Offerings | After the dam, points buy things: a spark for 2, a candle or a golden vow for 3, a fig for 4, a lantern for 6. The badge on the menu only counts points while there is a skill left to learn | A reward that you can't spend is not a reward |
| The smith | Nails from every battle buy better gear and things for your satchel. New things turn up on her shelf as the story goes on | Every fight pays, even a boring one |
| The satchel | Eighteen kinds of things, for a fight, for the road, or both. Every one answers a different question, and the strong ones have a catch: they work once on everybody, stop when you switch, or are very rare | "Which one is best?" has no answer until you look at the fight |
| Thumbs | A cross from above, a stick in the isometric view. A tap is one step, always, and in the rooms that count your steps it may be a slow one | A puzzle should be hard to solve, and not hard to type in |
| One step back | A round arrow in every room that counts your steps. It takes back as many as you like, and the boulders with you. Not on the stairs in chapter seven, and that is the point of them | A mistake should cost you a thought, and not the last ten minutes |
| The atlas | Every place you have been, on one sheet: painted from the map as it is today, with who lives there. The sheet is only as large as what you know | You can see how it all hangs together. Nothing on it is news |
| Walking back | From outside, the atlas takes you to the village, Slightly Further, Tallow or the High Meadow, if you could walk there right now: all lamps on the road lit, somebody who glows, nothing in the way | The first time is an adventure and the sixth time is a corridor. It never saves you anything but the walk, and a chapter still begins with you walking into it |
| The Hero's Notebook | What happened, chapter by chapter, and what isn't clear yet. Worked out from the story, so there is nothing to save. It only knows what has been on the screen, and it falls silent when the story does | You can come back after a month. It says what you saw, never what it means |
| Loose ends | From spring on, the Progress page says what is left and on which map: legends, detours, treasures, lamps. Never which corner, and it says nothing about secrets | "Did I miss something?" needs an answer, and "no" is one |
| Saving | By itself after every step, plus three slots that only change when you say so. Loading keeps where you just were, and so does starting over | Trying something out should never cost you a saga |
| Treasures | Eighty-four, on every map with a corner. Some lie around, fourteen are buried, some only turn up in later chapters. Lancelynx notices buried ones from five steps away, you only from one | It pays to be curious. Nothing you need is ever hidden |
| Wonders | Six things that creatures can do on the road. Four of them you learn from old stones: cut thorns (ember, iron), push boulders (stone, moss), carry you over quiet water (tide, brew), leap over a gap (gale, plain). Two need no lesson: light, and knowing which stones aren't there (lore, dusk). They don't take up a move, and one helper in the party is enough | A key that is somebody you like |
| Signature moves | Unlock by level, each handles luck its own way | Something to look forward to |
| Legendary | 3% chance, plus 1% per miss, only after the mill turns | A long-term goal that uses every other system |
| Old Sagas | Makes the legend in the grass two, three or four times as likely. Once she has joined you, it does the same for the rarest creature of every place, and its text says so | A skill about somebody you are looking for would otherwise stop working on the day you find her, without telling you |

## New in chapter two

| System | How it works | Why it is there |
| --- | --- | --- |
| Darkness | On the road, you can't step out of the light without a creature that glows. Dark ground is where battles happen | One rule you can see, instead of two you have to remember |
| Lamps | A creature that glows lights them for good. The lit ground is safe, and there is a vow to find at each lamp on the road | A risk now for a safe road later |
| Saving up | Wild creatures in the dark collect glory in plain sight, and spend three at once | A warning you can answer |
| Dig In, Up the Flue | One softens the next hit to a quarter, the other always goes first | Two answers to that warning |
| Pacts | Tobin's four step up one after the other. First move only, no glory, no vows | The rules show what the story doesn't say |
| A question that counts | The Sootkit joins only if you ask what it would like. Two other answers lose it | Pillar 1, as an exam |
| The broken bridge | The middle of it is in the river, and there is a boulder next to it. Once it is mended, it stays mended | The first wonder you need, with everything in sight |
| Rest places | If you lose, you wake up at the last kettle or stove | Losing costs a short walk, never a chapter |

Creatures under a pact are past the level where they would evolve, and haven't. That is on purpose: they grow when they feel at home.

## New in chapter three

| System | How it works | Why it is there |
| --- | --- | --- |
| Challengers | Twenty-three people and creatures who want a duel. Each brings a team, says how big it is before you agree, and pays once. After that it is practice | Something to be good at |
| Duels with a rule | Three keepers have a second duel, once you have their laurel. Three against three, as strong as you are. One backs up and charges, one is always shut on one side, one pretends to be another element. What comes next is on the card, and there is an answer to it. See [the notes](TACTICAL_CHALLENGES.md) | A fight you win by looking at it |
| Rivals | They look for the best move, save up glory and spend it. Tobin's four never do | A better opponent isn't only a bigger number |
| The one that stands alone | The Tollwether has nearly three times the usual HP, and fights all six of you | The numbers say who is in the wrong |
| No tall grass ambushes | Up on the meadow, volunteers still come to you. Beyond the repaired bridge there are optional wildlife signs. | The rule you know, turned round |
| The old path | Stepping stones with a hand, a hoof or a cup on them. There is an order, and it is written on a sign. Whoever gets it wrong gets wet, and starts again | The first thing up there that asks you to look, and not to win |
| The Ten Labours | Ten ledges down a waterfall, level 15 to 96. Each keeper wants to see the laurel of the one before, and there is a puzzle between you and them: stones that hold once, boulders, stones that aren't there. You can start over whenever you like, and after the duel the bridge is back | A long road that you can see to the end of |
| Progress | A waterfall chart: every bar starts where the one above it stopped. Pick a bar to see what is in it | "How far am I?" always has an answer |

## New in chapters four to six

*This part gives away the ending.*

| System | How it works | Why it is there |
| --- | --- | --- |
| Places that change | A map can have later versions, and the flags decide which one you are in. Four seasons, a trapdoor, a flood, a mended wall | You come home, and home has noticed |
| Losing your starter | It leaves, and its place stays crossed out. Everything it has learned is kept, and it counts towards your progress | It only hurts if nobody can fill the gap |
| No arrow | For a while the line at the bottom only says that nobody tells you what to do any more | The first thing you do without being told |
| Reading | A creature acts out a plea, and you say what it means. Three readings, and you can try as often as you like | An exam in the thing you have been practising since the first meadow |
| No | The Oxbough's vow menu has a fourth button, and the answer to it is no | Pillar 1, for the last time |
| The night | No enemy. One trouble an hour, and you see the next one coming. Everybody you recruited gets one turn before anybody gets two. Glory is shared | "Who is the strongest?" becomes "who can wait?" |
| Help you can see | If the wall gives, the Oxbough holds it, and the night goes on | You can do badly. You can't be sent away |
| The odd jobs | One board, seven kinds of rule: a clock, a beam, a tune, a crew with habits, torn paper, water and stones. Small programs looked for the boards. Every step can be taken back, and you can leave at any time. See [the odd jobs](STORY_EXPANSION.md) | Understanding what somebody wants is half of it. This is the other half |
| What you bring | Laurels, lanterns, nails and dry hooves each make the night a little easier, and a card says which of them came | Whoever stopped for somebody finds out that they have come |

**The night in numbers.** A simulated player who thinks one hour ahead gets six creatures through it without the wall giving way in more than nine nights out of
ten. One who picks at random manages it about every second time. A level 100 team is no better at it than a level 20 one, because work is measured against your own best
six. It takes seven to ten hours, whoever is there, and the tests make sure that it always ends.

Boost and equippable skills are inspired by *Octopath Traveler*. Mechanics like these are free to learn from.
Names, art, music and text are not, so everything of that kind here has to be our own.

## New alongside: the first commission

| System | How it works | Why it is there |
| --- | --- | --- |
| Asking around | Something has to be done, and you ask somebody in your team. The first one always says no. The next one says yes, unless it's made of fire and the job is in a river. Which way it does the job depends on its element. The cat says no before you've finished, and doesn't count | Everywhere else, "no" is a die that didn't roll high enough. Here it's an answer |
| Cogwheels | A board full of holes, and a few wheels of two sizes. Wheels that touch turn each other in opposite directions, and every labelled one has to turn the way its arrow says. One answer per board. A program looked for boards where the obvious way turns something the wrong way round | Mirrors, water, ice and thread are taken. This one is about parity, and you can see at once what is wrong |
| Something that stays | At the end you say what happens to an empty shed. It looks different from then on, in all seasons, and so does what people say about it | A choice should be something you can walk past later |

## New after the credits

| System | How it works | Why it is there |
| --- | --- | --- |
| Beasts | Five legends with 190 to 200 in total, where nobody else gets past 147. No family, no evolution, three moves each that nobody else has. In spring they stand on the map: three of them after 4, 7 and 10 laurels, at level 45, 75 and 100, one at level 60 for whoever makes it to the roof of the pyramid, and one at level 90 that has a day off after chapter seven. They can be won over with a vow like anybody else, only much less easily. They stay until you manage | *Am I ready?* instead of *am I lucky?* |
| The way down | A chapter without a single fight. Five people, five answers without a name on them, and four places with a rule each: boulders, 22 pushes and then 35; one thread over every square of a cloth, up to 47 of them; a reflection that turns everything by a quarter; and stairs on which every step is there once. A program drew the rooms and another one solved them | Longer should mean more to think about, and not more to walk. See [lesson 14](lessons/14-the-way-down.md) |
| The Echo Cave | Two rooms with a reflection in them. It moves when you do, mirrored, and it doesn't look where it is going. Only walls can change the distance between you. Both of you have to stand on a mark at once: 12 steps for the first room, 23 for the second, where there are holes on the other side. After five of them the reflection gives up. Then a duel against your own team, or a pebble | Chapter three used to begin with a card. Now it begins with a place |
| The mill | Twelve rooms, three channels, one river. A race lets you through while it is empty, a raft while it is full, and a lever moves the water from one channel to another. Five pulls, no dead ends. In front of the drain there is somebody with the hiccups: a duel, or a trumpet | A lock you can see working. Nothing is ever just opened, only moved |
| The gorge | Two rooms of ice. You choose a direction, and something else decides where you stop: sixteen moves for the first room, nineteen for the second, where you can move two of those somethings yourself. Whoever reads the note at the kettle finds some steps, and once you have been to the dam there is a path | The same boulder as in chapter two, in a place where it behaves differently |
| The pyramid | Five rooms with one idea each: look, count, push and jump, fight or feed, remember. Opens in spring, can be left at any time, and has a lift once you have been to the top | An endgame that asks for something other than levels. See [lesson 11](lessons/11-rooms-that-teach.md) |
| Secrets | Somebody or something says a different line on every visit, and on the last one it comes along. Between five and nine times. No list, no counter, no hint in the menu | Curiosity should be worth something, and it shouldn't be homework. See [lesson 13](lessons/13-secrets.md) |
| Riddles | Every beast wants to know five things before it fights. The answers are in a book on the Guild's shelf, or on things you have walked past, and one of them isn't a word but a candle. A wrong one costs nothing but the ones before it | Strength says how long you have played. This says whether you were there |
| Awe | For every beast in your team, a keeper's team is 10% better at everything. The game says so before the fight | With a single beast, a team eight levels too low used to win five out of six of the last Labours |
| The crown | Gold and a crown on every card that a legend has, and a title that fills the screen when you meet | You learn one sign, and it is never wrong |

## Left out on purpose

Status effects, breeding, branching evolution, multiplayer, sound. Each is good. None is needed to find out
whether asking creatures to join you is fun.

## Open questions

- **View.** Both work. Recommendation: top-down. In isometric, buildings hide things, every building needs two
  painted walls, ready-made art is harder to find, and arrow keys point diagonally. Heights are another one: from above, a cliff
  can be a picture of a cliff, but from the corner the ledges of the waterfall have to be at different heights (`src/art/ledges.ts`).
- **Break.** The other half of Octopath's battle system: hit a weakness often enough and the enemy loses a turn. The run-up is a small piece
  of it, in three optional duels: a hard enough hit spoils the plan, but never the turn. Would the rest of the valley be better for it?
- **Path actions.** Octopath also gives every character a way to deal with townspeople. The wonders are half of that: creatures help with
  places now. What could they do for people?
- **The gap below the fifth ledge.** The story ends around level 20 and has hardly any battles after chapter three, but the stairs go on to 96.
  Higher-level opponents now teach more, with an estimated 40% reduction in equivalent active same-level wins from 20 to 96;
  late bench companions catch up faster. Adaptive encounters and rivals use travelling-party readiness (the three highest levels,
  weighted 2:1:1), with the original story caps and native floors. XP thresholds and the opening curve stay intact. The bottom half still has the best puzzles
  and the fewest reasons to be there. Further playtesting and milestone rewards remain open: see [progression](PROGRESSION.md).

### Presentation: movement

Ordinary movement uses grounded footfalls rather than hops; gap-crossing wonders retain their distinct leap animation. This is presentation only, not a change to the field rules.

The people and companion retain their distinctive designs, with more natural proportions, quieter colours, softer drawing lines and matte shading in both field sprites and portraits.

Creatures use quieter organic connections and matte pigment with preserved material distinctions, magical lighting and species silhouettes. Idle motion is subtle; battle and world balance are unchanged. Creature portraits flex tails, wings and foliage with five grounded poses and occasional natural blinks; animation atlases are temporary and do not affect turn playback. Sootkit, Weirling and Thatchling have individually refined organic silhouettes, without changing their identifying props. Healing and accepted vows use planted breaths and bows rather than celebratory jumps.

<!-- bestiary-progress -->**107/107 species**<!-- /bestiary-progress --> are individually illustrated: nine complete, registered frames preserve their expressive faces, coherent anatomy and distinctive props through attacks, guards, recoil, grounded steps (swimming strokes for water-bound spirits and wing strokes for flying moths) and a blink. The [bestiary tracker](BESTIARY.md#illustration-progress-by-evolution-family) confirms every current evolution family and legendary creature is illustrated; the procedural fallback remains available for future additions. The approved art direction values distinctive designs rather than generic smoothing. These are presentation-only: the combat reducer and field rules are unchanged.

### Wildlife beyond the grass

Optional tracks, burrows and ripples let the player deliberately seek a creature on ordinary natural ground. See the [habitat and safety audit](WILDLIFE.md) for all maps, their encounter rules and their story gates.
