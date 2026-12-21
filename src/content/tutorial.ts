/** Roteiro do tutorial interativo: o que mostrar e o que o jogador precisa fazer. */
import { BOXES, COLS, Grid, ROWS, candidateMask, digitsOf, parseGrid } from '../core/board';
import { findHiddenSingle } from '../core/techniques';
import type { Messages } from '../i18n/locales/pt';

export type StepId = keyof Messages['tutorialSteps'];

export interface TutorialStep {
  id: StepId;
  grid: Grid;
  /** Casas realçadas. */
  highlight: number[];
  /** Casa em que o jogador deve agir (quando há tarefa). */
  target?: number;
  /** Dígitos esperados: um para preencher, vários para anotar. */
  expect?: number[];
  mode?: 'place' | 'find' | 'notes';
  /** Anotações já exibidas (máscaras), para ilustrar. */
  notes?: Record<number, number[]>;
}

export const SOLVED = parseGrid(
  '534678912672195348198342567859761423426853791713924856961537284287419635345286179',
);
export const EXAMPLE = parseGrid(
  '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79',
);

const without = (grid: Grid, ...cells: number[]): Grid => grid.map((v, i) => (cells.includes(i) ? 0 : v));

function fillStep(id: StepId, cell: number, unit: number[]): TutorialStep {
  return { id, grid: without(SOLVED, cell), highlight: unit, target: cell, expect: [SOLVED[cell]], mode: 'place' };
}

/** Monta o passo "único lugar" a partir de um único oculto real do exemplo. */
function hiddenStep(): TutorialStep {
  const cand = EXAMPLE.map((v, i) => (v ? 0 : candidateMask(EXAMPLE, i)));
  // Prefere um caso em que a casa tenha outros candidatos (não seja óbvio).
  for (const unit of BOXES) {
    for (let d = 1; d <= 9; d++) {
      const spots = unit.filter((c) => cand[c] & (1 << d));
      if (spots.length === 1 && digitsOf(cand[spots[0]]).length > 1) {
        return { id: 'hidden', grid: EXAMPLE, highlight: unit, target: spots[0], expect: [d], mode: 'find' };
      }
    }
  }
  const any = findHiddenSingle(cand)!;
  return { id: 'hidden', grid: EXAMPLE, highlight: any.unit, target: any.cell, expect: [any.digit], mode: 'find' };
}

const nakedCell = 40;
const notesCell = 2;
// Casas 0 e 1 ficam com o par {3,5}, que elimina 3 e 5 da casa 2.
const pairGrid = without(SOLVED, 0, 1, 2, 28, 47, 72, 74);

export const TUTORIAL: TutorialStep[] = [
  { id: 'welcome', grid: SOLVED, highlight: [] },
  fillStep('row', 2, ROWS[0]),
  fillStep('column', 25, COLS[7]),
  fillStep('box', 64, BOXES[6]),
  {
    id: 'naked',
    grid: EXAMPLE,
    highlight: [nakedCell],
    target: nakedCell,
    expect: digitsOf(candidateMask(EXAMPLE, nakedCell)),
    mode: 'place',
  },
  hiddenStep(),
  {
    id: 'notes',
    grid: EXAMPLE,
    highlight: [notesCell],
    target: notesCell,
    expect: digitsOf(candidateMask(EXAMPLE, notesCell)),
    mode: 'notes',
  },
  {
    id: 'pairs',
    grid: pairGrid,
    highlight: [0, 1, 2],
    notes: { 0: [3, 5], 1: [3, 5], 2: [3, 4, 5] },
  },
  { id: 'tools', grid: EXAMPLE, highlight: [] },
  { id: 'done', grid: SOLVED, highlight: [] },
];
