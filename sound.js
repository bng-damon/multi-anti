/* =========================================================
   sound.js — Cute Web Audio API Sound Effects Synthesizer
   Zero external audio dependencies, instant response!
   ========================================================= */

class SoundFX {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  _ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.tap(660);
    }
    return this.enabled;
  }

  _playTone(freq, duration, type = 'sine', volume = 0.16, startDelay = 0, slideTo = null) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + startDelay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _playNoise(duration, volume = 0.18, startDelay = 0, filterFreq = 900) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + startDelay;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration + 0.02);
  }

  tap(freq = 540) {
    this._playTone(freq, 0.065, 'triangle', 0.13, 0, freq * 1.15);
  }

  del() {
    this._playTone(360, 0.075, 'triangle', 0.12, 0, 240);
  }

  lockAnswer() {
    this._playTone(587.33, 0.09, 'sine', 0.15, 0);
    this._playTone(880, 0.14, 'sine', 0.16, 0.07);
  }

  wrong() {
    this._playTone(230, 0.16, 'sawtooth', 0.13, 0, 170);
    this._playTone(175, 0.22, 'sawtooth', 0.13, 0.13, 120);
  }

  countdownTick(sec) {
    const freq = sec === 1 ? 980 : 720;
    this._playTone(freq, 0.09, 'square', 0.08, 0);
  }

  cannonFire(isPowerUp = false) {
    if (isPowerUp) {
      // Dramatic thunder + laser whoosh
      this._playNoise(0.36, 0.3, 0, 1800);
      this._playTone(180, 0.32, 'sawtooth', 0.22, 0, 52);
      this._playTone(760, 0.28, 'triangle', 0.16, 0.04, 240);
    } else {
      // Punchy cute cannon boom
      this._playNoise(0.22, 0.22, 0, 1100);
      this._playTone(150, 0.2, 'sine', 0.24, 0, 48);
    }
  }

  shieldBlock() {
    // Crystalline bounce ding
    this._playTone(987.77, 0.15, 'sine', 0.16, 0, 1318.5);
    this._playTone(1318.5, 0.22, 'triangle', 0.14, 0.07, 1568);
  }

  shieldShatter() {
    this._playNoise(0.26, 0.22, 0, 3200);
    this._playTone(1400, 0.12, 'square', 0.1, 0, 420);
    this._playTone(960, 0.18, 'triangle', 0.12, 0.06, 260);
  }

  blockHit(isDouble = false) {
    this._playNoise(0.28, 0.26, 0, 900);
    this._playTone(135, 0.22, 'sawtooth', 0.2, 0, 44);
    if (isDouble) {
      this._playNoise(0.32, 0.28, 0.14, 1200);
      this._playTone(110, 0.26, 'sawtooth', 0.22, 0.14, 36);
    }
  }

  powerUpFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this._playTone(n, 0.16, 'triangle', 0.18, i * 0.055);
      this._playTone(n * 1.5, 0.14, 'sine', 0.09, i * 0.055 + 0.02);
    });
  }

  timerUrgent() {
    this._playTone(880, 0.06, 'sine', 0.09, 0);
  }

  victory() {
    const melody = [
      { f: 523.25, d: 0.14, t: 0.0 },
      { f: 659.25, d: 0.14, t: 0.12 },
      { f: 783.99, d: 0.14, t: 0.24 },
      { f: 1046.5, d: 0.32, t: 0.38 },
      { f: 783.99, d: 0.14, t: 0.58 },
      { f: 1046.5, d: 0.45, t: 0.72 },
    ];
    melody.forEach((note) => {
      this._playTone(note.f, note.d, 'triangle', 0.2, note.t);
      this._playTone(note.f / 2, note.d, 'sine', 0.12, note.t);
    });
  }
}

window.soundFX = new SoundFX();
