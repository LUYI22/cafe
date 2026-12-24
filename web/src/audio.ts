/**
 * Every sound in the game, synthesized with the Web Audio API, so there are no files to load:
 * little effects for each action, and a soft lo-fi café loop that never plays the same twice.
 *
 * Browsers only allow audio after the player clicks or presses a key, so main.ts calls unlock()
 * from those events. Until then, play() quietly does nothing.
 */

export type SoundName =
  | "click" | "cup" | "plate" | "pour" | "ice" | "sprinkle" | "oven" | "trash" | "nope"
  | "perfect" | "good" | "wrong" | "door" | "walkout" | "buy" | "equip" | "close"
  | "pat" | "munch" | "place" | "pop" | "toss" | "squeak" | "adopt" | "sleep" | "gift";

const SETTINGS_KEY = "mallow-mint-cafe-settings";

// A cozy four-bar progression (Fmaj7, Em7, Dm7, Cmaj7), as note numbers (60 = middle C).
const CHORDS = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]];
const MELODY = [72, 74, 76, 79, 81, 84]; // C major pentatonic, an octave up
const BEAT = 60 / 76;

function hz(note: number): number {
  return 440 * Math.pow(2, (note - 69) / 12);
}

/** A small seeded random, so each bar's melody is varied but cheap to make. */
function seeded(seed: number): () => number {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export class GameAudio {
  musicOn = true;
  soundOn = true;
  private ctx: AudioContext | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private nextBar = 0;
  private bar = 0;
  private timer: number | null = null;

  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}");
      this.musicOn = saved.music !== false;
      this.soundOn = saved.sound !== false;
    } catch {
      // keep the defaults
    }
  }

  /** Starts audio. Must be called from a click or key press. */
  unlock(): void {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      try {
        this.ctx = new Ctor();
      } catch {
        return;
      }
      const master = this.ctx.createGain();
      master.gain.value = 0.9;
      master.connect(this.ctx.destination);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.5;
      this.sfxBus.connect(master);
      // the music runs through a gentle low-pass for a warm, muffled lo-fi feel
      const warm = this.ctx.createBiquadFilter();
      warm.type = "lowpass";
      warm.frequency.value = 2400;
      warm.connect(master);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = this.musicOn ? 0.16 : 0;
      this.musicBus.connect(warm);
      const length = this.ctx.sampleRate;
      this.noise = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    if (this.timer === null) {
      this.nextBar = this.ctx.currentTime + 0.1;
      this.timer = window.setInterval(() => this.scheduleMusic(), 200);
    }
  }

  toggleMusic(): void {
    this.musicOn = !this.musicOn;
    if (this.ctx && this.musicBus) {
      this.musicBus.gain.setTargetAtTime(this.musicOn ? 0.16 : 0, this.ctx.currentTime, 0.2);
    }
    this.saveSettings();
  }

  toggleSound(): void {
    this.soundOn = !this.soundOn;
    this.saveSettings();
  }

  private saveSettings(): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ music: this.musicOn, sound: this.soundOn }));
    } catch {
      // settings just won't be remembered
    }
  }

  // ------------------------------------------------------------------ building blocks

  /** A note with a quick attack and an exponential fade. */
  private tone(freq: number, at: number, dur: number, type: OscillatorType, gain: number, bus: GainNode,
    glideTo?: number, attack = 0.005): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, at + dur);
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(gain, at + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(env);
    env.connect(bus);
    osc.start(at);
    osc.stop(at + dur + 0.05);
  }

  /** Filtered noise: pours, whooshes, thuds and hi-hats. */
  private hiss(at: number, dur: number, type: BiquadFilterType, freq: number, gain: number, bus: GainNode,
    sweepTo?: number, q = 1): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, at);
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, at + dur);
    filter.Q.value = q;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(gain, at + Math.min(0.04, dur / 3));
    env.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(filter);
    filter.connect(env);
    env.connect(bus);
    src.start(at, Math.random() * 0.5);
    src.stop(at + dur + 0.05);
  }

  private chime(notes: number[], at: number, gap: number, gain: number, bus: GainNode): void {
    notes.forEach((n, i) => {
      this.tone(hz(n), at + i * gap, 0.7, "sine", gain, bus);
      this.tone(hz(n) * 2, at + i * gap, 0.3, "triangle", gain * 0.18, bus);
    });
  }

  // ------------------------------------------------------------------ effects

  play(name: SoundName): void {
    if (!this.soundOn || !this.ctx || !this.sfxBus || this.ctx.state !== "running") return;
    const t = this.ctx.currentTime + 0.01;
    const bus = this.sfxBus;
    switch (name) {
      case "click":
        this.tone(1200, t, 0.05, "sine", 0.12, bus);
        break;
      case "cup":
        this.tone(440, t, 0.12, "sine", 0.35, bus, 300);
        this.hiss(t, 0.03, "highpass", 3000, 0.08, bus);
        break;
      case "plate":
        this.tone(920, t, 0.3, "triangle", 0.16, bus);
        this.tone(1380, t, 0.22, "sine", 0.1, bus);
        break;
      case "pour":
        this.hiss(t, 0.42, "bandpass", 650, 0.32, bus, 1150, 1.4);
        break;
      case "ice":
        for (let i = 0; i < 3; i++) this.tone(2300 + Math.random() * 1200, t + i * 0.065, 0.14, "triangle", 0.12, bus);
        break;
      case "sprinkle":
        for (let i = 0; i < 5; i++) this.tone(3000 + Math.random() * 2200, t + i * 0.04, 0.09, "sine", 0.05, bus);
        break;
      case "oven":
        this.hiss(t, 0.55, "lowpass", 300, 0.3, bus, 1400);
        this.tone(170, t, 0.5, "sine", 0.12, bus);
        break;
      case "trash":
        this.hiss(t, 0.2, "lowpass", 500, 0.4, bus);
        this.tone(95, t, 0.18, "sine", 0.4, bus, 60);
        break;
      case "nope":
        this.tone(240, t, 0.12, "triangle", 0.18, bus, 200);
        break;
      case "perfect":
        this.chime([84, 88, 91, 96], t, 0.07, 0.2, bus);
        this.coin(t + 0.3);
        break;
      case "good":
        this.chime([88, 91], t, 0.08, 0.16, bus);
        this.coin(t + 0.18);
        break;
      case "wrong":
        this.tone(330, t, 0.16, "triangle", 0.22, bus);
        this.tone(247, t + 0.14, 0.26, "triangle", 0.22, bus);
        break;
      case "door":
        this.tone(1568, t, 1.1, "sine", 0.1, bus);
        this.tone(2093, t, 0.6, "sine", 0.04, bus);
        this.tone(1319, t + 0.16, 1.2, "sine", 0.09, bus);
        break;
      case "walkout":
        this.tone(220, t, 0.4, "sawtooth", 0.06, bus, 130);
        break;
      case "buy":
        this.hiss(t, 0.07, "bandpass", 3200, 0.2, bus, undefined, 3);
        this.coin(t + 0.05);
        this.coin(t + 0.16);
        break;
      case "equip":
        this.chime([91, 96], t, 0.06, 0.1, bus);
        for (let i = 0; i < 4; i++) this.tone(3600 + Math.random() * 1600, t + 0.08 + i * 0.04, 0.08, "sine", 0.04, bus);
        break;
      case "close":
        this.chime([79, 76, 72, 67], t, 0.22, 0.16, bus);
        break;
      case "pat":
        // a soft rising trill
        this.tone(660, t, 0.18, "sine", 0.12, bus, 880);
        this.tone(880, t + 0.12, 0.22, "sine", 0.1, bus, 1050);
        this.hiss(t, 0.5, "lowpass", 220, 0.12, bus);
        break;
      case "munch":
        for (let i = 0; i < 3; i++) this.hiss(t + i * 0.09, 0.05, "bandpass", 1600 + Math.random() * 800, 0.25, bus, undefined, 2);
        break;
      case "place":
        this.tone(140, t, 0.14, "sine", 0.4, bus, 90);
        this.hiss(t, 0.06, "lowpass", 900, 0.18, bus);
        break;
      case "pop":
        this.tone(500, t, 0.08, "sine", 0.2, bus, 900);
        break;
      case "toss":
        this.hiss(t, 0.3, "bandpass", 600, 0.18, bus, 2400, 2);
        break;
      case "squeak":
        this.tone(1300, t, 0.09, "square", 0.04, bus, 1800);
        this.tone(1700, t + 0.1, 0.08, "square", 0.035, bus, 1200);
        break;
      case "adopt":
        this.chime([72, 76, 79, 84, 88], t, 0.09, 0.18, bus);
        break;
      case "sleep":
        this.chime([84, 79, 76, 72, 67], t, 0.28, 0.12, bus);
        break;
      case "gift":
        this.chime([88, 91, 96], t, 0.07, 0.16, bus);
        this.coin(t + 0.25);
        break;
    }
  }

  private coin(at: number): void {
    this.tone(988, at, 0.07, "square", 0.05, this.sfxBus!);
    this.tone(1319, at + 0.07, 0.32, "square", 0.05, this.sfxBus!);
  }

  // ------------------------------------------------------------------ music

  /** Keeps about a second of music queued ahead of the clock. */
  private scheduleMusic(): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicBus || ctx.state !== "running") return;
    // after a long pause (a hidden tab), start fresh rather than rushing to catch up
    if (this.nextBar < ctx.currentTime - 0.5) this.nextBar = ctx.currentTime + 0.1;
    while (this.nextBar < ctx.currentTime + 1.2) {
      if (this.musicOn) this.scheduleBar(this.nextBar, this.bar);
      this.nextBar += BEAT * 4;
      this.bar++;
    }
  }

  private scheduleBar(at: number, bar: number): void {
    const bus = this.musicBus!;
    const chord = CHORDS[bar % CHORDS.length];
    // electric-piano chords on beat 1 and the "and" of 2
    for (const [beat, level] of [[0, 0.09], [1.5, 0.05]]) {
      for (const n of chord) {
        this.tone(hz(n), at + beat * BEAT, 2.2, "sine", level, bus, undefined, 0.02);
        this.tone(hz(n) * 2, at + beat * BEAT, 0.8, "triangle", level * 0.15, bus, undefined, 0.02);
      }
    }
    // round, soft bass
    this.tone(hz(chord[0] - 12), at, BEAT * 1.8, "sine", 0.22, bus, undefined, 0.03);
    this.tone(hz(chord[0] - 12), at + BEAT * 2.5, BEAT * 1.2, "sine", 0.16, bus, undefined, 0.03);
    // a sparse melody that changes every time around
    const rand = seeded(bar);
    for (let step = 0; step < 8; step++) {
      if (rand() < (bar % 8 < 4 ? 0.22 : 0.34)) {
        const n = MELODY[Math.floor(rand() * MELODY.length)];
        this.tone(hz(n), at + step * BEAT * 0.5, 0.9, "sine", 0.05, bus, undefined, 0.01);
      }
    }
    // brushed drums: kick, soft snare, quiet hats
    for (const beat of [0, 2.5]) this.tone(110, at + beat * BEAT, 0.25, "sine", 0.3, bus, 45);
    for (const beat of [1, 3]) this.hiss(at + beat * BEAT, 0.16, "bandpass", 1800, 0.06, bus, undefined, 0.8);
    for (let e = 0; e < 8; e++) this.hiss(at + e * BEAT * 0.5, 0.05, "highpass", 7000, e % 2 ? 0.02 : 0.012, bus);
  }
}
