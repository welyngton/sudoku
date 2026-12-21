/** Botão arredondado com texto e/ou ícone vetorial. */
import Phaser from 'phaser';
import { audio } from '../services/audio';
import type { Rect } from './layout';
import { addText } from './text';
import { COLORS } from './theme';

export type Icon = 'undo' | 'erase' | 'notes' | 'hint' | 'pause' | 'back' | 'dice' | 'music' | 'sound';

export interface ButtonOptions {
  label?: string;
  sub?: string;
  icon?: Icon;
  fill?: number;
  color?: number;
  /** Estado ligado (realça o botão). */
  active?: boolean;
  disabled?: boolean;
  size?: number;
  onClick: () => void;
}

/** Desenha um ícone centrado em (x, y) dentro de um quadrado de lado `s`. */
function drawIcon(g: Phaser.GameObjects.Graphics, icon: Icon, x: number, y: number, s: number, color: number): void {
  const u = s / 2;
  g.lineStyle(Math.max(1.5, s * 0.11), color, 1).fillStyle(color, 1);
  const line = (...p: number[]): void => {
    g.beginPath();
    g.moveTo(x + p[0] * u, y + p[1] * u);
    for (let i = 2; i < p.length; i += 2) g.lineTo(x + p[i] * u, y + p[i + 1] * u);
    g.strokePath();
  };
  switch (icon) {
    case 'undo':
      line(-0.3, -0.8, -0.8, -0.3, -0.3, 0.2);
      line(-0.8, -0.3, 0.3, -0.3, 0.75, 0.1, 0.75, 0.45, 0.3, 0.8, -0.2, 0.8);
      break;
    case 'erase':
      line(-0.9, 0.2, 0.1, -0.8, 0.85, -0.05, 0, 0.8, -0.3, 0.8, -0.9, 0.2);
      line(-0.45, -0.25, 0.4, 0.4);
      line(0, 0.8, 0.9, 0.8);
      break;
    case 'notes':
      line(-0.8, 0.8, -0.65, 0.3, 0.4, -0.75, 0.75, -0.4, -0.3, 0.65, -0.8, 0.8);
      line(0.2, -0.55, 0.55, -0.2);
      break;
    case 'hint':
      g.strokeCircle(x, y - 0.25 * u, 0.55 * u);
      line(-0.3, 0.5, 0.3, 0.5);
      line(-0.2, 0.82, 0.2, 0.82);
      break;
    case 'pause':
      g.fillRect(x - 0.5 * u, y - 0.6 * u, 0.32 * u, 1.2 * u);
      g.fillRect(x + 0.18 * u, y - 0.6 * u, 0.32 * u, 1.2 * u);
      break;
    case 'back':
      line(0.3, -0.65, -0.35, 0, 0.3, 0.65);
      break;
    case 'dice':
      g.strokeRoundedRect(x - 0.75 * u, y - 0.75 * u, 1.5 * u, 1.5 * u, 0.3 * u);
      for (const [dx, dy] of [[-0.33, -0.33], [0, 0], [0.33, 0.33]]) g.fillCircle(x + dx * u, y + dy * u, 0.13 * u);
      break;
    case 'music':
      line(-0.3, 0.55, -0.3, -0.55, 0.65, -0.8, 0.65, 0.35);
      g.fillCircle(x - 0.52 * u, y + 0.55 * u, 0.25 * u);
      g.fillCircle(x + 0.43 * u, y + 0.35 * u, 0.25 * u);
      break;
    case 'sound':
      line(-0.8, -0.25, -0.45, -0.25, 0, -0.7, 0, 0.7, -0.45, 0.25, -0.8, 0.25, -0.8, -0.25);
      line(0.35, -0.35, 0.55, 0, 0.35, 0.35);
      line(0.6, -0.65, 0.9, 0, 0.6, 0.65);
      break;
  }
}

export function addButton(scene: Phaser.Scene, rect: Rect, opts: ButtonOptions): void {
  const { x, y, w, h } = rect;
  const fill = opts.active ? COLORS.accent : (opts.fill ?? COLORS.panel);
  const color = opts.active ? COLORS.ink : (opts.color ?? COLORS.paper);
  const radius = Math.min(14, h * 0.28, w * 0.28);
  const g = scene.add.graphics();
  const paint = (hover: boolean): void => {
    g.clear();
    g.fillStyle(0x000000, 0.25).fillRoundedRect(x, y + 3, w, h, radius);
    g.fillStyle(fill, 1).fillRoundedRect(x, y, w, h, radius);
    if (hover) g.fillStyle(0xffffff, 0.12).fillRoundedRect(x, y, w, h, radius);
  };
  paint(false);
  const content: (Phaser.GameObjects.Graphics | Phaser.GameObjects.Text)[] = [g];
  const size = opts.size ?? Math.min(h * 0.4, 24);
  const cx = x + w / 2;

  if (opts.icon) {
    const stacked = !!opts.label && h >= 40;
    const s = Math.min(h * (stacked ? 0.36 : 0.5), w * 0.5, 30);
    const ig = scene.add.graphics();
    drawIcon(ig, opts.icon, cx, stacked ? y + h * 0.36 : y + h / 2, s, color);
    content.push(ig);
    if (stacked) {
      content.push(addText(scene, cx, y + h * 0.75, opts.label!, Math.min(h * 0.22, 15), { color, width: w - 6 }));
    }
  } else if (opts.label) {
    const ly = opts.sub ? y + h * 0.36 : y + h / 2;
    content.push(addText(scene, cx, ly, opts.label, size, { color, bold: true, width: w - 10, height: h }));
    if (opts.sub) {
      content.push(addText(scene, cx, y + h * 0.74, opts.sub, Math.min(h * 0.24, 14), { color, width: w - 10 }));
    }
  }

  if (opts.disabled) {
    content.forEach((c) => c.setAlpha(0.35));
    return;
  }
  const zone = scene.add.zone(x, y, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
  zone.on('pointerover', () => paint(true));
  zone.on('pointerout', () => paint(false));
  zone.on('pointerdown', () => {
    audio.unlock();
    audio.play('click');
    opts.onClick();
  });
}
