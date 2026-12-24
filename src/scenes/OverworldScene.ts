import Phaser from 'phaser';
import { CREATURE_SPRITES, type Facing } from '../art/sprites.ts';
import { registerTextures, spriteCanvas, texture } from '../art/textures.ts';
import { hash, type BLOCKS, type GROUNDS } from '../art/tiles.ts';
import type { BattleState } from '../core/battle.ts';
import { rollEncounter, rollWild } from '../core/encounter.ts';
import { changeOf, createCreature, evolve, MAX_LEVEL, statsOf, train, xpToNext } from '../core/formulas.ts';
import { PROJECTIONS, TILE, type Projection } from '../core/projection.ts';
import { pick } from '../core/rng.ts';
import { canSendHome, PARTY_LIMIT } from '../core/team.ts';
import type { Creature, SpeciesId, TrainedStat, Want } from '../core/types.ts';
import { directionTo, findPath, followStep, neighbour, same, type Cell, type Direction } from '../core/world.ts';
import { DESK_LETTERS, SPECIES } from '../data/creatures.ts';
import { ENCOUNTERS, exitAt, isWalkable, LEGENDARY, MAPS, SAFE_SPOT, START, tileAt, type Exit, type Tile } from '../data/map.ts';
import { modifiersOf, pressSkill, SKILLS, SLOTS, statusOf, type SkillId } from '../data/skills.ts';
import { CHAPTER_END, EXAMINE, INTRO, LEGENDARY_JOINED, NPCS, PARCELOT_REFUSES, objective, talkTo, type NpcId } from '../data/story.ts';
import { newSession, saveSession, type Session } from '../state.ts';
import type { Ui } from '../ui/ui.ts';
import type { EvolutionData } from './EvolutionScene.ts';

const STEP_MS = 170;
/** Recruiting pays more than winning, because that is the behaviour this game is about. */
const SKILL_POINTS: Partial<Record<BattleState['phase'], number>> = { won: 1, recruited: 2 };
const WANTS: readonly Want[] = ['meal', 'rest', 'company'];
const GROUND_DEPTH = -10_000;

const GROUND_OF: Partial<Record<Tile, keyof typeof GROUNDS>> = {
  ',': 'flowers',
  ':': 'path',
  G: 'path',
  '=': 'bridge',
  o: 'tall',
  r: 'reeds',
  R: 'rug',
  x: 'mat',
};
const BLOCK_OF: Partial<Record<Tile, keyof typeof BLOCKS>> = {
  h: 'hut', d: 'hutDoor', m: 'mill', M: 'millDoor', G: 'gate',
  W: 'wall', V: 'wall', A: 'advert', S: 'shelves', D: 'desk',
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
  /** Parcelot follows you. Not saved: after loading, it simply starts next to you. */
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

    this.buildWorld(this.session.flags.introSeen ? undefined : START.cat);
    if (!this.session.flags.introSeen) void this.pause(() => this.intro());
  }

  override update(): void {
    if (this.wheel && this.session.flags.millRunning) this.wheel.angle += 0.8;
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
    isWalkable(this.session.map, cell, this.session.flags.gateOpen) &&
    !Object.values(NPCS).some((npc) => npc.map === this.session.map && same(npc.cell, cell));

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
    if (this.session.map === 'village' && cell.y === 0) return void this.leaveValley();
    const table = ENCOUNTERS[this.tile(cell)];
    const modifiers = modifiersOf(this.session.skills.equipped);
    if (!table || !rollEncounter(this.session.stepsSinceBattle, modifiers, Math.random)) return;

    const hunting = this.session.flags.millRunning && !this.session.met.includes(LEGENDARY.species);
    const hunt = hunting ? { ...LEGENDARY, missed: this.session.missedLegendary } : undefined;
    const { species, level } = rollWild(table, hunt, modifiers, Math.random);
    if (hunting) this.session.missedLegendary = species === LEGENDARY.species ? 0 : this.session.missedLegendary + 1;
    void this.startBattle(createCreature(species, level, pick(WANTS, Math.random)));
  }

  private travel(exit: Exit): Promise<void> {
    return this.pause(async () => {
      this.cameras.main.fadeOut(160, 35, 38, 58);
      await this.wait(180);
      this.session.map = exit.to;
      this.session.cell = { ...exit.arrive };
      this.facing = exit.facing;
      if (exit.to === 'village') this.session.flags.steppedOut = true;
      this.buildWorld();
      this.cameras.main.fadeIn(200, 35, 38, 58);
    });
  }

  /** The cat never steps on the rug. It doesn't say why, and neither does the game. */
  private moveCat(): void {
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
    const found = EXAMINE[this.tile(cell)] ?? EXAMINE[this.tile(this.session.cell)];
    if (found) return this.pause(() => this.ui.say('', [...found, ...(this.tile(cell) === 'D' ? this.writeLetters() : [])]));
    if (this.tile(cell) !== 'k') return;
    this.healParty();
    await this.pause(() => this.ui.say('', ['You put the kettle on. Everybody sits down for a bit.', 'The whole party feels better.']));
  }

  private async talk(npc: NpcId): Promise<void> {
    const back = directionTo(NPCS[npc].cell, this.session.cell);
    this.people.get(npc)?.setFlipX(back === 'left');
    const { name } = NPCS[npc];
    const { lines, choice, after, sets } = talkTo(npc, this.session);
    await this.pause(async () => {
      await this.ui.say(name, lines);
      if (choice) {
        const picked = await this.ui.choose(choice.prompt, choice.options.map((option) => ({ ...option, value: option })));
        if (picked.sets) this.session.flags[picked.sets] = true;
        await this.ui.say(name, picked.lines);
      }
      if (after) await this.ui.say(name, after);
      if (!sets) return;
      this.session.flags[sets] = true;
      if (sets === 'millRunning') {
        this.session.skills.points += 2;
        this.session.letters.gold += 1;
      }
      if (sets === 'gateOpen') this.buildWorld();
    });
  }

  private async intro(): Promise<void> {
    await this.ui.say('', INTRO);
    this.session.flags.introSeen = true;
  }

  private leaveValley(): Promise<void> {
    return this.pause(async () => {
      await this.ui.card(CHAPTER_END.title, CHAPTER_END.lines, 'Back to the valley');
      this.session.flags.chapterDone = true;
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
    this.ui.renderHud(this.session.party, goal.text, this.session.view === 'iso' ? 'isometric' : 'top-down', this.toSpend());
    const sprite = goal.npc && this.people.get(goal.npc);
    this.marker.setVisible(!!sprite);
    if (sprite) this.marker.setPosition(sprite.x, sprite.y - 17).setDepth(sprite.depth + 1);
    saveSession(this.session);
  }

  private healParty(): void {
    const heal = (c: Creature) => ({ ...c, hp: statsOf(c).hp });
    this.session.party = this.session.party.map(heal);
    this.session.lodge = this.session.lodge.map(heal);
  }

  private writeLetters(): string[] {
    const { letters } = this.session;
    if (letters.plain >= DESK_LETTERS) return ['You have plenty of letters with you.'];
    letters.plain = DESK_LETTERS;
    return [`You sit down and write until the ink runs out. You now have ${DESK_LETTERS} plain letters.`];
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
        const { skills, letters, party, met } = this.session;
        const training = party.reduce((sum, c) => sum + c.points, 0);
        const choice = await this.ui.choose(`Letters: ${letters.plain} plain, ${letters.express} express, ${letters.gold} gold-edged.`, [
          { label: 'Team', detail: training > 0 ? `${training} to train (T)` : 'Train and swap (T)', active: training > 0, value: 'team' as const },
          {
            label: 'Skills',
            detail: !this.hasHandbook ? 'You need a handbook' : skills.points > 0 ? `${skills.points} to spend (K)` : 'Swap for free (K)',
            active: this.hasHandbook && skills.points > 0,
            disabled: !this.hasHandbook,
            value: 'skills' as const,
          },
          { label: 'Address book', detail: `${met.length} of ${Object.keys(SPECIES).length} met`, value: 'book' as const },
          { label: 'New game', detail: 'Start from the first day', value: 'restart' as const },
          { label: 'Close', value: undefined },
        ]);
        if (choice === 'team') await this.openTeam();
        else if (choice === 'skills') await this.openSkills();
        else if (choice === 'book') await this.openBook();
        else if (choice === 'restart') return this.confirmRestart();
        else return;
      }
    });
  }

  private openBook(): Promise<void> {
    const { seen, met } = this.session;
    const ids = Object.keys(SPECIES) as SpeciesId[];
    return this.ui.book(
      `Address book. ${met.length} of ${ids.length} met, ${seen.length} seen.`,
      ids.map((id) => ({
        name: SPECIES[id].name,
        note: SPECIES[id].job,
        picture: spriteCanvas(CREATURE_SPRITES[id]),
        status: met.includes(id) ? 'met' : seen.includes(id) ? 'seen' : 'unknown',
      })),
    );
  }

  private async openTeam(): Promise<void> {
    for (;;) {
      const { party, lodge } = this.session;
      const row = (creature: Creature, home: boolean) => ({
        label: `${SPECIES[creature.species].name}, Lv ${creature.level}`,
        detail: [home ? 'At the post office' : `${creature.hp}/${statsOf(creature).hp} HP`, creature.points > 0 ? `${creature.points} to train` : ''].filter(Boolean).join(', '),
        element: SPECIES[creature.species].element,
        active: creature.points > 0 && !home,
        value: creature,
      });
      const chosen = await this.ui.choose<Creature | undefined>(`${party.length} of ${PARTY_LIMIT} travel with you.`, [
        ...party.map((c) => row(c, false)),
        ...lodge.map((c) => row(c, true)),
        { label: 'Done', value: undefined },
      ]);
      if (!chosen) return;
      await this.openMember(chosen.species);
      this.refresh();
    }
  }

  /** One of each family, so the species is a good enough name to find somebody by. */
  private async openMember(species: SpeciesId): Promise<void> {
    let focus = 0;
    for (;;) {
      const { party, lodge } = this.session;
      const creature = [...party, ...lodge].find((c) => c.species === species);
      if (!creature) return;
      const home = lodge.includes(creature);
      const stats = statsOf(creature);
      const { name, evolution } = SPECIES[species];
      const growing = creature.level >= MAX_LEVEL ? 'Fully grown.' : `Next level in ${xpToNext(creature.level) - creature.xp} XP.`;
      const hint = evolution && creature.level < evolution.level ? ` Something stirs at level ${evolution.level}.` : '';
      const trainable = (stat: TrainedStat, label: string) => ({
        label: `Train ${label}`,
        detail: `Now ${stats[stat].toFixed(1)}, +4%`,
        disabled: creature.points <= 0,
        value: stat,
      });
      const change = changeOf(creature);
      const choice = await this.ui.choose<TrainedStat | 'lead' | 'move' | 'evolve' | undefined>(
        `${name}, level ${creature.level}. ${creature.points} training point${creature.points === 1 ? '' : 's'}. ${growing}${hint}`,
        [
          trainable('attack', 'attack'),
          trainable('defence', 'defence'),
          trainable('speed', 'speed'),
          home
            ? { label: 'Bring along', detail: party.length < PARTY_LIMIT ? 'Joins the party' : 'The party is full', disabled: party.length >= PARTY_LIMIT, value: 'move' }
            : { label: 'Send home', detail: species === 'parcelot' ? 'It looks at you. No' : canSendHome(creature, party) ? 'Waits at the post office' : 'Nobody else can stand', disabled: !canSendHome(creature, party), value: 'move' },
          change?.kind === 'evolve' && !home
            ? { label: 'Let it change', detail: 'It has been waiting', active: true, value: 'evolve' }
            : { label: 'Put in the lead', detail: 'Goes first in battle', disabled: home || party[0] === creature, value: 'lead' },
          { label: 'Back', value: undefined },
        ],
        { focus },
      );
      if (!choice) return;
      if (choice === 'attack' || choice === 'defence' || choice === 'speed') {
        this.replace(creature, train(creature, choice));
        focus = creature.points > 1 ? ['attack', 'defence', 'speed'].indexOf(choice) : 0;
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
      if (change?.kind === 'refuse' && !this.session.flags.parcelotRefused) {
        this.session.flags.parcelotRefused = true;
        await this.ui.say('', PARCELOT_REFUSES);
      }
      if (change?.kind !== 'evolve' || creature.level <= (creature.waitedAt ?? 0)) continue;
      const { name } = SPECIES[creature.species];
      const yes = await this.ui.choose(`${name} is standing very straight. It wants to show you something.`, [
        { label: 'Go on, then', detail: `${name} will change`, value: true },
        { label: 'Not yet', detail: 'It can wait. Ask it from the team menu', value: false },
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

  private async openSkills(): Promise<void> {
    if (!this.hasHandbook) return;
    const ids = Object.keys(SKILLS) as SkillId[];
    let focus = 0;
    for (;;) {
      const book = this.session.skills;
      const label = { locked: 'Needs', affordable: 'Learn for', learned: 'Learned', equipped: 'Equipped' };
      const chosen = await this.ui.choose<SkillId | undefined>(
        `${book.points} skill point${book.points === 1 ? '' : 's'}. ${book.equipped.length} of ${SLOTS} slots in use. Swapping is free.`,
        [
          ...ids.map((id) => {
            const status = statusOf(book, id);
            const { name, detail, cost } = SKILLS[id];
            const price = status === 'locked' || status === 'affordable' ? ` ${cost} point${cost > 1 ? 's' : ''}` : '';
            return {
              label: name,
              detail: `${detail}\n${label[status]}${price}`,
              active: status === 'equipped',
              disabled: status === 'locked' || (status === 'learned' && book.equipped.length >= SLOTS),
              value: id,
            };
          }),
          { label: 'Done', value: undefined },
        ],
        { focus },
      );
      if (!chosen) return;
      this.session.skills = pressSkill(book, chosen);
      // Come back to the button that was just pressed, counting only the ones that can be focused.
      const now = this.session.skills;
      const usable = ids.filter((id) => {
        const status = statusOf(now, id);
        return status !== 'locked' && (status !== 'learned' || now.equipped.length < SLOTS);
      });
      focus = Math.max(0, usable.indexOf(chosen));
    }
  }

  private async confirmRestart(): Promise<void> {
    const yes = await this.ui.choose('Start again from the first day? This deletes your save.', [
      { label: 'Keep playing', value: false },
      { label: 'Start again', value: true },
    ]);
    if (!yes) return;
    this.session = { ...newSession(), view: this.session.view };
    this.facing = 'down';
    this.buildWorld(START.cat);
    await this.intro();
  }

  // ---------------------------------------------------------------- battles

  private async startBattle(wild: Creature): Promise<void> {
    this.busy = true;
    this.route = [];
    this.marker.setVisible(true).setPosition(this.player.x, this.player.y - 17).setDepth(this.player.depth + 1);
    await this.wait(420);
    this.cameras.main.fadeOut(240, 35, 38, 58);
    await this.wait(260);
    this.ui.showHud(false);
    this.see(wild.species);
    const setup = {
      modifiers: modifiersOf(this.session.skills.equipped),
      letters: this.session.letters,
      known: [...this.session.party, ...this.session.lodge].map((c) => c.species),
    };
    this.scene.launch('battle', { party: this.session.party, wild, setup, explainBoost: !this.session.flags.boostExplained });
    this.session.flags.boostExplained = true;
    this.scene.sleep();
  }

  private async afterBattle(result: BattleState): Promise<void> {
    // Keys released during the battle never told this scene, so forget them all.
    this.input.keyboard?.resetKeys();
    this.session.party = result.party.slice(0, PARTY_LIMIT);
    this.session.letters = result.letters;
    const sentHome = result.party.slice(PARTY_LIMIT);
    this.session.lodge.push(...sentHome);
    if (result.phase === 'recruited') this.meet(result.wild.species);
    this.session.skills.points += SKILL_POINTS[result.phase] ?? 0;
    this.session.stepsSinceBattle = 0;
    this.ui.showHud(true);
    this.refresh();
    this.cameras.main.fadeIn(260, 35, 38, 58);
    if (result.phase === 'lost') {
      this.healParty();
      this.session.cell = { ...SAFE_SPOT };
      this.buildWorld();
      return this.pause(() => this.ui.say('', ['You wake up next to the kettle. Somebody put a blanket on you.', 'Everyone is rested. Maybe try a different approach.']));
    }
    return this.pause(async () => {
      if (result.phase === 'recruited' && result.wild.species === LEGENDARY.species) await this.ui.say('', LEGENDARY_JOINED);
      for (const { species } of sentHome) {
        await this.ui.say('', [`Your party is full, so the ${SPECIES[species].name} goes ahead to the post office. You can swap in the team menu.`]);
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
      if (NPCS[id].map === this.session.map) this.people.set(id, this.buildNpc(id));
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
    const { view, flags, map } = this.session;
    const { indoor } = MAPS[map];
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
      const grass = `grass${Math.floor(hash(cell.x, cell.y) * 3)}` as keyof typeof GROUNDS;
      const ground = inWoods ? 'dirt' : (GROUND_OF[tile] ?? (indoor ? 'floor' : grass));
      this.track(this.add.image(x, y, texture.ground(view, ground)).setDepth(GROUND_DEPTH));
    }

    const block = this.blockOf(tile, cell);
    if (block && !(tile === 'G' && flags.gateOpen)) {
      // The texture's ground centre is 8px above its bottom edge. See blockTile().
      this.track(this.add.image(x, y + TILE / 2, texture.block(view, block)).setOrigin(0.5, 1).setDepth(y));
    }
    if (tile === 'T') stand(texture.tree(hash(cell.x, cell.y, 3) > 0.5 ? 1 : 0), Math.round(hash(cell.x, cell.y, 1) * 4 - 2), Math.round(hash(cell.x, cell.y, 2) * 3 - 1), 6);
    if (tile === 'k') stand(texture.prop('kettle'));
    if (tile === 'p') stand(texture.prop('post'));
    if (tile === '*') stand(texture.prop('lamp'));
    if (tile === 'w') this.wheel = this.track(this.add.image(x, y - 7, texture.wheel).setDepth(y + TILE));
    if (tile === 'o' || tile === 'r') {
      for (const [dx, dy] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]] as const) {
        const at = this.projection.toScreen({ x: cell.x + dx, y: cell.y + dy });
        stand(texture.tuft(tile === 'o' ? 'tall' : 'reeds'), Math.round(at.x - x), Math.round(at.y - y), 3);
      }
    }
  }

  /** From above, only the back wall has a face. The other walls lie flat, so they never hide the room or the player. */
  private isFlatWall(tile: Tile, cell: Cell): boolean {
    return this.session.view === 'topdown' && (tile === 'W' || tile === 'V') && cell.y > 0;
  }

  private blockOf(tile: Tile, cell: Cell): keyof typeof BLOCKS | undefined {
    const isCorner = this.session.view === 'topdown' && tile === 'W' && 'WV'.includes(this.tile(neighbour(cell, 'down')));
    return isCorner ? 'corner' : BLOCK_OF[tile];
  }

  private buildNpc(id: NpcId): Phaser.GameObjects.Sprite {
    const { x, y } = this.projection.toScreen(NPCS[id].cell);
    this.track(this.add.image(x, y + 3, texture.shadow).setDepth(y - 0.5));
    const sprite = this.track(this.add.sprite(x, y + 4, texture.person(id, 'down')).setOrigin(0.5, 1).setDepth(y));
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
    this.cat = { sprite: this.track(this.add.container(x, y, [shadow, image]).setDepth(y - 0.2)), image, cell: { ...cell }, moving: false };
  }

  private track<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.world.push(object);
    return object;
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
    camera.setBackgroundColor(indoor ? '#23263a' : '#2c5a45');
    camera.setZoom(Math.max(2, Math.floor(Math.min(width / 250, height / 170))));
  }
}
