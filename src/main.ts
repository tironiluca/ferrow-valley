import Phaser from 'phaser';
import '@fontsource/atkinson-hyperlegible-next/latin-500.css';
import '@fontsource/atkinson-hyperlegible-next/latin-700.css';
import './ui/ui.css';
import { BattleScene } from './scenes/BattleScene.ts';
import { EvolutionScene } from './scenes/EvolutionScene.ts';
import { OverworldScene } from './scenes/OverworldScene.ts';
import { density, fillWindow } from './scenes/screen.ts';
import { settleIn } from './install.ts';
import { loadMotion } from './motion.ts';
import { loadLanguage, loadSession } from './state.ts';
import { Ui } from './ui/ui.ts';
import { prepareIllustrations } from './art/illustrations.ts';

// Composition root: the only place that knows about everything.
loadLanguage();
loadMotion();
void prepareIllustrations().then(() => {
  const ui = new Ui(document.getElementById('ui')!);

  fillWindow(new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#2c5a45',
    pixelArt: true,
    scale: { mode: Phaser.Scale.NONE, width: Math.ceil(innerWidth * density()), height: Math.ceil(innerHeight * density()), zoom: 1 / density() },
    banner: false,
    audio: { noAudio: true },
    scene: [new OverworldScene(loadSession(), ui), new BattleScene(ui), new EvolutionScene(ui)],
  }));
  void settleIn();
});
