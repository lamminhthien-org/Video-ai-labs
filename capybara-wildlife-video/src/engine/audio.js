/**
 * Procedural Pantanal Wetland Web Audio Engine
 * - Gentle river stream ambience, warm pentatonic pad, bird chirps & water ripples
 * - Exposes MediaStream for browser WebM MediaRecorder export
 */

export class WetlandAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.streamDest = null;
    this.muted = false;
    this.started = false;
    this.sceneIdx = 0;
    this.sfxTimer = null;
  }

  start() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.35;
    this.master.connect(this.ctx.destination);

    this.streamDest = this.ctx.createMediaStreamDestination();
    this.master.connect(this.streamDest);

    // Gentle filtered water/breeze noise
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuf = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuf;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.8;

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.value = 0.14;

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.master);
    noise.start();

    // Warm pentatonic pad
    [196.0, 246.94, 293.66, 392.0].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.value = 0.035;
      osc.connect(g);
      g.connect(this.master);
      osc.start();
    });

    this.started = true;
    this.sfxTimer = setInterval(() => this._playSceneSfx(), 2400);
  }

  setScene(idx) {
    this.sceneIdx = idx;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.35, this.ctx.currentTime, 0.08);
    }
  }

  getAudioStream() {
    return this.streamDest ? this.streamDest.stream : null;
  }

  _playSceneSfx() {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    if (this.sceneIdx === 1) {
      // Water plop
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.12);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.12, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    } else if (this.sceneIdx === 4) {
      // Dusk cricket/chime
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.06, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    } else {
      // Wetland bird chirp
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1600, now);
      osc.frequency.exponentialRampToValueAtTime(2400, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(1850, now + 0.18);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.07, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    }

    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.4);
  }
}
