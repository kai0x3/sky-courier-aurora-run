// Tiny WebAudio synth: engine hum, ring chime, touchdown thump. No audio files.
let ctx = null, engineOsc = null, engineGain = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  engineOsc = ctx.createOscillator();
  engineOsc.type = 'sawtooth';
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  engineGain = ctx.createGain(); engineGain.gain.value = 0;
  engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
  engineOsc.start();
}

export function engineSound(throttle, flying) {
  if (!ctx || !engineOsc) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(55 + throttle * 95, t, 0.08);
  engineGain.gain.setTargetAtTime(flying ? 0.015 + throttle * 0.035 : 0, t, 0.12);
}

function tone(freq, dur, type = 'sine', vol = 0.12, when = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

export const chime = () => { tone(880, 0.18); tone(1318, 0.28, 'sine', 0.1, 0.09); };
export const fanfare = () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.13, i * 0.13));
export const thump = () => tone(64, 0.35, 'sine', 0.22);
export const alarm = () => { tone(1180, 0.12, 'square', 0.05); tone(1180, 0.12, 'square', 0.05, 0.16); };
