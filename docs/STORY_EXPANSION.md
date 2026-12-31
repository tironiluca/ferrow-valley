# The odd jobs (#13, #16 to #20)

*This page gives away the ending.*

Somebody has read a plea out loud. That was the easy part. In chapters three, five and six there is now something to *do* about it: seven jobs, each with a rule of its own, played on one kind of board. This is the long expansion from #8.

Nobody works because the Hero has told them to. The Hero holds something, fetches something, or stands where they won't be in the way, and the one who asked does the rest.

## The jobs

| Chapter | Who | What you do | The rule |
| --- | --- | --- | --- |
| 3 | The old path, west of the High Meadow (#16) | Cross a river on stepping stones, find half a sheet of paper, find out what was leaning on it, and put twelve pieces together | *A slab for you, a slab for me, one to sit down.* Then every line has to go on from piece to piece |
| 5 | Odda and her old Weirling (#13) | Hold the river still on a Thursday, while the Weirling does the repair | A clock. The loose paddle has to stop at nine, and may not go through the river at six |
| 5 | Bram and the gate-lifter (#20) | Build a prop that holds the gate at night | A beam: how heavy, times how far out |
| 5 | Pim and the Thatchling (#19) | Put together a verse that somebody has walked in the snow | A track begins at the height where the last one stopped |
| 5 | Tobin and the snow on his roof (#18) | Say nothing, and go up | Everybody up there has a habit. You can see what they are about to do, and you only decide where *you* go |
| 6 | Page two: the water (#17) | Turn the boards, so that there is dry ground in front of the wall | Every board sends the water left or right |
| 6 | Page seven: the crack (#17) | Fit the stones that have come down off the hill | They turn, and they fit in one way |

That is fifteen boards and one path, and every job gets a little harder from board to board. If you close the game on the roof, you go on where you were.

## What had to stay true

The issues, as written, ran into scenes that were already there. This is how each of them was solved:

| Issue | What must not break | So |
| --- | --- | --- |
| #13 | *I can fix it, if you say when* | The Weirling does the repair. You only hold the water still |
| #16 | The Ten Labours *are* the plan to mend the dam | It is page one of that plan. It says FIRST TELL EVERYBODY, and a mouse has eaten the word that would have given it away |
| #17 | Nothing may come between the Oxbough's "no" and the night | The pages *are* what comes after the "no": the ten from the stairs put their ledges side by side, and see that it is one wall |
| #18 | At the dam Tobin asks somebody something, for the first time in his life | So here he doesn't. He asks *you* what to tell them. The answer is: nothing |
| #19 | The third verse begins when the credits do | The last line is missing, and there is a box around the gap. *It hasn't been yet* |
| #20 | In spring the Portcupine lifts the gate because Bram says good morning | The prop is for the nights. It goes home, and at six it is back, because it likes to be |

## What the night remembers

What you did before the last evening is up there with you. A second card says so before it gets dark, and it only lists what is true.

| If you have | The night |
| --- | --- |
| laurels from the Ten Labours | starts with one part in a hundred mended for each |
| lit the street with the lamps in chapter two | has so many lights that nobody is out of their element in the dark |
| finished Noa's boat | gets 468 nails, and one more part mended every hour |
| left the Oxbough with dry hooves | stands up straighter if it has to lean in: 65 instead of 50 |

None of it is needed, and none of it wins the night by itself.

## Promises that the tests keep

- **Every board can be solved, and a program has done it.** The wheel, the verse, the page and the crack have exactly one shortest answer. Everywhere you can take back as many steps as you like, start again, or come back later.
- **Nobody needs a level, a rare creature or a particular element.** Whoever is in your team lends a hand. Nobody is asked to join.
- **No fight is in the way.** The duel with the Tollwether comes after the page, as it always came after the walk.
- **Adela Ferrow's plea is last.** Josper asked for that, and it doesn't open before the other four have been read *and* seen to. In whatever order you do the four, somebody always has something to say.
- **Good enough is an answer.** The people at the wall have to be dry. The Oxbough's hooves could be, and the game notices without saying that you should have.
- **Old saves go on where they are.** Whoever has already been past a job is past it. The notebook only writes down what you were there for.
- **Nothing depends on colour, sound or movement.** Every board says in words what it shows, works with the keyboard and with a finger, and holds still if you have asked for that.

## Still open

- **How long is it?** Nobody knows yet. #8 asks for two to three hours more, and that can only be measured by people. Fifteen boards are probably less than that. More of them would be easy to make, and a chapter about how little was needed would be worse for it.
- **How hard is it?** The programs know how many answers there are. They don't know how it feels.
- **The Italian** has been written with care, and nobody whose language it is has read it.

## Where things are

| What | Where |
| --- | --- |
| The rules, one file each, without a picture in them | `src/core/works/` |
| The boards themselves | `src/data/works.ts`, `src/data/oldPath.ts` |
| Every word | `src/text/works.en.ts`, `src/text/works.it.ts` |
| One panel for all of them, and what is drawn on it | `src/ui/workbench.ts`, `src/ui/benches/` |
| Who offers what, and when | `src/data/talks.ts`, `src/data/finds.ts`, `src/scenes/Works.ts` |
| What the night knows | `src/data/evening.ts`, `src/core/night.ts` |
| The tests | `tests/works.test.ts`, `tests/expansion.test.ts`, `tests/winter.test.ts` |
