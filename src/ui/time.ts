/** Formata segundos como mm:ss (ou h:mm:ss). */
export function formatTime(total: number): string {
  const s = Math.floor(total);
  const mm = String(Math.floor(s / 60) % 60).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return s >= 3600 ? `${Math.floor(s / 3600)}:${mm}:${ss}` : `${mm}:${ss}`;
}
