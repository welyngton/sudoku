/**
 * Música e efeitos sintetizados com a Web Audio API (nenhum arquivo de áudio).
 * O contexto só é criado após o primeiro gesto do usuário, como exigem os navegadores.
 */
export type Sfx = 'click' | 'select' | 'place' | 'wrong' | 'note' | 'erase' | 'hint' | 'win';

/** Nota de um efeito: [frequência Hz, início s, duração s]. */
type Tone = [number, number, number];

const EFFECTS: Record<Sfx, { wave: OscillatorType; gain: number; tones: Tone[] }> = {
  click: { wave: 'triangle', gain: 0.18, tones: [[520, 0, 0.07]] },
  select: { wave: 'sine', gain: 0.14, tones: [[660, 0, 0.05]] },
  place: { wave: 'triangle', gain: 0.22, tones: [[523.25, 0, 0.09], [783.99, 0.07, 0.14]] },
  wrong: { wave: 'sawtooth', gain: 0.12, tones: [[196, 0, 0.14], [155.56, 0.12, 0.22]] },
  note: { wave: 'sine', gain: 0.16, tones: [[987.77, 0, 0.06]] },
  erase: { wave: 'triangle', gain: 0.16, tones: [[392, 0, 0.07], [294, 0.06, 0.09]] },
  hint: { wave: 'sine', gain: 0.2, tones: [[659.25, 0, 0.12], [880, 0.1, 0.12], [1174.66, 0.2, 0.2]] },
  win: {
    wave: 'triangle',
    gain: 0.24,
    tones: [[523.25, 0, 0.18], [659.25, 0.14, 0.18], [783.99, 0.28, 0.18], [1046.5, 0.42, 0.6]],
  },
};

/** Progressão calma (Am7 – Fmaj7 – Cmaj7 – G6) usada pela música de fundo. */
const CHORDS = [
  [220, 261.63, 329.63, 392],
  [174.61, 220, 261.63, 329.63],
  [130.81, 196, 246.94, 329.63],
  [196, 246.94, 293.66, 329.63],
];
const MELODY = [0, 2, 1, 3, 2, 1, 3, 0];
const STEP = 0.5;

class AudioService {
  private ctx: AudioContext | null = null;
  private musicBus: GainNode | null = null;
  private timer: number | undefined;
  private step = 0;
  private nextAt = 0;
  music = true;
  sound = true;

  /** Deve ser chamado a partir de um gesto do usuário. */
  unlock(): void {
    if (!this.ctx) {
      const Ctor = window.AudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.5;
      this.musicBus.connect(this.ctx.destination);
    }
    if (this.ctx.state !== 'running' && !document.hidden) void this.ctx.resume();
    this.syncMusic();
  }

  setMusic(on: boolean): void {
    this.music = on;
    this.syncMusic();
  }

  setSound(on: boolean): void {
    this.sound = on;
  }

  /** Silencia tudo quando a aba fica oculta. */
  setHidden(hidden: boolean): void {
    if (!this.ctx) return;
    void (hidden ? this.ctx.suspend() : this.ctx.resume());
  }

  play(name: Sfx): void {
    const ctx = this.ctx;
    if (!ctx || !this.sound) return;
    const fx = EFFECTS[name];
    for (const [freq, at, dur] of fx.tones) {
      this.tone(freq, ctx.currentTime + at, dur, fx.gain, fx.wave, ctx.destination);
    }
  }

  private tone(freq: number, at: number, dur: number, gain: number, wave: OscillatorType, out: AudioNode): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = wave;
    osc.frequency.value = freq;
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(gain, at + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(env).connect(out);
    osc.start(at);
    osc.stop(at + dur + 0.05);
  }

  private syncMusic(): void {
    if (this.music && this.ctx && this.timer === undefined) {
      this.nextAt = this.ctx.currentTime + 0.1;
      this.timer = window.setInterval(() => this.schedule(), 100);
      if (this.musicBus) this.musicBus.gain.value = 0.5;
    } else if (!this.music && this.timer !== undefined) {
      window.clearInterval(this.timer);
      this.timer = undefined;
      if (this.musicBus) this.musicBus.gain.value = 0;
    }
  }

  /** Agenda com antecedência as próximas notas do laço musical. */
  private schedule(): void {
    const ctx = this.ctx!;
    if (ctx.state !== 'running') return;
    if (this.nextAt < ctx.currentTime) this.nextAt = ctx.currentTime + 0.05;
    while (this.nextAt < ctx.currentTime + 0.4) {
      const beat = this.step % 8;
      const chord = CHORDS[Math.floor(this.step / 8) % CHORDS.length];
      if (beat === 0) {
        for (const f of chord.slice(0, 3)) this.tone(f / 2, this.nextAt, STEP * 8, 0.05, 'sine', this.musicBus!);
      }
      this.tone(chord[MELODY[beat]] * 2, this.nextAt, STEP * 1.8, 0.045, 'triangle', this.musicBus!);
      this.nextAt += STEP;
      this.step++;
    }
  }
}

export const audio = new AudioService();
