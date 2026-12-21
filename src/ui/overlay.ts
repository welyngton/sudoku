/** Janela modal (pausa, vitória). */
import Phaser from 'phaser';
import { addButton } from './button';
import { clamp } from './layout';
import { addText } from './text';
import { COLORS } from './theme';

export interface OverlayAction {
  label: string;
  primary?: boolean;
  onClick: () => void;
}

export function addOverlay(
  scene: Phaser.Scene,
  view: { w: number; h: number },
  title: string,
  body: string,
  actions: OverlayAction[],
): void {
  const { w, h } = view;
  const shade = scene.add.graphics().fillStyle(0x070a18, 0.82).fillRect(0, 0, w, h);
  // Bloqueia cliques no que está por baixo.
  scene.input.setTopOnly(true);
  scene.add.zone(0, 0, w, h).setOrigin(0).setInteractive();
  shade.setDepth(0);

  const boxW = Math.min(w - 24, 420);
  const btnH = clamp(h * 0.085, 34, 54);
  const boxH = Math.min(h - 16, 150 + actions.length * (btnH + 10));
  const x = (w - boxW) / 2;
  const y = (h - boxH) / 2;
  scene.add.graphics().fillStyle(COLORS.panel, 1).fillRoundedRect(x, y, boxW, boxH, 18);
  addText(scene, w / 2, y + 32, title, 28, { bold: true, color: COLORS.selected, width: boxW - 30 });
  addText(scene, w / 2, y + 96, body, 17, { width: boxW - 30, height: Math.max(30, boxH - 80 - actions.length * (btnH + 10)), wrap: true });
  actions.forEach((a, i) => {
    const by = y + boxH - (actions.length - i) * (btnH + 10) - 4;
    addButton(scene, { x: x + 24, y: by, w: boxW - 48, h: btnH }, {
      label: a.label,
      fill: a.primary ? COLORS.accent : COLORS.panelHi,
      color: a.primary ? COLORS.ink : COLORS.paper,
      onClick: a.onClick,
    });
  });
}
