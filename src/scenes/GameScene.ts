/** A partida: tabuleiro, anotações, ferramentas, cronômetro, pausa e vitória. */
import Phaser from 'phaser';
import { Level, generatePuzzle } from '../core/generator';
import { randomSeed } from '../core/rng';
import { Outcome, Session } from '../core/session';
import { t } from '../i18n';
import { audio, Sfx } from '../services/audio';
import { loadGame, recordTime, saveGame } from '../services/storage';
import { addBoard } from '../ui/boardView';
import { Icon, addButton } from '../ui/button';
import { cells, gameLayout } from '../ui/layout';
import { addNumberPad } from '../ui/numberPad';
import { addOverlay } from '../ui/overlay';
import { addText } from '../ui/text';
import { COLORS } from '../ui/theme';
import { formatTime } from '../ui/time';
import { BaseScene, View } from './BaseScene';

export interface GameParams {
  resume?: boolean;
  level?: Level;
  seed?: number;
}

const SOUNDS: Record<Outcome, Sfx | null> = {
  ignored: null,
  placed: 'place',
  wrong: 'wrong',
  note: 'note',
  erased: 'erase',
  solved: 'win',
};

export class GameScene extends BaseScene {
  private session: Session | null = null;
  private params: GameParams = {};
  private selected = -1;
  private noteMode = false;
  private paused = false;
  private best = 0;
  private clock?: Phaser.GameObjects.Text;

  constructor() {
    super('game');
  }

  init(params: GameParams): void {
    this.params = params;
    this.session = null;
    this.selected = -1;
    this.noteMode = false;
    this.paused = false;
  }

  override create(): void {
    super.create();
    this.input.keyboard?.on('keydown', this.onKey, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.off('keydown', this.onKey, this);
      this.save();
    });
    // Um pequeno atraso permite mostrar a mensagem antes de gerar a fase.
    this.time.delayedCall(60, () => this.startSession());
  }

  private startSession(): void {
    const saved = this.params.resume ? loadGame() : null;
    this.session = saved
      ? new Session(saved)
      : Session.start(generatePuzzle(this.params.level ?? 1, this.params.seed ?? randomSeed()));
    this.save();
    this.refresh();
  }

  override update(time: number, delta: number): void {
    super.update(time, delta);
    const s = this.session;
    if (!s || this.paused || s.solved) return;
    const before = Math.floor(s.data.seconds);
    s.data.seconds += delta / 1000;
    if (Math.floor(s.data.seconds) !== before) {
      this.clock?.setText(formatTime(s.data.seconds));
      if (before % 5 === 0) this.save();
    }
  }

  private save(): void {
    if (this.session) saveGame(this.session.solved ? null : this.session.data);
  }

  private after(outcome: Outcome): void {
    const s = this.session!;
    const sound = SOUNDS[outcome];
    if (sound) audio.play(sound);
    if (outcome === 'solved') this.best = recordTime(s.data.puzzle.level, Math.floor(s.data.seconds));
    if (outcome === 'wrong') this.cameras.main.shake(160, 0.006);
    this.save();
    this.refresh();
  }

  private select(cell: number): void {
    this.selected = cell;
    audio.play('select');
    this.refresh();
  }

  private digit(digit: number): void {
    if (this.selected >= 0) this.after(this.session!.input(this.selected, digit, this.noteMode));
  }

  private erase(): void {
    if (this.selected >= 0) this.after(this.session!.erase(this.selected));
  }

  private undo(): void {
    if (this.session!.undo()) {
      audio.play('erase');
      this.save();
      this.refresh();
    }
  }

  private hint(): void {
    const cell = this.session!.hint(this.selected);
    if (cell < 0) return;
    this.selected = cell;
    this.after(this.session!.solved ? 'solved' : 'ignored');
    if (!this.session!.solved) audio.play('hint');
  }

  private toggleNotes(): void {
    this.noteMode = !this.noteMode;
    this.refresh();
  }

  private togglePause(): void {
    this.paused = !this.paused;
    this.save();
    this.refresh();
  }

  private onKey(e: KeyboardEvent): void {
    const s = this.session;
    if (!s || s.solved || e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === 'p' || key === 'escape') return this.togglePause();
    if (this.paused) return;
    const moves: Record<string, number> = { arrowleft: -1, arrowright: 1, arrowup: -9, arrowdown: 9 };
    if (key in moves) this.select(this.selected < 0 ? 40 : (this.selected + moves[key] + 81) % 81);
    else if (/^[1-9]$/.test(key)) this.digit(Number(key));
    else if (key === 'backspace' || key === 'delete' || key === '0') this.erase();
    else if (key === 'n') this.toggleNotes();
    else if (key === 'z') this.undo();
    else if (key === 'h') this.hint();
  }

  protected build(view: View): void {
    const { w, h } = view;
    const s = this.session;
    if (!s) {
      addText(this, w / 2, h / 2, t().loading, 22, { width: w - 24 });
      return;
    }
    const L = gameLayout(w, h);
    const { level, seed, givens } = s.data.puzzle;

    const bh = L.header.h - 8;
    this.backButton({ x: L.header.x, y: 4, w: bh, h: bh });
    addText(this, w / 2, L.header.h / 2, `${t()[`level${level}`]} · ${t().stage} #${seed}`, 19, {
      bold: true,
      width: w - bh * 2 - 40,
    });
    addButton(this, { x: w - L.header.x - bh, y: 4, w: bh, h: bh }, { icon: 'pause', onClick: () => this.togglePause() });

    const { info } = L;
    const mistakes = `${t().mistakes}: ${s.data.mistakes}`;
    if (L.mode === 'stack') {
      addText(this, info.x, info.y + info.h / 2 - 3, mistakes, 15, { color: COLORS.muted, origin: [0, 0.5] });
      this.clock = addText(this, info.x + info.w, info.y + info.h / 2 - 3, formatTime(s.data.seconds), 17, { bold: true, origin: [1, 0.5] });
    } else {
      this.clock = addText(this, info.x + info.w / 2, info.y + info.h * 0.3, formatTime(s.data.seconds), info.h * 0.45, { bold: true });
      addText(this, info.x + info.w / 2, info.y + info.h * 0.78, mistakes, info.h * 0.28, { color: COLORS.muted, width: info.w });
    }

    addBoard(
      this,
      L.board,
      {
        values: s.data.values,
        givens,
        notes: s.data.notes,
        selected: this.selected,
        wrong: (i) => s.isFlagged(i),
        noteMode: this.noteMode,
      },
      (cell, slot) => {
        // No modo anotação, tocar de novo na casa marca a caixinha tocada.
        if (this.noteMode && cell === this.selected && !s.data.values[cell]) this.digit(slot);
        else this.select(cell);
      },
    );

    const tools: { icon: Icon; label: string; run: () => void; active?: boolean }[] = [
      { icon: 'undo', label: t().undo, run: () => this.undo() },
      { icon: 'erase', label: t().erase, run: () => this.erase() },
      { icon: 'notes', label: t().notes, run: () => this.toggleNotes(), active: this.noteMode },
      { icon: 'hint', label: t().hint, run: () => this.hint() },
    ];
    cells(L.tools, tools.length, L.toolCols, 6).forEach((rect, i) => {
      const tool = tools[i];
      addButton(this, rect, { icon: tool.icon, label: tool.label, active: tool.active, onClick: tool.run });
    });

    addNumberPad(this, L.pad, {
      cols: L.padCols,
      remaining: (d) => s.remaining(d),
      marked: this.noteMode && this.selected >= 0 ? s.notesOf(this.selected) : undefined,
      onDigit: (d) => this.digit(d),
    });

    if (s.solved) this.victory(view, s);
    else if (this.paused) this.pauseMenu(view, s);
  }

  private pauseMenu(view: View, s: Session): void {
    addOverlay(this, view, t().pause, t().paused, [
      { label: t().resume, primary: true, onClick: () => this.togglePause() },
      {
        label: t().restart,
        onClick: () => {
          this.session = Session.start(s.data.puzzle);
          this.selected = -1;
          this.togglePause();
        },
      },
      { label: t().menu, onClick: () => this.scene.start('menu') },
    ]);
  }

  private victory(view: View, s: Session): void {
    const d = s.data;
    const summary = `${t().victoryBody}\n${t().time}: ${formatTime(d.seconds)} · ${t().mistakes}: ${d.mistakes} · ${t().hints}: ${d.hints}\n${t().best}: ${formatTime(this.best)}`;
    addOverlay(this, view, t().victory, summary, [
      { label: t().newStage, primary: true, onClick: () => this.scene.restart({ level: d.puzzle.level, seed: randomSeed() }) },
      { label: t().menu, onClick: () => this.scene.start('menu') },
    ]);
  }
}
