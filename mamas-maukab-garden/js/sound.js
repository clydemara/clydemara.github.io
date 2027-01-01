'use strict';
// Small soft sounds, made by the browser itself. No sound files.
const sound = (() => {
  let ac = null, out = null, next = 0; const on = () => G && G.sound && ac;
  function wake() { try { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = 0.5; out.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; } }
  function note(f, t = 0, len = 0.5, vol = 0.16, type = 'triangle') {
    if (!on()) return; const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, s + len); o.connect(g); g.connect(out); o.start(s); o.stop(s + len + 0.05);
  }
  function hiss(t = 0, len = 0.5, vol = 0.1, f = 1800) {
    if (!on()) return; const n = Math.floor(ac.sampleRate * len), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / n) * Math.PI);
    const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; g.gain.value = vol; s.connect(q); q.connect(g); g.connect(out); s.start(ac.currentTime + t);
  }
  const P = [523.3, 587.3, 659.3, 784, 880, 1046.5];
  return {
    key: (i) => note([523.3, 659.3, 880][i], 0, 0.6, 0.2),
    wake, tap: () => note(660, 0, 0.12, 0.08), water: () => { hiss(0, 0.7, 0.16, 1400); note(880, 0.1, 0.1, 0.04, 'sine'); note(1040, 0.25, 0.1, 0.04, 'sine'); }, spray: () => { hiss(0, 0.18, 0.2, 4000); hiss(0.24, 0.18, 0.2, 4000); },
    feed: () => { hiss(0, 0.25, 0.14, 900); note(330, 0.05, 0.2, 0.08); }, shade: () => { note(440, 0, 0.2, 0.08); note(554, 0.08, 0.25, 0.08); }, good: () => [0, 2, 3].forEach((i, n) => note(P[i], n * 0.09, 0.5)), grown: () => [0, 2, 3, 5, 3, 5].forEach((i, n) => note(P[i], n * 0.1, 0.7)),
    no: () => { note(262, 0, 0.18, 0.1); note(233, 0.1, 0.25, 0.1); }, coin: () => { note(988, 0, 0.1, 0.09, 'square'); note(1319, 0.08, 0.35, 0.09, 'square'); }, cut: () => { hiss(0, 0.06, 0.25, 5000); hiss(0.1, 0.06, 0.25, 5000); note(784, 0.16, 0.3, 0.1); },
    sad: () => [392, 349, 311, 262].forEach((f, n) => note(f, n * 0.18, 0.5, 0.1)), warn: () => { note(587, 0, 0.18, 0.12); note(587, 0.22, 0.25, 0.12); }, drop: () => note(196, 0, 0.16, 0.16),
    hum(dt) { // now and then a few quiet notes, like a music box next door
      if (!on()) return; next -= dt; if (next > 0) return; const n = 2 + Math.floor(Math.random() * 3); let i = Math.floor(Math.random() * 4);
      for (let a = 0; a < n; a++) { note(P[i] * (G.night ? 0.5 : 1), a * 0.42, 1.6, 0.035, 'sine'); i = clamp(i + pick([-1, 1, 2, -2]), 0, 5); } next = 3.5 + Math.random() * 5;
    },
  };
})();
