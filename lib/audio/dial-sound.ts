"use client";

/**
 * Synthesizes subtle, crisp mechanical dial detent clicks via Web Audio API
 * (inspired by Leica aperture rings & Apple Watch Digital Crown).
 * Zero external audio files required; respects browser autoplay policy.
 */

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

/**
 * Plays a refined mechanical tick sound.
 * @param accent - true for major phase transitions (slightly fuller detent)
 */
export function playDialTick(accent = false): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // 1. Short filtered click oscillator
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = "triangle";
  const baseFreq = accent ? 1450 : 2100;
  osc.frequency.setValueAtTime(baseFreq, now);
  osc.frequency.exponentialRampToValueAtTime(accent ? 420 : 680, now + 0.018);

  filter.type = "bandpass";
  filter.frequency.setValueAtTime(accent ? 1300 : 1900, now);
  filter.Q.setValueAtTime(2.2, now);

  const peakGain = accent ? 0.14 : 0.085;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.0015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + (accent ? 0.032 : 0.02));

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.036);

  // 2. Tiny tactile micro-transient noise burst
  const bufferSize = Math.floor(ctx.sampleRate * 0.008);
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const output = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i += 1) {
    output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
  }

  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer;

  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = "highpass";
  noiseFilter.frequency.setValueAtTime(2800, now);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(accent ? 0.07 : 0.04, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.01);

  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(ctx.destination);

  noise.start(now);
  noise.stop(now + 0.012);
}
