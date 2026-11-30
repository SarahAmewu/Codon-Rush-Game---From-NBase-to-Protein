class TabletopSoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  public sfxMuted = false;
  public musicMuted = false;

  // Backward-compatible alias if anything reads/writes `.muted`
  public get muted(): boolean {
    return this.sfxMuted && this.musicMuted;
  }
  public set muted(val: boolean) {
    this.sfxMuted = val;
    this.musicMuted = val;
    if (val) {
      this.stopMusic();
    } else if (this.hasUnlocked) {
      this.startMusic();
    }
  }

  private hasUnlocked = false;
  private musicTimer: number | null = null;
  private musicMasterGain: GainNode | null = null;
  private musicStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.6);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  /**
   * Call on first user gesture to unlock Web Audio and begin the slow background soundtrack.
   */
  public unlockAndStartMusic() {
    this.hasUnlocked = true;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!this.musicMuted) {
      this.startMusic();
    }
  }

  public setMusicMuted(muted: boolean) {
    this.musicMuted = muted;
    if (muted) {
      this.stopMusic();
    } else {
      this.hasUnlocked = true;
      this.startMusic();
    }
  }

  public setSfxMuted(muted: boolean) {
    this.sfxMuted = muted;
  }

  /**
   * Slow, cozy ~68 BPM tabletop lounge/lab soundtrack (warm Rhodes chords + gentle kalimba arpeggio).
   */
  public startMusic() {
    if (this.musicMuted || this.musicTimer !== null || typeof window === 'undefined') return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.musicMasterGain) {
      const master = ctx.createGain();
      const warmthFilter = ctx.createBiquadFilter();
      warmthFilter.type = 'lowpass';
      warmthFilter.frequency.value = 1450;
      warmthFilter.Q.value = 0.5;

      master.gain.value = 0.24;
      master.connect(warmthFilter);
      warmthFilter.connect(ctx.destination);
      this.musicMasterGain = master;
    } else {
      this.musicMasterGain.gain.cancelScheduledValues(ctx.currentTime);
      this.musicMasterGain.gain.setTargetAtTime(0.24, ctx.currentTime, 0.25);
    }

    // 4-bar gentle progression in C major / A minor (16 half-beat steps at ~880ms each)
    const chords: number[][] = [
      [130.81, 261.63, 329.63, 392.0, 493.88], // Cmaj7
      [110.0, 220.0, 261.63, 329.63, 392.0], // Am7
      [87.31, 174.61, 220.0, 261.63, 329.63], // Fmaj7
      [98.0, 196.0, 246.94, 293.66, 329.63], // G6
    ];

    // Delicate slow kalimba/marimba melody notes per step (null = breathing space)
    const melody: (number | null)[] = [
      523.25, null, 659.25, 587.33,
      493.88, null, 523.25, null,
      440.0, null, 523.25, 659.25,
      587.33, null, 493.88, null,
      523.25, null, 783.99, 659.25,
      587.33, null, 523.25, null,
      440.0, 523.25, 587.33, null,
      392.0, null, 493.88, null,
    ];

    const scheduleStep = () => {
      if (this.musicMuted || !this.ctx || !this.musicMasterGain) return;
      if (this.ctx.state !== 'running') return;

      const now = this.ctx.currentTime + 0.03;
      const step = this.musicStep;
      this.musicStep = (this.musicStep + 1) % melody.length;

      // Trigger warm soft pad chord every 4 steps (~3.5s per chord — unhurried, relaxing pace)
      if (step % 4 === 0) {
        const chordIndex = Math.floor(step / 4) % chords.length;
        const notes = chords[chordIndex];
        notes.forEach((freq, i) => {
          this.playMusicVoice(
            freq,
            now + i * 0.045,
            3.35,
            i === 0 ? 'sine' : 'triangle',
            i === 0 ? 0.14 : 0.065,
            0.22,
          );
        });
      }

      // Gentle plucked kalimba/bell note
      const melFreq = melody[step];
      if (melFreq !== null) {
        this.playMusicVoice(melFreq, now, 1.15, 'sine', 0.085, 0.02);
        this.playMusicVoice(melFreq * 2, now, 0.42, 'sine', 0.018, 0.01);
      }
    };

    scheduleStep();
    this.musicTimer = window.setInterval(scheduleStep, 880);
  }

  public stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ctx && this.musicMasterGain) {
      this.musicMasterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.musicMasterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12);
    }
  }

  private playMusicVoice(
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    peakGain: number,
    attack: number,
  ) {
    if (!this.ctx || !this.musicMasterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.musicMasterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0,
    endFreq?: number,
  ) {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /**
   * Crisp wooden/cardstock UI click for buttons, tabs, and controls.
   */
  public playClick() {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Tiny filtered click transient
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.Q.value = 2.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.035);

    // Subtle wooden resonance body
    this.playTone(880, 0.032, 'triangle', 0.045, 0, 420);
  }

  /**
   * Realistic papery card-draw slide + crisp cardstock snap off the deck.
   */
  public playCardDraw() {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Paper slide friction noise
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(3400, now + 0.095);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.022);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.125);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.14);

    // Light crisp card flick
    this.playTone(360, 0.07, 'triangle', 0.055, 0.015, 640);
  }

  /**
   * Airy swoosh sound when discarding a card onto the felt Discard Pile.
   */
  public playCardDiscard() {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Airy swept bandpass swoosh
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(480, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.085);
    filter.frequency.exponentialRampToValueAtTime(340, now + 0.24);
    filter.Q.value = 1.35;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.07);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.27);

    // Soft settled felt pat at the end of the swoosh
    this.playTone(155, 0.08, 'sine', 0.065, 0.16, 72);
  }

  public playCardPlace() {
    this.playTone(440, 0.07, 'sine', 0.07, 0, 620);
    this.playTone(660, 0.08, 'triangle', 0.055, 0.04);
  }

  public playBeadSnap() {
    this.playTone(523.25, 0.14, 'triangle', 0.085, 0);
    this.playTone(659.25, 0.16, 'triangle', 0.085, 0.07);
    this.playTone(783.99, 0.24, 'sine', 0.095, 0.14);
  }

  public playMutation() {
    this.playTone(340, 0.11, 'sawtooth', 0.045, 0, 210);
    this.playTone(230, 0.14, 'triangle', 0.055, 0.09, 410);
  }

  public playRepairShield() {
    this.playTone(440, 0.12, 'sine', 0.075, 0, 587.33);
    this.playTone(659.25, 0.16, 'triangle', 0.075, 0.08, 880);
  }

  public playYourTurnChime() {
    this.playTone(587.33, 0.12, 'sine', 0.06, 0);
    this.playTone(880, 0.18, 'triangle', 0.055, 0.09);
  }

  public playReactionPop() {
    this.playTone(620, 0.06, 'sine', 0.05, 0, 860);
  }

  public playMulligan() {
    this.playCardDiscard();
    window.setTimeout(() => this.playCardDraw(), 160);
    window.setTimeout(() => this.playCardDraw(), 260);
  }

  public playError() {
    this.playTone(210, 0.12, 'sawtooth', 0.04, 0, 155);
  }

  public playProteinVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.34, 'triangle', 0.095, idx * 0.09);
    });
  }
}

export const soundFx = new TabletopSoundEngine();
