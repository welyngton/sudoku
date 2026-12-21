/** Estado de uma partida: valores, anotações por casa, erros, dicas, desfazer e tempo. */
import { PEERS, Grid, digitsOf } from './board';
import { Puzzle } from './generator';

export type Outcome = 'ignored' | 'placed' | 'wrong' | 'note' | 'erased' | 'solved';

export interface SessionData {
  puzzle: Puzzle;
  values: Grid;
  /** Anotações de cada casa como máscara de bits. */
  notes: number[];
  mistakes: number;
  hints: number;
  seconds: number;
}

interface Snapshot {
  values: Grid;
  notes: number[];
}

export class Session {
  readonly data: SessionData;
  private history: Snapshot[] = [];

  constructor(data: SessionData) {
    this.data = data;
  }

  static start(puzzle: Puzzle): Session {
    return new Session({
      puzzle,
      values: [...puzzle.givens],
      notes: new Array(81).fill(0),
      mistakes: 0,
      hints: 0,
      seconds: 0,
    });
  }

  isGiven(cell: number): boolean {
    return this.data.puzzle.givens[cell] !== 0;
  }

  isWrong(cell: number): boolean {
    const v = this.data.values[cell];
    return v !== 0 && v !== this.data.puzzle.solution[cell];
  }

  get solved(): boolean {
    return this.data.values.every((v, i) => v === this.data.puzzle.solution[i]);
  }

  /** Quantas casas corretas ainda faltam para o dígito. */
  remaining(digit: number): number {
    return 9 - this.data.values.filter((v, i) => v === digit && !this.isWrong(i)).length;
  }

  /** Cartelas editáveis: nem pista original, nem valor já correto. */
  private editable(cell: number): boolean {
    const v = this.data.values[cell];
    return !this.isGiven(cell) && (v === 0 || this.isWrong(cell)) && !this.solved;
  }

  private remember(): void {
    this.history.push({ values: [...this.data.values], notes: [...this.data.notes] });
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
    if (this.isWrong(cell)) {
      this.data.mistakes++;
      return 'wrong';
    }
    for (const p of PEERS[cell]) notes[p] &= ~(1 << digit);
    return this.solved ? 'solved' : 'placed';
  }

  erase(cell: number): Outcome {
    if (!this.editable(cell) || (!this.data.values[cell] && !this.data.notes[cell])) return 'ignored';
    this.remember();
    this.data.values[cell] = 0;
    this.data.notes[cell] = 0;
    return 'erased';
  }

  /** Revela a casa indicada (ou a primeira pendente). Retorna a casa revelada ou -1. */
  hint(cell: number): number {
    const target = cell >= 0 && this.editable(cell) ? cell : this.data.values.findIndex((_, i) => this.editable(i));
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
    return true;
  }

  notesOf(cell: number): number[] {
    return digitsOf(this.data.notes[cell]);
  }
}
