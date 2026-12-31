import Phaser from 'phaser';
import { CHIMNEYS, WHEEL_FRAMES, type Building } from '../art/buildings.ts';
import { BATTLERS } from '../art/battlers.ts';
import { looksLike, type Facing } from '../art/cast.ts';
import { hash } from '../art/colour.ts';
import { buildingAt, fringeBushAt, openSides, propAt, sizeOf, treeAt, tuftAt, tuftsAt } from '../art/land.ts';
import type { Plane } from '../art/terrain.ts';
import { SPRING } from '../art/ledges.ts';
import { prepareIllustrationActions, warmIllustrations } from '../art/illustrations.ts';
import { building, clearLivingWorld, creatureFace, feetOf, FLOW, flow, ground, itemPicture, GROWN, look, PAINTED, personFace, registerTextures, rock, texture, wheelAt, type Face } from '../art/textures.ts';
import { ART, T } from '../art/voxels.ts';
import type { BattleSetup, BattleState } from '../core/battle.ts';
import { createCreature, statsOf } from '../core/formulas.ts';
import { seasoned } from '../core/practice.ts';
import { rollGifts } from '../core/gifts.ts';
import type { Light } from '../core/light.ts';
import type { Modifiers } from '../core/modifiers.ts';
import { CAREFUL_MS, HOLD_MS, type Aim } from '../core/pad.ts';
import { TILE, type Projection } from '../core/projection.ts';
import { pick } from '../core/rng.ts';
import { encounterHistory, statusOf, type Status } from '../core/search.ts';
import { aweOf, backTogether, glowOf, hasGap, placesIn, rematchTeam, teamOf } from '../core/team.ts';
import { tapRoute } from '../core/tapRoute.ts';
import { WANTS, type Creature, type ItemId, type SpeciesId, type VowKind } from '../core/types.ts';
import { after, freshBoard, stepOf, type Board, type Field, type Step } from '../core/field.ts';
import { directionTo, followStep, neighbour, same, DIRECTIONS, type Cell, type Direction } from '../core/world.ts';
import { arrivalsAt } from '../data/arrivals.ts';
import { HOLIDAYS, holidayOn, onceA } from '../data/almanac.ts';
import { befriended, BISCUIT_AT, DANCE, FOR_DANCING, FRIENDS, isDance, levelOfFriend } from '../data/secrets.ts';
import { GLASSES } from '../data/caves.ts';
import { challenger, isChallenger, KEEPERS, SOOTKIT, won, type ChallengerId, type Prize } from '../data/challengers.ts';
import { bested, hasRematch, rematch, type RematchId } from '../data/rematches.ts';
import { DESK_VOWS, SPECIES, stageOf } from '../data/creatures.ts';
import { featOf } from '../data/descent.ts';
import { examine } from '../data/finds.ts';
import { KETTLE_TEA } from '../data/items.ts';
import { RELAYS, relayAt, relayCount, relayLit, relayReady, restoreRelay, type Relay } from '../data/lanterns.ts';
import { airOver, nightLights } from '../data/climate.ts';
import { AWE, beast, isBeast, joined, type BeastId } from '../data/legends.ts';
import {
  catCell, editionOf, exitAt, locals, isGateOpen, isPitchDark, lampId, lampsOf, LEGENDARY, LEGENDARY_TALENT, lightsOn, MAPS, placeId, sceneryAt, seasonOf, START, tileAt, tilesOf, wayTo,
  type Exit, type MapId, type Sky, type Tile, type WildlifeSite, projectionOf, wildlifeSites,
} from '../data/map.ts';
import { SIGNS } from '../data/oldPath.ts';
import { readyFor } from '../data/evening.ts';
import { bouldersOn, doneAt, entryAt, fieldOf, numberAt, obstaclesOn, staysFilled, unlit, waterIn, type Obstacle } from '../data/obstacles.ts';
import { asOneDoor } from '../data/routes.ts';
import { shadeOf } from '../data/shades.ts';
import { afterFight, modifiersOf } from '../data/skills.ts';
import { wearing } from '../data/smithy.ts';
import { objective, THANKS, type Flag, type Objective } from '../data/story.ts';
import { concede, speaker, talkTo, type Outcome, type Talk } from '../data/talks.ts';
import { glitters, isRare, treasureAt, treasureId, treasuresOn, type Treasure } from '../data/treasures.ts';
import { nearestCell, NPC_IDS, NPCS, standsOn, whereIs, type Npc, type NpcId, type PersonNpc } from '../data/whereabouts.ts';
import { approach, beginPeaceful, offerPeaceful, PAPER, paperCost, peacefulOdds, peacefulPilot, type Pilot } from '../data/peaceful.ts';
import { canInspectWildlife, signInReach, visibleWildlife, wildlifeAt, wildlifeMeetingAt, wildlifeSearch, wildMeetingAt, type WildMeeting } from '../data/wildEncounters.ts';
import { canDo, helpersFor, knows, WONDERS, type TaughtId } from '../data/wonders.ts';
import { canKeep, keep } from '../saves.ts';
import { goTo, meet, newSession, saveSession, see, type Session, wantsPad } from '../state.ts';
import { t } from '../text/index.ts';
import type { Ui } from '../ui/ui.ts';
import { chooseThree } from './chooseThree.ts';
import { breathe, Cat, LivingCreature, Person } from './Actors.ts';
import { Ambience } from './Ambience.ts';
import type { BattleData } from './BattleScene.ts';
import { Darkness } from './Darkness.ts';
import { Menus, type MenuHost } from './Menus.ts';
import type { EvolutionData } from './EvolutionScene.ts';
import { NightOnTheDam, type DamStage } from './NightOnTheDam.ts';
import { Double } from './Double.ts';
import { Obstacles, trailOf } from './Obstacles.ts';
import { calm, shake } from './screen.ts';
import { footfall, travelLift, type Stride } from './actorPresentation.ts';
import { WorldCamera } from './WorldCamera.ts';
import { GROUND_DEPTH, groundTint, treeRustle } from './worldPresentation.ts';
import { Boatshed } from './Boatshed.ts';
import { Works } from './Works.ts';
import { SetPieces, type Stage } from './SetPieces.ts';

const STEP_MS = 170;
/** How much longer than a walking step everything else takes. */
const PACE = { walk: 1, push: 1.7, ride: 1.25, leap: 2.1, slide: 0.62 } as const;
/** Nobody pushes a boulder into the river by accident. If you walk into it, you have to mean it for a moment. If you press the key, you mean it. */
const LEAN_MS = 140;
/** Whoever presses the button once too often at the end of a conversation doesn't mean the cat. */
const A_MOMENT = 700;
/** How many holes a reflection puts up with. */
const PATIENCE = 5;
/** Where the hero's feet are in their own picture, and how much higher that is on somebody's back. */
const FEET = 4;
const SADDLE = 9;
const SHOULDERS = 17;
/** What there is to see of somebody who isn't really there any more. */
const PALE = { tint: 0xc9c4f0, alpha: 0.66 };
/** Nobody has explained these to you yet, so walking into them does. */
const NEWS: readonly string[] = ['crossed', 'bead', 'early', 'loose'];
/** From one picture of the wheel to the next. A paddle goes by about every second. */
const WHEEL_MS = 150;
/** The first duel with somebody teaches more than any field. After that you both know how it ends. */
const FIRST_DUEL = 1.5;
/** The "!" is a message to the player, so nothing covers it, not even the night. */
const MARKER_DEPTH = 2_000_000;

/** Pictures have more pixels than the map has units. */
const FINE = 1 / ART;
/** What the old path says if you get it wrong. It counts in pictures. */
const slabs = () => {
  const { signs, fell, start, again } = t().works.path;
  const of = (n: number) => signs[SIGNS[n - 1]!];
  return { fell, start: (next: number) => start(of(next)), again: (last: number, next: number) => again(of(last), of(next)) };
};
/** Ten tiles of ox, and where its feet are on its own picture. */
const OXBOUGH_SCALE = 0.24;
const OXBOUGH_FEET = 0.95;
/** Bigger than anybody else on the map, and drawn on a bigger sheet to begin with. */
const BEAST_SCALE = PAINTED.scale * 1.35;

export class OverworldScene extends Phaser.Scene implements MenuHost, Stage, DamStage {
  session: Session;
  private readonly ui: Ui;
  private readonly menus: Menus;
  private readonly pieces: SetPieces;
  private readonly boatshed: Boatshed;
  private readonly works: Works;

  private world: Phaser.GameObjects.GameObject[] = [];
  private worldCamera!: WorldCamera;
  /** Blades of grass by cell, so they can move when you walk into them. */
  private tufts = new Map<string, Phaser.GameObjects.Image[]>();
  private trees = new Map<string, Phaser.GameObjects.Image>();
  private rustling: { tree: Phaser.GameObjects.Image; phase: number }[] = [];
  private people = new Map<NpcId, Phaser.GameObjects.Sprite>();
  /** Those of them who are people, and look up when you come close. */
  private folk = new Map<PersonNpc, Person>();
  private living: LivingCreature[] = [];
  /** What is lying around here, and what you see of it. */
  private hoard: { treasure: Treasure; image: Phaser.GameObjects.Image | Phaser.GameObjects.Container }[] = [];
  private talkingTo: NpcId | undefined;
  private wheel: Phaser.GameObjects.Image | undefined;
  private marker!: Phaser.GameObjects.Image;
  private player!: Phaser.GameObjects.Container;
  private hero!: Person;
  private darkness!: Darkness;
  private ambience!: Ambience;
  /** Lancelynx follows you. Not saved: after loading, it simply starts next to you. */
  private cat!: { sprite: Phaser.GameObjects.Container; actor: Cat; cell: Cell; moving: boolean; carried: boolean };
  private keys!: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;

  private facing: Direction = 'down';
  private route: Direction[] = [];
  private moving = false;
  /** Which foot is next: 1 or -1. */
  private foot: -1 | 1 = 1;
  /** A key pressed halfway through a step. It runs when the step ends, so no press is ever lost. */
  private buffered: (() => void) | undefined;
  /** True while a dialogue or battle has control. */
  private busy = false;
  /** Which duel with a rule this is, and who of your party went in. The others are watching. */
  private trial: { keeper: RematchId; chosen: readonly number[] } | undefined;
  /** Whom you are fighting a duel with. */
  private rival: ChallengerId | undefined;
  /** The legend you are facing. */
  private beast: BeastId | undefined;
  /** Introductions you have already sat through. Not saved: after a night's sleep they are funny again. */
  private readonly heard = new Set<unknown>();
  /** The one night that isn't on any map. */
  private night: { darkness: number; lights: readonly Light[] } | undefined;
  /** What the picture was drawn from. If the answer is a different one now, it gets drawn again. */
  private drawn = '';
  /** Boulders, stones and thorns. */
  private readonly obstacles = new Obstacles(this, (object) => this.track(object));
  /** Whoever is carrying you right now. */
  private mount!: Phaser.GameObjects.Image;
  /** Lancelynx, when the ground isn't to its liking. */
  private passenger!: Cat;
  /** Whoever does everything that you do, on the other side of some water. */
  private double: Double | undefined;
  private freeSince = 0;
  /** The last few steps, in case they turn out to be a dance. */
  private steps: Direction[] = [];
  /** How often it has been down a hole. It is only made of water, but it does add up. */
  private losses = 0;
  private leaning: { on: string; since: number } | undefined;
  /** The way back, one step at a time, in rooms where a step can be a mistake. Not saved. Nothing down there is urgent. */
  private past: { cell: Cell; board: Board; facing: Direction }[] = [];
  /** No key was down a moment ago, so whatever comes next is on purpose. */
  private wasIdle = true;
  /** Falling water. The pictures stand still, and what is on them runs down. */
  /** Whatever makes the water run, given the time. */
  private falls: ((now: number) => void)[] = [];

  constructor(session: Session, ui: Ui) {
    super('overworld');
    this.session = session;
    this.ui = ui;
    this.menus = new Menus(this, ui);
    this.pieces = new SetPieces(this, ui);
    this.boatshed = new Boatshed(this, ui);
    this.works = new Works(this, ui);
  }

  private get projection(): Projection {
    return projectionOf(this.session.map, this.session.view);
  }

  create(): void {
    registerTextures(this);
    const { UP, DOWN, LEFT, RIGHT, W, A, S, D } = Phaser.Input.Keyboard.KeyCodes;
    const keyboard = this.input.keyboard!;
    // Held keys are polled every frame. Single presses use events: a quick tap can begin and end between two frames.
    this.keys = keyboard.addKeys({ up: UP, down: DOWN, left: LEFT, right: RIGHT, w: W, a: A, s: S, d: D }) as OverworldScene['keys'];
    for (const key of ['SPACE', 'ENTER', 'E']) keyboard.on(`keydown-${key}`, (event: KeyboardEvent) => {
      // Whoever has nothing to say first asks straight away. Then the first answer has the focus before the browser is done with this
      // key, and the browser would press it. One key is one thing, and nobody starts the longest night of the year by saying hello.
      if (!(event.target instanceof HTMLButtonElement)) event.preventDefault();
      this.whenFree(() => void this.interact(true));
    });
    keyboard.on('keydown-V', () => this.whenFree(() => this.toggleView()));
    keyboard.on('keydown-K', () => this.whenFree(() => void this.pause(() => this.menus.openSkills())));
    keyboard.on('keydown-T', () => this.whenFree(() => void this.pause(() => this.menus.openTeam())));
    keyboard.on('keydown-H', () => this.whenFree(() => void this.pause(() => this.menus.openGuide())));
    for (const key of ['Z', 'BACKSPACE']) keyboard.on(`keydown-${key}`, () => this.whenFree(() => this.stepBack()));
    keyboard.on('keydown-M', () => this.whenFree(() => void this.pause(() => this.menus.open())));

    this.ui.bindHud({
      onLead: (index) => this.setLead(index),
      onToggleView: () => this.whenFree(() => this.toggleView()),
      onMenu: () => this.whenFree(() => void this.pause(() => this.menus.open())),
      onPress: () => this.whenFree(() => void this.interact(true)),
      onBack: () => this.whenFree(() => this.stepBack()),
    });
    this.ui.usePad(wantsPad());
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.onTap(pointer));
    this.worldCamera = new WorldCamera(this, () => this.ui.covers());
    this.scale.on('resize', () => this.worldCamera.fit(this.session));
    this.events.on('wake', (_: unknown, result: BattleState) => void this.afterBattle(result));

    this.darkness = new Darkness(this);
    this.ambience = new Ambience(this);
    this.buildWorld(this.session.flags.introSeen ? catCell(this.session.map, this.session.cell, this.session.flags) : START.cat);
    if (!this.session.flags.introSeen) void this.pause(() => this.intro());
  }

  override update(now: number): void {
    const glow = glowOf(this.session.party);
    this.ambience.move(now, glow > 0 ? { x: this.player.x, y: this.player.y, size: glow * 2 * TILE } : undefined);
    // Water never stops, unless somebody has asked for less movement. Then it stops the way it does in a painting.
    const flow = calm() ? 0 : now;
    for (const { tree, phase } of this.rustling) tree.setAngle(treeRustle(now, phase, calm()));
    if (this.wheel && this.isTurning) this.wheel.setTexture(wheelAt(this, this.session.view, Math.floor(flow / WHEEL_MS) % WHEEL_FRAMES, this.isSnowy).key);
    for (const fall of this.falls) fall(flow);
    this.hero.live(now);
    this.double?.live(now);
    this.cat.actor.live(now, this.cat.moving);
    this.passenger.live(now, false);
    for (const [id, person] of this.folk) person.live(now, id === this.talkingTo && this.ui.speaking);
    for (const creature of this.living) creature.live(now);
    // Nobody sees you. You see yourself a little, or you would walk into things.
    this.hero.sprite.setAlpha(this.session.unseen > 0 ? 0.5 : 1);
    // Once you are there, the arrow is only in the way of a face.
    this.marker.setAlpha(this.isClose(this.marker) ? 0 : 1);
    this.drawDarkness();
    if (this.busy) return this.ui.pad.forget();
    if (!this.moving) this.nextStep();
    this.moveCat();
  }

  /** The mill, on days when the river lets it. The one up the hill always does. And one of them has a bolt through it. */
  private get isTurning(): boolean {
    const { map, flags } = this.session;
    if (map === 'slipway') return flags.boltOut;
    return map === 'highMeadow' || (flags.millRunning && (!flags.homeAgain || flags.damMended));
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

  /** The map, everything that is lying on it, and everybody who is standing on it. */
  private get field(): Field {
    return fieldOf(this.session, (cell) => !this.whoIsAt(cell));
  }
  /** Solid ground with nobody on it. That is all a cat asks for. */
  private openIn(field: Field): (cell: Cell) => boolean {
    return (cell) => field.ground(cell) === 'land' && !field.thing(cell) && field.isFree(cell);
  }

  private whoIsAt(cell: Cell): NpcId | undefined {
    return [...this.people.keys()].find((id) => standsOn(this.spotOf(id), this.session.map, cell));
  }
  /** Everybody in the picture is somewhere, or they wouldn't be in it. */
  private spotOf(id: NpcId): Npc {
    return whereIs(id, this.session) ?? NPCS[id];
  }

  private tile(cell: Cell): Tile {
    return tileAt(this.session.map, cell, this.session.flags);
  }

  private get catIsHere(): boolean {
    return this.session.party.some((c) => c.species === 'lancelynx');
  }

  /** Somewhere else, or not in the mood for this place. */
  private get catStays(): boolean {
    const { map, flags } = this.session;
    // It wasn't allowed on the boat, and nobody has seen it. It is behind you all the same.
    if (map === 'lastStairs') return !flags.lookedBack;
    return !this.catIsHere || !!MAPS[map].catWaits;
  }

  private nextStep(): void {
    const push = this.ui.pad.next(performance.now(), MAPS[this.session.map].whole ? CAREFUL_MS : HOLD_MS);
    if (push === 'wait') return;
    const held = push ? this.along(push) : this.heldDirection();
    if (held) this.route = [];
    const direction = held ?? this.route.shift();
    const isMeant = this.wasIdle || push?.isTap;
    this.wasIdle = !direction;
    if (!direction) return void (this.leaning = undefined);

    this.face(direction);
    const { session, field } = this;
    const exit = exitAt(session.map, neighbour(session.cell, direction), session.flags);
    if (exit) return void this.travel(exit);
    const step = stepOf(field, session.cell, direction);
    if (step.kind === 'blocked') {
      // The last step of a tapped route can point at a person or a kettle: talk instead of walking.
      const tapped = !held && this.route.length === 0;
      this.route = [];
      if (tapped) void this.interact();
      else if (step.why && NEWS.includes(step.why) && !this.heard.has(step.why)) {
        this.heard.add(step.why);
        void this.pause(() => this.explain(step));
      }
      return;
    }
    // From stone to stone you can keep going. Getting off the ground is a decision.
    const isDecision = step.kind === 'push' || step.kind === 'cut' || (step.kind !== 'walk' && step.kind !== 'slide' && field.ground(session.cell) === 'land');
    if (held && isDecision && !isMeant && !this.leansOn(session.cell, direction)) return;
    this.take(step);
  }

  /**
   * Straight up on the screen, in a valley that only has diagonals: one of each, in turns, and past whatever is in the way of one of them.
   * Not in a room that you can see all of. Those count your steps, so there you get the one you asked for.
   */
  private along({ way, or }: Aim): Direction {
    const { map, cell, flags } = this.session;
    if (!or || MAPS[map].whole) return way;
    const { field } = this;
    const isOpen = (direction: Direction) => stepOf(field, cell, direction).kind === 'walk' && !exitAt(map, neighbour(cell, direction), flags);
    return (this.facing === way ? [or, way] : [way, or]).find(isOpen) ?? way;
  }

  private leansOn({ x, y }: Cell, direction: Direction): boolean {
    const on = `${x},${y},${direction}`;
    if (this.leaning?.on !== on) this.leaning = { on, since: this.time.now };
    return this.time.now - this.leaning.since >= LEAN_MS;
  }

  /** Does what the rules have said would happen. */
  private take(step: Exclude<Step, { kind: 'blocked' }>): void {
    const { map, lamps, party, lodge } = this.session;
    if ('to' in step && glowOf(party) === 0 && isPitchDark(map, step.to, lamps)) {
      this.route = [];
      const { tooDark, glowsAtHome } = t().world;
      return void this.pause(() => this.ui.say('', [...tooDark, ...(glowOf(lodge) > 0 ? [glowsAtHome] : [])]));
    }
    switch (step.kind) {
      case 'walk':
      case 'slide': return this.move(step);
      case 'shove': return void this.pause(() => this.shove(step));
      case 'pull': return void this.pause(() => this.pull(step));
      case 'cut': return void this.ask('knot', () => void this.pause(() => this.cut(step.at)));
      case 'push': return void this.ask('boulder', () => this.move(step));
      case 'ride': return void this.ask('ferry', () => this.move(step));
      case 'leap': return void this.ask('leap', () => this.move(step));
    }
  }

  /** The first time, you see somebody being asked. After that it goes without saying, which isn't the same as going without asking. */
  private async ask(wonder: TaughtId, then: () => void): Promise<void> {
    const [helper] = helpersFor(wonder, this.session.party);
    if (helper && !this.heard.has(wonder) && !MAPS[this.session.map].below) {
      this.heard.add(wonder);
      const { route } = this;
      await this.pause(() => this.ui.say('', [t().wonders.first[wonder](helper.species)]));
      this.route = route;
    }
    then();
  }

  private move(step: Extract<Step, { to: Cell }>): void {
    const { session, field } = this;
    const { cell: from, map } = session;
    const { kind, to } = step;
    // On ice it is a matter of how far. Everywhere else it is one step, and how much of an effort that was.
    const far = kind === 'slide' ? Math.max(1.4, Math.abs(to.x - from.x) + Math.abs(to.y - from.y)) : 1;
    const duration = STEP_MS * PACE[kind] * far;
    const under = field.ground(to);
    this.moving = true;
    this.remember();
    const length = session.board.thread?.length ?? 0;
    const pushed = kind === 'push' ? bouldersOn(session).find(({ cell }) => same(cell, to)) : undefined;
    session.board = after(session.board, field, from, step, pushed?.home);
    if (step.kind === 'push') {
      if (step.splash && staysFilled(map, step.lands)) session.opened.push(placeId(map, step.lands), `${map}:${pushed!.home}`);
      this.obstacles.push(to, step.lands, step.splash, duration);
      if (same(this.cat.cell, step.lands)) this.carryCat();
      if (step.splash && !this.heard.has('splash')) {
        this.heard.add('splash');
        this.buffered ??= () => void this.pause(() => this.ui.say('', [t().wonders.splash]));
      }
    }
    const isStep = (cell: Cell) => MAPS[map].below && field.ground(cell) === 'sinking';
    if (isStep(from)) this.obstacles.crumble(from);
    else if (field.ground(from) === 'sinking') this.obstacles.sink(from);
    const dark = isStep(to) && unlit(session).some((cell) => same(cell, to));
    // The end of the thread is wherever you are.
    const { thread } = session.board;
    const spun = thread && (thread.length > length ? thread.slice(0, -1) : thread);
    session.cell = to;
    this.drawn = this.picture;
    const shadow = step.kind === 'walk' ? step.double : undefined;
    if (shadow) this.double?.step(shadow, field.double!.turn(this.facing), duration);

    // Whoever carries you is under you for exactly as long as you need them.
    if ((under !== 'land' || kind === 'leap') && !this.catStays) this.carryCat();
    if (kind === 'leap') this.saddle('leap');
    else if (under === 'water') {
      if (field.ground(from) !== 'water') this.obstacles.splash(to, 0.8);
      this.saddle('ferry');
    }
    const { x, y } = this.projection.toScreen(to);
    const walking = kind === 'walk' || kind === 'push';
    if (walking) this.foot = this.foot === 1 ? -1 : 1;
    let stride: Stride = walking ? footfall(this.foot, 0) : 0;
    this.face(this.facing, stride);
    const travellers = [this.hero.sprite, this.passenger.image, this.mount];
    const heights = travellers.map((actor) => actor.y);
    const reducedMotion = calm();
    const land = () => travellers.forEach((actor, i) => actor.setY(heights[i]!));
    this.rustle(to);
    this.tweens.add({
      targets: this.player,
      x,
      y,
      duration,
      onUpdate: (tween) => {
        const pose = walking ? footfall(this.foot, tween.progress) : 0;
        if (pose !== stride) {
          stride = pose;
          this.face(this.facing, stride);
        }
        // The feet translate with the ground; only a deliberate leap has a flight arc.
        if (kind === 'leap') {
          const lift = travelLift(kind, tween.progress, reducedMotion);
          travellers.forEach((actor, i) => actor.setY(heights[i]! - lift));
        }
        this.player.setDepth(this.player.y);
        if (spun) this.obstacles.spin(spun, this.player);
      },
      onComplete: () => {
        land();
        this.face(this.facing);
        this.moving = false;
        this.player.setDepth(y);
        if (thread) this.obstacles.spin(thread);
        if (dark) this.obstacles.light(to);
        if (under !== 'water') this.saddle(undefined);
        if (under === 'land') this.dropCat();
        if (shadow?.falls) void this.pause(() => this.lose());
        else if ('falls' in step && step.falls) void this.pause(() => (under === 'plate' ? this.tip(from, to) : this.fallIn(to)));
        else this.arrive(to);
        // Chain here rather than waiting for the next frame, or walking would visibly stutter.
        const next = this.buffered ?? (() => this.nextStep());
        this.buffered = undefined;
        if (!this.busy) next();
      },
    });
  }

  /** In a room that you can see all of, you can also take a step back. Except on the stairs. There's a rule about that. */
  private get canGoBack(): boolean {
    const { map } = this.session;
    return !!MAPS[map].whole && !map.endsWith('tairs');
  }
  private remember(): void {
    const { cell, board } = this.session;
    if (this.canGoBack) this.past.push({ cell, board, facing: this.facing });
    this.offerBack();
  }
  private forget(): void {
    this.past = [];
    this.offerBack();
  }
  private offerBack(): void {
    this.ui.offerBack(this.canGoBack && this.past.length > 0);
  }
  /** Everybody has wished for this at some point. Down there, somebody has finally put in a button. */
  private stepBack(): void {
    const last = this.canGoBack && this.past.pop();
    if (!last) return;
    this.route = [];
    Object.assign(this.session, { cell: last.cell, board: last.board });
    this.facing = last.facing;
    this.buildWorld(this.cat.cell);
    this.offerBack();
  }

  private async cut(cell: Cell): Promise<void> {
    const { session } = this;
    session.opened.push(placeId(session.map, cell));
    this.drawn = this.picture;
    await this.obstacles.cut(cell);
  }

  /** Puts somebody under you, or nobody. */
  private saddle(wonder: 'ferry' | 'leap' | undefined): void {
    const [helper] = wonder ? helpersFor(wonder, this.session.party) : [];
    const up = helper ? SADDLE : 0;
    this.mount.setVisible(!!helper).setY(FEET + 2);
    this.hero.sprite.setY(FEET - up);
    this.passenger.image.setY(FEET - up - SHOULDERS);
    if (!helper) return;
    const key = look.creature(this, helper.species);
    const { width, height } = this.textures.get(key).getSourceImage();
    this.mount.setTexture(key).setOrigin(0.5, feetOf(this, key)).setFlipX(this.facing === 'left' || (this.session.view === 'iso' && this.facing === 'down'));
    // Whoever is in the water is in the water.
    if (wonder === 'ferry') this.mount.setCrop(0, 0, width, height * feetOf(this, key) * 0.86);
    else this.mount.setCrop();
  }

  private carryCat(): void {
    const { cat } = this;
    if (cat.carried) return;
    cat.carried = true;
    const isHere = cat.sprite.visible;
    this.passenger.image.setVisible(isHere);
    cat.sprite.setVisible(false);
    if (isHere && !this.heard.has('shoulders')) {
      this.heard.add('shoulders');
      this.buffered ??= () => void this.pause(() => this.ui.say('', [t().wonders.shoulders]));
    }
  }
  private dropCat(): void {
    const { cat, passenger } = this;
    if (!cat.carried) return;
    cat.carried = false;
    cat.sprite.setVisible(passenger.image.visible);
    passenger.image.setVisible(false);
    cat.cell = { ...this.session.cell };
    const { x, y } = this.projection.toScreen(cat.cell);
    this.tweens.killTweensOf(cat.sprite);
    cat.moving = false;
    cat.sprite.setPosition(x, y).setDepth(y - 0.2);
  }

  /** Cassandra told you. Nobody ever thinks of asking her. */
  private async fallIn(cell: Cell): Promise<void> {
    const text = t().wonders;
    this.obstacles.splash(cell);
    this.tweens.add({ targets: this.player, alpha: 0, y: '+=6', duration: 240, ease: 'Quad.in' });
    await this.wait(420);
    await this.ui.say('', this.heard.has('fell') ? [text.wet] : text.fell);
    this.heard.add('fell');
    await this.startOver();
  }

  /** The floor can count, and it isn't going to pretend that it can't. */
  private async tip(from: Cell, to: Cell): Promise<void> {
    const text = t().pyramid.counting;
    this.obstacles.tip(to);
    this.tweens.add({ targets: this.player, alpha: 0, y: '+=14', angle: 24, duration: 320, ease: 'Quad.in' });
    await this.wait(460);
    const [last, next] = [from, to].map((cell) => numberAt(this.session.map, cell));
    const { fell, start, again } = this.session.map === 'oldPath' ? slabs() : text;
    // Two rooms do this, and you have to be told about both of them.
    const told = `tipped:${this.session.map}`;
    await this.ui.say('', !this.heard.has(told) ? fell : [last === undefined ? start(next!) : again(last, next!)]);
    this.heard.add(told);
    await this.startOver();
  }

  /** You were looking where you were going. That was only half of it. */
  private async lose(): Promise<void> {
    const text = t().caves.glass;
    await this.wait(520);
    if (++this.losses >= PATIENCE) {
      this.losses = 0;
      await this.ui.say('', text.tired);
      return this.meet(GLASSES[this.session.map]!.until);
    }
    await this.ui.say('', this.losses > 1 ? [text.fellAgain] : text.fell);
    await this.startOver();
  }

  /** Both of you, in the right place, at the right time. It doesn't happen that often. */
  private async meet(flag: Flag): Promise<void> {
    const { map } = this.session;
    this.forget();
    this.obstacles.shatter();
    this.double?.leave();
    shake(this, 220, 0.003);
    await this.wait(460);
    this.raise(flag);
    this.session.board = freshBoard();
    saveSession(this.session);
    const done = featOf(flag);
    if (done) return void (await this.play(done));
    await this.ui.say('', t().caves.glass.met[map as 'firstGlass']);
  }

  /** You have done it. Nobody is going to believe you, and nobody up there would know what you were talking about. */
  private async manage(flag: Flag): Promise<void> {
    if (GLASSES[this.session.map]?.until === flag) return this.meet(flag);
    this.forget();
    this.raise(flag);
    this.session.board = freshBoard();
    this.redraw();
    saveSession(this.session);
    await this.wait(300);
    const done = featOf(flag);
    if (done) await this.play(done);
  }

  /** The door at the top, or the last step there is. */
  private async onTheStairs(): Promise<void> {
    const text = t().below.stairs;
    const { session, field } = this;
    const isTop = field.ground(session.cell) === 'land' && !same(session.cell, session.entry);
    if (isTop) await this.ui.say('', [text.door(unlit(session).length)]);
    if (!this.isStranded) return;
    await this.ui.say('', this.heard.has('stranded') ? [text.strandedAgain] : text.stranded);
    this.heard.add('stranded');
    await this.startOver();
  }
  private get isStranded(): boolean {
    const { map, cell, flags } = this.session;
    const { field } = this;
    return DIRECTIONS.every((direction) => stepOf(field, cell, direction).kind === 'blocked' && !exitAt(map, neighbour(cell, direction), flags));
  }

  /** It goes for as long as the ice does. You stay where you are, and look as if that had been the plan. */
  private async shove(step: Extract<Step, { kind: 'shove' }>): Promise<void> {
    this.remember();
    const { session, field } = this;
    const { home } = bouldersOn(session).find(({ cell }) => same(cell, step.at))!;
    session.board = after(session.board, field, session.cell, step, home);
    const duration = STEP_MS * 0.8 * Math.max(1, Math.abs(step.lands.x - step.at.x) + Math.abs(step.lands.y - step.at.y));
    this.obstacles.push(step.at, step.lands, step.splash, duration);
    this.drawn = this.picture;
    await this.wait(duration + 40);
    saveSession(session);
  }

  /** All of the water goes somewhere else. There is only as much of it as there is. */
  private async pull(step: Extract<Step, { kind: 'pull' }>): Promise<void> {
    const { session, field } = this;
    const before = waterIn(session);
    session.board = after(session.board, field, session.cell, step);
    const now = session.board.full;
    shake(this, 260, 0.0025);
    // The drain is for all of them, and for good.
    if (now === 0) this.obstacles.gush(1, 2, 3);
    else this.obstacles.gush(before, now);
    await this.wait(260);
    if (now === 0) {
      const { drained, clonk } = t().mill;
      await this.ui.say('', [...drained, ...(session.flags.cellarOpen ? [] : clonk)]);
      session.board = freshBoard();
      this.raise('millDrained');
    }
    saveSession(session);
  }

  /** Boulders roll back, stones come up for air, and you are where you came in. */
  async startOver(): Promise<void> {
    const { session } = this;
    this.forget();
    this.cameras.main.fadeOut(160, 35, 38, 58);
    await this.wait(180);
    goTo(session, session.map, session.entry);
    this.buildWorld();
    this.cameras.main.fadeIn(200, 35, 38, 58);
  }

  /** Somebody walks past, and you look up. It is the smallest thing one person can do for another. */
  private notice(): void {
    for (const [id, person] of this.folk) {
      const { looksAway, cell } = this.spotOf(id);
      if (looksAway) continue;
      const [dx, dy] = [this.session.cell.x - cell.x, this.session.cell.y - cell.y];
      const near = Math.abs(dx) + Math.abs(dy) <= 4;
      const { facing, flip } = this.seen(!near ? 'down' : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : 'down');
      person.turn(facing, flip);
    }
  }

  private arrive(cell: Cell): void {
    this.notice();
    const { session } = this;
    const under = this.field.ground(cell);
    session.entry = { ...entryAt(session.map, cell, session.entry) };
    const hidden = session.unseen > 0;
    if (hidden) session.unseen -= 1;
    session.stepsSinceBattle = hidden ? 0 : session.stepsSinceBattle + 1;
    saveSession(session);
    const treasure = treasureAt(session.map, cell, session);
    if (treasure) return void this.pause(() => this.pickUp(treasure));
    const done = doneAt(session, cell);
    if (done) return void this.pause(() => this.manage(done));
    // Saved in the middle of the best part. It isn't going to happen without you.
    if (session.map === 'lastStairs' && session.flags.upAgain && !session.flags.lookedBack) return void this.pause(() => this.play(featOf('upAgain')!));
    if (MAPS[session.map].whole && under !== 'land' && this.isStranded && session.map.endsWith('tairs')) return void this.pause(() => this.onTheStairs());
    if (session.map.endsWith('tairs') && under === 'land' && !same(cell, session.entry) && unlit(session).length > 0) return void this.pause(() => this.onTheStairs());
    this.steps = [...this.steps, this.facing].slice(-DANCE.length);
    if (isDance(this.steps) && !session.surprises.includes('dance')) {
      session.surprises.push('dance');
      this.collect(FOR_DANCING);
      return void this.pause(() => this.ui.say('', t().secrets.dance));
    }
    if (hidden && session.unseen === 0) return void this.pause(() => this.ui.say('', [t().satchel.capOff]));
    if (this.sniff()) return void this.pause(() => this.ui.say('', [t().satchel.nose]));
    // Nobody jumps out at you in the middle of a river. They have seen you count the stones.
    const meeting = wildMeetingAt(session, { cell, ground: under, hidden }, this.modifiers, Math.random);
    if (!meeting) return;
    session.missedLegendary = meeting.missedLegendary;
    void this.startBattle(meeting.wild, { foe: meeting.foe });
  }

  /** Shows what glitters around you. Returns true if it was Lancelynx who found it, and has never mentioned that it can. */
  private sniff(): boolean {
    const news = this.hoard.filter(({ treasure, image }) => !image.visible && glitters(treasure, this.session.cell, this.catIsHere));
    for (const { image } of news) image.setVisible(true);
    if (news.length === 0 || !this.catIsHere || this.heard.has('nose')) return false;
    this.heard.add('nose');
    return true;
  }

  private async pickUp(treasure: Treasure): Promise<void> {
    const { items = {}, nails = 0, vows = {}, buried } = treasure;
    const { session } = this;
    const text = t().satchel;
    session.found.push(treasureId(treasure));
    this.collect(treasure);
    saveSession(session);
    const here = this.hoard.filter((one) => one.treasure === treasure);
    this.hoard = this.hoard.filter((one) => one.treasure !== treasure);
    for (const { image } of here) {
      this.tweens.killTweensOf(image);
      this.tweens.add({ targets: image, y: '-=9', alpha: 0, duration: 260, ease: 'Quad.out' });
    }
    this.drawn = this.picture;
    if (buried) await this.ui.say('', [this.catIsHere ? text.buriedCat : text.buried]);
    else if (!this.heard.has('lying')) await this.ui.say('', [text.lying]);
    this.heard.add('lying');
    for (const item of Object.keys(items) as ItemId[]) {
      const { name, detail, found } = t().items[item];
      await this.ui.say('', [found, text.into(`${items[item]} × ${name}`, detail)], { quiet: itemPicture(item) });
    }
    const rest = this.partsOf({ nails, vows });
    if (rest.length > 0) await this.ui.say('', [text.also(rest.join(', '))]);
  }

  /** What your skills and the smith's work add up to. */
  get modifiers(): Modifiers {
    return wearing(modifiersOf(this.session.skills), this.session.gear);
  }

  private travel(exit: Exit): Promise<void> {
    return this.pause(() => this.go(exit));
  }
  /** One foot first. Whatever would have happened if you had walked home still happens. */
  flyHome(): Promise<void> {
    const { map, cell } = this.session.rest;
    return this.go({ to: map, arrive: cell, facing: 'down' });
  }
  /** All the way there, without the part where you walk. */
  walkBack(doors: readonly Exit[]): Promise<void> {
    return this.go(asOneDoor(doors));
  }
  private async go(exit: Pick<Exit, 'to' | 'arrive' | 'facing' | 'rest'>): Promise<void> {
    const { session } = this;
    // Decided at the door. By the time you are through it, some of this isn't true any more.
    const events = arrivalsAt(exit.to, session).filter((event) => event.sets || event.then || !this.heard.has(event));
    for (const { farewell } of events) if (farewell) await this.showCard(farewell());
    this.cameras.main.fadeOut(160, 35, 38, 58);
    await this.wait(180);
    for (const { card } of events) if (card) await this.showCard(card());
    // Whoever wouldn't come down the stairs is still sitting next to them.
    const cat = session.map === 'cellar' ? START.cat : undefined;
    this.forget();
    goTo(session, exit.to, exit.arrive);
    if (exit.rest) session.rest = { map: exit.rest.map, cell: { ...exit.rest.cell } };
    this.facing = exit.facing;
    for (const event of events) {
      this.heard.add(event);
      if (event.sets) this.raise(event.sets);
    }
    this.buildWorld(cat);
    this.cameras.main.fadeIn(200, 35, 38, 58);
    for (const { lines, then } of events) {
      const said = lines?.(exit.to) ?? [];
      if (said.length > 0) {
        await this.wait(400);
        await this.ui.say('', said);
      }
      if (then) await this.perform(then);
    }
    if (exit.to === 'guild' && events.length === 0) await this.celebrate();
  }

  private showCard({ title, lines, button }: { title: string; lines: readonly string[]; button: string }): Promise<void> {
    return this.ui.card(title, lines, button);
  }

  /** The cat never steps on the rug. It doesn't say why, and neither does the game. */
  private moveCat(): void {
    const { cat } = this;
    if (this.catStays || cat.carried) return;
    if (cat.moving || (this.moving && same(cat.cell, this.session.cell))) return;
    if (directionTo(cat.cell, this.session.cell)) return;
    const isOpen = this.openIn(this.field);
    const direction = followStep(cat.cell, this.session.cell, (cell) => isOpen(cell) && !'RK'.includes(this.tile(cell)));
    if (direction) void this.stepCat(direction, STEP_MS);
  }

  /** One tile further. */
  private stepCat(direction: Direction, duration: number): Promise<void> {
    const { cat } = this;
    cat.moving = true;
    cat.cell = neighbour(cat.cell, direction);
    const iso = this.session.view === 'iso';
    if (iso || direction === 'left' || direction === 'right') cat.actor.image.setFlipX(direction === 'left' || (iso && direction === 'down'));
    const { x, y } = this.projection.toScreen(cat.cell);
    return new Promise((done) => this.tweens.add({
      targets: cat.sprite,
      x,
      y,
      duration,
      onUpdate: () => cat.sprite.setDepth(cat.sprite.y - 0.2),
      onComplete: () => {
        cat.moving = false;
        done();
      },
    }));
  }

  /** The only time it doesn't follow you. */
  async walkCat(...directions: Direction[]): Promise<void> {
    for (const direction of directions) await this.stepCat(direction, STEP_MS * 1.9);
  }
  hideCat(): void {
    this.cat.sprite.setVisible(false);
  }

  private face(direction: Direction, stride = 0): void {
    if (this.double && !this.moving && direction !== this.facing) this.double.turn(this.field.double!.turn(direction));
    this.facing = direction;
    const { facing, flip } = this.seen(direction);
    this.hero.turn(facing, flip, stride);
  }

  /** In iso, "down" and "right" both come towards the camera, one to each side. */
  private seen(direction: Direction): { facing: Facing; flip: boolean } {
    if (this.session.view === 'iso') return { facing: direction === 'up' || direction === 'left' ? 'up' : 'side', flip: direction === 'left' || direction === 'down' };
    return { facing: direction === 'up' ? 'up' : direction === 'down' ? 'down' : 'side', flip: direction === 'left' };
  }

  private get wildlife(): readonly WildlifeSite[] {
    const { map, flags, lamps } = this.session;
    return wildlifeSites(map, flags, lamps).length ? visibleWildlife(this.session, this.field) : [];
  }

  private async investigate(site: WildlifeSite): Promise<void> {
    const search = wildlifeSearch(this.session, this.field, site.cell);
    const text = t().wildlife;
    if (search.kind === 'unavailable') return;
    if (search.kind !== 'ready') return this.pause(() => this.ui.say('', [search.kind === 'hidden' ? text.hidden : text.quiet]));
    let chosen = false;
    await this.pause(async () => {
      chosen = await this.ui.choose(text.signs[site.sign], [
        { label: text.leave, value: false },
        { label: text.search, value: true },
      ], { columns: 2 });
    });
    if (!chosen) return;
    const meeting = wildlifeMeetingAt(this.session, this.field, site.cell, this.modifiers, Math.random);
    if (!meeting) return;
    const { map, flags } = this.session;
    const sky = ['wheat', 'maize'].includes(site.habitat.haunt) && seasonOf(map, flags) !== 'winter' ? 'gold' : sceneryAt(map, site.cell, flags);
    const previous = statusOf(meeting.wild.species, this.session);
    const pilot = peacefulPilot(this.session, site, meeting);
    if (pilot) {
      let spar = false;
      await this.pause(async () => { spar = await this.peacefulEncounter(site, meeting, pilot, previous); });
      if (!spar) return;
    }
    await this.startBattle(meeting.wild, { foe: meeting.foe }, sky, previous);
  }

  /** A sign may lead to a conversation instead of a battle. The same creature may still spar
   * if invited at the start; after a refusal, nobody pursues it. */
  private async peacefulEncounter(site: WildlifeSite, meeting: WildMeeting, pilot: Pilot, previous: Status): Promise<boolean> {
    const words = t();
    const text = words.peaceful;
    const { wild } = meeting;
    const name = SPECIES[wild.species].name;
    const face = creatureFace(wild.species);
    let trust = beginPeaceful(this.session, pilot);
    this.refresh();
    const collection = words.battle.collection[previous];
    await this.ui.say('', [`${text.invitation(name)} (${collection})`], face);
    const intent = await this.ui.choose(`${name} · ${collection}\n${text.intent}`, [
      { label: text.observe, value: 'observe' },
      { label: text.spar, value: 'spar' },
      { label: text.leave, value: 'leave', back: true },
    ], { columns: 1 });
    if (intent !== 'observe') return intent === 'spar';
    const design = text.designs[pilot];
    while (trust.status === 'approaching') {
      const stage = design.steps[trust.step]!; // The bilingual designs have one prompt per step (tested).
      const choice = await this.ui.choose(stage.clue, [
        ...stage.actions.map((label, value) => ({ label, value })),
        { label: text.leave, value: -1, back: true },
      ], { columns: 1 });
      if (choice < 0) return false;
      trust = approach(trust, choice);
      if (trust.status === 'refused') {
        await this.ui.say('', [text.refused], face);
        return false;
      }
    }
    await this.ui.say('', [design.tells[wild.want]], face);
    if (!PAPER.some((kind) => this.session.vows[kind] >= paperCost(kind))) {
      await this.ui.say('', [text.noPaper]);
      return false;
    }
    const want = await this.ui.choose<typeof WANTS[number] | undefined>(`${design.tells[wild.want]} ${text.ready}`, [
      ...WANTS.map((value) => ({ label: words.offers[value].label, detail: words.offers[value].detail, value })),
      { label: text.leave, value: undefined, back: true },
    ], { columns: 1 });
    if (!want) return false;
    const paper = await this.ui.choose<VowKind | undefined>(text.paper, [
      ...PAPER.map((value) => ({
        label: words.vows[value], value,
        detail: text.cost(paperCost(value), this.session.vows[value], Math.round(100 * peacefulOdds(value))),
        disabled: this.session.vows[value] < paperCost(value),
      })),
      { label: text.leave, value: undefined, back: true },
    ], { columns: 1 });
    if (!paper) return false;
    const result = offerPeaceful(this.session, site, meeting, trust, want, paper, Math.random);
    // Persist the spent paper and any new companion before narrating the result.
    this.refresh();
    if (result.kind === 'joined') {
      await this.ui.say('', [text.joined(name)], face);
      await this.reveal(result.creature);
      const left = await this.menus.offerGoodbye(result.creature);
      if (result.lodged && !left) await this.ui.say('', [words.team.sentHome(wild.species)]);
    } else await this.ui.say('', [result.kind === 'refused' ? text.refused : text.noPaper], face);
    return false;
  }

  private onTap(pointer: Phaser.Input.Pointer): void {
    if (this.busy) return;
    const point = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    // People are taller than their tile, so check the sprites before the ground.
    const person = [...this.people].find(([id, sprite]) => {
      const [wide, high] = this.spotOf(id).size ? [2.2, 3] : [0.55, 1.4];
      return Math.abs(point.x - sprite.x) < TILE * wide && point.y < sprite.y && point.y > sprite.y - TILE * high;
    });
    const goal = person ? nearestCell(this.spotOf(person[0]), this.session.cell) : this.projection.toGrid(point);
    const field = this.field;
    const sites = this.wildlife;
    const sign = !person && (wildlifeAt(sites, goal) ?? sites.find((site) => {
      if (site.sign !== 'tree' || !canInspectWildlife(field, this.session.cell, site)) return false;
      const tree = this.trees.get(`${site.mark.x},${site.mark.y}`);
      return tree && Math.abs(point.x - tree.x) < tree.displayWidth / 2 &&
        point.y < tree.y && point.y > tree.y - tree.displayHeight;
    }));
    const near = !!sign && canInspectWildlife(field, this.session.cell, sign);
    if (sign && near) {
      // You tapped the river. If there is nothing new to see in it, you probably want to get across.
      const way = directionTo(this.session.cell, goal);
      const across = !!way && this.tile(goal) === '~' && stepOf(field, this.session.cell, way).kind !== 'blocked';
      if (!across || signInReach(this.session, field, goal, across)) return this.whenFree(() => void this.investigate(sign));
    }
    if (same(goal, this.session.cell)) return this.whenFree(() => void this.interact(true));
    // Distant taps on natural clues target the approach cell instead of a blocked tile.
    this.route = tapRoute(this.session.cell, sign && !near ? sign.cell : goal, field);
  }

  // ---------------------------------------------------------------- talking

  /** `idly`: you pressed the button, instead of tapping something and walking up to it. */
  private async interact(idly = false): Promise<void> {
    const cell = neighbour(this.session.cell, this.facing);
    const npc = this.whoIsAt(cell);
    if (npc) return this.talk(npc);
    // What you face comes first, then what you stand on.
    const { map } = this.session;
    const { field } = this;
    const step = stepOf(field, this.session.cell, this.facing);
    if (field.thing(cell)) {
      const stele = obstaclesOn(map, this.session).find((one) => one.teaches && same(one.cell, cell));
      if (stele) return this.pause(() => this.readStele(stele));
      return step.kind === 'blocked' ? this.pause(() => this.explain(step)) : this.take(step);
    }
    const treasure = treasureAt(map, cell, this.session);
    if (treasure && this.hoard.some((one) => one.treasure === treasure && one.image.visible)) return this.pause(() => this.pickUp(treasure));
    const tile = this.tile(cell);
    const found = examine(map, cell, this.session) ?? examine(map, this.session.cell, this.session);
    if (found) return this.pause(() => this.play(found));
    if (tile === '*') {
      const relay = relayAt(map, cell);
      return this.pause(() => relay ? this.workLantern(relay) : this.ui.say('', this.useLamp(cell)));
    }
    const sign = signInReach(this.session, field, cell, 'ke'.includes(tile) || (tile === '~' && step.kind !== 'blocked'));
    if (sign) return this.investigate(sign);
    if (tile === '~') {
      if (step.kind !== 'blocked') return this.take(step);
      // Icarus could clear it, but nobody up to here has heard of Icarus, and the answer is lying behind you.
      if (staysFilled(map, cell)) return this.pause(() => this.ui.say('', [t().wonders.gap]));
      return step.why && this.pause(() => this.explain(step));
    }
    if (!'ke'.includes(tile)) return idly && this.time.now - this.freeSince > A_MOMENT ? this.pause(() => this.pat()) : undefined;
    this.healParty();
    const { items } = this.session;
    const refill = items.tea < KETTLE_TEA;
    if (refill) items.tea = KETTLE_TEA;
    await this.pause(() => this.ui.say('', [...t().world.kettle, ...(refill ? [t().world.flask(KETTLE_TEA)] : [])]));
  }

  private async readStele({ teaches }: Obstacle): Promise<void> {
    const id = teaches as TaughtId;
    const text = t().wonders;
    const { flag } = WONDERS[id];
    if (this.session.flags[flag!]) return this.ui.say('', [text.again[id], ...this.whoCould(id)]);
    await this.ui.say('', text.steles[id]);
    this.raise(flag!);
    const [helper] = helpersFor(id, this.session.party);
    await this.ui.say('', [text.learned(id), ...(helper ? [text.ready(helper.species)] : this.whoCould(id))]);
  }

  /** What this is, what would help, and where to get it. The third one is what games like this usually forget. */
  private async explain({ needs, why }: Extract<Step, { kind: 'blocked' }>): Promise<void> {
    const text = t().wonders;
    // Down there it's you, or it's nobody.
    const id = MAPS[this.session.map].below ? undefined : (needs as TaughtId | undefined);
    const advice = !id ? [] : knows(id, this.session) ? this.whoCould(id) : [text.notYet(text.where[id])];
    await this.ui.say('', [...(why ? [text.inTheWay[why]] : []), ...advice, ...(why === 'stuck' ? [text.wayOut] : [])]);
  }
  /** Nothing, if somebody who is with you could do it. */
  private whoCould(id: TaughtId): string[] {
    const { party, lodge } = this.session;
    if (helpersFor(id, party).length > 0) return [];
    const [atHome] = helpersFor(id, lodge);
    return [atHome ? t().wonders.atHome(atHome.species) : t().wonders.nobody(id)];
  }

  /** An ordinary glowing companion lights the source as before. Anyone can then turn the
   * reflectors, even after the companion has gone to the Guild. */
  private async workLantern(relay: Relay): Promise<void> {
    const text = t().lantern;
    if (!relayReady(relay, this.session.lamps)) {
      const lines = this.useLamp(relay.source);
      this.refresh();
      await this.ui.say('', lines);
      if (!relayReady(relay, this.session.lamps)) return;
    }
    const progress = () => text.progress(relayCount(this.session.lamps), RELAYS.length);
    if (relayLit(relay, this.session.lamps)) {
      await this.ui.say('', [text.restored, progress()]);
      return;
    }
    const align = await this.ui.choose(`${text.invitation}\n${progress()}`, [
      { label: text.align, value: true },
      { label: text.leave, value: false, back: true },
    ], { columns: 2 });
    if (!align) return;
    const mirrors = await this.ui.lanternBoard(relay);
    if (!mirrors) return;
    const result = restoreRelay(this.session, relay.id, mirrors);
    if (result === 'unavailable') return;
    this.buildWorld(this.cat.cell);
    // Persist the light and its one-time completion reward before the narration.
    this.refresh();
    await this.ui.say('', [text.fixed, progress(), ...(result === 'complete' ? [text.complete] : [])]);
  }

  /** Lights the lamp if somebody can, and says what happened. */
  private useLamp(cell: Cell): string[] {
    const { map, lamps, party, vows, flags } = this.session;
    const text = t().world;
    const id = lampId(map, cell);
    if (lamps.includes(id)) return text.lampBurning;
    const lighter = party.find((c) => SPECIES[c.species].glow);
    if (!lighter) return text.lampOut;

    lamps.push(id);
    this.buildWorld(this.cat.cell);
    const lines = [text.lampLit(lighter.species)];
    const isLast = lampsOf(map).every((lamp) => lamps.includes(lampId(map, lamp)));
    if (!MAPS[map].darkness) lines.push((this.ambience.air?.dark ?? 0) > 0.5 ? text.lampAtNight : text.lampByDay);
    else if (!flags.lampExplained) {
      lines.push(text.lampSafe);
      flags.lampExplained = true;
    }
    if (map === 'road') {
      const kind: VowKind = isLast ? 'gold' : 'solemn';
      vows[kind] += 1;
      lines.push(text.lampFound(kind));
    } else if (map === 'village' && isLast) {
      vows.gold += 1;
      lines.push(text.lampLast('gold'));
    }
    return lines;
  }

  private async talk(npc: NpcId): Promise<void> {
    const { creature, looksAway, ...spot } = this.spotOf(npc);
    const back = directionTo(nearestCell(spot, this.session.cell), this.session.cell);
    // They turn to you. Unless you are behind them on the screen: then they talk to the player instead.
    const { facing, flip } = this.seen(back ?? 'down');
    if (creature) this.people.get(npc)?.setFlipX(back === 'left');
    else this.folk.get(npc as PersonNpc)?.turn(facing === 'up' ? 'down' : facing, flip);
    this.talkingTo = npc;
    let then: Outcome | undefined;
    await this.pause(async () => {
      then = await this.play(talkTo(npc, this.session), npc);
      if (looksAway) this.folk.get(npc as PersonNpc)?.turn('up');
    });
    this.talkingTo = undefined;
    if (then === 'more') await this.talk(npc);
    if (then === 'duel' && isChallenger(npc)) await this.duel(npc);
    if (then === 'rematch' && hasRematch(npc)) await this.rematch(npc);
    if (then === 'beast' && isBeast(npc)) await this.faceBeast(npc);
  }

  /** Everything anybody has to say goes through here, and so does everything you find. Returns what is left to do. */
  async play(talk: Talk, npc?: NpcId): Promise<Outcome | undefined> {
    const [name, face] = npc ? [speaker(npc), this.faceOf(npc)] : [''];
    const { choice, sets } = talk;
    const about = npc ?? choice?.prompt;
    let { then } = talk;
    // What you write on somebody's desk belongs to the same breath as finding it.
    const vows = then === 'vows' && !choice ? this.writeVows() : [];
    await this.ui.say(name, talk.onlyOnce && this.heard.has(about) ? [] : [...talk.lines, ...vows], face);
    if (talk.onlyOnce) this.heard.add(about);
    if (vows.length > 0) then = undefined;
    if (talk.paper) await this.ui.paper(talk.paper);
    if (talk.read) await this.ui.say(name, talk.read, face);
    if (choice) {
      const picked = await this.ui.choose(choice.prompt, choice.options.map((option) => ({ ...option, value: option })));
      for (const item of Object.keys(picked.costs ?? {}) as ItemId[]) this.session.items[item] -= picked.costs![item]!;
      if (picked.sets) this.raise(picked.sets);
      await this.ui.say(name, picked.lines, face);
      if (picked.sets) this.redraw();
      if (picked.after) await this.ui.say(name, picked.after, face);
      then = picked.then ?? then;
    }
    if (talk.after) await this.ui.say(name, talk.after, face);
    if (sets) this.raise(sets);
    if (talk.visit) await this.visited(talk.visit);
    if (talk.card) await this.showCard(talk.card);
    this.redraw();
    return then && this.perform(then, npc);
  }

  /** What comes after the talking. Whatever takes you somewhere else has to wait until you have put the paper down. */
  private async perform(then: Outcome, npc?: NpcId): Promise<Outcome | undefined> {
    switch (then) {
      case 'more':
      case 'beast':
      case 'rematch':
      case 'duel': return then;
      case 'sootkitJoins': await this.join(createCreature(SOOTKIT.species, SOOTKIT.level, 'company', SOOTKIT.gifts)); break;
      case 'shop': await this.menus.openShop(); break;
      case 'vows': await this.ui.say('', this.writeVows()); break;
      case 'plea': if (npc) await this.pieces.plea(npc); break;
      case 'riddle': return npc && isBeast(npc) && (await this.pieces.riddle(npc)) ? 'more' : undefined;
      case 'catLeaves': await this.pieces.catLeaves(); break;
      case 'catWakes': await this.pieces.catWakes(); break;
      case 'catJoins': await this.pieces.catJoins(); break;
      case 'letter': await this.pieces.letter(); break;
      case 'night': await this.pieces.night(); break;
      case 'heads': await this.pieces.heads(); break;
      case 'askAround': await this.boatshed.askAround(); break;
      case 'cogs': await this.boatshed.cogs(); break;
      default: await this.works.run(then);
    }
    return undefined;
  }

  /** Something has happened, and from now on it has always happened. */
  raise(flag: Flag): void {
    if (this.session.flags[flag]) return;
    this.session.flags[flag] = true;
    // Right behind you, and very casual about it.
    if (flag === 'lookedBack') this.cat.cell = neighbour(this.session.cell, 'down');
    const thanks = THANKS[flag];
    if (thanks) this.collect(thanks);
  }

  faceOf(npc: NpcId): Face | undefined {
    if (npc === 'oxbough' || npc === 'shadeOx') return undefined;
    const { creature } = this.spotOf(npc);
    return creature ? creatureFace(creature) : personFace(looksLike(npc as PersonNpc));
  }

  private async duel(rival: ChallengerId): Promise<void> {
    this.rival = rival;
    const { party, flags } = this.session;
    // Said out loud. Rules that change behind your back are the worst kind.
    const awe = aweOf(rival, party);
    if (awe) await this.ui.say('', [t().legends.awe(awe * AWE)]);
    const [first, ...reserve] = teamOf(rival, party);
    const { modifiers } = this;
    const lesson = flags[won(rival)] ? 1 : FIRST_DUEL;
    return this.startBattle(first!, { foe: challenger(rival).foe, reserve, modifiers: { ...modifiers, xpRate: modifiers.xpRate * lesson } });
  }

  /** Three against three, and by their rules. You choose who goes in, and then they bring somebody of the same size. */
  private async rematch(keeper: RematchId): Promise<void> {
    let chosen: number[] | undefined;
    await this.pause(async () => {
      chosen = await chooseThree(this.ui, this.session.party);
    });
    if (!chosen) return;
    const { party, flags } = this.session;
    const three = chosen.map((index) => party[index]!);
    const awe = aweOf(keeper, three);
    if (awe) await this.ui.say('', [t().legends.awe(awe * AWE)]);
    this.trial = { keeper, chosen };
    const [first, ...reserve] = rematchTeam(keeper, three);
    const { modifiers } = this;
    const lesson = flags[bested(keeper)] ? 1 : FIRST_DUEL;
    return this.startBattle(first!, { foe: 'rival', maneuver: rematch(keeper).maneuver, reserve, modifiers: { ...modifiers, xpRate: modifiers.xpRate * lesson } }, undefined, undefined, three);
  }

  /** It comes alone, and under its own sky. Whoever wins, it will be there again, until it is with you. */
  private faceBeast(id: BeastId): Promise<void> {
    this.beast = id;
    const gifts = rollGifts(Math.random, LEGENDARY_TALENT);
    return this.startBattle(seasoned(createCreature(id, beast(id).level, pick(WANTS, Math.random), gifts), Math.random), { foe: 'legend' }, beast(id).sky);
  }

  /** The first win is paid, and changes something in the world. After that it is practice. */
  private async winDuel(rival: ChallengerId): Promise<void> {
    const flag = won(rival);
    const { flags } = this.session;
    if (flags[flag]) return;
    this.talkingTo = rival;
    await this.ui.say(speaker(rival), concede(rival, this.session), this.faceOf(rival));
    this.talkingTo = undefined;
    flags[flag] = true;
    const { prize } = challenger(rival);
    this.collect(prize);
    if (rival === 'tollwether') meet(this.session, 'tollwether');
    const isKeeper = (KEEPERS as readonly ChallengerId[]).includes(rival);
    if (isKeeper) this.session.board = freshBoard();
    // Whoever was in the way has a reason to move now, and the cat has seen it coming.
    this.buildWorld(this.cat.cell);
    await this.ui.say('', [this.describe(prize), ...(isKeeper ? [t().wonders.bridge] : [])]);
    if (rival === 'tollwether') await this.showCard(t().story.chapterThreeEnd);
  }

  /** Same here: paid once. Nothing in the world changes, because nobody was in anybody's way. */
  private async winRematch(keeper: RematchId): Promise<void> {
    const flag = bested(keeper);
    if (this.session.flags[flag]) return;
    const { prize } = rematch(keeper);
    this.talkingTo = keeper;
    await this.ui.say(speaker(keeper), t().challenges.keepers[keeper].beaten, this.faceOf(keeper));
    this.talkingTo = undefined;
    this.session.flags[flag] = true;
    this.collect(prize);
    await this.ui.say('', [this.describe(prize)]);
  }

  collect({ points = 0, nails = 0, vows = {}, items = {} }: Partial<Prize>): void {
    const { session } = this;
    session.skills.points += points;
    session.nails += nails;
    for (const kind of Object.keys(vows) as VowKind[]) session.vows[kind] += vows[kind]!;
    for (const item of Object.keys(items) as ItemId[]) session.items[item] += items[item]!;
  }
  /** What somebody gives you, in words. */
  describe(prize: Prize): string {
    return t().story.duel.prize(this.partsOf(prize).join(', '));
  }
  partsOf({ points = 0, nails = 0, vows = {}, items = {} }: Partial<Prize>): string[] {
    const { duel } = t().story;
    return [
      ...(points > 0 ? [duel.points(points)] : []),
      ...(nails > 0 ? [duel.nails(nails)] : []),
      ...(Object.keys(vows) as VowKind[]).map((kind) => duel.vows(vows[kind]!, kind)),
      ...(Object.keys(items) as ItemId[]).map((item) => `${items[item]} × ${t().items[item].name}`),
    ];
  }

  /** Somebody joins without a battle. */
  private async join(creature: Creature): Promise<void> {
    const { party, lodge } = this.session;
    meet(this.session, creature.species);
    if (party.length < placesIn(this.session.flags)) party.push(creature);
    else lodge.push(creature);
    this.buildWorld(this.cat.cell);
    await this.reveal(creature);
    if (lodge.includes(creature)) await this.ui.say('', [t().team.sentHome(creature.species)]);
  }

  /** Somebody has noticed that you were here. On one of those days it is reason enough. */
  private async visited({ friend, joins }: NonNullable<Talk['visit']>): Promise<void> {
    const { visits, party, lodge } = this.session;
    visits[friend] = (visits[friend] ?? 0) + 1;
    if (!joins) return;
    this.raise(befriended(friend));
    const { species, want, gifts } = FRIENDS[friend];
    await this.join(createCreature(species, levelOfFriend(friend, Math.max(...[...party, ...lodge].map(({ level }) => level))), want, gifts));
  }

  /** There is nothing in front of you, and somebody next to you. */
  private async pat(): Promise<void> {
    const { cat, session } = this;
    if (this.catStays || cat.carried || !directionTo(session.cell, cat.cell)) return;
    const { visits } = session;
    const time = (visits.cat = (visits.cat ?? 0) + 1);
    const says = t().secrets.cat;
    // Everything once, and after that the last three in turn.
    await this.ui.say('', [says[time <= says.length ? time - 1 : says.length - 3 + ((time - says.length - 1) % 3)]!]);
    if (time === BISCUIT_AT) this.collect({ items: { biscuit: 1 } });
  }

  /** What day it is where you are. Asked once, at the door of the Guild, and only if nobody else has something to say there. */
  private async celebrate(today = new Date()): Promise<void> {
    const day = holidayOn(today);
    const { surprises } = this.session;
    if (!day || surprises.includes(onceA(day, today))) return;
    surprises.push(onceA(day, today));
    this.collect(HOLIDAYS[day].gift);
    await this.wait(400);
    await this.ui.say('', t().secrets.days[day]);
  }

  /** What somebody is worth is a secret until they are on your side. */
  private async reveal(creature: Creature): Promise<void> {
    await this.ui.say('', [t().info.revealed(creature.species)]);
    await this.menus.openInfo(creature, true);
  }

  private async intro(): Promise<void> {
    await this.ui.opening();
    await this.ui.say('', [...t().story.intro, t().story.controls[this.ui.hasPad ? 'pad' : 'keys']]);
    this.session.flags.introSeen = true;
  }

  /** Runs something that takes control away from the player, then hands it back and saves. */
  private async pause(scene: () => Promise<unknown>): Promise<void> {
    this.busy = true;
    this.route = [];
    await scene();
    this.redraw();
    if (this.field.ground(this.session.cell) === 'water' && !canDo('ferry', this.session)) {
      await this.ui.say('', [t().wonders.adrift]);
      await this.startOver();
    }
    this.busy = false;
    this.freeSince = this.time.now;
    this.refresh();
  }

  refresh(): void {
    const { party, flags, view, map } = this.session;
    const goal = objective(this.session);
    this.ui.renderHud(party, goal.text, view, this.menus.toSpend(), hasGap(flags) ? t().later.leaving.slot : undefined);
    this.worldCamera.sync(this.session);
    const spot = this.markerSpot(goal);
    this.marker.setVisible(!!spot && !MAPS[map].silent);
    if (spot) this.marker.setPosition(spot.x, spot.y).setDepth(MARKER_DEPTH);
    saveSession(this.session);
  }

  /** Over somebody's head, over a thing, or over the first door on the way there. */
  private markerSpot({ npc, at }: Objective): Cell | undefined {
    const sprite = npc && this.people.get(npc);
    if (sprite) return { x: sprite.x, y: sprite.y - (this.spotOf(npc).size ? 62 : 22) };
    const { map, flags } = this.session;
    const goal = npc ? whereIs(npc, this.session) : at;
    if (!goal) return undefined;
    if (goal.map === map) return goal.cell && this.above(goal.cell, 20);
    const door = wayTo(map, goal.map, flags);
    return door && this.above(door.at, 'dJ'.includes(this.tile(door.at)) ? 36 : 0);
  }
  private above(cell: Cell, height: number): Cell {
    const { x, y } = this.projection.toScreen(cell);
    return { x, y: y - height };
  }

  healParty(): void {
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

  /** Everybody you ever asked, one wall, and one night. */
  holdTheWall(): Promise<void> {
    const { party, lodge } = this.session;
    this.marker.setVisible(false);
    return new NightOnTheDam(this, this.ui, [...party, ...lodge], readyFor(this.session)).perform();
  }
  setNight(night: OverworldScene['night']): void {
    this.night = night;
  }
  screenOf(cell: Cell): Cell {
    return this.projection.toScreen(cell);
  }
  spriteOf(npc: NpcId): Phaser.GameObjects.Sprite | undefined {
    return this.people.get(npc);
  }
  heroSpot(): Cell {
    return { x: this.player.x, y: this.player.y };
  }
  catSpot(): Cell {
    return this.projection.toScreen(this.cat.cell);
  }

  async showEvolution(from: SpeciesId, into: SpeciesId): Promise<void> {
    this.ui.showHud(false);
    await prepareIllustrationActions([from, into]);
    await new Promise<void>((done) => {
      this.scene.launch('evolution', { from, into, done } satisfies EvolutionData);
      this.scene.bringToTop('evolution');
    });
    this.ui.showHud(true);
  }

  async restart(): Promise<boolean> {
    const text = t().restart;
    const yes = await this.ui.choose(canKeep() ? text.prompt : text.promptLost, [
      { label: text.no, value: false },
      { label: text.yes, value: true },
    ]);
    if (!yes) return false;
    this.swap(newSession(), START.cat);
    await this.intro();
    return true;
  }

  /** Somewhere else in time. */
  async resume(session: Session): Promise<void> {
    this.cameras.main.fadeOut(160, 35, 38, 58);
    await this.wait(180);
    this.swap(session, catCell(session.map, session.cell, session.flags));
    this.cameras.main.fadeIn(200, 35, 38, 58);
    await this.wait(240);
    if (session.flags.introSeen) await this.ui.say('', [t().saves.loaded]);
    else await this.intro();
  }

  /** Whatever was going on here is put away first. How you look at the valley is about you, and not about the saga. */
  private swap(session: Session, cat: Cell): void {
    keep('before', this.session);
    this.session = { ...session, view: this.session.view };
    this.forget();
    this.facing = 'down';
    // Nobody has said anything yet.
    this.heard.clear();
    this.steps = [];
    this.losses = 0;
    this.buildWorld(cat);
  }

  // ---------------------------------------------------------------- battles

  private async startBattle(wild: Creature, how: Pick<BattleSetup, 'foe'> & Partial<Pick<BattleSetup, 'reserve' | 'modifiers' | 'maneuver'>>, sky?: Sky, previous?: Status, team: readonly Creature[] = this.session.party): Promise<void> {
    this.busy = true;
    this.route = [];
    this.marker.setVisible(true).setPosition(this.player.x, this.player.y - 21).setDepth(this.player.depth + 1);
    // The battle waits for these two. Until the curtain is down, that costs nothing.
    const first = team.find(({ hp }) => hp > 0);
    void prepareIllustrationActions([wild.species, ...(first ? [first.species] : [])]);
    warmIllustrations((how.reserve ?? []).map(({ species }) => species));
    await this.wait(420);
    this.cameras.main.fadeOut(240, 35, 38, 58);
    await this.wait(260);
    this.ui.showHud(false);
    const foes = [wild, ...(how.reserve ?? [])];
    const history = encounterHistory(foes, this.session);
    // A peaceful invitation may already have recorded this very encounter.
    if (previous !== undefined) history[wild.species] = previous;
    for (const { species } of foes) see(this.session, species);
    const setup: BattleSetup = {
      reserve: [],
      modifiers: this.modifiers,
      ...how,
      vows: this.session.vows,
      items: this.session.items,
    };
    const { flags, map } = this.session;
    const data: BattleData = {
      party: [...team],
      wild,
      setup,
      history,
      sky: sky ?? sceneryAt(map, this.session.cell, flags),
      ...(!sky && { air: this.ambience.air }),
      lessons: { boost: !flags.boostExplained, saving: !flags.savingExplained, stats: !flags.statsExplained, vows: !flags.vowsExplained },
      onLesson: (lesson) => (flags[`${lesson}Explained`] = true),
    };
    this.scene.launch('battle', data);
    this.scene.sleep();
  }

  private async afterBattle(result: BattleState): Promise<void> {
    // Keys released during the battle never told this scene, so forget them all.
    this.input.keyboard?.resetKeys();
    const places = placesIn(this.session.flags);
    const { trial } = this;
    this.trial = undefined;
    const everybody = trial ? backTogether(this.session.party, trial.chosen, result.party) : result.party;
    this.session.party = everybody.slice(0, places);
    this.session.vows = result.vows;
    this.session.items = result.items;
    this.session.nails += result.nails;
    const sentHome = everybody.slice(places);
    this.session.lodge.push(...sentHome);
    const { rival, beast: legend } = this;
    this.rival = this.beast = undefined;
    // A duel has its own prize. Practice pays in experience, or the quickest way to learn anything would be to beat Wilmot forty times.
    if (!rival && !trial && (result.phase === 'won' || result.phase === 'recruited')) {
      const isNew = result.phase === 'recruited' && !this.session.met.includes(result.wild.species);
      this.session.skills = afterFight(this.session.skills, isNew);
    }
    if (result.phase === 'recruited') meet(this.session, result.wild.species);
    if (result.phase === 'recruited' && legend) this.raise(joined(legend));
    this.redraw();
    this.session.stepsSinceBattle = 0;
    this.ui.showHud(true);
    this.refresh();
    this.cameras.main.fadeIn(260, 35, 38, 58);
    if (result.phase === 'lost') {
      this.healParty();
      goTo(this.session, this.session.rest.map, this.session.rest.cell);
      this.buildWorld();
      const { indoor: indoors } = MAPS[this.session.map];
      return this.pause(() => this.ui.say('', indoors ? t().world.wakeUpAtStove : t().world.wakeUp));
    }
    const joinedUs = result.phase === 'recruited' ? result.party.at(-1) : undefined;
    return this.pause(async () => {
      if (rival && result.phase === 'won') await this.winDuel(rival);
      if (trial && result.phase === 'won') await this.winRematch(trial.keeper);
      if (legend && result.phase === 'won') await this.ui.say('', t().legends.beasts[legend].stays);
      if (legend && joinedUs) await this.ui.say('', t().legends.beasts[legend].joined);
      if (joinedUs?.species === LEGENDARY.species) await this.ui.say('', t().story.legendaryJoined);
      if (joinedUs) await this.reveal(joinedUs);
      const left = joinedUs && (await this.menus.offerGoodbye(joinedUs));
      for (const one of sentHome) {
        if (!left || one !== joinedUs) await this.ui.say('', [t().team.sentHome(one.species)]);
      }
      await this.menus.checkMoves();
      await this.menus.checkGrowth();
    });
  }

  wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve));
  }

  // ---------------------------------------------------------------- drawing

  /** Everything the story can change about where you are standing. */
  private get picture(): string {
    const { map, flags } = this.session;
    const people = NPC_IDS.flatMap((id) => {
      const spot = whereIs(id, this.session);
      return spot?.map === map ? [`${id}${spot.creature}${spot.cell.x},${spot.cell.y}`] : [];
    });
    return [map, editionOf(map, flags), seasonOf(map, flags), isGateOpen(map, flags), !this.catStays, ...people, ...treasuresOn(map, this.session).map(treasureId), ...wildlifeSites(map, flags, this.session.lamps).map(({ cell }) => `wild${cell.x},${cell.y}`), trailOf(this.session)].join('/');
  }
  redraw(): void {
    if (this.picture === this.drawn) return;
    // Somebody may have opened a hole where you were standing.
    if (this.field.ground(this.session.cell) === 'none') this.session.cell = { ...neighbour(this.session.cell, 'down') };
    this.buildWorld(this.cat.cell);
  }

  /** Even if nothing in the story has changed. Everybody stays where they are. */
  repaint(): void {
    this.buildWorld(this.cat.cell);
  }

  /** Throws the picture away and draws it again from the session. Simple, and fast enough for a map this size. */
  buildWorld(cat: Cell = this.session.cell): void {
    this.drawn = this.picture;
    this.events.emit('drawn');
    for (const object of this.world) {
      this.tweens.killTweensOf(object);
      object.destroy();
    }
    this.world = [];
    this.tufts.clear();
    this.trees.clear();
    this.rustling = [];
    this.people.clear();
    this.folk.clear();
    this.living = [];
    clearLivingWorld(this);
    this.wheel = undefined;
    this.falls = [];
    this.hoard = [];

    this.buildGround();
    tilesOf(this.session.map, this.session.flags).forEach((row, y) => [...row].forEach((tile, x) => this.buildTile(tile as Tile, { x, y })));
    for (const id of NPC_IDS) {
      const spot = whereIs(id, this.session);
      if (spot?.map === this.session.map) this.people.set(id, this.buildNpc(id, spot));
    }
    this.obstacles.build(this.session, this.isSnowy);
    for (const treasure of treasuresOn(this.session.map, this.session)) this.hoard.push({ treasure, image: this.buildTreasure(treasure) });
    for (const site of this.wildlife) this.buildWildlifeSign(site);
    if (this.session.map === 'road') for (const relay of RELAYS) this.buildRelay(relay);
    this.buildPlayer();
    this.buildCat(cat);
    this.buildDouble();
    this.notice();
    this.sniff();

    this.marker = this.track(this.add.image(0, 0, look.prop(this, 'marker')).setOrigin(0.5, 1).setScale(FINE));
    if (!calm()) {
      this.tweens.add({ targets: this.marker, scaleY: 0.85 * FINE, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    this.settleSky();
    this.ui.showHud(!MAPS[this.session.map].silent, true);
    this.worldCamera.follow(this.session, this.player);
    this.refresh();
    this.expect();
  }

  private settleSky(): void {
    const { map, cell, flags, lamps } = this.session;
    this.ambience.settle({
      map,
      place: MAPS[map].indoor ? undefined : sceneryAt(map, cell, flags),
      // The night on the dam has a light of its own.
      air: () => (this.night ? undefined : airOver(this.session.map, this.session.flags, Date.now())),
      lights: nightLights(map, flags, lamps).map(({ cell: spot, radius }) => ({ ...this.projection.toScreen(spot), size: radius * 2.4 * TILE })),
    });
  }

  /** Whoever could fight here soon is fetched while you look around. Whoever stands here goes first: they would like to blink. */
  private expect(): void {
    this.time.delayedCall(1200, () => {
      const { party, map, flags } = this.session;
      warmIllustrations([...party.map(({ species }) => species), ...locals(map, flags)]);
    });
  }

  /** Little traces of wildlife, rather than a badge over the map. All are legible without animation. */
  private buildWildlifeSign({ mark: clue, cell: bank, sign }: WildlifeSite): void {
    // A little track at the trunk stays visible even when the tree cannot move.
    if (sign === 'tree') {
      const tree = this.trees.get(`${clue.x},${clue.y}`);
      if (tree) this.rustling.push({ tree, phase: hash(clue.x, clue.y, 37) * 4400 });
    }
    const cell = sign === 'tree' ? bank : clue;
    const { x, y } = this.projection.toScreen(cell);
    const mark = this.track(this.add.graphics()).setPosition(x, y).setDepth(GROUND_DEPTH + 4);
    if (sign === 'ripples') {
      // Broken, softly coloured wakes. The centre of the water tile keeps them away from the bank.
      mark.lineStyle(0.65, 0x254f69, 0.45);
      mark.beginPath().moveTo(-4.4, 0.2).lineTo(-2.8, 1.5).lineTo(-0.2, 1.9).lineTo(2.3, 1.4).strokePath();
      mark.lineStyle(0.75, 0xafcdd2, 0.65);
      mark.beginPath().moveTo(-4.5, -0.5).lineTo(-2.4, -1.7).lineTo(0.2, -2).lineTo(2.6, -1.4).strokePath();
      mark.beginPath().moveTo(0.5, 2.4).lineTo(3.4, 1.7).lineTo(5, 0.4).strokePath();
      mark.lineStyle(0.6, 0x91b6bf, 0.5).lineBetween(-1.6, 0.2, 1.4, -0.2);
      return;
    }
    const { map, flags } = this.session;
    const season = seasonOf(map, flags);
    const cave = MAPS[map].cave;
    const soil = this.isSnowy ? 0x8097aa : cave ? 0x666069 : season === 'autumn' ? 0x806344 : 0x4e6240;
    const light = this.isSnowy ? 0xd8e2e8 : cave ? 0x9b8b79 : season === 'autumn' ? 0xc3ac77 : 0x9ca779;
    if (sign === 'burrow') {
      // A scuffed patch of earth with a small uneven opening and a little loose soil.
      mark.fillStyle(soil, 0.48).fillEllipse(-0.4, 1.1, 8, 4.1);
      mark.fillStyle(light, 0.52).fillEllipse(-1.2, 1.6, 6.5, 2.4);
      mark.fillStyle(cave ? 0x302a34 : 0x3e382b, 0.8).fillEllipse(0.3, -0.2, 4.8, 2.7);
      mark.fillStyle(soil, 0.55).fillCircle(-4.5, 1.5, 0.7).fillCircle(3.4, 2.4, 0.5).fillCircle(4.5, 1, 0.5);
    } else {
      // Small, staggered impressions in the grass or snow, with no background disc.
      for (const [dx, dy] of [[-2.7, 2], [1.1, -2.4]] as const) {
        mark.fillStyle(soil, 0.7).fillEllipse(dx, dy + 0.7, 2.7, 1.8);
        mark.fillCircle(dx - 1, dy - 0.6, 0.5).fillCircle(dx + 0.1, dy - 1.1, 0.55).fillCircle(dx + 1.1, dy - 0.5, 0.45);
        mark.fillStyle(light, 0.42).fillEllipse(dx + 0.5, dy + 1.5, 2.1, 0.5);
      }
    }
  }

  /** Brass lenses are sunk into the existing walking surface. They never obstruct movement. */
  private buildRelay(relay: Relay): void {
    const { x, y } = this.projection.toScreen(relay.beacon);
    const lit = relayLit(relay, this.session.lamps);
    const lens = this.track(this.add.graphics()).setPosition(x, y).setDepth(y - 1);
    lens.fillStyle(0x302a25).fillEllipse(0, 0, 16, 10);
    lens.lineStyle(1.3, 0xc3a267).strokeEllipse(0, 0, 14, 8);
    lens.fillStyle(lit ? 0xffe6a3 : 0x70858a).fillEllipse(0, 0, 9, 5);
    lens.lineStyle(1, lit ? 0xfff6d2 : 0xa2b4b1).lineBetween(-3, 1, 3, -1);
  }

  private buildGround(): void {
    const { map, view, flags } = this.session;
    const { key, plane, rise } = ground(this, map, view, flags);
    // The picture starts at the outer corner of the first tile, and positions are in the middle of one.
    const left = view === 'iso' ? -plane.height * FINE : -TILE / 2;
    this.track(this.add.image(left, -TILE / 2 - rise * FINE, key).setOrigin(0).setScale(FINE).setDepth(GROUND_DEPTH));
    if (calm()) return;
    this.glitter(plane);
    this.cascade(map);
  }

  /** One picture per fall, running down in front of the painted one, and a bit of mist where it lands. */
  private cascade(map: MapId): void {
    const at = (x: number, y: number) => this.tile({ x, y }) === '|';
    tilesOf(map, this.session.flags).forEach((row, y) => [...row].forEach((_, x) => {
      if (!at(x, y) || at(x - 1, y) || at(x, y - 1)) return;
      let [wide, high] = [1, 1];
      while (at(x + wide, y)) wide++;
      while (at(x, y + high)) high++;
      const iso = this.session.view === 'iso';
      // From the corner, the river comes over the first row of rocks, and everything after that falls where a ledge ends.
      const [edge, tall] = y === 0 ? [0.5, SPRING] : [y - 0.5, high * T];
      const from = this.projection.toScreen({ x: x - 0.5, y: edge });
      if (y === 0) from.y -= SPRING * FINE;
      const foot = [0, wide - 1].map((dx) =>
        iso ? { x: from.x + (dx + 0.5) * TILE, y: from.y + tall * FINE + (dx + 0.5) * (TILE / 2) } : this.projection.toScreen({ x: x + dx, y: y + high - 0.5 }));
      const line = new Phaser.Geom.Line(foot[0]!.x, foot[0]!.y, foot[1]!.x, foot[1]!.y);
      this.track(this.add.particles(0, 0, texture.puff, {
        frequency: 240, lifespan: 1900, speedY: { min: -11, max: -4 }, speedX: { min: -4, max: 4 }, scale: { start: 0.25, end: 0.9 }, alpha: { start: 0.4, end: 0 }, advance: 1900,
        emitZone: { type: 'random', source: { getRandomPoint: (point) => line.getRandomPoint(point as Phaser.Math.Vector2) } },
      }).setDepth(GROUND_DEPTH + 3));
      if (iso) {
        const water = this.track(this.add.image(from.x, from.y, flow(this, wide * T, tall), 0).setOrigin(0).setScale(FINE).setDepth(GROUND_DEPTH + 2));
        this.falls.push((now) => water.setFrame(Math.floor(now / 40) % FLOW, false, false));
        return;
      }
      const { x: left, y: top } = this.projection.toScreen({ x, y });
      const fall = this.add.tileSprite(left - TILE / 2, top - TILE / 2 + 2, wide * T, high * T - 12, texture.cascade);
      this.track(fall.setOrigin(0).setScale(FINE).setDepth(GROUND_DEPTH + 2));
      this.falls.push((now) => void (fall.tilePositionY = -now * 0.1));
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

  private get isSnowy(): boolean {
    const { map, flags } = this.session;
    return !MAPS[map].indoor && seasonOf(map, flags) === 'winter';
  }

  private buildTile(tile: Tile, cell: Cell): void {
    const { view, map, lamps, flags } = this.session;
    const season = seasonOf(map, flags);
    const snowy = this.isSnowy;
    const { x, y } = this.projection.toScreen(cell);
    const tint = groundTint(map, cell);
    // Anything standing on the ground is sorted by its screen y: lower on screen = closer to the camera.
    const stand = (key: string, dx = 0, dy = 0, foot = 5) =>
      this.track(this.add.image(x + dx, y + dy + foot, key).setOrigin(0.5, 1).setScale(FINE).setDepth(y + dy)).setTint(tint);

    const house = buildingAt(map, cell, view, flags);
    if (house && !(tile === 'G' && isGateOpen(map, flags))) this.buildHouse(house, cell);
    if (tile === '^') {
      const { key, anchor } = rock(this, view, hash(cell.x, cell.y), openSides(map, cell, view, flags), snowy);
      this.place(key, anchor, cell).setDepth(y);
    }
    if (tile === 'T') {
      const [dx, dy] = [Math.round(hash(cell.x, cell.y, 1) * 4 - 2), Math.round(hash(cell.x, cell.y, 2) * 3 - 1)];
      const tree = stand(look.tree(this, treeAt(cell, season, map)), dx, dy, 6).setFlipX(hash(cell.x, cell.y, 5) > 0.5);
      this.trees.set(`${cell.x},${cell.y}`, tree);
      // Where the trees end there is room for something smaller.
      const kind = fringeBushAt(map, cell, flags);
      if (kind !== undefined) stand(look.bush(this, kind, snowy), hash(cell.x, cell.y, 7) > 0.5 ? 6 : -6, 3);
    }
    const prop = propAt(tile);
    if (prop) stand(look.prop(this, prop, snowy));
    if (tile === '*') stand(look.prop(this, lamps.includes(lampId(map, cell)) ? 'lampLit' : 'lamp', snowy));
    if (tile === 'w') {
      const { key, anchor } = wheelAt(this, view, 0, snowy);
      // The mill was there first, but the wheel is on this side of it.
      this.wheel = this.place(key, anchor, cell).setDepth(y + 1);
    }
    const tuft = tuftAt(tile);
    if (!tuft) return;
    // Under a roof it is always the same time of year.
    const sheet = look.grass(this, tuft, MAPS[map].indoor ? 'summer' : season);
    const blades = tuftsAt(map, cell, flags).map(({ dx, dy, frame, flip }) => {
      const at = this.projection.toScreen({ x: cell.x + dx, y: cell.y + dy });
      return stand(sheet, at.x - x, at.y - y, 3).setFrame(String(frame)).setScale(GROWN.scale).setOrigin(0.5, GROWN.feet).setFlipX(flip);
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
    const { key, anchor } = building(this, name, view, this.isSnowy);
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
    // Out of your way quickly, to the left and to the right, and then back at its own pace. What is in front of you lies down a little.
    blades.forEach((blade, i) => {
      this.tweens.killTweensOf(blade);
      const [side, front] = [i % 2 ? 1 : -1, i > 1];
      this.tweens.chain({
        targets: blade,
        tweens: [
          { angle: side * (front ? 24 : 15), scaleY: GROWN.scale * (front ? 0.8 : 0.92), duration: 110, ease: 'Sine.out' },
          { angle: side * -4, scaleY: GROWN.scale * 1.03, duration: 260, ease: 'Sine.inOut' },
          { angle: 0, scaleY: GROWN.scale, duration: 240, ease: 'Sine.inOut' },
        ],
      });
    });
  }

  private buildNpc(id: NpcId, { creature, looksAway, cell, size }: Npc): Phaser.GameObjects.Sprite {
    const { flags } = this.session;
    if (id === 'oxbough') return this.buildOxbough(cell, size!, flags.damMended);
    if (id === 'shadeOx') return this.pale(this.buildOxbough(cell, size!, flags.toldOx));
    if (id === 'gatekeeper') return this.buildBeast('cerberest', cell, size!);
    if (isBeast(id)) return this.buildBeast(id, cell, size!);
    const { x, y } = this.projection.toScreen(cell);
    // Only one of them would sit on a desk.
    const up = this.tile(cell) === 'D' ? 11 : 0;
    if (!up) this.track(this.add.image(x, y + 3, texture.shadow).setScale(FINE).setDepth(y - 0.5));
    const sprite = this.track(creature ? this.buildCreature(creature, x, y + 4 - up) : this.buildPerson(id as PersonNpc, x, y + 4, looksAway)).setDepth(y + (up ? 1 : 0));
    if (shadeOf(id) || id === 'founder') this.pale(sprite);
    // Different creatures and people breathe at different rates; neighbours need not move together.
    breathe(this, sprite, creature ? 'creature' : 'person', hash(cell.x, cell.y, 13) * 900, creature ? stageOf(creature) : 0);
    return sprite;
  }

  private pale(sprite: Phaser.GameObjects.Sprite): Phaser.GameObjects.Sprite {
    return sprite.setTint(PALE.tint).setAlpha(PALE.alpha);
  }

  /** It takes up ten tiles, and it breathes about a quarter as often as everybody else. */
  private buildOxbough({ x: left, y: top }: Cell, [wide, deep]: readonly [number, number], asleep: boolean): Phaser.GameObjects.Sprite {
    const { x, y } = this.projection.toScreen({ x: left + (wide - 1) / 2, y: top + deep - 1 });
    const sprite = this.track(this.add.sprite(x, y + 6, look.oxbough(this, asleep))).setOrigin(0.5, OXBOUGH_FEET).setScale(OXBOUGH_SCALE).setDepth(y);
    this.track(this.add.image(x, y + 1, texture.bigShadow).setDisplaySize(wide * TILE * 1.15, deep * TILE).setDepth(y - 0.5).setTint(0x141a2e).setAlpha(0.45));
    breathe(this, sprite, 'oxbough');
    return sprite;
  }

  /** You see the light first. It breathes slowly, and so does everything around it. */
  private buildBeast(id: BeastId, { x: left, y: top }: Cell, [wide, deep]: readonly [number, number]): Phaser.GameObjects.Sprite {
    const { x, y } = this.projection.toScreen({ x: left + (wide - 1) / 2, y: top + deep - 1 });
    const { aura } = BATTLERS[id];
    const tint = parseInt(aura.slice(1), 16);
    const light = (size: number, alpha: number, up: number) =>
      this.track(this.add.image(x, y - up, texture.glow).setDisplaySize(size, size).setTint(tint).setAlpha(alpha).setBlendMode(Phaser.BlendModes.ADD).setDepth(y - 0.4));
    const glows = [light(TILE * 9, 0.55, TILE * 1.2), light(TILE * 5, 0.7, TILE * 1.4)];
    this.track(this.add.image(x, y + 3, texture.bigShadow).setDisplaySize(wide * TILE * 1.5, TILE * 1.1).setDepth(y - 0.5).setTint(0x141a2e).setAlpha(0.5));
    const sprite = this.track(this.buildCreature(id, x, y + 5)).setScale(BEAST_SCALE).setDepth(y);
    if (calm()) return sprite;
    breathe(this, sprite, 'legend');
    this.tweens.add({ targets: glows, alpha: 0.28, duration: 1900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    // Sparks, each on its own way up. They start all over the place, so it never looks like a fountain.
    for (let i = 0; i < 9; i++) {
      const spark = this.track(this.add.image(x + (hash(i, 1, 151) - 0.5) * wide * TILE * 1.6, y, texture.star).setScale(0.3 + hash(i, 2, 151) * 0.3).setTint(tint).setDepth(y + 1).setAlpha(0));
      this.tweens.add({ targets: spark, y: y - TILE * (3 + hash(i, 3, 151) * 2), alpha: { from: 1, to: 0 }, angle: 180, duration: 2200 + hash(i, 4, 151) * 1400, delay: hash(i, 5, 151) * 2600, repeat: -1 });
    }
    return sprite;
  }

  /** A chest for what there is only a handful of, a bundle for the rest. What is buried is only a glint, and only from close by. */
  private buildTreasure(treasure: Treasure): Phaser.GameObjects.Image | Phaser.GameObjects.Container {
    const { x, y } = this.projection.toScreen(treasure.cell);
    if (treasure.buried) {
      const [glow, star] = [this.add.image(0, 0, texture.glow).setScale(0.5).setTint(0xffd35c), this.add.image(0, 0, texture.star).setScale(0.62)];
      if (!calm()) {
        this.tweens.add({ targets: star, scale: 0.3, angle: 90, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        this.tweens.add({ targets: glow, alpha: 0.4, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      }
      return this.track(this.add.container(x, y - 2, [glow, star]).setDepth(y + TILE / 2).setVisible(false));
    }
    this.track(this.add.image(x, y + 3, texture.shadow).setScale(FINE).setDepth(y - 0.5));
    if (isRare(treasure)) {
      const { key, anchor } = building(this, 'chest', this.session.view, this.isSnowy);
      return this.place(key, anchor, treasure.cell).setDepth(y);
    }
    return this.track(this.add.image(x, y + 5, look.prop(this, 'bundle', this.isSnowy)).setOrigin(0.5, 1).setScale(FINE).setDepth(y));
  }

  private buildCreature(species: SpeciesId, x: number, y: number): Phaser.GameObjects.Sprite {
    const key = look.creature(this, species);
    const sprite = this.add.sprite(x, y, key).setOrigin(0.5, feetOf(this, key)).setScale(PAINTED.scale);
    this.living.push(new LivingCreature(this, sprite, species, false, true, Math.round(x + y)));
    return sprite;
  }
  private buildPerson(id: PersonNpc, x: number, y: number, looksAway = false): Phaser.GameObjects.Sprite {
    const person = new Person(this, looksLike(id), x, y, looksAway ? 'up' : 'down');
    if (id === 'narcissus') person.sprite.setTint(0xa6e0f0).setAlpha(0.86);
    this.folk.set(id, person);
    return person.sprite;
  }

  /** The container and planted feet move together; only a gap-crossing wonder lifts the body. */
  private buildPlayer(): void {
    const { x, y } = this.projection.toScreen(this.session.cell);
    this.hero = new Person(this, 'player', 0, FEET);
    this.passenger = new Cat(this, FEET - SHOULDERS);
    this.passenger.image.setScale(this.passenger.image.scale * 0.86).setVisible(false);
    this.mount = this.add.image(0, FEET, texture.shadow).setScale(PAINTED.scale).setVisible(false);
    this.player = this.track(this.add.container(x, y, [this.add.image(0, 3, texture.shadow).setScale(FINE), this.mount, this.hero.sprite, this.passenger.image]).setDepth(y));
    this.face(this.facing);
    if (this.field.ground(this.session.cell) === 'water') this.saddle('ferry');
  }

  private buildDouble(): void {
    const { double } = this.field;
    this.double = double && new Double({ scene: this, projection: this.projection, track: (object) => this.track(object), seen: (direction) => this.seen(direction) }, double.cell, double.turn(this.facing));
  }

  private buildCat(start: Cell): void {
    const { cell: you } = this.session;
    const { field } = this;
    const isOpen = this.openIn(field);
    const beside = same(start, you) || !isOpen(start) ? followStep(you, you, isOpen) : undefined;
    const cell = beside ? neighbour(you, beside) : start;
    const { x, y } = this.projection.toScreen(cell);
    const actor = new Cat(this, 4);
    const shadow = this.add.image(0, 3, texture.shadow).setScale(0.85 * FINE, 0.8 * FINE);
    const sprite = this.track(this.add.container(x, y, [shadow, actor.image]).setDepth(y - 0.2)).setVisible(!this.catStays);
    this.cat = { sprite, actor, cell: { ...cell }, moving: false, carried: false };
    if (field.ground(you) !== 'land' && !this.catStays) this.carryCat();
  }

  private track<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.world.push(object);
    return object;
  }

  /** What you see is the rule: outside these circles, something can jump out at you. */
  private drawDarkness(): void {
    const { map, view, lamps, party, flags } = this.session;
    const { darkness } = this.night ?? MAPS[map];
    const tiles = tilesOf(map, flags);
    if (!darkness) return this.darkness.hide();
    const at = (cell: Cell, radius: number, up = 0) => {
      const { x, y } = this.projection.toScreen(cell);
      return { x, y: y - up, radius };
    };
    const you = { x: this.player.x, y: this.player.y, radius: Math.max(0.7, glowOf(party)) };
    const unlit = lampsOf(map).filter((cell) => !lamps.includes(lampId(map, cell)));
    const size = { x: tiles[0]!.length, y: tiles.length };
    this.darkness.draw(view, size, darkness, [...[...lightsOn(map, lamps), ...(this.night?.lights ?? [])].map(({ cell, radius }) => at(cell, radius)), you], unlit.map((cell) => at(cell, 0.45, 8)), this.isSnowy);
  }

}
