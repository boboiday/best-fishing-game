// Lanternfin Lagoon — every sound is synthesised with WebAudio.
// No audio files, no network: oscillators and filtered noise only.

let ctx = null;
let master = null;
let muted = false;
let lastReelClick = 0;

function ensureContext() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
  } catch (err) {
    ctx = null;
  }
  return ctx;
}

export function setMuted(value) {
  muted = Boolean(value);
  if (master && ctx) {
    master.gain.setTargetAtTime(muted ? 0 : 0.5, ctx.currentTime, 0.02);
  }
  return muted;
}

export function isMuted() {
  return muted;
}

function tone({ freq, end, type = "sine", dur = 0.15, gain = 0.2, delay = 0 }) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const env = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (end) osc.frequency.exponentialRampToValueAtTime(Math.max(30, end), t0 + dur);
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ dur = 0.2, gain = 0.18, from = 1200, to = 300, delay = 0 }) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const length = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 0.9;
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(60, to), t0 + dur);
  const env = ac.createGain();
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(env).connect(master);
  src.start(t0);
}

export function playSound(name) {
  if (muted) return;
  switch (name) {
    case "cast":
      noiseBurst({ dur: 0.32, gain: 0.12, from: 500, to: 2400 });
      break;
    case "plop":
      tone({ freq: 420, end: 90, type: "sine", dur: 0.18, gain: 0.28 });
      noiseBurst({ dur: 0.12, gain: 0.08, from: 900, to: 300 });
      break;
    case "nibble":
      tone({ freq: 880, end: 660, type: "triangle", dur: 0.07, gain: 0.08 });
      break;
    case "bite":
      tone({ freq: 1180, type: "square", dur: 0.09, gain: 0.1 });
      tone({ freq: 1560, type: "square", dur: 0.12, gain: 0.1, delay: 0.1 });
      break;
    case "hook":
      tone({ freq: 300, end: 720, type: "triangle", dur: 0.14, gain: 0.2 });
      noiseBurst({ dur: 0.18, gain: 0.14, from: 1600, to: 500 });
      break;
    case "splash":
      noiseBurst({ dur: 0.4, gain: 0.22, from: 2000, to: 400 });
      tone({ freq: 220, end: 70, dur: 0.25, gain: 0.12 });
      break;
    case "snap":
      noiseBurst({ dur: 0.08, gain: 0.3, from: 3200, to: 900 });
      tone({ freq: 1400, end: 200, type: "sawtooth", dur: 0.16, gain: 0.12 });
      break;
    case "coin":
      tone({ freq: 1320, type: "triangle", dur: 0.09, gain: 0.14 });
      tone({ freq: 1760, type: "triangle", dur: 0.16, gain: 0.14, delay: 0.07 });
      break;
    case "buy":
      tone({ freq: 880, type: "triangle", dur: 0.1, gain: 0.16 });
      tone({ freq: 1174, type: "triangle", dur: 0.1, gain: 0.16, delay: 0.09 });
      tone({ freq: 1568, type: "triangle", dur: 0.2, gain: 0.16, delay: 0.18 });
      break;
    case "denied":
      tone({ freq: 220, end: 160, type: "square", dur: 0.16, gain: 0.08 });
      break;
    case "success":
      [523, 659, 784, 1046].forEach((f, i) =>
        tone({ freq: f, type: "triangle", dur: 0.22, gain: 0.16, delay: i * 0.1 }),
      );
      break;
    case "rare":
      [784, 988, 1174, 1568, 2093].forEach((f, i) =>
        tone({ freq: f, type: "sine", dur: 0.3, gain: 0.15, delay: i * 0.09 }),
      );
      break;
    default:
      break;
  }
}

// Reel clicks are rate-limited so holding the button ratchets
// instead of buzzing.
export function playReelClick(nowMs) {
  if (muted || nowMs - lastReelClick < 90) return;
  lastReelClick = nowMs;
  tone({ freq: 1900, end: 1200, type: "square", dur: 0.03, gain: 0.045 });
}

export function unlockAudio() {
  ensureContext();
}
