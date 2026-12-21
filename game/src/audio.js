// The Tide-Clock Room — every sound synthesized live with WebAudio.
// No audio files: rain is filtered noise, locks are little metal strikes,
// the cat purrs on a low oscillator whose gain breathes in and out.

let ctx = null;
let master = null;
let muted = false;
let rainNodes = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 6;
  master.connect(comp);
  comp.connect(ctx.destination);
  startRain();
  return ctx;
}

export function isMuted() { return muted; }

export function toggleMute() {
  muted = !muted;
  if (master && ctx) {
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.linearRampToValueAtTime(muted ? 0 : 0.9, ctx.currentTime + 0.08);
  }
  return muted;
}

// --- small synthesis helpers -------------------------------------------------

function env(gainNode, t0, peak, attack, decay) {
  gainNode.gain.setValueAtTime(0.0001, t0);
  gainNode.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t0 + attack);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
}

function tone({ type = 'sine', from = 440, to = null, dur = 0.2, vol = 0.2, delay = 0 }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), t0 + dur);
  env(g, t0, vol, 0.008, dur);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ dur = 0.15, vol = 0.15, delay = 0, filterType = 'bandpass', freq = 1200, q = 1, sweepTo = null }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = filterType; f.frequency.setValueAtTime(freq, t0); f.Q.value = q;
  if (sweepTo !== null) f.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  const g = ctx.createGain();
  env(g, t0, vol, 0.006, dur);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t0); src.stop(t0 + dur + 0.05);
}

// Metallic strike: a few inharmonic partials decaying at different rates.
function clang(base, vol = 0.16, delay = 0, dur = 0.5) {
  const partials = [1, 2.76, 5.4, 8.9];
  partials.forEach((p, i) => {
    tone({ type: 'sine', from: base * p, dur: dur / (1 + i * 0.9), vol: vol / (1 + i * 1.4), delay });
  });
  noiseBurst({ dur: 0.03, vol: vol * 0.5, delay, freq: base * 6, q: 2 });
}

function startRain() {
  if (!ctx || rainNodes) return;
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.72 + white * 0.28; // soften into patter
    data[i] = last * 1.6;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf; src.loop = true;
  const low = ctx.createBiquadFilter();
  low.type = 'lowpass'; low.frequency.value = 900;
  const g = ctx.createGain();
  g.gain.value = 0.055;
  // Slow swell so the storm breathes instead of sitting flat.
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.018;
  lfo.connect(lfoGain); lfoGain.connect(g.gain);
  src.connect(low); low.connect(g); g.connect(master);
  src.start(); lfo.start();
  rainNodes = { src, g, lfo };
}

// --- the sound palette -------------------------------------------------------

const sounds = {
  click() {
    tone({ type: 'triangle', from: 880, to: 620, dur: 0.05, vol: 0.08 });
    noiseBurst({ dur: 0.02, vol: 0.05, freq: 3200, q: 1 });
  },
  pickup() {
    tone({ type: 'sine', from: 660, to: 990, dur: 0.12, vol: 0.12 });
    tone({ type: 'sine', from: 1320, dur: 0.14, vol: 0.07, delay: 0.07 });
  },
  paper() {
    noiseBurst({ dur: 0.28, vol: 0.1, filterType: 'highpass', freq: 2400, sweepTo: 4200 });
    noiseBurst({ dur: 0.2, vol: 0.06, delay: 0.12, filterType: 'bandpass', freq: 3600, q: 0.7 });
  },
  dialTurn() {
    // A brass wheel clicking over its detents.
    for (let i = 0; i < 3; i++) {
      noiseBurst({ dur: 0.025, vol: 0.09, delay: i * 0.045, freq: 2600 - i * 300, q: 6 });
      tone({ type: 'square', from: 190, to: 140, dur: 0.03, vol: 0.03, delay: i * 0.045 });
    }
  },
  keypadBeep(digit) {
    const n = typeof digit === 'number' ? digit : parseInt(digit, 10) || 0;
    const base = 740 + (n % 10) * 55;
    tone({ type: 'sine', from: base, dur: 0.09, vol: 0.11 });
    tone({ type: 'sine', from: base * 2, dur: 0.06, vol: 0.035 });
  },
  denied() {
    tone({ type: 'sawtooth', from: 196, to: 147, dur: 0.22, vol: 0.09 });
    tone({ type: 'sawtooth', from: 147, to: 110, dur: 0.3, vol: 0.09, delay: 0.16 });
    clang(320, 0.05, 0, 0.25);
  },
  unlock() {
    clang(1240, 0.12, 0, 0.45);
    clang(1860, 0.1, 0.11, 0.5);
    noiseBurst({ dur: 0.06, vol: 0.08, delay: 0.05, freq: 900, q: 1.5 });
    tone({ type: 'triangle', from: 523, to: 784, dur: 0.25, vol: 0.08, delay: 0.14 });
  },
  creak() {
    // Wood complaining: a slow pitch sag with gritty noise on top.
    tone({ type: 'sawtooth', from: 140, to: 82, dur: 0.85, vol: 0.045 });
    tone({ type: 'sawtooth', from: 212, to: 126, dur: 0.8, vol: 0.028, delay: 0.05 });
    noiseBurst({ dur: 0.8, vol: 0.035, filterType: 'bandpass', freq: 700, q: 4, sweepTo: 340 });
  },
  bolt() {
    noiseBurst({ dur: 0.18, vol: 0.12, filterType: 'bandpass', freq: 480, q: 1.2, sweepTo: 220 });
    clang(540, 0.18, 0.16, 0.7);
    clang(810, 0.1, 0.2, 0.55);
  },
  chime() {
    [880, 1108, 1318, 1760].forEach((f, i) => {
      tone({ type: 'sine', from: f, dur: 1.1, vol: 0.09, delay: i * 0.13 });
      tone({ type: 'sine', from: f * 2.99, dur: 0.4, vol: 0.02, delay: i * 0.13 });
    });
  },
  tick() {
    noiseBurst({ dur: 0.02, vol: 0.06, freq: 4200, q: 8 });
    tone({ type: 'square', from: 1500, dur: 0.018, vol: 0.02 });
  },
  purr() {
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine'; osc.frequency.value = 52;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.25);
    // Amplitude flutter ~23 Hz is what makes it read as a purr, not a hum.
    const flutter = ctx.createOscillator();
    flutter.frequency.value = 23;
    const flutterGain = ctx.createGain();
    flutterGain.gain.value = 0.09;
    flutter.connect(flutterGain); flutterGain.connect(g.gain);
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass'; low.frequency.value = 320;
    osc.connect(low); low.connect(g); g.connect(master);
    osc.start(t0); flutter.start(t0);
    g.gain.setValueAtTime(0.16, t0 + 1.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.1);
    osc.stop(t0 + 2.2); flutter.stop(t0 + 2.2);
    // A soft little chirrup at the end, because he noticed you.
    tone({ type: 'sine', from: 620, to: 880, dur: 0.16, vol: 0.05, delay: 1.85 });
  },
  lamp(on) {
    if (on) {
      noiseBurst({ dur: 0.12, vol: 0.07, filterType: 'highpass', freq: 3000 });
      tone({ type: 'sine', from: 440, to: 660, dur: 0.2, vol: 0.06, delay: 0.05 });
    } else {
      noiseBurst({ dur: 0.3, vol: 0.06, filterType: 'bandpass', freq: 1400, q: 0.8, sweepTo: 500 });
      tone({ type: 'sine', from: 520, to: 260, dur: 0.3, vol: 0.05 });
    }
  },
  escape() {
    sounds.creak();
    sounds.bolt();
    [392, 523, 659, 784, 1046].forEach((f, i) => {
      tone({ type: 'triangle', from: f, dur: 1.4, vol: 0.1, delay: 0.35 + i * 0.17 });
      tone({ type: 'sine', from: f * 2, dur: 0.8, vol: 0.035, delay: 0.35 + i * 0.17 });
    });
    // Gulls outside, far away, greeting the dawn.
    [0.9, 1.35].forEach((d, i) => {
      tone({ type: 'sine', from: 1500 - i * 180, to: 1050 - i * 120, dur: 0.32, vol: 0.03, delay: d });
    });
  },
};

export function sfx(name, arg) {
  if (!ctx || muted) return;
  const fn = sounds[name];
  if (fn) {
    try { fn(arg); } catch (e) { /* audio must never break the game */ }
  }
}
