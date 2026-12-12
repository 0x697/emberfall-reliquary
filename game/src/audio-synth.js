// WebAudio synth: no audio files. Short oscillator envelopes for card
// plays, hits, coins and stingers, plus a quiet two-oscillator drone
// under combat. Everything is created lazily on the first user gesture.

let ctx = null;
let master = null;
let muted = false;
let droneNodes = null;

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
  if (!ensureContext() || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain = 0.12, filterFreq = 900, delay = 0) {
  if (!ensureContext() || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const env = ctx.createGain();
  env.gain.value = gain;
  src.connect(filter).connect(env).connect(master);
  src.start(t0);
}

export const sfx = {
  cardPlay() { noiseBurst(0.09, 0.1, 2400); tone(520, 0.12, 'triangle', 0.08, 760); },
  cardSelect() { tone(660, 0.07, 'triangle', 0.05, 880); },
  hit() { noiseBurst(0.14, 0.18, 700); tone(150, 0.16, 'sawtooth', 0.1, 70); },
  heavyHit() { noiseBurst(0.24, 0.24, 480); tone(96, 0.3, 'sawtooth', 0.16, 44); },
  block() { tone(320, 0.14, 'square', 0.05, 240); noiseBurst(0.06, 0.05, 3200); },
  poison() { tone(880, 0.22, 'sine', 0.07, 440); tone(1174, 0.18, 'sine', 0.04, 587, 0.06); },
  burn() { noiseBurst(0.3, 0.1, 1600); tone(220, 0.26, 'sawtooth', 0.05, 330); },
  coin() { tone(1318, 0.1, 'square', 0.05); tone(1760, 0.16, 'square', 0.05, null, 0.07); },
  potion() { tone(440, 0.16, 'sine', 0.09, 880); noiseBurst(0.12, 0.04, 4000, 0.05); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, 0.24, 'sine', 0.07, null, i * 0.09)); },
  death() { tone(392, 0.5, 'triangle', 0.12, 98); noiseBurst(0.4, 0.1, 500); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.1, null, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.44, 'triangle', 0.1, null, i * 0.17)); },
  bell() { tone(784, 0.9, 'sine', 0.12); tone(1175, 0.7, 'sine', 0.05); tone(1568, 0.5, 'sine', 0.03); },
  error() { tone(196, 0.14, 'square', 0.06, 147); },
  mapStep() { tone(440, 0.1, 'triangle', 0.06, 587); },
};

export function startDrone() {
  if (!ensureContext() || droneNodes) return;
  const gain = ctx.createGain();
  gain.gain.value = 0.035;
  const oscA = ctx.createOscillator();
  const oscB = ctx.createOscillator();
  oscA.type = 'sine'; oscA.frequency.value = 110;
  oscB.type = 'sine'; oscB.frequency.value = 164.8;
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = 0.07;
  lfoGain.gain.value = 0.014;
  lfo.connect(lfoGain).connect(gain.gain);
  oscA.connect(gain); oscB.connect(gain);
  gain.connect(master);
  oscA.start(); oscB.start(); lfo.start();
  droneNodes = { gain, oscA, oscB, lfo };
}

export function stopDrone() {
  if (!droneNodes) return;
  for (const node of [droneNodes.oscA, droneNodes.oscB, droneNodes.lfo]) {
    try { node.stop(); } catch { /* already stopped */ }
  }
  droneNodes = null;
}
