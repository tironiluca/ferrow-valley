import { portrait, stamp } from '../art/textures.ts';
import { bestOf, canTrain, changeOf, createCreature, evolve, MAX_LEVEL, MOST_TRAINING, statsOf, train, untrain, xpToNext } from '../core/formulas.ts';
import { evenGifts, gradeOf, powerOf } from '../core/gifts.ts';
import type { Modifiers } from '../core/modifiers.ts';
import { canForget, decline, MOVE_SLOTS, moveOf, movesOf, remember, repertoire } from '../core/moves.ts';
import { canLeave, canSendHome, PARTY_LIMIT, sorted, SORTS, type Sort } from '../core/team.ts';
import { ELEMENTS, ITEMS, TRAINED_STATS, type Creature, type ElementId, type ItemId, type MoveId, type SpeciesId, type Stats, type TrainedStat } from '../core/types.ts';
import { BEATS, SPECIES } from '../data/creatures.ts';
import { hauntsOf, LEGENDARY } from '../data/map.ts';
import { canImprove, canToggle, improve, maxRank, priceOf, rankOf, SKILL_IDS, SLOTS, toggle, type SkillId } from '../data/skills.ts';
import { buy, canForge, forge, GEAR_IDS, improvements, ITEM_PRICES, priceOfGear, refusal, type GearId } from '../data/smithy.ts';
import { NPCS } from '../data/story.ts';
import { meet, saveLanguage, saveSession, type Session } from '../state.ts';
import { language, LANGUAGES, t, type Language } from '../text/index.ts';
import type { Option, Ui } from '../ui/ui.ts';

/** What the menus need from the map underneath them. */
export interface MenuHost {
  session: Session;
  readonly modifiers: Modifiers;
  refresh(): void;
  showEvolution(from: SpeciesId, into: SpeciesId): Promise<void>;
  restart(): Promise<void>;
}

const fearsOf = (element: ElementId): ElementId[] => ELEMENTS.filter((other) => BEATS[other].includes(element));

/** Everything you can open while standing around: the team, their moves, your skills, the shop, the Roll of Honour. */
export class Menus {
  private readonly host: MenuHost;
  private readonly ui: Ui;
  private sort: Sort = 'level';

  constructor(host: MenuHost, ui: Ui) {
    this.host = host;
    this.ui = ui;
  }

  /** Asked for every time: starting over replaces it. */
  private get session(): Session {
    return this.host.session;
  }

  /** Unspent points of every kind, for the badge on the menu button. */
  toSpend(): number {
    const training = this.session.party.reduce((sum, c) => sum + c.points, 0);
    return training + (this.hasHandbook ? this.session.skills.points : 0);
  }

  async open(): Promise<void> {
    for (;;) {
      const { skills, vows, items, nails, flags, party, met } = this.session;
      const training = party.reduce((sum, c) => sum + c.points, 0);
      const text = t().menu;
      const choice = await this.ui.choose(`${text.vows(vows)} ${text.satchel(items)} ${text.nails(nails, flags.metSmith)}`, [
        { label: text.team, detail: text.teamDetail(training), active: training > 0, value: 'team' as const },
        {
          label: text.skills,
          detail: this.hasHandbook ? text.skillsDetail(skills.points) : text.noHandbook,
          active: this.hasHandbook && skills.points > 0,
          disabled: !this.hasHandbook,
          value: 'skills' as const,
        },
        { label: text.book, detail: text.bookDetail(met.length, Object.keys(SPECIES).length), value: 'book' as const },
        { label: text.chart, detail: text.chartDetail, value: 'chart' as const },
        { label: text.language, detail: LANGUAGES[language()], value: 'language' as const },
        { label: text.restart, detail: text.restartDetail, value: 'restart' as const },
        { label: t().common.close, back: true, value: undefined },
      ]);
      if (choice === 'team') await this.openTeam();
      else if (choice === 'skills') await this.openSkills();
      else if (choice === 'book') await this.openBook();
      else if (choice === 'chart') await this.openChart();
      else if (choice === 'language') await this.openLanguages();
      else if (choice === 'restart') return this.host.restart();
      else return;
    }
  }

  private async openLanguages(): Promise<void> {
    const ids = Object.keys(LANGUAGES) as Language[];
    const options = ids.map((id) => ({ label: LANGUAGES[id], active: id === language(), value: id }));
    saveLanguage(await this.ui.choose(t().menu.language, options, { focus: ids.indexOf(language()) }));
    this.host.refresh();
  }

  private openChart(): Promise<void> {
    const text = t().chart;
    return this.ui.chart(text.title, ELEMENTS.map((id) => ({ id, beats: BEATS[id], fears: fearsOf(id), why: text.why[id] })));
  }

  private openBook(): Promise<void> {
    const { seen, met } = this.session;
    const ids = Object.keys(SPECIES) as SpeciesId[];
    const { onlySeen, where } = t().book;
    const lead = (id: SpeciesId) => hauntsOf(id).map((haunt) => where[haunt]).join('. ') + '.';
    return this.ui.book(
      t().book.title(met.length, ids.length, seen.length),
      ids.map((id) => {
        const status = met.includes(id) ? 'met' : seen.includes(id) ? 'seen' : 'unknown';
        return {
          name: SPECIES[id].name,
          note: status === 'met' ? t().jobs[id] : status === 'seen' ? `${onlySeen} ${lead(id)}` : lead(id),
          picture: () => stamp(id),
          status,
          // Everybody else is part of a family of three, and three fit in a row.
          alone: id === 'lancelynx' || id === LEGENDARY.species,
        };
      }),
    );
  }

  /** Everybody you work with, on one page: who comes along, who waits at the Guild, and in what order. */
  async openTeam(): Promise<void> {
    let focus = 0;
    for (;;) {
      const { party, lodge } = this.session;
      const text = t().team;
      const card = (creature: Creature): Option<Creature> => ({
        label: t().common.creature(creature.species, creature.level),
        detail: creature.points > 0 ? text.toTrain(creature.points) : t().elements[SPECIES[creature.species].element],
        element: SPECIES[creature.species].element,
        grade: gradeOf(creature),
        picture: () => stamp(creature.species),
        hp: { now: creature.hp, max: statsOf(creature).hp },
        active: creature.points > 0,
        value: creature,
      });
      const home = sorted(lodge, this.sort).map(card);
      if (home[0]) home[0].section = text.lodge(lodge.length);
      const options: Option<Creature | 'sort' | undefined>[] = [
        ...party.map((c, i) => (i === 0 ? { ...card(c), section: text.party(party.length, PARTY_LIMIT) } : card(c))),
        ...home,
        ...(lodge.length > 1 ? [{ label: text.sort(this.sort), detail: text.sortDetail, slim: true, value: 'sort' as const }] : []),
        { label: t().common.done, back: true, value: undefined },
      ];
      const chosen = await this.ui.choose(text.title, options, { focus, roster: true });
      if (!chosen) return;
      focus = options.findIndex((option) => option.value === chosen);
      if (chosen === 'sort') this.sort = SORTS[(SORTS.indexOf(this.sort) + 1) % SORTS.length]!;
      else await this.openMember(chosen);
      this.host.refresh();
    }
  }

  /** Follows one creature around, whatever it turns into on the way. */
  private async openMember(creature: Creature): Promise<void> {
    for (;;) {
      const { party, lodge } = this.session;
      const { species, level } = creature;
      const home = lodge.includes(creature);
      const text = t().team;
      const { evolution } = SPECIES[species];
      const about = [
        text.member(species, level, creature.points),
        level >= MAX_LEVEL ? text.fullyGrown : text.nextLevel(xpToNext(level) - creature.xp),
        evolution && level < evolution.level ? text.stirs(evolution.level) : '',
      ];
      const change = changeOf(creature);
      const full = party.length >= PARTY_LIMIT;
      const choice = await this.ui.choose<'info' | 'moves' | 'train' | 'lead' | 'move' | 'evolve' | 'goodbye' | undefined>(
        about.filter(Boolean).join(' '),
        [
          { label: text.info, detail: text.infoDetail, grade: gradeOf(creature), value: 'info' },
          { label: text.moves, detail: text.movesDetail(creature.moves.length, repertoire(creature).length), value: 'moves' },
          { label: text.train, detail: text.trainDetail(creature.points), active: creature.points > 0, value: 'train' },
          home
            ? { label: full ? text.swap : text.bring, detail: full ? text.swapDetail : text.bringDetail, value: 'move' }
            : { label: text.sendHome, detail: species === 'lancelynx' ? text.squireStays : canSendHome(creature, party) ? text.sendHomeDetail : text.nobodyElse, disabled: !canSendHome(creature, party), value: 'move' },
          change?.kind === 'evolve' && !home
            ? { label: text.change, detail: text.changeDetail, active: true, value: 'evolve' }
            : { label: text.lead, detail: text.leadDetail, disabled: home || party[0] === creature, value: 'lead' },
          { label: text.goodbye, detail: !canLeave(creature) ? text.cannotLeave : !home && !canSendHome(creature, party) ? text.nobodyElse : text.goodbyeDetail, disabled: !canLeave(creature) || (!home && !canSendHome(creature, party)), value: 'goodbye' },
          { label: t().common.back, back: true, value: undefined },
        ],
        { columns: 2 },
      );
      if (!choice) return;
      if (choice === 'info') await this.openInfo(creature);
      else if (choice === 'moves') creature = await this.openMoves(creature);
      else if (choice === 'train') creature = await this.openTraining(creature);
      else if (choice === 'lead') this.session.party = [creature, ...party.filter((c) => c !== creature)];
      else if (choice === 'move') return home ? this.bring(creature) : this.sendHome(creature);
      else if (choice === 'evolve' && change?.kind === 'evolve') return void (await this.grow(creature, change.into));
      else if (choice === 'goodbye' && (await this.sayGoodbye(creature))) return;
      this.host.refresh();
    }
  }

  private sendHome(creature: Creature): void {
    this.session.party = this.session.party.filter((c) => c !== creature);
    this.session.lodge = [...this.session.lodge, creature];
  }

  /** With a full party, somebody has to make room, and takes the other one's bed. */
  private async bring(creature: Creature): Promise<void> {
    const { party } = this.session;
    if (party.length >= PARTY_LIMIT) {
      const text = t().team;
      const other = await this.ui.choose<Creature | undefined>(text.swapWho(creature.species), [
        ...party.map((c) => ({
          label: t().common.creature(c.species, c.level),
          detail: c.species === 'lancelynx' ? text.squireStays : t().common.hp(c.hp, statsOf(c).hp),
          element: SPECIES[c.species].element,
          grade: gradeOf(c),
          // Whoever comes in may be the only one who can stand, and that is fine.
          disabled: !canSendHome(c, [...party, creature]),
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
    if (!sure) return false;
    this.session.party = this.session.party.filter((c) => c !== creature);
    this.session.lodge = this.session.lodge.filter((c) => c !== creature);
    await this.ui.say('', [text.left(creature.species)]);
    return true;
  }

  /** Everything about one creature: what it was born with, and what has become of that. */
  openInfo(creature: Creature, fresh = false): Promise<void> {
    const { species, level, gifts } = creature;
    const text = t().info;
    const now = statsOf(creature);
    const normal = statsOf(createCreature(species, level));
    const grade = gradeOf(creature);
    return this.ui.sheet({
      name: t().common.creature(species, level),
      about: `${text.element(SPECIES[species].element)} ${t().jobs[species]}`,
      matchups: text.matchups(BEATS[SPECIES[species].element], fearsOf(SPECIES[species].element)),
      picture: portrait(species),
      grade,
      verdict: species === 'lancelynx' ? text.squire : text.verdicts[grade],
      overall: text.overall(species, Math.round(powerOf(creature) * 100)),
      rows: (Object.keys(evenGifts()) as (keyof Stats)[]).map((stat) => {
        const best = bestOf(stat, level);
        return { name: t().stats[stat].name, value: text.value(stat, now[stat]), gift: gifts[stat] - 100, now: now[stat] / best, normal: normal[stat] / best };
      }),
      note: text.note,
      fresh,
    });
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
        ...ITEMS.map((id) => ({
          label: t().items[id].name,
          aside: text.price(ITEM_PRICES[id]),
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
      const isItem = (id: ItemId | GearId): id is ItemId => id in ITEM_PRICES;
      Object.assign(session, isItem(last) ? buy(session, last, bag) : forge(session, last));
      saveSession(session);
      if (!isItem(last)) await this.ui.say(NPCS.smith.name, [t().gear[last].made]);
    }
  }

  /** Seven stats, and what each one wins. All of it can be taken back, so a wrong guess costs nothing but a click. */
  private async openTraining(creature: Creature): Promise<Creature> {
    const { species } = creature;
    let focus = 0;
    for (;;) {
      const stats = statsOf(creature);
      const text = t().team;
      const spent = Object.values(creature.training).some((n) => n > 0);
      const idle = (stat: TrainedStat) => (stat === 'attack' || stat === 'spirit') && !movesOf(creature).some((m) => m.power > 0 && m.by === (stat === 'attack' ? 'body' : 'spirit'));
      const choice = await this.ui.choose<TrainedStat | 'startOver' | undefined>(
        text.trainTitle(species, creature.points),
        [
          ...TRAINED_STATS.map((stat) => ({
            label: text.stat(stat, stats[stat]),
            detail: creature.training[stat] >= MOST_TRAINING ? text.finished : idle(stat) ? text.noUse(stat) : t().stats[stat].detail,
            active: creature.training[stat] > 0,
            disabled: !canTrain(creature, stat),
            value: stat,
          })),
          { label: text.startOver, detail: text.startOverDetail, disabled: !spent, value: 'startOver' },
          { label: t().common.back, back: true, value: undefined },
        ],
        { focus },
      );
      if (!choice) return creature;
      focus = choice === 'startOver' || creature.points <= 1 ? 0 : TRAINED_STATS.indexOf(choice);
      creature = this.replace(creature, choice === 'startOver' ? untrain(creature) : train(creature, choice));
      this.host.refresh();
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
      const chosen = await this.ui.choose<SkillId | undefined>(
        text.title(book.points, book.equipped.length, SLOTS),
        [
          ...SKILL_IDS.map((id) => {
            const [rank, price, inUse] = [rankOf(book, id), priceOf(book, id), book.equipped.includes(id)];
            return {
              label: t().skills[id].name,
              pips: { now: rank, max: maxRank(id) },
              aside: inUse ? text.inUse : canImprove(book, id) ? text.price(price!) : '',
              detail: t().skills[id].detail(Math.max(1, rank)),
              active: inUse,
              value: id,
            };
          }),
          { label: t().common.done, back: true, value: undefined },
        ],
        { focus, list: true },
      );
      if (!chosen) return;
      focus = SKILL_IDS.indexOf(chosen);
      await this.openSkill(chosen);
    }
  }

  /** One skill: make it better, or put it to use. Two different questions, so two different buttons. */
  private async openSkill(id: SkillId): Promise<void> {
    for (;;) {
      const book = this.session.skills;
      const text = t().skillBook;
      const { name, detail } = t().skills[id];
      const [rank, price, inUse] = [rankOf(book, id), priceOf(book, id), book.equipped.includes(id)];
      const about = [
        `${name}. ${rank > 0 ? `${text.rank(rank, maxRank(id))}.` : ''}`,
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
