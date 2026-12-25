# Lesson 4: changing the costume

*Contains the big secret of chapter four.*

For its first two chapters this game was about a courier and a post office. Then came the question: could it be more epic, or
more satirical? This lesson is about what changed, what didn't, and what a theme is for.

## 1. Rules, theme, story

| Layer | Question | Before | After |
| --- | --- | --- | --- |
| Rules | What can you do? | Save 1 per turn, spend up to 3 | The same |
| Theme | What do you call it? | Stamps | Glory |
| Story | Why does it matter? | They wanted to be asked | The same |

Not one number changed, and the balance tests from before still pass as they were. That is only possible because the rules in
`src/core` never knew what a post office was. They knew the *words*, and words can be renamed.

So why bother with the words? Because players learn rules through them. "Spend 3 stamps to hit harder" is a rule you have to
remember. "Spend 3 glory to hit harder" is a rule you could have guessed. And "make a vow" says at once what an offer is: a
promise you will have to keep.

## 2. A theme has to earn its place

The danger of a funny costume is that it is only a costume. Three questions helped to choose this one:

- **Does it fit the point of the story?** This story is about asking. A hero is somebody people ask for help, so it fits twice.
- **Does it sharpen what is already there?** The old cellar held letters stamped UNREADABLE. The new one holds pleas sealed
  NOT A QUEST. The first is a problem with handwriting. The second is a decision, and somebody made it.
- **Can the joke turn serious?** "Every plea about gutters is sealed QUEST" is a joke in chapter one. It stops being one when you
  find the other seal.

The last one also gave us something new to plant: the seal on the pile of pleas, the seal on the prophecy, and Josper's
"there are two seals in that box". Three small jokes, each a step closer to the cellar.

## 3. Who is the joke on?

Satire needs a target, and here it is always the Hero: the helmet, the cape, the ballad with nothing in it. Never the ones who
need something. A creature with a sore foot isn't funny in any chapter. If a joke makes the player care less, cut it.

## 4. What find-and-replace can't do

Renaming the code took minutes. These took thought:

- **Italian.** A vow is a *voto*, but so is a vote, and the vote is the secret of the whole plot. The Italian word is *giuramento*,
  an oath. Never translate a word without asking what else it means in the story.
- **The clue on the wall.** An empty hook "at the height of a cap" means nothing if nobody wears a cap. It became the shape of a
  cape, and Josper became a man who knows what capes do in doors. The clue got better because it had to be written again.
- **Other people's saves.** Somebody out there has a cat called Parcelot. Version 5 of the save renames it, and a test makes sure
  that nothing it was carrying gets lost.

## 5. The last bit of office

One round wasn't enough. Heroes were still signing contracts, filling in forms and waiting for a registrar, because satire of offices is easy to
write. Then a player asked for myths instead, and the third question from above turned out to be the right one again: *can the joke turn serious?*

- **A contract became a pact, and a decree became a prophecy.** That is more than a bigger word. You can argue with a decree. "It is written"
  is a way of not asking anybody, and not asking is what this whole story is about.
- **Ten departments became ten labours.** Everybody knows what Atlas does, so nobody has to explain why his ledge is at the bottom. A myth is
  a story the player brings along for free.
- **Some words stayed.** The ballot is a real vote, and the bell rang at six in the morning. If you turn those into legends too, the creatures lose
  the only ordinary thing they ever asked for.

What didn't change: every id in the code that was already in somebody's save. Names are for players, and ids are for saves. Keep them apart, and you
can rename the whole world twice.

## 6. Look again at what you think you know

New art means looking at every room again, and that turned up two old bugs:

1. The hook in Josper's house was behind his shelves. The text was there, the test for the text passed, and no player could ever
   have read it.
2. If you saved the game while standing on the rug, the cat was on the rug when you came back. It is the one thing the cat must
   never do.

Both were invisible to tests that only asked "is the clue in the game?". The new test asks "can you walk up to it?". A test
answers exactly the question you give it.

## Exercises

1. **Change it back, or change it on.** Retell the game as space opera using only `src/text/en.ts`. Which lines resist? Those are
   the ones that belong to the story, not to the theme.
2. **Find the serious half.** Pick a joke from chapter one and write the line in chapter five that makes it hurt.
3. **Break a rule of tone.** Put one joke in the cellar. Read the scene aloud, with and without it.
