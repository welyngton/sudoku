/** Persistência local (preferências, partida em andamento e recordes). */
import type { Level } from '../core/generator';
import type { SessionData } from '../core/session';
import type { Lang } from '../i18n';

export interface Settings {
  lang: Lang | null;
  music: boolean;
  sound: boolean;
}

const KEY = 'sudoku.v1.';

function read<T>(name: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(KEY + name);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(name: string, value: unknown): void {
  try {
    if (value === null) localStorage.removeItem(KEY + name);
    else localStorage.setItem(KEY + name, JSON.stringify(value));
  } catch {
    // Armazenamento indisponível (ex.: modo privado): o jogo segue sem salvar.
  }
}

export const loadSettings = (): Settings => read<Settings>('settings', { lang: null, music: true, sound: true });
export const saveSettings = (s: Settings): void => write('settings', s);

export const loadGame = (): SessionData | null => {
  const data = read<SessionData | null>('game', null);
  return data?.values?.length === 81 && data.puzzle?.solution?.length === 81 ? data : null;
};
export const saveGame = (data: SessionData | null): void => write('game', data);

export const bestTime = (level: Level): number | null => read<number | null>('best.' + level, null);

/** Grava o tempo se for recorde e retorna o melhor tempo do nível. */
export function recordTime(level: Level, seconds: number): number {
  const best = bestTime(level);
  if (best === null || seconds < best) {
    write('best.' + level, seconds);
    return seconds;
  }
  return best;
}
