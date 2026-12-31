# Duels with a rule (#28)

Three keepers of the Ten Labours have a second duel for you. It isn't about who hits harder: each has a rule of its own, and they tell you what it is before you agree. All of it is optional. The story never mentions it, the progress page doesn't count it, and ordinary fights don't know that it exists.

## The three

| Who | The rule | How you see it coming | What you can do |
| --- | --- | --- | --- |
| Ernest, the Cyclops | **The run-up.** A hit, a few steps back, and then a charge with three glory and a third on top | It leans back, a jagged sign with two arrows appears, and the card says how hard you have to push | Push hard enough and it trips. Or send in somebody who doesn't mind, dig in, or throw a net |
| Grace, the Labyrinth | **The two doors.** Shut to Attack or to Spirit, and wide open to the other. They swap after three turns | A shield with a sword or a star crossed out. The card counts the turns | Use the open side, send in somebody else, or push and turn everything round at once |
| Prudence, the Sphinx | **What am I now?** It says it's another element, and you have two turns | A speech bubble with the sign of the element and a question mark. The card says its name | Hit it with whatever beats that element. Then it drops the act, and the next hit is a lucky one |

**A push** is one for each glory in a hit, and one more for an element that the other side can't stand.

They are open once you have that keeper's laurel. It is three against three: you pick three of your team, in order, and the rest watch. They bring three who are as strong as you are, and never less than four levels below the laurel. The first win pays once (two skill points, some nails, a vow and something for the satchel). After that it is practice. If you lose, you wake up where you always do.

## Promises that the tests keep

- **You are told one whole action before it happens**, however slow you are. That is why the big moments are announced at the end of a turn, and why a charge always comes after you.
- **The answer spoils the plan and never the turn.** Whoever trips still hits you, only not very hard. After that it takes a push of three. So nobody can be kept from moving by doing the same thing over and over.
- **There is always an answer in the room.** The Sphinx only asks what somebody still standing could know, as long as there is anybody like that. Once somebody has got one right, the next question is for the others.
- **A charge doesn't knock out anybody of the same level who was well.**
- **Nothing depends on colour, sound or movement.** The card says it in words, each sign has a shape of its own, and both are there when animations are switched off.
- **It says what is about to happen, never what the other side is thinking.** Which move it will use is still its own business.
- **No new status effects and no extra health.** The three are made of glory, elements, Attack and Spirit, and of creatures you could have caught yourself.
- **An ordinary fight rolls exactly the dice it always did.** 21,068 turns of all five styles come out the same as before.

## Who wins

`npm run challenges` prints this for eight kinds of party. *Attentive* reads the card. *Careful* is the player from every other table: it knows the elements and saves up glory, but never looks at what the other side is up to.

All 56 trios you can make out of eight ordinary friends, 40 battles each. The number is the trio in the middle.

| | Attentive | Careful |
| --- | --- | --- |
| Sphinx, at its lowest level (16) | 43% | 15% |
| Sphinx, thirty levels later | 53% | 13% |
| Labyrinth, at its lowest level (28) | 50% | 15% |
| Labyrinth, thirty levels later | 65% | 33% |
| Cyclops, at its lowest level (46) | 93% | 20% |
| Cyclops, thirty levels later | 88% | 18% |

So thirty levels change little, and reading the card changes a lot. Who you bring matters as well: the best trio wins between 85% and 100%, and with the worst one it is next to hopeless. That is what the picker is for.

Two things are worth knowing. A team that is still four levels below the lowest level hardly ever wins against the Sphinx or the Labyrinth. And one giant with two small friends, or a legend, gets past the Sphinx even without reading, because its level is an average.

## Where it is

- `src/core/maneuvers.ts`: the rules, and nothing else. `battle.ts` asks it in a handful of places, and only if there is something to ask.
- `src/data/rematches.ts`: who brings whom, and what it pays.
- `src/scenes/chooseThree.ts`: picking three.
- `src/art/omens.ts`: the signs.
- `src/text/challenges.en.ts` and `.it.ts`: every word.
- `tests/challenges.test.ts`: the promises above.

Save version 25 has three new flags, one for each win.

## Still open

- **Nobody has played these who didn't write them.** The simulations know how often somebody wins. They don't know whether it is fun, or whether the card is clear at first sight. That is why there are three and not ten.
- **The Cyclops may be too friendly** to anybody who has understood it. One more push, or a second plan, would be the first thing to try.
- **Whether any of it belongs in ordinary fights.** Not before the first two are answered.
- **The Italian texts** have not been read by anybody who grew up with the language.

## In the game

[The run-up, English](images/tactical-challenges/run-up.webp) · [The two doors on a phone, Italian](images/tactical-challenges/two-doors-phone-it.webp) · [The riddle, English](images/tactical-challenges/riddle.webp)
