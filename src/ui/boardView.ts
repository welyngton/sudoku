/** Desenho do tabuleiro, incluindo as caixinhas de anotação de cada casa. */
import Phaser from 'phaser';
import { Grid, PEERS, colOf, rowOf } from '../core/board';
import type { Rect } from './layout';
import { addText } from './text';
import { COLORS } from './theme';

export interface BoardState {
  values: Grid;
  givens: Grid;
  /** Anotações por casa (máscara de bits). */
  notes: number[];
  selected: number;
  wrong?: (cell: number) => boolean;
  highlight?: number[];
  /** Casa com contorno pulsante (tutorial). */
  target?: number;
  noteMode?: boolean;
}

export type CellHandler = (cell: number, slotDigit: number) => void;

/** Preenche o fundo de uma casa. */
function cellColor(state: BoardState, i: number): number {
  const { selected, values } = state;
  if (state.wrong?.(i)) return COLORS.errorSoft;
  if (i === selected) return COLORS.selected;
  if (state.highlight?.includes(i)) return COLORS.accentSoft;
  if (selected >= 0 && values[i] && values[i] === values[selected]) return COLORS.same;
  if (selected >= 0 && PEERS[selected].includes(i)) return COLORS.peer;
  return COLORS.paper;
}

/**
 * Desenha o tabuleiro em `rect`. `onCell` recebe a casa tocada e o dígito da
 * caixinha de anotação sob o ponteiro.
 */
export function addBoard(scene: Phaser.Scene, rect: Rect, state: BoardState, onCell: CellHandler): void {
  const cell = rect.w / 9;
  const slot = cell / 3;
  const g = scene.add.graphics();
  g.fillStyle(COLORS.paper, 1).fillRoundedRect(rect.x - 4, rect.y - 4, rect.w + 8, rect.h + 8, 8);

  for (let i = 0; i < 81; i++) {
    const x = rect.x + colOf(i) * cell;
    const y = rect.y + rowOf(i) * cell;
    g.fillStyle(cellColor(state, i), 1).fillRect(x, y, cell, cell);
  }

  for (let i = 0; i < 81; i++) {
    const x = rect.x + colOf(i) * cell;
    const y = rect.y + rowOf(i) * cell;
    const value = state.values[i];
    if (value) {
      const given = state.givens[i] !== 0;
      const color = state.wrong?.(i) ? COLORS.error : given ? COLORS.ink : COLORS.blue;
      addText(scene, x + cell / 2, y + cell / 2, String(value), cell * 0.62, { color, bold: given });
      continue;
    }
    const showSlots = state.noteMode && i === state.selected;
    for (let d = 1; d <= 9; d++) {
      const sx = x + ((d - 1) % 3) * slot;
      const sy = y + Math.floor((d - 1) / 3) * slot;
      const marked = (state.notes[i] & (1 << d)) !== 0;
      if (showSlots) g.lineStyle(1, COLORS.teal, 0.45).strokeRect(sx + 1, sy + 1, slot - 2, slot - 2);
      if (!marked) continue;
      g.fillStyle(COLORS.teal, 0.14).fillRoundedRect(sx + 0.5, sy + 0.5, slot - 1, slot - 1, slot * 0.2);
      addText(scene, sx + slot / 2, sy + slot / 2, String(d), Math.max(7, slot * 0.82), { color: COLORS.teal, bold: true });
    }
  }

  // As linhas são desenhadas por cima dos fundos e das anotações.
  const lines = scene.add.graphics();
  for (let k = 0; k <= 9; k++) {
    const thick = k % 3 === 0;
    lines.lineStyle(thick ? Math.max(2, cell * 0.06) : 1, thick ? COLORS.ink : COLORS.line, 1);
    lines.lineBetween(rect.x + k * cell, rect.y, rect.x + k * cell, rect.y + rect.h);
    lines.lineBetween(rect.x, rect.y + k * cell, rect.x + rect.w, rect.y + k * cell);
  }

  if (state.target !== undefined && state.target >= 0) {
    const ring = scene.add.graphics();
    ring.lineStyle(Math.max(3, cell * 0.09), COLORS.accent, 1);
    ring.strokeRect(rect.x + colOf(state.target) * cell, rect.y + rowOf(state.target) * cell, cell, cell);
    scene.tweens.add({ targets: ring, alpha: 0.25, duration: 600, yoyo: true, repeat: -1 });
  }

  const zone = scene.add.zone(rect.x, rect.y, rect.w, rect.h).setOrigin(0).setInteractive({ useHandCursor: true });
  zone.on('pointerdown', (_p: Phaser.Input.Pointer, lx: number, ly: number) => {
    const col = Math.min(8, Math.floor(lx / cell));
    const row = Math.min(8, Math.floor(ly / cell));
    const sc = Math.min(2, Math.floor((lx - col * cell) / slot));
    const sr = Math.min(2, Math.floor((ly - row * cell) / slot));
    onCell(row * 9 + col, sr * 3 + sc + 1);
  });
}
