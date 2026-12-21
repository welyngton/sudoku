/** Teclado numérico 1–9. */
import Phaser from 'phaser';
import { addButton } from './button';
import { Rect, cells } from './layout';
import { COLORS } from './theme';

export interface NumberPadOptions {
  cols: number;
  /** Quantos de cada dígito ainda faltam (opcional). */
  remaining?: (digit: number) => number;
  /** Dígitos já anotados na casa selecionada. */
  marked?: number[];
  onDigit: (digit: number) => void;
}

export function addNumberPad(scene: Phaser.Scene, area: Rect, opts: NumberPadOptions): void {
  const gap = Math.min(8, area.w * 0.02);
  cells(area, 9, opts.cols, gap).forEach((rect, i) => {
    const digit = i + 1;
    const left = opts.remaining?.(digit);
    addButton(scene, rect, {
      label: String(digit),
      sub: left !== undefined && rect.h >= 40 ? String(left) : undefined,
      size: Math.min(rect.h * 0.55, rect.w * 0.7, 34),
      fill: left === 0 ? COLORS.bg : COLORS.panelHi,
      active: opts.marked?.includes(digit),
      onClick: () => opts.onDigit(digit),
    });
  });
}
