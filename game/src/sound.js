// sound.js — tiny WebAudio synth for DORONG SUNGAI. No audio files, no
// network: every effect is an oscillator/noise burst made on the spot.
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type || 'square';
  osc.frequency.setValueAtTime(freq, c.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
  g.gain.setValueAtTime(gain || 0.08, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  osc.connect(g); g.connect(c.destination);
  osc.start(); osc.stop(c.currentTime + dur);
}

function noise(dur, gain, freq) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource(); src.buffer = buf;
  const filter = c.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = freq || 800;
  const g = c.createGain();
  g.gain.setValueAtTime(gain || 0.12, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  src.connect(filter); filter.connect(g); g.connect(c.destination);
  src.start();
}

export const sfx = {
  move() { tone(320, 0.07, 'triangle', 0.05, 420); },
  select() { tone(660, 0.05, 'square', 0.04); },
  hit() { noise(0.12, 0.16, 500); tone(140, 0.1, 'sawtooth', 0.08, 70); },
  miss() { noise(0.18, 0.07, 2400); },
  shove() { tone(200, 0.16, 'sawtooth', 0.09, 90); noise(0.14, 0.1, 900); },
  splash() { noise(0.3, 0.14, 1200); tone(500, 0.2, 'sine', 0.06, 180); },
  heal() { tone(523, 0.12, 'sine', 0.07); setTimeout(() => tone(784, 0.14, 'sine', 0.07), 90); },
  telegraph() { tone(880, 0.09, 'square', 0.05); setTimeout(() => tone(880, 0.09, 'square', 0.05), 130); },
  twist() { tone(400, 0.18, 'triangle', 0.08, 900); },
  down() { tone(220, 0.3, 'sawtooth', 0.09, 55); },
  levelup() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'square', 0.06), i * 80)); },
  win() { [392, 523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.08), i * 110)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'triangle', 0.08), i * 140)); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}
