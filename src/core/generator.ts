/** Randomizador de fases: gera grades com solução única em 5 níveis de dificuldade. */
import { CELLS, Grid } from './board';
import { Rng, createRng, shuffle } from './rng';
import { countSolutions, fill } from './solver';
import { rate } from './techniques';

export type Level = 1 | 2 | 3 | 4 | 5;
export const LEVELS: readonly Level[] = [1, 2, 3, 4, 5];

interface LevelRules {
  /** Quantidade de pistas que a escavação tenta atingir. */
  clues: number;
  /** Faixa de técnicas exigidas (ver techniques.ts). */
  minTier: number;
  maxTier: number;
  /** Pistas em simetria central. */
  symmetric: boolean;
}

export const RULES: Record<Level, LevelRules> = {
  1: { clues: 46, minTier: 0, maxTier: 1, symmetric: true },
  2: { clues: 38, minTier: 0, maxTier: 1, symmetric: true },
  3: { clues: 30, minTier: 1, maxTier: 1, symmetric: true },
  4: { clues: 24, minTier: 2, maxTier: 2, symmetric: false },
  5: { clues: 22, minTier: 3, maxTier: 4, symmetric: false },
};

export interface Puzzle {
  level: Level;
  seed: number;
  givens: Grid;
  solution: Grid;
}

/** Remove pistas de uma solução sem perder a unicidade nem passar de `maxTier`. */
function dig(solution: Grid, rules: LevelRules, rng: Rng): Grid {
  const grid = [...solution];
  let clues = CELLS;
  for (const cell of shuffle([...grid.keys()], rng)) {
    if (clues <= rules.clues) break;
    if (!grid[cell]) continue;
    const cells = rules.symmetric && cell !== 40 ? [cell, CELLS - 1 - cell] : [cell];
    if (clues - cells.length < rules.clues) continue;
    const backup = cells.map((c) => grid[c]);
    cells.forEach((c) => (grid[c] = 0));
    if (countSolutions(grid) === 1 && (rules.maxTier === 4 || rate(grid) <= rules.maxTier)) {
      clues -= cells.length;
    } else {
      cells.forEach((c, i) => (grid[c] = backup[i]));
    }
  }
  return grid;
}

/**
 * Gera a fase identificada por (nível, semente). O resultado é determinístico.
 * Tenta várias grades até atingir a camada mínima; se não conseguir, usa a mais difícil obtida.
 */
export function generatePuzzle(level: Level, seed: number): Puzzle {
  const rules = RULES[level];
  const rng = createRng(seed * 7 + level);
  let best: { givens: Grid; solution: Grid; tier: number } | null = null;
  for (let attempt = 0; attempt < 60; attempt++) {
    const solution: Grid = new Array(CELLS).fill(0);
    fill(solution, rng);
    const givens = dig(solution, rules, rng);
    const tier = rate(givens);
    if (!best || tier > best.tier) best = { givens, solution, tier };
    if (tier >= rules.minTier) break;
  }
  return { level, seed, givens: best!.givens, solution: best!.solution };
}
