// Tiny WebAudio blips: card snap, bid chime, gavel, win arpeggio.
let ctx = null, muted = false;
export const isMuted = () => muted;
export function toggleMute() { muted = !muted; return muted; }
function tone(freq, dur = 0.09, type = 'sine', gain = 0.06, when = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
  } catch { /* audio is decoration */ }
}
export const sfx = {
  pick: () => tone(620, 0.05, 'triangle', 0.04),
  bid: () => { tone(440, 0.08, 'triangle'); tone(660, 0.1, 'triangle', 0.06, 0.07); },
  raise: () => { tone(523, 0.08, 'square', 0.03); tone(392, 0.1, 'square', 0.03, 0.08); },
  pass: () => tone(220, 0.14, 'sine', 0.05),
  gavel: () => { tone(140, 0.12, 'square', 0.09); tone(110, 0.16, 'square', 0.09, 0.16); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.07, i * 0.1)),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0.2, 'sine', 0.06, i * 0.13)),
};
