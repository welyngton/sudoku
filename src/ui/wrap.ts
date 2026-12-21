/** Quebra de linha que também funciona para japonês e chinês (sem espaços). */
export type Measure = (text: string) => number;

const CJK = /[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]/;
/** Pontuação que não pode iniciar uma linha. */
const NO_START = /^[、。，．！？：；）」』】〉》〜ー・,.!?:;)\]}»”’]/;

/** Divide em unidades indivisíveis: palavras (com o espaço seguinte) ou caracteres CJK. */
export function tokenize(text: string): string[] {
  const tokens: string[] = [];
  let word = '';
  const flush = (): void => {
    if (word) tokens.push(word);
    word = '';
  };
  for (const ch of text) {
    if (CJK.test(ch)) {
      flush();
      tokens.push(ch);
    } else if (ch === ' ') {
      word += ch;
      flush();
    } else {
      word += ch;
    }
  }
  flush();
  return tokens.reduce<string[]>((out, tk) => {
    // Cola a pontuação na unidade anterior e evita "?" sozinho no francês.
    if (out.length && NO_START.test(tk)) out[out.length - 1] += tk;
    else out.push(tk);
    return out;
  }, []);
}

export function wrapText(text: string, maxWidth: number, measure: Measure): string {
  return text.split('\n').map((p) => wrapParagraph(p, maxWidth, measure)).join('\n');
}

function wrapParagraph(text: string, maxWidth: number, measure: Measure): string {
  const lines: string[] = [];
  let line = '';
  for (const tk of tokenize(text)) {
    if (line && measure((line + tk).trimEnd()) > maxWidth) {
      lines.push(line.trimEnd());
      line = tk;
    } else {
      line += tk;
    }
  }
  if (line) lines.push(line.trimEnd());
  return lines.join('\n');
}
