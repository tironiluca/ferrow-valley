import Phaser from 'phaser';
import { CHIMNEYS, type Building } from '../art/buildings.ts';
import type { Facing } from '../art/cast.ts';
import { hash } from '../art/colour.ts';
import { BUSHES } from '../art/figures.ts';
import { buildingAt, openSides, propAt, sizeOf, treeAt, tuftAt } from '../art/land.ts';
import type { Plane } from '../art/terrain.ts';
import { building, creatureFace, feetOf, forestFloor, ground, look, PAINTED, personFace, registerTextures, rock, texture, type Face } from '../art/textures.ts';
import { ART, T } from '../art/voxels.ts';
import type { BattleSetup, BattleState } from '../core/battle.ts';
import { rollEncounter, rollWild } from '../core/encounter.ts';
import { createCreature, statsOf, seasoned } from '../core/formulas.ts';
import { rollGifts } from '../core/gifts.ts';
import type { Modifiers } from '../core/modifiers.ts';
import { PROJECTIONS, TILE, type Projection } from '../core/projection.ts';
import { pick } from '../core/rng.ts';
import { glowOf, PARTY_LIMIT, teamOf } from '../core/team.ts';
import type { Creature, ItemId, SpeciesId, VowKind, Want } from '../core/types.ts';
import { directionTo, findPath, followStep, neighbour, same, type Cell, type Direction } from '../core/world.ts';
import { DESK_VOWS, SPECIES } from '../data/creatures.ts';
import { KETTLE_TEA } from '../data/items.ts';
import { catCell, exitAt, habitatAt, isPitchDark, isWalkable, lampId, lampsOf, LEGENDARY, lightsOn, MAPS, sceneryAt, START, tileAt, type Exit, type MapId, type Tile } from '../data/map.ts';
import { modifiersOf } from '../data/skills.ts';
import { wearing } from '../data/smithy.ts';
import { dareOf, examine, isAround, NPCS, objective, speaker, talkTo, whereIs, type NpcId, type PersonNpc } from '../data/story.ts';
import { challenger, isChallenger, SOOTKIT, won, type ChallengerId, type Prize } from '../data/challengers.ts';
import { meet, newSession, saveSession, see, type Session } from '../state.ts';
import { t } from '../text/index.ts';
import type { Ui } from '../ui/ui.ts';
import { Cat, Person } from './Actors.ts';
import { Ambience } from './Ambience.ts';
import type { BattleData } from './BattleScene.ts';
import { Darkness } from './Darkness.ts';
import { Menus, type MenuHost } from './Menus.ts';
import type { EvolutionData } from './EvolutionScene.ts';
import { calm, pageSize } from './screen.ts';

const STEP_MS = 170;
/** Recruiting pays more than winning, because that is the behaviour this game is about. */
const SKILL_POINTS: Partial<Record<BattleState['phase'], number>> = { won: 1, recruited: 2 };
const WANTS: readonly Want[] = ['meal', 'rest', 'company'];
const GROUND_DEPTH = -10_000;
/** The "!" is a message to the player, so nothing covers it, not even the night. */
const MARKER_DEPTH = 2_000_000;

/** Pictures have more pixels than the map has units. */
const FINE = 1 / ART;

export class OverworldScene extends Phaser.Scene implements MenuHost {
  session: Session;
  private readonly ui: Ui;
  private readonly menus: Menus;

  private world: Phaser.GameObjects.GameObject[] = [];
  /** What you see past the edge of the map, if your screen is that wide. */
  private outside: Phaser.GameObjects.GameObject[] = [];
  /** Blades of grass by cell, so they can move when you walk into them. */
  private tufts = new Map<string, Phaser.GameObjects.Image[]>();
  private people = new Map<NpcId, Phaser.GameObjects.Sprite>();
  /** Those of them who are people, and look up when you come close. */
  private folk = new Map<PersonNpc, Person>();
  private talkingTo: NpcId | undefined;
  private wheel: Phaser.GameObjects.Image | undefined;
  private marker!: Phaser.GameObjects.Image;
  private player!: Phaser.GameObjects.Container;
  private hero!: Person;
  private darkness!: Darkness;
  private ambience!: Ambience;
  /** Lancelynx follows you. Not saved: after loading, it simply starts next to you. */
  private cat!: { sprite: Phaser.GameObjects.Container; actor: Cat; cell: Cell; moving: boolean };
  private keys!: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;

  private facing: Direction = 'down';
  private route: Direction[] = [];
  private moving = false;
  /** Which foot is next: 1 or -1. */
  private foot = 1;
  /** A key pressed halfway through a step. It runs when the step ends, so no press is ever lost. */
  private buffered: (() => void) | undefined;
  /** True while a dialogue or battle has control. */
  private busy = false;
  /** Whom you are fighting a duel with. */
  private rival: ChallengerId | undefined;
  /** Introductions you have already sat through. Not saved: after a night's sleep they are funny again. */
  private readonly heard = new Set<NpcId>();
  /** Falling water. The pictures stand still, and what is on them runs down. */
  private falls: Phaser.GameObjects.TileSprite[] = [];

  constructor(session: Session, ui: Ui) {
    super('overworld');
    this.session = session;
    this.ui = ui;
    this.menus = new Menus(this, ui);
  }

  private get projection(): Projection {
    return PROJECTIONS[this.session.view];
  }

  create(): void {
    registerTextures(this);
    const { UP, DOWN, LEFT, RIGHT, W, A, S, D } = Phaser.Input.Keyboard.KeyCodes;
    const keyboard = this.input.keyboard!;
    // Held keys are polled every frame. Single presses use events: a quick tap can begin and end between two frames.
    this.keys = keyboard.addKeys({ up: UP, down: DOWN, left: LEFT, right: RIGHT, w: W, a: A, s: S, d: D }) as OverworldScene['keys'];
    for (const key of ['SPACE', 'ENTER', 'E']) keyboard.on(`keydown-${key}`, () => this.whenFree(() => void this.interact()));
    keyboard.on('keydown-V', () => this.whenFree(() => this.toggleView()));
    keyboard.on('keydown-K', () => this.whenFree(() => void this.pause(() => this.menus.openSkills())));
    keyboard.on('keydown-T', () => this.whenFree(() => void this.pause(() => this.menus.openTeam())));
    keyboard.on('keydown-M', () => this.whenFree(() => void this.pause(() => this.menus.open())));

    this.ui.bindHud({
      onLead: (index) => this.setLead(index),
      onToggleView: () => this.whenFree(() => this.toggleView()),
      onMenu: () => this.whenFree(() => void this.pause(() => this.menus.open())),
    });
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.onTap(pointer));
    this.scale.on('resize', () => this.fitCamera());
    this.events.on('wake', (_: unknown, result: BattleState) => void this.afterBattle(result));

    this.darkness = new Darkness(this);
    this.ambience = new Ambience(this);
    this.buildWorld(this.session.flags.introSeen ? catCell(this.session.map, this.session.cell) : START.cat);
    if (!this.session.flags.introSeen) void this.pause(() => this.intro());
  }

  override update(now: number): void {
    this.ambience.move(now);
    if (this.wheel && (this.session.flags.millRunning || this.session.map === 'highMeadow')) this.wheel.angle += 0.8;
    for (const fall of this.falls) fall.tilePositionY = -now * 0.1;
    this.hero.live(now);
    this.cat.actor.live(now, this.cat.moving);
    for (const [id, person] of this.folk) person.live(now, id === this.talkingTo && this.ui.speaking);
    // Once you are there, the arrow is only in the way of a face.
    this.marker.setAlpha(this.isClose(this.marker) ? 0 : 1);
    this.drawDarkness();
    if (this.busy) return;
    if (!this.moving) this.nextStep();
    this.moveCat();
  }

  private isClose({ x, y }: { x: number; y: number }): boolean {
    return Math.hypot(this.player.x - x, this.player.y - (y + 22)) < TILE * 1.6;
  }

  private whenFree(action: () => void): void {
    if (this.busy) return;
    if (this.moving) this.buffered = action;
    else action();
  }

  // ---------------------------------------------------------------- moving

  private heldDirection(): Direction | undefined {
    const k = this.keys;
    if (k.up.isDown || k.w.isDown) return 'up';
    if (k.down.isDown || k.s.isDown) return 'down';
    if (k.left.isDown || k.a.isDown) return 'left';
    if (k.right.isDown || k.d.isDown) return 'right';
    return undefined;
  }

  private isOpen = (cell: Cell): boolean =>
    isWalkable(this.session.map, cell, this.isGateOpen) && !this.whoIsAt(cell);

  private whoIsAt(cell: Cell): NpcId | undefined {
    return [...this.people.keys()].find((id) => same(whereIs(id, this.session), cell));
  }

  private get isGateOpen(): boolean {
    const { gate } = MAPS[this.session.map];
    return !!gate && this.session.flags[gate];
  }

  private tile(cell: Cell): Tile {
    return tileAt(this.session.map, cell);
  }

  private nextStep(): void {
    const held = this.heldDirection();
    if (held) this.route = [];
    const direction = held ?? this.route.shift();
    if (!direction) return;

    this.face(direction);
    const target = neighbour(this.session.cell, direction);
    const exit = exitAt(this.session.map, target);
    if (exit) return void this.travel(exit);
    if (!this.isOpen(target)) {
      // The last step of a tapped route can point at a person or a kettle: talk instead of walking.
      const tapped = !held && this.route.length === 0;
      this.route = [];
      if (tapped) void this.interact();
      return;
    }
    const { map, lamps, party, lodge } = this.session;
    if (glowOf(party) === 0 && isPitchDark(map, target, lamps)) {
      this.route = [];
      const { tooDark, glowsAtHome } = t().world;
      return void this.pause(() => this.ui.say('', [...tooDark, ...(glowOf(lodge) > 0 ? [glowsAtHome] : [])]));
    }
    this.walkTo(target);
  }

  private walkTo(target: Cell): void {
    this.moving = true;
    this.session.cell = target;
    const { x, y } = this.projection.toScreen(target);
    this.foot = -this.foot;
    this.face(this.facing, this.foot);
    this.time.delayedCall(STEP_MS * 0.6, () => this.face(this.facing));
    this.tweens.add({ targets: this.hero.sprite, y: '-=2', duration: STEP_MS / 2, yoyo: true, ease: 'Sine.out' });
    this.rustle(target);
    this.tweens.add({
      targets: this.player,
      x,
      y,
      duration: STEP_MS,
      onUpdate: () => this.player.setDepth(this.player.y),
      onComplete: () => {
        this.moving = false;
        this.player.setDepth(y);
        this.arrive(target);
        // Chain here rather than waiting for the next frame, or walking would visibly stutter.
        const next = this.buffered ?? (() => this.nextStep());
        this.buffered = undefined;
        if (!this.busy) next();
      },
    });
  }

  /** Somebody walks past, and you look up. It is the smallest thing one person can do for another. */
  private notice(): void {
    for (const [id, person] of this.folk) {
      if (NPCS[id].looksAway) continue;
      const at = whereIs(id, this.session);
      const [dx, dy] = [this.session.cell.x - at.x, this.session.cell.y - at.y];
      const near = Math.abs(dx) + Math.abs(dy) <= 4;
      const { facing, flip } = this.seen(!near ? 'down' : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : 'down');
      person.turn(facing, flip);
    }
  }

  private arrive(cell: Cell): void {
    this.notice();
    this.session.stepsSinceBattle += 1;
    saveSession(this.session);
    const habitat = habitatAt(this.session.map, cell, this.session.lamps);
    const { modifiers } = this;
    if (!habitat || !rollEncounter(this.session.stepsSinceBattle, modifiers, Math.random)) return;

    // She lives in tall grass. The things that jump out of the dark are somebody else.
    const hunting = !habitat.saving && this.session.flags.millRunning && !this.session.met.includes(LEGENDARY.species);
    const hunt = hunting ? { ...LEGENDARY, missed: this.session.missedLegendary } : undefined;
    const { keepsUp } = MAPS[this.session.map];
    const best = Math.max(...[...this.session.party, ...this.session.lodge].map((c) => c.level));
    const { species, level } = rollWild(habitat.rows, hunt, modifiers, Math.random, keepsUp ? { best, upTo: keepsUp } : undefined);
    if (hunting) this.session.missedLegendary = species === LEGENDARY.species ? 0 : this.session.missedLegendary + 1;
    const gifts = rollGifts(Math.random, species === LEGENDARY.species ? LEGENDARY.talent : undefined);
    void this.startBattle(seasoned(createCreature(species, level, pick(WANTS, Math.random), gifts), Math.random), { foe: habitat.saving ? 'saving' : 'calm' });
  }

  /** What your skills and the smith's work add up to. */
  get modifiers(): Modifiers {
    return wearing(modifiersOf(this.session.skills), this.session.gear);
  }

  private travel(exit: Exit): Promise<void> {
    return this.pause(async () => {
      const { flags } = this.session;
      const { story, world } = t();
      if (exit.to === 'road' && !flags.chapterDone) {
        await this.ui.card(story.chapterEnd.title, story.chapterEnd.lines, story.chapterEnd.button);
        flags.chapterDone = true;
      }
      if (exit.to === 'highMeadow' && !flags.chapterTwoDone) {
        await this.ui.card(story.chapterTwoEnd.title, story.chapterTwoEnd.lines, story.chapterTwoEnd.button);
        flags.chapterTwoDone = true;
      }
      this.cameras.main.fadeOut(160, 35, 38, 58);
      await this.wait(180);
      if (exit.to === 'highMeadow' && !flags.highSeen) await this.ui.card(story.chapterThree.title, story.chapterThree.lines, story.chapterThree.button);
      if (exit.to === 'road' && !flags.roadSeen) {
        await this.ui.card(story.chapterTwo.title, story.chapterTwo.lines, story.chapterTwo.button);
        flags.roadSeen = true;
      }
      this.session.map = exit.to;
      this.session.cell = { ...exit.arrive };
      if (exit.rest) this.session.rest = { map: exit.rest.map, cell: { ...exit.rest.cell } };
      this.facing = exit.facing;
      if (exit.to === 'village') flags.steppedOut = true;
      this.buildWorld();
      this.cameras.main.fadeIn(200, 35, 38, 58);
      if (exit.to === 'tallow' && !flags.inTallow) {
        flags.inTallow = true;
        await this.wait(500);
        await this.ui.say('', story.tallow);
      }
      if (exit.to === 'further' && !flags.furtherSeen) {
        flags.furtherSeen = true;
        await this.wait(300);
        await this.ui.say('', world.further);
      }
      if (exit.to === 'jospers' && !flags.metJosper) await this.ui.say('', world.catWaits);
      if (exit.to === 'highMeadow' && !flags.highSeen) {
        flags.highSeen = true;
        await this.wait(500);
        await this.ui.say('', story.highMeadow);
      }
      if (exit.to === 'waterfall' && !flags.laboursSeen) {
        flags.laboursSeen = true;
        await this.wait(500);
        await this.ui.say('', story.labours.arrive);
      }
    });
  }

  /** The cat never steps on the rug. It doesn't say why, and neither does the game. */
  private moveCat(): void {
    if (MAPS[this.session.map].catWaits) return;
    const { cat } = this;
    if (cat.moving || (this.moving && same(cat.cell, this.session.cell))) return;
    const direction = followStep(cat.cell, this.session.cell, (cell) => this.isOpen(cell) && this.tile(cell) !== 'R');
    if (!direction) return;
    cat.moving = true;
    cat.cell = neighbour(cat.cell, direction);
    const iso = this.session.view === 'iso';
    if (iso || direction === 'left' || direction === 'right') cat.actor.image.setFlipX(direction === 'left' || (iso && direction === 'down'));
    const { x, y } = this.projection.toScreen(cat.cell);
    this.tweens.add({ targets: cat.actor.image, y: '-=1.4', duration: STEP_MS / 2, yoyo: true });
    this.tweens.add({
      targets: cat.sprite,
      x,
      y,
      duration: STEP_MS,
      onUpdate: () => cat.sprite.setDepth(cat.sprite.y - 0.2),
      onComplete: () => (cat.moving = false),
    });
  }

  private face(direction: Direction, stride = 0): void {
    this.facing = direction;
    const { facing, flip } = this.seen(direction);
    this.hero.turn(facing, flip, stride);
  }

  /** In iso, "down" and "right" both come towards the camera, one to each side. */
  private seen(direction: Direction): { facing: Facing; flip: boolean } {
    if (this.session.view === 'iso') return { facing: direction === 'up' || direction === 'left' ? 'up' : 'side', flip: direction === 'left' || direction === 'down' };
    return { facing: direction === 'up' ? 'up' : direction === 'down' ? 'down' : 'side', flip: direction === 'left' };
  }

  private onTap(pointer: Phaser.Input.Pointer): void {
    if (this.busy) return;
    const point = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    // People are taller than their tile, so check the sprites before the ground.
    const person = [...this.people].find(([, sprite]) => Math.abs(point.x - sprite.x) < TILE * 0.55 && point.y < sprite.y && point.y > sprite.y - TILE * 1.4);
    const goal = person ? whereIs(person[0], this.session) : this.projection.toGrid(point);
    if (same(goal, this.session.cell)) return this.whenFree(() => void this.interact());
    this.route = findPath(this.session.cell, goal, this.isOpen) ?? [];
  }

  // ---------------------------------------------------------------- talking

  private async interact(): Promise<void> {
    const cell = neighbour(this.session.cell, this.facing);
    const npc = this.whoIsAt(cell);
    if (npc) return this.talk(npc);
    // What you face comes first, then what you stand on.
    const { map } = this.session;
    const tile = this.tile(cell);
    const found = examine(map, tile) ?? examine(map, this.tile(this.session.cell));
    if (found) return this.pause(() => this.ui.say('', [...found, ...(tile === 'D' || (tile === 'u' && map === 'jospers') ? this.writeVows() : [])]));
    if (tile === '*') return this.pause(() => this.ui.say('', this.useLamp(cell)));
    if (!'ke'.includes(tile)) return;
    this.healParty();
    const { items } = this.session;
    const refill = items.tea < KETTLE_TEA;
    if (refill) items.tea = KETTLE_TEA;
    await this.pause(() => this.ui.say('', [...t().world.kettle, ...(refill ? [t().world.flask(KETTLE_TEA)] : [])]));
  }

  /** Lights the lamp if somebody can, and says what happened. */
  private useLamp(cell: Cell): string[] {
    const { map, lamps, party, vows, flags } = this.session;
    const text = t().world;
    const id = lampId(map, cell);
    if (lamps.includes(id)) return text.lampBurning;
    const lighter = party.find((c) => SPECIES[c.species].glow);
    if (!lighter || !MAPS[map].darkness) return text.lampOut;

    lamps.push(id);
    this.buildWorld(this.cat.cell);
    const lines = [text.lampLit(lighter.species)];
    if (!flags.lampExplained) lines.push(text.lampSafe);
    flags.lampExplained = true;
    if (map === 'road') {
      const isLast = lampsOf(map).every((lamp) => lamps.includes(lampId(map, lamp)));
      const kind: VowKind = isLast ? 'gold' : 'solemn';
      vows[kind] += 1;
      lines.push(text.lampFound(kind));
    }
    return lines;
  }

  private async talk(npc: NpcId): Promise<void> {
    const back = directionTo(whereIs(npc, this.session), this.session.cell);
    const { creature, looksAway } = NPCS[npc];
    const name = speaker(npc);
    const sprite = this.people.get(npc);
    // They turn to you. Unless you are behind them on the screen: then they talk to the player instead.
    const { facing, flip } = this.seen(back ?? 'down');
    if (creature) sprite?.setFlipX(back === 'left');
    else this.folk.get(npc as PersonNpc)?.turn(facing === 'up' ? 'down' : facing, flip);
    const face = this.faceOf(npc);
    this.talkingTo = npc;
    const { lines, choice, after, sets, onlyOnce, ...talk } = talkTo(npc, this.session);
    let { then } = talk;
    await this.pause(async () => {
      await this.ui.say(name, onlyOnce && this.heard.has(npc) ? [] : lines, face);
      if (onlyOnce) this.heard.add(npc);
      if (choice) {
        const picked = await this.ui.choose(choice.prompt, choice.options.map((option) => ({ ...option, value: option })));
        if (picked.sets) this.session.flags[picked.sets] = true;
        await this.ui.say(name, picked.lines, face);
        then = picked.then ?? then;
        if (picked.sets === 'sootkitLeft') this.buildWorld(this.cat.cell);
      }
      if (after) await this.ui.say(name, after, face);
      if (then === 'sootkitJoins') await this.join(createCreature(SOOTKIT.species, SOOTKIT.level, 'company', SOOTKIT.gifts));
      if (then === 'shop') await this.menus.openShop();
      if (looksAway) this.folk.get(npc as PersonNpc)?.turn('up');
      if (!sets) return;
      this.session.flags[sets] = true;
      if (sets === 'millRunning') {
        this.session.skills.points += 2;
        this.session.vows.gold += 1;
      }
      if (sets === 'lampsThanked') this.session.vows.gold += 1;
      if (sets === MAPS[this.session.map].gate) this.buildWorld(this.cat.cell);
    });
    this.talkingTo = undefined;
    if (then === 'more') await this.talk(npc);
    if (then === 'duel' && isChallenger(npc)) await this.duel(npc);
  }

  private faceOf(npc: NpcId): Face {
    const { creature } = NPCS[npc];
    return creature ? creatureFace(creature) : personFace(npc as PersonNpc);
  }

  private duel(rival: ChallengerId): Promise<void> {
    this.rival = rival;
    const [first, ...reserve] = teamOf(rival);
    return this.startBattle(first!, { foe: challenger(rival).foe, reserve });
  }

  /** The first win is paid, and changes something in the world. After that it is practice. */
  private async winDuel(rival: ChallengerId): Promise<void> {
    const flag = won(rival);
    const { flags } = this.session;
    if (flags[flag]) return;
    this.talkingTo = rival;
    await this.ui.say(speaker(rival), dareOf(rival).beaten, this.faceOf(rival));
    this.talkingTo = undefined;
    flags[flag] = true;
    const { prize } = challenger(rival);
    this.collect(prize);
    if (rival === 'tollwether') meet(this.session, 'tollwether');
    // Whoever was in the way has a reason to move now, and the cat has seen it coming.
    this.buildWorld(this.cat.cell);
    await this.ui.say('', [this.describe(prize)]);
    if (rival !== 'tollwether') return;
    const { title, lines, button } = t().story.chapterThreeEnd;
    await this.ui.card(title, lines, button);
  }

  private collect({ points, nails, vows = {}, items = {} }: Prize): void {
    const { session } = this;
    session.skills.points += points;
    session.nails += nails;
    for (const kind of Object.keys(vows) as VowKind[]) session.vows[kind] += vows[kind]!;
    for (const item of Object.keys(items) as ItemId[]) session.items[item] += items[item]!;
  }
  private describe({ points, nails, vows = {}, items = {} }: Prize): string {
    const { duel } = t().story;
    const parts = [
      duel.points(points),
      ...(nails > 0 ? [duel.nails(nails)] : []),
      ...(Object.keys(vows) as VowKind[]).map((kind) => duel.vows(vows[kind]!, kind)),
      ...(Object.keys(items) as ItemId[]).map((item) => `${items[item]} × ${t().items[item].name}`),
    ];
    return duel.prize(parts.join(', '));
  }

  /** Somebody joins without a battle. */
  private async join(creature: Creature): Promise<void> {
    const { party, lodge } = this.session;
    meet(this.session, creature.species);
    if (party.length < PARTY_LIMIT) party.push(creature);
    else lodge.push(creature);
    this.buildWorld(this.cat.cell);
    await this.reveal(creature);
    if (lodge.includes(creature)) await this.ui.say('', [t().team.sentHome(creature.species)]);
  }

  /** What somebody is worth is a secret until they are on your side. */
  private async reveal(creature: Creature): Promise<void> {
    await this.ui.say('', [t().info.revealed(creature.species)]);
    await this.menus.openInfo(creature, true);
  }

  private async intro(): Promise<void> {
    await this.ui.say('', t().story.intro);
    this.session.flags.introSeen = true;
  }

  /** Runs something that takes control away from the player, then hands it back and saves. */
  private async pause(scene: () => Promise<void>): Promise<void> {
    this.busy = true;
    this.route = [];
    await scene();
    this.busy = false;
    this.refresh();
  }

  refresh(): void {
    const goal = objective(this.session);
    this.ui.renderHud(this.session.party, goal.text, this.session.view, this.menus.toSpend());
    const spot = goal.npc && this.markerSpot(goal.npc);
    this.marker.setVisible(!!spot);
    if (spot) this.marker.setPosition(spot.x, spot.y).setDepth(MARKER_DEPTH);
    saveSession(this.session);
  }

  /** Over somebody's head, or over the door that leads to them. */
  private markerSpot(npc: NpcId): Cell | undefined {
    const sprite = this.people.get(npc);
    if (sprite) return { x: sprite.x, y: sprite.y - 22 };
    const door = MAPS[this.session.map].exits.find((exit) => exit.to === NPCS[npc].map);
    if (!door) return undefined;
    const { x, y } = this.projection.toScreen(door.at);
    return { x, y: y - ('dJ'.includes(this.tile(door.at)) ? 36 : 0) };
  }

  private healParty(): void {
    const heal = (c: Creature) => ({ ...c, hp: statsOf(c).hp });
    this.session.party = this.session.party.map(heal);
    this.session.lodge = this.session.lodge.map(heal);
  }

  private writeVows(): string[] {
    const { vows } = this.session;
    if (vows.plain >= DESK_VOWS) return [t().world.enoughVows];
    vows.plain = DESK_VOWS;
    return [t().world.writeVows(DESK_VOWS)];
  }

  private setLead(index: number): void {
    const chosen = this.session.party[index];
    if (this.busy || !chosen) return;
    this.session.party = [chosen, ...this.session.party.filter((c) => c !== chosen)];
    this.refresh();
  }

  private toggleView(): void {
    this.session.view = this.session.view === 'iso' ? 'topdown' : 'iso';
    this.route = [];
    this.buildWorld();
  }

  async showEvolution(from: SpeciesId, into: SpeciesId): Promise<void> {
    this.ui.showHud(false);
    await new Promise<void>((done) => {
      this.scene.launch('evolution', { from, into, done } satisfies EvolutionData);
      this.scene.bringToTop('evolution');
    });
    this.ui.showHud(true);
  }

  async restart(): Promise<void> {
    const text = t().restart;
    const yes = await this.ui.choose(text.prompt, [
      { label: text.no, value: false },
      { label: text.yes, value: true },
    ]);
    if (!yes) return;
    this.session = { ...newSession(), view: this.session.view };
    this.facing = 'down';
    this.buildWorld(START.cat);
    await this.intro();
  }

  // ---------------------------------------------------------------- battles

  private async startBattle(wild: Creature, how: Pick<BattleSetup, 'foe'> & Partial<Pick<BattleSetup, 'reserve'>>): Promise<void> {
    this.busy = true;
    this.route = [];
    this.marker.setVisible(true).setPosition(this.player.x, this.player.y - 21).setDepth(this.player.depth + 1);
    await this.wait(420);
    this.cameras.main.fadeOut(240, 35, 38, 58);
    await this.wait(260);
    this.ui.showHud(false);
    for (const { species } of [wild, ...(how.reserve ?? [])]) see(this.session, species);
    const setup: BattleSetup = {
      reserve: [],
      ...how,
      modifiers: this.modifiers,
      vows: this.session.vows,
      items: this.session.items,
    };
    const { party, flags, map } = this.session;
    const data: BattleData = {
      party,
      wild,
      setup,
      scenery: sceneryAt(map, this.session.cell),
      lessons: { boost: !flags.boostExplained, saving: !flags.savingExplained, stats: !flags.statsExplained },
      onLesson: (lesson) => (flags[`${lesson}Explained`] = true),
    };
    this.scene.launch('battle', data);
    this.scene.sleep();
  }

  private async afterBattle(result: BattleState): Promise<void> {
    // Keys released during the battle never told this scene, so forget them all.
    this.input.keyboard?.resetKeys();
    this.session.party = result.party.slice(0, PARTY_LIMIT);
    this.session.vows = result.vows;
    this.session.items = result.items;
    this.session.nails += result.nails;
    const sentHome = result.party.slice(PARTY_LIMIT);
    this.session.lodge.push(...sentHome);
    if (result.phase === 'recruited') meet(this.session, result.wild.species);
    const { rival } = this;
    this.rival = undefined;
    // A duel has its own prize. Practice pays in experience, or the quickest way to learn anything would be to beat Wilmot forty times.
    if (!rival) this.session.skills.points += SKILL_POINTS[result.phase] ?? 0;
    this.session.stepsSinceBattle = 0;
    this.ui.showHud(true);
    this.refresh();
    this.cameras.main.fadeIn(260, 35, 38, 58);
    if (result.phase === 'lost') {
      this.healParty();
      this.session.map = this.session.rest.map;
      this.session.cell = { ...this.session.rest.cell };
      this.buildWorld();
      const { indoor: indoors } = MAPS[this.session.map];
      return this.pause(() => this.ui.say('', indoors ? t().world.wakeUpAtStove : t().world.wakeUp));
    }
    const joined = result.phase === 'recruited' ? result.party.at(-1) : undefined;
    return this.pause(async () => {
      if (rival && result.phase === 'won') await this.winDuel(rival);
      if (result.phase === 'recruited' && result.wild.species === LEGENDARY.species) await this.ui.say('', t().story.legendaryJoined);
      if (joined) await this.reveal(joined);
      const left = joined && (await this.menus.offerGoodbye(joined));
      for (const one of sentHome) {
        if (!left || one !== joined) await this.ui.say('', [t().team.sentHome(one.species)]);
      }
      await this.menus.checkMoves();
      await this.menus.checkGrowth();
    });
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve));
  }

  // ---------------------------------------------------------------- drawing

  /** Throws the picture away and draws it again from the session. Simple, and fast enough for a map this size. */
  private buildWorld(cat: Cell = this.session.cell): void {
    for (const object of this.world) {
      this.tweens.killTweensOf(object);
      object.destroy();
    }
    this.world = [];
    this.tufts.clear();
    this.people.clear();
    this.folk.clear();
    this.wheel = undefined;
    this.falls = [];

    this.buildGround();
    MAPS[this.session.map].tiles.forEach((row, y) => [...row].forEach((tile, x) => this.buildTile(tile as Tile, { x, y })));
    for (const id of Object.keys(NPCS) as NpcId[]) {
      if (NPCS[id].map === this.session.map && isAround(id, this.session)) this.people.set(id, this.buildNpc(id));
    }
    this.buildPlayer();
    this.buildCat(cat);
    this.notice();

    this.marker = this.track(this.add.image(0, 0, look.prop(this, 'marker')).setOrigin(0.5, 1).setScale(FINE));
    if (!calm()) {
      this.tweens.add({ targets: this.marker, scaleY: 0.85 * FINE, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    this.ambience.settle(MAPS[this.session.map].indoor ? undefined : sceneryAt(this.session.map, this.session.cell));
    this.cameras.main.startFollow(this.player, true, 0.16, 0.16);
    this.fitCamera();
    this.refresh();
  }

  private buildGround(): void {
    const { map, view } = this.session;
    const { key, plane } = ground(this, map, view);
    // The picture starts at the outer corner of the first tile, and positions are in the middle of one.
    const left = view === 'iso' ? -plane.height * FINE : -TILE / 2;
    this.track(this.add.image(left, -TILE / 2, key).setOrigin(0).setScale(FINE).setDepth(GROUND_DEPTH));
    if (calm()) return;
    this.glitter(plane);
    this.cascade(map);
  }

  /** One picture per fall, running down in front of the painted one, and a bit of mist where it lands. */
  private cascade(map: MapId): void {
    const at = (x: number, y: number) => tileAt(map, { x, y }) === '|';
    MAPS[map].tiles.forEach((row, y) => [...row].forEach((_, x) => {
      if (!at(x, y) || at(x - 1, y) || at(x, y - 1)) return;
      let [wide, high] = [1, 1];
      while (at(x + wide, y)) wide++;
      while (at(x, y + high)) high++;
      const foot = [0, wide - 1].map((dx) => this.projection.toScreen({ x: x + dx, y: y + high - 0.5 }));
      const line = new Phaser.Geom.Line(foot[0]!.x, foot[0]!.y, foot[1]!.x, foot[1]!.y);
      this.track(this.add.particles(0, 0, texture.puff, {
        frequency: 240, lifespan: 1900, speedY: { min: -11, max: -4 }, speedX: { min: -4, max: 4 }, scale: { start: 0.25, end: 0.9 }, alpha: { start: 0.4, end: 0 }, advance: 1900,
        emitZone: { type: 'random', source: { getRandomPoint: (point) => line.getRandomPoint(point as Phaser.Math.Vector2) } },
      }).setDepth(GROUND_DEPTH + 3));
      if (this.session.view === 'iso') return;
      const { x: left, y: top } = this.projection.toScreen({ x, y });
      const fall = this.add.tileSprite(left - TILE / 2, top - TILE / 2 + 2, wide * T, high * T - 12, texture.cascade);
      this.falls.push(this.track(fall.setOrigin(0).setScale(FINE).setDepth(GROUND_DEPTH + 2)));
    }));
  }

  /** Small waves that come and go. The water itself never changes, and nobody has ever complained to it. */
  private glitter({ width, height, isDeep }: Plane): void {
    const spots: Cell[] = [];
    for (let i = 0; i < 3000 && spots.length < 260; i++) {
      const [x, y] = [hash(i, 1, 61) * width, hash(i, 2, 61) * height];
      if (isDeep(x, y)) spots.push(this.projection.toScreen({ x: x / T - 0.5, y: y / T - 0.5 }));
    }
    for (let i = 0; i < Math.min(46, spots.length / 4); i++) {
      const wave = this.track(this.add.image(0, 0, texture.glint).setScale(FINE).setAlpha(0).setDepth(GROUND_DEPTH + 1));
      const move = () => {
        const spot = pick(spots, Math.random);
        wave.setPosition(spot.x, spot.y);
      };
      move();
      this.tweens.add({ targets: wave, alpha: 0.75, x: '+=3', duration: 900 + (i % 5) * 160, yoyo: true, repeat: -1, delay: i * 140, repeatDelay: 300, onRepeat: move, ease: 'Sine.inOut' });
    }
  }

  private buildTile(tile: Tile, cell: Cell): void {
    const { view, map, lamps } = this.session;
    const { x, y } = this.projection.toScreen(cell);
    // Anything standing on the ground is sorted by its screen y: lower on screen = closer to the camera.
    const stand = (key: string, dx = 0, dy = 0, foot = 5) =>
      this.track(this.add.image(x + dx, y + dy + foot, key).setOrigin(0.5, 1).setScale(FINE).setDepth(y + dy));

    const house = buildingAt(map, cell, view);
    if (house && !(tile === 'G' && this.isGateOpen)) this.buildHouse(house, cell);
    if (tile === '^') {
      const { key, anchor } = rock(this, view, hash(cell.x, cell.y), openSides(map, cell));
      this.place(key, anchor, cell).setDepth(y);
    }
    if (tile === 'T') {
      const [dx, dy] = [Math.round(hash(cell.x, cell.y, 1) * 4 - 2), Math.round(hash(cell.x, cell.y, 2) * 3 - 1)];
      stand(look.tree(this, treeAt(cell, !!MAPS[map].autumn)), dx, dy, 6).setFlipX(hash(cell.x, cell.y, 5) > 0.5);
      // Where the trees end there is room for something smaller.
      const kind = Math.floor(hash(cell.x, cell.y, 6) * BUSHES.length * 3.4);
      if (kind < BUSHES.length && this.tile(neighbour(cell, 'down')) !== 'T') stand(look.bush(this, kind), hash(cell.x, cell.y, 7) > 0.5 ? 6 : -6, 3);
    }
    const prop = propAt(tile);
    if (prop) stand(look.prop(this, prop));
    if (tile === '*') stand(look.prop(this, lamps.includes(lampId(map, cell)) ? 'lampLit' : 'lamp'));
    if (tile === 'w') this.wheel = this.track(this.add.image(x, y - 7, look.prop(this, 'wheel')).setScale(FINE).setDepth(y + TILE));
    const tuft = tuftAt(tile);
    if (!tuft) return;
    const blades = ([[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]] as const).map(([dx, dy], i) => {
      const at = this.projection.toScreen({ x: cell.x + dx, y: cell.y + dy });
      const variant = Math.floor(hash(cell.x * 2 + i, cell.y, 8) * 4);
      return stand(look.tuft(this, tuft, variant), Math.round(at.x - x), Math.round(at.y - y), 3).setFlipX(hash(cell.x, cell.y * 2 + i, 9) > 0.5);
    });
    this.tufts.set(`${cell.x},${cell.y}`, blades);
  }

  /** Puts a model so that its first tile lies on this one. */
  private place(key: string, anchor: Cell, cell: Cell): Phaser.GameObjects.Image {
    const { x, y } = this.projection.toScreen(cell);
    return this.track(this.add.image(x - anchor.x * FINE, y - anchor.y * FINE, key).setOrigin(0).setScale(FINE));
  }

  /**
   * One picture, but not one depth. Seen from the corner, a long house is in front of you on one side and behind you on the other,
   * so it is cut into upright slices, and each one is sorted by the tile it stands on.
   */
  private buildHouse(name: Building, cell: Cell): void {
    const { view } = this.session;
    const { key, anchor } = building(this, name, view);
    const [wide, deep] = sizeOf(name);
    const front = cell.y + deep - 1;
    if (view === 'topdown' || wide * deep === 1) {
      this.place(key, anchor, cell).setDepth(this.projection.toScreen({ x: cell.x, y: front }).y);
    } else {
      const { width, height } = this.textures.get(key).getSourceImage();
      const margin = (width - (wide + deep) * T) / 2;
      for (let i = 0; i < wide + deep; i++) {
        const foot = i < wide ? { x: cell.x + i, y: front } : { x: cell.x + wide - 1, y: front - (i - wide) };
        const from = i === 0 ? 0 : margin + i * T;
        const to = i === wide + deep - 1 ? width : margin + (i + 1) * T;
        this.place(key, anchor, cell).setCrop(from, 0, to - from, height).setDepth(this.projection.toScreen(foot).y);
      }
    }
    const chimney = CHIMNEYS[name];
    if (chimney && !calm()) this.smoke(chimney, cell);
  }

  private smoke([dx, dy, up]: readonly [number, number, number], cell: Cell): void {
    const { x, y } = this.projection.toScreen({ x: cell.x + dx / T - 0.5, y: cell.y + dy / T - 0.5 });
    this.track(this.add.particles(x, y - up * FINE, texture.puff, {
      frequency: 620, lifespan: 3400, speedY: { min: -9, max: -6 }, speedX: { min: 1, max: 5 }, scale: { start: 0.28, end: 1.05 }, alpha: { start: 0.55, end: 0 }, advance: 3000,
    }).setDepth(MARKER_DEPTH / 2));
  }

  /** Grass moves when somebody walks into it. It is the cheapest way to say that you are really there. */
  private rustle({ x, y }: Cell): void {
    const blades = this.tufts.get(`${x},${y}`);
    if (!blades || calm()) return;
    blades.forEach((blade, i) => this.tweens.add({ targets: blade, angle: i % 2 ? 13 : -13, duration: 95, yoyo: true, repeat: 1, ease: 'Sine.inOut', onComplete: () => blade.setAngle(0) }));
  }

  private buildNpc(id: NpcId): Phaser.GameObjects.Sprite {
    const { creature, looksAway } = NPCS[id];
    const { x, y } = this.projection.toScreen(whereIs(id, this.session));
    this.track(this.add.image(x, y + 3, texture.shadow).setScale(FINE).setDepth(y - 0.5));
    const sprite = this.track(creature ? this.buildCreature(creature, x, y + 4) : this.buildPerson(id as PersonNpc, x, y + 4, looksAway)).setDepth(y);
    this.tweens.add({ targets: sprite, scaleY: 0.965 * PAINTED.scale, duration: 700, yoyo: true, repeat: -1, delay: Math.abs(x) * 7, ease: 'Sine.inOut' });
    return sprite;
  }

  private buildCreature(species: SpeciesId, x: number, y: number): Phaser.GameObjects.Sprite {
    const key = look.creature(this, species);
    return this.add.sprite(x, y, key).setOrigin(0.5, feetOf(this, key)).setScale(PAINTED.scale);
  }
  private buildPerson(id: PersonNpc, x: number, y: number, looksAway = false): Phaser.GameObjects.Sprite {
    const person = new Person(this, id, x, y, looksAway ? 'up' : 'down');
    this.folk.set(id, person);
    return person.sprite;
  }

  /** The container moves over the ground. The body hops inside it, so the shadow stays put. */
  private buildPlayer(): void {
    const { x, y } = this.projection.toScreen(this.session.cell);
    this.hero = new Person(this, 'player', 0, 4);
    this.player = this.track(this.add.container(x, y, [this.add.image(0, 3, texture.shadow).setScale(FINE), this.hero.sprite]).setDepth(y));
    this.face(this.facing);
  }

  private buildCat(start: Cell): void {
    const beside = same(start, this.session.cell) ? followStep(start, start, this.isOpen) : undefined;
    const cell = beside ? neighbour(start, beside) : start;
    const { x, y } = this.projection.toScreen(cell);
    const actor = new Cat(this, 4);
    const shadow = this.add.image(0, 3, texture.shadow).setScale(0.85 * FINE, 0.8 * FINE);
    const sprite = this.track(this.add.container(x, y, [shadow, actor.image]).setDepth(y - 0.2)).setVisible(!MAPS[this.session.map].catWaits);
    this.cat = { sprite, actor, cell: { ...cell }, moving: false };
  }

  private track<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.world.push(object);
    return object;
  }

  /** What you see is the rule: outside these circles, something can jump out at you. */
  private drawDarkness(): void {
    const { map, view, lamps, party } = this.session;
    const { darkness, tiles } = MAPS[map];
    if (!darkness) return this.darkness.hide();
    const at = (cell: Cell, radius: number, up = 0) => {
      const { x, y } = this.projection.toScreen(cell);
      return { x, y: y - up, radius };
    };
    const you = { x: this.player.x, y: this.player.y, radius: Math.max(0.7, glowOf(party)) };
    const unlit = lampsOf(map).filter((cell) => !lamps.includes(lampId(map, cell)));
    const size = { x: tiles[0]!.length, y: tiles.length };
    this.darkness.draw(view, size, darkness, [...lightsOn(map, lamps).map(({ cell, radius }) => at(cell, radius)), you], unlit.map((cell) => at(cell, 0.45, 8)));
  }

  /** Even numbers only: a pixel of art is half a unit, and at 3x some of them would be drawn wider than others. */
  private fitCamera(): void {
    const { width, height, density } = pageSize(this);
    const camera = this.cameras.main;
    const { indoor } = MAPS[this.session.map];
    camera.setBackgroundColor(indoor ? '#23263a' : MAPS[this.session.map].darkness ? '#0c0f22' : '#2c5a45');
    // Every pixel of the art covers the same whole number of real ones.
    const near = Math.max(1, Math.floor(Math.min(width / 250, height / 170) / ART));
    camera.setZoom(Math.max(1, Math.round(near * density)) * ART);
    this.edge();
  }

  /** A rectangular map can stop at its edge. An isometric one is a diamond, so there is no edge to stop at. */
  private edge(): void {
    const camera = this.cameras.main;
    const { tiles, indoor, autumn } = MAPS[this.session.map];
    for (const object of this.outside) object.destroy();
    this.outside = [];
    if (this.session.view !== 'topdown' || indoor) return void camera.removeBounds();
    // Some screens show more than there is. The map goes in the middle, and the forest goes on around it.
    const [columns, rows] = [tiles[0]!.length, tiles.length];
    const [wide, high] = [Math.max(columns * TILE, camera.displayWidth), Math.max(rows * TILE, camera.displayHeight)];
    const [left, top] = [((columns - 1) * TILE - wide) / 2, ((rows - 1) * TILE - high) / 2];
    camera.setBounds(left, top, wide, high);
    const [beside, above] = [wide > columns * TILE ? Math.ceil(-left / TILE) + 1 : 0, high > rows * TILE ? Math.ceil(-top / TILE) + 1 : 0];
    if (!beside && !above) return;
    this.outside.push(this.add.tileSprite(left, top, wide * ART, high * ART, forestFloor(this)).setOrigin(0).setScale(FINE).setDepth(GROUND_DEPTH - 1));
    for (let y = -above; y < rows + above; y++) {
      for (let x = -beside; x < columns + beside; x++) {
        if (x >= 0 && y >= 0 && x < columns && y < rows) continue;
        const at = this.projection.toScreen({ x, y });
        const tree = this.add.image(at.x + hash(x, y, 1) * 4 - 2, at.y + 6 + hash(x, y, 2) * 3, look.tree(this, treeAt({ x, y }, !!autumn)));
        this.outside.push(tree.setOrigin(0.5, 1).setScale(FINE).setDepth(at.y).setFlipX(hash(x, y, 5) > 0.5));
      }
    }
  }
}
