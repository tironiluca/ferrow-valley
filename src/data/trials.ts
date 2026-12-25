/*
 * What it takes to cross each ledge of the waterfall, until its keeper has nothing more to prove and puts the bridge back.
 *
 * The same letters as in map.ts, and on top of them:
 *   1 a stone you can stand on     2 one that goes under when you leave it     3 one that isn't there
 *   @ a boulder                    # thorns
 *
 * Nobody drew these by hand. A small program made some hundred thousand of them at random, solved each one, and kept those with a long
 * way through and a fair number of ways to go wrong. The tests solve them again, so you can move a stone and find out what you have done.
 */
export const TRIALS: readonly (readonly [string, string, string, ...string[]])[] = [
  // The Oracle. Two stones, one straight line. This is where you learn what a stone is for.
  ['^.i....~~~~.,.TT.^',
   ':::::::~1~1::::..^',
   '^..k...~~~~...:..^'],
  // The Sphinx. The obvious way is the wrong one, as with every riddle.
  ['^T.pp.~~22~~..:..^',
   '^..:::~22~~~:::.D^',
   '^..:..~~1~1~..pp.^'],
  // The Norn. Three threads, and you have to cut one of them before you know which.
  ['^..:#~~~~12~~....^',
   '^..:#~~~~2~1~::..^',
   '^T..#~2~2~1~~.:..^'],
  // The Labyrinth. Whatever you push, you have to be able to walk around.
  ['^.,..~~.......:..^',
   '^D.::~~.@^^.^^:..^',
   '^..:.~~.@..^..:..^'],
  // Loki. Four of these stones are lies.
  ['^..:~~~~~1~1~2...^',
   '^..:3~33~11~~~::.^',
   '^TT.1~1~1~23~~:..^'],
  // The Cyclops. Somebody very strong has been tidying up.
  ['^XX.k~~~~.@..X:..^',
   '^X.::~~~~..@XX:..^',
   '^..:.~1~~........^'],
  // The Rainbow Bridge. It holds for exactly as long as you believe in it.
  ['^..:~~22~~2~2~...^',
   '^..:~~2~2~2~~2::.^',
   '^BB.~2~2~~~~1~:..^'],
  // Achilles' Heel. All of it is strong, except for one place, and that is where you need the boulder.
  ['^.l.~~~~~2.^.^:..^',
   '^..:~~~~~~.@@.:..^',
   '^..:22~2~~....:..^'],
  // Pandora's Box. A bit of everything. You were warned.
  ['^..:....~~2~~~...^',
   '^..::L@.3~2~2~::.^',
   '^L..L.#.~1~3~~:..^'],
  // The Burden of Atlas. Everything at once, and you carry it yourself.
  ['^......~2~~...:..^',
   '^.nnn..~~~~.^..:.^',
   '^.nNn.212~~~.#@:.^',
   '^..:.~~~~~~1~^^..^',
   '^..::3~~~3~~2...T^',
   '^T...~~~2~~~~..TT^',
   '^TT..r2~~~~~@.TTT^'],
];

/** What is underneath. The maps only know this. */
const UNDER: Record<string, string> = { 1: '~', 2: '~', 3: '~', '@': '.', '#': '.' };
export const groundOf = (row: string): string => row.replace(/[123@#]/g, (tile) => UNDER[tile]!);
