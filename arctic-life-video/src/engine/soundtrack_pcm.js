/**
 * Deterministic Stereo PCM Soundtrack Generator (44.1kHz 16-bit WAV)
 * Synthesizes a rich, scene-synchronized Arctic documentary soundtrack + illustrative SFX
 * for CLI WebM export (muxed with VP9 video via FFmpeg into Opus audio).
 */

export function generateArcticSoundtrackWav(durationSec = 60, sceneDuration = 12, sampleRate = 44100) {
  const numSamples = Math.floor(durationSec * sampleRate);
  const left = new Float32Array(numSamples);
  const right = new Float32Array(numSamples);

  // Deterministic PRNG for noise & snow/ice textures
  let seed = 133742;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 4294967296) * 2 - 1;
  };

  // Helper to add a stereo tone with ADSR envelope
  function addTone(tStart, dur, f0, f1, amp, pan = 0, type = 'sine') {
    const s0 = Math.max(0, Math.floor(tStart * sampleRate));
    const s1 = Math.min(numSamples, Math.floor((tStart + dur) * sampleRate));
    const gL = amp * Math.cos((pan + 1) * Math.PI * 0.25);
    const gR = amp * Math.sin((pan + 1) * Math.PI * 0.25);
    let phase = 0;
    for (let i = s0; i < s1; i++) {
      const u = (i - s0) / Math.max(1, s1 - s0);
      const env = Math.sin(Math.min(1, u * 6) * Math.PI * 0.5) * Math.pow(1 - u, 1.35);
      const freq = f0 + (f1 - f0) * u;
      phase += (2 * Math.PI * freq) / sampleRate;
      let v = 0;
      if (type === 'sine') v = Math.sin(phase);
      else if (type === 'tri') v = (2 / Math.PI) * Math.asin(Math.sin(phase));
      else if (type === 'warm') v = Math.sin(phase) * 0.72 + Math.sin(phase * 2) * 0.2 + Math.sin(phase * 3) * 0.08;
      else if (type === 'growl') v = Math.tanh(Math.sin(phase) * 2.2 + Math.sin(phase * 1.5) * 0.9) * 0.6;
      left[i] += v * env * gL;
      right[i] += v * env * gR;
    }
  }

  // Helper to add filtered noise burst (wind gusts, snow crunch, splashes, ice cracks)
  function addNoiseBurst(tStart, dur, amp, smooth = 0.08, pan = 0) {
    const s0 = Math.max(0, Math.floor(tStart * sampleRate));
    const s1 = Math.min(numSamples, Math.floor((tStart + dur) * sampleRate));
    const gL = amp * Math.cos((pan + 1) * Math.PI * 0.25);
    const gR = amp * Math.sin((pan + 1) * Math.PI * 0.25);
    let lp = 0;
    for (let i = s0; i < s1; i++) {
      const u = (i - s0) / Math.max(1, s1 - s0);
      const env = Math.sin(u * Math.PI);
      lp = lp + smooth * (rand() - lp);
      left[i] += lp * env * gL;
      right[i] += lp * env * gR;
    }
  }

  // 1. Continuous ambient bed: polar wind + warm evolving cinematic pad
  let windL = 0;
  let windR = 0;
  const chordRoots = [130.81, 146.83, 110.0, 123.47, 130.81]; // C3, D3, A2, B2, C3
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const sceneIdx = Math.min(4, Math.floor(t / sceneDuration));
    const localT = t - sceneIdx * sceneDuration;

    // Wind / water texture tailored per scene
    const windSmooth = sceneIdx === 2 ? 0.015 : sceneIdx === 1 ? 0.065 : 0.035;
    const windAmp = sceneIdx === 1 ? 0.16 : sceneIdx === 3 ? 0.14 : 0.10;
    const gust = 0.65 + 0.35 * Math.sin(t * 0.7 + sceneIdx);
    windL += windSmooth * (rand() - windL);
    windR += windSmooth * (rand() - windR);

    // Ethereal pad chord
    const root = chordRoots[sceneIdx];
    const pad =
      Math.sin(2 * Math.PI * root * t) * 0.055 +
      Math.sin(2 * Math.PI * root * 1.5 * t) * 0.038 +
      Math.sin(2 * Math.PI * root * 2.0 * t + Math.sin(t * 0.5)) * 0.025 +
      Math.sin(2 * Math.PI * root * 2.25 * t) * 0.018;

    // Gentle scene fade-in/out on pad
    const fadeIn = Math.min(1, localT / 0.8);
    const fadeOut = Math.min(1, (sceneDuration - localT) / 0.8);
    const env = Math.max(0.25, Math.min(fadeIn, fadeOut));

    left[i] += windL * windAmp * gust + pad * env;
    right[i] += windR * windAmp * gust + pad * env;
  }

  // 2. Scene-specific illustrative SFX & musical motifs
  // --- Scene 1 (0–12s): Polar Bears at Dawn ---
  // Dawn rising chime motif
  [523.25, 659.25, 783.99, 1046.5].forEach((f, k) => {
    addTone(0.6 + k * 0.45, 1.8, f, f, 0.08, -0.3 + k * 0.2, 'warm');
  });
  // Polar bear soft snow footsteps + warm low rumble
  for (let s = 2.0; s < 10.5; s += 1.6) {
    addNoiseBurst(s, 0.22, 0.18, 0.22, -0.2);
  }
  addTone(3.8, 1.1, 88, 66, 0.14, -0.15, 'growl');
  addTone(7.6, 0.9, 95, 72, 0.12, 0.1, 'growl');

  // --- Scene 2 (12–24s): Arctic Fox & Snowy Owl in Snow ---
  // Transition whoosh + crystal chime
  addNoiseBurst(11.8, 0.7, 0.20, 0.12, 0);
  addTone(12.1, 1.2, 587.33, 880, 0.08, 0.2, 'warm');
  // Quick fox trotting snow crunches
  for (let s = 13.0; s < 22.8; s += 0.65) {
    addNoiseBurst(s, 0.12, 0.14, 0.30, Math.sin(s) * 0.4);
  }
  // Playful Arctic fox yips
  addTone(15.2, 0.18, 720, 1180, 0.09, -0.25, 'tri');
  addTone(15.45, 0.16, 820, 1260, 0.08, -0.2, 'tri');
  // Snowy owl gentle hoot ("hoo-hooo")
  addTone(18.0, 0.38, 430, 390, 0.12, 0.35, 'sine');
  addTone(18.5, 0.65, 395, 355, 0.11, 0.35, 'sine');
  addTone(21.2, 0.45, 420, 380, 0.10, -0.3, 'sine');

  // --- Scene 3 (24–36s): Underwater Narwhal & Seal ---
  // Dive splash transition
  addNoiseBurst(23.9, 0.9, 0.26, 0.09, 0);
  // Rising underwater bubble pops
  for (let b = 25.0; b < 35.0; b += 0.95) {
    const fBase = 280 + ((b * 137) % 240);
    addTone(b, 0.14, fBase, fBase * 2.4, 0.09, Math.sin(b * 2.3) * 0.5, 'sine');
  }
  // Narwhal echolocation sonar clicks & melodic whale song
  addTone(26.5, 1.4, 980, 740, 0.09, -0.3, 'warm');
  addTone(29.8, 1.8, 620, 920, 0.10, 0.25, 'warm');
  addTone(32.5, 1.3, 1120, 860, 0.08, 0.0, 'warm');

  // --- Scene 4 (36–48s): Icebergs & Walrus Colony ---
  // Surface breach wave swell
  addNoiseBurst(35.9, 1.2, 0.24, 0.05, 0);
  for (let w = 37.5; w < 47.0; w += 2.6) {
    addNoiseBurst(w, 1.5, 0.18, 0.04, Math.sin(w) * 0.3);
  }
  // Deep walrus bellows/grunts
  addTone(38.2, 0.75, 125, 82, 0.16, 0.2, 'growl');
  addTone(39.1, 0.55, 112, 74, 0.14, 0.25, 'growl');
  addTone(42.8, 0.85, 130, 86, 0.15, -0.15, 'growl');
  // Glacier ice creak
  addTone(44.8, 0.6, 260, 145, 0.08, -0.4, 'tri');

  // --- Scene 5 (48–60s): Aurora Borealis Finale ---
  addNoiseBurst(47.8, 0.8, 0.16, 0.08, 0);
  // Shimmering aurora pentatonic bell arpeggio
  const auroraNotes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5, 1567.98];
  for (let k = 0; k < 18; k++) {
    const tNote = 48.6 + k * 0.58;
    if (tNote < durationSec - 0.8) {
      const freq = auroraNotes[(k * 3 + 1) % auroraNotes.length];
      addTone(tNote, 1.6, freq, freq * 1.003, 0.075, Math.sin(k * 1.1) * 0.6, 'warm');
    }
  }
  // Warm finale chord swell
  [261.63, 329.63, 392.0, 523.25].forEach((f, idx) => {
    addTone(55.5, 4.2, f, f, 0.065, -0.3 + idx * 0.2, 'warm');
  });

  // Soft master limiter & fade-in/out at video edges
  const fadeSamples = Math.floor(sampleRate * 0.6);
  for (let i = 0; i < numSamples; i++) {
    let env = 1;
    if (i < fadeSamples) env = i / fadeSamples;
    else if (i > numSamples - fadeSamples) env = (numSamples - i) / fadeSamples;
    left[i] = Math.tanh(left[i] * 1.15) * env * 0.92;
    right[i] = Math.tanh(right[i] * 1.15) * env * 0.92;
  }

  // Encode 16-bit PCM WAV buffer
  const numChannels = 2;
  const bitsPerSample = 16;
  const dataSize = numSamples * numChannels * (bitsPerSample / 8);
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * numChannels * (bitsPerSample / 8), 28);
  buffer.writeUInt16LE(numChannels * (bitsPerSample / 8), 32);
  buffer.writeUInt16LE(bitsPerSample, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buffer.writeInt16LE(Math.round(l * 32767), offset);
    buffer.writeInt16LE(Math.round(r * 32767), offset + 2);
    offset += 4;
  }

  return buffer;
}
