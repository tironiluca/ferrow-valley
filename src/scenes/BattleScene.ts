import Phaser from 'phaser';
import { BATTLERS } from '../art/battlers.ts';
import { hasIllustration, prepareIllustrationActions } from '../art/illustrations.ts';
import { AURA_SCALE, DETAIL, PAD } from '../art/sculpt.ts';
import { omenOf } from '../art/omens.ts';
import { aura, battler, clearStage, cutIn, feetOf, itemPicture, look, texture } from '../art/textures.ts';
import { activeOf, canDo, forecast, isDuel, isOver, isQuicker, MAX_SPEND, savesUp, startBattle, step, vowOdds, type BattleAction, type BattleEvent, type BattleSetup, type BattleState, type Side } from '../core/battle.ts';
import { appeal, effectiveness, respect, softSpot, statsOf } from '../core/formulas.ts';
import { evenGifts, gradeOf, type Grade } from '../core/gifts.ts';
import { elementNow, GUARD_FOOTING, GUARD_TURNS, RIDDLE_TURNS, verdict, type Maneuver, type ManeuverEvent } from '../core/maneuvers.ts';
import { movesOf } from '../core/moves.ts';
import { pick } from '../core/rng.ts';
import { ITEMS, type Creature, type Move, type ItemId, type SpeciesId, type Stats, type VowKind, type Want } from '../core/types.ts';
import { VOWS, SPECIES, stageOf } from '../data/creatures.ts';
import { inFight, isForOne, ITEM_EFFECTS } from '../data/items.ts';
import { t } from '../text/index.ts';
import type { Sky } from '../data/map.ts';
import type { Status } from '../core/search.ts';
import type { Gain, Icon, Option, VowTray, Purse, Ui } from '../ui/ui.ts';
import type { Air } from '../core/air.ts';
import { isBeast, type LegendId } from '../data/legends.ts';
import { gestureOf, UP_CLOSE } from '../data/strikes.ts';
import { Backdrop } from './Backdrop.ts';
import { LivingCreature } from './Actors.ts';
import { calm, flash, pageSize, shake, usePageSize } from './screen.ts';
import { idleStretch } from './battlePresentation.ts';
import { Strikes, type Spot } from './Strikes.ts';

/** What the overworld hands over when a battle starts. */
export interface BattleData {
  party: Creature[];
  wild: Creature;
  setup: BattleSetup;
  sky: Sky;
  /** What the weather was like out there. A legend brings its own. */
  air?: Air;
  history: Partial<Record<SpeciesId, Status>>;
  lessons: Record<Lesson, boolean>;
  onLesson: (lesson: Lesson) => void;
}
export type Lesson = 'boost' | 'saving' | 'stats' | 'vows';

/** The main menu: first what kind of thing, then which one. */
type Topic = 'attack' | 'talk' | 'items' | 'switch' | 'run';
/** Slow enough to look like a fire and not like a fault. */
const AURA_MS = 130;
const FADE_IN = 220;
const SIDES = ['wild', 'ally'] as const;
/** The chance of a spark each time the light flickers. */
const SPARKS: Partial<Record<Grade, number>> = { A: 0.2, S: 0.6, 'S+': 1 };

/** How often somebody lights up when you meet them. */
const BLINKS: Partial<Record<Grade, number>> = { S: 1, 'S+': 2 };

const VOW_ART = { plain: 'vowPlain', solemn: 'vowSolemn', gold: 'vowGold' } as const;

/** What the new level did, stat by stat. */
function gainsOf({ before, creature, leaps }: Extract<BattleEvent, { type: 'xp' }>): Gain[] {
  const after = statsOf(creature);
  const { value } = t().info;
  return (Object.keys(evenGifts()) as (keyof Stats)[]).map((stat) => ({
    name: t().stats[stat].name,
    value: value(stat, after[stat]),
    plus: `+${value(stat, after[stat] - before[stat])}`,
    leap: stat !== 'hp' && leaps.includes(stat),
  }));
}

/**
 * Asks the player for an action, gives it to the rules, then acts out the events that come back.
 * There is not a single rule in this file: change how a battle works in core/battle.ts.
 */
export class BattleScene extends Phaser.Scene {
  private readonly ui: Ui;
  private state!: BattleState;
  private tell = '';
  /** The last thing the other side did, in a few words. Only where it matters. */
  private was = '';
  /** The board next to somebody who is up to something, and whether they have backed up. */
  private omen: Phaser.GameObjects.Image | undefined;
  private backedUp = false;
  /** Where the other one stands when it isn't up to anything. */
  private stand = { x: 0, y: 0 };
  private lessons!: Record<Lesson, boolean>;
  private onLesson!: BattleData['onLesson'];
  private history!: BattleData['history'];
  /** Who is standing there right now. While a turn is played back, the state is already ahead of the picture. */
  private foe!: SpeciesId;
  private grades: Record<Side, Grade> = { wild: 'C', ally: 'C' };
  private sprites!: Record<Side, Phaser.GameObjects.Image>;
  private living: Partial<Record<Side, LivingCreature>> = {};
  private auras!: Record<Side, Phaser.GameObjects.Image>;
  private flicker = 0;
  /** One close-up per attack is enough. */
  private hadCloseUp = false;
  private strikes!: Strikes;
  /** The attack that is on its way. Whether it lands is the next thing the rules have to say. */
  private blow: { side: Side; move: Move; glory: number } | undefined;
  private shadows!: Record<Side, Phaser.GameObjects.Image>;
  private backdrop!: Backdrop;
  private ready = false;
  private stageEpoch = 0;
  /** Only while waiting for the player, never while a move is being animated. */
  private idleBase: Record<Side, { x: number; y: number; age: number }> | undefined;

  constructor(ui: Ui) {
    super('battle');
    this.ui = ui;
  }

  create(data: BattleData): void {
    this.ready = false;
    this.idleBase = undefined;
    this.living = {};
    this.omen = undefined;
    this.backedUp = false;
    this.was = '';
    this.lessons = { ...data.lessons };
    this.onLesson = data.onLesson;
    this.history = data.history;
    this.state = startBattle(data.party, data.wild, data.setup);
    this.foe = data.wild.species;
    this.tell = this.newTell();
    const epoch = ++this.stageEpoch;
    this.events.once('shutdown', () => {
      this.stageEpoch++;
      this.ready = false;
      this.scale.off('resize', this.layout, this);
      clearStage(this);
    });
    void this.openStage(data, epoch);
  }

  private async openStage(data: BattleData, epoch: number): Promise<void> {
    await prepareIllustrationActions([this.state.wild.species, activeOf(this.state).species]);
    if (epoch !== this.stageEpoch) return;
    usePageSize(this);
    this.backdrop = new Backdrop(this, data.sky, data.air);
    this.strikes = new Strikes(this);
    const shadow = () => this.add.image(0, 0, texture.bigShadow).setTint(0x142038);
    this.shadows = { wild: shadow(), ally: shadow() };
    const light = () => this.add.image(0, 0, '__DEFAULT');
    this.auras = { wild: light(), ally: light() };
    this.sprites = { wild: this.add.image(0, 0, '__DEFAULT'), ally: this.add.image(0, 0, '__DEFAULT') };
    this.dress('wild', this.state.wild);
    this.dress('ally', activeOf(this.state));
    this.scale.on('resize', this.layout, this);
    this.ready = true;

    if (!calm()) this.time.addEvent({ delay: AURA_MS, loop: true, callback: () => this.burn() });

    this.cameras.main.fadeIn(FADE_IN, 35, 38, 58);
    this.ui.showPlate('wild', this.state.wild, this.history[this.state.wild.species]);
    if (this.state.foe !== 'calm') this.ui.showFoeGlory(this.state.foeGlory);
    this.showMine(activeOf(this.state), this.state.glory);
    this.sizeUp();
    // After the cards, because on a phone the fight begins where they end.
    this.layout();
    void this.run();
  }

  /** The light belongs to its creature, so it goes wherever the creature goes. */
  override update(now: number): void {
    if (!this.ready) return;
    this.backdrop.move(now);
    const quiet = calm();
    for (const side of SIDES) {
      const sprite = this.sprites[side];
      const base = this.idleBase?.[side];
      if (base && sprite.alpha > 0) {
        this.living[side]?.live(now);
        const stretch = idleStretch(now, base.age, side === 'ally' ? 0 : 0.37, quiet || hasIllustration(this.speciesOf(side)));
        sprite.setScale(base.x * stretch.x, base.y * stretch.y);
      }
      const { x, y, scaleX, scaleY, angle, alpha } = sprite;
      this.auras[side].setPosition(x, y).setScale(scaleX * AURA_SCALE, scaleY * AURA_SCALE).setAngle(angle).setAlpha(alpha * 0.9);
    }
  }

  private speciesOf(side: Side): SpeciesId {
    return side === 'wild' ? this.foe : (this.sprites.ally.getData('species') as SpeciesId);
  }

  /** Puts somebody on the stage. Every picture has its own size, so the feet have to be found again. */
  private dress(side: Side, creature: Creature): void {
    const { species } = creature;
    this.living[side]?.release();
    const key = battler(this, species, side === 'ally');
    this.grades[side] = gradeOf(creature);
    this.sprites[side].setTexture(key).setOrigin(0.5, feetOf(this, key)).setData('species', species);
    this.living[side] = new LivingCreature(this, this.sprites[side], species, side === 'ally', false, side === 'ally' ? 13 : 29);
    this.glow(side);
  }

  private glow(side: Side): void {
    const key = aura(this, this.speciesOf(side), side === 'ally', this.grades[side], this.flicker);
    this.auras[side].setTexture(key).setOrigin(0.5, feetOf(this, key));
  }

  private burn(): void {
    this.flicker += 1;
    for (const side of SIDES) {
      this.glow(side);
      const often = SPARKS[this.grades[side]] ?? 0;
      if (Math.random() < often) this.spark(side);
    }
  }

  /** Only the best give off sparks. */
  private spark(side: Side): void {
    const { x, y, displayWidth, displayHeight, scaleX, alpha } = this.sprites[side];
    if (alpha < 1) return;
    const spark = this.add.rectangle(x + (Math.random() - 0.5) * displayWidth * 0.7, y - Math.random() * displayHeight * 0.5, 2 * scaleX, 2 * scaleX, 0xffd75a);
    this.children.moveBelow(spark, this.sprites.wild);
    this.tweens.add({ targets: spark, y: `-=${displayHeight * (0.3 + Math.random() * 0.3)}`, x: `+=${(Math.random() - 0.5) * 20}`, alpha: 0, duration: 900, onComplete: () => spark.destroy() });
  }

  /** Nobody else gets an entrance: a shape against the light, a pair of eyes, a name, and only then the whole of it. */
  private async enter(species: LegendId): Promise<void> {
    const { wild } = this.sprites;
    this.ui.hush(true);
    wild.setTint(0x05030c);
    // Against the light, or you wouldn't see a black shape in front of a black sun.
    const light = this.add.image(wild.x, wild.y - wild.displayHeight * 0.5, texture.glow).setDisplaySize(wild.displayWidth * 2, wild.displayWidth * 2);
    light.setTint(parseInt(BATTLERS[species].aura.slice(1), 16)).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
    this.children.moveBelow(light, wild);
    await this.tween({ targets: light, alpha: 1, duration: 420 });
    shake(this, 900, 0.004);
    await this.closeUp('wild');
    await this.ui.herald(SPECIES[species].name, t().legends.titles[species]);
    shake(this, 420, 0.008);
    flash(this, 380, 255, 240, 200);
    wild.clearTint();
    this.ui.hush(false);
    this.tweens.add({ targets: light, alpha: 0, duration: 1200, onComplete: () => light.destroy() });
    void this.magic((s) => s.gleam(this.spot('wild')));
    void this.magic((s) => s.charge(this.spot('wild'), SPECIES[species].element, 3));
    await this.wait(500);
  }

  /**
   * The best can't hide it: once for an S, twice for an S+. Two flashes a second and never more than two of them, because a picture
   * that flickers can make somebody ill. Whoever has asked for less movement gets a slow glow. It is news, so they get it as well.
   */
  private async blink(): Promise<void> {
    const times = BLINKS[this.grades.wild] ?? 0;
    if (times === 0) return;
    const { wild } = this.sprites;
    const flash = this.add.image(wild.x, wild.y, wild.texture.key).setOrigin(wild.originX, wild.originY).setScale(wild.scaleX, wild.scaleY);
    flash.setTintMode(Phaser.TintModes.FILL).setTint(0xfff6d6).setAlpha(0);
    this.children.moveAbove(flash, wild);
    const [alpha, duration] = calm() ? [0.55, 420] : [1, 110];
    for (let i = 0; i < times; i++) {
      void this.magic((s) => s.gleam(this.spot('wild')));
      await this.tween({ targets: flash, alpha, duration, hold: 80, yoyo: true });
      await this.wait(220);
    }
    flash.destroy();
  }

  /** In words as well, for whoever has just looked away. */
  private async tellBlinks(): Promise<void> {
    const times = BLINKS[this.grades.wild];
    if (times) await this.ui.announce(t().battle.blinks(times));
  }

  private showMine(creature: Creature, glory: number): void {
    this.ui.showPlate('ally', creature);
    this.ui.showGlory(glory);
  }

  private async run(): Promise<void> {
    const { species } = this.state.wild;
    if (BLINKS[this.grades.wild]) await this.wait(FADE_IN);
    if (SPECIES[species].legendary) await this.enter(species as LegendId);
    await this.blink();
    if (SPECIES[species].legendary) {
      for (const line of isBeast(species) ? t().legends.beasts[species].arrives : t().battle.legendary) await this.ui.announce(line);
    } else if (isDuel(this.state)) {
      await this.ui.announce(this.comesForward(species));
    } else {
      await this.ui.announce(t().battle.appears(species));
    }
    await this.tellBlinks();
    // One lesson per battle. Glory comes first, then this.
    if (!this.lessons.boost && softSpot(this.state.wild)) await this.teach('stats', t().battle.statsLesson);
    while (!isOver(this.state)) {
      const { state, events } = step(this.state, await this.breatheWhileChoosing(), Math.random);
      for (const event of events) await this.play(event, state);
      this.state = state;
      this.was = this.lastDeed(events);
      this.sizeUp();
      this.ui.showGlory(state.glory);
      // Teach a mechanic when it first becomes useful, not in a wall of text at the start.
      if (state.phase === 'choose' && state.glory >= 2) await this.teach('boost', t().battle.boostLesson);
      if (state.phase === 'choose' && savesUp(state.foe)) await this.teach('saving', t().battle.savingLesson);
    }
    if (this.state.phase === 'lost') await this.ui.announce(t().battle.lost);
    this.ui.hideBattle();
    this.scene.stop();
    this.scene.wake('overworld', this.state);
  }

  private async teach(lesson: Lesson, lines: readonly string[]): Promise<void> {
    if (!this.lessons[lesson]) return;
    this.lessons[lesson] = false;
    this.onLesson(lesson);
    await this.ui.say('', lines);
  }

  /** What you can see by looking at it: where to hit it, and who gets there first. */
  private sizeUp(): void {
    if (isOver(this.state)) return;
    const text = t().battle;
    const { maneuver } = this.state;
    // Behind a guard there is one open side, and it is the only one worth mentioning.
    const soft = maneuver?.kind === 'guard' ? [] : [text.softSpot(softSpot(this.state.wild))];
    this.ui.showHint([...soft, text.quicker(isQuicker(this.state))].join('\n'));
    this.warn(maneuver);
  }

  /** On the card in words, and next to the creature as a picture. The one doesn't say anything that the other keeps quiet about. */
  private warn(maneuver: Maneuver | undefined): void {
    if (!maneuver) return;
    const { card, maybe } = t().challenges;
    const shows = maneuver.kind === 'riddle' ? maneuver.shows : undefined;
    const text = maneuver.kind === 'charge' ? card.charge(maneuver.ready, maneuver.footing) : maneuver.kind === 'guard' ? card.guard(maneuver.closed, maneuver.turns) : card.riddle(shows && t().elements[shows], maneuver.turns);
    const omen = omenOf(maneuver);
    this.ui.showThreat(text, omen?.sign ?? WAITING, shows && maybe(t().elements[shows]));
    this.hold(omen && look.omen(this, omen));
    this.backedUp = maneuver.kind === 'charge' && maneuver.ready;
    this.place();
  }

  private hold(board: string | undefined): void {
    if (this.omen?.texture.key === board) return;
    this.omen?.destroy();
    this.omen = board ? this.add.image(0, 0, board) : undefined;
    this.place();
    if (!this.omen || calm()) return;
    const { scale } = this.omen;
    this.tweens.add({ targets: this.omen.setScale(0), scale, duration: 260, ease: 'Back.out' });
  }

  /** The board goes where there is room for it: in front of them, at the height of their head. */
  private place(): void {
    if (!this.state.maneuver) return;
    const { wild } = this.sprites;
    const { x, y } = this.stand;
    // A few steps back, and the head goes down. This is news, so it is there without any movement as well.
    wild.setPosition(x + (this.backedUp ? wild.displayWidth * 0.07 : 0), y).setAngle(this.backedUp ? -8 : 0);
    this.shadows.wild.setX(wild.x);
    if (!this.omen) return;
    const { width } = pageSize(this);
    const size = Math.max(40, Math.min(68, width * 0.075));
    const { width: broad, height: tall } = this.spot('wild');
    const top = width <= 560 ? this.ui.cardsEnd + 4 : 8;
    this.omen.setDisplaySize(size, size).setPosition(Math.max(size / 2 + 4, x - broad / 2 - size * 0.3), Math.max(top + size / 2, y - tall * 0.86));
  }

  /** The last thing that happened over there. What it has started since is in the other half of the sentence. */
  private lastDeed(events: readonly BattleEvent[]): string {
    if (!this.state.maneuver) return '';
    const { was, used } = t().challenges;
    // Its new element is what comes next, so that one is in the other sentence.
    const deed = events.findLast((event) => event.type in was && event.type !== 'asks');
    if (deed) return was[deed.type as ManeuverEvent['type']];
    const hit = events.findLast((event) => event.type === 'attack' && event.side === 'wild');
    return hit?.type === 'attack' ? used(t().moves[hit.move.id]) : '';
  }

  /** Two lines above the menu: what it has just done, and what it is about to do. */
  private situation(): string {
    const { maneuver } = this.state;
    if (!maneuver) return this.tell;
    const { just, next, now, comes } = t().challenges;
    const coming = maneuver.kind === 'charge' ? comes.charge(maneuver.ready, maneuver.footing) : maneuver.kind === 'guard' ? comes.guard(maneuver.closed, maneuver.turns, GUARD_FOOTING) : comes.riddle(maneuver.shows && t().elements[maneuver.shows], maneuver.turns);
    return [...(this.was ? [just(this.was)] : []), (omenOf(maneuver) && maneuver.kind !== 'charge' ? now : next)(coming)].join('\n');
  }

  /** How it behaves gives away what it wants. Creatures bound by a pact give nothing away. */
  private newTell(): string {
    const { wild, foe } = this.state;
    const { pactTells, rivalTells } = t().battle;
    return pick(foe === 'pact' ? pactTells : foe === 'rival' ? rivalTells : t().offers[wild.want].tells, Math.random);
  }

  private comesForward(species: SpeciesId): string {
    const { stepsForward, stepsUp } = t().battle;
    return (this.state.foe === 'pact' ? stepsForward : stepsUp)(species);
  }

  // ---------------------------------------------------------------- choosing

  /** Remember the layout, not the last animated frame, and restore it before the next action. */
  private rememberIdle(): void {
    const base = (side: Side) => {
      const sprite = this.sprites[side];
      const species = this.speciesOf(side);
      return { x: sprite.scaleX, y: sprite.scaleY, age: SPECIES[species].legendary ? 3 : stageOf(species) };
    };
    this.idleBase = { ally: base('ally'), wild: base('wild') };
  }

  private async breatheWhileChoosing(): Promise<BattleAction> {
    this.rememberIdle();
    try {
      return await this.askAction();
    } finally {
      if (this.idleBase) for (const side of SIDES) {
        const base = this.idleBase[side];
        this.living[side]?.rest();
        this.sprites[side].setScale(base.x, base.y);
      }
      this.idleBase = undefined;
    }
  }

  private async askAction(): Promise<BattleAction> {
    if (this.state.phase === 'mustSwitch') return (await this.askSwitch(t().battle.whoNext, false))!;
    const menu = this.mainMenu();
    let focus = 0;
    for (;;) {
      const topic = await this.ui.choose<Topic | number>([this.situation(), ...this.stillOn()].join(' '), menu, { columns: menu.length, focus, crew: this.crew(this.state.active) });
      const action = typeof topic === 'number' ? await this.lookAt(topic) : await this.askAbout(topic);
      if (action) return action;
      // Changed your mind: back to the button you came from.
      focus = menu.filter((option) => !option.disabled).findIndex((option) => option.value === topic);
    }
  }

  private crew(at: number) {
    return { creatures: this.state.party, at, value: (index: number) => index };
  }

  /** Looking is free. Only the button costs a turn, so that a thumb that slips doesn't lose you a fight. */
  private async lookAt(index: number): Promise<BattleAction | undefined> {
    const text = t().battle;
    for (;;) {
      const creature = this.state.party[index]!;
      const { species, level, hp } = creature;
      const action = { type: 'switch', index } as const;
      const why = index === this.state.active ? text.alreadyOut : hp > 0 ? text.switchDetail : text.needsKettle;
      const about = `${t().team.member(species, level)} ${t().info.element(SPECIES[species].element)}\n${movesOf(creature).map((move) => t().moves[move.id]).join(', ')}.`;
      const choice = await this.ui.choose<BattleAction | number | undefined>(about, [
        { label: text.sendIn, detail: why, disabled: !canDo(this.state, action), value: action },
        this.backButton,
      ], { columns: 2, vitals: creature, crew: this.crew(index) });
      if (typeof choice !== 'number') return choice;
      index = choice;
    }
  }

  /** What you took out earlier and is still doing something. Nobody should have to count hits in their head. */
  private stillOn(): string[] {
    const { covered, strength, swayed, held } = this.state;
    const { still } = t().battle;
    return [
      ...(covered.hits > 0 ? [still.cover(covered.hits)] : []),
      ...(strength > 1 ? [still.strength] : []),
      ...(swayed > 1 ? [swayed === Infinity ? still.sure : still.swayed] : []),
      ...(held > 0 ? [still.held] : []),
    ];
  }

  private askAbout(topic: Topic): Promise<BattleAction | undefined> {
    switch (topic) {
      case 'attack': return this.askMove();
      case 'talk': return this.askOffer();
      case 'items': return this.askItem();
      case 'switch': return this.askSwitch(t().battle.sendWho, true);
      case 'run': return Promise.resolve({ type: 'run' });
    }
  }

  private mainMenu(): Option<Topic>[] {
    const { state } = this;
    const text = t().battle;
    const taken = state.foe === 'pact' ? text.underPact : state.foe === 'rival' ? text.spokenFor : undefined;
    const canTalk = this.vowKinds().length > 0 && !taken;
    const mood = state.swayed === Infinity || respect(state.wild) > 0.65 ? text.mood.listening : respect(state.wild) > 0.3 ? text.mood.curious : text.mood.unmoved;
    const carried = this.carried.reduce((sum, item) => sum + state.items[item], 0);
    const topic = (value: Topic & Icon, label: string, detail: string, disabled = false): Option<Topic> => ({ label, detail, disabled, icon: value, value });
    return [
      topic('attack', text.attack, text.attackDetail(movesOf(activeOf(state)).length)),
      topic('talk', text.talk, canTalk ? mood : (taken ?? text.noVows), !canTalk),
      topic('items', text.items, text.itemsDetail(carried), carried === 0),
      topic('switch', text.switch, text.switchDetail, !state.party.some((_, index) => canDo(state, { type: 'switch', index }))),
      topic('run', text.run, text.leaveDetail),
    ];
  }

  private get backButton() {
    return { label: t().common.back, back: true, value: undefined };
  }

  private async askMove(): Promise<BattleAction | undefined> {
    const { state } = this;
    const text = t().battle;
    const target = elementNow(state);
    const { tags } = t().challenges;
    const purse: Purse = { held: state.glory, spend: 0 };
    const moves = movesOf(activeOf(state));
    const index = await this.ui.choose<number | undefined>(text.whichMove, [
      ...moves.map((move, value) => {
        const factor = move.power > 0 ? effectiveness(move.element, target) : 1;
        return {
          label: t().moves[move.id],
          detail: (glory: number) => {
            const { damage, chance } = forecast(state, move, glory);
            const expected = move.power > 0 ? text.expect(move.by, damage, chance) : '';
            const said = verdict(state, move, glory);
            const tag = said === 'answers' ? tags[state.maneuver!.kind] : said ? tags[said] : '';
            return [expected, tag, factor > 1 ? text.strongHere : factor < 1 ? text.weakHere : '', move.effect && t().effect(move.effect)].filter(Boolean).join(', ');
          },
          element: move.element,
          noGlory: !canDo({ ...state, glory: MAX_SPEND }, { type: 'move', index: value, glory: 1 }),
          value,
        };
      }),
      this.backButton,
    ], { purse, columns: moves.length > 4 ? 3 : moves.length, rows: true });
    return index === undefined ? undefined : { type: 'move', index, glory: purse.spend };
  }

  /** What there is to take out here. What only helps on the road stays in the satchel. */
  private get carried(): ItemId[] {
    return ITEMS.filter((item) => inFight(item) && this.state.items[item] > 0);
  }

  private async askItem(): Promise<BattleAction | undefined> {
    const { state } = this;
    const text = t().battle;
    const item = await this.ui.choose<ItemId | undefined>(`${text.whichItem} ${text.costsTurn}`, [
      ...this.carried.map((id) => ({
        label: t().items[id].name,
        aside: text.left(state.items[id]),
        detail: t().items[id].detail,
        picture: () => itemPicture(id),
        disabled: !canDo(state, { type: 'item', item: id }),
        value: id,
      })),
      this.backButton,
    ], { columns: Math.min(4, Math.max(2, this.carried.length)), shelf: true });
    if (!item) return undefined;
    const fallen = state.party.flatMap((creature, index) => (creature.hp <= 0 ? [{ creature, index }] : []));
    if (ITEM_EFFECTS[item].kind !== 'revive' || !isForOne(item) || fallen.length < 2) return { type: 'item', item };
    const index = await this.ui.choose<number | undefined>(text.reviveWho, [
      ...fallen.map(({ creature, index: value }) => ({ label: t().common.creature(creature.species, creature.level), element: SPECIES[creature.species].element, value })),
      this.backButton,
    ]);
    return index === undefined ? undefined : { type: 'item', item, index };
  }

  private vowKinds(): VowKind[] {
    return (Object.keys(VOWS) as VowKind[]).filter((kind) => this.state.vows[kind] > 0);
  }

  private async askOffer(): Promise<BattleAction | undefined> {
    await this.teach('vows', t().battle.vowsLesson);
    const purse: Purse = { held: this.state.glory, spend: 0 };
    const vows: VowTray = {
      held: this.state.vows,
      use: this.vowKinds()[0]!,
      about: (kind, glory) => {
        const { right, wrong } = vowOdds(this.state, kind, glory);
        return `${t().battle.vowWorth(VOWS[kind].rate)} ${t().battle.vowOdds(right, wrong)}`;
      },
    };
    const offers = Object.entries(t().offers) as [Want, { label: string; detail: string }][];
    const speaker = activeOf(this.state);
    const { speaksBadly, whatToVow } = t().battle;
    const prompt = [this.tell, ...(appeal(speaker, this.state.wild) < 1 ? [speaksBadly(speaker.species)] : []), whatToVow].join(' ');
    const offer = await this.ui.choose<Want | undefined>(prompt, [
      ...offers.map(([value, { label, detail }]) => ({ label, detail, value })),
      this.backButton,
    ], { purse, vows });
    return offer && { type: 'offer', offer, vow: vows.use, glory: purse.spend };
  }

  private askSwitch(prompt: string, canCancel: boolean): Promise<BattleAction | undefined> {
    return this.ui.choose<BattleAction | undefined>(prompt, [
      ...this.state.party.map((creature, index) => ({
        label: t().common.creature(creature.species, creature.level),
        detail: creature.hp > 0 ? t().battle.fit(SPECIES[creature.species].element, creature.hp) : t().battle.needsKettle,
        element: SPECIES[creature.species].element,
        disabled: !canDo(this.state, { type: 'switch', index }),
        value: { type: 'switch', index } as const,
      })),
      ...(canCancel ? [this.backButton] : []),
    ]);
  }

  // ---------------------------------------------------------------- acting it out

  /** `next` is the state after the whole turn. HP on the way there comes from the events. */
  private async play(event: BattleEvent, next: BattleState): Promise<void> {
    const text = t().battle;
    const { says } = t().challenges;
    const who = (side: Side) => (side === 'wild' ? text.who(this.foe, true) : text.who(activeOf(next).species, false));

    switch (event.type) {
      case 'attack': {
        this.hadCloseUp = event.glory >= 2 && event.move.power > 0;
        if (this.hadCloseUp) await this.closeUp(event.side);
        await this.ui.announce(text.uses(who(event.side), event.move.id, event.glory));
        if (event.move.power > 0) this.blow = event;
        return;
      }
      case 'miss':
        await this.strike(true);
        return this.ui.announce(text.misses);
      case 'hit':
        if (event.lucky && !this.hadCloseUp) await this.closeUp(event.target === 'wild' ? 'ally' : 'wild');
        await this.strike(false);
        this.ui.setHp(event.target, event.hp);
        await this.impact(this.sprites[event.target], event.effectiveness * (event.lucky ? 1.25 : 1));
        if (event.lucky) await this.ui.announce(text.lucky);
        if (event.effectiveness > 1) await this.ui.announce(text.strong);
        if (event.effectiveness < 1) await this.ui.announce(text.weak);
        return;
      case 'heal':
        if (event.drained) await this.magic((s) => s.drain(this.spot(event.side === 'ally' ? 'wild' : 'ally'), this.spot(event.side), event.drained!));
        this.ui.setHp(event.side, event.hp);
        void this.magic((s) => s.bless(this.spot(event.side), 'moss'));
        await this.groundedReaction(event.side, false);
        return this.ui.announce(text.heals(who(event.side)));
      case 'grit':
        return this.ui.announce(text.grit(who('ally')));
      case 'item':
        void this.takeOut(event.item);
        await this.ui.announce(t().items[event.item].used);
        if (event.kept) await this.ui.announce(text.itemSaved);
        return;
      case 'revive':
        void this.magic((s) => s.bless(this.spot('ally'), 'ember'));
        return this.ui.announce(event.indices.length > 1 ? text.allRevived : text.revived(next.party[event.indices[0]!]!.species));
      case 'healAll':
        this.ui.setHp('ally', event.hp);
        void this.magic((s) => s.bless(this.spot('ally'), 'moss', 24));
        return this.ui.announce(text.allHeal);
      case 'strength':
        void this.magic((s) => s.charge(this.spot('ally'), 'ember', 3));
        await this.tween({ targets: this.sprites.ally, scaleX: '*=1.08', scaleY: '*=1.08', duration: 170, yoyo: true, repeat: 1 });
        return this.ui.announce(text.strengthened(who('ally')));
      case 'cover':
        void this.magic((s) => s.shield(this.spot('ally'), 'lore'));
        return this.ui.announce(text.covered(event.hits));
      case 'hold':
        void this.magic((s) => s.daze(this.spot('wild'), 'lore'));
        await this.tween({ targets: this.sprites.wild, scaleY: '*=0.86', angle: 4, duration: 130, yoyo: true, repeat: 1 });
        return this.ui.announce(text.caught(who('wild')));
      case 'held':
        await this.tween({ targets: this.sprites.wild, angle: 5, duration: 90, yoyo: true, repeat: 3 });
        return this.ui.announce(text.tangled(who('wild')));
      case 'halve':
        await this.magic((s) => s.smite(this.spot('wild')));
        this.ui.setHp('wild', event.hp);
        await this.impact(this.sprites.wild, 1.25);
        return this.ui.announce(text.struck(who('wild')));
      case 'glory':
        this.ui.showGlory(next.glory);
        void this.magic((s) => s.triumph(this.spot('ally')));
        return this.ui.announce(text.gainsGlory(event.amount));
      case 'brace':
        void this.magic((s) => s.shield(this.spot(event.side), 'iron'));
        this.living[event.side]?.pose('guard');
        await this.wait(260);
        this.living[event.side]?.rest();
        return this.ui.announce(text.digsIn(who(event.side)));
      case 'foeGlory':
        this.ui.showFoeGlory(event.held);
        // Where a plan is behind it, the plan has been announced already.
        if (event.held === MAX_SPEND && !isOver(next) && (!next.maneuver || next.maneuver.kind === 'guard')) await this.ui.announce(text.savedUp);
        return;
      case 'mark':
        void this.magic((s) => s.aim(this.spot(event.target), 'ember'));
        return this.ui.announce(text.marked(who(event.target)));
      case 'sway':
        void this.magic((s) => s.bless(this.spot('wild'), 'brew'));
        await this.tween({ targets: this.sprites.ally, angle: 6, duration: 160, yoyo: true, repeat: 1 });
        return this.ui.announce(event.sure ? text.swaysSure : text.sways);
      case 'jinx':
        void this.magic((s) => s.daze(this.spot(event.target), 'dusk'));
        return this.ui.announce(text.jinxed(who(event.target)));
      case 'faint':
        // Whoever is out of it isn't up to anything any more.
        if (event.side === 'wild' && next.maneuver) {
          this.hold(undefined);
          this.ui.showThreat(undefined);
        }
        await this.tween({ targets: [this.sprites[event.side], this.shadows[event.side]], alpha: 0, scaleY: 0, duration: 320 });
        if (event.side === 'ally') return this.ui.announce(text.allyFaints(who('ally')));
        return this.ui.announce(next.foe === 'pact' ? text.backInLine(who('wild')) : next.foe === 'rival' ? text.concedes(who('wild')) : text.wildFaints(who('wild')));
      case 'nextFoe':
        await prepareIllustrationActions([this.speciesOf('ally'), event.creature.species]);
        this.foe = event.creature.species;
        this.state = { ...this.state, wild: event.creature };
        this.tell = this.newTell();
        this.dress('wild', event.creature);
        this.ui.showPlate('wild', event.creature, this.history[event.creature.species]);
        this.ui.showFoeGlory(next.foeGlory);
        this.state = { ...this.state, ...(next.maneuver && { maneuver: next.maneuver }) };
        this.sizeUp();
        this.layout();
        await this.blink();
        await this.ui.announce(this.comesForward(this.foe));
        return this.tellBlinks();
      case 'switchIn': {
        const creature = this.state.party[event.index]!;
        await prepareIllustrationActions([this.foe, creature.species]);
        this.dress('ally', creature);
        this.layout();
        this.showMine(creature, this.state.glory);
        return this.ui.announce(text.switchIn(creature.species));
      }
      case 'offer': {
        await this.ui.announce(text.vow(event.offer, event.vow));
        return this.deliver(event.vow, event.beats, event.accepted, async () => {
          if (event.accepted) return this.ui.announce(text.accepts(who('wild')));
          await this.ui.announce(event.fits ? text.notYet : text.wrongOffer);
          if (event.saved) await this.ui.announce(text.vowSaved);
        });
      }
      case 'found':
        return this.ui.announce(text.finds(event.vow));
      case 'nails':
        return this.ui.announce(text.findsNails(event.amount));
      case 'foundItem':
        return this.ui.announce(t().items[event.item].found);
      case 'xp':
        if (event.index === next.active) this.showMine(event.creature, next.glory);
        if (event.levels > 0 && event.index === next.active) void this.magic((s) => s.triumph(this.spot('ally')));
        if (event.levels > 0) await this.ui.announce(text.levelUp(event.creature.species, event.creature.level), gainsOf(event));
        else for (const stat of event.leaps) await this.ui.announce(text.leaps(event.creature.species, stat));
        for (const move of event.learned) await this.ui.announce(text.learns(event.creature.species, move.id));
        return;
      case 'fled':
        return this.ui.announce(text.fled);

      // What the other side is up to. The board and the card change first, and then somebody says it.
      case 'backsUp':
        this.warn({ kind: 'charge', ready: true, footing: event.needs });
        void this.magic((s) => s.charge(this.spot('wild'), 'stone', 3));
        return this.ui.announce(says.backsUp(who('wild')));
      case 'charges':
        this.warn({ kind: 'charge', ready: false, footing: 0 });
        return this.ui.announce(says.charges(who('wild')));
      case 'stumbles':
        this.warn({ kind: 'charge', ready: false, footing: 0 });
        void this.magic((s) => s.daze(this.spot('wild'), 'stone'));
        await this.tween({ targets: this.sprites.wild, angle: 9, scaleY: '*=0.9', duration: calm() ? 1 : 140, yoyo: true });
        return this.ui.announce(says.stumbles(who('wild')));
      case 'bounces':
        void this.magic((s) => s.shield(this.spot('wild'), 'iron'));
        return this.ui.announce(says.bounces(who('wild')));
      case 'turns':
        this.warn({ kind: 'guard', closed: event.closed, turns: GUARD_TURNS });
        void this.magic((s) => s.shield(this.spot('wild'), 'iron'));
        return this.ui.announce(says.turns(who('wild'), event.closed, !!event.pushed));
      case 'asks':
        this.warn({ kind: 'riddle', shows: event.element, turns: RIDDLE_TURNS });
        void this.magic((s) => s.charge(this.spot('wild'), event.element, 3));
        return this.ui.announce(says.asks(who('wild'), t().elements[event.element]));
      case 'solved':
        this.warn({ kind: 'riddle', turns: 1 });
        void this.magic((s) => s.aim(this.spot('wild'), event.element));
        return this.ui.announce(says.solved(who('wild')));
      case 'unsolved':
        this.warn({ kind: 'riddle', turns: 1 });
        return this.ui.announce(says.unsolved(who('wild')));
    }
  }

  /** Held up for everybody to see. What is meant for the other one gets thrown. */
  private async takeOut(item: ItemId): Promise<void> {
    const { ally, wild } = this.sprites;
    const thrown = ['hold', 'halve', 'sway'].includes(ITEM_EFFECTS[item].kind);
    const top = ally.y - ally.displayHeight;
    const picture = this.add.image(ally.x, top, look.item(this, item)).setDepth(19);
    const size = Math.min(110, Math.max(56, ally.displayHeight * 0.42)) / picture.width;
    picture.setScale(0);
    await this.tween({ targets: picture, scale: size, y: top - 16, duration: 260, ease: 'Back.out' });
    await this.wait(620);
    await this.tween({ targets: picture, alpha: 0, ...(thrown ? { x: wild.x, y: wild.y - wild.displayHeight / 2, angle: 300 } : { y: top - 40 }), duration: thrown ? 340 : 260, ease: 'Quad.in' });
    picture.destroy();
  }

  /**
   * The vow flies over, and the creature reads it line by line. Up to three beats, and it can stop at any of them.
   * The beats come from the real roll, so "almost" really means almost. Faking that would be a slot machine's trick.
   */
  private async deliver(kind: VowKind, beats: number, accepted: boolean, verdict: () => Promise<void>): Promise<void> {
    const { ally, wild } = this.sprites;
    const top = wild.y - wild.displayHeight * 0.9;
    const vow = this.add.image(ally.x, ally.y - ally.displayHeight / 2, look.scroll(this, VOW_ART[kind])).setScale(2);
    if (!calm()) this.tweens.add({ targets: vow, angle: 360, duration: 420 });
    await this.tween({ targets: vow, x: wild.x, y: top, duration: 420, ease: 'Quad.out' });
    for (let beat = 0; beat < beats; beat++) {
      await this.wait(330);
      shake(this, 60, 0.002);
      await this.tween({ targets: vow, y: top + 9, duration: 90, yoyo: true });
      await this.tween({ targets: wild, angle: beat % 2 ? 5 : -5, duration: 90, yoyo: true });
    }
    await this.wait(380);
    if (accepted) {
      this.tweens.add({ targets: vow, y: wild.y - wild.displayHeight / 2, scale: 0, duration: 240 });
      await this.groundedReaction('wild', true);
    } else {
      await this.tween({ targets: vow, x: ally.x + ally.displayWidth, y: ally.y, angle: -200, alpha: 0, duration: 380, ease: 'Quad.in' });
    }
    vow.destroy();
    await verdict();
  }

  /** Relief is a long breath; agreement is a small bow. Neither lifts the creature off the stage. */
  private async groundedReaction(side: Side, bow: boolean): Promise<void> {
    if (calm()) return this.wait(90);
    const sprite = this.sprites[side];
    await this.tween({
      targets: sprite,
      scaleY: sprite.scaleY * (bow ? 0.965 : 1.025),
      angle: sprite.angle + (bow ? (side === 'ally' ? 3 : -3) : 0),
      duration: bow ? 220 : 240,
      hold: 60,
      yoyo: true,
      ease: 'Sine.inOut',
    });
  }

  /** Where somebody stands, and how big they are without the empty space around them. */
  private spot(side: Side): Spot {
    const { x, y, displayWidth, displayHeight, scaleX } = this.sprites[side];
    const empty = 2 * PAD * DETAIL * scaleX;
    return { x, feet: y, width: displayWidth - empty, height: displayHeight - empty };
  }

  /** Without moving pictures the words have to do, and they do. */
  private async magic(show: (strikes: Strikes) => void | Promise<void>): Promise<void> {
    if (!calm()) await show(this.strikes);
  }

  /** The attack itself. If it misses, the picture is the same: it is the other one who has moved. */
  private async strike(misses: boolean): Promise<void> {
    const { blow } = this;
    this.blow = undefined;
    if (!blow || calm()) return;
    const { side, move, glory } = blow;
    const [attacker, target] = side === 'ally' ? [this.sprites.ally, this.sprites.wild] : [this.sprites.wild, this.sprites.ally];
    const [from, to] = [this.spot(side), this.spot(side === 'ally' ? 'wild' : 'ally')];
    const home = { x: attacker.x, y: attacker.y };
    const actor = this.living[side];
    const other = this.living[side === 'ally' ? 'wild' : 'ally'];
    if (glory > 0) await this.strikes.charge(from, move.element, glory);
    const close = UP_CLOSE.has(gestureOf(move.id));
    const reach = close ? 0.42 : 0.035;
    actor?.prepare(close ? ['ready', 'strike', 'step-left', 'step-right'] : ['ready', 'strike']);
    if (misses) other?.prepare(['recoil']);
    try {
      actor?.pose('ready');
      await this.wait(close ? 110 : 140);
      if (close) {
        await this.tween({ targets: attacker, x: home.x + (to.x - from.x) * reach, y: home.y + (to.feet - from.feet) * reach, duration: 240, ease: 'Sine.inOut', onUpdate: (tween) => actor?.walk(tween.progress) });
      } else {
        await this.tween({ targets: attacker, x: home.x + (to.x - from.x) * reach, duration: 90, ease: 'Sine.out' });
      }
      actor?.pose('strike');
      let dodge = Promise.resolve();
      if (misses) {
        other?.pose('recoil');
        dodge = this.tween({ targets: target, x: target.x + Math.sign(to.x - from.x) * to.width * 0.32, duration: 150, hold: 150, yoyo: true, ease: 'Quad.out' });
      }
      await this.strikes.strike(move, from, to, glory);
      // Wait until both creatures are home before the idle loop can remember their stage layout.
      await Promise.all([dodge, this.tween({ targets: attacker, ...home, duration: close ? 250 : 140, ease: 'Sine.inOut',
        ...(close && { onUpdate: (tween: Phaser.Tweens.Tween) => actor?.walk(tween.progress, true) }),
      })]);
    } finally {
      actor?.rest();
      other?.rest();
    }
  }

  /** A strip of comic across the screen, just before something big. It is over in under a second, so it never gets in the way. */
  private async closeUp(side: Side): Promise<void> {
    if (calm()) return;
    const { width, height, density } = pageSize(this);
    const tall = Math.round(Math.max(100, Math.min(height * (width > height ? 0.32 : 0.2), 320)));
    const from = side === 'ally' ? -width : width;
    const strip = this.add.image(width / 2 + from, height * 0.32, cutIn(this, this.speciesOf(side), side === 'ally', Math.round(width * density), Math.round(tall * density)));
    strip.setScale(1 / density).setDepth(20);
    await this.tween({ targets: strip, x: width / 2, duration: 130, ease: 'Quad.out' });
    shake(this, 120, 0.003);
    await this.tween({ targets: strip, x: width / 2 - from * 0.03, duration: 480 });
    await this.tween({ targets: strip, x: width / 2 - from, duration: 130, ease: 'Quad.in' });
    strip.destroy();
  }

  /**
   * "Juice": a flash, a shove, a shake and a very short freeze. No rule changes, but without it a hit is just a number.
   * Stronger hits get more of it, so you can feel the element triangle before you read about it.
   */
  private async impact(sprite: Phaser.GameObjects.Image, strength: number): Promise<void> {
    if (calm()) {
      // The HP bar and written feedback already convey the hit. No flash or recoil is needed.
      await this.wait(90);
      return;
    }
    const weight = Math.max(0.35, Math.min(2, strength));
    const side = sprite === this.sprites.ally ? 'ally' : 'wild';
    const actor = this.living[side];
    actor?.pose('recoil');
    sprite.setTintMode(Phaser.TintModes.FILL).setTint(0xffffff);
    shake(this, 130 * weight, 0.004 * weight * weight);
    await this.wait(70 * weight);
    sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    const away = side === 'ally' ? -1 : 1;
    await this.tween({ targets: sprite, x: sprite.x + away * 6 * weight, duration: 110, ease: 'Quad.out', yoyo: true });
    actor?.rest();
    await this.wait(120);
  }

  private tween(config: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise((resolve) => this.tweens.add({ ...config, onComplete: () => resolve() }));
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve));
  }

  // ---------------------------------------------------------------- drawing

  private layout(): void {
    usePageSize(this);
    const { width, height } = pageSize(this);
    // The menu covers the bottom of the screen, and takes more rows on a phone. The fight happens above it.
    const flat = isFlat(width, height);
    const narrow = width <= 560;
    // On a phone held upright the cards are at the top, and nobody stands behind them.
    const top = narrow ? this.ui.cardsEnd + 6 : 0;
    // Five moves are the tallest menu there is. Everybody makes room for it, as long as nobody has to get smaller to do so.
    // The team above the main menu always gets its place.
    const high = { ally: heightOf(this.sprites.ally), wild: heightOf(this.sprites.wild) };
    const tallest = Math.max(100, high.ally, high.wild);
    // A giant stands right above the menu, so there it counts how many lines the menu has.
    const least = tallest > USUAL ? Math.max(335, Math.min(360, height * 0.54)) : 335;
    const room = Math.max(least, Math.min(400, height - top - (width / 240) * tallest));
    const stage = height - (narrow ? room : flat ? 205 : 285);
    // Portraits are paintings, so any size will do. This is how many pixels one unit of the drawing gets. Two big ones share the width,
    // because a clock in front of a snake is a picture of neither.
    const broad = { ally: this.sprites.ally.width / DETAIL - 2 * PAD, wild: this.sprites.wild.width / DETAIL - 2 * PAD };
    const share = (width - 12) / (broad.ally + broad.wild);
    const unit = SMALLER * (narrow ? Math.max(1.2, Math.min(3.4, (stage - top) / 100, width / 240, share)) : Math.max(1.4, Math.min(5, stage / 142, width / 215, share)));
    /** Legends are bigger than the screen was made for. They get what there is, and everybody else stays as big as always. */
    const units = (side: Side): number => (high[side] <= USUAL ? unit : Math.min(unit, Math.max(0.75, (SMALLER * (stage * 0.96 - top)) / high[side])));
    const [allyUnit, wildUnit] = [units('ally'), units('wild')];
    // On a wide screen the two stand closer together, because their cards are next to them and not above and below.
    const wide = !narrow;
    /** Nobody stands with an ear outside the picture. A bird with a wide tail moves over, a tall rabbit moves down. */
    const fit = (side: Side, x: number, y: number) => {
      const { displayOriginY, width: picture } = this.sprites[side];
      const own = units(side);
      const size = own / DETAIL;
      const half = Math.min(width / 2, (picture / 2 - PAD * DETAIL) * size + 4);
      const feet = Math.min(stage * 0.96, Math.max(top + (stage - top) * y, top + displayOriginY * size - (narrow || high[side] > USUAL ? PAD * own : 0)));
      return { x: Math.max(half, Math.min(width - half, width * x)), y: feet };
    };
    const spots = {
      wild: fit('wild', wide ? 0.64 : 0.74, flat ? 0.88 : narrow ? 0.72 : 0.64),
      ally: { ...fit('ally', wide ? 0.36 : 0.26, 0), y: stage * 0.97 },
    };
    // Whoever is in front of somebody else takes a step to the side, and then the other one does.
    const [allyHalf, wildHalf] = [(broad.ally / 2) * allyUnit, (broad.wild / 2) * wildUnit];
    const over = spots.ally.x + allyHalf - (spots.wild.x - wildHalf);
    if (over > 0) {
      const aside = Math.max(0, Math.min(over / 2, spots.ally.x - allyHalf - 4));
      spots.ally.x -= aside;
      spots.wild.x = Math.min(width - wildHalf - 4, spots.wild.x + over - aside);
    }
    this.backdrop.layout();
    this.stand = spots.wild;
    for (const side of SIDES) {
      const { x, y } = spots[side];
      const own = units(side);
      const sprite = this.sprites[side].setPosition(x, y).setScale(own / DETAIL).setAlpha(1).setAngle(0);
      const across = sprite.displayWidth - 2 * PAD * own;
      this.shadows[side].setPosition(x, y).setDisplaySize(across * 0.92, own * 15).setAlpha(0.55);
      this.backdrop.patches[side].setPosition(x, y).setDisplaySize(across * 1.7, own * 34);
    }
    this.place();
    if (this.idleBase) this.rememberIdle();
  }
}

/** Three dots, for when there is nothing to do yet but wait and see. */
const WAITING = 'M0 6h4v4H0zM6 6h4v4H6zM12 6h4v4h-4z';

/** From the feet to the highest ear, in units of the drawing. Up to `USUAL`, nobody has ever needed a layout of their own. */
const heightOf = ({ displayOriginY }: Phaser.GameObjects.Image): number => displayOriginY / DETAIL - PAD;
const USUAL = 135;
/** Of what would fit. A picture that is full to the edge has no valley in it. */
const SMALLER = 0.82;

/** A phone held sideways. There is a rule in ui.css for the same case. */
const isFlat = (width: number, height: number): boolean => height <= 500 && width > 560;
