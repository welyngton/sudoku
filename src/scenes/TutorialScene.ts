/** Tutorial interativo passo a passo. */
import { TUTORIAL, TutorialStep } from '../content/tutorial';
import { t } from '../i18n';
import { audio } from '../services/audio';
import { addBoard } from '../ui/boardView';
import { addButton } from '../ui/button';
import { Rect, cells, clamp, modeFor } from '../ui/layout';
import { addNumberPad } from '../ui/numberPad';
import { addText } from '../ui/text';
import { COLORS } from '../ui/theme';
import { BaseScene, View } from './BaseScene';

export class TutorialScene extends BaseScene {
  private index = 0;
  private values: number[] = [];
  private noteMask = 0;
  private selected = -1;
  private done = false;
  private feedback = '';

  constructor() {
    super('tutorial');
  }

  init(): void {
    this.goTo(0);
  }

  private get step(): TutorialStep {
    return TUTORIAL[this.index];
  }

  private goTo(index: number): void {
    this.index = index;
    this.values = [...this.step.grid];
    this.noteMask = 0;
    this.feedback = '';
    this.done = !this.step.mode;
    // Nos passos guiados a casa já vem selecionada.
    this.selected = this.step.mode && this.step.mode !== 'find' ? this.step.target! : -1;
    this.refresh();
  }

  private digit(d: number): void {
    const { mode, target, expect } = this.step;
    if (!mode || this.done) return;
    if (mode === 'notes') {
      this.noteMask ^= 1 << d;
      audio.play('note');
      const wanted = expect!.reduce((m, x) => m | (1 << x), 0);
      this.done = this.noteMask === wanted;
      this.feedback = this.done ? t().wellDone : '';
    } else if (this.selected === target && d === expect![0]) {
      this.values[target!] = d;
      this.done = true;
      this.feedback = t().wellDone;
      audio.play('place');
    } else {
      this.feedback = t().tryAgain;
      audio.play('wrong');
    }
    this.refresh();
  }

  protected build({ w, h }: View): void {
    const step = this.step;
    const text = t().tutorialSteps[step.id];
    const gap = clamp(Math.min(w, h) * 0.02, 6, 14);
    const headerH = clamp(h * 0.08, 36, 60);
    this.backButton({ x: gap, y: 4, w: headerH - 8, h: headerH - 8 });
    addText(this, w / 2, headerH / 2, `${t().tutorial} · ${this.index + 1}/${TUTORIAL.length}`, 19, { bold: true, width: w - headerH * 3 });

    let board: Rect;
    let card: Rect;
    let pad: Rect;
    let nav: Rect;
    const navH = clamp(h * 0.075, 34, 56);
    if (modeFor(w, h) === 'stack') {
      const padH = clamp(h * 0.07, 40, 66);
      const side = Math.min(w - gap * 2, h - headerH - navH - padH - 150, 640);
      const x = (w - side) / 2;
      board = { x, y: headerH, w: side, h: side };
      nav = { x, y: h - navH - gap, w: side, h: navH };
      pad = { x, y: nav.y - padH - gap, w: side, h: padH };
      card = { x, y: board.y + side + gap, w: side, h: pad.y - board.y - side - gap * 2 };
    } else if (w < h * 1.35 && h < 520) {
      // Quadrado pequeno: tabuleiro e controles em cima, texto em toda a largura embaixo.
      const cardH = clamp(h * 0.34, 96, 170);
      const side = Math.min(h - headerH - cardH - gap * 2, w * 0.64);
      const panelW = Math.min(w - side - gap * 3, 240);
      const x = (w - side - panelW - gap) / 2;
      board = { x, y: headerH, w: side, h: side };
      const px = x + side + gap;
      const smallNavH = clamp(side * 0.18, 26, 44);
      nav = { x: px, y: board.y + side - smallNavH, w: panelW, h: smallNavH };
      pad = { x: px, y: board.y, w: panelW, h: side - smallNavH - gap };
      card = { x: gap, y: board.y + side + gap, w: w - gap * 2, h: h - board.y - side - gap * 2 };
    } else {
      const side = Math.min(h - headerH - gap, w * 0.56);
      const panelW = Math.min(w - side - gap * 3, 420);
      const x = (w - side - panelW - gap) / 2;
      board = { x, y: headerH + (h - headerH - gap - side) / 2, w: side, h: side };
      const px = x + side + gap;
      const padH = step.mode ? clamp(h * 0.3, 90, 200) : 0;
      nav = { x: px, y: board.y + side - navH, w: panelW, h: navH };
      pad = { x: px, y: nav.y - padH - gap, w: panelW, h: padH };
      card = { x: px, y: board.y, w: panelW, h: pad.y - board.y - gap };
    }

    const notes = new Array(81).fill(0);
    for (const [cell, digits] of Object.entries(step.notes ?? {})) {
      notes[Number(cell)] = digits.reduce((m, d) => m | (1 << d), 0);
    }
    if (step.mode === 'notes') notes[step.target!] = this.noteMask;

    addBoard(
      this,
      board,
      {
        values: this.values,
        givens: step.grid,
        notes,
        selected: this.selected,
        highlight: step.highlight,
        target: step.mode && step.mode !== 'find' && !this.done ? step.target : undefined,
        noteMode: step.mode === 'notes',
      },
      (cell, slot) => {
        if (step.mode === 'notes' && cell === step.target) return this.digit(slot);
        if (step.mode === 'find' && !this.done && !this.values[cell]) {
          this.selected = cell;
          this.feedback = '';
          audio.play('select');
          this.refresh();
        }
      },
    );

    this.drawCard(card, text.title, text.body.replaceAll('{d}', String(step.expect?.[0] ?? '')));

    if (step.mode) {
      addNumberPad(this, pad, {
        cols: modeFor(w, h) === 'stack' ? 9 : 3,
        marked: step.mode === 'notes' ? [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => this.noteMask & (1 << d)) : undefined,
        onDigit: (d) => this.digit(d),
      });
    }

    const last = this.index === TUTORIAL.length - 1;
    const [prev, next] = cells(nav, 2, 2, gap);
    addButton(this, prev, { label: t().prev, disabled: this.index === 0, onClick: () => this.goTo(this.index - 1) });
    addButton(this, next, {
      label: last ? t().playNow : t().next,
      fill: COLORS.accent,
      color: COLORS.ink,
      disabled: !this.done,
      onClick: () => (last ? this.scene.start('game', { level: 1 }) : this.goTo(this.index + 1)),
    });
  }

  private drawCard(card: Rect, title: string, body: string): void {
    this.add.graphics().fillStyle(COLORS.panel, 1).fillRoundedRect(card.x, card.y, card.w, card.h, 14);
    const cx = card.x + card.w / 2;
    const titleH = clamp(card.h * 0.2, 22, 40);
    const feedbackH = this.feedback ? clamp(card.h * 0.16, 18, 28) : 0;
    addText(this, cx, card.y + titleH / 2 + 4, title, titleH * 0.65, { bold: true, color: COLORS.selected, width: card.w - 20 });
    const bodyH = card.h - titleH - feedbackH - 14;
    addText(this, cx, card.y + titleH + 8 + bodyH / 2, body, 19, { wrap: true, width: card.w - 24, height: bodyH });
    if (this.feedback) {
      addText(this, cx, card.y + card.h - feedbackH / 2 - 4, this.feedback, 17, {
        bold: true,
        color: this.done ? 0x7ee0a1 : COLORS.accent,
        width: card.w - 20,
      });
    }
  }
}
