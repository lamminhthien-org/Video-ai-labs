/**
 * Procedural Web Audio API Arctic Soundscape & Illustrative SFX Engine
 * - Scene-aware ambience (polar dawn, tundra wind, underwater ocean, iceberg waves, aurora chimes)
 * - Procedural illustrative SFX (bear growls, snow crunch, fox yips, owl hoots, narwhal sonar,
 *   bubbles, walrus bellows, ice creaks, aurora bells, transition whooshes)
 * - Exposes MediaStream via getAudioStream() for browser MediaRecorder WebM export
 */
export class ArcticAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.streamDest = null;
    this.windFilter = null;
    this.windGain = null;
    this.padGain = null;
    this.muted = false;
    this.started = false;
    this.currentScene = -1;
    this._sfxTimer = null;
  }

  start() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.42;
    this.masterGain.connect(this.ctx.destination);

    // Stream destination for MediaRecorder WebM audio capture
    this.streamDest = this.ctx.createMediaStreamDestination();
    this.masterGain.connect(this.streamDest);

    // 1. Filtered pink noise for Arctic wind / underwater rumble / ocean waves
    const bufferSize = this.ctx.sampleRate * 4;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.025 * white) / 1.025;
      lastOut = data[i];
      data[i] *= 2.6;
    }
    const wind = this.ctx.createBufferSource();
    wind.buffer = noiseBuffer;
    wind.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 340;
    this.windFilter.Q.value = 1.4;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.24;

    wind.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    wind.start();

    // 2. Ethereal Arctic harmonic pad
    this.padGain = this.ctx.createGain();
    this.padGain.gain.value = 0.16;
    this.padGain.connect(this.masterGain);

    const freqs = [130.81, 196.0, 233.08, 293.66, 392.0];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;

      const oscGain = this.ctx.createGain();
      oscGain.gain.value = 0.24 / (idx + 1);

      osc.connect(oscGain);
      oscGain.connect(this.padGain);
      osc.start();
    });

    this.started = true;
    this._startSfxLoop();
    if (this.currentScene >= 0) {
      this._applySceneMix(this.currentScene);
    }
  }

  getAudioStream() {
    if (!this.started) this.start();
    return this.streamDest ? this.streamDest.stream : null;
  }

  setScene(sceneIdx) {
    if (sceneIdx === this.currentScene) return;
    const prev = this.currentScene;
    this.currentScene = sceneIdx;
    if (!this.started || !this.ctx) return;

    this._applySceneMix(sceneIdx);
    if (prev !== -1) {
      this._playTransitionWhoosh();
    }
    this._triggerSceneSfx(sceneIdx);
  }

  _applySceneMix(idx) {
    const now = this.ctx.currentTime;
    // Tailor wind filter & pad volume per scene
    const profiles = [
      { freq: 360, q: 1.4, wind: 0.24, pad: 0.16 }, // 0: Dawn
      { freq: 580, q: 1.1, wind: 0.34, pad: 0.12 }, // 1: Tundra blizzard
      { freq: 140, q: 0.8, wind: 0.30, pad: 0.14 }, // 2: Underwater muffled
      { freq: 260, q: 0.9, wind: 0.32, pad: 0.13 }, // 3: Ocean waves & icebergs
      { freq: 300, q: 1.8, wind: 0.18, pad: 0.24 }, // 4: Aurora finale
    ];
    const p = profiles[idx] || profiles[0];
    this.windFilter.frequency.setTargetAtTime(p.freq, now, 0.4);
    this.windFilter.Q.setTargetAtTime(p.q, now, 0.4);
    this.windGain.gain.setTargetAtTime(p.wind, now, 0.4);
    this.padGain.gain.setTargetAtTime(p.pad, now, 0.4);
  }

  _startSfxLoop() {
    if (this._sfxTimer) clearInterval(this._sfxTimer);
    this._sfxTimer = setInterval(() => {
      if (!this.started || this.muted || !this.ctx || this.ctx.state !== 'running') return;
      if (this.currentScene >= 0) {
        this._triggerSceneSfx(this.currentScene);
      }
    }, 2400);
  }

  _playTransitionWhoosh() {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.45);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.7);
  }

  _triggerSceneSfx(idx) {
    const now = this.ctx.currentTime;
    if (idx === 0) {
      // Polar bear low warm rumble + ice crystal sparkle
      this._playTone(72, 58, 0.7, 'sawtooth', 0.06, 180);
      this._playBell(1046.5, 0.05, 0.9);
    } else if (idx === 1) {
      // Snowy owl soft hoot + fox chirp
      this._playTone(440, 392, 0.45, 'sine', 0.08, 900);
      setTimeout(() => {
        if (this.ctx) this._playTone(392, 349, 0.55, 'sine', 0.07, 800);
      }, 480);
    } else if (idx === 2) {
      // Underwater bubble pop + narwhal sonar ping
      this._playTone(320, 920, 0.14, 'sine', 0.09, 2000);
      setTimeout(() => {
        if (this.ctx) this._playTone(1380, 1220, 0.35, 'sine', 0.07, 2400);
      }, 350);
    } else if (idx === 3) {
      // Walrus deep bellow + ice creak
      this._playTone(115, 78, 0.65, 'triangle', 0.11, 320);
      this._playTone(185, 130, 0.3, 'sawtooth', 0.04, 420);
    } else if (idx === 4) {
      // Shimmering aurora pentatonic chimes
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
      const n1 = notes[Math.floor(Math.random() * notes.length)];
      const n2 = notes[Math.floor(Math.random() * notes.length)];
      this._playBell(n1, 0.08, 1.4);
      setTimeout(() => {
        if (this.ctx) this._playBell(n2, 0.07, 1.5);
      }, 320);
    }
    void now;
  }

  _playTone(fStart, fEnd, dur, type, vol, cutoff) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(fStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), now + dur);
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + dur * 0.18);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  _playBell(freq, vol, dur) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.42, this.ctx.currentTime, 0.15);
    }
  }
}
