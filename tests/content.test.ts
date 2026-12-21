import { describe, expect, it } from 'vitest';
import { candidateMask, digitsOf } from '../src/core/board';
import { countSolutions } from '../src/core/solver';
import { EXAMPLE, SOLVED, TUTORIAL } from '../src/content/tutorial';
import { LANGS, LOCALES } from '../src/i18n';
import { gameLayout } from '../src/ui/layout';
import { wrapText } from '../src/ui/wrap';

describe('tutorial', () => {
  it('os tabuleiros de exemplo são válidos', () => {
    expect(countSolutions(EXAMPLE)).toBe(1);
    expect(countSolutions(SOLVED)).toBe(1);
  });

  it('cada tarefa tem a resposta certa', () => {
    for (const step of TUTORIAL.filter((s) => s.mode)) {
      const cand = digitsOf(candidateMask(step.grid, step.target!));
      expect(step.grid[step.target!]).toBe(0);
      if (step.mode === 'notes') expect(step.expect).toEqual(cand);
      else expect(cand).toContain(step.expect![0]);
      if (step.id === 'naked') expect(cand).toHaveLength(1);
    }
  });

  it('o exemplo de pares mostra os candidatos reais', () => {
    const pairs = TUTORIAL.find((s) => s.id === 'pairs')!;
    for (const [cell, digits] of Object.entries(pairs.notes!)) {
      expect(digitsOf(candidateMask(pairs.grid, Number(cell)))).toEqual(digits);
    }
  });
});

describe('traduções', () => {
  it('têm as mesmas chaves, passos e páginas', () => {
    const shape = (v: object): unknown =>
      Object.entries(v).map(([k, x]) => [k, typeof x === 'object' ? shape(x) : x !== '']);
    for (const lang of LANGS) expect(shape(LOCALES[lang])).toEqual(shape(LOCALES.pt));
  });
});

describe('layout', () => {
  const sizes = [[320, 568], [360, 640], [390, 844], [320, 320], [454, 454], [720, 720], [768, 1024], [1024, 768], [844, 390], [1920, 1080]];
  it('mantém tudo dentro da tela, sem sobrepor o tabuleiro', () => {
    for (const [w, h] of sizes) {
      const l = gameLayout(w, h);
      for (const r of [l.board, l.info, l.tools, l.pad]) {
        expect(r.x, `${w}x${h}`).toBeGreaterThanOrEqual(0);
        expect(r.x + r.w, `${w}x${h}`).toBeLessThanOrEqual(w + 0.5);
        expect(r.y + r.h, `${w}x${h}`).toBeLessThanOrEqual(h + 0.5);
        expect(r.w).toBeGreaterThan(0);
        expect(r.h).toBeGreaterThan(0);
      }
      for (const r of [l.tools, l.pad]) {
        const apart = r.x >= l.board.x + l.board.w - 0.5 || r.y >= l.board.y + l.board.h - 0.5;
        expect(apart, `${w}x${h}`).toBe(true);
      }
    }
  });
});

describe('quebra de linha', () => {
  it('funciona com e sem espaços', () => {
    const measure = (s: string) => s.length;
    expect(wrapText('um dois três', 7, measure)).toBe('um dois\ntrês');
    expect(wrapText('数独は楽しい。', 3, measure).split('\n').every((l) => !l.startsWith('。'))).toBe(true);
  });
});
