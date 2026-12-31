import type Phaser from 'phaser';
import { hash } from '../art/colour.ts';
import { treeAt } from '../art/land.ts';
import { forestFloor, look } from '../art/textures.ts';
import { ART } from '../art/voxels.ts';
import { TILE } from '../core/projection.ts';
import { MAPS, projectionOf, seasonOf, tilesOf } from '../data/map.ts';
import type { Session } from '../state.ts';
import { coveredRows, frameRoom, outdoorFrame, projectedRoom, worldZoom } from './roomFraming.ts';
import { pageSize } from './screen.ts';
import { GROUND_DEPTH, groundTint } from './worldPresentation.ts';

type WorldView = Pick<Session, 'map' | 'flags' | 'view'>;
type Covers = { top: number; bottom: number; corners: number };
const FINE = 1 / ART;

/** Owns the overworld camera, fitting and forest beyond the map; it never changes the session or board. */
export class WorldCamera {
  private outside: Phaser.GameObjects.GameObject[] = [];
  private room: [number, number] = [0, 0];

  private readonly scene: Phaser.Scene;
  private readonly covers: () => Covers;

  constructor(scene: Phaser.Scene, covers: () => Covers) {
    this.scene = scene;
    this.covers = covers;
  }

  follow(view: WorldView, player: Phaser.GameObjects.Container): void {
    // Phaser clamps the initial follow position to its current bounds. Replace any bounds from the previous
    // map/projection first, otherwise turning the view can begin with the hero somewhere off-screen.
    if (this.fit(view) === 'follow') this.scene.cameras.main.startFollow(player, true, 0.16, 0.16);
  }

  /** Refitting only when the HUD has actually changed its coverage avoids redrawing the scenery every step. */
  sync(view: WorldView): void {
    if (this.margins().join() !== this.room.join()) this.fit(view);
  }

  /** Seventeen tiles across a phone. Closer looks prettier, but you should see where you're going. */
  fit(view: WorldView): 'follow' | 'fixed' {
    const { width, height, density } = pageSize(this.scene);
    const camera = this.scene.cameras.main;
    const { indoor, darkness, whole } = MAPS[view.map];
    const snowy = !indoor && seasonOf(view.map, view.flags) === 'winter';
    camera.setBackgroundColor(indoor ? '#23263a' : darkness ? '#0c0f22' : snowy ? '#8fa3c4' : '#2c5a45');
    camera.setZoom(worldZoom(width, height, density, ART));
    const home = view.map === 'guild' || view.map === 'jospers';
    if (whole || home) {
      this.fitRoom(view, home);
      return 'fixed';
    }
    this.edge(view);
    return 'follow';
  }

  private fitRoom(view: WorldView, home: boolean): void {
    const camera = this.scene.cameras.main;
    const { density } = pageSize(this.scene);
    const tiles = tilesOf(view.map, view.flags);
    const { left, top, width, height } = projectedRoom(tiles[0]!.length, tiles.length, projectionOf(view.map, view.view));
    const { top: over, bottom: under, corners: thumbs } = this.covers();
    // In a puzzle's isometric view the two ends are half a rock each. Keep the whole picture in a house.
    const ends = !home && view.view === 'iso' ? 2 * TILE : 0;
    const fitting = frameRoom({
      viewport: { width: camera.width, height: camera.height },
      room: { width: width - ends, height },
      zoom: camera.zoom,
      covers: { top: over * density, bottom: under * density, corners: thumbs * density },
      margin: home ? 14 * density : 0,
      closer: home,
    });
    camera.setZoom(fitting.zoom);
    this.edge(view);
    camera.stopFollow();
    camera.centerOn(left + width / 2, top + height / 2 + fitting.offset);
  }

  private margins(): [number, number] {
    const { top, corners } = this.covers();
    return coveredRows(top, corners, this.scene.cameras.main.zoom, pageSize(this.scene).density);
  }

  private edge({ map, flags, view }: WorldView): void {
    const scene = this.scene;
    const camera = scene.cameras.main;
    const { indoor } = MAPS[map];
    const [tiles, season] = [tilesOf(map, flags), seasonOf(map, flags)];
    for (const object of this.outside) object.destroy();
    this.outside = [];
    this.room = this.margins();
    if (view !== 'topdown' || indoor) return void camera.removeBounds();
    const [columns, rows] = [tiles[0]!.length, tiles.length];
    const { left, top, width, height, beside, above, below } = outdoorFrame(columns, rows, camera.displayWidth, camera.displayHeight, this.room);
    camera.setBounds(left, top, width, height);
    if (!beside && !above && !below) return;
    this.outside.push(scene.add.tileSprite(left, top, width * ART, height * ART, forestFloor(scene, season)).setOrigin(0).setScale(FINE).setDepth(GROUND_DEPTH - 1));
    const projection = projectionOf(map, view);
    for (let y = -above; y < rows + below; y++) {
      for (let x = -beside; x < columns + beside; x++) {
        if (x >= 0 && y >= 0 && x < columns && y < rows) continue;
        const at = projection.toScreen({ x, y });
        const tree = scene.add.image(at.x + hash(x, y, 1) * 4 - 2, at.y + 6 + hash(x, y, 2) * 3, look.tree(scene, treeAt({ x, y }, season, map)));
        this.outside.push(tree.setOrigin(0.5, 1).setScale(FINE).setDepth(at.y).setFlipX(hash(x, y, 5) > 0.5).setTint(groundTint(map, { x, y })));
      }
    }
  }
}
