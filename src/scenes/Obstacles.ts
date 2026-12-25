import type Phaser from 'phaser';
import type { Building } from '../art/buildings.ts';
import { building, texture } from '../art/textures.ts';
import type { Plate } from '../art/temple.ts';
import { ART } from '../art/voxels.ts';
import { neighbour, type Cell } from '../core/world.ts';
import { bouldersOn, doubleOn, isFilled, obstaclesOn, ropeOn, waterIn, type Obstacle, type ObstacleKind, type Trail } from '../data/obstacles.ts';
import { GLASSES } from '../data/caves.ts';
import { runsDown, type Channel } from '../data/mill.ts';
import { projectionOf, type MapId } from '../data/map.ts';
import { canDo } from '../data/wonders.ts';
import type { Session } from '../state.ts';
import { calm } from './screen.ts';

/*
 * What is in your way, as pictures, and what happens to them. Nothing in here decides anything: core/field.ts has already said what
 * a step does, and by the time one of these starts to move, the save knows where it is going to stop.
 */

const FINE = 1 / ART;
/** Things you stand on are part of the ground, wherever you are on the screen. */
const FLAT = -9_990;
const MODELS: Partial<Record<ObstacleKind, Building>> = { thorns: 'thorns', stone: 'stone', sinking: 'sinking', fake: 'stone', mark: 'mark', pit: 'pit' };
/** They stand up. Everything else is something you can stand on, or in. */
const UPRIGHT: readonly ObstacleKind[] = ['thorns', 'stele', 'glass', 'lever', 'wall'];
const STELES = { knot: 'steleKnot', boulder: 'steleBoulder', ferry: 'steleFerry', leap: 'steleLeap' } as const satisfies Record<string, Building>;

/** Which way it runs. A reflection that swaps left and right needs it standing between left and right. */
const glassAt = (map: MapId): Building => (GLASSES[map]?.turn('left') === 'right' ? 'glassAlong' : 'glassAcross');

/** In the mill everything looks the way the water has left it. */
function modelOf({ map, kind, cell, teaches, number }: Obstacle, water: number | undefined): Building {
  if (teaches) return STELES[teaches as keyof typeof STELES];
  const n = number as Channel;
  switch (kind) {
    case 'plate': return `plate${number}` as Plate;
    case 'glass': return glassAt(map);
    case 'wall': return 'kerb';
    case 'race': return `race${n}${runsDown(cell) ? 'Down' : 'Over'}${water === n ? 'Full' : 'Dry'}`;
    case 'raft': return `raft${n}${water === n ? 'Up' : water === 0 ? 'Nailed' : 'Low'}`;
    case 'lever': return number === 0 ? 'drain' : `lever${n}${water === n ? 'Pulled' : 'Up'}`;
    default: return MODELS[kind]!;
  }
}

const key = ({ x, y }: Cell): string => `${x},${y}`;
type Track = <T extends Phaser.GameObjects.GameObject>(object: T) => T;

/** Everything about them that isn't in the story's flags. */
export const trailOf = (trail: Trail): string => {
  const { opened, board: { moved, filled, sunk, full }, map, flags } = trail;
  return [opened.length, Object.entries(moved).map(([home, cell]) => home + key(cell)), filled, sunk, full, doubleOn(trail) !== undefined, canDo('doubt', trail), ropeOn(map, flags)?.x].join('|');
};

export class Obstacles {
  private readonly scene: Phaser.Scene;
  private readonly track: Track;
  private session!: Session;
  private snowy = false;
  /** By the cell they are on. Boulders move, and take their name with them. */
  private pictures = new Map<string, Phaser.GameObjects.Image>();
  private readonly shadows = new Map<Phaser.GameObjects.Image, Phaser.GameObjects.Image>();

  constructor(scene: Phaser.Scene, track: Track) {
    this.scene = scene;
    this.track = track;
  }

  build(session: Session, snowy: boolean): void {
    this.session = session;
    this.snowy = snowy;
    this.pictures.clear();
    this.shadows.clear();
    const { map, flags, board, opened } = session;
    const doubt = canDo('doubt', session);
    const water = waterIn(session);
    for (const one of obstaclesOn(map, session)) {
      const { kind, cell } = one;
      if (kind === 'boulder' || (kind === 'sinking' && board.sunk.includes(key(cell)))) continue;
      const picture = this.put(modelOf(one, water), cell, !UPRIGHT.includes(kind));
      if (kind === 'glass') this.shimmer(picture, cell);
      // The one thing in here that hangs on a wall has to be in front of it.
      if (kind === 'lever' && one.number === 0) picture.setDepth(this.at(neighbour(cell, 'down')).y - 1);
      // Whoever has read enough can see right through it.
      if (kind === 'fake' && doubt) picture.setAlpha(0.32).setTint(0x9fd8ff);
    }
    for (const { cell } of bouldersOn(session)) this.put('boulder', cell);
    const filled = new Set([...board.filled, ...opened.filter((id) => id.startsWith(`${map}:`)).map((id) => id.slice(map.length + 1))]);
    for (const place of filled) {
      const [x, y] = place.split(',').map(Number);
      const cell = { x: x!, y: y! };
      if (isFilled(session, cell)) this.put('filled', cell, true);
    }
    const rope = ropeOn(map, flags);
    if (rope) this.put('rope', rope);
  }

  /** It moves a little, or you would think that it was a wall. */
  private shimmer(picture: Phaser.GameObjects.Image, { x, y }: Cell): void {
    picture.setAlpha(0.72);
    if (!calm()) this.scene.tweens.add({ targets: picture, alpha: 0.5, duration: 900, yoyo: true, repeat: -1, delay: ((x + y) % 5) * 180, ease: 'Sine.inOut' });
  }

  /** Wherever there is water now, or has just been. */
  gush(...channels: (number | undefined)[]): void {
    for (const { kind, number, cell } of obstaclesOn(this.session.map, this.session)) if ((kind === 'race' || kind === 'raft') && channels.includes(number)) this.splash(cell, 0.8);
  }

  /** All of it comes down at once, now that there is nobody left to keep apart. */
  shatter(): void {
    for (const { kind, cell } of obstaclesOn(this.session.map, this.session)) {
      if (kind !== 'glass') continue;
      this.splash(cell, 0.9);
      const picture = this.pictures.get(key(cell));
      if (!picture) continue;
      this.scene.tweens.killTweensOf(picture);
      this.scene.tweens.add({ targets: picture, alpha: 0, y: '+=6', duration: 320, ease: 'Quad.in' });
    }
  }

  /** One tile further, and possibly down. */
  push(from: Cell, lands: Cell, splash: boolean, duration: number): void {
    const picture = this.pictures.get(key(from));
    if (!picture) return;
    this.pictures.delete(key(from));
    this.pictures.set(key(lands), picture);
    const [a, b] = [this.at(from), this.at(lands)];
    const depth = Math.max(a.y, b.y);
    picture.setDepth(depth);
    this.dust(a);
    const shadow = this.shadows.get(picture);
    this.scene.tweens.add({
      targets: shadow ? [picture, shadow] : picture, x: `+=${b.x - a.x}`, y: `+=${b.y - a.y}`, duration, ease: 'Sine.inOut',
      onComplete: () => {
        picture.setDepth(b.y);
        if (splash) this.drop(picture, lands);
      },
    });
  }

  private drop(picture: Phaser.GameObjects.Image, cell: Cell): void {
    this.pictures.delete(key(cell));
    this.put('filled', cell, true);
    this.splash(cell);
    this.shadows.get(picture)?.setVisible(false);
    this.scene.tweens.add({ targets: picture, y: '+=9', alpha: 0, duration: 200, ease: 'Quad.in', onComplete: () => picture.setVisible(false) });
  }

  /** It was only ever good for one step. */
  sink(cell: Cell): void {
    const picture = this.pictures.get(key(cell));
    if (!picture) return;
    this.pictures.delete(key(cell));
    if (calm()) return void picture.setVisible(false);
    this.scene.tweens.add({ targets: picture, x: '+=1', duration: 45, yoyo: true, repeat: 2 });
    this.scene.tweens.add({ targets: picture, y: '+=5', alpha: 0, delay: 200, duration: 320, ease: 'Quad.in', onStart: () => this.splash(cell, 0.6) });
  }

  /** Down on one side, and back up when nobody is looking. */
  tip(cell: Cell): void {
    const picture = this.pictures.get(key(cell));
    if (picture && !calm()) this.scene.tweens.add({ targets: picture, y: '+=9', alpha: 0.25, duration: 200, ease: 'Quad.in' });
  }

  cut(cell: Cell): Promise<void> {
    const picture = this.pictures.get(key(cell));
    this.pictures.delete(key(cell));
    const { x, y } = this.at(cell);
    if (!calm()) {
      this.track(this.scene.add.particles(x, y - 4, texture.puff, {
        speed: { min: 14, max: 40 }, scale: { start: 0.35, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: [0xd9505a, 0x7d9a55, 0xd9c6a0], lifespan: 520, quantity: 14, emitting: false,
      }).setDepth(y + 1)).explode(14);
    }
    return new Promise((done) => {
      if (!picture) return done();
      this.scene.tweens.add({ targets: picture, alpha: 0, y: '+=4', duration: 280, ease: 'Quad.in', onComplete: () => done() });
    });
  }

  splash(cell: Cell, size = 1): void {
    if (calm()) return;
    const { x, y } = this.at(cell);
    this.track(this.scene.add.particles(x, y, texture.puff, {
      speedX: { min: -30 * size, max: 30 * size }, speedY: { min: -58 * size, max: -20 * size }, gravityY: 150, scale: { start: 0.32 * size, end: 0.08 }, alpha: { start: 0.95, end: 0.2 }, tint: 0xdff4ee, lifespan: 620, emitting: false,
    }).setDepth(y + 2)).explode(Math.round(16 * size));
  }

  private dust({ x, y }: Cell): void {
    if (calm()) return;
    this.track(this.scene.add.particles(x, y + 5, texture.puff, {
      speedX: { min: -12, max: 12 }, speedY: { min: -9, max: -2 }, scale: { start: 0.2, end: 0.45 }, alpha: { start: 0.5, end: 0 }, lifespan: 460, emitting: false,
    }).setDepth(y - 1)).explode(5);
  }

  private at(cell: Cell): Cell {
    return projectionOf(this.session.map, this.session.view).toScreen(cell);
  }

  private put(model: Building, cell: Cell, flat = false): Phaser.GameObjects.Image {
    const { x, y } = this.at(cell);
    // Stones in a river stay wet. Under snow, nobody could see which ones have cracks, and that is the whole point of the cracks.
    const isWet = model === 'stone' || model === 'sinking' || model === 'filled';
    const { key: picture, anchor } = building(this.scene, model, this.session.view, this.snowy && !isWet);
    const image = this.track(this.scene.add.image(x - anchor.x * FINE, y - anchor.y * FINE, picture).setOrigin(0).setScale(FINE).setDepth(flat ? FLAT : y));
    if (model === 'boulder') this.shadows.set(image, this.track(this.scene.add.image(x, y + 4, texture.shadow).setScale(1.25 * FINE).setDepth(FLAT)));
    this.pictures.set(key(cell), image);
    return image;
  }
}
