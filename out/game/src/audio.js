// Every sound in The Tide-Clock Room is synthesised with WebAudio:
// rain on the window, a ticking pendulum, brass clicks, dial ratchets,
// keypad beeps, the clock's chime and the final bolt. No audio files.
let ctx = null;
let master = null;
let muted = false;
let rainNodes = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startRain();
  } catch { ctx = null; }
  return ctx;
}
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', vol = 0.2, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}
function noise(dur, vol = 0.15, freq = 1800, when = 0, q = 0.8) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = q;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(t0);
}
function startRain() {
  if (!ctx || rainNodes) return;
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.72 + white * 0.28;
    data[i] = last * 0.55;
  }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 900;
  const gain = ctx.createGain(); gain.gain.value = 0.045;
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start();
  rainNodes = { src, gain };
}

export const sfx = {
  click() { noise(0.05, 0.12, 2600); tone(660, 0.06, 'triangle', 0.06); },
  hover() { tone(880, 0.04, 'sine', 0.025); },
  pickup() { tone(523, 0.12, 'triangle', 0.14); tone(784, 0.16, 'triangle', 0.14, 0.09); tone(1046, 0.2, 'sine', 0.1, 0.18); },
  paper() { noise(0.22, 0.1, 3200, 0, 0.5); },
  dialTurn() { noise(0.045, 0.16, 1500, 0, 2.2); tone(220, 0.05, 'square', 0.03); },
  keypadBeep(digit) { tone(620 + digit * 45, 0.11, 'sine', 0.13); },
  denied() { tone(196, 0.22, 'sawtooth', 0.08); tone(185, 0.3, 'sawtooth', 0.08, 0.16); },
  unlock() {
    noise(0.08, 0.2, 900, 0, 1.4);
    tone(392, 0.16, 'triangle', 0.15, 0.05);
    tone(587, 0.22, 'triangle', 0.15, 0.16);
    tone(880, 0.34, 'sine', 0.12, 0.28);
  },
  creak() { tone(110, 0.5, 'sawtooth', 0.045, 0, 74); noise(0.45, 0.05, 500, 0, 3); },
  bolt() { noise(0.14, 0.26, 420, 0, 1.1); tone(98, 0.35, 'triangle', 0.2, 0.02); },
  chime() {
    [659, 523, 587, 784].forEach((f, i) => {
      tone(f, 1.15, 'sine', 0.16, i * 0.34);
      tone(f * 2.76, 0.5, 'sine', 0.035, i * 0.34);
    });
  },
  tick(high) { noise(0.03, 0.05, high ? 2400 : 1900, 0, 4); },
  purr() { for (let i = 0; i < 7; i++) tone(58, 0.11, 'sawtooth', 0.05, i * 0.14); },
  lamp() { noise(0.06, 0.14, 2000); tone(340, 0.08, 'square', 0.04, 0.02); },
  escape() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.7, 'triangle', 0.15, i * 0.16));
    noise(0.8, 0.05, 600, 0.1, 0.6);
  },
};
