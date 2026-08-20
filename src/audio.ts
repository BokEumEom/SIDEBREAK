import { VictoryEmoteId } from './types';

// Web Audio API Retro-Neon Sound Engine

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxMuted: boolean = false;
  private musicMuted: boolean = false;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicInterval: number | null = null;
  private musicStep: number = 0;
  private analyser: AnalyserNode | null = null;
  private analyserBuffer: Uint8Array | null = null;

  constructor() {
    // Lazy initialized on first user gesture
  }

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.3, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(0.12, this.ctx.currentTime);

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64; // 32 frequency bins
      this.analyser.smoothingTimeConstant = 0.75;
      this.analyserBuffer = new Uint8Array(this.analyser.frequencyBinCount);

      this.musicGain.connect(this.analyser);
      this.analyser.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public getAnalyser(): AnalyserNode | null {
    this.initContext();
    return this.analyser;
  }

  public isMusicActive(): boolean {
    return !!this.musicInterval && !this.musicMuted;
  }

  public getAudioFrequencyData(numBars: number = 14): {
    bars: number[];
    peakIntensity: number;
    isPeak: boolean;
    averageVolume: number;
    isPlaying: boolean;
  } {
    if (!this.ctx || !this.analyser || !this.analyserBuffer || this.musicMuted || !this.musicInterval) {
      return {
        bars: new Array(numBars).fill(0.08),
        peakIntensity: 0,
        isPeak: false,
        averageVolume: 0,
        isPlaying: !!this.musicInterval && !this.musicMuted,
      };
    }

    this.analyser.getByteFrequencyData(this.analyserBuffer);

    const binCount = this.analyser.frequencyBinCount;
    const bars: number[] = [];
    let total = 0;
    let bassTotal = 0;
    const bassBins = Math.max(1, Math.floor(binCount * 0.3));

    // Sample frequency spectrum into normalized bar heights
    const step = binCount / numBars;
    for (let i = 0; i < numBars; i++) {
      const startIndex = Math.floor(i * step);
      const endIndex = Math.min(binCount, Math.floor((i + 1) * step));
      let sum = 0;
      let count = 0;
      for (let j = startIndex; j < endIndex; j++) {
        sum += this.analyserBuffer[j];
        count++;
      }
      const val = count > 0 ? sum / count : 0;
      // Exponential scaling for visual punch
      const normalized = Math.min(1, Math.max(0.08, Math.pow(val / 255, 0.85)));
      bars.push(normalized);
      total += val;
    }

    for (let j = 0; j < bassBins; j++) {
      bassTotal += this.analyserBuffer[j];
    }
    const bassAvg = (bassTotal / bassBins) / 255;
    const avgVolume = (total / (binCount || 1)) / 255;

    const isPeak = bassAvg > 0.38 || (bars[0] > 0.5 || bars[1] > 0.5 || bars[2] > 0.5);
    const peakIntensity = Math.min(1, bassAvg * 1.5);

    return {
      bars,
      peakIntensity,
      isPeak,
      averageVolume: avgVolume,
      isPlaying: true,
    };
  }

  public setMuted(sfx: boolean, music: boolean) {
    this.sfxMuted = sfx;
    this.musicMuted = music;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(music ? 0 : 0.12, this.ctx.currentTime);
    }
  }

  public playPaddleHit(speedRatio: number = 1.0) {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    const baseFreq = 420 + Math.min(speedRatio * 180, 700);
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, t + 0.08);

    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.13);
  }

  public playWallHit() {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(80, t + 0.08);

    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.1);
  }

  public playTrapHit(type: 'peg' | 'gravity_well' | 'spinner') {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (type === 'peg') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, t);
      osc.frequency.exponentialRampToValueAtTime(1760, t + 0.06);
      gain.gain.setValueAtTime(0.45, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    } else if (type === 'gravity_well') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.linearRampToValueAtTime(120, t + 0.25);
      gain.gain.setValueAtTime(0.3, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    } else {
      // spinner
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(600, t);
      osc.frequency.linearRampToValueAtTime(1200, t + 0.1);
      gain.gain.setValueAtTime(0.35, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    }

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.3);
  }

  public playTrapDeploy() {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(250, t);
    osc.frequency.exponentialRampToValueAtTime(1200, t + 0.18);

    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.21);
  }

  public playLifeLost() {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(350, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.35);

    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.4);
  }

  public playWallShatter() {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    
    // Low sub rumble
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.exponentialRampToValueAtTime(30, t + 0.5);
    gain.gain.setValueAtTime(0.6, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.65);

    // Noise crackle
    const bufferSize = this.ctx.sampleRate * 0.4;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.12));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.4, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);

    noise.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noise.start(t);
  }

  public playCountdown(isGo: boolean = false) {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    const freq = isGo ? 880 : 440;
    osc.frequency.setValueAtTime(freq, t);

    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + (isGo ? 0.35 : 0.15));

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + (isGo ? 0.4 : 0.2));
  }

  public playPowerUpCollect(type: 'double_paddle' | 'slow_motion' | 'shield_protection') {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const baseFreqs =
      type === 'double_paddle'
        ? [440, 660, 880, 1320]
        : type === 'slow_motion'
        ? [880, 740, 580, 440]
        : [523, 659, 784, 1046];

    baseFreqs.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const noteT = t + idx * 0.05;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type === 'shield_protection' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, noteT);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.2, noteT + 0.1);

      gain.gain.setValueAtTime(0.35, noteT);
      gain.gain.exponentialRampToValueAtTime(0.001, noteT + 0.22);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(noteT);
      osc.stop(noteT + 0.25);
    });
  }

  public playShieldDeflect() {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(900, t);
    osc.frequency.exponentialRampToValueAtTime(200, t + 0.25);

    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.3);
  }

  public playVictory() {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = this.ctx.currentTime + idx * 0.12;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.35, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  public playVictoryEmote(emoteId: VictoryEmoteId) {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;

    switch (emoteId) {
      case 'hologram_dance': {
        // Funky cyberpunk disco 5-note synth bounce
        const danceNotes = [440, 554.37, 659.25, 880, 1108.73];
        danceNotes.forEach((freq, i) => {
          if (!this.ctx || !this.masterGain) return;
          const noteT = t + i * 0.08;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, noteT);
          osc.frequency.exponentialRampToValueAtTime(freq * 1.3, noteT + 0.07);

          gain.gain.setValueAtTime(0.25, noteT);
          gain.gain.exponentialRampToValueAtTime(0.001, noteT + 0.12);

          osc.connect(gain);
          gain.connect(this.masterGain);

          osc.start(noteT);
          osc.stop(noteT + 0.14);
        });
        break;
      }
      case 'logo_flash': {
        // Heavy resonant metallic blast + high flare
        const osc = this.ctx.createOscillator();
        const oscHigh = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, t);
        osc.frequency.exponentialRampToValueAtTime(880, t + 0.25);

        oscHigh.type = 'sine';
        oscHigh.frequency.setValueAtTime(1200, t);
        oscHigh.frequency.exponentialRampToValueAtTime(2400, t + 0.35);

        gain.gain.setValueAtTime(0.4, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);

        osc.connect(gain);
        oscHigh.connect(gain);
        gain.connect(this.masterGain);

        osc.start(t);
        oscHigh.start(t);
        osc.stop(t + 0.42);
        oscHigh.stop(t + 0.42);
        break;
      }
      case 'laser_fireworks': {
        // Staggered fireworks crackle explosions
        const pops = [0, 0.08, 0.16, 0.26, 0.36];
        pops.forEach((delay, idx) => {
          if (!this.ctx || !this.masterGain) return;
          const popT = t + delay;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();

          osc.type = 'square';
          const freq = 600 + idx * 250;
          osc.frequency.setValueAtTime(freq, popT);
          osc.frequency.exponentialRampToValueAtTime(120, popT + 0.09);

          gain.gain.setValueAtTime(0.3, popT);
          gain.gain.exponentialRampToValueAtTime(0.001, popT + 0.1);

          osc.connect(gain);
          gain.connect(this.masterGain);

          osc.start(popT);
          osc.stop(popT + 0.11);
        });
        break;
      }
      case 'crown_ascension': {
        // Celestial triumphant royal fanfare
        const royalNotes = [392, 523.25, 659.25, 783.99, 1046.5, 1318.5]; // G4, C5, E5, G5, C6, E6
        royalNotes.forEach((freq, idx) => {
          if (!this.ctx || !this.masterGain) return;
          const noteT = t + idx * 0.09;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();

          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, noteT);

          gain.gain.setValueAtTime(0.3, noteT);
          gain.gain.exponentialRampToValueAtTime(0.001, noteT + 0.35);

          osc.connect(gain);
          gain.connect(this.masterGain);

          osc.start(noteT);
          osc.stop(noteT + 0.4);
        });
        break;
      }
      case 'matrix_cascade': {
        // Digital data stream blip cascade
        for (let i = 0; i < 7; i++) {
          const chirpT = t + i * 0.05;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();

          osc.type = 'sawtooth';
          const freq = 1200 + ((i * 37) % 5) * 300;
          osc.frequency.setValueAtTime(freq, chirpT);
          osc.frequency.exponentialRampToValueAtTime(freq * 0.5, chirpT + 0.04);

          gain.gain.setValueAtTime(0.2, chirpT);
          gain.gain.exponentialRampToValueAtTime(0.001, chirpT + 0.05);

          osc.connect(gain);
          gain.connect(this.masterGain);

          osc.start(chirpT);
          osc.stop(chirpT + 0.06);
        }
        break;
      }
      case 'supernova_burst': {
        // Deep cosmic rumble + soaring solar eruption
        const oscLow = this.ctx.createOscillator();
        const oscHigh = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        oscLow.type = 'sawtooth';
        oscLow.frequency.setValueAtTime(80, t);
        oscLow.frequency.exponentialRampToValueAtTime(320, t + 0.35);

        oscHigh.type = 'triangle';
        oscHigh.frequency.setValueAtTime(440, t);
        oscHigh.frequency.exponentialRampToValueAtTime(1400, t + 0.3);

        gain.gain.setValueAtTime(0.35, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

        oscLow.connect(gain);
        oscHigh.connect(gain);
        gain.connect(this.masterGain);

        oscLow.start(t);
        oscHigh.start(t);
        oscLow.stop(t + 0.45);
        oscHigh.stop(t + 0.45);
        break;
      }
      case 'confetti_storm': {
        // Playful party popper chord with whistling sparkle
        const chord = [523.25, 659.25, 783.99, 1046.5];
        chord.forEach((freq, idx) => {
          if (!this.ctx || !this.masterGain) return;
          const popT = t + idx * 0.04;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, popT);
          osc.frequency.exponentialRampToValueAtTime(freq * 1.5, popT + 0.15);

          gain.gain.setValueAtTime(0.25, popT);
          gain.gain.exponentialRampToValueAtTime(0.001, popT + 0.2);

          osc.connect(gain);
          gain.connect(this.masterGain);

          osc.start(popT);
          osc.stop(popT + 0.22);
        });
        break;
      }
    }
  }

  public playTextPop() {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.08);

    gain.gain.setValueAtTime(0.28, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.13);
  }

  public playSupernovaCharge() {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 1.2);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(300, t);
    filter.frequency.exponentialRampToValueAtTime(1600, t + 1.2);
    filter.Q.setValueAtTime(3.0, t);

    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(0.28, t + 1.0);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 1.25);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 1.25);
  }

  public playSupernovaErupt() {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    
    // Sub-bass detonation thump
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(180, t);
    subOsc.frequency.exponentialRampToValueAtTime(32, t + 0.6);
    subGain.gain.setValueAtTime(0.65, t);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
    subOsc.connect(subGain);
    subGain.connect(this.masterGain);
    subOsc.start(t);
    subOsc.stop(t + 0.65);

    // Cosmic white-noise shockwave blast
    const bufferSize = this.ctx.sampleRate * 0.5;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    const whiteNoise = this.ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, t);
    filter.frequency.exponentialRampToValueAtTime(200, t + 0.5);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.45, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);

    whiteNoise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    whiteNoise.start(t);
    whiteNoise.stop(t + 0.55);

    // Shimmering harmonic starburst ring
    const highOsc = this.ctx.createOscillator();
    const highGain = this.ctx.createGain();
    highOsc.type = 'triangle';
    highOsc.frequency.setValueAtTime(1200, t);
    highOsc.frequency.exponentialRampToValueAtTime(300, t + 0.4);
    highGain.gain.setValueAtTime(0.25, t);
    highGain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    highOsc.connect(highGain);
    highGain.connect(this.masterGain);
    highOsc.start(t);
    highOsc.stop(t + 0.45);
  }

  public playSupernovaPush() {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(680, t + 0.12);

    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.15);
  }

  public playAestheticTransition() {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;

    // 1. Sub-bass dimensional dive
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(220, t);
    subOsc.frequency.exponentialRampToValueAtTime(38, t + 0.7);
    subGain.gain.setValueAtTime(0.5, t);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
    subOsc.connect(subGain);
    subGain.connect(this.masterGain);
    subOsc.start(t);
    subOsc.stop(t + 0.75);

    // 2. Rising resonant sweeping synth filter
    const sweepOsc = this.ctx.createOscillator();
    const sweepFilter = this.ctx.createBiquadFilter();
    const sweepGain = this.ctx.createGain();

    sweepOsc.type = 'sawtooth';
    sweepOsc.frequency.setValueAtTime(110, t);
    sweepOsc.frequency.exponentialRampToValueAtTime(440, t + 0.6);

    sweepFilter.type = 'bandpass';
    sweepFilter.frequency.setValueAtTime(280, t);
    sweepFilter.frequency.exponentialRampToValueAtTime(1800, t + 0.65);
    sweepFilter.Q.setValueAtTime(4.0, t);

    sweepGain.gain.setValueAtTime(0.01, t);
    sweepGain.gain.linearRampToValueAtTime(0.35, t + 0.15);
    sweepGain.gain.exponentialRampToValueAtTime(0.001, t + 0.7);

    sweepOsc.connect(sweepFilter);
    sweepFilter.connect(sweepGain);
    sweepGain.connect(this.masterGain);
    sweepOsc.start(t);
    sweepOsc.stop(t + 0.7);

    // 3. Shimmering chromatic harmonic arpeggio chimes
    const chimeFreqs = [523.25, 659.25, 783.99, 1046.5, 1318.51]; // C Major 9 high sparkle
    chimeFreqs.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const chimeOsc = this.ctx.createOscillator();
      const chimeGain = this.ctx.createGain();
      const startOffset = 0.06 * i;

      chimeOsc.type = 'triangle';
      chimeOsc.frequency.setValueAtTime(freq, t + startOffset);
      chimeOsc.frequency.exponentialRampToValueAtTime(freq * 1.05, t + startOffset + 0.4);

      chimeGain.gain.setValueAtTime(0.01, t + startOffset);
      chimeGain.gain.linearRampToValueAtTime(0.18, t + startOffset + 0.03);
      chimeGain.gain.exponentialRampToValueAtTime(0.001, t + startOffset + 0.45);

      chimeOsc.connect(chimeGain);
      chimeGain.connect(this.masterGain);
      chimeOsc.start(t + startOffset);
      chimeOsc.stop(t + startOffset + 0.45);
    });
  }

  public playSpectatorToggle(isSpectator: boolean) {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    if (isSpectator) {
      // Ascending futuristic HUD engage chime
      osc.frequency.setValueAtTime(440, t);
      osc.frequency.exponentialRampToValueAtTime(880, t + 0.08);
      osc.frequency.exponentialRampToValueAtTime(1320, t + 0.16);
    } else {
      // Descending armed weapon re-engage chime
      osc.frequency.setValueAtTime(1200, t);
      osc.frequency.exponentialRampToValueAtTime(700, t + 0.08);
      osc.frequency.exponentialRampToValueAtTime(400, t + 0.16);
    }

    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.2);
  }

  public playClick() {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(600, t);
    osc.frequency.exponentialRampToValueAtTime(1200, t + 0.04);

    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.05);
  }

  public playSpectatorSnap() {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, t);
    osc.frequency.exponentialRampToValueAtTime(1600, t + 0.06);

    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.08);
  }

  public playChaosEventStart() {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;

    // 1. Dual Siren alarm glide
    [660, 880].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';

      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.linearRampToValueAtTime(freq * 1.5, t + 0.18);
      osc.frequency.linearRampToValueAtTime(freq * 0.8, t + 0.38);
      osc.frequency.linearRampToValueAtTime(freq * 1.8, t + 0.6);

      gain.gain.setValueAtTime(0.01, t);
      gain.gain.linearRampToValueAtTime(0.3, t + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.7);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.7);
    });

    // 2. Heavy Sub-bass boom
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(160, t);
    subOsc.frequency.exponentialRampToValueAtTime(32, t + 0.85);

    subGain.gain.setValueAtTime(0.55, t);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);

    subOsc.connect(subGain);
    subGain.connect(this.masterGain);
    subOsc.start(t);
    subOsc.stop(t + 0.9);

    // 3. Cyber Quantum Warp Riser
    const sweepOsc = this.ctx.createOscillator();
    const sweepGain = this.ctx.createGain();
    sweepOsc.type = 'square';
    sweepOsc.frequency.setValueAtTime(220, t + 0.1);
    sweepOsc.frequency.exponentialRampToValueAtTime(1760, t + 0.65);

    sweepGain.gain.setValueAtTime(0.01, t + 0.1);
    sweepGain.gain.linearRampToValueAtTime(0.2, t + 0.3);
    sweepGain.gain.exponentialRampToValueAtTime(0.001, t + 0.7);

    sweepOsc.connect(sweepGain);
    sweepGain.connect(this.masterGain);
    sweepOsc.start(t + 0.1);
    sweepOsc.stop(t + 0.7);
  }

  public playChaosObstacleBounce() {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;

    // Metallic crystal ring
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';

    const baseFreq = 587.33; // D5
    osc1.frequency.setValueAtTime(baseFreq, t);
    osc1.frequency.exponentialRampToValueAtTime(baseFreq * 2.2, t + 0.12);

    osc2.frequency.setValueAtTime(baseFreq * 1.414, t); // Tritone metallic overtone
    osc2.frequency.exponentialRampToValueAtTime(baseFreq * 0.8, t + 0.14);

    gain.gain.setValueAtTime(0.35, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + 0.19);
    osc2.stop(t + 0.19);
  }

  public playChaosEventEnd() {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    [440, 554.37, 659.25].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + idx * 0.04);
      gain.gain.setValueAtTime(0.15, t + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t + idx * 0.04);
      osc.stop(t + 0.45);
    });
  }

  public playChatSound() {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(580, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.08);

    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.14);
  }

  public playGhostChatSound() {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    // Ethereal spectral chime with shimmer
    const freqs = [659.25, 830.61, 987.77, 1318.51]; // E5, G#5, B5, E6
    freqs.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq - 15, t + idx * 0.05);
      osc.frequency.exponentialRampToValueAtTime(freq + 10, t + idx * 0.05 + 0.35);

      gain.gain.setValueAtTime(0.08, t + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.05 + 0.55);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t + idx * 0.05);
      osc.stop(t + idx * 0.05 + 0.6);
    });
  }

  public playPenaltySound() {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;

    // Dissonant descending alarm tones
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'square';

    osc1.frequency.setValueAtTime(360, t);
    osc1.frequency.exponentialRampToValueAtTime(110, t + 0.45);

    osc2.frequency.setValueAtTime(345, t);
    osc2.frequency.exponentialRampToValueAtTime(105, t + 0.45);

    gain.gain.setValueAtTime(0.28, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + 0.5);
    osc2.stop(t + 0.5);
  }

  public startMusic() {
    if (this.musicInterval) return;
    this.initContext();

    const bassNotes = [110, 110, 130.81, 146.83, 110, 98, 123.47, 130.81]; // Cyber bass sequence
    this.musicInterval = window.setInterval(() => {
      if (this.musicMuted || !this.ctx || !this.musicGain) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      const freq = bassNotes[this.musicStep % bassNotes.length];
      this.musicStep++;

      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.85, t + 0.16);

      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

      // Low pass filter
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(500, t);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);

      osc.start(t);
      osc.stop(t + 0.2);
    }, 220);
  }

  public stopMusic() {
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }
}

export const sound = new SoundEngine();
