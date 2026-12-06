// VOIDLIGHT — sound. One job: tiny synthesized blips, no audio files.
// Everything is guarded: a browser that refuses audio never breaks play.
let ctx = null;
function audio() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  } catch {
    return null;
  }
}

export function beep(freq, dur = 0.12, type = 'sine', gain = 0.05) {
  try {
    const ac = audio();
    if (!ac || ac.state === 'suspended') return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(g).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch {
    // Silence is fine; the game never depends on sound.
  }
}

export const sfx = {
  chart: () => beep(660, 0.18, 'sine', 0.06),
  pickup: () => beep(880, 0.08, 'triangle', 0.04),
  scan: () => beep(330, 0.35, 'sine', 0.05),
  dock: () => beep(520, 0.12, 'triangle', 0.05),
  alarm: () => beep(180, 0.3, 'sawtooth', 0.04),
};
