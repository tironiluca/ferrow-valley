import Phaser from 'phaser';
import { hash, paint } from '../art/tiles.ts';
import { texture } from '../art/textures.ts';
import { activeOf, canDo, isOver, MAX_SPEND, startBattle, step, type BattleAction, type BattleEvent, type BattleSetup, type BattleState, type Side } from '../core/battle.ts';
import { effectiveness, movesOf, respect } from '../core/formulas.ts';
import { pick } from '../core/rng.ts';
import { relativeOf } from '../core/team.ts';
import type { Creature, LetterKind, Want } from '../core/types.ts';
import { LETTERS, OFFERS, SPECIES } from '../data/creatures.ts';
import type { LetterTray, Purse, Ui } from '../ui/ui.ts';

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
  private explainBoost = false;
  private sprites!: Record<Side, Phaser.GameObjects.Image>;
  private shadows!: Record<Side, Phaser.GameObjects.Image>;
  private backdrop!: Phaser.GameObjects.Image;

  constructor(ui: Ui) {
    super('battle');
    this.ui = ui;
  }

  create(data: { party: Creature[]; wild: Creature; setup: BattleSetup; explainBoost: boolean }): void {
    this.explainBoost = data.explainBoost;
    this.state = startBattle(data.party, data.wild, data.setup);
    this.tell = pick(OFFERS[data.wild.want].tells, Math.random);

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
    this.ui.showPlate('ally', activeOf(this.state));
    void this.run();
  }

  private async run(): Promise<void> {
    const wild = SPECIES[this.state.wild.species];
    if (wild.legendary) {
      this.cameras.main.shake(500, 0.004);
      await this.ui.announce('The grass goes quiet. Something very large and very white looks down at you.');
      await this.ui.announce(`It’s the ${wild.name}. She has a ballot box, and she is guarding it.`);
    } else {
      await this.ui.announce(`A wild ${wild.name} steps out to see what you’re made of.`);
    }
    while (!isOver(this.state)) {
      const { state, events } = step(this.state, await this.askAction(), Math.random);
      for (const event of events) await this.play(event, state);
      this.state = state;
      // Teach a mechanic when it first becomes useful, not in a wall of text at the start.
      if (this.explainBoost && state.phase === 'choose' && state.stamps >= 2) {
        this.explainBoost = false;
        await this.ui.say('', ['You gain a stamp every turn. Press Boost to put up to three on one action.', 'Boosted moves hit harder and miss less. Boosted offers are more convincing.']);
      }
    }
    if (this.state.phase === 'lost') await this.ui.announce('Nobody left standing. You sit down in the grass for a moment.');
    this.ui.hideBattle();
    this.scene.stop();
    this.scene.wake('overworld', this.state);
  }

  // ---------------------------------------------------------------- choosing

  private async askAction(): Promise<BattleAction> {
    if (this.state.phase === 'mustSwitch') return (await this.askSwitch('Who goes next?', false))!;
    const purse: Purse = { held: this.state.stamps, spend: 0 };
    for (;;) {
      const choice = await this.ui.choose<BattleAction | 'offer' | 'switch'>(this.tell, this.mainMenu(), { purse });
      const action = choice === 'offer' ? await this.askOffer(purse) : choice === 'switch' ? await this.askSwitch('Send in who?', true) : choice;
      if (!action) continue;
      return action.type === 'move' || action.type === 'offer' ? { ...action, stamps: purse.spend } : action;
    }
  }

  private mainMenu() {
    const { state } = this;
    const target = SPECIES[state.wild.species].element;
    const relative = relativeOf(state.wild.species, state.known);
    const canOffer = this.letterKinds().length > 0 && !relative;
    const mood = respect(state.wild) > 0.65 ? 'It is listening' : respect(state.wild) > 0.3 ? 'It is curious' : 'It is not impressed yet';
    return [
      ...movesOf(activeOf(state)).map((move, index) => {
        const factor = move.power > 0 ? effectiveness(move.element, target) : 1;
        const note = [factor > 1 ? 'strong here' : factor < 1 ? 'weak here' : '', move.note].filter(Boolean).join(', ');
        return {
          label: move.name,
          detail: note || move.element,
          element: move.element,
          noStamps: !canDo({ ...state, stamps: MAX_SPEND }, { type: 'move', index, stamps: 1 }),
          value: { type: 'move', index } as const,
        };
      }),
      {
        label: 'Make an offer',
        detail: canOffer ? mood : relative ? `You already work with a ${SPECIES[relative].name}` : 'No letters. Write more at your desk',
        disabled: !canOffer,
        value: 'offer' as const,
      },
      {
        label: 'Switch',
        detail: 'Costs a turn',
        disabled: !state.party.some((_, index) => canDo(state, { type: 'switch', index })),
        value: 'switch' as const,
      },
      { label: 'Walk away', detail: 'No hard feelings', value: { type: 'run' } as const },
    ];
  }

  private letterKinds(): LetterKind[] {
    return (Object.keys(LETTERS) as LetterKind[]).filter((kind) => this.state.letters[kind] > 0);
  }

  private async askOffer(purse: Purse): Promise<BattleAction | undefined> {
    const letters: LetterTray = { held: this.state.letters, use: this.letterKinds()[0]! };
    const offers = Object.entries(OFFERS) as [Want, (typeof OFFERS)[Want]][];
    const action = await this.ui.choose<BattleAction | undefined>(`${this.tell} What do you write?`, [
      ...offers.map(([offer, { label, detail }]) => ({ label, detail, value: { type: 'offer', offer } as const })),
      { label: 'Back', value: undefined },
    ], { purse, letters });
    return action?.type === 'offer' ? { ...action, letter: letters.use } : action;
  }

  private askSwitch(prompt: string, canCancel: boolean): Promise<BattleAction | undefined> {
    return this.ui.choose<BattleAction | undefined>(prompt, [
      ...this.state.party.map((creature, index) => ({
        label: `${SPECIES[creature.species].name}, Lv ${creature.level}`,
        detail: creature.hp > 0 ? `${SPECIES[creature.species].element}, ${creature.hp} HP` : 'Needs the kettle',
        element: SPECIES[creature.species].element,
        disabled: !canDo(this.state, { type: 'switch', index }),
        value: { type: 'switch', index } as const,
      })),
      ...(canCancel ? [{ label: 'Back', value: undefined }] : []),
    ]);
  }

  // ---------------------------------------------------------------- acting it out

  /** `next` is the state after the whole turn. HP on the way there comes from the events. */
  private async play(event: BattleEvent, next: BattleState): Promise<void> {
    const wildName = SPECIES[next.wild.species].name;
    const nameOf = (side: Side) => (side === 'wild' ? `The ${wildName}` : SPECIES[activeOf(next).species].name);

    switch (event.type) {
      case 'attack': {
        await this.ui.announce(`${nameOf(event.side)} uses ${event.move.name}${'!'.repeat(event.stamps) || '.'}`);
        if (event.move.power === 0) return;
        const sprite = this.sprites[event.side];
        await this.tween({ targets: sprite, x: sprite.x + (event.side === 'ally' ? 34 : -34), duration: 90, yoyo: true, ease: 'Quad.in' });
        return;
      }
      case 'miss':
        return this.ui.announce('It misses.');
      case 'hit':
        this.ui.setHp(event.target, event.hp);
        await this.impact(this.sprites[event.target], event.effectiveness);
        if (event.effectiveness > 1) await this.ui.announce('That really worked.');
        if (event.effectiveness < 1) await this.ui.announce('That barely did anything.');
        return;
      case 'heal':
        this.ui.setHp(event.side, event.hp);
        await this.tween({ targets: this.sprites[event.side], y: '-=10', duration: 140, yoyo: true, repeat: 1 });
        return this.ui.announce(`${nameOf(event.side)} looks better already.`);
      case 'stamps':
        return this.ui.announce(`Everything in order. ${event.amount} more stamps.`);
      case 'jinx':
        return this.ui.announce(`${nameOf(event.target)} is soaked. Its next hit will go badly.`);
      case 'faint':
        await this.tween({ targets: [this.sprites[event.side], this.shadows[event.side]], alpha: 0, scaleY: 0, duration: 320 });
        return this.ui.announce(event.side === 'wild' ? `${nameOf('wild')} has had enough and wanders off.` : `${nameOf('ally')} needs a rest.`);
      case 'switchIn': {
        const creature = this.state.party[event.index]!;
        this.sprites.ally.setTexture(texture.creature(creature.species));
        this.layout();
        this.ui.showPlate('ally', creature);
        return this.ui.announce(`${SPECIES[creature.species].name}, you’re up.`);
      }
      case 'offer': {
        await this.ui.announce(`You write: ${OFFERS[event.offer].label.toLowerCase()}. ${LETTERS[event.letter].name}, handed over with care.`);
        return this.deliver(event.letter, event.beats, event.accepted, async () => {
          if (event.accepted) return this.ui.announce(`The ${wildName} folds it and puts it away. It’s part of the team!`);
          return this.ui.announce(event.fits ? 'Return to sender. Tempting, but you haven’t earned it yet.' : 'Return to sender. That isn’t what it’s after.');
        });
      }
      case 'found':
        return this.ui.announce(`It leaves something in the grass: one ${LETTERS[event.letter].name.toLowerCase()}.`);
      case 'xp':
        if (event.index === next.active) this.ui.showPlate('ally', event.creature);
        if (event.levels > 0) await this.ui.announce(`${SPECIES[event.creature.species].name} is now level ${event.creature.level}!`);
        for (const move of event.learned) await this.ui.announce(`${SPECIES[event.creature.species].name} learned ${move.name}!`);
        return;
      case 'fled':
        return this.ui.announce('You tip your cap and walk away.');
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
    const stage = height - (width < 560 ? 395 : 285);
    const scale = Math.max(4, Math.round(Math.min(width / 88, height / 88)));
    const spots = { wild: { x: 0.74, y: (stage * 0.62) / height, scale }, ally: { x: 0.26, y: (stage * 0.96) / height, scale: scale + 1 } };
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
    const canvas = paint(w, h, (x, y) => {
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
    });
    if (this.textures.exists('backdrop')) this.textures.remove('backdrop');
    this.textures.addCanvas('backdrop', canvas);
    this.backdrop.setTexture('backdrop').setScale(PIXEL);
  }
}
