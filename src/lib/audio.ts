// Web Audio synthesizer for warm analog turntable playback, vinyl crackle, and the Play-the-Whole-Song closure sweep.

export interface VinylTrack {
  id: string;
  title: string;
  side: string;
  bpm: number;
  notes: number[];
}

export const VINYL_TRACKS: VinylTrack[] = [
  {
    id: 'midnight',
    title: 'Midnight Groove',
    side: 'SIDE A · 33⅓',
    bpm: 84,
    notes: [261.63, 329.63, 392.0, 493.88, 220.0, 261.63, 329.63, 392.0],
  },
  {
    id: 'rainy',
    title: 'Rainy Café Loop',
    side: 'SIDE B · 33⅓',
    bpm: 76,
    notes: [293.66, 349.23, 440.0, 523.25, 246.94, 293.66, 392.0, 440.0],
  },
  {
    id: 'neon',
    title: 'Closing Time Echo',
    side: 'SIDE A · 45 RPM',
    bpm: 98,
    notes: [246.94, 329.63, 392.0, 493.88, 261.63, 329.63, 440.0, 523.25],
  },
];

class TurntableAudioEngine {
  private ctx: AudioContext | null = null;
  private crackleNode: AudioBufferSourceNode | null = null;
  private crackleGain: GainNode | null = null;
  private loopTimer: number | null = null;
  private step = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playWarmTone(freq: number, duration: number, volume = 0.08) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq / 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    sub.start(now);
    osc.stop(now + duration + 0.02);
    sub.stop(now + duration + 0.02);
  }

  startLoop(track: VinylTrack) {
    this.stopLoop();
    this.ensureContext();
    this.step = 0;
    const intervalMs = Math.round((60 / track.bpm) * 1000 * 0.75);

    const tick = () => {
      const freq = track.notes[this.step % track.notes.length];
      this.playWarmTone(freq, intervalMs / 1000 * 1.35, 0.065);
      this.step += 1;
    };

    tick();
    this.loopTimer = window.setInterval(tick, intervalMs);
  }

  stopLoop() {
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  setCrackle(enabled: boolean) {
    if (!enabled) {
      if (this.crackleNode) {
        try {
          this.crackleNode.stop();
        } catch {
          // ignore already stopped
        }
        this.crackleNode.disconnect();
        this.crackleNode = null;
      }
      if (this.crackleGain) {
        this.crackleGain.disconnect();
        this.crackleGain = null;
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || this.crackleNode) return;

    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const pop = Math.random() > 0.996 ? (Math.random() * 2 - 1) * 0.45 : 0;
      const hiss = (Math.random() * 2 - 1) * 0.022;
      data[i] = pop + hiss;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1900, ctx.currentTime);
    filter.Q.setValueAtTime(0.7, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, ctx.currentTime);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();

    this.crackleNode = src;
    this.crackleGain = gain;
  }

  playResolutionNote(index: number) {
    // Ascending C-major closure cadence resolving warmly
    const cadence = [261.63, 293.66, 329.63, 392.0, 440.0, 493.88, 523.25];
    const freq = cadence[Math.min(index, cadence.length - 1)];
    this.playWarmTone(freq, 0.75, 0.075);
  }

  private playWarmChord(freqs: number[], duration: number, volume = 0.045) {
    freqs.forEach((f, idx) => {
      window.setTimeout(() => this.playWarmTone(f, duration, volume), idx * 18);
    });
  }

  // Plays a catchy 4-bar lo-fi melody that deliberately halts on the 7th note (leading tone B4 over G7)
  playUnfinishedRiff(onStep: (stepIndex: number) => void, onComplete: () => void) {
    this.ensureContext();
    const melody = [
      { note: 261.63, chord: [130.81, 196.0, 246.94], dur: 0.42 }, // 1. C4 (Cmaj7)
      { note: 329.63, chord: [130.81, 196.0, 246.94], dur: 0.36 }, // 2. E4
      { note: 392.0, chord: [110.0, 164.81, 220.0], dur: 0.42 },   // 3. G4 (Am)
      { note: 440.0, chord: [110.0, 164.81, 220.0], dur: 0.38 },   // 4. A4
      { note: 349.23, chord: [146.83, 220.0, 261.63], dur: 0.44 }, // 5. F4 (Dm7)
      { note: 440.0, chord: [174.61, 220.0, 261.63], dur: 0.4 },   // 6. A4 (F)
      { note: 493.88, chord: [196.0, 246.94, 349.23], dur: 1.1 },  // 7. B4 over G7 — deliberately unresolved!
    ];

    const stepMs = 390;
    const timers: number[] = [];

    melody.forEach((entry, idx) => {
      const id = window.setTimeout(() => {
        onStep(idx);
        this.playWarmTone(entry.note, entry.dur, idx === 6 ? 0.085 : 0.075);
        if (idx === 0 || idx === 2 || idx === 4 || idx === 6) {
          this.playWarmChord(entry.chord, idx === 6 ? 1.25 : 0.78, 0.032);
        }
        if (idx === melody.length - 1) {
          onComplete();
        }
      }, idx * stepMs);
      timers.push(id);
    });

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }

  // Satisfying final tonic C5 + Cmaj7 chord resolving the Zeigarnik tension
  resolveFinalNote() {
    this.ensureContext();
    this.playWarmTone(523.25, 1.85, 0.085); // Tonic C5
    this.playWarmChord([130.81, 196.0, 246.94, 329.63], 2.0, 0.042);
  }

  playMetronomeTick(accent = false) {
    this.playWarmTone(accent ? 587.33 : 392.0, 0.14, accent ? 0.07 : 0.045);
  }

  playFinalChord() {
    [261.63, 329.63, 392.0, 523.25].forEach((freq, idx) => {
      window.setTimeout(() => this.playWarmTone(freq, 1.4, 0.06), idx * 45);
    });
  }
}

export const audioEngine = new TurntableAudioEngine();
