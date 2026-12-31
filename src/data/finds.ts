import type { Cell } from '../core/world.ts';
import { t } from '../text/index.ts';
import { SPECIES } from './creatures.ts';
import { AWAKE } from './houses.ts';
import { BEAST_IDS, solved } from './legends.ts';
import { MAPS, tileAt, tilesOf, type MapId, type Tile } from './map.ts';
import { obstaclesOn } from './obstacles.ts';
import { isAwake, type StoryState } from './story.ts';
import { visit, withoutCat, type Choice, type Talk } from './talks.ts';

/*
 * What you find when you look at something. The same thing can mean something else in another place, and later in the year.
 */

type Finds = Partial<Record<Tile, readonly string[]>>;

/** What is written on something, whenever you read it. */
function always(map: MapId, tile: Tile): readonly string[] | undefined {
  const {
    forge, anvil, crate, barrel, call, rug, desk, shelves, pleas, sign, commonsSign, commonsRules, furtherSign, pyramid, stairs, emptyPole,
    floodStone, townDoor, hall, oil, hook, table, lantern, smallDoor, longTable, looseWheel, meadowSign, labours,
  } = t().story.examine;
  const { autumn, winter, leaving, cellar, springtime } = t().later;
  const here: Partial<Record<MapId, Finds>> = {
    village: { i: commonsSign },
    commons: { i: commonsRules },
    further: { i: furtherSign },
    jospers: { S: oil },
    highMeadow: { i: meadowSign, u: longTable, w: looseWheel },
    waterfall: { i: labours.sign, p: labours.papers, D: labours.desk, X: labours.crate, B: labours.barrel, l: labours.bench, N: labours.hut },
    cellar: { u: cellar.table, U: cellar.nextOne },
    mill: { '?': t().mill.tally },
    gorge: { '?': t().gorge.stone },
    icefall: { i: t().gorge.noteAgain },
    landing: { i: t().below.landing.sign, '~': [t().below.landing.styx] },
    asphodel: { u: t().below.asphodel.table, '~': [t().below.landing.styx] },
  };
  const found: Finds = {
    F: forge, l: anvil, X: crate, B: barrel, A: call, R: rug, D: desk, S: shelves, p: pleas,
    i: sign, a: pyramid, s: stairs, y: emptyPole, q: floodStone, N: townDoor, I: hall, H: hall, C: hook, u: table, L: lantern, Z: smallDoor,
    '/': t().works.gate.look, '!': autumn.notice, '&': winter.cart, $: leaving.shield, O: springtime.rug,
  };
  return here[map]?.[tile] ?? found[tile];
}

/** What has changed since. This is asked first, so that nothing goes on saying what stopped being true two chapters ago. */
function since(map: MapId, tile: Tile, { flags }: StoryState): readonly string[] | undefined {
  const { autumn, winter, springtime } = t().later;
  if (map === 'jospers' && tile === 'S' && flags.homeAgain) return autumn.noOil;
  if (map === 'waterfall' && tile === 'N' && flags.beatAtlas) return t().story.examine.labours.hutAired;
  if (flags.damMended) return tile === 'q' ? springtime.floodStone : map === 'waterfall' && tile === 'i' ? springtime.laboursSign : undefined;
  // Everybody is up at the dam, and that includes whoever is usually behind the curtain.
  if (flags.adelaAnswered) return tile === 'N' && map === 'tallow' ? winter.townDoor : tile === 'Z' ? winter.smallDoor : undefined;
  return undefined;
}

/** The how-manieth of its kind, from the stairs to the lamp. That is the order in which you walk past them. */
function rank(map: MapId, tile: Tile, cell: Cell, { flags }: StoryState): number {
  const all = tilesOf(map, flags).flatMap((row, y) => [...row].flatMap((at, x) => (at === tile ? [{ x, y }] : [])));
  return all.reverse().findIndex(({ x, y }) => x === cell.x && y === cell.y);
}

export function examine(map: MapId, cell: Cell, s: StoryState): Talk | undefined {
  const tile = tileAt(map, cell, s.flags);
  const talk = map === 'slipway' || map === 'boatshed' ? atTheBoat(map, tile, s) : map === 'guild' ? inTheGuild(tile, s) : map === 'cellar' ? inTheCellar(tile, cell, s) : MAPS[map].carved ? inThePyramid(map, tile, cell, s) : MAPS[map].cave && !MAPS[map].below && tile === '^' ? visit('echo', s, shouting()) : undefined;
  if (talk) return withoutCat(talk, s);
  const { homeAgain, adelaAnswered } = s.flags;
  if (map === 'landing' && !s.flags.mayBoard && obstaclesOn(map, { ...s, opened: [] }).some(({ kind, cell: { x, y } }) => kind === 'boat' && x === cell.x && y === cell.y)) return { lines: [t().below.landing.boat] };
  // Somebody else's table, somebody else's desk. They all let you write on them.
  if (map === 'jospers' && tile === 'u') return { lines: homeAgain ? t().later.autumn.emptyTable : always(map, tile)!, then: 'vows' };
  if (map === 'icefall' && tile === 'i' && !s.flags.stepsFound) {
    const { note, prompt, steps, ice } = t().gorge;
    return { lines: note, choice: { prompt, options: [{ ...steps, sets: 'stepsFound' }, ice] } };
  }
  if (map === 'tallow' && tile === 'B') return visit('barrel', s, { lines: t().secrets.barrelLeft });
  if (map === 'village' && tile === 'M' && homeAgain && !s.flags.millAsked) return { lines: t().mill.padlock };
  if (map === 'oldPath') return onTheOldPath(tile, s);
  if (map === 'highMeadow' && tile === 'w' && s.flags.halfFound && !s.flags.pageFound) return withoutCat({ lines: [...always(map, tile)!, ...t().works.path.looseWheel], then: 'page' }, s);
  if (map === 'highMeadow' && tile === 'G' && !adelaAnswered) return { lines: t().later.pleas.sealedGate };
  const lines = since(map, tile, s) ?? always(map, tile);
  return lines && withoutCat({ lines, ...(tile === 'D' && { then: 'vows' as const }) }, s);
}

/** The stone at the end has been waiting for somebody to go and look. It doesn't mind whether they were sent. */
function onTheOldPath(tile: Tile, { flags }: StoryState): Talk | undefined {
  const { sign, signDone, stone, stoneLater } = t().works.path;
  if (tile === 'i') return { lines: flags.halfFound ? signDone : sign };
  if (tile !== '?') return undefined;
  return flags.halfFound ? { lines: stoneLater } : { lines: stone, sets: 'halfFound' };
}

function inTheGuild(tile: Tile, { flags, party }: StoryState): Talk | undefined {
  const { autumn, pleas, ending, springtime } = t().later;
  if (tile === 'R' && flags.homeAgain && !flags.millDrained && !flags.cellarOpen) return { lines: t().mill.gurglingRug };
  if (tile === 'K' && !flags.cellarOpen) {
    return { lines: autumn.rug, choice: { prompt: autumn.draught, options: [{ ...autumn.look, sets: 'cellarOpen', after: autumn.openStairs }, autumn.leave] } };
  }
  if (tile === 'R' && flags.cellarOpen) return { lines: autumn.rugMoved };
  // It goes on lying there until somebody has been to see her.
  if (tile === 'p' && flags.millRunning && !flags.metNoa) {
    return { lines: [...t().boat.plea, ...(flags.damMended ? springtime.pleas : t().story.examine.pleas)], sets: 'knockHeard' };
  }
  if (tile === 'D' && flags.pleasTaken && !flags.sealed) return { lines: pleas.seal, sets: 'sealed' };
  if (!flags.damMended) return undefined;
  if (tile === 'S') {
    // Whoever is waiting out there, and hasn't had an answer yet.
    const open = BEAST_IDS.filter((id) => isAwake(id, { flags }) && !flags[solved(id)]);
    if (open.length === 0) return { lines: springtime.shelves };
    const { prompt, close } = t().legends.shelf;
    const pages = open.map((id): Choice => ({ label: SPECIES[id].name, detail: t().legends.titles[id], lines: t().legends.beasts[id].page }));
    return { lines: springtime.shelves, choice: { prompt, options: [...pages, close] } };
  }
  if (tile !== 'D') {
    const now: Finds = { A: springtime.call, p: springtime.pleas, $: springtime.shield };
    return now[tile] && { lines: now[tile] };
  }
  if (!flags.catAsked) return undefined;
  // Two letters, one desk. The second one was never for the valley.
  const vows: Choice = { ...ending.vows, lines: [], then: 'vows' };
  if (!flags.letterOpened) {
    return { lines: ending.letter, choice: { prompt: ending.handwriting, options: [{ ...ending.open, lines: [], then: 'letter' }, ending.notNow, vows] }, onlyOnce: true, knows: true };
  }
  const cat = party.some((c) => c.species === 'lancelynx');
  const letter: Choice = { ...ending.letterAgain, lines: [], then: 'letter' };
  const options: Choice[] = cat
    ? [{ ...ending.leave, lines: [] }, vows, letter]
    : [{ ...ending.sleep, lines: [] }, { ...ending.come, lines: [], then: 'catJoins' }, vows, letter];
  return { lines: cat ? ending.emptyDrawer : ending.asleep, choice: { prompt: ending.what, options }, knows: true };
}

/** What there is to find out about a boat that isn't finished. */
function atTheBoat(map: MapId, tile: Tile, s: StoryState): Talk | undefined {
  const { flags, shed } = s;
  const { look, cogs } = t().boat;
  if (tile === 'w') return flags.boltOut ? { lines: look.wheelTurns } : { lines: look.wheel, sets: 'boltSeen' };
  if (tile === '#') {
    if (!flags.boltOut) return { lines: cogs.still };
    if (flags.boatOut) return { lines: cogs.done };
    // The whole valley is up there, and she has been asked.
    if (flags.adelaAnswered && !flags.damMended) return { lines: cogs.away };
    if (flags.frontUp && !flags.noaReady) return { lines: cogs.hers };
    return { lines: [flags.frontUp ? cogs.invitation.winch : cogs.invitation.wall], then: 'cogs' };
  }
  const found: Finds = map === 'boatshed'
    ? { '>': look.keel, u: flags.shedOpens ? look.mugsOpen : look.mugs, S: look.tins }
    : { '(': flags.frontUp ? look.frontUp : look.front, i: flags.shedOpens ? look.signOpen : look.signBoats, X: look.timber, u: look.tableOut, L: look.lantern };
  if (tile === '<') return map === 'boatshed' ? { lines: look.boat, sets: 'boatSeen' } : { lines: [...look.afloat, ...(shed?.yes ? [look.print(shed.yes)] : [])] };
  if (tile === 'X' && map === 'boatshed') return flags.hildAsked ? { lines: look.nailsAgain } : { lines: look.nails, sets: 'nailsSeen' };
  return found[tile] && { lines: found[tile] };
}

/** Nobody is making fun of anybody down here. */
function inTheCellar(tile: Tile, cell: Cell, s: StoryState): Talk | undefined {
  const { cellar, springtime } = t().later;
  if (tile === 'E') return { lines: [cellar.drawings[rank('cellar', 'E', cell, s) % cellar.drawings.length]!] };
  if (s.flags.damMended) return tile === 'Y' ? { lines: springtime.cellar } : tile === 'U' ? { lines: springtime.nextOne } : undefined;
  return tile === 'Y' ? { lines: [cellar.pleas[rank('cellar', 'Y', cell, s) % cellar.pleas.length]!] } : undefined;
}

/** Whichever wall you try. She always answers, and she never starts. If somebody does, it isn't her. */
function shouting(): Talk {
  const { prompt, calls, quiet } = t().caves.echo;
  return { lines: [], choice: { prompt, options: [...calls, quiet] } };
}

/** Five of them are made of wood, and one of them is enjoying this. */
function inThePyramid(map: MapId, tile: Tile, cell: Cell, s: StoryState): Talk | undefined {
  const { lords, counting, jaguars, roof } = t().pyramid;
  if (tile === '0') return { lines: lords.door };
  if (tile === '?') return { lines: map === 'lords' ? lords.stone : map === 'counting' ? counting.stones[rank(map, tile, cell, s)]! : map === 'jaguars' ? jaguars.stone : roof.stone };
  if (tile !== 'g') return undefined;
  const awake = cell.x === AWAKE.x && cell.y === AWAKE.y;
  if (s.flags.lordsGreeted) return { lines: awake ? lords.awakeAgain : lords.woodAgain };
  const greet: Choice = { ...lords.greet, lines: awake ? lords.awake : lords.wood, ...(awake && { sets: 'lordsGreeted' as const }) };
  return { lines: [lords.each[rank(map, tile, cell, s)]!], choice: { prompt: lords.prompt, options: [greet, lords.pass] } };
}
