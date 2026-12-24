import Phaser from 'phaser';
import type { Facing } from '../art/sprites.ts';
import { registerTextures, texture } from '../art/textures.ts';
import { hash, type BLOCKS, type GROUNDS } from '../art/tiles.ts';
import type { BattleState } from '../core/battle.ts';
import { rollEncounter, rollWild } from '../core/encounter.ts';
import { createCreature, statsOf } from '../core/formulas.ts';
import { PROJECTIONS, TILE, type Projection } from '../core/projection.ts';
import { pick } from '../core/rng.ts';
import type { Creature, Want } from '../core/types.ts';
import { directionTo, findPath, neighbour, same, type Cell, type Direction } from '../core/world.ts';
import { ENCOUNTERS, isWalkable, LEGENDARY, MAP, SAFE_SPOT, tileAt, type Tile } from '../data/map.ts';
import { modifiersOf, pressSkill, SKILLS, SLOTS, statusOf, type SkillId } from '../data/skills.ts';
import { CHAPTER_END, INTRO, LEGENDARY_JOINED, NPCS, objective, talkTo, type NpcId } from '../data/story.ts';
import { newSession, saveSession, type Session } from '../state.ts';
import type { Ui } from '../ui/ui.ts';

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
};
const BLOCK_OF: Partial<Record<Tile, keyof typeof BLOCKS>> = { h: 'hut', d: 'hutDoor', m: 'mill', M: 'millDoor', G: 'gate' };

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
    keyboard.on('keydown-K', () => this.whenFree(() => void this.openSkills()));

    this.ui.bindHud({
      onLead: (index) => this.setLead(index),
      onToggleView: () => this.whenFree(() => this.toggleView()),
      onRestart: () => this.whenFree(() => void this.confirmRestart()),
      onSkills: () => this.whenFree(() => void this.openSkills()),
    });
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.onTap(pointer));
    this.scale.on('resize', () => this.fitCamera());
    this.events.on('wake', (_: unknown, result: BattleState) => void this.afterBattle(result));
    this.time.addEvent({ delay: 520, loop: true, callback: () => this.animateWater() });

    this.buildWorld();
    if (!this.session.flags.introSeen) void this.intro();
  }

  override update(): void {
    if (this.wheel && this.session.flags.millRunning) this.wheel.angle += 0.8;
    if (!this.busy && !this.moving) this.nextStep();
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
    isWalkable(cell, this.session.flags.gateOpen) && !Object.values(NPCS).some((npc) => same(npc.cell, cell));

  private nextStep(): void {
    const held = this.heldDirection();
    if (held) this.route = [];
    const direction = held ?? this.route.shift();
    if (!direction) return;

    this.face(direction);
    const target = neighbour(this.session.cell, direction);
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
    if (cell.y === 0) return void this.leaveValley();
    const table = ENCOUNTERS[tileAt(cell)];
    const modifiers = modifiersOf(this.session.skills.equipped);
    if (!table || !rollEncounter(this.session.stepsSinceBattle, modifiers, Math.random)) return;

    const hunting = this.session.flags.millRunning && !this.session.party.some((c) => c.species === LEGENDARY.species);
    const hunt = hunting ? { ...LEGENDARY, missed: this.session.missedLegendary } : undefined;
    const { species, level } = rollWild(table, hunt, modifiers, Math.random);
    if (hunting) this.session.missedLegendary = species === LEGENDARY.species ? 0 : this.session.missedLegendary + 1;
    void this.startBattle(createCreature(species, level, pick(WANTS, Math.random)));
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
    this.route = findPath(this.session.cell, goal, this.isOpen) ?? [];
  }

  // ---------------------------------------------------------------- talking

  private async interact(): Promise<void> {
    const cell = neighbour(this.session.cell, this.facing);
    const npc = (Object.keys(NPCS) as NpcId[]).find((id) => same(NPCS[id].cell, cell));
    if (npc) return this.talk(npc);
    if (tileAt(cell) !== 'k') return;
    this.healParty();
    await this.pause(() => this.ui.say('', ['You put the kettle on. Everybody sits down for a bit.', 'The whole party feels better.']));
  }

  private async talk(npc: NpcId): Promise<void> {
    const back = directionTo(NPCS[npc].cell, this.session.cell);
    this.people.get(npc)?.setFlipX(back === 'left');
    const { lines, sets } = talkTo(npc, this.session);
    await this.pause(async () => {
      await this.ui.say(NPCS[npc].name, lines);
      if (!sets) return;
      this.session.flags[sets] = true;
      if (sets === 'millRunning') this.session.skills.points += 2;
      if (sets === 'gateOpen') this.buildWorld();
    });
  }

  private intro(): Promise<void> {
    return this.pause(async () => {
      await this.ui.say('', INTRO);
      this.session.flags.introSeen = true;
    });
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
    this.ui.renderHud(this.session.party, goal.text, this.session.view === 'iso' ? 'isometric' : 'top-down', this.session.skills.points);
    const sprite = goal.npc && this.people.get(goal.npc);
    this.marker.setVisible(!!sprite);
    if (sprite) this.marker.setPosition(sprite.x, sprite.y - 17).setDepth(sprite.depth + 1);
    saveSession(this.session);
  }

  private healParty(): void {
    this.session.party = this.session.party.map((c) => ({ ...c, hp: statsOf(c).hp }));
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

  private openSkills(): Promise<void> {
    return this.pause(async () => {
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
    });
  }

  private confirmRestart(): Promise<void> {
    return this.pause(async () => {
      const yes = await this.ui.choose('Start again from the first day? This deletes your save.', [
        { label: 'Keep playing', value: false },
        { label: 'Start again', value: true },
      ]);
      if (!yes) return;
      this.session = { ...newSession(), view: this.session.view };
      this.buildWorld();
      await this.intro();
    });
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
    this.scene.launch('battle', { party: this.session.party, wild, modifiers: modifiersOf(this.session.skills.equipped), explainBoost: !this.session.flags.boostExplained });
    this.session.flags.boostExplained = true;
    this.scene.sleep();
  }

  private async afterBattle(result: BattleState): Promise<void> {
    // Keys released during the battle never told this scene, so forget them all.
    this.input.keyboard?.resetKeys();
    this.session.party = result.party;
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
    if (result.phase === 'recruited' && result.wild.species === LEGENDARY.species) {
      return this.pause(() => this.ui.say('', LEGENDARY_JOINED));
    }
    this.busy = false;
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve));
  }

  // ---------------------------------------------------------------- drawing

  /** Throws the picture away and draws it again from the session. Simple, and fast enough for a map this size. */
  private buildWorld(): void {
    for (const object of this.world) {
      this.tweens.killTweensOf(object);
      object.destroy();
    }
    this.world = [];
    this.waterTiles = [];
    this.people.clear();
    this.wheel = undefined;

    MAP.forEach((row, y) => [...row].forEach((tile, x) => this.buildTile(tile as Tile, { x, y })));
    for (const id of Object.keys(NPCS) as NpcId[]) this.people.set(id, this.buildNpc(id));
    this.buildPlayer();

    this.marker = this.track(this.add.image(0, 0, texture.prop('marker')).setOrigin(0.5, 1));
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.tweens.add({ targets: this.marker, scaleY: 0.85, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    this.cameras.main.startFollow(this.player, true, 0.16, 0.16);
    this.fitCamera();
    this.refresh();
  }

  private buildTile(tile: Tile, cell: Cell): void {
    const { view, flags } = this.session;
    const { x, y } = this.projection.toScreen(cell);
    // Anything standing on the ground is sorted by its screen y: lower on screen = closer to the camera.
    const stand = (key: string, dx = 0, dy = 0, foot = 5) =>
      this.track(this.add.image(x + dx, y + dy + foot, key).setOrigin(0.5, 1).setDepth(y + dy));

    if (tile === '~' || tile === 'w') {
      const north = !'~w='.includes(tileAt({ x: cell.x, y: cell.y - 1 }));
      const west = !'~w='.includes(tileAt({ x: cell.x - 1, y: cell.y }));
      const image = this.track(this.add.image(x, y, texture.water(view, 0, north, west)).setDepth(GROUND_DEPTH));
      this.waterTiles.push({ image, north, west });
    } else {
      // Woodland floor only where trees close in on all sides. A lone tree stands on grass.
      const inWoods = tile === 'T' && (['up', 'down', 'left', 'right'] as const).every((dir) => 'T~'.includes(tileAt(neighbour(cell, dir))));
      const grass = `grass${Math.floor(hash(cell.x, cell.y) * 3)}` as keyof typeof GROUNDS;
      const ground = inWoods ? 'dirt' : (GROUND_OF[tile] ?? grass);
      this.track(this.add.image(x, y, texture.ground(view, ground)).setDepth(GROUND_DEPTH));
    }

    const block = BLOCK_OF[tile];
    if (block && !(tile === 'G' && flags.gateOpen)) {
      // The texture's ground centre is 8px above its bottom edge. See blockTile().
      this.track(this.add.image(x, y + TILE / 2, texture.block(view, block)).setOrigin(0.5, 1).setDepth(y));
    }
    if (tile === 'T') stand(texture.tree(hash(cell.x, cell.y, 3) > 0.5 ? 1 : 0), Math.round(hash(cell.x, cell.y, 1) * 4 - 2), Math.round(hash(cell.x, cell.y, 2) * 3 - 1), 6);
    if (tile === 'k') stand(texture.prop('kettle'));
    if (tile === '*') stand(texture.prop('lamp'));
    if (tile === 'w') this.wheel = this.track(this.add.image(x, y - 7, texture.wheel).setDepth(y + TILE));
    if (tile === 'o' || tile === 'r') {
      for (const [dx, dy] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]] as const) {
        const at = this.projection.toScreen({ x: cell.x + dx, y: cell.y + dy });
        stand(texture.tuft(tile === 'o' ? 'tall' : 'reeds'), Math.round(at.x - x), Math.round(at.y - y), 3);
      }
    }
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
    if (this.session.view === 'topdown') camera.setBounds(-TILE / 2, -TILE / 2, MAP[0].length * TILE, MAP.length * TILE);
    else camera.removeBounds();
    camera.setZoom(Math.max(2, Math.floor(Math.min(width / 250, height / 170))));
  }
}
