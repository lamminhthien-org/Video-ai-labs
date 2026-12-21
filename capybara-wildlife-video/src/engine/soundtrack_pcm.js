/**
 * Deterministic PCM WAV soundtrack generator for Capybara in the Wild (Pantanal Wetlands)
 * Used by scripts/export-webm.mjs to mux lush ambient audio + SFX into the headless WebM export.
 */

export function generateWetlandSoundtrackWav(durationSec = 60, sceneDuration = 12, sampleRate = 44100) {
  const numSamples = Math.floor(durationSec * sampleRate);
  const numChannels = 2;
  const bytesPerSample = 2;
  const dataSize = numSamples * numChannels * bytesPerSample;
  const buffer = Buffer.alloc(44 + dataSize);

  // WAV header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * numChannels * bytesPerSample, 28);
  buffer.writeUInt16LE(numChannels * bytesPerSample, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  // Warm G-major pentatonic chords per scene
  const sceneChords = [
    [196.0, 246.94, 293.66, 392.0], // Dawn: G major
    [220.0, 261.63, 329.63, 392.0], // River: Am7
    [164.81, 246.94, 293.66, 369.99], // Bird friends: Em9
    [174.61, 220.0, 261.63, 329.63], // Shared sanctuary: Fmaj7
    [196.0, 246.94, 293.66, 440.0], // Dusk fireflies: G6/9
  ];

  let lpL = 0;
  let lpR = 0;
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const sceneIdx = Math.min(4, Math.floor(t / sceneDuration));
    const localT = t - sceneIdx * sceneDuration;
    const chord = sceneChords[sceneIdx];

    // Gentle filtered river stream / breeze
    const whiteL = rand();
    const whiteR = rand();
    const cutoff = sceneIdx === 1 ? 0.08 : 0.045;
    lpL += (whiteL - lpL) * cutoff;
    lpR += (whiteR - lpR) * cutoff;
    const riverMod = 0.75 + 0.25 * Math.sin(t * 0.7);
    let L = lpL * 0.22 * riverMod;
    let R = lpR * 0.22 * riverMod;

    // Warm harmonic pad
    const padEnv = Math.min(1, localT / 1.2) * Math.min(1, (sceneDuration - localT) / 1.2);
    for (let c = 0; c < chord.length; c++) {
      const f = chord[c];
      const swell = 0.65 + 0.35 * Math.sin(t * (0.4 + c * 0.13) + c);
      const wave = Math.sin(2 * Math.PI * f * t) * 0.055 * swell * padEnv;
      L += wave * (c % 2 === 0 ? 1.0 : 0.75);
      R += wave * (c % 2 === 1 ? 1.0 : 0.75);
    }

    // Gentle kalimba / harp arpeggio notes
    const beat = Math.floor(t * 2);
    const beatT = t * 2 - beat;
    const noteFreq = chord[beat % chord.length] * 2;
    const pluckEnv = Math.exp(-beatT * 6.5);
    const pluck = Math.sin(2 * Math.PI * noteFreq * t) * 0.055 * pluckEnv;
    L += pluck * 0.9;
    R += pluck * 0.85;

    // Periodic bird chirp in scenes 0, 2, 3
    if (sceneIdx === 0 || sceneIdx === 2 || sceneIdx === 3) {
      const chirpCycle = localT % 3.2;
      if (chirpCycle > 0.5 && chirpCycle < 0.68) {
        const ct = (chirpCycle - 0.5) / 0.18;
        const cf = 1750 + Math.sin(ct * Math.PI) * 650;
        const cEnv = Math.sin(ct * Math.PI) * 0.04;
        const cWave = Math.sin(2 * Math.PI * cf * t) * cEnv;
        L += cWave * 0.6;
        R += cWave * 1.0;
      }
    }

    // Master fade in/out
    const masterFade = Math.min(1, t / 1.0) * Math.min(1, (durationSec - t) / 1.2);
    const sL = Math.max(-0.95, Math.min(0.95, L * masterFade));
    const sR = Math.max(-0.95, Math.min(0.95, R * masterFade));

    const offset = 44 + i * 4;
    buffer.writeInt16LE(Math.round(sL * 32767), offset);
    buffer.writeInt16LE(Math.round(sR * 32767), offset + 2);
  }

  return buffer;
}
