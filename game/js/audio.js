// Tiny WebAudio synth — no audio files, everything is an oscillator.
// Lazily created on the first user gesture (browsers block audio before that).
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.08, slideTo = null) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
  g.gain.setValueAtTime(vol, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g).connect(c.destination);
  o.start();
  o.stop(c.currentTime + dur);
}

export const audio = {
  unlock() { ac(); },
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
  playCard() { tone(520, 0.09, 'triangle', 0.07, 780); },
  hit() { tone(180, 0.12, 'sawtooth', 0.06, 90); },
  block() { tone(240, 0.08, 'square', 0.04, 300); },
  coin() { tone(880, 0.07, 'sine', 0.06); setTimeout(() => tone(1320, 0.1, 'sine', 0.06), 70); },
  draw() { tone(660, 0.05, 'triangle', 0.04, 880); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.07), i * 110)); },
  defeat() { [400, 300, 200].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'sawtooth', 0.05), i * 150)); },
  click() { tone(700, 0.04, 'sine', 0.04); },
};
