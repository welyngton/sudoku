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

  it('conta erros e termina quando tudo está certo', () => {
    const s = start();
    const cell = s.data.values.indexOf(0);
    expect(s.input(cell, (s.data.puzzle.solution[cell] % 9) + 1, false)).toBe('wrong');
    expect(s.data.mistakes).toBe(1);
    while (!s.solved) s.hint(-1);
    expect(s.data.values).toEqual(s.data.puzzle.solution);
  });
});
