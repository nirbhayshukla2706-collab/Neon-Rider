// Cybernetic Synthwave Music Engine for Neon Rider 3D
// Provides dedicated, zero-latency procedural background music for:
// 1. Starting Page ("Neon Dreams" - 96 BPM Atmospheric Space Synth)
// 2. Difficulty & Level Select Page ("Cyber Grid" - 116 BPM Tactical Briefing)
// 3. Gameplay ("Hyperspace Overdrive" - 136-156 BPM Adrenaline Racing)
// Features seamless looping, smooth cross-fading, and dynamic tempo scaling.

export type MusicTheme = 'start' | 'difficulty' | 'game' | 'none';

class MusicManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private currentTheme: MusicTheme = 'none';
  private isMuted: boolean = false;
  private forceMuted: boolean = false;
  private volume: number = 0.45;
  private isRunning: boolean = false;
  private intervalId: number | null = null;

  // Step sequencer state
  private currentStep: number = 0;
  private bpm: number = 96;
  private nextNoteTime: number = 0;
  private audioUnlocked: boolean = false;

  // Track settings
  private difficultyMode: 'easy' | 'medium' | 'hard' | 'extreme' = 'medium';
  private boostActive: boolean = false;

  constructor() {
    // Lazy setup on user interaction
    if (typeof window !== 'undefined') {
      const unlockAudio = () => {
        this.unlock();
        window.removeEventListener('pointerdown', unlockAudio);
        window.removeEventListener('keydown', unlockAudio);
        window.removeEventListener('touchstart', unlockAudio);
      };
      window.addEventListener('pointerdown', unlockAudio);
      window.addEventListener('keydown', unlockAudio);
      window.addEventListener('touchstart', unlockAudio);
    }
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime((this.isMuted || this.forceMuted) ? 0 : this.volume, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.audioUnlocked = true;
    const ctx = this.getContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    // Resume current theme if pending
    if (this.currentTheme !== 'none' && !this.isRunning) {
      this.startSequencer();
    }
  }

  private updateEffectiveGain() {
    const ctx = this.getContext();
    if (ctx && this.masterGain) {
      const effectivelyMuted = this.isMuted || this.forceMuted;
      const target = effectivelyMuted ? 0 : this.volume;
      this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
      this.masterGain.gain.linearRampToValueAtTime(target, ctx.currentTime + 0.1);
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    this.updateEffectiveGain();
  }

  public setForceMuted(muted: boolean) {
    this.forceMuted = muted;
    this.updateEffectiveGain();
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    this.updateEffectiveGain();
  }

  public setDifficulty(diff: 'easy' | 'medium' | 'hard' | 'extreme') {
    this.difficultyMode = diff;
    if (this.currentTheme === 'game') {
      // Scale game BPM dynamically based on difficulty
      switch (diff) {
        case 'easy': this.bpm = 130; break;
        case 'medium': this.bpm = 140; break;
        case 'hard': this.bpm = 150; break;
        case 'extreme': this.bpm = 160; break;
      }
    }
  }

  public setBoostActive(active: boolean) {
    this.boostActive = active;
  }

  public playTheme(theme: MusicTheme) {
    if (this.currentTheme === theme && this.isRunning) return;

    this.currentTheme = theme;
    if (theme === 'none') {
      this.stop();
      return;
    }

    // Set tempo per theme
    switch (theme) {
      case 'start':
        this.bpm = 96;
        break;
      case 'difficulty':
        this.bpm = 118;
        break;
      case 'game':
        switch (this.difficultyMode) {
          case 'easy': this.bpm = 130; break;
          case 'medium': this.bpm = 140; break;
          case 'hard': this.bpm = 150; break;
          case 'extreme': this.bpm = 160; break;
        }
        break;
    }

    this.currentStep = 0;
    const ctx = this.getContext();
    if (ctx) {
      this.nextNoteTime = ctx.currentTime + 0.05;
    }

    this.startSequencer();
  }

  private startSequencer() {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    this.isRunning = true;
    // Schedule notes in lookahead window (16th notes scheduler)
    this.intervalId = window.setInterval(() => {
      this.scheduler();
    }, 25);
  }

  public stop() {
    this.isRunning = false;
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.currentTheme = 'none';
  }

  public pause() {
    this.isRunning = false;
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  public resume() {
    if (!this.isRunning && this.currentTheme !== 'none') {
      const ctx = this.getContext();
      if (ctx) {
        this.nextNoteTime = ctx.currentTime + 0.05;
      }
      this.startSequencer();
    }
  }

  private scheduler() {
    const ctx = this.getContext();
    if (!ctx) return;

    // Look ahead 100ms
    while (this.nextNoteTime < ctx.currentTime + 0.1) {
      this.playStep(this.currentStep, this.nextNoteTime);
      this.advanceStep();
    }
  }

  private advanceStep() {
    // 16th note duration = (60 / bpm) / 4 seconds
    const secondsPer16th = 60.0 / this.bpm / 4.0;
    this.nextNoteTime += secondsPer16th;
    this.currentStep = (this.currentStep + 1) % 64; // 4-bar 64-step loop
  }

  // Synthesis helpers for authentic analog synthwave sounds
  private playKick(time: number, punch = 1.0) {
    const ctx = this.getContext();
    if (!ctx || !this.masterGain) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, time);
    osc.frequency.exponentialRampToValueAtTime(36, time + 0.12);

    gain.gain.setValueAtTime(0.4 * punch, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + 0.23);
  }

  private playSnare(time: number, punch = 0.8) {
    const ctx = this.getContext();
    if (!ctx || !this.masterGain) return;

    // White noise burst
    const bufferSize = ctx.sampleRate * 0.15;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(800, time);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.25 * punch, time);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);

    // Tonal body
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(220, time);
    bodyOsc.frequency.exponentialRampToValueAtTime(110, time + 0.08);

    bodyGain.gain.setValueAtTime(0.25 * punch, time);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.masterGain);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(this.masterGain);

    noise.start(time);
    bodyOsc.start(time);
    noise.stop(time + 0.16);
    bodyOsc.stop(time + 0.16);
  }

  private playHiHat(time: number, open = false) {
    const ctx = this.getContext();
    if (!ctx || !this.masterGain) return;

    const duration = open ? 0.12 : 0.04;
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(7000, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(open ? 0.12 : 0.08, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    source.start(time);
    source.stop(time + duration);
  }

  private playSynthBass(time: number, freq: number, duration: number, cutoff = 1200) {
    const ctx = this.getContext();
    if (!ctx || !this.masterGain) return;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, time);

    // Slight detune for analog thickness
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(freq * 1.004, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, time);
    filter.frequency.exponentialRampToValueAtTime(cutoff * 0.35, time + duration);
    filter.Q.setValueAtTime(3.5, time);

    gain.gain.setValueAtTime(0.28, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + duration);
    osc2.stop(time + duration);
  }

  private playSynthLead(time: number, freq: number, duration: number, isBoost = false) {
    const ctx = this.getContext();
    if (!ctx || !this.masterGain) return;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = isBoost ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    const cutoff = isBoost ? 4500 : 2600;
    filter.frequency.setValueAtTime(cutoff, time);
    filter.frequency.exponentialRampToValueAtTime(800, time + duration);

    gain.gain.setValueAtTime(isBoost ? 0.22 : 0.16, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + duration);
  }

  private playPadChord(time: number, freqs: number[], duration: number) {
    const ctx = this.getContext();
    if (!ctx || !this.masterGain) return;

    freqs.forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, time);

      // Slow gentle attack and release for ambient pad
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.08, time + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(time);
      osc.stop(time + duration);
    });
  }

  // Sequencer loop execution for each theme
  private playStep(step: number, time: number) {
    if (this.currentTheme === 'start') {
      this.playStartStep(step, time);
    } else if (this.currentTheme === 'difficulty') {
      this.playDifficultyStep(step, time);
    } else if (this.currentTheme === 'game') {
      this.playGameStep(step, time);
    }
  }

  // ==========================================
  // THEME 1: START SCREEN ("NEON DREAMS")
  // Atmospheric, deep, mysterious space synth (96 BPM)
  // Chords: Am (A2/C3/E3) -> F (F2/A2/C3) -> C (C2/E2/G2) -> G (G2/B2/D3)
  // ==========================================
  private playStartStep(step: number, time: number) {
    const bar = Math.floor(step / 16); // 0, 1, 2, 3
    const stepInBar = step % 16;

    // Gentle heartbeat kick on beat 1 and 3
    if (stepInBar === 0 || stepInBar === 8) {
      this.playKick(time, 0.6);
    }

    // Soft open hi-hat on upbeat
    if (stepInBar === 4 || stepInBar === 12) {
      this.playHiHat(time, false);
    }

    // Warm ambient pad chord at start of each bar
    if (stepInBar === 0) {
      const chords = [
        [220.0, 261.63, 329.63], // Am (A3, C4, E4)
        [174.61, 220.0, 261.63], // F  (F3, A3, C4)
        [130.81, 164.81, 196.0],  // C  (C3, E3, G3)
        [196.0, 246.94, 293.66], // G  (G3, B3, D4)
      ];
      this.playPadChord(time, chords[bar % 4], 2.2);
    }

    // Deep warm synth bassline
    if (stepInBar === 0 || stepInBar === 6 || stepInBar === 10) {
      const bassFreqs = [55.0, 43.65, 65.41, 49.0]; // A1, F1, C2, G1
      this.playSynthBass(time, bassFreqs[bar % 4], 0.35, 700);
    }

    // Cosmic sparkling arpeggio notes (pentatonic bells)
    const arpNotes = [
      [440, 523.25, 659.25, 783.99, 880, 783.99, 659.25, 523.25], // Am
      [349.23, 440, 523.25, 698.46, 880, 698.46, 523.25, 440],    // F
      [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 523.25, 392], // C
      [392, 493.88, 587.33, 783.99, 987.77, 783.99, 587.33, 493.88], // G
    ];
    if (stepInBar % 2 === 0) {
      const noteIdx = (stepInBar / 2) % 8;
      const freq = arpNotes[bar % 4][noteIdx];
      this.playSynthLead(time, freq, 0.12, false);
    }
  }

  // ==========================================
  // THEME 2: DIFFICULTY & LEVEL SELECT ("CYBER GRID")
  // Tactical cyber briefing, driving electronic groove (118 BPM)
  // Chords: Dm -> Bb -> F -> C
  // ==========================================
  private playDifficultyStep(step: number, time: number) {
    const bar = Math.floor(step / 16);
    const stepInBar = step % 16;

    // Driving electronic kick on 0, 6, 8, 14
    if (stepInBar === 0 || stepInBar === 8 || stepInBar === 14) {
      this.playKick(time, 0.85);
    }

    // Crisp electro snare on 4 and 12
    if (stepInBar === 4 || stepInBar === 12) {
      this.playSnare(time, 0.75);
    }

    // 16th-note running hi-hats with velocity accents
    const isAccent = stepInBar % 4 === 2;
    this.playHiHat(time, isAccent);

    // Staccato tactical bassline on 16th notes (Dm, Bb, F, C)
    const rootBass = [73.42, 58.27, 87.31, 65.41]; // D2, Bb1, F2, C2
    const currentRoot = rootBass[bar % 4];

    if (stepInBar % 2 === 0) {
      const octave = (stepInBar === 6 || stepInBar === 14) ? 2 : 1;
      this.playSynthBass(time, currentRoot * octave, 0.14, 1400);
    }

    // Tactical synth stabs
    if (stepInBar === 3 || stepInBar === 9 || stepInBar === 15) {
      const chordNotes = [
        293.66, // D4
        233.08, // Bb3
        349.23, // F4
        261.63, // C4
      ];
      this.playSynthLead(time, chordNotes[bar % 4] * 1.5, 0.1, false);
    }
  }

  // ==========================================
  // THEME 3: GAMEPLAY ("HYPERSPACE OVERDRIVE")
  // High-octane outrun racer, 16th rolling bass, soaring melodies (136-160 BPM)
  // Dynamic scale with Difficulty and Boost state!
  // ==========================================
  private playGameStep(step: number, time: number) {
    const bar = Math.floor(step / 16);
    const stepInBar = step % 16;

    // Four-on-the-floor driving kick drum: beats 0, 4, 8, 12!
    if (stepInBar % 4 === 0) {
      this.playKick(time, this.boostActive ? 1.2 : 1.0);
    }

    // Punchy snare on beats 4 and 12
    if (stepInBar === 4 || stepInBar === 12) {
      this.playSnare(time, 0.9);
    }

    // Hypersonic hi-hats: closed on every 16th, open on offbeats (2, 6, 10, 14)
    if (stepInBar % 2 === 1) {
      this.playHiHat(time, false);
    } else if (stepInBar % 4 === 2) {
      this.playHiHat(time, true);
    }

    // Classic synthwave rolling 16th-note galloping bassline!
    // Dm progression: D -> D -> D -> D | F -> F -> G -> G | Bb -> Bb -> C -> C | D -> D -> A -> A
    const bassChords = [
      [73.42, 73.42, 73.42, 73.42],  // D2
      [87.31, 87.31, 98.00, 98.00],  // F2, G2
      [58.27, 58.27, 65.41, 65.41],  // Bb1, C2
      [73.42, 73.42, 110.0, 110.0],  // D2, A2
    ];
    const subIndex = Math.floor(stepInBar / 4);
    const bassFreq = bassChords[bar % 4][subIndex];

    // Play rolling bass note every 16th
    const cutoff = this.boostActive ? 3200 : 1800;
    this.playSynthBass(time, bassFreq, 0.08, cutoff);

    // Heroic soaring lead melody (repeating motif every 4 bars)
    const melody: { [key: number]: number } = {
      // Bar 0
      0: 587.33,  // D5
      3: 587.33,
      6: 783.99,  // G5
      10: 698.46, // F5
      12: 659.25, // E5
      // Bar 1
      16: 587.33, // D5
      20: 880.0,  // A5
      24: 783.99, // G5
      28: 698.46, // F5
      // Bar 2
      32: 932.33, // Bb5
      36: 880.0,  // A5
      40: 783.99, // G5
      44: 698.46, // F5
      // Bar 3
      48: 659.25, // E5
      52: 587.33, // D5
      56: 659.25, // E5
      60: 587.33, // D5
    };

    if (melody[step] !== undefined) {
      this.playSynthLead(time, melody[step], 0.22, this.boostActive);
    }
  }
}

export const musicManager = new MusicManager();
