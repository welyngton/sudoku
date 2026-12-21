/** Paleta e tipografia do jogo. */
import { getLang } from '../i18n';

export const COLORS = {
  bg: 0x141a33,
  panel: 0x222a4d,
  panelHi: 0x2f3966,
  paper: 0xfbf7ef,
  ink: 0x1d2340,
  accent: 0xff7a59,
  accentSoft: 0xffd3c4,
  teal: 0x1f8a8a,
  blue: 0x2b62d9,
  peer: 0xe9e6f4,
  same: 0xcfe0ff,
  selected: 0xffd166,
  error: 0xd7263d,
  errorSoft: 0xffd6da,
  line: 0xb9b4a8,
  muted: 0xaab3d9,
  white: 0xffffff,
} as const;

export const css = (color: number): string => '#' + color.toString(16).padStart(6, '0');

/** Fontes do sistema, priorizando os glifos corretos para japonês ou chinês. */
export function fontFamily(): string {
  const cjk =
    getLang() === 'zh'
      ? '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC","Noto Sans SC"'
      : '"Hiragino Sans","Yu Gothic","Meiryo","Noto Sans CJK JP","Noto Sans JP"';
  return `system-ui,-apple-system,"Segoe UI",Roboto,${cjk},sans-serif`;
}
