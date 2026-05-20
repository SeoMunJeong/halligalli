let ctx = null;

function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Single bright bell strike at a given time
function strike(ac, time, vol = 1) {
  // Inharmonic partials tuned to a small desk bell character
  const partials = [
    { freq: 1318, gain: 0.55, decay: 1.6 },  // E6  — fundamental
    { freq: 2637, gain: 0.30, decay: 1.1 },  // E7  — octave
    { freq: 3951, gain: 0.18, decay: 0.75 }, // ~B7 — 3rd partial
    { freq: 5274, gain: 0.10, decay: 0.50 }, // ~E8 — bright sparkle
    { freq: 7902, gain: 0.05, decay: 0.28 }, // ultra‐bright shimmer
  ];

  partials.forEach(({ freq, gain, decay }) => {
    const osc = ac.createOscillator();
    const env = ac.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    env.gain.setValueAtTime(gain * vol, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + decay);
    osc.connect(env);
    env.connect(ac.destination);
    osc.start(time);
    osc.stop(time + decay);
  });

  // Sharp metallic click transient at the moment of strike
  const click = ac.createOscillator();
  const clickEnv = ac.createGain();
  click.type = 'triangle';
  click.frequency.value = 6000;
  clickEnv.gain.setValueAtTime(0.25 * vol, time);
  clickEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.04);
  click.connect(clickEnv);
  clickEnv.connect(ac.destination);
  click.start(time);
  click.stop(time + 0.04);
}

export function playBell() {
  const ac = getCtx();
  const now = ac.currentTime;
  // Double-ding: main strike + quick light echo → cheerful, lively feel
  strike(ac, now, 1.0);
  strike(ac, now + 0.07, 0.45);
}

export function playWrong() {
  const ac = getCtx();
  const now = ac.currentTime;
  // Descending buzz — "nope" feeling
  const osc = ac.createOscillator();
  const env = ac.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(260, now);
  osc.frequency.exponentialRampToValueAtTime(100, now + 0.35);
  env.gain.setValueAtTime(0.35, now);
  env.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
  osc.connect(env);
  env.connect(ac.destination);
  osc.start(now);
  osc.stop(now + 0.4);
}

export function playCardFlip() {
  const ac = getCtx();
  const now = ac.currentTime;

  // White noise shaped into a short paper‐swish
  const duration = 0.13;
  const bufLen = Math.ceil(ac.sampleRate * duration);
  const buf = ac.createBuffer(1, bufLen, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;

  const src = ac.createBufferSource();
  src.buffer = buf;

  // Band‑pass to give it a "card" texture (not too hissy)
  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1800;
  bp.Q.value = 0.7;

  const env = ac.createGain();
  env.gain.setValueAtTime(0.0, now);
  env.gain.linearRampToValueAtTime(0.18, now + 0.015); // fast attack
  env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(bp);
  bp.connect(env);
  env.connect(ac.destination);
  src.start(now);
  src.stop(now + duration);

  // Light "tick" at the start
  const tick = ac.createOscillator();
  const tickEnv = ac.createGain();
  tick.type = 'sine';
  tick.frequency.value = 900;
  tickEnv.gain.setValueAtTime(0.12, now);
  tickEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
  tick.connect(tickEnv);
  tickEnv.connect(ac.destination);
  tick.start(now);
  tick.stop(now + 0.03);
}
