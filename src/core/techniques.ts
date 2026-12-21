/**
 * Resolvedor "humano": aplica técnicas lógicas da mais simples à mais avançada.
 * A técnica mais difícil que foi necessária define a dificuldade real da fase.
 *
 * Camadas: 0 único à mostra · 1 único oculto · 2 candidatos travados e pares ·
 * 3 trios e X-Wing · 4 além dessas técnicas.
 */
import { BOXES, CELLS, COLS, Grid, PEERS, ROWS, UNITS, bitCount, candidateMask, digitsOf } from './board';

interface State {
  grid: Grid;
  cand: number[];
}

export interface Single {
  cell: number;
  digit: number;
}

function createState(puzzle: Grid): State {
  const grid = [...puzzle];
  return { grid, cand: grid.map((v, i) => (v ? 0 : candidateMask(grid, i))) };
}

function place(s: State, { cell, digit }: Single): void {
  s.grid[cell] = digit;
  s.cand[cell] = 0;
  for (const p of PEERS[cell]) s.cand[p] &= ~(1 << digit);
}

/** Remove a máscara das casas indicadas; informa se algo mudou. */
function eliminate(s: State, cells: number[], mask: number): boolean {
  let changed = false;
  for (const c of cells) {
    if (s.cand[c] & mask) {
      s.cand[c] &= ~mask;
      changed = true;
    }
  }
  return changed;
}

/** Casa que aceita um único número. */
export function findNakedSingle(cand: number[]): Single | null {
  for (let i = 0; i < CELLS; i++) {
    if (bitCount(cand[i]) === 1) return { cell: i, digit: digitsOf(cand[i])[0] };
  }
  return null;
}

/** Número que só cabe em uma casa de um grupo (linha, coluna ou bloco). */
export function findHiddenSingle(cand: number[], units: number[][] = UNITS): (Single & { unit: number[] }) | null {
  for (const unit of units) {
    for (let d = 1; d <= 9; d++) {
      const spots = unit.filter((c) => cand[c] & (1 << d));
      if (spots.length === 1) return { cell: spots[0], digit: d, unit };
    }
  }
  return null;
}

/** Candidatos travados: interseção entre bloco e linha/coluna. */
function lockedCandidates(s: State): boolean {
  const lines = [...ROWS, ...COLS];
  for (const box of BOXES) {
    for (const line of lines) {
      const shared = box.filter((c) => line.includes(c));
      if (!shared.length) continue;
      for (let d = 1; d <= 9; d++) {
        const bit = 1 << d;
        if (!shared.some((c) => s.cand[c] & bit)) continue;
        const restBox = box.filter((c) => !shared.includes(c));
        const restLine = line.filter((c) => !shared.includes(c));
        if (!restBox.some((c) => s.cand[c] & bit) && eliminate(s, restLine, bit)) return true;
        if (!restLine.some((c) => s.cand[c] & bit) && eliminate(s, restBox, bit)) return true;
      }
    }
  }
  return false;
}

/** Combinações de `k` elementos. */
function combos<T>(items: T[], k: number): T[][] {
  if (k === 0) return [[]];
  return items.flatMap((item, i) => combos(items.slice(i + 1), k - 1).map((rest) => [item, ...rest]));
}

/** Subconjuntos à mostra (pares/trios): k casas que só usam k números. */
function nakedSubset(s: State, k: number): boolean {
  for (const unit of UNITS) {
    const open = unit.filter((c) => s.cand[c] && bitCount(s.cand[c]) <= k);
    for (const group of combos(open, k)) {
      const mask = group.reduce((m, c) => m | s.cand[c], 0);
      if (bitCount(mask) !== k) continue;
      if (eliminate(s, unit.filter((c) => !group.includes(c)), mask)) return true;
    }
  }
  return false;
}

/** Subconjuntos ocultos (pares/trios): k números que só cabem em k casas. */
function hiddenSubset(s: State, k: number): boolean {
  for (const unit of UNITS) {
    const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => unit.some((c) => s.cand[c] & (1 << d)));
    for (const group of combos(digits, k)) {
      const mask = group.reduce((m, d) => m | (1 << d), 0);
      const spots = unit.filter((c) => s.cand[c] & mask);
      if (spots.length !== k) continue;
      let changed = false;
      for (const c of spots) changed = eliminate(s, [c], s.cand[c] & ~mask) || changed;
      if (changed) return true;
    }
  }
  return false;
}

/** X-Wing: um número preso a duas colunas em duas linhas (ou o inverso). */
function xWing(s: State): boolean {
  for (const [lines, cross] of [[ROWS, COLS], [COLS, ROWS]]) {
    for (let d = 1; d <= 9; d++) {
      const bit = 1 << d;
      const pos = lines.map((line) => line.flatMap((c, i) => (s.cand[c] & bit ? [i] : [])));
      for (let a = 0; a < 9; a++) {
        for (let b = a + 1; b < 9; b++) {
          if (pos[a].length !== 2 || pos[a].join() !== pos[b].join()) continue;
          const targets = pos[a].flatMap((i) => cross[i]).filter((c) => !lines[a].includes(c) && !lines[b].includes(c));
          if (eliminate(s, targets, bit)) return true;
        }
      }
    }
  }
  return false;
}

/** Retorna a camada de dificuldade (0 a 4) necessária para resolver a grade. */
export function rate(puzzle: Grid): number {
  const s = createState(puzzle);
  let tier = 0;
  while (s.grid.includes(0)) {
    const naked = findNakedSingle(s.cand);
    if (naked) {
      place(s, naked);
      continue;
    }
    const hidden = findHiddenSingle(s.cand);
    if (hidden) {
      place(s, hidden);
      tier = Math.max(tier, 1);
    } else if (lockedCandidates(s) || nakedSubset(s, 2) || hiddenSubset(s, 2)) {
      tier = Math.max(tier, 2);
    } else if (nakedSubset(s, 3) || hiddenSubset(s, 3) || xWing(s)) {
      tier = Math.max(tier, 3);
    } else {
      return 4;
    }
  }
  return tier;
}
