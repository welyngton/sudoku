/** Estado de uma partida: valores, anotações por casa, erros, dicas, desfazer e tempo. */
import { PEERS, Grid, digitsOf } from './board';
import { Puzzle } from './generator';

export type Outcome = 'ignored' | 'placed' | 'wrong' | 'note' | 'erased' | 'solved';

export interface SessionData {
  puzzle: Puzzle;
  values: Grid;
  /** Anotações de cada casa como máscara de bits. */
  notes: number[];
  /** Casas apontadas como erradas na última conferência (tabuleiro completo) e ainda não corrigidas. */
  flagged: number[];
  mistakes: number;
  hints: number;
  seconds: number;
}

interface Snapshot {
  values: Grid;
  notes: number[];
  flagged: number[];
}

export class Session {
  readonly data: SessionData;
  private history: Snapshot[] = [];

  constructor(data: Omit<SessionData, 'flagged'> & { flagged?: number[] }) {
    // Partidas salvas por versões antigas não têm `flagged`.
    this.data = { ...data, flagged: data.flagged ?? [] };
    if (!data.flagged && this.full) this.data.flagged = this.wrongCells();
  }

  static start(puzzle: Puzzle): Session {
    return new Session({
      puzzle,
      values: [...puzzle.givens],
      notes: new Array(81).fill(0),
      flagged: [],
      mistakes: 0,
      hints: 0,
      seconds: 0,
    });
  }

  isGiven(cell: number): boolean {
    return this.data.puzzle.givens[cell] !== 0;
  }

  /** Só há casas apontadas depois de completar o tabuleiro: durante o jogo nada revela acerto ou erro. */
  isFlagged(cell: number): boolean {
    return this.data.flagged.includes(cell);
  }

  private get full(): boolean {
    return this.data.values.every((v) => v !== 0);
  }

  private wrongCells(): number[] {
    const { values, puzzle } = this.data;
    return values.flatMap((v, i) => (v === puzzle.solution[i] ? [] : [i]));
  }

  get solved(): boolean {
    return this.data.values.every((v, i) => v === this.data.puzzle.solution[i]);
  }

  /** Quantas vezes o dígito ainda pode ser colocado, contando tudo o que está no tabuleiro. */
  remaining(digit: number): number {
    return Math.max(0, 9 - this.data.values.filter((v) => v === digit).length);
  }

  /** Tudo o que não é pista original pode ser alterado; travar os acertos os revelaria. */
  private editable(cell: number): boolean {
    return !this.isGiven(cell) && !this.solved;
  }

  /** Casas que a dica pode revelar: vazias ou apontadas como erradas. */
  private pending(cell: number): boolean {
    return this.data.values[cell] === 0 || this.isFlagged(cell);
  }

  private remember(): void {
    this.history.push({ values: [...this.data.values], notes: [...this.data.notes], flagged: [...this.data.flagged] });
    if (this.history.length > 200) this.history.shift();
  }

  /** Coloca um dígito ou, em modo anotação, liga/desliga a marca na casa. */
  input(cell: number, digit: number, noteMode: boolean): Outcome {
    if (!this.editable(cell)) return 'ignored';
    const { values, notes } = this.data;
    if (noteMode) {
      if (values[cell]) return 'ignored';
      this.remember();
      notes[cell] ^= 1 << digit;
      return 'note';
    }
    if (values[cell] === digit) return 'ignored';
    this.remember();
    values[cell] = digit;
    notes[cell] = 0;
    for (const p of PEERS[cell]) notes[p] &= ~(1 << digit);
    this.unflag(cell);
    if (this.solved) return 'solved';
    return this.review() ? 'wrong' : 'placed';
  }

  private unflag(cell: number): void {
    this.data.flagged = this.data.flagged.filter((c) => c !== cell);
  }

  /**
   * Confere o tabuleiro completo e aponta os erros. Só volta a conferir depois que
   * todas as casas apontadas forem alteradas, para não permitir testar uma por uma.
   */
  private review(): boolean {
    if (!this.full || this.data.flagged.length) return false;
    this.data.flagged = this.wrongCells();
    this.data.mistakes += this.data.flagged.length;
    return true;
  }

  erase(cell: number): Outcome {
    if (!this.editable(cell) || (!this.data.values[cell] && !this.data.notes[cell])) return 'ignored';
    this.remember();
    this.data.values[cell] = 0;
    this.data.notes[cell] = 0;
    this.unflag(cell);
    return 'erased';
  }

  /** Revela a casa indicada (ou a primeira vazia ou errada). Retorna a casa revelada ou -1. */
  hint(cell: number): number {
    const target = cell >= 0 && this.pending(cell) ? cell : this.data.values.findIndex((_, i) => this.pending(i));
    if (target < 0) return -1;
    this.data.hints++;
    this.input(target, this.data.puzzle.solution[target], false);
    return target;
  }

  undo(): boolean {
    const prev = this.history.pop();
    if (!prev || this.solved) return false;
    this.data.values.splice(0, 81, ...prev.values);
    this.data.notes.splice(0, 81, ...prev.notes);
    this.data.flagged = prev.flagged;
    return true;
  }

  notesOf(cell: number): number[] {
    return digitsOf(this.data.notes[cell]);
  }
}
