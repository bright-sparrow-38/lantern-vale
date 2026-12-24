// Lantern Vale — synthesized sound. No audio files: every note is WebAudio.

let ctx = null;
let master = null;

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
  } catch { ctx = null; }
}

function tone(freq, dur, type = 'sine', vol = 0.5, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, vol = 0.3, freq = 900, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

// Pentatonic plucks, like a small guqin in a paper lantern.
const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export const sfx = {
  swing() { noise(0.14, 0.22, 1600); },
  hit() { tone(180, 0.12, 'square', 0.25, 90); noise(0.08, 0.2, 700); },
  hurt() { tone(300, 0.2, 'sawtooth', 0.22, 150); },
  gather() { tone(SCALE[2], 0.18, 'triangle', 0.4); tone(SCALE[4], 0.24, 'triangle', 0.35, null, 0.07); },
  light() {
    tone(SCALE[0], 0.5, 'sine', 0.4);
    tone(SCALE[2], 0.5, 'sine', 0.35, null, 0.1);
    tone(SCALE[4], 0.8, 'sine', 0.4, null, 0.2);
    noise(0.3, 0.06, 3200, 0.05);
  },
  quest() {
    [0, 2, 4, 5].forEach((n, i) => tone(SCALE[n], 0.45, 'triangle', 0.42, null, i * 0.11));
  },
  craft() { tone(740, 0.15, 'triangle', 0.35); tone(1108, 0.3, 'triangle', 0.3, null, 0.09); },
  talk() { tone(SCALE[1], 0.12, 'sine', 0.3); tone(SCALE[3], 0.16, 'sine', 0.28, null, 0.08); },
  mount() { tone(392, 0.25, 'triangle', 0.35, 587); noise(0.2, 0.1, 500); },
  discover() { tone(SCALE[5], 0.4, 'sine', 0.35); tone(SCALE[4], 0.5, 'sine', 0.3, null, 0.12); },
  step() { noise(0.05, 0.05, 420); },
  deny() { tone(220, 0.16, 'square', 0.16, 196); },
};
