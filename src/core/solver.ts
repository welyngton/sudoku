/** Resolvedor por força bruta (backtracking com a heurística da casa mais restrita). */
import { CELLS, Grid, bitCount, candidateMask, digitsOf } from './board';
import { Rng, shuffle } from './rng';

/** Retorna a casa vazia com menos candidatos, ou -1 se a grade está cheia. */
function mostConstrained(grid: Grid): { cell: number; mask: number } {
  let best = -1;
  let bestMask = 0;
  let bestCount = 10;
  for (let i = 0; i < CELLS; i++) {
    if (grid[i]) continue;
    const mask = candidateMask(grid, i);
    const count = bitCount(mask);
    if (count < bestCount) {
      best = i;
      bestMask = mask;
      bestCount = count;
      if (count <= 1) break;
    }
  }
  return { cell: best, mask: bestMask };
}

/** Conta soluções, parando em `limit`. Usado para garantir solução única. */
export function countSolutions(puzzle: Grid, limit = 2): number {
  const grid = [...puzzle];
  let found = 0;
  const search = (): void => {
    const { cell, mask } = mostConstrained(grid);
    if (cell < 0) {
      found++;
      return;
    }
    for (const d of digitsOf(mask)) {
      grid[cell] = d;
      search();
      grid[cell] = 0;
      if (found >= limit) return;
    }
  };
  search();
  return found;
}

/** Preenche a grade (in place). Com `rng`, a ordem dos dígitos é sorteada. */
export function fill(grid: Grid, rng?: Rng): boolean {
  const { cell, mask } = mostConstrained(grid);
  if (cell < 0) return true;
  const digits = rng ? shuffle(digitsOf(mask), rng) : digitsOf(mask);
  for (const d of digits) {
    grid[cell] = d;
    if (fill(grid, rng)) return true;
  }
  grid[cell] = 0;
  return false;
}
