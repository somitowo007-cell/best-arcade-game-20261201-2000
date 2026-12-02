// Tiny generated WebAudio sounds: no assets, nothing to load.
let ctx = null, muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, c.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
  g.gain.setValueAtTime(vol, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + dur);
}
export const sfx = {
  shoot() { tone(880, 0.08, "square", 0.05, 320); },
  boom() { tone(160, 0.28, "sawtooth", 0.12, 40); },
  hit() { tone(220, 0.35, "sawtooth", 0.16, 60); },
  pod() { tone(660, 0.12, "sine", 0.1, 990); setTimeout(() => tone(990, 0.14, "sine", 0.1, 1320), 70); },
  wave() { tone(440, 0.16, "triangle", 0.12, 660); },
  over() { tone(330, 0.6, "triangle", 0.14, 110); },
};
