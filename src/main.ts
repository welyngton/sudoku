/** Ponto de entrada: preferências, instância do Phaser e redimensionamento. */
import Phaser from 'phaser';
import { detectLang, setLang } from './i18n';
import { GameScene } from './scenes/GameScene';
import { HistoryScene } from './scenes/HistoryScene';
import { LevelScene } from './scenes/LevelScene';
import { MenuScene } from './scenes/MenuScene';
import { TutorialScene } from './scenes/TutorialScene';
import { audio } from './services/audio';
import { loadSettings } from './services/storage';
import { pixelRatio } from './ui/text';
import { COLORS } from './ui/theme';

const settings = loadSettings();
setLang(settings.lang ?? detectLang(navigator.languages));
audio.setMusic(settings.music);
audio.setSound(settings.sound);

const host = document.getElementById('game')!;
/** Tamanho em pixels físicos, para texto nítido em telas de alta densidade. */
const size = (): [number, number] => [
  Math.round(host.clientWidth * pixelRatio()),
  Math.round(host.clientHeight * pixelRatio()),
];
const [width, height] = size();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: host,
  backgroundColor: COLORS.bg,
  banner: false,
  audio: { noAudio: true },
  scale: { mode: Phaser.Scale.NONE, width, height, zoom: 1 / pixelRatio() },
  scene: [MenuScene, LevelScene, GameScene, TutorialScene, HistoryScene],
});

new ResizeObserver(() => {
  const [w, h] = size();
  if (!w || !h) return;
  game.scale.setZoom(1 / pixelRatio());
  game.scale.resize(w, h);
}).observe(host);

window.addEventListener('pointerup', () => audio.unlock());
window.addEventListener('keydown', () => audio.unlock());
document.addEventListener('visibilitychange', () => audio.setHidden(document.hidden));

if (import.meta.env.MODE === "e2e") (window as unknown as { __game: Phaser.Game }).__game = game;
