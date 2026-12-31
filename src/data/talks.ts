import { rematchTeam, teamOf } from '../core/team.ts';
import type { ItemId, SpeciesId, Want } from '../core/types.ts';
import { t } from '../text/index.ts';
import { KEEPERS, won, type ChallengerId } from './challengers.ts';
import { rootOf } from './creatures.ts';
import { onTheWayDown } from './descent.ts';
import { beast, isBeast, solved, type BeastId } from './legends.ts';
import { lampId, lampsOf } from './map.ts';
import { RELAYS, relayCount } from './lanterns.ts';
import { bested, hasRematch } from './rematches.ts';
import { befriended, type FriendId } from './secrets.ts';
import type { ShadeNpc } from './shades.ts';
import { has, hasWeirling, isAddressee, isOpen, PLEAS, PROMISES, THANKS, unsettled, type Flag, type Promised, type StoryState } from './story.ts';
import type { WorkId } from './works.ts';
import { cameUpAlone, friendAt, isKeeper, NPCS, whereIs, type NpcId, type Volunteer } from './whereabouts.ts';

/*
 * When things are said. The words themselves are in src/text, one file per language.
 * One function per person, and it only ever asks what has happened so far.
 */

/** What happens after the talking. `more`: there is more to say, so the same talk starts again with whatever has changed. */
export type Outcome =
  | 'duel' | 'rematch' | 'beast' | 'riddle' | 'sootkitJoins' | 'shop' | 'more' | 'vows'
  /** Somebody in your party reads a plea to you, in the only way it can. */
  | 'plea' | 'catLeaves' | 'night' | 'catWakes' | 'letter' | 'catJoins'
  /** One dog, three vows. */
  | 'heads'
  /** Noa's boat: somebody gets asked, or somebody turns the cogwheels. */
  | 'askAround' | 'cogs'
  /** An odd job: somebody has asked for something, and now you do it. */
  | WorkId;

export interface Card {
  title: string;
  lines: readonly string[];
  button: string;
}

/** Something you are holding. What is drawn on it, and what it says once somebody has read it to you. */
export interface Paper {
  mark: 'paws' | 'hoof' | 'call' | 'letter';
  lines: readonly string[];
  seals?: { over: string; under: string };
  button: string;
}

export interface Choice {
  label: string;
  detail: string;
  /** How the world answers. */
  lines: readonly string[];
  /** What it takes. Whoever hasn't got it is offered something else. */
  costs?: Partial<Record<ItemId, number>>;
  sets?: Flag;
  /** What you see once the flag is up. */
  after?: readonly string[];
  then?: Outcome;
}

/** Played in order: lines, the paper and what comes of it, the choice and its answer, then `after`. A line in (brackets) is nobody's voice. */
export interface Talk {
  lines: readonly string[];
  paper?: Paper;
  read?: readonly string[];
  choice?: { prompt: string; options: readonly Choice[] };
  after?: readonly string[];
  /** The end of a chapter. */
  card?: Card;
  then?: Outcome;
  /** Flag to raise once everything has been read. */
  sets?: Flag;
  /** Nobody wants to hear the whole introduction again after losing. */
  onlyOnce?: true;
  /** Written for the time without Lancelynx, or for the moment it comes back. See withoutCat(). */
  knows?: true;
  /** Somebody who notices how often you come by. */
  visit?: { friend: FriendId; joins: boolean };
}

/** Who is talking, and on the Waterfall also what for. */
export const speaker = (npc: NpcId): string => (isKeeper(npc) ? `${NPCS[npc].name}, ${t().story.labours.trials[npc]}` : NPCS[npc].name);

const townIsLit = (s: StoryState) => lampsOf('tallow').every((cell) => s.lamps.includes(lampId('tallow', cell)));

// ---------------------------------------------------------------- without somebody to read to you

const catIsHere = (s: StoryState): boolean => s.party.some((c) => c.species === 'lancelynx');
/** You notice how much of this story was read to you by a cat when there is nobody to read it. */
const unread = (lines: readonly string[]): readonly string[] => {
  const left = lines.filter((line) => !line.includes('Lancelynx'));
  return left.length > 0 || lines.length === 0 ? left : [t().later.nobodyReads];
};
export function withoutCat(talk: Talk, s: StoryState): Talk {
  if (talk.knows || catIsHere(s)) return talk;
  return {
    ...talk,
    lines: unread(talk.lines),
    ...(talk.after && { after: talk.after.filter((line) => !line.includes('Lancelynx')) }),
    ...(talk.choice && { choice: { ...talk.choice, options: talk.choice.options.map((option) => ({ ...option, lines: unread(option.lines) })) } }),
  };
}

// ---------------------------------------------------------------- duels

/** Everybody who only wants a duel works the same way: what they say first, what they say when they lose, and what they say from then on. */
export interface Dare {
  hello: readonly string[];
  dare: string;
  beaten: readonly string[];
  later: readonly string[];
}
export function dareOf(id: ChallengerId): Dare {
  const { chosenOnes, volunteers, labours, tobin, tollwether } = t().story;
  const { jaguars: jaguar } = t().pyramid;
  const dares: Record<ChallengerId, Dare> = {
    ...chosenOnes, ...volunteers, ...labours.keepers,
    tobin: { ...tobin, dare: tobin.demonstration },
    tollwether: { ...tollwether, dare: tollwether.waits },
    jaguar,
    narcissus: t().caves.pool,
    charybdis: t().mill.narwrench,
  };
  return dares[id];
}
/** What somebody says when you have won. Two of them hand you something with paw prints on it, and somebody has to deal with that. */
export function concede(id: ChallengerId, s: StoryState): readonly string[] {
  const { beaten: said } = dareOf(id);
  // By spring he has unpacked, and the rest of this is no longer true.
  const beaten = id === 'corvin' && s.flags.damMended ? said.slice(0, 1) : said;
  if (catIsHere(s)) return beaten;
  const { oracleSlip, atlasSlip } = t().later.withoutCat;
  const instead = id === 'oracle' ? oracleSlip : id === 'atlas' ? atlasSlip(s.party[0]!.species) : undefined;
  return beaten.flatMap((line) => (!line.includes('Lancelynx') ? [line] : instead ? [instead] : []));
}
/** What you are letting yourself in for. You always get told, because losing is only a lesson if you could have known. */
const sizeOf = (id: ChallengerId, { party }: StoryState): string => {
  const team = teamOf(id, party);
  return t().story.duel.yes.detail(team.length, Math.max(...team.map(({ level }) => level)));
};
/** `today`: what they have to say at the moment, if the story has given them something better. */
function daring(id: ChallengerId, s: StoryState, today?: readonly string[]): Talk {
  const { hello, dare, later } = dareOf(id);
  const { yes, no, again, late } = t().story.duel;
  const fight = { ...yes, detail: sizeOf(id, s), then: 'duel' as const };
  // Nobody introduces themselves in spring, after a whole night on the same wall.
  if (!s.flags[won(id)]) return { lines: today ?? hello, choice: { prompt: today && !isKeeper(id) ? late : dare, options: [fight, no] }, onlyOnce: true };
  // "No" comes first here, so nobody ends up in a fight by pressing Space once too often.
  const options: Choice[] = [no, { ...fight, label: again.label }];
  if (!hasRematch(id)) return { lines: today ?? later, choice: { prompt: again.prompt, options } };
  // Somebody has been thinking about it. They tell you the rule every time, because it may have been a month.
  const { offer, label, rule } = t().challenges.keepers[id];
  const other: Choice = { label, detail: t().challenges.detail(Math.max(...rematchTeam(id, s.party).map(({ level }) => level))), lines: rule, then: 'rematch' };
  return { lines: today ?? later, choice: { prompt: s.flags[bested(id)] ? again.prompt : offer, options: [...options, other] } };
}

// ---------------------------------------------------------------- the boat

/** What you can say to somebody who says that it isn't finished. Only what you have seen with your own eyes. */
function reasons({ flags, shed, party }: StoryState): Choice[] {
  const { varnish, pegs, question, sawNo, thinksOfNo, goOn } = t().boat.noa;
  const [no] = shed?.no ?? [];
  // It may have gone back to the Guild since then. She remembers it all the same.
  const remembers = no ? [(party.some(({ species }) => rootOf(species) === no) ? sawNo : thinksOfNo)(no)] : [];
  const steps = { sets: 'noaReady' as const, after: [...question, ...remembers, ...goOn] };
  return [...(flags.boatSeen ? [{ ...varnish, ...steps }] : []), ...(flags.nailsSeen ? [{ ...pegs, ...steps }] : [])];
}
/** What the year has to say about boats. */
function thisYear({ flags }: StoryState): string | undefined {
  const { autumn, winter, spring } = t().boat.later;
  return flags.damMended ? spring : flags.catLeft ? winter : flags.homeAgain ? autumn : undefined;
}
/** Hild knows more about it than she lets on. She has been counting nails for nine years. The last of her usual lines is always about nails. */
function hildSays({ flags }: StoryState, usual: readonly string[]): readonly string[] {
  const { before, askedOut, thursday } = t().boat.hild;
  if (flags.hildAsked) return [...usual.slice(0, -1), thursday];
  return [...(flags.boatOut ? askedOut : flags.metNoa ? [before] : []), ...usual];
}

// ---------------------------------------------------------------- everybody, on an ordinary day

/** Not in here: whoever only turns up at the end, and whoever you have to go down for. Those are in descent.ts. */
type Below = ShadeNpc | 'gatekeeper' | 'sharon' | 'sid' | 'clotilde' | 'laura' | 'attie' | 'founder';
type Regular = Exclude<NpcId, 'ballotross' | 'oxbough' | 'lancelynx' | BeastId | Below>;
const TALKS: Record<Regular, (s: StoryState) => Talk> = {
  odda: (s) => {
    const says = t().story.odda;
    if (s.flags.millRunning) return { lines: s.flags.gateOpen ? says.later : says.breakfast };
    if (s.flags.metOdda && hasWeirling(s)) return { lines: says.millTurns, sets: 'millRunning' };
    // Call, refusal, mentor. Refusing is allowed, and the answer to it is a clue.
    return {
      sets: 'metOdda',
      lines: says.hello,
      choice: { prompt: says.cart, options: [says.stay, { ...says.leave, sets: 'tookCart' }] },
      after: [...(hasWeirling(s) ? says.alreadyWeirling : says.findWeirling), ...says.advice],
    };
  },
  pim: (s) => {
    const says = t().story.pim;
    if (has(s, 'ballotross')) return { lines: says.metHer };
    if (s.flags.millRunning) return { lines: says.rumour };
    return { lines: has(s, 'thatchling') ? says.thatchling : says.song };
  },
  bram: (s) => {
    const says = t().story.bram;
    if (s.flags.gateOpen) return { lines: says.open };
    // Threshold guardian: he doesn't want to fight you, he wants to know if you mean it.
    if (s.flags.millRunning) return { lines: says.bread, sets: 'gateOpen' };
    return { lines: [...(s.flags.tookCart ? says.tookCart : []), ...says.closed] };
  },

  // Not needed for the quest either, but every fight brings something she wants.
  smith: (s) => {
    const says = t().story.smith;
    return s.flags.metSmith ? { lines: hildSays(s, says.again), then: 'shop' } : { lines: says.hello, sets: 'metSmith', then: 'shop' };
  },
  noa: (s) => {
    const { flags } = s;
    const { noa: says, asked, later } = t().boat;
    if (flags.hildAsked) return { lines: flags.shedOpens ? later.opens : later.builds, ...(thisYear(s) && { after: [thisYear(s)!] }) };
    // In front of the forge. The other one has said no already, and is still standing there.
    if (flags.boatOut) {
      const { builds, opens, prompt, after } = asked;
      const thanks = after(THANKS.hildAsked!.nails);
      // You closed the game while she was counting.
      if (flags.shedBuilds || flags.shedOpens) return { lines: thanks, sets: 'hildAsked' };
      return {
        lines: [...asked.noa, asked.hild],
        choice: { prompt, options: [{ ...builds, sets: 'shedBuilds' }, { ...opens, sets: 'shedOpens' }] },
        after: thanks,
        sets: 'hildAsked',
      };
    }
    if (!flags.metNoa) return { lines: says.hello, choice: { prompt: says.prompt, options: [says.door, says.missing] }, after: says.after, sets: 'metNoa' };
    if (flags.noaReady) return { lines: says.ready };
    if (flags.frontUp) return { lines: says.light, choice: { prompt: says.between, options: [...reasons(s), says.allRight] } };
    if (flags.boltOut) return { lines: says.turning };
    if (!flags.boltSeen) return { lines: says.waiting };
    const again = (s.shed?.no.length ?? 0) > 0;
    return { lines: again ? says.stillAsking : says.bolt, choice: { prompt: says.ask, options: [{ ...says.somebody, lines: [], then: 'askAround' }, says.notNow] } };
  },

  // Not needed for the quest. She is how you learn that lighting a lamp matters to somebody.
  nell: (s) => {
    const says = t().story.nell;
    const notice = relayCount(s.lamps) === RELAYS.length ? [t().lantern.notice] : [];
    if (s.flags.lampsThanked) return { lines: [...says.later, ...notice] };
    if (townIsLit(s)) return { lines: [...says.thanks, ...notice], sets: 'lampsThanked' };
    return { lines: [...says.hello, ...notice] };
  },
  josper: (s) => {
    const says = t().story.josper;
    if (s.flags.homeAgain) return inTheCellar(s);
    if (s.flags.orderRead) return { lines: says.order };
    if (s.flags.metJosper) return { lines: says.later };
    return {
      sets: 'metJosper',
      lines: says.hello,
      choice: { prompt: says.drawer, options: [says.itDoes, says.howDoYouKnow] },
      // Some people walk past the only light in town and pick a fight first.
      after: s.flags.metTobin ? says.goodbye.map((line, i) => (i === 1 ? says.knowsRook : line)) : says.goodbye,
    };
  },
  tobin: (s) => {
    const says = t().story.tobin;
    if (s.flags.beatTobin) return { lines: says.later };
    return {
      lines: s.flags.metTobin ? says.again : says.hello,
      choice: { prompt: says.demonstration, options: [{ ...says.show, then: 'duel' }, says.notNow] },
      sets: 'metTobin',
    };
  },
  boundThatchling: ({ flags }) => ({ lines: flags.tobinAnswered ? t().later.dam.crowd.boundThatchling : t().story.pacts.thatchling }),
  boundWeirling: ({ flags }) => ({ lines: flags.tobinAnswered ? t().later.dam.crowd.boundWeirling : t().story.pacts.weirling }),
  boundWickit: (s) => ({ lines: townIsLit(s) ? t().story.pacts.wickitLit : t().story.pacts.wickit }),
  /**
   * The one creature you can lose by assuming, whether you assume it wants to stay or assume it wants to go.
   * You can make up for that, but not in one sentence. See secrets.ts.
   * The first option does nothing, so nobody loses it by pressing Space once too often.
   */
  sootkit: (s) => {
    const says = t().story.pacts;
    if (!s.flags.beatTobin) return { lines: says.sootkit };
    return {
      lines: says.waiting,
      choice: {
        prompt: says.itIsWaiting,
        options: [
          says.wait,
          { ...says.welcome, sets: 'sootkitLeft' },
          { ...says.free, sets: 'sootkitLeft' },
          { ...says.ask, sets: 'sootkitAsked', then: 'sootkitJoins' },
        ],
      },
    };
  },
  adela: (s) => {
    const says = t().story.adela;
    if (s.flags.orderRead) return { lines: says.later };
    if (!s.flags.beatTobin) return { lines: says.busy };
    // She isn't cruel. It also means that nobody can miss what Josper says about the drawer.
    if (!s.flags.metJosper) return { lines: says.goAndGetWarm };
    return { lines: says.order, choice: { prompt: says.holdsItOut, options: [says.take, says.cantRead] }, after: says.goodbye, sets: 'orderRead' };
  },

  // There is a paper in your bag that is about all of them. The game doesn't mention it. It only keeps the button there.
  tollwether: (s) => {
    const says = t().story.tollwether;
    if (s.flags.beatTollwether) return { lines: says.later };
    if (!s.flags.metTollwether) {
      return { lines: says.hello, choice: { prompt: says.slate, options: [says.whatAnswer, says.missed] }, after: says.sizesUp, sets: 'metTollwether', then: 'more' };
    }
    const prophecy = { ...says.prophecy, sets: 'prophecyTold' as const, then: 'more' as const };
    // Nobody up here fights with somebody who hasn't been to have a look.
    const path = t().works.path;
    if (!s.flags.pageShown) {
      if (s.flags.pageFound) return { lines: path.showIt, sets: 'pageShown', then: 'more' };
      const lines = s.flags.halfFound ? path.half : s.flags.pathShown ? path.looking : path.goAndLook;
      return { lines, sets: 'pathShown', ...(!s.flags.prophecyTold && { choice: { prompt: t().works.path.waits, options: [{ ...path.go, lines: [] }, prophecy] } }) };
    }
    return { lines: says.again, choice: { prompt: says.waits, options: [{ ...says.spar, detail: sizeOf('tollwether', s), then: 'duel' }, ...(s.flags.prophecyTold ? [] : [prophecy]), says.notNow] } };
  },
  // It says nothing. See visit().
  strawman: () => ({ lines: [] }),
  roofer: () => ({ lines: t().story.upHere.roofer }),
  lighter: () => ({ lines: t().story.upHere.lighter }),
  // It is still waiting for the same question. The two wrong answers are gone: it has gone up the hill already, and without being told.
  sootkitHome: (s) => {
    const { pacts, upHere } = t().story;
    if (!cameUpAlone(s)) return { lines: upHere.sootkit };
    return { lines: upHere.sootkitAlone, choice: { prompt: pacts.itIsWaiting, options: [pacts.wait, { ...pacts.ask, sets: 'sootkitAsked', then: 'sootkitJoins' }] } };
  },
  oldWeirling: (s) => atWork('odda', s, t().works.wheel.weirling, t().later.winter.oldWeirling),
  gateLifter: (s) => atWork('bram', s, t().works.gate.lifter, t().later.winter.gateLifter),
  singer: (s) => atWork('pim', s, t().works.verse.singer, t().later.winter.singer),
  // Two ways past it, and only one of them is in the sagas.
  jaguar: (s) => {
    const talk = daring('jaguar', s, s.flags.jaguarFed ? t().pyramid.jaguars.later : undefined);
    if (s.flags.jaguarFed || s.flags.beatJaguar) return talk;
    const { feed, nothing } = t().pyramid.jaguars;
    const [fight, no] = talk.choice!.options;
    const stew: Choice = (s.items?.stew ?? 0) > 0 ? { ...feed, costs: { stew: 1 }, sets: 'jaguarFed' } : nothing;
    return { ...talk, choice: { ...talk.choice!, options: [fight!, stew, no!] } };
  },
  // Homer has her swallow the sea three times a day. A trumpet is not in Homer.
  charybdis: (s) => {
    const says = t().mill.narwrench;
    const talk = daring('charybdis', s, s.flags.hiccupsGone ? says.later : undefined);
    if (s.flags.hiccupsGone || s.flags.beatCharybdis) return talk;
    const [fight, no] = talk.choice!.options;
    const fright: Choice = (s.items?.trumpet ?? 0) > 0 ? { ...says.trumpet, costs: { trumpet: 1 }, sets: 'hiccupsGone' } : says.boo;
    return { ...talk, choice: { ...talk.choice!, options: [fight!, fright, no!] } };
  },
  // The prophecy said that Narcissus would live to a great age, as long as he never got to know himself. You have two ways of finding out.
  narcissus: (s) => {
    const talk = daring('narcissus', s, s.flags.pebbleThrown ? t().caves.pool.later : undefined);
    if (s.flags.pebbleThrown || s.flags.beatNarcissus) return talk;
    const [fight, no] = talk.choice!.options;
    return { ...talk, choice: { ...talk.choice!, options: [fight!, { ...t().caves.pool.pebble, sets: 'pebbleThrown' }, no!] } };
  },
  ...(Object.fromEntries((['wilmot', 'ottoline', 'corvin', 'gableback', 'bruinoche', 'lampyre', 'scarecrew', 'weirwolf', ...KEEPERS] as const).map((id) => [id, (s: StoryState) => daring(id, s)])) as Record<
    'wilmot' | 'ottoline' | 'corvin' | Volunteer | (typeof KEEPERS)[number], (s: StoryState) => Talk>),
};

// ---------------------------------------------------------------- chapters four and five

/** What Josper kept, and why that isn't the same as answering it. */
function inTheCellar({ flags }: StoryState): Talk {
  const { cellar, pleas } = t().later;
  if (flags.catLeft) return flags.pleasTaken ? { lines: pleas.josper.later } : { lines: pleas.josper.gives, sets: 'pleasTaken' };
  if (flags.josperTold) return { lines: cellar.josper.again };
  const { hello, shows, learning, quiet, after } = cellar.josper;
  return { lines: hello, choice: { prompt: shows, options: [learning, quiet] }, after, sets: 'josperTold', knows: true };
}

/** What people say since you came home. Undefined for everybody who hasn't noticed anything. */
function lately(npc: Regular, s: StoryState): Talk | undefined {
  const { flags } = s;
  const { autumn, winter, pleas } = t().later;
  if (!flags.homeAgain) return undefined;
  if (isAddressee(npc)) {
    if (flags[PLEAS[npc]]) return npc === 'adela' ? { lines: pleas.adela.gate } : promised(npc, s);
    if (flags.sealed) return npc === 'adela' ? hers(s) : { lines: pleas[npc].brings, then: 'plea' };
    if (flags.catLeft) return { lines: winter[npc] };
    if (npc === 'odda' && !flags.cellarOpen) {
      const { key, waiting, dry } = t().mill.odda;
      return flags.millDrained ? { lines: dry } : flags.millAsked ? { lines: waiting } : { lines: [...autumn.odda, ...key], sets: 'millAsked' };
    }
    return npc === 'odda' || npc === 'pim' || npc === 'bram' ? { lines: autumn[npc] } : undefined;
  }
  // First things first: she has been waiting for that light since chapter two.
  if (npc === 'nell' && flags.catLeft && (flags.lampsThanked || !townIsLit(s))) return { lines: winter.nell };
  return undefined;
}

/** They know what it says by now. Whether you have the time is another question, and it is an honest one: nothing happens if you haven't. */
function promised(npc: Promised, s: StoryState, lines: readonly string[] = t().later.pleas[npc].later): Talk {
  const id = PROMISES[npc];
  const { offer, later } = t().works[id];
  if (!isOpen(npc, s)) return { lines: later };
  const { prompt, go, no } = offer;
  return { lines, choice: { prompt, options: [{ ...go, lines: go.lines(s.party[0]!.species), then: id }, no] } };
}
/** The same offer, from the one who is going to do most of it. */
const atWork = (npc: Promised, s: StoryState, waiting: readonly string[], done: readonly string[]): Talk => (isOpen(npc, s) ? promised(npc, s, waiting) : { lines: done });

/** The oldest one, and the only one that nobody can read to you. */
function hers(s: StoryState): Talk {
  const says = t().later.pleas.adela;
  if (unsettled(s).length > 1) return { lines: says.others };
  return {
    lines: says.brings,
    paper: { mark: 'hoof', lines: [], button: t().later.pleas.showHer },
    // Whoever has been to the bottom of the Waterfall knows this hoof.
    read: [...(s.flags.beatAtlas ? [says.seenBefore] : []), ...says.acts(s.party[0]!.species), ...says.after],
    choice: { prompt: says.question, options: [says.oneWord, says.dontKnow] },
    after: says.gate,
    card: t().later.chapterFiveEnd,
    sets: 'adelaAnswered',
  };
}

export type Reader = Promised;
export interface Plea {
  acts: readonly string[];
  /** Three ways to understand it. Somebody has thought about the wrong ones as well. */
  readings: readonly { label: string; lines?: readonly string[] }[];
  right: number;
  paper: Paper;
  after: readonly string[];
}
/** Never in the same place, and never told: if you have been watching them for three seasons, you know. */
const RIGHT_PLACE: Record<Reader, number> = { odda: 1, pim: 2, bram: 0, tobin: 1 };
export function pleaTo(npc: Reader): Plea {
  const { pleas } = t().later;
  const { acts, wrong, right, paper, after } = pleas[npc];
  const readings: { label: string; lines?: readonly string[] }[] = [...wrong];
  readings.splice(RIGHT_PLACE[npc], 0, { label: right });
  return { acts, readings, right: RIGHT_PLACE[npc], paper: { mark: 'paws', lines: paper, seals: pleas.seals, button: pleas.fold }, after };
}

// ---------------------------------------------------------------- chapter six

/** The first time in a hundred years that anybody waits for the answer. */
const nightfall = ({ flags, party, lodge }: StoryState): Talk['choice'] => {
  // First the water, then the crack, and then everything else.
  if (!flags.pagesLaid) return undefined;
  const next = !flags.waterRouted ? 'spillways' : !flags.wallShored ? 'crack' : undefined;
  if (next) {
    const { prompt, go, no } = t().works[next].offer;
    return { prompt, options: [{ ...go, lines: [], then: next }, { ...no, lines: [] }] };
  }
  const { sunset, ready, notYet } = t().later.dam;
  return { prompt: sunset, options: [{ ...ready, detail: ready.detail(party.length + lodge.length), lines: [], then: 'night' }, { ...notYet, lines: [] }] };
};

function atTheDam(npc: NpcId, s: StoryState): Talk {
  const { flags } = s;
  const { dam } = t().later;
  const { crowd } = dam;
  switch (npc) {
    case 'ballotross':
      if (flags.voted) return { lines: dam.later };
      return {
        lines: [...dam.count, ...(has(s, 'ballotross') ? [dam.flewAhead] : [])],
        choice: { prompt: dam.write, options: [dam.sorry, dam.thanks, dam.morning] },
        after: dam.counted,
        sets: 'voted',
      };
    case 'oxbough': {
      if (flags.oxboughAsked) return flags.pagesLaid ? { lines: dam.waits, choice: nightfall(s) } : { lines: t().works.pages.waits };
      if (!flags.voted) return { lines: dam.oxbough };
      // Three vows that have worked on everybody else, and the one thing that nobody has tried.
      const vow = (want: Want): Choice => ({ label: t().offers[want].label, detail: t().offers[want].detail, lines: dam.vows[want], then: 'more' });
      return {
        lines: dam.oxbough,
        choice: { prompt: dam.hands, options: [vow('meal'), vow('rest'), vow('company'), { ...dam.ask, lines: dam.asked, sets: 'oxboughAsked', after: dam.readOut, then: 'more' }] },
        onlyOnce: true,
        knows: true,
      };
    }
    case 'lancelynx': return { lines: dam.cat, knows: true };
    case 'tollwether':
      if (!flags.oxboughAsked) return { lines: crowd.tollwether };
      return flags.pagesLaid ? { lines: t().works.pages.tollwether, choice: nightfall(s) } : { lines: t().works.pages.unfold, sets: 'pagesLaid', then: 'more' };
    case 'singer': return { lines: flags.oxboughAsked ? t().works.verse.hums : crowd.singer };
    case 'adela': return flags.pagesLaid ? { lines: [], choice: nightfall(s) } : { lines: crowd.adela };
    default: return { lines: npc in crowd ? crowd[npc as keyof typeof crowd] : [] };
  }
}

// ---------------------------------------------------------------- spring

function inSpring(npc: NpcId, s: StoryState): Talk | undefined {
  const { springtime, ending } = t().later;
  if (npc === 'lancelynx') return { lines: ending.never, choice: { prompt: ending.hands, options: [{ ...ending.ask, lines: ending.asked, then: 'catWakes' }] }, knows: true };
  if (npc === 'smith') return { lines: hildSays(s, springtime.smith), sets: 'metSmith', then: 'shop' };
  if (isKeeper(npc)) return daring(npc, s, springtime.keepers[npc]);
  if (npc === 'wilmot' || npc === 'ottoline' || npc === 'corvin' || npc === 'tollwether') return daring(npc, s, springtime[npc]);
  return npc in springtime ? { lines: springtime[npc as 'odda'] } : undefined;
}

/** It doesn't talk, and it doesn't chase you either. First it wants to know something. Then you get told how strong it is, and after that it is your idea. */
function beforeA(id: BeastId, { flags }: StoryState): Talk {
  const { beasts, prompt, yes, no, listen } = t().legends;
  if (!flags[solved(id)]) return { lines: beasts[id].hello, choice: { prompt: listen.prompt, options: [{ ...listen, then: 'riddle' }, no] }, onlyOnce: true };
  return { lines: beasts[id].hello, choice: { prompt, options: [{ ...yes, detail: yes.detail(beast(id).level), then: 'beast' }, no] }, onlyOnce: true };
}

/** One more time. Whatever is usually said there stays possible, right up to the visit on which there is something better to do. */
export function visit(friend: FriendId, s: StoryState, usual: Talk): Talk {
  if (s.flags[befriended(friend)]) return usual;
  const talks: readonly (readonly string[])[] = t().secrets.friends[friend];
  const time = Math.min(s.visits?.[friend] ?? 0, talks.length - 1);
  const lines = talks[time]!;
  if (time === talks.length - 1) return { lines, visit: { friend, joins: true } };
  return { ...usual, lines: lines.length > 0 ? lines : usual.lines, visit: { friend, joins: false } };
}
/**
 * The one with the bell has a job to do until spring. After that it has time, and doesn't know yet what people do with it.
 * And nine visits are for making up for something. Whoever never got a wrong answer only needs to be asked.
 */
const isFree = (friend: FriendId, { flags }: StoryState): boolean => (friend === 'tollwether' ? flags.damMended : friend === 'sootkit' ? flags.sootkitLeft : true);

export function talkTo(npc: NpcId, s: StoryState): Talk {
  if (isBeast(npc)) return beforeA(npc, s);
  const talk = usually(npc, s);
  const friend = friendAt(npc);
  return withoutCat(friend && isFree(friend, s) && whereIs(npc, s)?.map !== 'dam' ? visit(friend, s, talk) : talk, s);
}
const usually = (npc: Exclude<NpcId, BeastId>, s: StoryState): Talk =>
  onTheWayDown(npc, s) ?? (whereIs(npc, s)?.map === 'dam' ? atTheDam(npc, s) : ((s.flags.damMended ? inSpring(npc, s) : undefined) ?? lately(npc as Regular, s) ?? TALKS[npc as Regular](s)));

/** Whoever is in the picture next to the words. */
export const looksLike = (npc: NpcId, s: StoryState): SpeciesId | undefined => whereIs(npc, s)?.creature ?? NPCS[npc].creature;
