// WebAudio synth: granite clicks, sweeping swish, aurora chime. No audio files.
let ctx = null, sweepNode = null;
export function ensureAudioContext() {
  if (!ctx && typeof window !== 'undefined' && window.AudioContext) ctx = new window.AudioContext();
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type, gain, slideTo) {
  const ac = ensureAudioContext(); if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = freq;
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
}
export function playStoneClick(strength) { tone(1400 + strength * 900, 0.09, 'triangle', 0.05 + strength * 0.16, 700); }
export function playDeliveryRumble() { tone(90, 0.7, 'sawtooth', 0.035, 55); }
export function playAuroraChime() { [660, 880, 1320].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'sine', 0.06), i * 110)); }
export function playScoreHorn(points) { tone(392, 0.5, 'square', 0.05); setTimeout(() => tone(392 + points * 98, 0.7, 'square', 0.06), 180); }
export function setSweepSwish(active) {
  const ac = ensureAudioContext(); if (!ac) return;
  if (active && !sweepNode) {
    const len = ac.sampleRate * 1, buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.5;
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 2400;
    const g = ac.createGain(); g.gain.value = 0.05;
    src.connect(filter).connect(g).connect(ac.destination); src.start();
    sweepNode = { src, g };
  } else if (!active && sweepNode) {
    sweepNode.g.gain.linearRampToValueAtTime(0.0001, ac.currentTime + 0.12);
    const n = sweepNode; sweepNode = null; setTimeout(() => { try { n.src.stop(); } catch (e) {} }, 200);
  }
}
