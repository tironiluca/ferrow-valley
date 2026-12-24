import Phaser from 'phaser';
import { hash, paint } from '../art/tiles.ts';
import { texture } from '../art/textures.ts';
import { activeOf, canDo, isOver, MAX_SPEND, startBattle, step, type BattleAction, type BattleEvent, type BattleSetup, type BattleState, type Side } from '../core/battle.ts';
import { effectiveness, movesOf, respect } from '../core/formulas.ts';
import { pick } from '../core/rng.ts';
import { relativeOf } from '../core/team.ts';
import type { Creature, LetterKind, SpeciesId, Want } from '../core/types.ts';
import { LETTERS, SPECIES } from '../data/creatures.ts';
import { t } from '../text/index.ts';
import type { LetterTray, Purse, Ui } from '../ui/ui.ts';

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
type Lesson = 'boost' | 'saving';

const PIXEL = 4;
const LETTER_ART = { plain: 'letterPlain', express: 'letterExpress', gold: 'letterGold' } as const;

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
  private shadows!: Record<Side, Phaser.GameObjects.Image>;
  private backdrop!: Phaser.GameObjects.Image;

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
    const shadow = () => this.add.image(0, 0, texture.shadow);
    this.shadows = { wild: shadow(), ally: shadow() };
    const sprite = (creature: Creature) => this.add.image(0, 0, texture.creature(creature.species)).setOrigin(0.5, 1);
    this.sprites = { wild: sprite(this.state.wild), ally: sprite(activeOf(this.state)) };
    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));

    this.cameras.main.fadeIn(220, 35, 38, 58);
    this.ui.showPlate('wild', this.state.wild);
    if (this.state.foe !== 'calm') this.ui.showFoeStamps(this.state.foeStamps);
    this.ui.showPlate('ally', activeOf(this.state));
    void this.run();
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
    while (!isOver(this.state)) {
      const { state, events } = step(this.state, await this.askAction(), Math.random);
      for (const event of events) await this.play(event, state);
      this.state = state;
      // Teach a mechanic when it first becomes useful, not in a wall of text at the start.
      if (state.phase === 'choose' && state.stamps >= 2) await this.teach('boost', t().battle.boostLesson);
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

  /** How it behaves gives away what it wants. Contracted creatures give nothing away. */
  private newTell(): string {
    const { wild, foe } = this.state;
    return pick(foe === 'contract' ? t().battle.contractTells : t().offers[wild.want].tells, Math.random);
  }

  // ---------------------------------------------------------------- choosing

  private async askAction(): Promise<BattleAction> {
    if (this.state.phase === 'mustSwitch') return (await this.askSwitch(t().battle.whoNext, false))!;
    const purse: Purse = { held: this.state.stamps, spend: 0 };
    for (;;) {
      const choice = await this.ui.choose<BattleAction | 'offer' | 'switch'>(this.tell, this.mainMenu(), { purse });
      const action = choice === 'offer' ? await this.askOffer(purse) : choice === 'switch' ? await this.askSwitch(t().battle.sendWho, true) : choice;
      if (!action) continue;
      return action.type === 'move' || action.type === 'offer' ? { ...action, stamps: purse.spend } : action;
    }
  }

  private mainMenu() {
    const { state } = this;
    const text = t().battle;
    const target = SPECIES[state.wild.species].element;
    const relative = relativeOf(state.wild.species, state.known);
    const underContract = state.foe === 'contract';
    const canOffer = this.letterKinds().length > 0 && !relative && !underContract;
    const mood = respect(state.wild) > 0.65 ? text.mood.listening : respect(state.wild) > 0.3 ? text.mood.curious : text.mood.unmoved;
    return [
      ...movesOf(activeOf(state)).map((move, index) => {
        const factor = move.power > 0 ? effectiveness(move.element, target) : 1;
        const { name, note } = t().moves[move.id];
        const hints = [factor > 1 ? text.strongHere : factor < 1 ? text.weakHere : '', note].filter(Boolean).join(', ');
        return {
          label: name,
          detail: hints || t().elements[move.element],
          element: move.element,
          noStamps: !canDo({ ...state, stamps: MAX_SPEND }, { type: 'move', index, stamps: 1 }),
          value: { type: 'move', index } as const,
        };
      }),
      {
        label: text.offer,
        detail: canOffer ? mood : underContract ? text.underContract : relative ? text.known(relative) : text.noLetters,
        disabled: !canOffer,
        value: 'offer' as const,
      },
      {
        label: text.switch,
        detail: text.switchDetail,
        disabled: !state.party.some((_, index) => canDo(state, { type: 'switch', index })),
        value: 'switch' as const,
      },
      { label: text.leave, detail: text.leaveDetail, value: { type: 'run' } as const },
    ];
  }

  private letterKinds(): LetterKind[] {
    return (Object.keys(LETTERS) as LetterKind[]).filter((kind) => this.state.letters[kind] > 0);
  }

  private async askOffer(purse: Purse): Promise<BattleAction | undefined> {
    const letters: LetterTray = { held: this.state.letters, use: this.letterKinds()[0]! };
    const offers = Object.entries(t().offers) as [Want, { label: string; detail: string }][];
    const action = await this.ui.choose<BattleAction | undefined>(`${this.tell} ${t().battle.whatToWrite}`, [
      ...offers.map(([offer, { label, detail }]) => ({ label, detail, value: { type: 'offer', offer } as const })),
      { label: t().common.back, value: undefined },
    ], { purse, letters });
    return action?.type === 'offer' ? { ...action, letter: letters.use } : action;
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
      ...(canCancel ? [{ label: t().common.back, value: undefined }] : []),
    ]);
  }

  // ---------------------------------------------------------------- acting it out

  /** `next` is the state after the whole turn. HP on the way there comes from the events. */
  private async play(event: BattleEvent, next: BattleState): Promise<void> {
    const text = t().battle;
    const who = (side: Side) => (side === 'wild' ? text.who(this.foe, true) : text.who(activeOf(next).species, false));

    switch (event.type) {
      case 'attack': {
        await this.ui.announce(text.uses(who(event.side), event.move.id, event.stamps));
        if (event.move.power === 0) return;
        const sprite = this.sprites[event.side];
        await this.tween({ targets: sprite, x: sprite.x + (event.side === 'ally' ? 34 : -34), duration: 90, yoyo: true, ease: 'Quad.in' });
        return;
      }
      case 'miss':
        return this.ui.announce(text.misses);
      case 'hit':
        this.ui.setHp(event.target, event.hp);
        await this.impact(this.sprites[event.target], event.effectiveness);
        if (event.effectiveness > 1) await this.ui.announce(text.strong);
        if (event.effectiveness < 1) await this.ui.announce(text.weak);
        return;
      case 'heal':
        this.ui.setHp(event.side, event.hp);
        await this.tween({ targets: this.sprites[event.side], y: '-=10', duration: 140, yoyo: true, repeat: 1 });
        return this.ui.announce(text.heals(who(event.side)));
      case 'stamps':
        return this.ui.announce(text.gainsStamps(event.amount));
      case 'brace':
        await this.tween({ targets: this.sprites[event.side], scaleY: '*=0.85', duration: 110, yoyo: true });
        return this.ui.announce(text.digsIn(who(event.side)));
      case 'foeStamps':
        this.ui.showFoeStamps(event.held);
        if (event.held === MAX_SPEND && !isOver(next)) await this.ui.announce(text.savedUp);
        return;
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
        this.sprites.wild.setTexture(texture.creature(this.foe));
        this.layout();
        this.ui.showPlate('wild', event.creature);
        this.ui.showFoeStamps(0);
        return this.ui.announce(text.stepsForward(this.foe));
      case 'switchIn': {
        const creature = this.state.party[event.index]!;
        this.sprites.ally.setTexture(texture.creature(creature.species));
        this.layout();
        this.ui.showPlate('ally', creature);
        return this.ui.announce(text.switchIn(creature.species));
      }
      case 'offer': {
        await this.ui.announce(text.writes(event.offer, event.letter));
        return this.deliver(event.letter, event.beats, event.accepted, async () => {
          if (event.accepted) return this.ui.announce(text.accepts(who('wild')));
          return this.ui.announce(event.fits ? text.notYet : text.wrongOffer);
        });
      }
      case 'found':
        return this.ui.announce(text.finds(event.letter));
      case 'xp':
        if (event.index === next.active) this.ui.showPlate('ally', event.creature);
        if (event.levels > 0) await this.ui.announce(text.levelUp(event.creature.species, event.creature.level));
        for (const move of event.learned) await this.ui.announce(text.learns(event.creature.species, move.id));
        return;
      case 'fled':
        return this.ui.announce(text.fled);
    }
  }

  /**
   * The letter flies over, and the creature reads it line by line. Up to three beats, and it can stop at any of them.
   * The beats come from the real roll, so "almost" really means almost. Faking that would be a slot machine's trick.
   */
  private async deliver(kind: LetterKind, beats: number, accepted: boolean, verdict: () => Promise<void>): Promise<void> {
    const { ally, wild } = this.sprites;
    const top = wild.y - wild.displayHeight - 12;
    const letter = this.add.image(ally.x, ally.y - ally.displayHeight / 2, texture.prop(LETTER_ART[kind])).setScale(wild.scaleX * 0.75);
    this.tweens.add({ targets: letter, angle: 360, duration: 420 });
    await this.tween({ targets: letter, x: wild.x, y: top, duration: 420, ease: 'Quad.out' });
    for (let beat = 0; beat < beats; beat++) {
      await this.wait(330);
      this.cameras.main.shake(60, 0.002);
      await this.tween({ targets: letter, y: top + 9, duration: 90, yoyo: true });
      await this.tween({ targets: wild, angle: beat % 2 ? 5 : -5, duration: 90, yoyo: true });
    }
    await this.wait(380);
    if (accepted) {
      this.tweens.add({ targets: letter, y: wild.y - wild.displayHeight / 2, scale: 0, duration: 240 });
      await this.tween({ targets: wild, y: '-=26', duration: 150, yoyo: true, repeat: 1, ease: 'Quad.out' });
    } else {
      await this.tween({ targets: letter, x: ally.x + ally.displayWidth, y: ally.y, angle: -200, alpha: 0, duration: 380, ease: 'Quad.in' });
    }
    letter.destroy();
    await verdict();
  }

  /**
   * "Juice": a flash, a shove, a shake and a very short freeze. No rule changes, but without it a hit is just a number.
   * Stronger hits get more of it, so you can feel the element triangle before you read about it.
   */
  private async impact(sprite: Phaser.GameObjects.Image, strength: number): Promise<void> {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    sprite.setTintMode(Phaser.TintModes.FILL).setTint(0xffffff);
    if (!calm) this.cameras.main.shake(130 * strength, 0.004 * strength * strength);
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
    const scale = Math.max(4, Math.round(Math.min(width / 88, height / 88)));
    const spots = {
      wild: { x: flat ? 0.62 : 0.74, y: (stage * (flat ? 0.72 : 0.62)) / height, scale },
      ally: { x: flat ? 0.4 : 0.26, y: (stage * 0.96) / height, scale: scale + (flat ? 0 : 1) },
    };
    this.drawBackdrop(width, height, spots.wild, spots.ally);
    for (const side of ['wild', 'ally'] as const) {
      const spot = spots[side];
      const x = Math.round(width * spot.x);
      const y = Math.round(height * spot.y);
      this.sprites[side].setPosition(x, y).setScale(spot.scale).setAlpha(1).setAngle(0);
      this.shadows[side].setPosition(x, y).setScale(spot.scale * 1.2, spot.scale).setAlpha(1);
    }
  }

  private drawBackdrop(width: number, height: number, ...spots: { x: number; y: number }[]): void {
    const w = Math.ceil(width / PIXEL);
    const h = Math.ceil(height / PIXEL);
    const horizon = h * 0.26;
    const hill = (x: number, seed: number, size: number) => Math.sin(x / (17 + seed * 5) + seed * 2) * size + Math.sin(x / 7 + seed) * size * 0.25;
    const day = (x: number, y: number) => {
      if (y < horizon + hill(x, 1, 5) - 7) {
        const cloud = Math.sin(x / 13 + 1) + Math.sin(x / 5) * 0.4 + Math.sin(y / 2.5) * 0.9;
        return cloud > 1.75 ? '#f4fbf6' : y < horizon * 0.45 ? '#8fd0de' : '#aadfe2';
      }
      if (y < horizon + hill(x, 2, 3)) return '#6aa88e';
      if (y < horizon + 5 + hill(x, 3, 2)) return '#4f9163';
      for (const spot of spots) {
        const d = ((x - spot.x * w) / (w * 0.21)) ** 2 + ((y - spot.y * h) / (h * 0.065)) ** 2;
        if (d < 1) return d > 0.82 ? '#d2b07a' : hash(x, y) > 0.93 ? '#d2b07a' : '#e2c48d';
      }
      const n = hash(x, y, 4);
      return n > 0.95 ? '#92cb6c' : n < 0.06 ? '#62a14e' : (y - horizon) / h > 0.3 ? '#70b056' : '#7dbb5e';
    };
    // The same place after sunset: darker and bluer, except where the two of them stand.
    const night = (x: number, y: number) => {
      if (y < horizon - 9 && hash(x, y, 8) > 0.992) return '#fdf3d0';
      // Light falls on the ground, not on the sky.
      if (y < horizon + 5 + hill(x, 3, 2)) return tinted(day(x, y), 1 - this.darkness * 0.78);
      const near = Math.min(...spots.map((spot) => ((x - spot.x * w) / (w * 0.27)) ** 2 + ((y - spot.y * h) / (h * 0.13)) ** 2));
      const light = near < 0.75 ? 0.95 : near < 1 ? 0.7 : 1 - this.darkness * 0.78;
      return tinted(day(x, y), light);
    };
    const canvas = paint(w, h, this.darkness > 0 ? night : day);
    if (this.textures.exists('backdrop')) this.textures.remove('backdrop');
    this.textures.addCanvas('backdrop', canvas);
    this.backdrop.setTexture('backdrop').setScale(PIXEL);
  }
}

/** A phone held sideways. There is a rule in ui.css for the same case. */
const isFlat = (width: number, height: number): boolean => height <= 500 && width > 560;

/** Red fades before blue does. That is most of what makes a colour look like night. */
function tinted(hex: string, light: number): string {
  const channel = (i: number, share: number) => Math.round(parseInt(hex.slice(i, i + 2), 16) * share);
  return `rgb(${channel(1, light ** 1.5)}, ${channel(3, light ** 1.2)}, ${channel(5, light ** 0.75)})`;
}
