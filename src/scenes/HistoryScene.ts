/** A história do Sudoku em uma linha do tempo paginada. */
import { t } from '../i18n';
import { addButton } from '../ui/button';
import { cells, clamp } from '../ui/layout';
import { addText } from '../ui/text';
import { COLORS } from '../ui/theme';
import { BaseScene, View } from './BaseScene';

export class HistoryScene extends BaseScene {
  private page = 0;

  constructor() {
    super('history');
  }

  init(): void {
    this.page = 0;
  }

  override create(): void {
    super.create();
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'ArrowLeft') this.turn(-1);
      if (e.key === 'ArrowRight') this.turn(1);
    };
    this.input.keyboard?.on('keydown', onKey);
    this.events.once('shutdown', () => this.input.keyboard?.off('keydown', onKey));
  }

  private turn(delta: number): void {
    const next = clamp(this.page + delta, 0, t().historyPages.length - 1);
    if (next !== this.page) {
      this.page = next;
      this.refresh();
    }
  }

  protected build({ w, h }: View): void {
    const pages = t().historyPages;
    const page = pages[this.page];
    const gap = clamp(Math.min(w, h) * 0.025, 6, 16);
    const headerH = clamp(h * 0.1, 38, 64);
    this.backButton({ x: gap, y: gap / 2, w: headerH - gap, h: headerH - gap });
    addText(this, w / 2, headerH / 2, t().history, 24, { bold: true, width: w - headerH * 2 });

    const navH = clamp(h * 0.09, 36, 56);
    const width = Math.min(w - gap * 2, 640);
    const x = (w - width) / 2;
    const cardH = Math.min(h - headerH - navH - gap * 4 - 14, 520);
    const y = headerH + (h - headerH - navH - gap * 3 - 14 - cardH) / 2;
    this.add.graphics().fillStyle(COLORS.paper, 1).fillRoundedRect(x, y, width, cardH, 18);

    const yearH = clamp(cardH * 0.2, 30, 80);
    const titleH = clamp(cardH * 0.13, 24, 48);
    addText(this, w / 2, y + gap + yearH / 2, page.year, yearH * 0.85, { bold: true, color: COLORS.accent });
    addText(this, w / 2, y + gap + yearH + titleH / 2, page.title, titleH * 0.6, { bold: true, color: COLORS.ink, width: width - 30 });
    const bodyH = cardH - yearH - titleH - gap * 3;
    addText(this, w / 2, y + gap * 2 + yearH + titleH + bodyH / 2, page.body, 21, { color: COLORS.ink, wrap: true, width: width - 40, height: bodyH });

    // Indicador de página.
    const dots = this.add.graphics();
    pages.forEach((_, i) => {
      dots.fillStyle(i === this.page ? COLORS.accent : COLORS.panelHi, 1);
      dots.fillCircle(w / 2 + (i - (pages.length - 1) / 2) * 16, y + cardH + gap + 4, 4);
    });

    const [prev, next] = cells({ x, y: h - navH - gap, w: width, h: navH }, 2, 2, gap);
    addButton(this, prev, { label: t().prev, disabled: this.page === 0, onClick: () => this.turn(-1) });
    addButton(this, next, {
      label: this.page === pages.length - 1 ? t().menu : t().next,
      fill: COLORS.accent,
      color: COLORS.ink,
      onClick: () => (this.page === pages.length - 1 ? this.scene.start('menu') : this.turn(1)),
    });
  }
}
