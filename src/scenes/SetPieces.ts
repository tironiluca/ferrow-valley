import Phaser from 'phaser';
import { look, PAINTED, texture, type Face } from '../art/textures.ts';
import { ART } from '../art/voxels.ts';
import { createCreature } from '../core/formulas.ts';
import { seasoned } from '../core/practice.ts';
import { rollGifts } from '../core/gifts.ts';
import { placesIn } from '../core/team.ts';
import type { SpeciesId, Want } from '../core/types.ts';
import { WANTS } from '../core/types.ts';
import type { Cell, Direction } from '../core/world.ts';
import type { Prize } from '../data/challengers.ts';
import { HEADS } from '../data/descent.ts';
import { examine } from '../data/finds.ts';
import { SAFE_SPOT, START } from '../data/map.ts';
import { solved, type BeastId } from '../data/legends.ts';
import { riddleOf } from '../data/riddles.ts';
import { ADDRESSEES, isAddressee, PLEAS, THANKS, unanswered, type Flag } from '../data/story.ts';
import { pleaTo, type Outcome, type Talk } from '../data/talks.ts';
import { NPCS, type NpcId } from '../data/whereabouts.ts';
import { goTo, meet, see, type Session } from '../state.ts';
import { t } from '../text/index.ts';
import type { Ui } from '../ui/ui.ts';
import { calm } from './screen.ts';

/*
 * The few moments that happen only once. Everything else in this game is made of rules, and these are made of timing,
 * so they are written down one after the other, the way you would tell them.
 */

export interface Stage {
  session: Session;
  play(talk: Talk): Promise<Outcome | undefined>;
  raise(flag: Flag): void;
  /** Draws whatever has changed, if anything has. */
  redraw(): void;
  buildWorld(cat?: Cell): void;
  wait(ms: number): Promise<void>;
  walkCat(...directions: Direction[]): Promise<void>;
  hideCat(): void;
  healParty(): void;
  partsOf(prize: Prize): string[];
  showEvolution(from: SpeciesId, into: SpeciesId): Promise<void>;
  /** One night, from sunset to the last stone. */
  holdTheWall(): Promise<void>;
  faceOf(npc: NpcId): Face | undefined;
  spriteOf(npc: NpcId): Phaser.GameObjects.Sprite | undefined;
  /** Where the cat is standing, on the picture. */
  catSpot(): Cell;
}

/** Whoever turns up with a suitcase is about as far as you would expect. */
const DOORSTEP = { species: 'thatchling', from: 8, to: 11 } as const;

export class SetPieces {
  private readonly stage: Stage & Phaser.Scene;
  private readonly ui: Ui;

  constructor(stage: Stage & Phaser.Scene, ui: Ui) {
    this.stage = stage;
    this.ui = ui;
  }

  // -------------------------------------------------------------- chapter four

  /** You came back up the stairs. There is no way to say the right thing, so there is no wrong button either. */
  async catLeaves(): Promise<void> {
    const { leaving, chapterFourEnd } = t().later;
    const { session } = this.stage;
    await this.ui.say('', leaving.waits);
    const said = await this.ui.choose(leaving.begin, [leaving.why, leaving.quiet].map((option) => ({ ...option, value: option })));
    await this.ui.say('', said.lines);
    await this.ui.say('', leaving.bag);
    // Straight across the rug. It has gone the long way round since the first morning.
    await this.stage.walkCat('left', 'down', 'left');
    await this.stage.wait(700);
    const cat = [...session.party, ...session.lodge].find((c) => c.species === 'lancelynx');
    session.party = session.party.filter((c) => c !== cat);
    session.lodge = session.lodge.filter((c) => c !== cat);
    session.away = cat ?? null;
    // The shield stays where it was put down.
    this.stage.raise('catLeft');
    this.putShield();
    await this.stage.walkCat('down', 'down');
    this.stage.hideCat();
    await this.stage.wait(900);
    this.stage.redraw();
    await this.ui.say('', leaving.gone);
    await this.somebodyComes(cat?.level ?? DOORSTEP.from);
    this.stage.healParty();
    await this.ui.card(chapterFourEnd.title, chapterFourEnd.lines, chapterFourEnd.button);
  }

  /** Until the room is drawn again, with the shield in it. */
  private putShield(): void {
    const { x, y } = this.stage.catSpot();
    const shield = this.stage.add.image(x, y + 5, look.prop(this.stage, 'shield')).setOrigin(0.5, 1).setScale(1 / ART).setDepth(y - 1);
    this.stage.events.once('drawn', () => shield.destroy());
  }

  /** Nobody has to walk out of here alone. Not because you are the Hero: because you asked, once. */
  private async somebodyComes(level: number): Promise<void> {
    const { leaving } = t().later;
    const { session } = this.stage;
    if (session.party.length > 0) return;
    const [best] = [...session.lodge].sort((a, b) => b.level - a.level);
    if (best) {
      session.lodge = session.lodge.filter((c) => c !== best);
      session.party = [best];
      return this.ui.say('', [leaving.stepsUp(best.species)]);
    }
    const at = Math.max(DOORSTEP.from, Math.min(DOORSTEP.to, level));
    session.party = [seasoned(createCreature(DOORSTEP.species, at, 'company', rollGifts(Math.random)), Math.random)];
    meet(session, DOORSTEP.species);
    await this.ui.say('', leaving.doorstep);
  }

  // -------------------------------------------------------------- chapter five

  /** Nobody translates any more, so somebody shows you. You were able to read this all along. */
  async plea(npc: NpcId): Promise<void> {
    if (!isAddressee(npc) || npc === 'adela') return;
    const { pleas } = t().later;
    const { session } = this.stage;
    const reader = session.party[0]!.species;
    const first = unanswered(session).length === ADDRESSEES.length;
    const plea = pleaTo(npc);
    await this.ui.say('', [pleas.unfold, first ? pleas.firstReader(reader) : pleas.reader(reader)]);
    let prompt = pleas.ask;
    for (;;) {
      await this.ui.say('', plea.acts);
      const reading = await this.ui.choose(prompt, plea.readings.map((option) => ({ label: option.label, value: option })), { list: true });
      if (!reading.lines) break;
      await this.ui.say('', reading.lines);
      prompt = pleas.askAgain;
    }
    await this.ui.say('', [pleas.yes(reader), ...(first ? [pleas.first] : [])]);
    await this.ui.paper(plea.paper);
    const name = NPCS[npc].name;
    const face = this.stage.faceOf(npc);
    await this.ui.say(name, plea.after, face);
    const flag = PLEAS[npc];
    if (npc === 'tobin') await this.numberFour(name, flag);
    else this.stage.raise(flag);
    this.stage.redraw();
    await this.ui.say('', [pleas.thanks(this.stage.partsOf(THANKS[flag]!).join(', '))]);
  }

  /** One question after the other. Whoever gets one wrong begins again: it has forgotten what the others were. */
  async riddle(id: BeastId): Promise<boolean> {
    const { hint, beasts } = t().legends;
    const { items } = this.stage.session;
    for (const { prompt, options } of riddleOf(id, items)) {
      const answer = await this.ui.choose(prompt, options.map((option) => ({ label: option.label, ...(option.detail && { detail: option.detail }), value: option })), { list: true });
      await this.ui.say('', answer.lines);
      if (answer.costs) items[answer.costs]--;
      if (answer.right) continue;
      await this.ui.say('', [...beasts[id].wrong, ...(this.hinted ? [] : [hint])]);
      this.hinted = true;
      return false;
    }
    this.stage.raise(solved(id));
    await this.ui.say('', beasts[id].solved);
    return true;
  }
  /** Once per visit is enough. Whoever doesn't read, doesn't read. */
  private hinted = false;

  /** It should have grown up levels ago. It was only waiting until it didn't have to stand in a row any more. */
  private async numberFour(name: string, flag: Flag): Promise<void> {
    await this.stage.showEvolution('thatchling', 'gableback');
    see(this.stage.session, 'gableback');
    this.stage.raise(flag);
    this.stage.redraw();
    await this.ui.say(name, t().later.pleas.tobin.grown, this.stage.faceOf('tobin'));
  }

  // -------------------------------------------------------------- chapter six

  async night(): Promise<void> {
    const { chapterSixEnd, spring } = t().later;
    const { session, cameras } = this.stage;
    await this.stage.holdTheWall();
    cameras.main.fadeOut(900, 35, 38, 58);
    await this.stage.wait(950);
    await this.ui.card(chapterSixEnd.title, chapterSixEnd.lines, chapterSixEnd.button);
    this.stage.raise('damMended');
    this.stage.healParty();
    // Where it all started. This time you know why the drawer is open.
    goTo(session, START.map, START.cell);
    session.rest = { map: 'village', cell: { ...SAFE_SPOT } };
    await this.ui.card(spring.title, spring.lines, spring.button);
    this.stage.buildWorld();
    cameras.main.fadeIn(700, 35, 38, 58);
    await this.stage.wait(700);
  }

  // -------------------------------------------------------------- the second drawer

  /** You have done this a hundred times. It is the first time that it is about the one who was there all along. */
  async catWakes(): Promise<void> {
    const { ending } = t().later;
    await this.ui.paper({ mark: 'call', lines: ending.call, button: ending.foldCall });
    await this.ui.say('', ending.chosen);
    const light = this.shadowOf('lancelynx');
    await this.ui.say('', ending.glows);
    await light?.grow();
    await this.ui.say('', ending.shadow.slice(0, 2));
    await light?.fade();
    await this.ui.say('', ending.shadow.slice(2));
    this.stage.raise('catAsked');
    this.stage.redraw();
    await this.stage.wait(500);
    const desk = examine('guild', { x: 7, y: 4 }, this.stage.session);
    if (desk) await this.stage.play(desk);
  }

  /** What it could have been. Every other creature in this game takes that offer. */
  private shadowOf(npc: NpcId) {
    const sprite = this.stage.spriteOf(npc);
    if (!sprite) return undefined;
    const { stage } = this;
    const { x, y, depth } = sprite;
    const glow = stage.add.image(x, y - 8, texture.glow).setTint(0xffd75a).setDepth(depth + 1).setAlpha(0).setScale(0.6);
    const shadow = stage.add.image(x, y, look.creature(stage, 'lancelynx')).setOrigin(0.5, sprite.originY).setScale(PAINTED.scale).setTint(0x141a2e).setTintMode(Phaser.TintModes.FILL).setAlpha(0).setDepth(depth - 0.5);
    const tween = (config: Omit<Phaser.Types.Tweens.TweenBuilderConfig, 'onComplete'>) => new Promise<void>((done) => stage.tweens.add({ ...config, onComplete: () => done() }));
    const duration = calm() ? 10 : 2400;
    void tween({ targets: glow, alpha: 0.75, duration: 900 });
    return {
      grow: () => tween({ targets: shadow, scale: PAINTED.scale * 6, alpha: 0.6, duration, ease: 'Sine.inOut' }),
      fade: async () => {
        await tween({ targets: [shadow, glow], alpha: 0, duration: 900 });
        shadow.destroy();
        glow.destroy();
      },
    };
  }

  /** The game never tells you what it says. You know the handwriting. */
  async letter(): Promise<void> {
    const { ending } = t().later;
    const { session } = this.stage;
    await this.ui.paper({ mark: 'letter', lines: [ending.lastWord], button: ending.foldLetter });
    if (session.flags.letterOpened) return;
    await this.ui.say('', ending.read);
    this.stage.raise('letterOpened');
    await this.ui.credits(session.met);
  }

  /** You can ask as often as you like, and that is why it is allowed to say no. */
  async catJoins(): Promise<void> {
    const { ending } = t().later;
    const { session } = this.stage;
    if (!session.away) return;
    if (session.party.length >= placesIn(session.flags)) return this.ui.say('', ending.noPlace);
    if (Math.random() < 0.3) return this.ui.say('', ending.staysIn);
    session.party = [...session.party, session.away];
    session.away = null;
    this.stage.buildWorld(START.cat);
    await this.ui.say('', ending.comes);
  }

  // -------------------------------------------------------------- chapter seven

  /** Every vow that you have made this year was one of these three. This one is made to somebody who wants all of them at once. */
  async heads(): Promise<void> {
    const { heads, wrong, opens } = t().below.gate;
    for (let i = 0; i < HEADS.length; i++) {
      const vow = await this.ui.choose<Want>(heads[i]!.prompt, WANTS.map((want) => ({ label: t().offers[want].label, value: want })));
      if (vow === HEADS[i]) await this.ui.say('', heads[i]!.right);
      else {
        await this.ui.say('', wrong);
        i = -1;
      }
    }
    await this.ui.say('', opens.slice(0, 1));
    this.stage.raise('threeHeads');
    this.stage.redraw();
    await this.ui.say('', opens.slice(1));
  }
}
