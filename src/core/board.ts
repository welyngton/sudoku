/**
 * Geometria do tabuleiro 9x9.
 * As casas são indexadas de 0 a 80, linha a linha. 0 representa casa vazia.
 */
export type Grid = number[];

export const SIZE = 9;
export const CELLS = 81;
/** Máscara com os bits 1..9 ligados (todos os candidatos). */
export const ALL_DIGITS = 0b1111111110;

export const rowOf = (i: number): number => Math.floor(i / SIZE);
export const colOf = (i: number): number => i % SIZE;
export const boxOf = (i: number): number => Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3);
export const indexOf = (row: number, col: number): number => row * SIZE + col;

const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
const ALL_CELLS = range(CELLS);

export const ROWS: number[][] = range(9).map((r) => ALL_CELLS.filter((i) => rowOf(i) === r));
export const COLS: number[][] = range(9).map((c) => ALL_CELLS.filter((i) => colOf(i) === c));
export const BOXES: number[][] = range(9).map((b) => ALL_CELLS.filter((i) => boxOf(i) === b));
export const UNITS: number[][] = [...ROWS, ...COLS, ...BOXES];

/** Para cada casa, as 20 casas que compartilham linha, coluna ou bloco com ela. */
export const PEERS: number[][] = ALL_CELLS.map((i) =>
  ALL_CELLS.filter(
    (j) => j !== i && (rowOf(i) === rowOf(j) || colOf(i) === colOf(j) || boxOf(i) === boxOf(j)),
  ),
);

/** Converte uma string de 81 caracteres ('.' ou '0' = vazio) em grade. */
export const parseGrid = (text: string): Grid =>
  [...text.replace(/\s/g, '')].map((ch) => (ch === '.' ? 0 : Number(ch)));

/** Máscara de bits dos candidatos possíveis de uma casa vazia. */
export function candidateMask(grid: Grid, cell: number): number {
  let mask = ALL_DIGITS;
  for (const p of PEERS[cell]) mask &= ~(1 << grid[p]);
  return mask;
}

/** Lista os dígitos presentes em uma máscara de bits. */
export function digitsOf(mask: number): number[] {
  const out: number[] = [];
  for (let d = 1; d <= 9; d++) if (mask & (1 << d)) out.push(d);
  return out;
}

export function bitCount(mask: number): number {
  let n = 0;
  for (let m = mask; m; m &= m - 1) n++;
  return n;
}
