/** Menu principal: jogar, continuar, tutorial, história, idioma e áudio. */
import { LEVELS } from '../core/generator';
import { randomSeed } from '../core/rng';
import { LANGS, LOCALES, getLang, setLang, t } from '../i18n';
import { audio } from '../services/audio';
import { loadGame, loadSettings, saveSettings } from '../services/storage';
import { addButton } from '../ui/button';
import { Rect, cells, clamp, modeFor } from '../ui/layout';
import { addText } from '../ui/text';
import { COLORS } from '../ui/theme';
import { BaseScene, View } from './BaseScene';

export class MenuScene extends BaseScene {
  constructor() {
    super('menu');
  }

  protected build({ w, h }: View): void {
    const side = modeFor(w, h) === 'side';
    const gap = clamp(Math.min(w, h) * 0.022, 5, 14);
    const colW = side ? Math.min(w / 2 - gap * 2, 420) : Math.min(w - gap * 4, 420);
    const titleX = side ? w / 4 : w / 2;
    const titleY = side ? h * 0.3 : h * 0.11;

    this.drawLogo(titleX, titleY, colW, side ? h * 0.5 : h * 0.2);

    const audioH = clamp(h * 0.075, 32, 52);
    const chipH = clamp(h * 0.06, 28, 44);
    // Idiomas e áudio ficam na coluna esquerda (paisagem) ou no rodapé (retrato).
    const footerW = colW;
    const footerX = titleX - footerW / 2;
    const footerY = h - audioH - chipH * 2 - gap * 4;
    this.languageChips({ x: footerX, y: footerY, w: footerW, h: chipH * 2 + gap }, gap);
    this.audioToggles({ x: footerX, y: footerY + chipH * 2 + gap * 2, w: footerW, h: audioH }, gap);

    const saved = loadGame();
    const items = [
      ...(saved ? [{ label: `${t().continue} · ${t()[`level${saved.puzzle.level}`]}`, primary: true, go: () => this.scene.start('game', { resume: true }) }] : []),
      { label: t().play, primary: !saved, go: () => this.scene.start('levels') },
      { label: t().surprise, primary: false, go: () => this.scene.start('game', { level: LEVELS[Math.floor(Math.random() * LEVELS.length)], seed: randomSeed() }) },
      { label: t().tutorial, primary: false, go: () => this.scene.start('tutorial') },
      { label: t().history, primary: false, go: () => this.scene.start('history') },
    ];
    const top = side ? gap * 2 : h * 0.22;
    const bottom = side ? h - gap * 2 : footerY - gap * 2;
    const btnH = Math.min(64, (bottom - top - gap * (items.length - 1)) / items.length);
    const total = items.length * btnH + gap * (items.length - 1);
    const x = side ? (w * 3) / 4 - colW / 2 : (w - colW) / 2;
    let y = top + (bottom - top - total) / 2;
    for (const item of items) {
      addButton(this, { x, y, w: colW, h: btnH }, {
        label: item.label,
        fill: item.primary ? COLORS.accent : COLORS.panel,
        color: item.primary ? COLORS.ink : COLORS.paper,
        size: Math.min(btnH * 0.42, 22),
        onClick: item.go,
      });
      y += btnH + gap;
    }
  }

  /** Título com um mini bloco 3×3 decorativo. */
  private drawLogo(cx: number, cy: number, width: number, height: number): void {
    const size = clamp(height * 0.14, 30, 58);
    addText(this, cx, cy, t().title, size, { bold: true, width });
    addText(this, cx, cy + size * 0.95, t().subtitle, clamp(size * 0.32, 11, 17), { color: COLORS.muted, width });
    const tile = clamp(height * 0.07, 0, 24);
    if (height < 170) return;
    const g = this.add.graphics();
    [5, 3, 4, 6, 7, 2, 1, 9, 8].forEach((d, i) => {
      const x = cx - tile * 1.5 + (i % 3) * tile;
      const y = cy - size * 0.8 - tile * 3 + Math.floor(i / 3) * tile;
      g.fillStyle(i % 4 === 0 ? COLORS.accent : COLORS.paper, 1).fillRoundedRect(x + 1, y + 1, tile - 2, tile - 2, 4);
      addText(this, x + tile / 2, y + tile / 2, String(d), tile * 0.6, { color: COLORS.ink, bold: true });
    });
  }

  private languageChips(area: Rect, gap: number): void {
    cells(area, LANGS.length, 3, gap).forEach((rect, i) => {
      const lang = LANGS[i];
      addButton(this, rect, {
        label: LOCALES[lang].langName,
        size: 15,
        active: getLang() === lang,
        onClick: () => {
          setLang(lang);
          saveSettings({ ...loadSettings(), lang });
          this.refresh();
        },
      });
    });
  }

  private audioToggles(area: Rect, gap: number): void {
    const [music, sound] = cells(area, 2, 2, gap);
    const save = (): void => {
      saveSettings({ ...loadSettings(), music: audio.music, sound: audio.sound });
      this.refresh();
    };
    addButton(this, music, {
      icon: 'music',
      label: t().music,
      active: audio.music,
      onClick: () => {
        audio.setMusic(!audio.music);
        save();
      },
    });
    addButton(this, sound, {
      icon: 'sound',
      label: t().sound,
      active: audio.sound,
      onClick: () => {
        audio.setSound(!audio.sound);
        save();
      },
    });
  }
}
