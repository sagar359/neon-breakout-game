// Tiny synth sound effects with the Web Audio API (no audio files needed).
let ctx = null;
let muted = false;

export const setMuted = (m) => (muted = m);
export const isMuted = () => muted;

function tone(freq, duration = 0.08, type = 'square', volume = 0.06, slide = 0) {
  if (muted) return;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + duration);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    /* audio not available: play silently */
  }
}

export const sfx = {
  paddle: () => tone(320, 0.06, 'square'),
  wall: () => tone(220, 0.04, 'triangle', 0.04),
  brick: (hp) => tone(520 + hp * 120, 0.07, 'square'),
  steel: () => tone(160, 0.05, 'sawtooth', 0.04),
  power: () => tone(600, 0.18, 'sine', 0.08, 500),
  lose: () => tone(300, 0.45, 'sawtooth', 0.07, -240),
  level: () => {
    tone(523, 0.1, 'sine', 0.08);
    setTimeout(() => tone(659, 0.1, 'sine', 0.08), 110);
    setTimeout(() => tone(784, 0.2, 'sine', 0.08), 220);
  },
};
