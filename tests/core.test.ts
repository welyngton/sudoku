import { describe, expect, it } from 'vitest';
import { LEVELS, RULES, generatePuzzle } from '../src/core/generator';
import { Session } from '../src/core/session';
import { countSolutions } from '../src/core/solver';
import { rate } from '../src/core/techniques';

describe('gerador', () => {
  for (const level of LEVELS) {
    it(`nível ${level}: solução única e dificuldade dentro da faixa`, () => {
      for (let seed = 1; seed <= 15; seed++) {
        const p = generatePuzzle(level, seed);
        expect(countSolutions(p.givens)).toBe(1);
        expect(p.givens.every((v, i) => v === 0 || v === p.solution[i])).toBe(true);
        const tier = rate(p.givens);
        expect(tier).toBeGreaterThanOrEqual(RULES[level].minTier);
        expect(tier).toBeLessThanOrEqual(RULES[level].maxTier);
      }
    }, 60000);
  }

  it('é determinístico por semente', () => {
    expect(generatePuzzle(3, 42)).toEqual(generatePuzzle(3, 42));
    expect(generatePuzzle(3, 42).givens).not.toEqual(generatePuzzle(3, 43).givens);
  });
});

describe('partida', () => {
  const start = () => Session.start(generatePuzzle(1, 7));

  it('anota, preenche, limpa anotações vizinhas e desfaz', () => {
    const s = start();
    const cell = s.data.values.indexOf(0);
    const digit = s.data.puzzle.solution[cell];
    expect(s.input(cell, digit, true)).toBe('note');
    expect(s.notesOf(cell)).toEqual([digit]);
    expect(s.input(cell, digit, false)).toBe('placed');
    expect(s.notesOf(cell)).toEqual([]);
    expect(s.undo()).toBe(true);
    expect(s.notesOf(cell)).toEqual([digit]);
  });

  const wrongDigit = (s: Session, cell: number) => (s.data.puzzle.solution[cell] % 9) + 1;
  const empties = (s: Session) => s.data.values.flatMap((v, i) => (v ? [] : [i]));

  it('não revela acerto ou erro enquanto o tabuleiro está incompleto', () => {
    const right = start();
    const wrong = start();
    const cell = right.data.values.indexOf(0);
    const good = right.data.puzzle.solution[cell];
    const bad = wrongDigit(wrong, cell);
    const [leftGood, leftBad] = [right.remaining(good), wrong.remaining(bad)];
    expect(right.input(cell, good, false)).toBe('placed');
    expect(wrong.input(cell, bad, false)).toBe('placed');
    expect(right.remaining(good)).toBe(leftGood - 1);
    expect(wrong.remaining(bad)).toBe(Math.max(0, leftBad - 1));
    for (const s of [right, wrong]) {
      expect(s.isFlagged(cell)).toBe(false);
      expect(s.data.mistakes).toBe(0);
      // Os dois podem ser trocados ou apagados: a casa certa não fica travada.
      expect(s.erase(cell)).toBe('erased');
    }
  });

  it('aponta os erros só com o tabuleiro completo e não deixa testar casa por casa', () => {
    const s = start();
    const cellsToFill = empties(s);
    const [a, b] = cellsToFill;
    for (const c of cellsToFill.slice(0, -1)) {
      const digit = c === a || c === b ? wrongDigit(s, c) : s.data.puzzle.solution[c];
      expect(s.input(c, digit, false)).toBe('placed');
    }
    const last = cellsToFill[cellsToFill.length - 1];
    expect(s.input(last, s.data.puzzle.solution[last], false)).toBe('wrong');
    expect(s.data.flagged).toEqual([a, b]);
    expect(s.data.mistakes).toBe(2);

    // Corrigir uma das casas não diz se ela ficou certa enquanto a outra não mudar.
    const other = (wrongDigit(s, a) % 9) + 1;
    expect(s.input(a, other, false)).toBe('placed');
    expect(s.data.flagged).toEqual([b]);
    s.undo();
    expect(s.data.flagged).toEqual([a, b]);

    expect(s.input(a, s.data.puzzle.solution[a], false)).toBe('placed');
    expect(s.input(b, s.data.puzzle.solution[b], false)).toBe('solved');
  });

  it('abre partidas salvas sem a lista de casas apontadas', () => {
    const { flagged: _, ...old } = start().data;
    expect(new Session(old).data.flagged).toEqual([]);
    const values = [...old.puzzle.solution];
    const cell = old.values.indexOf(0);
    values[cell] = (values[cell] % 9) + 1;
    expect(new Session({ ...old, values }).data.flagged).toEqual([cell]);
  });

  it('as dicas completam a partida mesmo com erros no caminho', () => {
    const s = start();
    const cell = s.data.values.indexOf(0);
    s.input(cell, wrongDigit(s, cell), false);
    while (!s.solved) expect(s.hint(-1)).toBeGreaterThanOrEqual(0);
    expect(s.data.values).toEqual(s.data.puzzle.solution);
  });
});
