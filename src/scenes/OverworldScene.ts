import Phaser from 'phaser';
import type { Facing } from '../art/sprites.ts';
import { portrait, registerTextures, texture } from '../art/textures.ts';
import { hash, type BLOCKS, type GROUNDS, type Tuft } from '../art/tiles.ts';
import type { BattleSetup, BattleState } from '../core/battle.ts';
import { rollEncounter, rollWild } from '../core/encounter.ts';
import { changeOf, createCreature, evolve, MAX_LEVEL, movesOf, statsOf, train, untrain, xpToNext } from '../core/formulas.ts';
import { PROJECTIONS, TILE, type Projection } from '../core/projection.ts';
import { pick } from '../core/rng.ts';
import { canSendHome, glowOf, PARTY_LIMIT } from '../core/team.ts';
import { TRAINED_STATS, type Creature, type VowKind, type SpeciesId, type TrainedStat, type Want } from '../core/types.ts';
import { directionTo, findPath, followStep, neighbour, same, type Cell, type Direction } from '../core/world.ts';
import { DESK_VOWS, SPECIES } from '../data/creatures.ts';
import { KETTLE_TEA } from '../data/items.ts';
import { catCell, exitAt, habitatAt, hauntsOf, isPitchDark, isWalkable, lampId, lampsOf, LEGENDARY, lightsOn, MAPS, START, tileAt, type Exit, type Tile } from '../data/map.ts';
import { canImprove, canToggle, improve, maxRank, modifiersOf, priceOf, rankOf, SKILL_IDS, SLOTS, toggle, type SkillId } from '../data/skills.ts';
import { examine, isAround, NPCS, objective, SOOTKIT, talkTo, TOBINS_TEAM, type NpcId, type Outcome, type PersonNpc } from '../data/story.ts';
import { newSession, saveLanguage, saveSession, type Session } from '../state.ts';
import { language, LANGUAGES, t, type Language } from '../text/index.ts';
import type { Ui } from '../ui/ui.ts';
import type { BattleData } from './BattleScene.ts';
import { Darkness } from './Darkness.ts';
import type { EvolutionData } from './EvolutionScene.ts';

const STEP_MS = 170;
/** Recruiting pays more than winning, because that is the behaviour this game is about. */
const SKILL_POINTS: Partial<Record<BattleState['phase'], number>> = { won: 1, recruited: 2 };
const WANTS: readonly Want[] = ['meal', 'rest', 'company'];
/** Enough for beating Tobin to feel like an event. */
const DUEL_POINTS = 3;
const GROUND_DEPTH = -10_000;
/** The "!" is a message to the player, so nothing covers it, not even the night. */
const MARKER_DEPTH = 2_000_000;

const GROUND_OF: Partial<Record<Tile, keyof typeof GROUNDS>> = {
  ',': 'flowers',
  ':': 'path',
  G: 'path',
  '=': 'bridge',
  o: 'tall',
  r: 'reeds',
  c: 'wheat',
  y: 'wheat',
  R: 'rug',
  x: 'mat',
};
const TUFT_OF: Partial<Record<Tile, Tuft>> = { o: 'tall', r: 'reeds', c: 'wheat' };
const BLOCK_OF: Partial<Record<Tile, keyof typeof BLOCKS>> = {
  h: 'hut', d: 'hutDoor', m: 'mill', M: 'millDoor', G: 'gate',
  W: 'wall', V: 'wall', A: 'advert', S: 'shelves', D: 'desk', C: 'hook', u: 'table', e: 'stove',
  a: 'terrace1', b: 'terrace2', P: 'temple', s: 'stairs',
  n: 'town', N: 'townDoor', j: 'warm', J: 'warmDoor', H: 'hall', I: 'hallDoor',
};

export class OverworldScene extends Phaser.Scene {
  private session: Session;
  private readonly ui: Ui;

  private world: Phaser.GameObjects.GameObject[] = [];
  private waterTiles: { image: Phaser.GameObjects.Image; north: boolean; west: boolean }[] = [];
  private people = new Map<NpcId, Phaser.GameObjects.Sprite>();
  private wheel: Phaser.GameObjects.Image | undefined;
  private marker!: Phaser.GameObjects.Image;
  private player!: Phaser.GameObjects.Container;
  private body!: Phaser.GameObjects.Sprite;
  private darkness!: Darkness;
  /** Lancelynx follows you. Not saved: after loading, it simply starts next to you. */
  private cat!: { sprite: Phaser.GameObjects.Container; image: Phaser.GameObjects.Image; cell: Cell; moving: boolean };
  private keys!: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;

  private facing: Direction = 'down';
  private route: Direction[] = [];
  private moving = false;
  /** A key pressed halfway through a step. It runs when the step ends, so no press is ever lost. */
  private buffered: (() => void) | undefined;
  /** True while a dialogue or battle has control. */
  private busy = false;

  constructor(session: Session, ui: Ui) {
    super('overworld');
    this.session = session;
    this.ui = ui;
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
    keyboard.on('keydown-K', () => this.whenFree(() => void this.pause(() => this.openSkills())));
    keyboard.on('keydown-T', () => this.whenFree(() => void this.pause(() => this.openTeam())));
    keyboard.on('keydown-M', () => this.whenFree(() => void this.openMenu()));

    this.ui.bindHud({
      onLead: (index) => this.setLead(index),
      onToggleView: () => this.whenFree(() => this.toggleView()),
      onMenu: () => this.whenFree(() => void this.openMenu()),
    });
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.onTap(pointer));
    this.scale.on('resize', () => this.fitCamera());
    this.events.on('wake', (_: unknown, result: BattleState) => void this.afterBattle(result));
    this.time.addEvent({ delay: 520, loop: true, callback: () => this.animateWater() });

    this.darkness = new Darkness(this);
    this.buildWorld(this.session.flags.introSeen ? catCell(this.session.map, this.session.cell) : START.cat);
    if (!this.session.flags.introSeen) void this.pause(() => this.intro());
  }

  override update(): void {
    if (this.wheel && this.session.flags.millRunning) this.wheel.angle += 0.8;
    this.drawDarkness();
    if (this.busy) return;
    if (!this.moving) this.nextStep();
    this.moveCat();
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
    isWalkable(this.session.map, cell, this.isGateOpen) && ![...this.people.keys()].some((id) => same(NPCS[id].cell, cell));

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
    this.tweens.add({ targets: this.body, y: '-=3', duration: STEP_MS / 2, yoyo: true, ease: 'Sine.out' });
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

  private arrive(cell: Cell): void {
    this.session.stepsSinceBattle += 1;
    saveSession(this.session);
    if (this.session.map === 'tallow' && cell.y === 0) return void this.endChapterTwo();
    const habitat = habitatAt(this.session.map, cell, this.session.lamps);
    const modifiers = modifiersOf(this.session.skills);
    if (!habitat || !rollEncounter(this.session.stepsSinceBattle, modifiers, Math.random)) return;

    // She lives in tall grass. The things that jump out of the dark are somebody else.
    const hunting = !habitat.saving && this.session.flags.millRunning && !this.session.met.includes(LEGENDARY.species);
    const hunt = hunting ? { ...LEGENDARY, missed: this.session.missedLegendary } : undefined;
    const { species, level } = rollWild(habitat.rows, hunt, modifiers, Math.random);
    if (hunting) this.session.missedLegendary = species === LEGENDARY.species ? 0 : this.session.missedLegendary + 1;
    void this.startBattle(createCreature(species, level, pick(WANTS, Math.random)), { foe: habitat.saving ? 'saving' : 'calm' });
  }

  private travel(exit: Exit): Promise<void> {
    return this.pause(async () => {
      const { flags } = this.session;
      const { story, world } = t();
      if (exit.to === 'road' && !flags.chapterDone) {
        await this.ui.card(story.chapterEnd.title, story.chapterEnd.lines, story.chapterEnd.button);
        flags.chapterDone = true;
      }
      this.cameras.main.fadeOut(160, 35, 38, 58);
      await this.wait(180);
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
    if (iso || direction === 'left' || direction === 'right') cat.image.setFlipX(direction === 'left' || (iso && direction === 'down'));
    const { x, y } = this.projection.toScreen(cat.cell);
    this.tweens.add({ targets: cat.image, y: '-=2', duration: STEP_MS / 2, yoyo: true });
    this.tweens.add({
      targets: cat.sprite,
      x,
      y,
      duration: STEP_MS,
      onUpdate: () => cat.sprite.setDepth(cat.sprite.y - 0.2),
      onComplete: () => (cat.moving = false),
    });
  }

  private face(direction: Direction): void {
    this.facing = direction;
    // In iso, "down" and "right" both come towards the camera, one to each side.
    const iso = this.session.view === 'iso';
    const sprite: Facing = iso
      ? direction === 'up' || direction === 'left' ? 'up' : 'side'
      : direction === 'up' ? 'up' : direction === 'down' ? 'down' : 'side';
    this.body.setTexture(texture.person('player', sprite));
    this.body.setFlipX(iso ? direction === 'left' || direction === 'down' : direction === 'left');
  }

  private onTap(pointer: Phaser.Input.Pointer): void {
    if (this.busy) return;
    const point = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    // People are taller than their tile, so check the sprites before the ground.
    const person = [...this.people].find(([, sprite]) => sprite.getBounds().contains(point.x, point.y));
    const goal = person ? NPCS[person[0]].cell : this.projection.toGrid(point);
    if (same(goal, this.session.cell)) return this.whenFree(() => void this.interact());
    this.route = findPath(this.session.cell, goal, this.isOpen) ?? [];
  }

  // ---------------------------------------------------------------- talking

  private async interact(): Promise<void> {
    const cell = neighbour(this.session.cell, this.facing);
    const npc = [...this.people.keys()].find((id) => same(NPCS[id].cell, cell));
    if (npc) return this.talk(npc);
    // What you face comes first, then what you stand on.
    const { map } = this.session;
    const tile = this.tile(cell);
    const found = examine(map, tile) ?? examine(map, this.tile(this.session.cell));
    if (found) return this.pause(() => this.ui.say('', [...found, ...('Du'.includes(tile) ? this.writeVows() : [])]));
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
    const back = directionTo(NPCS[npc].cell, this.session.cell);
    const { name, creature, looksAway } = NPCS[npc];
    const sprite = this.people.get(npc);
    if (!creature) sprite?.setTexture(texture.person(npc as PersonNpc, 'down'));
    sprite?.setFlipX(back === 'left');
    let then: Outcome | undefined;
    const { lines, choice, after, sets } = talkTo(npc, this.session);
    await this.pause(async () => {
      await this.ui.say(name, lines);
      if (choice) {
        const picked = await this.ui.choose(choice.prompt, choice.options.map((option) => ({ ...option, value: option })));
        if (picked.sets) this.session.flags[picked.sets] = true;
        await this.ui.say(name, picked.lines);
        then = picked.then;
        if (picked.sets === 'sootkitLeft') this.buildWorld(this.cat.cell);
      }
      if (after) await this.ui.say(name, after);
      if (then === 'sootkitJoins') await this.join(createCreature(SOOTKIT.species, SOOTKIT.level));
      if (looksAway && this.people.get(npc) === sprite) sprite?.setTexture(texture.person(npc as PersonNpc, 'up'));
      if (!sets) return;
      this.session.flags[sets] = true;
      if (sets === 'millRunning') {
        this.session.skills.points += 2;
        this.session.vows.gold += 1;
      }
      if (sets === 'lampsThanked') this.session.vows.gold += 1;
      if (sets === MAPS[this.session.map].gate) this.buildWorld(this.cat.cell);
    });
    if (then === 'duel') await this.duel();
  }

  private duel(): Promise<void> {
    const [first, ...reserve] = TOBINS_TEAM.map(({ species, level }) => createCreature(species, level));
    return this.startBattle(first!, { foe: 'contract', reserve });
  }

  /** Somebody joins without a battle. */
  private async join(creature: Creature): Promise<void> {
    const { party, lodge } = this.session;
    this.meet(creature.species);
    if (party.length < PARTY_LIMIT) party.push(creature);
    else lodge.push(creature);
    this.buildWorld(this.cat.cell);
    if (lodge.includes(creature)) await this.ui.say('', [t().team.sentHome(creature.species)]);
  }

  private async intro(): Promise<void> {
    await this.ui.say('', t().story.intro);
    this.session.flags.introSeen = true;
  }

  private endChapterTwo(): Promise<void> {
    return this.pause(async () => {
      const { title, lines, button } = t().story.chapterTwoEnd;
      await this.ui.card(title, lines, button);
      this.session.flags.chapterTwoDone = true;
      this.session.cell = { x: this.session.cell.x, y: 2 };
      this.buildWorld();
    });
  }

  /** Runs something that takes control away from the player, then hands it back and saves. */
  private async pause(scene: () => Promise<void>): Promise<void> {
    this.busy = true;
    this.route = [];
    await scene();
    this.busy = false;
    this.refresh();
  }

  private refresh(): void {
    const goal = objective(this.session);
    this.ui.renderHud(this.session.party, goal.text, this.session.view, this.toSpend());
    const spot = goal.npc && this.markerSpot(goal.npc);
    this.marker.setVisible(!!spot);
    if (spot) this.marker.setPosition(spot.x, spot.y).setDepth(MARKER_DEPTH);
    saveSession(this.session);
  }

  /** Over somebody's head, or over the door that leads to them. */
  private markerSpot(npc: NpcId): Cell | undefined {
    const sprite = this.people.get(npc);
    if (sprite) return { x: sprite.x, y: sprite.y - 17 };
    const door = MAPS[this.session.map].exits.find((exit) => exit.to === NPCS[npc].map);
    if (!door) return undefined;
    const { x, y } = this.projection.toScreen(door.at);
    return { x, y: y - (this.blockOf(this.tile(door.at), door.at) ? 32 : 0) };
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

  /** Unspent points of every kind, for the badge on the menu button. */
  private toSpend(): number {
    const training = this.session.party.reduce((sum, c) => sum + c.points, 0);
    return training + (this.hasHandbook ? this.session.skills.points : 0);
  }

  private openMenu(): Promise<void> {
    return this.pause(async () => {
      for (;;) {
        const { skills, vows, items, party, met } = this.session;
        const training = party.reduce((sum, c) => sum + c.points, 0);
        const text = t().menu;
        const choice = await this.ui.choose(`${text.vows(vows)} ${text.satchel(items)}`, [
          { label: text.team, detail: text.teamDetail(training), active: training > 0, value: 'team' as const },
          {
            label: text.skills,
            detail: this.hasHandbook ? text.skillsDetail(skills.points) : text.noHandbook,
            active: this.hasHandbook && skills.points > 0,
            disabled: !this.hasHandbook,
            value: 'skills' as const,
          },
          { label: text.book, detail: text.bookDetail(met.length, Object.keys(SPECIES).length), value: 'book' as const },
          { label: text.language, detail: LANGUAGES[language()], value: 'language' as const },
          { label: text.restart, detail: text.restartDetail, value: 'restart' as const },
          { label: t().common.close, back: true, value: undefined },
        ]);
        if (choice === 'team') await this.openTeam();
        else if (choice === 'skills') await this.openSkills();
        else if (choice === 'book') await this.openBook();
        else if (choice === 'language') await this.openLanguages();
        else if (choice === 'restart') return this.confirmRestart();
        else return;
      }
    });
  }

  private async openLanguages(): Promise<void> {
    const ids = Object.keys(LANGUAGES) as Language[];
    const options = ids.map((id) => ({ label: LANGUAGES[id], active: id === language(), value: id }));
    saveLanguage(await this.ui.choose(t().menu.language, options, { focus: ids.indexOf(language()) }));
    this.refresh();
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
          picture: () => portrait(id),
          status,
          // Everybody else is part of a family of three, and three fit in a row.
          alone: id === 'lancelynx' || id === LEGENDARY.species,
        };
      }),
    );
  }

  private async openTeam(): Promise<void> {
    for (;;) {
      const { party, lodge } = this.session;
      const text = t().team;
      const row = (creature: Creature, home: boolean) => ({
        label: t().common.creature(creature.species, creature.level),
        detail: [home ? text.atHome : t().common.hp(creature.hp, statsOf(creature).hp), creature.points > 0 ? text.toTrain(creature.points) : ''].filter(Boolean).join(', '),
        element: SPECIES[creature.species].element,
        active: creature.points > 0 && !home,
        value: creature,
      });
      const chosen = await this.ui.choose<Creature | undefined>(text.title(party.length, PARTY_LIMIT), [
        ...party.map((c) => row(c, false)),
        ...lodge.map((c) => row(c, true)),
        { label: t().common.done, back: true, value: undefined },
      ]);
      if (!chosen) return;
      await this.openMember(chosen.species);
      this.refresh();
    }
  }

  /** One of each family, so the species is a good enough name to find somebody by. */
  private async openMember(species: SpeciesId): Promise<void> {
    for (;;) {
      const { party, lodge } = this.session;
      const creature = [...party, ...lodge].find((c) => c.species === species);
      if (!creature) return;
      const home = lodge.includes(creature);
      const text = t().team;
      const { evolution } = SPECIES[species];
      const about = [
        text.member(species, creature.level, creature.points),
        creature.level >= MAX_LEVEL ? text.fullyGrown : text.nextLevel(xpToNext(creature.level) - creature.xp),
        evolution && creature.level < evolution.level ? text.stirs(evolution.level) : '',
      ];
      const change = changeOf(creature);
      const choice = await this.ui.choose<'train' | 'lead' | 'move' | 'evolve' | undefined>(
        about.filter(Boolean).join(' '),
        [
          { label: text.train, detail: text.trainDetail(creature.points), active: creature.points > 0, value: 'train' },
          home
            ? { label: text.bring, detail: party.length < PARTY_LIMIT ? text.bringDetail : text.full, disabled: party.length >= PARTY_LIMIT, value: 'move' }
            : { label: text.sendHome, detail: species === 'lancelynx' ? text.squireStays : canSendHome(creature, party) ? text.sendHomeDetail : text.nobodyElse, disabled: !canSendHome(creature, party), value: 'move' },
          change?.kind === 'evolve' && !home
            ? { label: text.change, detail: text.changeDetail, active: true, value: 'evolve' }
            : { label: text.lead, detail: text.leadDetail, disabled: home || party[0] === creature, value: 'lead' },
          { label: t().common.back, back: true, value: undefined },
        ],
      );
      if (!choice) return;
      if (choice === 'train') {
        await this.openTraining(species);
      } else if (choice === 'lead') {
        this.session.party = [creature, ...party.filter((c) => c !== creature)];
      } else if (choice === 'move') {
        this.session.party = home ? [...party, creature] : party.filter((c) => c !== creature);
        this.session.lodge = home ? lodge.filter((c) => c !== creature) : [...lodge, creature];
        return;
      } else if (change?.kind === 'evolve') {
        await this.playEvolution(creature, change.into);
        return;
      }
      this.refresh();
    }
  }

  /** Seven stats, and what each one wins. All of it can be taken back, so a wrong guess costs nothing but a click. */
  private async openTraining(species: SpeciesId): Promise<void> {
    let focus = 0;
    for (;;) {
      const creature = [...this.session.party, ...this.session.lodge].find((c) => c.species === species)!;
      const stats = statsOf(creature);
      const text = t().team;
      const spent = Object.values(creature.training).some((n) => n > 0);
      const idle = (stat: TrainedStat) => (stat === 'attack' || stat === 'spirit') && !movesOf(creature).some((m) => m.power > 0 && m.by === (stat === 'attack' ? 'body' : 'spirit'));
      const choice = await this.ui.choose<TrainedStat | 'startOver' | undefined>(
        text.trainTitle(species, creature.points),
        [
          ...TRAINED_STATS.map((stat) => ({
            label: text.stat(stat, stats[stat]),
            detail: idle(stat) ? text.noUse(stat) : t().stats[stat].detail,
            active: creature.training[stat] > 0,
            disabled: creature.points <= 0,
            value: stat,
          })),
          { label: text.startOver, detail: text.startOverDetail, disabled: !spent, value: 'startOver' },
          { label: t().common.back, back: true, value: undefined },
        ],
        { focus },
      );
      if (!choice) return;
      if (choice === 'startOver') {
        this.replace(creature, untrain(creature));
        focus = 0;
      } else {
        this.replace(creature, train(creature, choice));
        focus = creature.points > 1 ? TRAINED_STATS.indexOf(choice) : 0;
      }
      this.refresh();
    }
  }

  private replace(old: Creature, next: Creature): void {
    this.session.party = this.session.party.map((c) => (c === old ? next : c));
    this.session.lodge = this.session.lodge.map((c) => (c === old ? next : c));
  }

  private async playEvolution(creature: Creature, into: SpeciesId): Promise<void> {
    this.ui.showHud(false);
    await new Promise<void>((done) => {
      this.scene.launch('evolution', { from: creature.species, into, done } satisfies EvolutionData);
      this.scene.bringToTop('evolution');
    });
    this.ui.showHud(true);
    this.replace(creature, evolve(creature, into));
    this.meet(into);
    this.refresh();
  }

  /** After a battle, anybody who is ready to change says so. You can say "not yet", and it asks again a level later. */
  private async checkGrowth(): Promise<void> {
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
      if (yes) await this.playEvolution(creature, change.into);
      else this.replace(creature, { ...creature, waitedAt: creature.level });
    }
  }

  private see(species: SpeciesId): void {
    if (!this.session.seen.includes(species)) this.session.seen.push(species);
  }

  private meet(species: SpeciesId): void {
    this.see(species);
    if (!this.session.met.includes(species)) this.session.met.push(species);
  }

  /** Skills come with Odda's gift, so a new player has one thing less to understand at the start. */
  private get hasHandbook(): boolean {
    return this.session.flags.metOdda;
  }

  /** The list: what there is, how far you have come with each, and which ones are in use. */
  private async openSkills(): Promise<void> {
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
      this.refresh();
    }
  }

  private async confirmRestart(): Promise<void> {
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
    this.marker.setVisible(true).setPosition(this.player.x, this.player.y - 17).setDepth(this.player.depth + 1);
    await this.wait(420);
    this.cameras.main.fadeOut(240, 35, 38, 58);
    await this.wait(260);
    this.ui.showHud(false);
    for (const { species } of [wild, ...(how.reserve ?? [])]) this.see(species);
    const setup: BattleSetup = {
      reserve: [],
      ...how,
      modifiers: modifiersOf(this.session.skills),
      vows: this.session.vows,
      items: this.session.items,
      known: [...this.session.party, ...this.session.lodge].map((c) => c.species),
    };
    const { party, flags, map } = this.session;
    const data: BattleData = {
      party,
      wild,
      setup,
      darkness: MAPS[map].darkness ?? 0,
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
    const sentHome = result.party.slice(PARTY_LIMIT);
    this.session.lodge.push(...sentHome);
    if (result.phase === 'recruited') this.meet(result.wild.species);
    const duelWon = result.foe === 'contract' && result.phase === 'won';
    this.session.skills.points += duelWon ? DUEL_POINTS : (SKILL_POINTS[result.phase] ?? 0);
    if (duelWon) this.session.flags.beatTobin = true;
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
    return this.pause(async () => {
      if (duelWon) await this.ui.say(NPCS.tobin.name, t().story.tobin.beaten);
      if (result.phase === 'recruited' && result.wild.species === LEGENDARY.species) await this.ui.say('', t().story.legendaryJoined);
      for (const { species } of sentHome) {
        await this.ui.say('', [t().team.sentHome(species)]);
      }
      await this.checkGrowth();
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
    this.waterTiles = [];
    this.people.clear();
    this.wheel = undefined;

    MAPS[this.session.map].tiles.forEach((row, y) => [...row].forEach((tile, x) => this.buildTile(tile as Tile, { x, y })));
    for (const id of Object.keys(NPCS) as NpcId[]) {
      if (NPCS[id].map === this.session.map && isAround(id, this.session)) this.people.set(id, this.buildNpc(id));
    }
    this.buildPlayer();
    this.buildCat(cat);

    this.marker = this.track(this.add.image(0, 0, texture.prop('marker')).setOrigin(0.5, 1));
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.tweens.add({ targets: this.marker, scaleY: 0.85, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    this.cameras.main.startFollow(this.player, true, 0.16, 0.16);
    this.fitCamera();
    this.refresh();
  }

  private buildTile(tile: Tile, cell: Cell): void {
    const { view, map, lamps } = this.session;
    const { indoor, autumn } = MAPS[map];
    const { x, y } = this.projection.toScreen(cell);
    if (tile === ' ' || (tile === 'V' && view === 'iso')) return;
    if (this.isFlatWall(tile, cell)) {
      this.track(this.add.image(x, y, texture.ground(view, 'wallTop')).setDepth(GROUND_DEPTH));
      return;
    }
    // Anything standing on the ground is sorted by its screen y: lower on screen = closer to the camera.
    const stand = (key: string, dx = 0, dy = 0, foot = 5) =>
      this.track(this.add.image(x + dx, y + dy + foot, key).setOrigin(0.5, 1).setDepth(y + dy));

    if (tile === '~' || tile === 'w') {
      const north = !'~w='.includes(this.tile(neighbour(cell, 'up')));
      const west = !'~w='.includes(this.tile(neighbour(cell, 'left')));
      const image = this.track(this.add.image(x, y, texture.water(view, 0, north, west)).setDepth(GROUND_DEPTH));
      this.waterTiles.push({ image, north, west });
    } else {
      // Woodland floor only where trees close in on all sides. A lone tree stands on grass.
      const inWoods = tile === 'T' && (['up', 'down', 'left', 'right'] as const).every((dir) => 'T~'.includes(this.tile(neighbour(cell, dir))));
      const grass = `${autumn ? 'dry' : 'grass'}${Math.floor(hash(cell.x, cell.y) * 3)}` as keyof typeof GROUNDS;
      const ground = inWoods ? 'dirt' : (GROUND_OF[tile] ?? (indoor ? 'floor' : grass));
      this.track(this.add.image(x, y, texture.ground(view, ground)).setDepth(GROUND_DEPTH));
    }

    const block = this.blockOf(tile, cell);
    if (block && !(tile === 'G' && this.isGateOpen)) {
      // The texture's ground centre is 8px above its bottom edge. See blockTile().
      this.track(this.add.image(x, y + TILE / 2, texture.block(view, block)).setOrigin(0.5, 1).setDepth(y));
    }
    if (tile === 'T') stand(texture.tree((hash(cell.x, cell.y, 3) > 0.5 ? 1 : 0) + (autumn && hash(cell.x, cell.y, 4) > 0.35 ? 2 : 0)), Math.round(hash(cell.x, cell.y, 1) * 4 - 2), Math.round(hash(cell.x, cell.y, 2) * 3 - 1), 6);
    if (tile === 'k') stand(texture.prop('kettle'));
    if (tile === 'p') stand(texture.prop('pleas'));
    if (tile === '*') stand(texture.prop(lamps.includes(lampId(map, cell)) ? 'lampLit' : 'lamp'));
    if (tile === 'i') stand(texture.prop('sign'));
    if (tile === 'y') stand(texture.prop('pole'));
    if (tile === 'q') stand(texture.prop('floodStone'));
    if (tile === 'w') this.wheel = this.track(this.add.image(x, y - 7, texture.wheel).setDepth(y + TILE));
    const tuft = TUFT_OF[tile];
    if (tuft) {
      for (const [dx, dy] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]] as const) {
        const at = this.projection.toScreen({ x: cell.x + dx, y: cell.y + dy });
        stand(texture.tuft(tuft), Math.round(at.x - x), Math.round(at.y - y), 3);
      }
    }
  }

  /** From above, only the back wall has a face. The other walls lie flat, so they never hide the room or the player. */
  private isFlatWall(tile: Tile, cell: Cell): boolean {
    return this.session.view === 'topdown' && (tile === 'W' || tile === 'V') && cell.y > 0;
  }

  private blockOf(tile: Tile, cell: Cell): keyof typeof BLOCKS | undefined {
    if (tile === '^') return hash(cell.x, cell.y) > 0.5 ? 'rock0' : 'rock1';
    if (tile === 'S' && this.session.map === 'guild') return 'ballads';
    const isCorner = this.session.view === 'topdown' && tile === 'W' && 'WV'.includes(this.tile(neighbour(cell, 'down')));
    return isCorner ? 'corner' : BLOCK_OF[tile];
  }

  private buildNpc(id: NpcId): Phaser.GameObjects.Sprite {
    const { cell, creature, looksAway } = NPCS[id];
    const { x, y } = this.projection.toScreen(cell);
    const look = creature ? texture.creature(creature) : texture.person(id as PersonNpc, looksAway ? 'up' : 'down');
    this.track(this.add.image(x, y + 3, texture.shadow).setDepth(y - 0.5));
    const sprite = this.track(this.add.sprite(x, y + 4, look).setOrigin(0.5, 1).setDepth(y));
    this.tweens.add({ targets: sprite, scaleY: 0.95, duration: 700, yoyo: true, repeat: -1, delay: Math.abs(x) * 7, ease: 'Sine.inOut' });
    return sprite;
  }

  /** The container moves over the ground. The body hops inside it, so the shadow stays put. */
  private buildPlayer(): void {
    const { x, y } = this.projection.toScreen(this.session.cell);
    this.body = this.add.sprite(0, 4, texture.person('player', 'down')).setOrigin(0.5, 1);
    this.player = this.track(this.add.container(x, y, [this.add.image(0, 3, texture.shadow), this.body]).setDepth(y));
    this.face(this.facing);
  }

  private buildCat(start: Cell): void {
    const beside = same(start, this.session.cell) ? followStep(start, start, this.isOpen) : undefined;
    const cell = beside ? neighbour(start, beside) : start;
    const { x, y } = this.projection.toScreen(cell);
    const image = this.add.image(0, 4, texture.prop('cat')).setOrigin(0.5, 1);
    const shadow = this.add.image(0, 3, texture.shadow).setScale(0.85, 0.8);
    const sprite = this.track(this.add.container(x, y, [shadow, image]).setDepth(y - 0.2)).setVisible(!MAPS[this.session.map].catWaits);
    this.cat = { sprite, image, cell: { ...cell }, moving: false };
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

  private animateWater(): void {
    const frame = Math.floor(this.time.now / 520) % 2;
    for (const { image, north, west } of this.waterTiles) image.setTexture(texture.water(this.session.view, frame, north, west));
  }

  /** Whole-number zoom only: at 2.5x some pixels would be drawn wider than others. */
  private fitCamera(): void {
    const { width, height } = this.scale;
    const camera = this.cameras.main;
    // A rectangular map can stop at its edge. An isometric one is a diamond, so there is no edge to stop at.
    const { tiles, indoor } = MAPS[this.session.map];
    if (this.session.view === 'topdown' && !indoor) camera.setBounds(-TILE / 2, -TILE / 2, tiles[0]!.length * TILE, tiles.length * TILE);
    else camera.removeBounds();
    camera.setBackgroundColor(indoor ? '#23263a' : MAPS[this.session.map].darkness ? '#0c0f22' : '#2c5a45');
    camera.setZoom(Math.max(2, Math.floor(Math.min(width / 250, height / 170))));
  }
}
