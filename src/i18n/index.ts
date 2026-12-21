/** Internacionalização: idioma ativo e acesso às mensagens. */
import { en } from './locales/en';
import { es } from './locales/es';
import { fr } from './locales/fr';
import { ja } from './locales/ja';
import { pt, type Messages } from './locales/pt';
import { zh } from './locales/zh';

export const LOCALES = { pt, en, ja, zh, es, fr } as const;
export type Lang = keyof typeof LOCALES;
export const LANGS = Object.keys(LOCALES) as Lang[];

let current: Lang = 'pt';

/** Escolhe o idioma do navegador quando suportado; o padrão é inglês. */
export function detectLang(tags: readonly string[]): Lang {
  for (const tag of tags) {
    const base = tag.slice(0, 2).toLowerCase() as Lang;
    if (LANGS.includes(base)) return base;
  }
  return 'en';
}

export function setLang(lang: Lang): void {
  current = lang;
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
    document.title = LOCALES[lang].title;
  }
}

export const getLang = (): Lang => current;
/** Mensagens do idioma ativo. */
export const t = (): Messages => LOCALES[current];
