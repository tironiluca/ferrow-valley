import { miniature } from '../art/atlas.ts';
import { itemPicture, personFace, pagePortrait, scrollPicture, stamp } from '../art/textures.ts';
import { MAX_SPEND } from '../core/battle.ts';
import { CLOSED, FOOTING, GUARD_FOOTING, GUARD_TURNS, RIDDLE_TURNS } from '../core/maneuvers.ts';
import { awake, bestOf, changeOf, createCreature, evolve, FITS, GLORY_PERSUASION, MAX_LEVEL, peakOf, promiseOf, statsOf, strengthOf, usualStrength } from '../core/formulas.ts';
import { leapChances, leapsAt, leapsOf, LESSONS_FOR_A_LEAP, MOST_TRAINING, teaches, TRAINING, untrained } from '../core/practice.ts';
import { MOST, evenGifts, gradeOf, GRADES, powerOf, type Grade } from '../core/gifts.ts';
import { isUntouched } from '../core/field.ts';
import { NO_MODIFIERS, type Modifiers } from '../core/modifiers.ts';
import { canForget, decline, MOVE_SLOTS, moveOf, remember, repertoire } from '../core/moves.ts';
import { looseEnds } from '../core/ends.ts';
import { chapterOf, progressOf } from '../core/progress.ts';
import { helps, treat } from '../core/satchel.ts';
import { fitting, isLooking, pagesFor, STATUSES, statusOf, toggled, type Search } from '../core/search.ts';
import { canLeave, canSendHome, isBelow, placesIn, sorted, SORTS, type Sort } from '../core/team.ts';
import { callBand, isTogether, keepBand, LONGEST_NAME, MOST_BANDS, planFor, type Absence, type Band } from '../core/bands.ts';
import { ROLES, rolesOf } from '../core/roles.ts';
import { ELEMENTS, ITEMS, WANTS, type Creature, type ElementId, type ItemId, type MoveId, type SpeciesId, type Stats } from '../core/types.ts';
import { same } from '../core/world.ts';
import { BEATS, DESK_VOWS, mortalBest, rootOf, SPECIES, totalOf, VOWS } from '../data/creatures.ts';
import { betters, isForOne, ITEM_EFFECTS, KETTLE_TEA, onTheRoad } from '../data/items.ts';
import { AWE, BEAST_IDS, type LegendId } from '../data/legends.ts';
import { hauntsOf, MAPS, type Exit } from '../data/map.ts';
import { atlas } from '../data/atlas.ts';
import { notebook } from '../data/notebook.ts';
import { waysBack } from '../data/routes.ts';
import type { Prize } from '../data/challengers.ts';
import { canImprove, canOffer, canToggle, improve, maxRank, OFFERINGS, priceOf, rankOf, type SkillId, skillsIn, SLOTS, toggle, WINS_PER_POINT } from '../data/skills.ts';
import { buy, canForge, forge, GEAR_IDS, improvements, priceOfGear, priceOfItem, refusal, stockOf, type GearId } from '../data/smithy.ts';
import { laurels, wildLimit } from '../data/story.ts';
import { TREASURES } from '../data/treasures.ts';
import { NPCS } from '../data/whereabouts.ts';
import { canDo, helpersFor, knows, TAUGHT, WONDER_IDS, type TaughtId, type WonderId } from '../data/wonders.ts';
import { canKeep, fromText, isSaved, keep, slotAt, SLOT_IDS, type Slot, type SlotId } from '../saves.ts';
import { calm, saveMotion } from '../motion.ts';
import { asText, legendJoined, meet, saveLanguage, savePad, saveSession, type Session } from '../state.ts';
import { language, LANGUAGES, t, type Language } from '../text/index.ts';
import type { Comparison } from '../ui/compare.ts';
import type { Option, Ui } from '../ui/ui.ts';
import { copyText } from '../ui/clipboard.ts';

/** What the menus need from the map underneath them. */
export interface MenuHost {
  session: Session;
  readonly modifiers: Modifiers;
  refresh(): void;
  repaint(): void;
  showEvolution(from: SpeciesId, into: SpeciesId): Promise<void>;
  /** True if you did it. */
  restart(): Promise<boolean>;
  /** Go on from somewhere else. */
  resume(session: Session): Promise<void>;
  /** Back to where you came in, and everything you have pushed around as well. */
  startOver(): Promise<void>;
  /** Back to the last kettle, through the air. */
  flyHome(): Promise<void>;
  /** And back to somewhere else, on foot. */
  walkBack(doors: readonly Exit[]): Promise<void>;
  collect(prize: Partial<Prize>): void;
  /** The same prize, in words. */
  partsOf(prize: Partial<Prize>): string[];
}

/** How many names a goodbye lists before it says "and others". */
const NAMED = 8;

/** What you can eat, drink or sniff at. From the cup of tea to the one that you save for the end. */
const FOOD = ['tea', 'stew', 'nectar', 'porridge', 'fig', 'salts', 'feather'] as const satisfies readonly ItemId[];

const fearsOf = (element: ElementId): ElementId[] => ELEMENTS.filter((other) => BEATS[other].includes(element));

const loaded = (slot: Slot): Session | undefined => (isSaved(slot) ? slot.session : undefined);
/** What you recognise a save by: how far it was, who was walking in front, and when. */
function slotCard(id: SlotId): Pick<Option<SlotId>, 'label' | 'detail' | 'picture'> {
  const text = t().saves;
  const name = id === 'before' ? text.before : text.slot(id);
  const slot = slotAt(id);
  if (!isSaved(slot)) return { label: name, detail: slot === 'empty' && id === 'before' ? text.beforeDetail : text[slot] };
  const { at, session } = slot;
  const { species, level } = session.party[0]!;
  const { percent } = progressOf(session);
  const when = new Intl.DateTimeFormat(text.locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(at);
  return { label: text.where(name, chapterOf(session), percent), detail: text.who(SPECIES[species].name, level, when), picture: () => stamp(species) };
}

/** Everything you can open while standing around: the team, their moves, your skills, the shop, the Roll of Honour. */
export class Menus {
  private readonly host: MenuHost;
  private readonly ui: Ui;
  private sort: Sort = 'level';
  /** Whom you are looking for at the Guild. It starts empty every time, so that nobody ever seems to be gone. */
  private search: Search = {};

  constructor(host: MenuHost, ui: Ui) {
    this.host = host;
    this.ui = ui;
  }

  /** Asked for every time: starting over replaces it. */
  private get session(): Session {
    return this.host.session;
  }

  /** Points for the badge on the menu button. Once there is nothing left to learn, it stops nagging: an offering can wait. */
  toSpend(): number {
    const { skills, flags } = this.session;
    return this.hasHandbook && skillsIn(flags).some((id) => priceOf(skills, id)) ? skills.points : 0;
  }

  async open(): Promise<void> {
    for (;;) {
      const { skills, vows, items, nails, flags, met } = this.session;
      const { percent } = progressOf(this.session);
      const text = t().menu;
      const held = ITEMS.reduce((sum, id) => sum + items[id], 0);
      const choice = await this.ui.choose(`${text.vows(vows)} ${text.nails(nails, flags.metSmith)}`, [
        { label: text.team, detail: text.teamDetail, icon: 'team', value: 'team' as const },
        { label: text.satchel, detail: text.satchelDetail(held), disabled: held === 0, icon: 'items', value: 'satchel' as const },
        {
          label: text.skills,
          detail: this.hasHandbook ? text.skillsDetail(skills.points) : text.noHandbook,
          active: this.toSpend() > 0,
          disabled: !this.hasHandbook,
          icon: 'skills', value: 'skills' as const,
        },
        { label: text.wonders, detail: text.wondersDetail(WONDER_IDS.filter((id) => knows(id, this.session)).length, WONDER_IDS.length), icon: 'wonders', value: 'wonders' as const },
        { label: text.book, detail: text.bookDetail(met.length, Object.keys(SPECIES).length), icon: 'book', value: 'book' as const },
        { label: text.progress, detail: text.progressDetail(percent, flags.laboursSeen ? laurels(this.session) : undefined), icon: 'progress', value: 'progress' as const },
        { label: text.atlas, detail: text.atlasDetail, icon: 'atlas', value: 'atlas' as const },
        { label: text.notebook, detail: text.notebookDetail, icon: 'notebook', value: 'notebook' as const },
        { label: text.chart, detail: text.chartDetail, icon: 'elements', value: 'chart' as const },
        { label: text.guide, detail: text.guideDetail, icon: 'guide', value: 'guide' as const },
        { label: text.save, detail: text.saveDetail, icon: 'save', value: 'save' as const },
        { label: text.load, detail: text.loadDetail, icon: 'load', value: 'load' as const },
        { label: text.language, detail: LANGUAGES[language()], icon: 'language', value: 'language' as const },
        { label: text.pad, detail: this.ui.hasPad ? text.padShown : text.padHidden, icon: 'controls', value: 'pad' as const },
        { label: text.motion, detail: calm() ? text.motionLess : text.motionAll, icon: 'motion', value: 'motion' as const },
        { label: t().common.close, back: true, value: undefined },
      ], { navigation: true });
      if (choice === 'team') await this.openTeam();
      else if (choice === 'satchel') {
        if (await this.openSatchel()) return;
      }
      else if (choice === 'skills') await this.openSkills();
      else if (choice === 'wonders') {
        if (await this.openWonders()) return;
      }
      else if (choice === 'book') await this.openBook();
      else if (choice === 'progress') await this.ui.progress(progressOf(this.session), looseEnds(this.session), this.session.flags.laboursSeen, wildLimit(this.session));
      else if (choice === 'atlas') {
        const ways = waysBack(this.session);
        const to = await this.ui.atlas(atlas(this.session), (site) => miniature(site, flags, this.session.lamps), ways);
        const way = to && ways.get(to);
        if (way?.open) return this.host.walkBack(way.doors);
      }
      else if (choice === 'notebook') await this.ui.notebook(notebook(this.session));
      else if (choice === 'chart') await this.openChart();
      else if (choice === 'guide') await this.openGuide();
      else if (choice === 'language') await this.openLanguages();
      else if (choice === 'pad') {
        savePad(!this.ui.hasPad);
        this.ui.usePad(!this.ui.hasPad);
      }
      else if (choice === 'motion') {
        saveMotion(!calm());
        // Whatever is breathing or drifting out there was told when it was built.
        this.host.repaint();
      }
      else if (choice === 'save') await this.openSave();
      else if (choice === 'load') {
        if (await this.openLoad()) return;
      }
      else return;
    }
  }

  /** What you carry, and what it is good for. Returns true if what you took out is something that happens out there. */
  private async openSatchel(): Promise<boolean> {
    let last: ItemId | undefined;
    for (;;) {
      const { items, party, found, unseen, map } = this.session;
      const text = t().satchel;
      const useful = (id: ItemId) => {
        const { kind } = ITEM_EFFECTS[id];
        if (kind === 'hide') return unseen === 0;
        return kind === 'home' ? !MAPS[map].indoor : party.some((creature) => helps(id, creature));
      };
      const about = (id: ItemId) => {
        const { detail } = t().items[id];
        if (!onTheRoad(id)) return text.forFights(detail);
        return useful(id) ? detail : ITEM_EFFECTS[id].kind === 'home' ? text.outdoors(detail) : text.notNeeded(detail);
      };
      const now = (id: ItemId) => onTheRoad(id) && useful(id);
      const held = ITEMS.filter((id) => items[id] > 0);
      if (held.length === 0) return false;
      const options: Option<ItemId | undefined>[] = [
        // What you can use right now comes first.
        ...[...held.filter(now), ...held.filter((id) => !now(id))].map((id) => ({ label: t().items[id].name, aside: `×${items[id]}`, detail: about(id), disabled: !now(id), picture: () => itemPicture(id), value: id })),
        { label: t().common.done, back: true, value: undefined },
      ];
      const title = [text.title(found.length, TREASURES.length), ...(unseen > 0 ? [text.unseen(unseen)] : [])].join('\n');
      last = await this.ui.choose(title, options, { shelf: true, focus: Math.max(0, options.filter((option) => !option.disabled).findIndex((option) => last && option.value === last)) });
      if (!last) return false;
      if (await this.takeOut(last)) return true;
    }
  }

  /** Whoever changes their mind still has it. */
  private async takeOut(item: ItemId): Promise<boolean> {
    const effect = ITEM_EFFECTS[item];
    const { items } = this.session;
    const { used } = t().items[item];
    const face = { quiet: itemPicture(item) };
    if (effect.kind === 'hide' || effect.kind === 'home') {
      items[item] -= 1;
      if (effect.kind === 'hide') this.session.unseen = effect.steps;
      await this.ui.say('', [used], face);
      if (effect.kind === 'home') await this.host.flyHome();
      return true;
    }
    const who = isForOne(item) ? await this.askWho(item) : this.session.party.filter((creature) => helps(item, creature));
    if (!who) return false;
    items[item] -= 1;
    await this.ui.say('', [used], face);
    for (const before of who) {
      const { creature, learned } = treat(item, before, Math.random);
      this.replace(before, creature);
      if (betters(item)) await this.ui.say('', [t().satchel.kindled(creature.species, gradeOf(before), gradeOf(creature))]);
      if (effect.kind === 'level') await this.ui.say('', [t().battle.levelUp(creature.species, creature.level), ...learned.map((id) => t().battle.learns(creature.species, id))]);
    }
    this.host.refresh();
    await this.checkMoves();
    await this.checkGrowth();
    return false;
  }

  private async askWho(item: ItemId): Promise<Creature[] | undefined> {
    const { party } = this.session;
    const { kind } = ITEM_EFFECTS[item];
    const text = t().satchel;
    // The same button as on the team page. What it says under the name is what is about to change.
    const now = (creature: Creature) =>
      kind === 'level' && creature.level < MAX_LEVEL ? text.level(creature.level, creature.level + 1) : betters(item) ? t().info.grade(gradeOf(creature)) : t().common.hp(creature.hp, statsOf(creature).hp);
    const chosen = await this.ui.choose<Creature | undefined>(text.who(item), [
      ...party.map((creature) => ({
        label: t().common.creature(creature.species, creature.level),
        detail: now(creature),
        element: SPECIES[creature.species].element,
        grade: gradeOf(creature),
        crowned: SPECIES[creature.species].legendary,
        hp: { now: creature.hp, max: statsOf(creature).hp },
        picture: () => stamp(creature.species),
        disabled: !helps(item, creature),
        value: creature,
      })),
      { label: t().common.back, back: true, value: undefined },
    ], { roster: true });
    return chosen && [chosen];
  }

  /** Three pages that only change when you say so. */
  private async openSave(): Promise<void> {
    const text = t().saves;
    for (;;) {
      const chosen = await this.ui.choose(text.save, [
        ...SLOT_IDS.map((id) => ({ ...slotCard(id), value: id })),
        { label: text.copy, detail: text.copyDetail, slim: true, value: 'copy' as const },
        { label: t().common.back, back: true, value: undefined },
      ], { roster: true, single: true });
      if (!chosen) return;
      if (chosen === 'copy') {
        await this.copySave();
        continue;
      }
      // The first answer changes nothing, as everywhere else.
      if (slotAt(chosen) !== 'empty' && !(await this.ui.choose(text.overwrite, [{ label: text.overwriteNo, value: false }, { label: text.overwriteYes, value: true }]))) continue;
      await this.ui.say('', [keep(chosen, this.session) ? text.saved : text.refused]);
    }
  }

  /** Back to one of them, or to somewhere else altogether. True if you went. */
  private async openLoad(): Promise<boolean> {
    const text = t().saves;
    for (;;) {
      const chosen = await this.ui.choose(text.load, [
        ...([...SLOT_IDS, 'before'] as const).map((id) => ({ ...slotCard(id), disabled: !isSaved(slotAt(id)), value: id })),
        { label: text.paste, detail: text.pasteDetail, slim: true, value: 'paste' as const },
        { label: text.restart, detail: text.restartDetail, slim: true, value: 'restart' as const },
        { label: t().common.back, back: true, value: undefined },
      ], { roster: true, single: true });
      if (!chosen) return false;
      if (chosen === 'restart') {
        if (await this.host.restart()) return true;
        continue;
      }
      const session = chosen === 'paste' ? await this.pasted() : loaded(slotAt(chosen));
      if (!session) continue;
      if (!(await this.ui.choose(canKeep() ? text.goBack : text.goBackLost, [{ label: text.goBackNo, value: false }, { label: text.goBackYes, value: true }]))) continue;
      await this.host.resume(session);
      return true;
    }
  }

  private async pasted(): Promise<Session | undefined> {
    const text = t().saves;
    const given = await this.ui.takeIn(text.pasteTitle, text.pasteHow, text.pasteYes, t().common.back);
    if (given === undefined) return undefined;
    const session = fromText(given);
    if (typeof session !== 'string') return session;
    await this.ui.say('', [session === 'newer' ? text.pasteNewer : text.pasteUnreadable]);
    return undefined;
  }

  /** The save lives in one browser and nowhere else. This is the way out of there. */
  private async copySave(): Promise<void> {
    const text = t().copied;
    const save = asText(this.session);
    if (await copyText(save)) await this.ui.say('', [text.done]);
    else await this.ui.handOver(text.title, text.byHand, save, t().common.done);
  }

  private async openLanguages(): Promise<void> {
    const ids = Object.keys(LANGUAGES) as Language[];
    const options = ids.map((id) => ({ label: LANGUAGES[id], active: id === language(), value: id }));
    saveLanguage(await this.ui.choose(t().menu.language, options, { focus: ids.indexOf(language()) }));
    this.host.refresh();
  }

  /** What creatures can do on the road, who of yours could, and a way out for whoever has pushed the wrong boulder. True if you took it. */
  private async openWonders(): Promise<boolean> {
    const text = t().wonders;
    for (;;) {
      const { session } = this;
      const { party, lodge, map, cell, entry, board } = session;
      const status = (id: WonderId): string => {
        if (!knows(id, session)) return text.where[id as TaughtId];
        const [here] = helpersFor(id, party);
        const [there] = helpersFor(id, lodge);
        return here ? text.here(here.species) : there ? text.waiting(there.species) : text.needs(id);
      };
      const canRetreat = (!MAPS[map].indoor || MAPS[map].below) && !(same(cell, entry) && isUntouched(board));
      const choice = await this.ui.choose<WonderId | 'startOver' | undefined>(text.title(WONDER_IDS.filter((id) => knows(id, session)).length, WONDER_IDS.length), [
        // First, because whoever is looking for it has been looking for something for a while already.
        ...(canRetreat ? [{ label: text.startOver, detail: text.startOverDetail, slim: true, value: 'startOver' as const }] : []),
        ...WONDER_IDS.map((id) => {
          const [who] = helpersFor(id, [...party, ...lodge]);
          return {
            label: text.names[id],
            detail: `${text.does[id]}. ${status(id)}.`.replace('..', '.'),
            active: canDo(id, session),
            // An empty place at the table says more than no table.
            picture: () => (who ? stamp(who.species) : document.createElement('canvas')),
            value: id,
          };
        }),
        { label: t().common.back, back: true, value: undefined },
      ], { shelf: true, focus: canRetreat ? 1 : 0 });
      if (!choice) return false;
      if (choice === 'startOver') {
        await this.host.startOver();
        return true;
      }
      const taught = TAUGHT.find((id) => id === choice);
      await this.ui.say('', !taught ? [text.untaught[choice as keyof typeof text.untaught]] : knows(taught, session) ? text.steles[taught] : [text.notYet(text.where[taught])]);
    }
  }

  /** Every number on this page comes from the rules, and what an item does comes from the item. */
  openGuide(): Promise<void> {
    const { guide, battle, offers, vows, stats, items, info } = t();
    const { wildlife, what, how, helps, rest, fight, growing, shine } = guide;
    const { guide: legend } = t().legends;
    const { guide: rules } = t().challenges;
    const beasts = BEAST_IDS.map(totalOf);
    const thing = (id: ItemId) => ({ name: items[id].name, text: `${items[id].detail}.`, picture: () => itemPicture(id) });
    return this.ui.guide(guide.title, [
      { title: wildlife.title, about: wildlife.about, rows: [wildlife.tracks, wildlife.ripples, wildlife.burrow, wildlife.quiet] },
      {
        title: what.title,
        about: what.about(Math.round(FITS / NO_MODIFIERS.wrongOffer)),
        rows: WANTS.map((want) => ({ name: offers[want].label, text: what.wants[want] })),
      },
      {
        title: how.title,
        about: how.about,
        rows: [
          { name: vows.plain, text: how.plain(DESK_VOWS), picture: () => scrollPicture('vowPlain') },
          { name: vows.solemn, text: how.solemn(VOWS.solemn.rate), picture: () => scrollPicture('vowSolemn') },
          { name: vows.gold, text: how.gold(VOWS.gold.rate), picture: () => scrollPicture('vowGold') },
        ],
      },
      {
        title: helps.title,
        rows: [helps.spar, { name: stats.charm.name, text: helps.charm }, { name: helps.glory.name, text: helps.glory.text(GLORY_PERSUASION * 100, MAX_SPEND) }, thing('biscuit'), thing('apple')],
      },
      {
        title: rest.title,
        about: rest.about,
        rows: [{ name: rest.kettle.name, text: rest.kettle.text(KETTLE_TEA) }, ...FOOD.map(thing)],
      },
      { title: fight.title, rows: (['attack', 'talk', 'items', 'switch', 'run'] as const).map((id) => ({ name: battle[id], text: fight[id] })) },
      {
        title: rules.title,
        about: rules.about,
        rows: [
          { name: rules.push.name, text: rules.push.text(MAX_SPEND) },
          { name: rules.charge.name, text: rules.charge.text(FOOTING, MAX_SPEND) },
          { name: rules.guard.name, text: rules.guard.text(CLOSED * 100, GUARD_FOOTING, GUARD_TURNS) },
          { name: rules.riddle.name, text: rules.riddle.text(RIDDLE_TURNS) },
        ],
      },
      {
        title: growing.title,
        about: growing.about,
        rows: [
          growing.grade,
          growing.strength,
          growing.promise,
          { name: growing.leap.name, text: growing.leap.text(TRAINING * 100, MOST_TRAINING) },
          growing.lesson,
          { name: growing.late.name, text: growing.late.text(LESSONS_FOR_A_LEAP) },
        ],
      },
      { title: shine.title, about: shine.about, rows: [{ name: info.grade('S'), text: shine.once, grade: 'S' }, { name: info.grade('S+'), text: shine.twice, grade: 'S+' }] },
      {
        title: legend.title,
        about: legend.about(BEAST_IDS.length + 1),
        rows: [
          { name: legend.power.name, text: legend.power.text(Math.min(...beasts), Math.max(...beasts), Math.round(mortalBest())) },
          legend.growing,
          legend.where,
          { name: legend.awe.name, text: legend.awe.text(AWE) },
          legend.losing,
        ],
      },
    ]);
  }

  private openChart(): Promise<void> {
    const text = t().chart;
    return this.ui.chart(text.title, ELEMENTS.map((id) => ({ id, beats: BEATS[id], fears: fearsOf(id), why: text.why[id] })));
  }

  private async openBook(): Promise<void> {
    let search: Search = {};
    for (let again = false; await this.openPages(search, again); again = true) {
      search = await this.openSearch(search, 'book', (wanted) => pagesFor(wanted, this.session).length);
    }
  }

  /** True if you would like to look for somebody. */
  private openPages(search: Search, again: boolean): Promise<boolean> {
    const { seen, met } = this.session;
    const ids = Object.keys(SPECIES) as SpeciesId[];
    const legends = ids.filter((id) => SPECIES[id].legendary);
    const { onlySeen, where } = t().book;
    const lead = (id: SpeciesId) => hauntsOf(id).map((haunt) => where[haunt]).join('. ') + '.';
    return this.ui.book(
      t().book.title(met.length, ids.length, seen.length, legends.filter((id) => met.includes(id)).length, legends.length),
      pagesFor(search, this.session).map((id) => {
        const status = statusOf(id, this.session);
        return {
          name: SPECIES[id].name,
          note: status === 'met' ? t().jobs[id] : status === 'seen' ? `${onlySeen} ${lead(id)}` : lead(id),
          ...(status !== 'unknown' && { lesson: t().book.teaches(teaches(id)) }),
          picture: () => stamp(id),
          status,
          // Everybody else is part of a family of three, and three fit in a row.
          alone: id === 'lancelynx' || !!SPECIES[id].legendary,
          ...(SPECIES[id].legendary && { legend: t().legends.titles[id as LegendId] }),
        };
      }),
      { ...this.searchButton(search), again },
    );
  }

  private searchButton(search: Search): { label: string; detail: string; active: boolean } {
    const { look, lookDetail, looking } = t().search;
    const active = isLooking(search);
    return { label: active ? looking(search) : look, detail: lookDetail(active), active };
  }

  /** Says what you are looking for, and how many that would be, before you go and look. */
  private async openSearch(search: Search, where: 'guild' | 'book', count: (search: Search) => number): Promise<Search> {
    const text = t().search;
    let last: string | undefined;
    for (;;) {
      const pick = <K extends keyof Search>(key: K, value: NonNullable<Search[K]>, label: string): Option<string> & { next: Search } => {
        const active = search[key] === value;
        const fits = count({ ...search, [key]: value });
        return { label, detail: text.fits(fits), active, disabled: fits === 0 && !active, value: `${key}:${value}`, next: toggled(search, key, value) };
      };
      const only = where === 'guild' ? [pick('favourites', true, text.favourites)] : STATUSES.map((status) => pick('status', status, text.status[status]));
      const elements = ELEMENTS.map((id) => ({ ...pick('element', id, text.element(id)), element: id }));
      const roles = where === 'guild' ? ROLES.map((id) => pick('role', id, text.role(id))) : [];
      const wonders = where === 'guild' ? WONDER_IDS.filter((id) => knows(id, this.session)).map((id) => pick('wonder', id, t().wonders.names[id])) : [];
      const picks = [...only, ...elements.map((o, i) => (i === 0 ? { ...o, section: text.byElement } : o)), ...roles.map((o, i) => (i === 0 ? { ...o, section: text.byRole } : o)), ...wonders.map((o, i) => (i === 0 ? { ...o, section: text.byWonder } : o))];
      const options: Option<string | undefined>[] = [
        { label: search.name ? text.called(search.name) : text.name, detail: text.nameDetail, active: !!search.name, value: 'name' },
        ...picks,
        ...(isLooking(search) ? [{ label: text.everybody, slim: true, value: 'everybody' }] : []),
        { label: text.show(count(search)), back: true, value: undefined },
      ];
      const focus = options.filter((o) => !o.disabled).findIndex((o) => o.value === last);
      last = await this.ui.choose(text.title[where], options, { columns: 4, focus: Math.max(0, focus) });
      if (!last) return search;
      if (last === 'everybody') search = {};
      else if (last === 'name') {
        const name = await this.ui.ask(text.name, text.nameAbout[where], search.name ?? '', text.find, t().common.back);
        if (name !== undefined) search = { ...search, name: name || undefined };
      } else search = picks.find((o) => o.value === last)!.next;
    }
  }

  /** Everybody you work with, on one page: who comes along, who waits at the Guild, and in what order. */
  async openTeam(): Promise<void> {
    let focus = 0;
    this.search = {};
    for (;;) {
      const { party, lodge, wanted, bands } = this.session;
      const text = t().team;
      const card = (creature: Creature) => this.card(creature);
      const looking = isLooking(this.search);
      const shown = this.shown();
      // Whoever leaves has to be somebody you can see. So nobody does while you are only looking at some of them.
      const below = looking ? 0 : lodge.filter((c) => isBelow(c, wanted)).length;
      const options: Option<Creature | 'bands' | 'sort' | 'wanted' | 'clear' | 'search' | undefined>[] = [
        ...party.map((c, i) => (i === 0 ? { ...card(c), section: text.party(party.length, placesIn(this.session.flags)) } : card(c))),
        // As long as everybody you have is with you anyway, there is nothing to write down.
        ...(lodge.length > 0 || bands.length > 0 ? [{ label: t().guild.bands.button, detail: t().guild.bands.detail(bands.length), slim: true, value: 'bands' as const }] : []),
        { label: text.wanted(wanted), detail: text.wantedDetail(wanted), section: looking ? text.lodgeFound(shown.length, lodge.length) : text.lodge(lodge.length), slim: true, value: 'wanted' },
        ...(below > 0 ? [{ label: text.clear(below), detail: text.clearDetail(wanted, lodge.some((c) => c.favourite)), slim: true, value: 'clear' as const }] : []),
        ...(lodge.length > 1 ? [{ label: text.sort(this.sort), detail: text.sortDetail, slim: true, value: 'sort' as const }] : []),
        ...(lodge.length > 1 || looking ? [{ ...this.searchButton(this.search), slim: true, value: 'search' as const }] : []),
        ...shown.map(card),
        { label: t().common.done, back: true, value: undefined },
      ];
      const chosen = await this.ui.choose(text.title, options, { focus, roster: true });
      if (!chosen) return;
      focus = options.findIndex((option) => option.value === chosen);
      if (chosen === 'bands') await this.openBands();
      else if (chosen === 'sort') this.sort = SORTS[(SORTS.indexOf(this.sort) + 1) % SORTS.length]!;
      else if (chosen === 'wanted') await this.openWanted();
      else if (chosen === 'clear') await this.clearGuild();
      else if (chosen === 'search') this.search = await this.openSearch(this.search, 'guild', (wanted) => fitting(lodge, wanted).length);
      else await this.openMember(chosen);
      this.host.refresh();
    }
  }

  /** Somebody on a page full of them. */
  private card(creature: Creature): Option<Creature> {
    return {
      label: t().common.creature(creature.species, creature.level),
      detail: t().info.both(strengthOf(creature), promiseOf(creature)),
      element: SPECIES[creature.species].element,
      grade: gradeOf(creature),
      crowned: SPECIES[creature.species].legendary,
      ribbon: creature.favourite ? t().team.favourite : undefined,
      picture: () => stamp(creature.species),
      hp: { now: creature.hp, max: statsOf(creature).hp },
      value: creature,
    };
  }

  /** The parties you have written down. */
  private async openBands(): Promise<void> {
    for (;;) {
      const { bands, party } = this.session;
      const text = t().guild.bands;
      const full = bands.length >= MOST_BANDS;
      const chosen = await this.ui.choose<number | 'keep' | undefined>(
        bands.length > 0 ? text.title : text.none,
        [
          ...bands.map((band, i) => {
            const { party: coming, problem } = planFor(band, this.session);
            const [together, gone] = [isTogether(band, this.session), problem === 'gone'];
            return {
              label: band.name,
              detail: gone ? text.gone : coming.map(({ species }) => SPECIES[species].name).join(', '),
              aside: together ? text.together : undefined,
              active: together,
              picture: () => stamp((gone ? band.members : coming)[0]!.species),
              value: i,
            };
          }),
          { label: text.keep, detail: full ? text.full(MOST_BANDS) : text.keepDetail, disabled: full, value: 'keep' as const },
          { label: t().common.back, back: true, value: undefined },
        ],
        { list: true },
      );
      if (chosen === undefined) return;
      if (chosen === 'keep') {
        const name = await this.nameBand(text.suggestion(SPECIES[party[0]!.species].name));
        if (name) keepBand(this.session, name);
      } else if (await this.openBand(chosen)) return;
      this.host.refresh();
    }
  }

  /** Whoever leaves the box empty gets the name that was in it. */
  private async nameBand(known: string): Promise<string | undefined> {
    const text = t().guild.bands;
    const name = await this.ui.ask(text.name, text.nameAbout, known.slice(0, LONGEST_NAME), text.write, t().common.back, 'done');
    return name === undefined ? undefined : name || known;
  }

  /** Says what would happen before it does. True if they are on their way. */
  private async openBand(at: number): Promise<boolean> {
    for (;;) {
      const { bands } = this.session;
      const band = bands[at]!;
      const text = t().guild.bands;
      const { party, skills, missing, insisting, toDrawer, problem } = planFor(band, this.session);
      const nameOf = ({ species }: { species: SpeciesId }): string => SPECIES[species].name;
      const absent = (why: Absence): string => {
        const names = missing.filter((each) => each.why === why).map(nameOf);
        return names.length > 0 ? text.missing(why, names) : '';
      };
      const about = [
        text.coming(band.name, (problem === 'gone' ? [] : party).map(({ species, level }) => t().common.creature(species, level))),
        skills.length > 0 && text.skills(skills.map((id) => t().skills[id].name)),
        absent('left'), absent('away'), absent('noPlace'),
        ...(problem === 'gone' ? [] : insisting.map((creature) => text.insists(nameOf(creature)))),
        toDrawer && text.toDrawer,
      ];
      const together = isTogether(band, this.session);
      const edit = (change: (band: Band) => Band): void => void (this.session.bands = bands.map((old, i) => (i === at ? change(old) : old)));
      const chosen = await this.ui.choose<'call' | 'rewrite' | 'rename' | 'forget' | undefined>(about.filter(Boolean).join('\n'), [
        { label: text.call, detail: problem ? text[problem] : together ? text.together : text.callDetail, disabled: !!problem || together, value: 'call' },
        { label: text.rewrite, detail: text.rewriteDetail, disabled: together, value: 'rewrite' },
        { label: text.rename, value: 'rename' },
        { label: text.forget, detail: text.forgetDetail, value: 'forget' },
        { label: t().common.back, back: true, value: undefined },
      ], { columns: 2 });
      if (!chosen) return false;
      if (chosen === 'call') return callBand(this.session, band);
      if (chosen === 'rewrite') keepBand(this.session, band.name, at);
      else if (chosen === 'rename') {
        const name = await this.nameBand(band.name);
        if (name) edit((old) => ({ ...old, name }));
      } else {
        this.session.bands = bands.filter((_, i) => i !== at);
        return false;
      }
      this.host.refresh();
    }
  }

  /** Next to somebody else, and then next to somebody else again, until you know. */
  private async compareWith(creature: Creature): Promise<void> {
    const text = t().guild.compare;
    const { party, lodge } = this.session;
    const kin = (c: Creature): boolean => rootOf(c.species) === rootOf(creature.species);
    const others = [...party, ...sorted(lodge, this.sort)].filter((c) => c !== creature);
    // The same kind twice is why most people are asking.
    const groups = [
      { section: text.kin, of: others.filter(kin) },
      { section: text.party, of: others.filter((c) => !kin(c) && party.includes(c)) },
      { section: text.lodge, of: others.filter((c) => !kin(c) && !party.includes(c)) },
    ];
    const cards = groups.flatMap(({ section, of }) => of.map((c, i) => (i === 0 ? { ...this.card(c), section } : this.card(c))));
    let focus = 0;
    for (;;) {
      const other = await this.ui.choose<Creature | undefined>(text.who(SPECIES[creature.species].name), [...cards, { label: t().common.back, back: true, value: undefined }], { focus, roster: true });
      if (!other) return;
      focus = cards.findIndex(({ value }) => value === other);
      if (!(await this.ui.compare(this.comparison(creature, other)))) return;
    }
  }

  private comparison(left: Creature, right: Creature): Comparison {
    const text = t().guild.compare;
    const twins = left.species === right.species;
    const pair = [left, right] as const;
    const both = <T>(of: (creature: Creature) => T): [T, T] => [of(left), of(right)];
    const more = ([a, b]: readonly [number, number]): 0 | 1 | undefined => (a === b ? undefined : a > b ? 0 : 1);
    const who = (i: 0 | 1 | undefined): string | undefined => (i === undefined ? undefined : twins ? text.sides[i] : SPECIES[pair[i].species].name);
    const [levels, health, today, later] = [both(({ level }) => level), both((c) => statsOf(c).hp), both(strengthOf), both(promiseOf)];
    const numbers = (name: string, values: [number, number]) => ({ name, values: [String(values[0]), String(values[1])] as [string, string], more: more(values) });
    return {
      verdict: text.verdict(who(more(today)), who(more(later))),
      sides: both((c) => ({
        name: SPECIES[c.species].name,
        grade: gradeOf(c),
        crowned: !!SPECIES[c.species].legendary,
        picture: pagePortrait(c.species),
        element: { id: SPECIES[c.species].element, name: t().search.element(SPECIES[c.species].element) },
        moves: c.moves.map((id) => ({ name: t().moves[id], element: moveOf(id, c.species).element, about: this.describe(id, c.species) })),
      })),
      rows: [
        numbers(text.rows.level, levels),
        { ...numbers(text.rows.health, health), values: both((c) => `${c.hp}/${statsOf(c).hp}`) },
        numbers(text.rows.strength, today),
        numbers(text.rows.promise, later),
        { name: text.rows.roles, values: both((c) => rolesOf(c.species).map((role) => t().guild.roles[role]).join(', ')) },
      ],
      text: { element: text.rows.element, moves: text.rows.moves, more: text.more, again: text.again, back: t().common.back },
    };
  }

  /** Whoever is at the Guild and fits, in the order you asked for. */
  private shown(): readonly Creature[] {
    return sorted(fitting(this.session.lodge, this.search), this.sort);
  }

  /** Who is in the same place, in the same order as on the team's page. */
  private besides(creature: Creature): readonly Creature[] {
    const { party, lodge } = this.session;
    if (!lodge.includes(creature)) return party;
    const shown = this.shown();
    // It can stop fitting while you are looking at it: you have just taken its ribbon off.
    return shown.includes(creature) ? shown : sorted(lodge, this.sort);
  }

  /** Follows one creature around, whatever it turns into on the way. Or the next one, if you go on to that. */
  private async openMember(creature: Creature): Promise<void> {
    let marking = false;
    for (;;) {
      const { party, lodge, flags } = this.session;
      const { species, level } = creature;
      const home = lodge.includes(creature);
      const text = t().team;
      const { evolution } = SPECIES[species];
      const about = [
        text.member(species, level),
        evolution && level < evolution.level ? text.stirs(evolution.level) : '',
      ];
      const change = changeOf(creature);
      const full = party.length >= placesIn(this.session.flags);
      const others = this.besides(creature);
      type Choice = 'info' | 'moves' | 'compare' | 'lead' | 'move' | 'evolve' | 'favourite' | 'goodbye' | Creature | undefined;
      const options: Option<Choice>[] = [
        { label: text.info, detail: text.infoDetail(strengthOf(creature)), grade: gradeOf(creature), value: 'info' },
        { label: text.moves, detail: text.movesDetail(creature.moves.length, repertoire(creature).length), value: 'moves' },
        home
          ? { label: full ? text.swap : text.bring, detail: full ? text.swapDetail : text.bringDetail, value: 'move' }
          : { label: text.sendHome, detail: species !== 'lancelynx' ? (canSendHome(creature, party) ? text.sendHomeDetail : text.nobodyElse) : flags.catAsked ? t().later.ending.toDrawer : text.squireStays, disabled: !canSendHome(creature, party, flags), value: 'move' },
        change?.kind === 'evolve' && !home
          ? { label: text.change, detail: text.changeDetail, active: true, value: 'evolve' }
          : { label: text.lead, detail: text.leadDetail, disabled: home || party[0] === creature, value: 'lead' },
        { label: text.favourite, detail: creature.favourite ? text.favouriteOn : text.favouriteOff, active: creature.favourite, value: 'favourite' },
        { label: t().guild.compare.button, detail: party.length + lodge.length > 1 ? t().guild.compare.detail : t().guild.compare.alone, disabled: party.length + lodge.length < 2, value: 'compare' },
        { label: text.goodbye, detail: !canLeave(creature) ? text.cannotLeave : creature.favourite ? text.favouriteStays : !home && !canSendHome(creature, party) ? text.nobodyElse : text.goodbyeDetail, disabled: !canLeave(creature) || creature.favourite || (!home && !canSendHome(creature, party)), slim: true, value: 'goodbye' },
        { label: t().common.back, back: true, value: undefined },
      ];
      // Marking somebody is not a trip somewhere else, so you are still on the same button afterwards.
      const focus: number = marking ? options.filter((o) => !o.disabled).findIndex((o) => o.value === 'favourite') : 0;
      const choice: Choice = await this.ui.choose<Choice>(
        about.filter(Boolean).join(' '),
        options,
        { columns: 2, focus, vitals: creature, crew: { creatures: others, at: others.indexOf(creature), value: (index) => others[index]! } },
      );
      if (!choice) return;
      marking = choice === 'favourite';
      if (typeof choice === 'object') creature = choice;
      else if (choice === 'info') creature = await this.openInfos(creature);
      else if (choice === 'moves') creature = await this.openMoves(creature);
      else if (choice === 'compare') await this.compareWith(creature);
      else if (choice === 'favourite') creature = this.replace(creature, { ...creature, favourite: !creature.favourite });
      else if (choice === 'lead') this.session.party = [creature, ...party.filter((c) => c !== creature)];
      else if (choice === 'move') return home ? this.bring(creature) : this.sendHome(creature);
      else if (choice === 'evolve' && change?.kind === 'evolve') return void (await this.grow(creature, change.into));
      else if (choice === 'goodbye' && (await this.sayGoodbye(creature))) return;
      this.host.refresh();
    }
  }

  private sendHome(creature: Creature): void {
    this.session.party = this.session.party.filter((c) => c !== creature);
    // One of them has a bed of its own.
    if (creature.species === 'lancelynx') this.session.away = creature;
    else this.session.lodge = [...this.session.lodge, creature];
  }

  /** With a full party, somebody has to make room, and takes the other one's bed. */
  private async bring(creature: Creature): Promise<void> {
    const { party } = this.session;
    if (party.length >= placesIn(this.session.flags)) {
      const text = t().team;
      const other = await this.ui.choose<Creature | undefined>(text.swapWho(creature.species), [
        ...party.map((c) => ({
          label: t().common.creature(c.species, c.level),
          detail: c.species === 'lancelynx' ? (this.session.flags.catAsked ? t().later.ending.toDrawer : text.squireStays) : t().common.hp(c.hp, statsOf(c).hp),
          element: SPECIES[c.species].element,
          grade: gradeOf(c),
          crowned: SPECIES[c.species].legendary,
          // Whoever comes in may be the only one who can stand, and that is fine.
          disabled: !canSendHome(c, [...party, creature], this.session.flags),
          value: c,
        })),
        { label: t().common.back, back: true, value: undefined },
      ]);
      if (!other) return;
      this.sendHome(other);
    }
    this.session.lodge = this.session.lodge.filter((c) => c !== creature);
    this.session.party = [...this.session.party, creature];
  }

  private async sayGoodbye(creature: Creature): Promise<boolean> {
    const text = t().team;
    const sure = await this.ui.choose(text.goodbyeSure(creature.species, creature.level), [
      { label: text.goodbyeNo, value: false },
      { label: text.goodbyeYes, value: true },
    ]);
    if (sure) await this.letGo(creature);
    return sure;
  }

  private async letGo(creature: Creature): Promise<void> {
    this.session.party = this.session.party.filter((c) => c !== creature);
    this.session.lodge = this.session.lodge.filter((c) => c !== creature);
    await this.ui.say('', [t().team.left(creature.species)]);
  }

  /** You can only find out what somebody is worth by taking them in. So right after that is when you may change your mind. */
  async offerGoodbye(creature: Creature): Promise<boolean> {
    const { party, wanted } = this.session;
    if (!isBelow(creature, wanted) || (party.includes(creature) && !canSendHome(creature, party))) return false;
    const text = t().team;
    const leaves = await this.ui.choose(text.below(creature.species, gradeOf(creature), wanted), [
      { label: text.goodbyeNo, detail: text.belowStays, value: false },
      { label: text.goodbyeYes, detail: text.goodbyeDetail, value: true },
    ]);
    if (leaves) await this.letGo(creature);
    this.host.refresh();
    return leaves;
  }

  private async openWanted(): Promise<void> {
    const { lodge, wanted } = this.session;
    const text = t().team;
    const chosen = await this.ui.choose<Grade | undefined>(
      text.wantedTitle,
      [
        ...GRADES.map((grade) => ({
          label: t().info.grade(grade),
          detail: grade === 'F' ? text.everybody : text.belowIt(lodge.filter((c) => isBelow(c, grade)).length),
          grade,
          active: grade === wanted,
          value: grade,
        })),
        { label: t().common.back, back: true, value: undefined },
      ],
      { columns: 4, focus: GRADES.indexOf(wanted) },
    );
    if (chosen) this.session.wanted = chosen;
  }

  /** Everybody at the Guild who is below the grade you want. The party is never part of this: whoever walks next to you gets told in person. */
  private async clearGuild(): Promise<void> {
    const { lodge, wanted } = this.session;
    const text = t().team;
    const leaving = sorted(lodge.filter((c) => isBelow(c, wanted)), 'grade');
    const shown = leaving.slice(0, NAMED).map((c) => `${t().common.creature(c.species, c.level)} (${gradeOf(c)})`);
    const sure = await this.ui.choose(text.clearSure(shown, leaving.length - shown.length), [
      { label: text.clearNo, value: false },
      { label: text.clearYes(leaving.length), value: true },
    ]);
    if (!sure) return;
    this.session.lodge = lodge.filter((c) => !leaving.includes(c));
    await this.ui.say('', [text.cleared(leaving.length)]);
  }

  /** One page after the other. Returns whoever you stopped at. */
  private async openInfos(creature: Creature): Promise<Creature> {
    for (;;) {
      const next = await this.openInfo(creature, false, this.besides(creature));
      if (!next) return creature;
      creature = next;
    }
  }

  /** Everything about one creature: what it was born with, and what has become of that. */
  openInfo(creature: Creature, fresh = false, others: readonly Creature[] = []): Promise<Creature | undefined> {
    const { species, level, gifts } = creature;
    const text = t().info;
    const now = statsOf(creature);
    const normal = statsOf(createCreature(species, level));
    const born = statsOf({ ...creature, training: untrained() });
    const peak = peakOf(creature);
    const grade = gradeOf(creature);
    const strength = strengthOf(creature);
    const { wakes } = SPECIES[species];
    const here = awake(species, level);
    const [likely] = leapChances(creature).sort((a, b) => b.weight - a.weight);
    return this.ui.sheet({
      name: t().common.creature(species, level),
      about: `${text.element(SPECIES[species].element)} ${t().jobs[species]}`,
      matchups: text.matchups(BEATS[SPECIES[species].element], fearsOf(SPECIES[species].element)),
      picture: pagePortrait(species),
      grade,
      ...(SPECIES[species].legendary && { legend: here < 1 && wakes ? t().legends.counting(Math.round(here * 100), wakes.by) : t().legends.total(totalOf(species), Math.round(mortalBest())) }),
      verdict: species === 'lancelynx' ? text.squire : text.verdicts[grade],
      overall: text.overall(species, Math.round(powerOf(creature) * 100)),
      strength: {
        value: strength,
        label: text.strength,
        ...(level < MAX_LEVEL && { then: { label: text.promise, value: promiseOf(creature) } }),
        lines: [
          text.against(species, level, Math.round((strength / usualStrength(species, level)) * 100)),
          text.leaps(leapsOf(creature), Math.max(leapsOf(creature), leapsAt(level)), LESSONS_FOR_A_LEAP),
          ...(likely && level < MAX_LEVEL ? [text.next(likely.stat, Math.round(likely.weight * 100))] : []),
        ],
      },
      rim: Math.max(...(Object.keys(peak) as (keyof Stats)[]).map((stat) => ((peak[stat] / gifts[stat]) * MOST) / bestOf(stat, level))),
      keys: text.keys,
      rows: (Object.keys(evenGifts()) as (keyof Stats)[]).map((stat) => {
        const best = bestOf(stat, level);
        const gift = gifts[stat] - 100;
        return {
          name: t().stats[stat].name,
          value: text.value(stat, now[stat]),
          gift,
          born: born[stat] / best,
          now: now[stat] / best,
          peak: peak[stat] / best,
          normal: normal[stat] / best,
          about: text.about(stat, gift, stat === 'hp' ? 0 : creature.training[stat], text.value(stat, peak[stat])),
        };
      }),
      note: text.note,
      fresh,
    }, { creatures: others, at: others.indexOf(creature), value: (index) => others[index]! });
  }

  /** Hild sells a few things, and makes yours better. It all costs nails, so every nail can only go to one of them. */
  async openShop(): Promise<void> {
    let last: ItemId | GearId | undefined;
    for (;;) {
      const { session } = this;
      const text = t().shop;
      const { bag } = this.host.modifiers;
      const options = [
        ...GEAR_IDS.map((id) => {
          const [rank, price] = [session.gear[id] ?? 0, priceOfGear(session.gear, id)];
          const { name, detail } = t().gear[id];
          return {
            label: name,
            pips: { now: rank, max: improvements(id) },
            aside: price === undefined ? text.finished : text.price(price),
            detail: price === undefined ? text.now(detail(rank)) : text.improve(detail(rank + 1)),
            disabled: !canForge(session, id),
            value: id,
          };
        }),
        ...stockOf(session.flags).map((id) => ({
          label: t().items[id].name,
          aside: text.price(priceOfItem(id)!),
          picture: () => itemPicture(id),
          detail: refusal(session, id, bag) === 'bag' ? text.full : `${t().items[id].detail}. ${text.held(session.items[id], bag)}`,
          disabled: refusal(session, id, bag) !== undefined,
          value: id,
        })),
        { label: t().common.done, back: true, value: undefined },
      ];
      // Stay on what you just bought, as long as you could buy another one.
      const focus = Math.max(0, options.filter((option) => !('disabled' in option && option.disabled)).findIndex((option) => last && option.value === last));
      last = await this.ui.choose<ItemId | GearId | undefined>(text.title(session.nails), options, { list: true, focus });
      if (!last) return;
      const isItem = (id: ItemId | GearId): id is ItemId => id in ITEM_EFFECTS;
      Object.assign(session, isItem(last) ? buy(session, last, bag) : forge(session, last));
      saveSession(session);
      if (!isItem(last)) await this.ui.say(NPCS.smith.name, [t().gear[last].made], personFace('smith'));
    }
  }

  /** Everything it has ever learned, and which five it has ready. */
  private async openMoves(creature: Creature): Promise<Creature> {
    const { species } = creature;
    let last: MoveId | undefined;
    for (;;) {
      const text = t().team;
      const known = repertoire(creature);
      const next = SPECIES[species].moves.find((move) => move.level > creature.level);
      const full = creature.moves.length >= MOVE_SLOTS;
      const title = [text.movesTitle(species, creature.moves.length, MOVE_SLOTS), next ? text.nextMove(next.level) : ''].filter(Boolean).join(' ');
      const options = known.map((id) => {
        const ready = creature.moves.includes(id);
        const stuck = ready && !canForget(creature, id);
        return {
          label: t().moves[id],
          element: moveOf(id, species).element,
          detail: stuck ? text.lastAttack : !ready && full ? text.noRoom : this.describe(id, species),
          aside: ready ? text.ready : '',
          active: ready,
          disabled: stuck || (!ready && full),
          value: id,
        };
      });
      const focus = Math.max(0, options.filter((option) => !option.disabled).findIndex((option) => option.value === last));
      last = await this.ui.choose<MoveId | undefined>(title, [...options, { label: t().common.back, back: true, value: undefined }], { list: true, focus });
      if (!last) return creature;
      creature = this.replace(creature, remember(creature, last));
      this.host.refresh();
    }
  }

  /** A move in half a line: what it runs on, how hard it hits, how often, and what else it does. */
  private describe(id: MoveId, species: SpeciesId): string {
    const move = moveOf(id, species);
    return [move.power > 0 ? t().battle.about(move.by, move.power, move.accuracy) : '', move.effect && t().effect(move.effect)].filter(Boolean).join(', ');
  }

  /** Learned a sixth move? Then something has to give, and it is you who decides. */
  async checkMoves(): Promise<void> {
    for (const member of [...this.session.party]) {
      for (let creature = member; creature.offered[0]; ) {
        const { species, offered: [id], moves } = creature;
        const text = t().learning;
        const { element } = moveOf(id!, species);
        const old = await this.ui.choose<MoveId | undefined>(`${text.ask(species, id!, MOVE_SLOTS)}\n${t().elements[element]}: ${this.describe(id!, species)}`, [
          ...moves.map((move) => ({ label: t().moves[move], element: moveOf(move, species).element, detail: this.describe(move, species), value: move })),
          { label: text.skip(id!), detail: text.skipDetail, back: true, value: undefined },
        ], { list: true, focus: moves.length });
        creature = this.replace(creature, old ? remember(creature, id!, old) : decline(creature, id!));
        if (old) await this.ui.say('', [text.done(species, old, id!)]);
      }
    }
  }

  /** Creatures are plain data and never change, so a new one takes the old one's place. */
  private replace(old: Creature, next: Creature): Creature {
    this.session.party = this.session.party.map((c) => (c === old ? next : c));
    this.session.lodge = this.session.lodge.map((c) => (c === old ? next : c));
    return next;
  }

  private async grow(creature: Creature, into: SpeciesId): Promise<void> {
    await this.host.showEvolution(creature.species, into);
    this.replace(creature, evolve(creature, into));
    meet(this.session, into);
    this.host.refresh();
  }

  /** After a battle, anybody who is ready to change says so. You can say "not yet", and it asks again a level later. */
  async checkGrowth(): Promise<void> {
    for (const creature of [...this.session.party]) {
      const change = changeOf(creature);
      if (change?.kind === 'refuse' && !this.session.flags.lancelynxRefused) {
        this.session.flags.lancelynxRefused = true;
        await this.ui.say('', t().story.lancelynxRefuses);
      }
      if (change?.kind !== 'evolve' || creature.level <= (creature.waitedAt ?? 0)) continue;
      const text = t().evolution;
      const yes = await this.ui.choose(text.ask(creature.species), [
        { label: text.yes, detail: text.yesDetail(creature.species), value: true },
        { label: text.no, detail: text.noDetail, value: false },
      ]);
      if (yes) await this.grow(creature, change.into);
      else this.replace(creature, { ...creature, waitedAt: creature.level });
    }
  }

  /** Skills come with Odda's gift, so a new player has one thing less to understand at the start. */
  private get hasHandbook(): boolean {
    return this.session.flags.metOdda;
  }

  /** The list: what there is, how far you have come with each, and which ones are in use. */
  async openSkills(): Promise<void> {
    if (!this.hasHandbook) return;
    let focus = 0;
    for (;;) {
      const book = this.session.skills;
      const text = t().skillBook;
      const known = skillsIn(this.session.flags);
      const chosen = await this.ui.choose<SkillId | 'altar' | undefined>(
        `${text.title(book.points, book.equipped.length, SLOTS)}\n${text.nextPoint(WINS_PER_POINT - book.wins)}`,
        [
          ...known.map((id) => {
            const [rank, price, inUse] = [rankOf(book, id), priceOf(book, id), book.equipped.includes(id)];
            return {
              label: t().skills[id].name,
              pips: { now: rank, max: maxRank(id) },
              aside: inUse ? text.inUse : canImprove(book, id) ? text.price(price!) : '',
              detail: this.skillText(id).detail(Math.max(1, rank)),
              active: inUse,
              value: id,
            };
          }),
          ...(this.session.flags.damMended ? [{ label: text.altar, detail: text.altarDetail, value: 'altar' as const }] : []),
          { label: t().common.done, back: true, value: undefined },
        ],
        { focus, list: true },
      );
      if (!chosen) return;
      focus = chosen === 'altar' ? known.length : known.indexOf(chosen);
      await (chosen === 'altar' ? this.openAltar() : this.openSkill(chosen));
    }
  }

  /** Points for things, once the valley is all right again. Nobody has to earn anything for nothing. */
  private async openAltar(): Promise<void> {
    for (;;) {
      const book = this.session.skills;
      const text = t().skillBook;
      const chosen = await this.ui.choose(text.offering(book.points), [
        ...OFFERINGS.map(({ price, gives }) => {
          const [item] = Object.keys(gives.items ?? {}) as ItemId[];
          return { label: this.host.partsOf(gives).join(', '), aside: text.price(price), detail: item ? t().items[item].detail : text.goldDetail, disabled: !canOffer(book, price), ...(item && { picture: () => itemPicture(item) }), value: { price, gives } };
        }),
        { label: t().common.back, back: true, value: undefined },
      ], { shelf: true });
      if (!chosen) return;
      this.session.skills = { ...book, points: book.points - chosen.price };
      this.host.collect(chosen.gives);
      await this.ui.say('', [text.offered(this.host.partsOf(chosen.gives).join(', '))]);
      this.host.refresh();
    }
  }

  /** What a skill does for you today. One of them is about somebody you look for, and what it says has to change on the day you stop looking. */
  private skillText(id: SkillId): { name: string; detail: (rank: number) => string; news?: string } {
    const { name, detail, told } = t().skills[id];
    return told && legendJoined(this.session) ? { name, detail: told, news: t().skillBook.told } : { name, detail };
  }

  /** One skill: make it better, or put it to use. Two different questions, so two different buttons. */
  private async openSkill(id: SkillId): Promise<void> {
    for (;;) {
      const book = this.session.skills;
      const text = t().skillBook;
      const { name, detail, news } = this.skillText(id);
      const [rank, price, inUse] = [rankOf(book, id), priceOf(book, id), book.equipped.includes(id)];
      const about = [
        `${name}. ${rank > 0 ? `${text.rank(rank, maxRank(id))}.` : ''}`,
        news ?? '',
        rank > 0 ? text.now(detail(rank)) : '',
        price ? text.next(rank + 1, detail(rank + 1)) : '',
      ];
      const choice = await this.ui.choose<'improve' | 'toggle' | undefined>(about.filter(Boolean).join('\n'), [
        { label: text.learn(rank + 1), detail: price ? text.costs(price, canImprove(book, id)) : text.highest, disabled: !canImprove(book, id), active: canImprove(book, id), value: 'improve' },
        inUse
          ? { label: text.putAway, detail: text.putAwayDetail, value: 'toggle' }
          : { label: text.use, detail: rank === 0 ? text.notYet : canToggle(book, id) ? text.useDetail : text.noSlot, disabled: !canToggle(book, id), value: 'toggle' },
        { label: t().common.back, back: true, value: undefined },
      ], { columns: 2 });
      if (!choice) return;
      this.session.skills = choice === 'improve' ? improve(book, id) : toggle(book, id);
      this.host.refresh();
    }
  }
}
