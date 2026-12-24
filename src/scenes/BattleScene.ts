import Phaser from 'phaser';
import { hash, paint } from '../art/tiles.ts';
import { DETAIL, PAD } from '../art/sculpt.ts';
import { aura, battler, cutIn, feetOf, texture } from '../art/textures.ts';
import { activeOf, canDo, forecast, isOver, isQuicker, MAX_SPEND, startBattle, step, type BattleAction, type BattleEvent, type BattleSetup, type BattleState, type Side } from '../core/battle.ts';
import { appeal, effectiveness, movesOf, respect, softSpot } from '../core/formulas.ts';
import { pick } from '../core/rng.ts';
import { relativeOf } from '../core/team.ts';
import { ITEMS, type Creature, type ItemId, type SpeciesId, type VowKind, type Want } from '../core/types.ts';
import { VOWS, SPECIES } from '../data/creatures.ts';
import { t } from '../text/index.ts';
import type { Icon, Option, VowTray, Purse, Ui } from '../ui/ui.ts';

/** What the overworld hands over when a battle starts. */
export interface BattleData {
  party: Creature[];
  wild: Creature;
  setup: BattleSetup;
  /** 0 = day, 1 = black. Only for the backdrop. */
  darkness: number;
  lessons: Record<Lesson, boolean>;
  onLesson: (lesson: Lesson) => void;
}
export type Lesson = 'boost' | 'saving' | 'stats';

/** The main menu: first what kind of thing, then which one. */
type Topic = 'attack' | 'talk' | 'items' | 'switch' | 'run';
/** Slow enough to look like a fire and not like a fault. */
const AURA_MS = 130;
const SIDES = ['wild', 'ally'] as const;

const VOW_ART = { plain: 'vowPlain', solemn: 'vowSolemn', gold: 'vowGold' } as const;

/**
 * Asks the player for an action, gives it to the rules, then acts out the events that come back.
 * There is not a single rule in this file: change how a battle works in core/battle.ts.
 */
export class BattleScene extends Phaser.Scene {
  private readonly ui: Ui;
  private state!: BattleState;
  private tell = '';
  private lessons!: Record<Lesson, boolean>;
  private onLesson!: BattleData['onLesson'];
  private darkness = 0;
  /** Who is standing there right now. While a turn is played back, the state is already ahead of the picture. */
  private foe!: SpeciesId;
  private sprites!: Record<Side, Phaser.GameObjects.Image>;
  private auras!: Record<Side, Phaser.GameObjects.Image>;
  private flicker = 0;
  /** One close-up per attack is enough. */
  private hadCloseUp = false;
  private shadows!: Record<Side, Phaser.GameObjects.Image>;
  private backdrop!: Phaser.GameObjects.Image;
  /** Everything in the picture is this many screen pixels wide, the grass included. */
  private pixel = 3;

  constructor(ui: Ui) {
    super('battle');
    this.ui = ui;
  }

  create(data: BattleData): void {
    this.lessons = { ...data.lessons };
    this.onLesson = data.onLesson;
    this.darkness = data.darkness;
    this.state = startBattle(data.party, data.wild, data.setup);
    this.foe = data.wild.species;
    this.tell = this.newTell();

    this.backdrop = this.add.image(0, 0, '__DEFAULT').setOrigin(0);
    const shadow = () => this.add.image(0, 0, texture.bigShadow);
    this.shadows = { wild: shadow(), ally: shadow() };
    const light = () => this.add.image(0, 0, '__DEFAULT');
    this.auras = { wild: light(), ally: light() };
    this.sprites = { wild: this.add.image(0, 0, '__DEFAULT'), ally: this.add.image(0, 0, '__DEFAULT') };
    this.dress('wild', this.state.wild.species);
    this.dress('ally', activeOf(this.state).species);
    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));

    if (!calm()) this.time.addEvent({ delay: AURA_MS, loop: true, callback: () => this.burn() });

    this.cameras.main.fadeIn(220, 35, 38, 58);
    this.ui.showPlate('wild', this.state.wild);
    if (this.state.foe !== 'calm') this.ui.showFoeGlory(this.state.foeGlory);
    this.showMine(activeOf(this.state), this.state.glory);
    this.sizeUp();
    void this.run();
  }

  /** The light belongs to its creature, so it goes wherever the creature goes. */
  override update(): void {
    for (const side of SIDES) {
      const { x, y, scaleX, scaleY, angle, alpha } = this.sprites[side];
      this.auras[side].setPosition(x, y).setScale(scaleX, scaleY).setAngle(angle).setAlpha(alpha * 0.9);
    }
  }

  private speciesOf(side: Side): SpeciesId {
    return side === 'wild' ? this.foe : (this.sprites.ally.getData('species') as SpeciesId);
  }

  /** Puts somebody on the stage. Every picture has its own size, so the feet have to be found again. */
  private dress(side: Side, species: SpeciesId): void {
    const key = battler(this, species, side === 'ally');
    const feet = feetOf(this, key);
    this.sprites[side].setTexture(key).setOrigin(0.5, feet).setData('species', species);
    this.auras[side].setTexture(aura(this, species, side === 'ally', this.flicker)).setOrigin(0.5, feet);
  }

  private burn(): void {
    this.flicker += 1;
    for (const side of SIDES) this.auras[side].setTexture(aura(this, this.speciesOf(side), side === 'ally', this.flicker));
  }

  private showMine(creature: Creature, glory: number): void {
    this.ui.showPlate('ally', creature);
    this.ui.showGlory(glory);
  }

  private async run(): Promise<void> {
    const { species } = this.state.wild;
    if (SPECIES[species].legendary) {
      this.cameras.main.shake(500, 0.004);
      for (const line of t().battle.legendary) await this.ui.announce(line);
    } else if (this.state.foe === 'contract') {
      await this.ui.announce(t().battle.stepsForward(species));
    } else {
      await this.ui.announce(t().battle.appears(species));
    }
    // One lesson per battle. Glory comes first, then this.
    if (!this.lessons.boost && softSpot(this.state.wild)) await this.teach('stats', t().battle.statsLesson);
    while (!isOver(this.state)) {
      const { state, events } = step(this.state, await this.askAction(), Math.random);
      for (const event of events) await this.play(event, state);
      this.state = state;
      this.sizeUp();
      this.ui.showGlory(state.glory);
      // Teach a mechanic when it first becomes useful, not in a wall of text at the start.
      if (state.phase === 'choose' && state.glory >= 2) await this.teach('boost', t().battle.boostLesson);
      if (state.phase === 'choose' && state.foe === 'saving') await this.teach('saving', t().battle.savingLesson);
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
    this.ui.showHint(`${text.softSpot(softSpot(this.state.wild))}\n${text.quicker(isQuicker(this.state))}`);
  }

  /** How it behaves gives away what it wants. Contracted creatures give nothing away. */
  private newTell(): string {
    const { wild, foe } = this.state;
    return pick(foe === 'contract' ? t().battle.contractTells : t().offers[wild.want].tells, Math.random);
  }

  // ---------------------------------------------------------------- choosing

  private async askAction(): Promise<BattleAction> {
    if (this.state.phase === 'mustSwitch') return (await this.askSwitch(t().battle.whoNext, false))!;
    const menu = this.mainMenu();
    let focus = 0;
    for (;;) {
      const topic = await this.ui.choose<Topic>(this.tell, menu, { columns: menu.length, focus });
      const action = await this.askAbout(topic);
      if (action) return action;
      // Changed your mind: back to the button you came from.
      focus = menu.filter((option) => !option.disabled).findIndex((option) => option.value === topic);
    }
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
    const relative = relativeOf(state.wild.species, state.known);
    const underContract = state.foe === 'contract';
    const canTalk = this.vowKinds().length > 0 && !relative && !underContract;
    const mood = respect(state.wild) > 0.65 ? text.mood.listening : respect(state.wild) > 0.3 ? text.mood.curious : text.mood.unmoved;
    const carried = ITEMS.reduce((sum, item) => sum + state.items[item], 0);
    const topic = (value: Topic & Icon, label: string, detail: string, disabled = false): Option<Topic> => ({ label, detail, disabled, icon: value, value });
    return [
      topic('attack', text.attack, text.attackDetail(movesOf(activeOf(state)).length)),
      topic('talk', text.talk, canTalk ? mood : underContract ? text.underContract : relative ? text.known(relative) : text.noVows, !canTalk),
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
    const target = SPECIES[state.wild.species].element;
    const purse: Purse = { held: state.glory, spend: 0 };
    const moves = movesOf(activeOf(state));
    const index = await this.ui.choose<number | undefined>(text.whichMove, [
      ...moves.map((move, value) => {
        const factor = move.power > 0 ? effectiveness(move.element, target) : 1;
        const { name, note } = t().moves[move.id];
        return {
          label: name,
          detail: (glory: number) => {
            const { damage, chance } = forecast(state, move, glory);
            const expected = move.power > 0 ? text.expect(move.by, damage, chance) : '';
            return [expected, factor > 1 ? text.strongHere : factor < 1 ? text.weakHere : '', note].filter(Boolean).join(', ');
          },
          element: move.element,
          noGlory: !canDo({ ...state, glory: MAX_SPEND }, { type: 'move', index: value, glory: 1 }),
          value,
        };
      }),
      this.backButton,
    ], { purse, columns: moves.length });
    return index === undefined ? undefined : { type: 'move', index, glory: purse.spend };
  }

  private async askItem(): Promise<BattleAction | undefined> {
    const { state } = this;
    const text = t().battle;
    const item = await this.ui.choose<ItemId | undefined>(`${text.whichItem} ${text.costsTurn}`, [
      ...ITEMS.map((id) => ({
        label: t().items[id].name,
        aside: text.left(state.items[id]),
        detail: t().items[id].detail,
        disabled: !canDo(state, { type: 'item', item: id }),
        value: id,
      })),
      this.backButton,
    ], { columns: ITEMS.length });
    if (!item) return undefined;
    const fallen = state.party.flatMap((creature, index) => (creature.hp <= 0 ? [{ creature, index }] : []));
    if (item !== 'salts' || fallen.length < 2) return { type: 'item', item };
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
    const purse: Purse = { held: this.state.glory, spend: 0 };
    const vows: VowTray = { held: this.state.vows, use: this.vowKinds()[0]! };
    const offers = Object.entries(t().offers) as [Want, { label: string; detail: string }][];
    const speaker = activeOf(this.state);
    const speaks = t().battle.speaks(speaker.species, appeal(speaker, this.state.wild) >= 1);
    const offer = await this.ui.choose<Want | undefined>(`${this.tell} ${speaks} ${t().battle.whatToVow}`, [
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
    const who = (side: Side) => (side === 'wild' ? text.who(this.foe, true) : text.who(activeOf(next).species, false));

    switch (event.type) {
      case 'attack': {
        this.hadCloseUp = event.glory >= 2 && event.move.power > 0;
        if (this.hadCloseUp) await this.closeUp(event.side);
        await this.ui.announce(text.uses(who(event.side), event.move.id, event.glory));
        if (event.move.power === 0) return;
        const sprite = this.sprites[event.side];
        await this.tween({ targets: sprite, x: sprite.x + (event.side === 'ally' ? 34 : -34), duration: 90, yoyo: true, ease: 'Quad.in' });
        return;
      }
      case 'miss':
        return this.ui.announce(text.misses);
      case 'hit':
        if (event.lucky && !this.hadCloseUp) await this.closeUp(event.target === 'wild' ? 'ally' : 'wild');
        this.ui.setHp(event.target, event.hp);
        await this.impact(this.sprites[event.target], event.effectiveness * (event.lucky ? 1.25 : 1));
        if (event.lucky) await this.ui.announce(text.lucky);
        if (event.effectiveness > 1) await this.ui.announce(text.strong);
        if (event.effectiveness < 1) await this.ui.announce(text.weak);
        return;
      case 'heal':
        this.ui.setHp(event.side, event.hp);
        await this.tween({ targets: this.sprites[event.side], y: '-=10', duration: 140, yoyo: true, repeat: 1 });
        return this.ui.announce(text.heals(who(event.side)));
      case 'grit':
        return this.ui.announce(text.grit(who('ally')));
      case 'item':
        return this.ui.announce(t().items[event.item].used);
      case 'revive':
        return this.ui.announce(text.revived(next.party[event.index]!.species));
      case 'glory':
        this.ui.showGlory(next.glory);
        return this.ui.announce(text.gainsGlory(event.amount));
      case 'brace':
        await this.tween({ targets: this.sprites[event.side], scaleY: '*=0.85', duration: 110, yoyo: true });
        return this.ui.announce(text.digsIn(who(event.side)));
      case 'foeGlory':
        this.ui.showFoeGlory(event.held);
        if (event.held === MAX_SPEND && !isOver(next)) await this.ui.announce(text.savedUp);
        return;
      case 'mark':
        return this.ui.announce(text.marked(who(event.target)));
      case 'sway':
        await this.tween({ targets: this.sprites.ally, angle: 6, duration: 160, yoyo: true, repeat: 1 });
        return this.ui.announce(text.sways);
      case 'jinx':
        return this.ui.announce(text.jinxed(who(event.target)));
      case 'faint':
        await this.tween({ targets: [this.sprites[event.side], this.shadows[event.side]], alpha: 0, scaleY: 0, duration: 320 });
        if (event.side === 'ally') return this.ui.announce(text.allyFaints(who('ally')));
        return this.ui.announce(next.foe === 'contract' ? text.backInLine(who('wild')) : text.wildFaints(who('wild')));
      case 'nextFoe':
        this.foe = event.creature.species;
        this.state = { ...this.state, wild: event.creature };
        this.tell = this.newTell();
        this.dress('wild', this.foe);
        this.layout();
        this.ui.showPlate('wild', event.creature);
        this.ui.showFoeGlory(0);
        return this.ui.announce(text.stepsForward(this.foe));
      case 'switchIn': {
        const creature = this.state.party[event.index]!;
        this.dress('ally', creature.species);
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
      case 'foundItem':
        return this.ui.announce(t().items[event.item].found);
      case 'xp':
        if (event.index === next.active) this.showMine(event.creature, next.glory);
        if (event.levels > 0) await this.ui.announce(text.levelUp(event.creature.species, event.creature.level));
        for (const move of event.learned) await this.ui.announce(text.learns(event.creature.species, move.id));
        return;
      case 'fled':
        return this.ui.announce(text.fled);
    }
  }

  /**
   * The vow flies over, and the creature reads it line by line. Up to three beats, and it can stop at any of them.
   * The beats come from the real roll, so "almost" really means almost. Faking that would be a slot machine's trick.
   */
  private async deliver(kind: VowKind, beats: number, accepted: boolean, verdict: () => Promise<void>): Promise<void> {
    const { ally, wild } = this.sprites;
    const top = wild.y - wild.displayHeight * 0.9;
    const vow = this.add.image(ally.x, ally.y - ally.displayHeight / 2, texture.prop(VOW_ART[kind])).setScale(this.pixel);
    this.tweens.add({ targets: vow, angle: 360, duration: 420 });
    await this.tween({ targets: vow, x: wild.x, y: top, duration: 420, ease: 'Quad.out' });
    for (let beat = 0; beat < beats; beat++) {
      await this.wait(330);
      this.cameras.main.shake(60, 0.002);
      await this.tween({ targets: vow, y: top + 9, duration: 90, yoyo: true });
      await this.tween({ targets: wild, angle: beat % 2 ? 5 : -5, duration: 90, yoyo: true });
    }
    await this.wait(380);
    if (accepted) {
      this.tweens.add({ targets: vow, y: wild.y - wild.displayHeight / 2, scale: 0, duration: 240 });
      await this.tween({ targets: wild, y: '-=26', duration: 150, yoyo: true, repeat: 1, ease: 'Quad.out' });
    } else {
      await this.tween({ targets: vow, x: ally.x + ally.displayWidth, y: ally.y, angle: -200, alpha: 0, duration: 380, ease: 'Quad.in' });
    }
    vow.destroy();
    await verdict();
  }

  /** A strip of comic across the screen, just before something big. It is over in under a second, so it never gets in the way. */
  private async closeUp(side: Side): Promise<void> {
    if (calm()) return;
    const { width, height } = this.scale;
    const tall = Math.round(Math.max(100, Math.min(height * (width > height ? 0.32 : 0.2), 320)));
    if (this.textures.exists('closeUp')) this.textures.remove('closeUp');
    this.textures.addCanvas('closeUp', cutIn(this.speciesOf(side), side === 'ally', width, tall));
    const from = side === 'ally' ? -width : width;
    const strip = this.add.image(width / 2 + from, height * 0.32, 'closeUp');
    await this.tween({ targets: strip, x: width / 2, duration: 130, ease: 'Quad.out' });
    this.cameras.main.shake(120, 0.003);
    await this.tween({ targets: strip, x: width / 2 - from * 0.03, duration: 480 });
    await this.tween({ targets: strip, x: width / 2 - from, duration: 130, ease: 'Quad.in' });
    strip.destroy();
  }

  /**
   * "Juice": a flash, a shove, a shake and a very short freeze. No rule changes, but without it a hit is just a number.
   * Stronger hits get more of it, so you can feel the element triangle before you read about it.
   */
  private async impact(sprite: Phaser.GameObjects.Image, strength: number): Promise<void> {
    sprite.setTintMode(Phaser.TintModes.FILL).setTint(0xffffff);
    if (!calm()) this.cameras.main.shake(130 * strength, 0.004 * strength * strength);
    await this.wait(70 * strength);
    sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    await this.tween({ targets: sprite, x: '+=7', duration: 45, yoyo: true, repeat: 2 });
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
    const { width, height } = this.scale;
    // The menu covers the bottom of the screen, and takes more rows on a phone. The fight happens above it.
    const flat = isFlat(width, height);
    const stage = height - (width <= 560 ? 395 : flat ? 205 : 285);
    this.pixel = Math.max(2, Math.round(Math.min(width, height) / 250));
    // The portraits have smaller pixels than the scenery behind them. That is what makes them stand out from it.
    const size = Math.max(1, Math.min(3, Math.floor(stage / 200), Math.floor(width / 360)));
    // On a wide screen the two stand closer together, because their cards are next to them and not above and below.
    const wide = width > 560;
    /** Nobody stands with an ear outside the picture. A bird with a wide tail moves over, a tall rabbit moves down. */
    const fit = (side: Side, x: number, y: number) => {
      const { displayOriginY, width: picture } = this.sprites[side];
      const half = Math.min(width / 2, (picture / 2 - PAD * DETAIL) * size + 4);
      const feet = Math.min(stage * 0.94, Math.max(stage * y, displayOriginY * size));
      return { x: Math.max(half, Math.min(width - half, width * x)) / width, y: feet / height };
    };
    const spots = {
      wild: fit('wild', wide ? 0.64 : 0.74, flat ? 0.88 : 0.64),
      ally: { ...fit('ally', wide ? 0.36 : 0.26, 0), y: (stage * 0.97) / height },
    };
    this.drawBackdrop(width, height, spots.wild, spots.ally);
    for (const side of SIDES) {
      const spot = spots[side];
      const x = Math.round(width * spot.x);
      const y = Math.round(height * spot.y);
      this.sprites[side].setPosition(x, y).setScale(size).setAlpha(1).setAngle(0);
      this.shadows[side].setPosition(x, y).setScale(this.pixel).setAlpha(1);
    }
  }

  /**
   * Always sunset, whatever the clock says: dark ground and a burning sky make the light around the two of them the brightest thing
   * in the picture. Pim's ballad does the same, and for the same reason.
   */
  private drawBackdrop(width: number, height: number, ...spots: { x: number; y: number }[]): void {
    const w = Math.ceil(width / this.pixel);
    const h = Math.ceil(height / this.pixel);
    const horizon = Math.round(h * 0.26);
    const night = this.darkness > 0;
    const hill = (x: number, seed: number, size: number) => Math.sin(x / (17 + seed * 5) + seed * 2) * size + Math.sin(x / 7 + seed) * size * 0.25;
    const sky = night ? ['#0c0f22', '#11142c', '#181a38', '#212245', '#2b2a50'] : ['#1a1733', '#33224c', '#5c2f58', '#9c4452', '#dd7046', '#f6a659'];
    const sun = { x: w * 0.5, y: horizon - 1, r: h * 0.085 };
    // Long thin clouds, lit from below. A wide screen gets more of them, not bigger ones.
    const clouds = Array.from({ length: Math.ceil(w / 60) }, (_, i) => ({ x: (i + 0.1 + hash(i, 1) * 0.8) * 60, y: horizon * (0.12 + hash(i, 2) * 0.6), long: 16 + hash(i, 3) * 26, tall: 1.6 + hash(i, 4) * 2.2 }));
    const cloudAt = (x: number, y: number) => {
      for (const { x: cx, y: cy, long, tall } of clouds) {
        const d = ((x - cx) / long) ** 2 + ((y - cy + Math.sin(x / 5) * 0.8) / tall) ** 2;
        if (d < 1) return y > cy + tall * 0.2 ? (night ? '#343358' : '#e0815a') : night ? '#1c1d3a' : '#432b50';
      }
      return undefined;
    };
    const skyAt = (x: number, y: number) => {
      const band = (y / horizon) * (sky.length - 1) + (hash(x, y, 6) - 0.5) * 0.7;
      const glare = Math.hypot(x - sun.x, y - sun.y) / sun.r;
      if (!night && glare < 1) return glare < 0.86 ? '#fff0b8' : '#ffd27a';
      if (night && hash(x, y, 8) > 0.993) return '#fdf3d0';
      return cloudAt(x, y) ?? sky[Math.max(0, Math.min(sky.length - 1, Math.round(band)))]!;
    };
    const [far, near, ground, dark, tip, floor, rim] = night
      ? ['#1c2038', '#141829', '#1b2a30', '#152227', '#2a3d3e', '#6b5a4a', '#46413f']
      : ['#4a2c4c', '#2a2138', '#33473b', '#28392f', '#4c6448', '#8f6c50', '#5d4c42'];
    const canvas = paint(w, h, (x, y) => {
      if (y < horizon + hill(x, 1, 5) - 5) return skyAt(x, y);
      if (y < horizon + hill(x, 2, 3)) return far;
      if (y < horizon + 5 + hill(x, 3, 2)) return near;
      const spot = Math.min(...spots.map((at) => ((x - at.x * w) / (w * 0.21)) ** 2 + ((y - at.y * h) / (h * 0.06)) ** 2));
      if (spot < 1) return spot > 0.84 || hash(x, y) > 0.94 ? rim : floor;
      const n = hash(x, y, 4);
      return n > 0.955 ? tip : n < 0.07 ? dark : ground;
    });
    if (this.textures.exists('backdrop')) this.textures.remove('backdrop');
    this.textures.addCanvas('backdrop', canvas);
    this.backdrop.setTexture('backdrop').setScale(this.pixel);
  }
}

const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A phone held sideways. There is a rule in ui.css for the same case. */
const isFlat = (width: number, height: number): boolean => height <= 500 && width > 560;
