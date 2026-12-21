/** Escolha do nível e sorteio do número da fase. */
import { LEVELS } from '../core/generator';
import { randomSeed } from '../core/rng';
import { t } from '../i18n';
import { bestTime } from '../services/storage';
import { addButton } from '../ui/button';
import { cells, clamp, modeFor } from '../ui/layout';
import { addText } from '../ui/text';
import { COLORS } from '../ui/theme';
import { formatTime } from '../ui/time';
import { BaseScene, View } from './BaseScene';

export class LevelScene extends BaseScene {
  private seed = 1;

  constructor() {
    super('levels');
  }

  init(): void {
    this.seed = randomSeed();
  }

  protected build({ w, h }: View): void {
    const gap = clamp(Math.min(w, h) * 0.022, 6, 14);
    const headerH = clamp(h * 0.11, 40, 70);
    this.backButton({ x: gap, y: gap, w: headerH - gap, h: headerH - gap });
    addText(this, w / 2, gap + (headerH - gap) / 2, t().chooseLevel, 26, { bold: true, width: w - headerH * 2 - gap });

    const width = Math.min(w - gap * 2, modeFor(w, h) === 'side' ? 760 : 460);
    const x = (w - width) / 2;
    const rowH = clamp(h * 0.09, 36, 56);
    const cols = modeFor(w, h) === 'side' ? 2 : 1;
    const rows = Math.ceil(LEVELS.length / cols);
    const listH = rows * 76 + (rows - 1) * gap;
    // Centraliza o conjunto quando sobra espaço vertical.
    let y = headerH + gap + Math.max(0, (h - headerH - rowH - listH - gap * 4) / 2);

    addText(this, x + width / 4, y + rowH / 2, `${t().stage} #${this.seed}`, 22, { bold: true, color: COLORS.selected, width: width / 2 - gap });
    addButton(this, { x: x + width / 2, y, w: width / 2, h: rowH }, {
      label: `⟳ ${t().randomize}`,
      fill: COLORS.teal,
      onClick: () => {
        this.seed = randomSeed();
        this.refresh();
      },
    });
    y += rowH + gap * 1.5;

    const areaH = Math.min(h - y - gap, listH);
    cells({ x, y, w: width, h: areaH }, LEVELS.length, cols, gap).forEach((rect, i) => {
      const level = LEVELS[i];
      const best = bestTime(level);
      const stars = '★'.repeat(level) + '☆'.repeat(5 - level);
      addButton(this, rect, {
        label: t()[`level${level}`],
        sub: best === null ? stars : `${stars}  ·  ${t().best}: ${formatTime(best)}`,
        size: 21,
        onClick: () => this.scene.start('game', { level, seed: this.seed }),
      });
    });
  }
}
