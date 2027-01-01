'use strict';
// The small games that bring a catch in. Each way: what to do, how many good ones it takes, how many tries she has, and how it looks.
// Every panel is drawn in the same garden pixels. x and y count from the middle of the panel.
let bite = null;
const PW = 104, PH = 56; // half the width and half the height of the panel
const SHELLS = ['r_twig', 'r_boot', 'r_can', 'r_bottle', 'r_sandal', 'r_weed'];
const shuffle = (L) => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
const ink = (c, colour) => { c.fillStyle = colour; };
const wideName = (k, most) => (SPRITES['f_' + k][2] > most ? 'fs_' : 'f_') + k;

function startBite(k) {
  const way = WAYS[FISH[k].way], h = FISH[k].hard, seen = G.count['way:' + FISH[k].way] || 0; count('way:' + FISH[k].way);
  bite = { k, way, h, need: way.need(h), lives: way.lives(h), good: 0, bad: 0, step: seen < 3 ? 'ready' : 'soon', t: 0, age: 0, over: null, note: 0 };
  way.start(bite); bite.words = seen < 3 ? `${way.say} Tap to start.` : way.say; bite.mood = 'hint'; ui.toast = null; ui.mode = 'bite'; refresh();
}
function biteSays(words, mood = 'hint') { bite.words = words; bite.mood = mood; ui.hud = 0; }
function biteGood(words = 'Good!', rest = 0.55) { const b = bite; b.good++; b.flash = ['good', 0.4]; if (b.good >= b.need) return biteEnd(true); sound.good(); biteSays(words, 'good'); b.step = 'rest'; b.t = rest; }
function biteBad(words, rest = 0.9) { const b = bite; b.bad++; b.flash = ['bad', 0.5]; sound.no(); if (b.bad >= b.lives) return biteEnd(false); biteSays(words, 'oops'); b.step = 'rest'; b.t = rest; }
function biteEnd(won) { const b = bite; b.over = won ? 'won' : 'lost'; b.step = 'over'; b.t = won ? 0.9 : 1.5; won ? sound.grown() : sound.sad(); biteSays(won ? 'You have it!' : 'It got away. There are more in the river.', won ? 'won' : 'oops'); if (!won) count('away'); }
function moveBite(dt) {
  const b = bite; b.age += dt; if (b.flash && (b.flash[1] -= dt) <= 0) b.flash = null;
  if (b.step === 'soon' && b.age > 1.3) { b.step = 'play'; if (b.way.go) b.way.go(b); } else if (b.step === 'rest') { if ((b.t -= dt) <= 0) { b.step = 'play'; biteSays(b.way.say); if (b.way.go) b.way.go(b); } } else if (b.step === 'over') { if ((b.t -= dt) <= 0) { const k = b.k, won = b.over === 'won'; bite = null; river.cast = null; river.step = 'look'; river.next = null; if (won) landed(k); else { river.calm = 0.6; setMode('river'); say('It got away. There are more in the river.', 'hint'); save(); } } return; }
  if (b.way.move) b.way.move(b, dt, b.step === 'play');
}
function tapBite(px, py) {
  const b = bite, x = px / view.u - view.w / 2, y = py / view.u - panelY(); if (b.step === 'ready') { b.step = 'play'; sound.tap(); biteSays(b.way.say); if (b.way.go) b.way.go(b); return; }
  if (b.step === 'play') b.way.tap(b, clamp(x, -PW, PW), clamp(y, -PH, PH));
}
function quitBite() { bite = null; river.cast = null; river.step = 'look'; river.next = null; setMode('river'); say('You let it swim away.', 'hint'); save(); refresh(); }
const panelY = () => Math.round(view.h * 0.53);

const DEEP = { rocks: ['#4aa0ad', '#3b8796', '#2d6f80'], sand: ['#7cc4bb', '#62b0ac', '#4c9a9b'], deep: ['#346a9a', '#2a5585', '#21436e'], lily: ['#3f8a80', '#32756f', '#27605e'], reeds: ['#6b9166', '#587e5c', '#476a50'], roots: ['#7d9084', '#697d75', '#566965'] };
function drawBite(c) {
  const b = bite, ox = Math.round(view.w / 2), oy = panelY(), D = DEEP[FISH[b.k].part]; c.save(); c.fillStyle = 'rgba(30,44,62,.34)'; c.fillRect(0, 0, view.w, view.h); c.translate(ox, oy);
  const box = (g, colour) => { ink(c, colour); c.fillRect(-PW - g, -PH - g + 2, (PW + g) * 2, (PH + g) * 2 - 4); c.fillRect(-PW - g + 2, -PH - g, (PW + g) * 2 - 4, (PH + g) * 2); }; box(6, 'rgba(40,30,50,.35)'); box(5, '#4a2c34'); box(4, '#fff4e0'); box(1, '#e2c9a2'); box(0, D[1]);
  c.save(); c.beginPath(); c.rect(-PW, -PH, PW * 2, PH * 2); c.clip(); const sky = b.way.sky ? -PH + 22 : -PH; ink(c, D[0]); c.fillRect(-PW, sky, PW * 2, 14); for (let x = -PW; x < PW; x += 2) { c.fillRect(x, sky + 14, 1, 2); } ink(c, D[2]); c.fillRect(-PW, PH - 18, PW * 2, 18); for (let x = -PW; x < PW; x += 2) c.fillRect(x, PH - 20, 1, 2);
  if (b.way.sky) { ink(c, G.night ? '#4a5a8c' : '#cdeeea'); c.fillRect(-PW, -PH, PW * 2, 22); ink(c, '#f4fffc'); for (let x = -PW; x < PW; x += 1) { const y = Math.round(Math.sin(x * 0.11 + clock * 1.6)); c.fillRect(x, sky + y, 1, 1); } }
  ink(c, '#e6fbf6'); for (let i = 0; i < 12; i++) { const t = (clock * 0.2 + i * 0.618) % 1; c.globalAlpha = Math.sin(t * Math.PI) * 0.3; c.fillRect(Math.round(-PW + ((i * 53) % (PW * 2)) + t * 8), sky + 6 + ((i * 29) % (PH - sky - 10)), 5, 1); } c.globalAlpha = 1;
  b.way.draw(c, b); if (b.flash) { c.globalAlpha = Math.min(0.35, b.flash[1]); ink(c, b.flash[0] === 'good' ? '#fff3b0' : '#e2574c'); c.fillRect(-PW, -PH, PW * 2, PH * 2); c.globalAlpha = 1; }
  c.restore(); if (b.step === 'ready' && Math.sin(clock * 4) > -0.5) put(c, 'ui_ready', PW - 14, PH - 2); c.restore();
}
const shadowFish = (c, b, x, y, flip) => shape(c, wideName(b.k, 84), x, y, DEEP_INK[FISH[b.k].part], flip);
const RING_FITS = [0, 9, 7, 4.4, 3.6, 3]; // how near the big ring must be
const DEEP_INK = { rocks: '#27596b', sand: '#3b8086', deep: '#17304f', lily: '#1d4b4b', reeds: '#365341', roots: '#435450' };

const WAYS = {
  dip: { // the float dips a little, and then goes right under
    say: 'Wait until the float goes right under. Then tap.', sky: true, need: (h) => (h < 2 ? 1 : h < 4 ? 2 : 3), lives: () => 3,
    start(b) { b.y = 0; b.v = 0; this.go(b); }, go(b) { b.plan = []; let t = 0.9 + Math.random() * 1.2; for (let i = Math.floor(Math.random() * 3.4); i > 0; i--) { b.plan.push([t, 'nib']); t += 0.8 + Math.random() * 0.9; } b.plan.push([t, 'down']); b.clock = 0; b.down = 0; b.y = 0; },
    move(b, dt, on) { if (!on) { b.y += ((b.over === 'won' ? -12 : 0) - b.y) * Math.min(1, dt * 8); return; } b.clock += dt; if (b.plan.length && b.clock > b.plan[0][0]) { const p = b.plan.shift(); if (p[1] === 'nib') { b.nib = 0.28; sound.tap(); } else { b.down = [0, 1.6, 1.3, 0.95][b.h]; sound.drop(); } }
      if (b.nib > 0) b.nib -= dt; b.y += ((b.down > 0 ? 24 : b.nib > 0 ? 4 : 0) - b.y) * Math.min(1, dt * 16); if (b.down > 0 && (b.down -= dt) <= 0) { b.down = 0; biteBad('Too late. It let go.'); } },
    tap(b) { if (b.down > 0) { b.down = 0; biteGood('Yes! Once more.'); } else biteBad(b.nib > 0 ? 'That was only a nibble.' : 'Not yet. Wait for the float.'); },
    draw(c, b) { const y = -PH + 24 + Math.round(b.y + Math.sin(clock * 2.4)), near_ = b.down > 0 || b.nib > 0 || b.over === 'won'; const fx = near_ ? 0 : Math.round(Math.sin(clock * 0.9) * 36); shadowFish(c, b, fx, 18 + (b.down > 0 ? 8 : 0), Math.cos(clock * 0.9) > 0 && !near_); ink(c, '#fff4e0'); for (let q = -PH; q < y - 10; q++) c.fillRect(Math.round(((y - 10 - q) / 34) * 7), q, 1, 1); put(c, 'bob', 0, y); if (b.down > 0) { ink(c, '#f4fffc'); oval(c, 0, -PH + 22, 12 + Math.sin(clock * 12) * 3, 3); } },
  },
  ring: { // a ring closes in on a circle
    say: 'Tap when the big ring meets the small one.', need: () => 3, lives: () => 3,
    start(b) { b.r = 50; b.x = 0; b.y = 0; }, go(b) { b.r = 50; b.x = Math.round((Math.random() - 0.5) * 90); b.y = Math.round((Math.random() - 0.5) * 12); b.v = (38 / (2.1 - b.h * 0.2)) * (0.9 + Math.random() * 0.25); },
    move(b, dt, on) { if (!on) return; b.r -= b.v * dt; if (b.r < 4) biteBad('Too late. Try again.'); },
    tap(b) { const d = b.r - 15; if (Math.abs(d) <= RING_FITS[b.h]) biteGood('Just right!'); else biteBad(d > 0 ? 'A little too early.' : 'A little too late.'); },
    draw(c, b) { shadowFish(c, b, b.x, b.y, Math.sin(clock * 0.7) < 0); ink(c, '#fff3b0'); for (const r of [14, 15, 16]) oval(c, b.x, b.y, r, r); const near_ = Math.abs(b.r - 15) <= RING_FITS[b.h]; ink(c, near_ ? '#ffffff' : '#ff9d86'); if (b.step !== 'rest' && !b.over) for (const r of [0, 1]) oval(c, b.x, b.y, Math.max(2, b.r + r), Math.max(2, b.r + r)); },
  },
  bar: { // a mark slides to and fro
    say: 'Tap when the mark is inside the green part.', need: () => 3, lives: () => 3,
    start(b) { b.p = 0; b.dir = 1; this.go(b); }, go(b) { b.w = [0, 50, 44, 32, 26, 22][b.h]; b.z = Math.round((Math.random() - 0.5) * (150 - b.w)); b.v = 160 / (2 - b.h * 0.13); },
    move(b, dt, on) { if (!on) return; b.p += b.dir * b.v * dt; if (b.p > 82) { b.p = 82; b.dir = -1; } if (b.p < -82) { b.p = -82; b.dir = 1; } },
    tap(b) { if (Math.abs(b.p - b.z) <= b.w / 2 + 1) biteGood('Got it! Again.'); else biteBad('Just beside it. Try again.'); },
    draw(c, b) { shadowFish(c, b, Math.round(Math.sin(clock * 0.8) * 26), -18, Math.cos(clock * 0.8) > 0); ink(c, '#4a2c34'); c.fillRect(-88, 15, 176, 20); ink(c, '#fff4e0'); c.fillRect(-86, 17, 172, 16); ink(c, '#e8d2ad'); c.fillRect(-86, 29, 172, 4); const l = Math.round(b.z - b.w / 2); ink(c, '#6fbf73'); c.fillRect(l, 17, Math.round(b.w), 16); ink(c, '#4f9a60'); c.fillRect(l, 29, Math.round(b.w), 4); const p = Math.round(b.p); ink(c, '#4a2c34'); c.fillRect(p - 3, 10, 7, 30); ink(c, '#f08a5d'); c.fillRect(p - 2, 11, 5, 28); ink(c, '#ffd0a8'); c.fillRect(p - 2, 11, 2, 28); },
  },
  reel: { // tap to pull, but not too hard
    say: 'Keep tapping to hold the mark in the green.', need: () => 1, lives: () => 3,
    start(b) { b.v = 0.5; b.p = 0; b.jump = 2; b.lo = 0.34; b.hi = b.lo + [0, 0.44, 0.4, 0.34, 0.28, 0.25][b.h]; }, go(b) { b.v = 0.55; b.jump = 2; b.calm = 1.2; },
    move(b, dt, on) { if (!on) return; b.calm = Math.max(0, (b.calm || 0) - dt); b.v -= (b.calm ? 0.06 : 0.14 + b.h * 0.032) * dt; if (b.h > 2 && (b.jump -= dt) < 0) { b.jump = 1.8 + Math.random() * 1.6; b.v += (Math.random() < 0.5 ? -1 : 1) * 0.11; b.kick = 0.4; } b.kick = Math.max(0, (b.kick || 0) - dt); const in_ = b.v > b.lo && b.v < b.hi; b.p = clamp(b.p + (in_ ? dt / (3.6 + b.h * 1.1) : -dt * 0.03), 0, 1); if (b.p >= 1) return biteGood(); if (b.v <= 0) biteBad('The line went loose. Tap a little faster.'); else if (b.v >= 1) biteBad('Too tight! Tap more slowly.'); },
    tap(b) { b.v += 0.11; sound.tap(); },
    draw(c, b) { const x = Math.round(-62 + b.p * 100), y = -6 + Math.round(Math.sin(clock * (b.kick ? 18 : 2)) * 3); ink(c, '#fff4e0'); for (let q = x + 10; q < PW; q++) c.fillRect(q, Math.round(y - ((q - x) / (PW - x)) * 30), 1, 1); shadowFish(c, b, x, y, true); put(c, 'dipnet', PW - 24, -14); const X = -84, W = 168, Y = 30; ink(c, '#4a2c34'); c.fillRect(X - 2, Y - 2, W + 4, 18); ink(c, '#f2b8a8'); c.fillRect(X, Y, W, 14); ink(c, '#6fbf73'); c.fillRect(Math.round(X + b.lo * W), Y, Math.round((b.hi - b.lo) * W), 14); ink(c, 'rgba(74,44,52,.18)'); c.fillRect(X, Y + 11, W, 3); const p = Math.round(X + clamp(b.v, 0, 1) * W); ink(c, '#4a2c34'); c.fillRect(p - 3, Y - 6, 7, 26); ink(c, '#fff4e0'); c.fillRect(p - 2, Y - 5, 5, 24); },
  },
  match: { // which shadow belongs to it
    say: 'Which shadow belongs to it? Tap it.', need: (h) => (h < 2 ? 2 : 3), lives: () => 2,
    start(b) { this.go(b); }, go(b) { const small = Object.keys(FISH).filter((k) => FISH[k].way !== 'order'), n = b.h < 2 ? 3 : 4, me = b.good ? pick(small.filter((k) => k !== b.k)) : b.k, W = SPRITES['fs_' + me][2]; const near_ = small.filter((k) => k !== me && Math.abs(SPRITES['fs_' + k][2] - W) < 12), rest = shuffle(near_.length >= n - 1 ? near_ : small.filter((k) => k !== me)); b.me = me; b.L = shuffle([me, ...rest.slice(0, n - 1)]); b.hit = null; },
    at: (b, i) => ({ x: Math.round(-PW + ((i + 0.5) * PW * 2) / b.L.length), y: 30 }),
    tap(b, x, y) { if (y < 4) return; const i = clamp(Math.floor(((x + PW) / (PW * 2)) * b.L.length), 0, b.L.length - 1); b.hit = i; if (b.L[i] === b.me) biteGood('That is the one!', 0.9); else biteBad('Not that one.', 1.1); },
    draw(c, b) { ink(c, '#fff4e0'); c.fillRect(-46, -PH + 5, 92, 48); ink(c, '#e8d2ad'); c.fillRect(-46, -PH + 50, 92, 3); const n = wideName(b.me, 84), s = SPRITES[n]; put(c, s[3] > 46 ? 'fs_' + b.me : n, 0, -PH + 28); b.L.forEach((k, i) => { const q = this.at(b, i), w = PW / b.L.length - 3; ink(c, 'rgba(244,255,252,.28)'); c.fillRect(q.x - Math.floor(w), 6, Math.floor(w) * 2, 46); const show = b.step !== 'play' && b.hit != null && k === b.me; if (show) put(c, 'fs_' + k, q.x, q.y); else shape(c, 'fs_' + k, q.x, q.y, b.hit === i && b.step !== 'play' ? '#a8443e' : '#1f3c4c'); }); },
  },
  pairs: { // cards that lie in twos
    say: 'Find the cards that are the same.', need: (h) => (h < 2 ? 3 : 4), lives: (h) => (h < 2 ? 4 : 5),
    start(b) { const S = shuffle([...['spiresnail', 'mussel', 'applesnail'].filter((k) => k !== b.k).map((k) => 'fs_' + k), ...SHELLS]).slice(0, b.need - 1); b.C = shuffle(['f_' + b.k, ...S].flatMap((n) => [n, n])).map((n) => ({ n, up: true, done: false })); b.peek = 2.6; b.sel = []; },
    go(b) { if (!b.peek) b.C.forEach((q) => { q.up = q.done; }); b.sel = []; },
    at: (b, i) => ({ x: Math.round(((i % b.need) - (b.need - 1) / 2) * 47), y: i < b.need ? -28 : 27 }),
    move(b, dt) { if (b.step === 'play' && b.peek > 0 && (b.peek -= dt) <= 0) { b.peek = 0; b.C.forEach((q) => { q.up = false; }); sound.tap(); } },
    tap(b, x, y) { if (b.peek > 0) return; const i = b.C.findIndex((q, n) => { const p = this.at(b, n); return Math.abs(x - p.x) < 23 && Math.abs(y - p.y) < 27; }), q = b.C[i]; if (!q || q.up) return; q.up = true; sound.tap(); b.sel.push(q); if (b.sel.length < 2) return; const [m, n] = b.sel; if (m.n === n.n) { m.done = n.done = true; b.sel = []; biteGood('A pair!', 0.35); } else biteBad('Not the same. They turn over again.', 1.2); },
    draw(c, b) { b.C.forEach((q, i) => { const p = this.at(b, i), w = 20, h = 24; ink(c, '#4a2c34'); c.fillRect(p.x - w - 1, p.y - h, w * 2 + 2, h * 2); c.fillRect(p.x - w, p.y - h - 1, w * 2, h * 2 + 2); ink(c, q.up ? '#fff4e0' : '#e8899b'); c.fillRect(p.x - w, p.y - h, w * 2, h * 2); if (q.up) { ink(c, q.done ? '#bfe3b0' : '#e8d2ad'); c.fillRect(p.x - w, p.y + h - 4, w * 2, 4); const s = SPRITES[q.n]; put(c, s[2] > 38 && SPRITES[q.n.replace('f_', 'fs_')] ? q.n.replace('f_', 'fs_') : q.n, p.x, p.y - 2); } else { ink(c, '#f6b3bd'); for (let j = -h + 4; j < h - 2; j += 8) for (let k = -w + 4 + (((j + h) / 8) & 1) * 4; k < w - 2; k += 8) c.fillRect(p.x + k, p.y + j, 3, 3); ink(c, '#c96579'); c.fillRect(p.x - w, p.y + h - 3, w * 2, 3); } }); },
  },
  order: { // long ones and short ones
    say: 'Tap them from the shortest to the longest.', need: (h) => (h < 4 ? 4 : 5), lives: (h) => (h < 4 ? 3 : 2),
    start(b) { const d = b.h < 4 ? 20 : 14, L = Array.from({ length: b.need }, (_, i) => 30 + i * d), at = shuffle(L); b.E = at.map((len, i) => ({ len, y: Math.round(-PH + 12 + i * ((PH * 2 - 22) / (b.need - 1))), x: (Math.random() - 0.5) * (150 - len), v: (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 7), out: false })); },
    go() {}, move(b, dt) { for (const e of b.E) { e.x += e.v * dt; if (Math.abs(e.x) > PW - 6 - e.len / 2) { e.v = -Math.sign(e.x) * Math.abs(e.v); } } },
    tap(b, x, y) { let e = null, d = 13; for (const q of b.E) if (!q.out && Math.abs(y - q.y) < d) { d = Math.abs(y - q.y); e = q; } if (!e) return; const least = Math.min(...b.E.filter((q) => !q.out).map((q) => q.len)); if (e.len === least) { e.out = true; biteGood('Yes. And the next one?', 0.25); } else biteBad('There is a shorter one.'); },
    draw(c, b) { const col = { swampeel: ['#8a5a3c', '#c98d57'], fireeel: ['#3b3140', '#e2574c'], marbledeel: ['#5d5a34', '#b9a55c'] }[b.k]; for (const e of b.E) { if (e.out) continue; const s = Math.sign(e.v); for (let i = 0; i < e.len; i++) { const t = i / e.len, x = Math.round(e.x + s * (e.len / 2 - i)), y = Math.round(e.y + Math.sin(i * 0.2 - clock * 6) * 2.4 * Math.min(1, t * 3)), w = t < 0.06 ? 3 : t > 0.85 ? 2 : 5; ink(c, '#22313c'); c.fillRect(x, y - (w >> 1) - 1, 1, w + 2); ink(c, col[0]); c.fillRect(x, y - (w >> 1), 1, w); ink(c, col[1]); if (i % 7 < 4) c.fillRect(x, y + (w >> 1) - 1, 1, 1); } const hx = Math.round(e.x + s * (e.len / 2 - 3)); ink(c, '#fff4e0'); c.fillRect(hx, e.y - 2, 2, 2); ink(c, '#22313c'); c.fillRect(hx, e.y - 2, 1, 1); } },
  },
  net: { // it runs, stops, and runs again
    say: 'Tap it when it stops, to put the net over it.', need: (h) => (h < 2 ? 2 : 3), lives: (h) => (h < 3 ? 4 : 3),
    start(b) { b.x = -50; b.y = 20; b.still = 0.8; b.to = { x: 40, y: 10 }; b.got = 0; b.wait = 0; }, go(b) { b.got = 0; b.wait = 0; this.run(b); },
    run(b) { let p; do p = { x: (Math.random() - 0.5) * 150, y: -18 + Math.random() * 54 }; while (Math.hypot(p.x - b.x, p.y - b.y) < 50); b.to = p; b.still = 0; },
    move(b, dt, on) { if (!on) { b.got = Math.max(0, b.got - dt); return; } b.wait += dt; if (b.wait > 13) { b.wait = 0; return biteBad('It is quick! Tap it when it stops.'); } if (b.still > 0) { if ((b.still -= dt) <= 0) this.run(b); return; } const d = Math.hypot(b.to.x - b.x, b.to.y - b.y), v = (62 + b.h * 15) * dt; if (d <= v) { b.x = b.to.x; b.y = b.to.y; b.still = [0, 1.3, 1.1, 0.8, 0.65][b.h] + Math.random() * 0.35; } else { b.x += ((b.to.x - b.x) / d) * v; b.y += ((b.to.y - b.y) / d) * v; } },
    tap(b, x, y) { b.nx = x; b.ny = y; b.got = 0.45; if (Math.hypot(x - b.x, y - b.y) < (b.still > 0 ? 19 : 14)) biteGood('In the net! It climbs out again.', 0.7); else biteBad('The net is empty.', 0.5); },
    draw(c, b) { ink(c, 'rgba(244,255,252,.22)'); for (let i = 0; i < 9; i++) c.fillRect(-PW + ((i * 71) % 200), -30 + ((i * 37) % 80), 8 + (i % 3) * 4, 3); const n = wideName(b.k, 46), run = b.still <= 0 && b.step === 'play'; c.globalAlpha = 0.35; ink(c, '#123'); ellipse(c, b.x, b.y + 9, 13, 3); c.globalAlpha = 1; put(c, n, b.x, b.y - (run ? Math.abs(Math.round(Math.sin(clock * 18) * 2)) : 0), b.to.x > b.x); if (b.got > 0) put(c, 'dipnet', b.nx, b.ny - Math.round(b.got * 10)); },
  },
  bubbles: { // follow the bubbles
    say: 'Follow the bubbles. Tap the ring where they stop.', sky: true, need: (h) => (h < 3 ? 2 : 3), lives: () => 2,
    start(b) { b.s = 1; b.x = this.px(1); b.B = []; b.steps = 0; }, px: (i) => -78 + i * 39,
    go(b) { b.steps = 2 + b.h + Math.floor(Math.random() * 2); b.s = Math.floor(Math.random() * 5); b.x = this.px(b.s); b.hide = false; b.stop = 0.7; b.hit = null; b.next = 0; biteSays('Follow the bubbles.'); },
    move(b, dt, on) { for (const q of b.B) { q.y -= dt * 26; q.x += Math.sin(clock * 5 + q.y) * dt * 4; } b.B = b.B.filter((q) => q.y > -PH + 24); if (!on || b.hide) return; if ((b.next -= dt) < 0) { b.next = 0.11; b.B.push({ x: b.x + (Math.random() - 0.5) * 8, y: 34, r: Math.floor(Math.random() * 3) }); }
      if (b.stop > 0) { if ((b.stop -= dt) <= 0) { if (b.steps <= 0) { b.hide = true; biteSays('Now tap the ring where they stopped.', 'now'); return; } b.steps--; let s; do s = Math.floor(Math.random() * 5); while (s === b.s || Math.abs(s - b.s) > (b.h > 3 ? 3 : 2)); b.s = s; } return; } const d = this.px(b.s) - b.x, v = (44 + b.h * 13) * dt; if (Math.abs(d) <= v) { b.x = this.px(b.s); b.stop = b.steps > 0 ? 0.28 : 0.8; } else b.x += Math.sign(d) * v; },
    tap(b, x) { if (!b.hide) return; const i = clamp(Math.round((x + 78) / 39), 0, 4); b.hit = i; if (i === b.s) biteGood('There it is!', 1); else biteBad('It came up somewhere else.', 1.3); },
    draw(c, b) { const top = -PH + 25; for (let i = 0; i < 5; i++) { ink(c, '#f4fffc'); c.globalAlpha = b.hide && Math.sin(clock * 5) > 0 ? 1 : 0.6; oval(c, this.px(i), top, 15, 4); oval(c, this.px(i), top, 9, 2); } c.globalAlpha = 1; for (const q of b.B) put(c, 'bub' + q.r, q.x, q.y); if (b.hit != null && b.step !== 'play') put(c, wideName(b.k, 62), this.px(b.s), top + 4); },
  },
};
