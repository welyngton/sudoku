/** Criação de textos nítidos que se ajustam ao espaço disponível. */
import Phaser from 'phaser';
import { COLORS, css, fontFamily } from './theme';
import { wrapText } from './wrap';

export interface TextOptions {
  color?: number;
  bold?: boolean;
  /** Largura máxima; o texto encolhe (ou quebra, com `wrap`) para caber. */
  width?: number;
  height?: number;
  wrap?: boolean;
  origin?: [number, number];
  align?: 'left' | 'center' | 'right';
}

export const pixelRatio = (): number => Math.min(window.devicePixelRatio || 1, 3);

let ruler: CanvasRenderingContext2D | null = null;

export function addText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  value: string,
  size: number,
  opts: TextOptions = {},
): Phaser.GameObjects.Text {
  const { color = COLORS.paper, bold = false, width, height, wrap = false, align = 'center' } = opts;
  const text = scene.add.text(x, y, '', {
    fontFamily: fontFamily(),
    fontStyle: bold ? 'bold' : 'normal',
    color: css(color),
    align,
    padding: { top: 2, bottom: 2 },
  });
  // Resolução igual ao zoom da câmera mantém o texto nítido.
  text.setResolution(scene.cameras.main.zoom);
  text.setOrigin(...(opts.origin ?? [0.5, 0.5]));
  ruler ??= document.createElement('canvas').getContext('2d')!;
  for (let px = Math.round(size); ; px--) {
    text.setFontSize(px);
    if (wrap && width) {
      ruler.font = `${bold ? 'bold ' : ''}${px}px ${fontFamily()}`;
      text.setLineSpacing(px * 0.2);
      text.setText(wrapText(value, width, (s) => ruler!.measureText(s).width));
    } else {
      text.setText(value);
    }
    const fits = (!width || text.width <= width + 2) && (!height || text.height <= height);
    if (fits || px <= 7) return text;
  }
}
