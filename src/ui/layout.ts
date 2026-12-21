/** Cálculo (puro) das áreas da tela para celulares, telas quadradas, tablets e computadores. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** `stack`: retrato (tudo empilhado). `side`: quadrado ou paisagem (painel ao lado). */
export type Mode = 'stack' | 'side';

export interface GameLayout {
  mode: Mode;
  header: Rect;
  board: Rect;
  info: Rect;
  tools: Rect;
  toolCols: number;
  pad: Rect;
  padCols: number;
}

export const clamp = (v: number, min: number, max: number): number => Math.max(min, Math.min(max, v));

/** Amplia a interface em telas grandes (tablets e monitores). */
export const uiScale = (w: number, h: number): number => clamp(Math.min(w, h) / 500, 1, 1.6);

export const modeFor = (w: number, h: number): Mode => (h > w * 1.2 ? 'stack' : 'side');

export function gameLayout(w: number, h: number): GameLayout {
  const gap = clamp(Math.min(w, h) * 0.02, 6, 16);
  const headerH = clamp(h * 0.08, 36, 64);
  const header: Rect = { x: gap, y: 0, w: w - gap * 2, h: headerH };

  if (modeFor(w, h) === 'stack') {
    const infoH = clamp(h * 0.035, 22, 34);
    const toolsH = clamp(h * 0.08, 44, 72);
    const rowH = clamp(h * 0.075, 44, 72);
    const fixed = headerH + infoH + toolsH + rowH + gap * 5;
    const side = Math.min(w - gap * 2, h - fixed, 720);
    const twoRows = h - fixed - side >= rowH + gap;
    const padH = twoRows ? rowH * 2 + gap : rowH;
    const total = headerH + infoH + side + toolsH + padH + gap * 4;
    const x = (w - side) / 2;
    let y = headerH + gap + Math.max(0, (h - total - gap) / 3);
    const info: Rect = { x, y, w: side, h: infoH };
    y += infoH;
    const board: Rect = { x, y, w: side, h: side };
    y += side + gap;
    const tools: Rect = { x, y, w: side, h: toolsH };
    y += toolsH + gap;
    const pad: Rect = { x, y, w: side, h: padH };
    return { mode: 'stack', header, board, info, tools, toolCols: 4, pad, padCols: twoRows ? 5 : 9 };
  }

  const panelMin = clamp(w * 0.27, 104, 260);
  const side = Math.min(h - headerH - gap, w - panelMin - gap * 3, 820);
  const panelW = Math.min(w - side - gap * 3, 340);
  const x = (w - side - panelW - gap) / 2;
  const y = headerH + Math.max(0, (h - headerH - gap - side) / 2);
  const board: Rect = { x, y, w: side, h: side };
  const px = x + side + gap;
  const infoH = clamp(side * 0.13, 30, 64);
  const toolsH = clamp(side * 0.3, 62, 136);
  const padH = Math.min(side - infoH - toolsH - gap * 2, panelW * 1.05);
  const info: Rect = { x: px, y, w: panelW, h: infoH };
  const tools: Rect = { x: px, y: y + infoH + gap, w: panelW, h: toolsH };
  const pad: Rect = { x: px, y: y + side - padH, w: panelW, h: padH };
  return { mode: 'side', header, board, info, tools, toolCols: 2, pad, padCols: 3 };
}

/** Divide uma área em uma grade de células iguais com espaçamento. */
export function cells(area: Rect, count: number, cols: number, gap: number): Rect[] {
  const rows = Math.ceil(count / cols);
  const w = (area.w - gap * (cols - 1)) / cols;
  const h = (area.h - gap * (rows - 1)) / rows;
  return Array.from({ length: count }, (_, i) => ({
    x: area.x + (i % cols) * (w + gap),
    y: area.y + Math.floor(i / cols) * (h + gap),
    w,
    h,
  }));
}
