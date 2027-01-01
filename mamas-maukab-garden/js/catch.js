'use strict';
// Catching a visitor. Each kind of animal has its own small game. They are slow and forgiving, a miss costs nothing,
// and the garden waits meanwhile. To add a way: one more entry in CATCHES with start, move, tap and draw.
let hunt = null; // { v, A, way, x, y, t, good, bad, over, ... }: x and y are the middle of the clearing
const near = (x, y, a, b, r) => Math.hypot(x - a, (y - b) * 1.15) < r;
const ease = (t) => t * t * (3 - 2 * t);
const kindOf = (h, pose) => `a_${h.v.k}_${h.v.c}${pose}`;

function startHunt(v) {
  const A = ANIMALS[v.k], way = CATCHES[A.catch], half = Math.min(118, view.w / 2 - 20);
  hunt = { v, A, way, t: 0, good: 0, bad: 0, over: null, half, x: Math.round(clamp(v.x, half + 10, Math.max(half + 20, landEdge() - half))), y: clamp(v.y, 196, 236), sparks: 0 };
  count('tries'); way.start(hunt); huntSays(way.say); return hunt;
}
function huntSays(words, mood = '') { hunt.words = words; hunt.mood = mood; hunt.fresh = true; }
function huntGood() { hunt.good++; sound.good(); if (hunt.good >= hunt.way.need) return huntEnd(true); return false; }
function huntBad(words) { hunt.bad++; sound.no(); if (hunt.bad >= hunt.way.lives) return huntEnd(false); huntSays(words, 'oops'); return false; }
function huntEnd(won) {
  const h = hunt; h.over = won ? 'won' : 'gone'; h.overAt = h.t; if (won) { caught(h.v); puff(h.ax ?? h.x, (h.ay ?? h.y) - 10, 'spark', 14); huntSays(`You caught the ${h.A.name}! David pays ${h.A.pay} coins.`, 'won'); } else huntSays(`The ${h.A.name} went home. It will visit again another day.`, 'gone');
  play.visitor = null; save(); return true;
}
function moveHunt(dt) { const h = hunt; h.t += dt; movePuffs(dt); if (!h.over) h.way.move(h, dt); }
function tapHunt(x, y) { const h = hunt; if (h.over || h.t < 0.5) return; h.way.tap(h, x, y); }
function drawHunt(w) {
  const h = hunt, X = Math.round(cam.x), Y = Math.round(cam.y), rx = h.half + 16, ry = 58; w.globalAlpha = 0.45; w.fillStyle = '#2b3a4a'; w.fillRect(X, Y, view.w, view.h); w.globalAlpha = 1;
  if (!h.field) { const c = h.field = document.createElement('canvas'); c.width = rx * 2 + 60; c.height = ry * 2 + 60; const o = c.getContext('2d'); o.translate(rx + 30 - h.x, ry + 30 - h.y); drawField(o, h, rx, ry); } // drawn once for each visit
  w.drawImage(h.field, h.x - rx - 30, h.y - ry - 30);
  if (h.over === 'won') return drawWon(w, h); if (h.over === 'gone' && h.t - h.overAt > 1.1) return; h.way.draw(w, h); drawEdge(w, h, rx, ry);
}
// the clearing where every catch happens: soft grass with plants and small flowers around it
function drawField(w, h, rx, ry) {
  const on = (a, q = 1) => [Math.round(h.x + Math.cos(a) * rx * q), Math.round(h.y + Math.sin(a) * ry * q)];
  for (const [c, dy, q] of [['#3f7a4c', 5, 1], ['#a9d276', 0, 1], ['#93c266', 1, 0.95]]) { w.fillStyle = c; ellipse(w, h.x, h.y + dy, rx * q, ry * q); for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, [x, y] = on(a, q * 0.97); ellipse(w, x, y + dy, 11 + (i * 7) % 5, 5 + (i * 3) % 3); } }
  for (const [x, y, a, b] of [[-0.42, -0.3, 0.3, 0.2], [0.34, 0.34, 0.36, 0.2], [0.1, -0.52, 0.22, 0.12], [-0.3, 0.52, 0.24, 0.13]]) { w.fillStyle = '#9ccb6e'; ellipse(w, h.x + x * rx, h.y + y * ry, a * rx, b * ry); }
  w.fillStyle = '#7bb058'; for (let i = 0; i < 30; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.5) / 30) * 0.9, [x, y] = on(a, r); w.fillRect(x, y, 1, 3); w.fillRect(x + 2, y + 1, 1, 2); w.fillRect(x - 2, y + 1, 1, 2); }
  const dot = ['#fff8ee', '#ffd76a', '#f4a6b8', '#fff8ee']; for (let i = 0; i < 26; i++) { const a = i * 0.2417 + 0.1, [x, y] = on(a, 0.9 + (i % 3) * 0.035); w.fillStyle = '#5f9a4c'; w.fillRect(x, y + 1, 1, 3); w.fillStyle = dot[i % 4]; w.fillRect(x - 1, y - 1, 3, 2); w.fillRect(x, y - 2, 1, 1); }
  for (let i = 0; i < 9; i++) { const a = Math.PI * (1.06 + i * 0.11), [x, y] = on(a, 1.03); put(w, 'tuft' + ((i * 3) % 7), x, y + 4); }
}
function drawEdge(w, h, rx, ry) { for (let i = 0; i < 6; i++) { const a = Math.PI * (0.1 + i * 0.16); put(w, 'tuft' + ((i * 2 + 1) % 7), Math.round(h.x + Math.cos(a) * rx * 1.02), Math.round(h.y + Math.sin(a) * ry * 1.02) + 7); } }
function drawWon(w, h) { const t = Math.min(1, (h.t - h.overAt) / 0.5), up = Math.round(Math.sin(t * Math.PI) * 16); shadow(w, h.x, h.y + 20, 18, 3); const pose = { rabbit: 0, frog: 0, turtle: 0, bird: 1, fox: 1, squirrel: 0 }[h.v.k] ?? 0; w.fillStyle = '#fff3b0'; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + h.t * 0.5, r = 34 + (i % 2) * 6; w.fillRect(Math.round(h.x + Math.cos(a) * r), Math.round(h.y + 2 + Math.sin(a) * r * 0.75), 3, 3); } put(w, kindOf(h, pose), h.x, h.y + 8 - up); put(w, 'basket', h.x, h.y + 20); }
const face = (w, n, x, y, right, sh) => { if (sh) shadow(w, x, y, sh, 2); put(w, n, x, y, right); }; // the pictures of birds, squirrels, rabbits and foxes look left
function mark(w, x, y, on) { w.fillStyle = on ? '#fff3b0' : '#ffffff'; w.globalAlpha = on ? 1 : 0.75; for (let a = 0; a < 36; a++) { const t = (a / 36) * Math.PI * 2; w.fillRect(Math.round(x + Math.cos(t) * 17), Math.round(y + Math.sin(t) * 7), 2, 1); } w.globalAlpha = 1; }
function bang(w, x, y, c) { w.fillStyle = '#4a2c34'; w.fillRect(x - 2, y - 11, 5, 8); w.fillRect(x - 2, y - 2, 5, 5); w.fillStyle = c; w.fillRect(x - 1, y - 10, 3, 6); w.fillRect(x - 1, y - 1, 3, 3); }

const CATCHES = {
  // butterfly: tap it when it sits still
  land: {
    say: 'Wait until it sits on a flower. Then tap it.', need: 1, lives: 3,
    start(h) { h.f = [[-74, 14], [-22, -18], [26, 26], [78, -6]].map(([x, y]) => [h.x + x * h.half / 118, h.y + y]); h.n = 0; h.ax = h.f[0][0]; h.ay = h.y - 60; this.fly(h); },
    fly(h) { let n; do n = Math.floor(Math.random() * 4); while (n === h.n); h.n = n; h.from = [h.ax, h.ay]; h.fly = 2.4 + Math.random() * 1.2; h.ft = 0; h.sit = 0; },
    move(h, dt) { const to = h.f[h.n]; if (h.sit > 0) { h.sit -= dt; if (h.sit <= 0) this.fly(h); return; } h.ft += dt; const t = Math.min(1, h.ft / h.fly), e = ease(t); h.ax = h.from[0] + (to[0] - h.from[0]) * e + Math.sin(h.t * 3) * 14 * Math.sin(t * Math.PI); h.ay = h.from[1] + (to[1] - 21 - h.from[1]) * e - Math.sin(t * Math.PI) * 30 + Math.sin(h.t * 5) * 4 * (1 - t); if (t >= 1) { h.sit = 3; sound.drop(); } },
    tap(h, x, y) { if (h.sit > 0) { if (near(x, y, h.ax, h.ay, 25)) huntGood(); } else { huntBad('Too soon. Let it sit down first.'); if (!h.over) { h.from = [h.ax, h.ay]; h.ft = 0; h.fly = 2.8; } } },
    draw(w, h) {
      for (const [i, f] of h.f.entries()) { const x = Math.round(f[0]), y = Math.round(f[1]); shadow(w, x, y, 9, 2); w.fillStyle = '#2f5a37'; w.fillRect(x - 2, y - 14, 4, 15); w.fillRect(x - 9, y - 6, 18, 5); w.fillRect(x - 7, y - 7, 5, 7); w.fillRect(x + 2, y - 7, 5, 7); w.fillStyle = '#5fa04e'; w.fillRect(x - 1, y - 14, 2, 14); w.fillRect(x - 8, y - 5, 6, 3); w.fillRect(x + 2, y - 5, 6, 3); w.fillStyle = '#8cc866'; w.fillRect(x - 7, y - 6, 4, 2); w.fillRect(x + 3, y - 6, 4, 2); put(w, ['i_hibiscus_yellow', 'i_rose_pink', 'i_sunflower_orange', 'i_hibiscus_white'][i], x, y - 16); }
      if (h.sit > 0) mark(w, h.ax, h.ay + 3, true); put(w, kindOf(h, h.sit > 0 ? (h.sit % 1.1 < 0.2 ? 1 : 0) : (h.t * 3.6) % 1 < 0.3 ? 1 : 0), h.ax, h.ay);
    },
  },
  // rabbit: put down a carrot, wait, tap while it eats
  carrot: {
    say: 'Tap the grass to put down a carrot.', need: 1, lives: 3,
    start(h) { h.ax = h.x + h.half - 16; h.ay = h.y - 16; h.step = 'wait'; },
    move(h, dt) {
      if (h.step === 'wait') return; h.st -= dt;
      if (h.step === 'come') { const dx = h.cx + 13 - h.ax, dy = h.cy + 1 - h.ay, d = Math.hypot(dx, dy); h.hop = (h.hop || 0) + dt; const on = h.hop % 1.1 < 0.5; h.up = on ? Math.round(Math.sin((h.hop % 1.1) / 0.5 * Math.PI) * 7) : 0; if (on && d > 1) { const q = Math.min(d, 62 * dt); h.ax += (dx / d) * q; h.ay += (dy / d) * q; } if (d <= 1.5) { h.step = 'eat'; h.st = 3.2; h.up = 0; huntSays('It is eating. Tap it now!', 'now'); sound.drop(); } }
      else if (h.step === 'eat' && h.st <= 0) { h.step = 'look'; h.st = 1.7; huntSays('It looks up. Wait until it eats again.'); } else if (h.step === 'look' && h.st <= 0) { h.step = 'eat'; h.st = 3.2; huntSays('It is eating. Tap it now!', 'now'); }
      else if (h.step === 'back') { h.ax = Math.min(h.x + h.half - 16, h.ax + 90 * dt); h.up = Math.abs(Math.round(Math.sin(h.t * 9) * 6)); if (h.ax >= h.x + h.half - 17) { h.step = 'wait'; h.up = 0; huntSays('Put down another carrot. Then wait.'); } }
    },
    tap(h, x, y) {
      if (h.step === 'back') return; if (h.step === 'wait') { h.cx = clamp(x, h.x - h.half + 20, h.x + h.half * 0.35); h.cy = clamp(y, h.y - 32, h.y + 38); h.step = 'come'; h.hop = 0.6; sound.tap(); huntSays('Now wait. Do not tap until it eats.'); return; }
      if (h.step === 'eat') { if (near(x, y, h.ax, h.ay - 9, 27)) huntGood(); return; } huntBad('Too soon. It ran back.'); if (!h.over) h.step = 'back';
    },
    draw(w, h) { const c = h.cx && h.step !== 'wait' && h.step !== 'back'; if (c) put(w, 'carrot', h.cx, h.cy + 3); if (h.step === 'eat') mark(w, h.ax, h.ay, true); face(w, kindOf(h, h.step === 'eat' ? 1 : 0), h.ax, h.ay - (h.up || 0), h.step === 'back', 9); if (h.step === 'wait') { mark(w, h.x - 30, h.y + 8, Math.sin(h.t * 5) > 0); put(w, 'carrot', h.x - 30, h.y + 8 - Math.round(Math.abs(Math.sin(h.t * 3)) * 3)); } },
  },
  // frog: tap the stone it is going to jump to
  hop: {
    say: 'Tap the leaf where the frog will jump next.', need: 3, lives: 2,
    start(h) { const q = h.half / 118; h.p = [[-84, 6], [-42, 34], [0, -20], [44, 32], [84, 2]].map(([x, y]) => [h.x + x * q, h.y + y]); h.n = 2; h.ax = h.p[2][0]; h.ay = h.p[2][1]; this.plan(h); },
    plan(h) { let n; do n = Math.floor(Math.random() * 5); while (n === h.n); h.to = n; h.step = 'think'; h.st = 7; },
    move(h, dt) { h.st -= dt; if (h.step === 'think' && h.st <= 0) { h.step = 'jump'; h.st = 0.7; } if (h.step === 'jump') { const a = h.p[h.n], b = h.p[h.to], t = clamp(1 - h.st / 0.7, 0, 1); h.ax = a[0] + (b[0] - a[0]) * t; h.ay = a[1] + (b[1] - a[1]) * t; h.up = Math.sin(t * Math.PI) * 22; if (t >= 1) { h.n = h.to; h.up = 0; sound.drop(); this.plan(h); } } },
    tap(h, x, y) { if (h.step !== 'think') return; let b = -1, d = 30; h.p.forEach((p, i) => { const q = Math.hypot(x - p[0], y - p[1]); if (q < d) { d = q; b = i; } }); if (b < 0 || b === h.n) return; if (b === h.to) { if (!huntGood()) huntSays(['', 'Yes! Two more times.', 'Yes! One more time.'][h.good], 'now'); } else huntBad('Not that one. Follow the dots.'); if (!h.over) { h.step = 'jump'; h.st = 0.7; } },
    draw(w, h) {
      h.p.forEach((p, i) => { const on = h.step === 'think' && i === h.to; w.fillStyle = '#2f6b58'; ellipse(w, p[0], p[1] + 2, 17, 7); w.fillStyle = on ? '#8fd08a' : '#5fae72'; ellipse(w, p[0], p[1], 17, 7); w.fillStyle = '#3f8f63'; w.fillRect(Math.round(p[0]), Math.round(p[1]), 17, 1); w.fillRect(Math.round(p[0]) - 9, Math.round(p[1]) - 2, 9, 1); });
      if (h.step === 'think') { const b = h.p[h.to]; w.fillStyle = '#ffffff'; for (let i = 1; i < 8; i++) { const t = i / 8; if ((i + Math.floor(h.t * 5)) % 4 === 0) w.fillStyle = '#ffe98a'; else w.fillStyle = '#ffffff'; w.fillRect(Math.round(h.ax + (b[0] - h.ax) * t) - 1, Math.round(h.ay - 8 + (b[1] - h.ay + 6) * t - Math.sin(t * Math.PI) * 20), 3, 3); } }
      face(w, kindOf(h, h.step === 'jump' ? 1 : 0), h.ax, h.ay - Math.round(h.up || 0), h.p[h.to][0] < h.ax && h.step === 'jump');
    },
  },
  // bird: listen to its tune and play it back on three buttons
  song: {
    say: 'Listen to its song first.', need: 1, lives: 3, keys: 3,
    start(h) { h.ax = h.x; h.ay = h.y - 8; h.song = [0, 1, 2].map(() => Math.floor(Math.random() * 3)); if (h.song.every((n) => n === h.song[0])) h.song[1] = (h.song[0] + 1) % 3; this.sing(h); },
    sing(h) { h.step = 'sing'; h.st = -0.9; h.i = -1; h.lit = -1; h.at = 0; },
    move(h, dt) { if (h.step === 'sing') { h.st += dt; const i = Math.floor(h.st / 0.85); h.lit = h.st >= 0 && h.st % 0.85 < 0.6 ? h.song[i] ?? -1 : -1; if (i !== h.i && i >= 0 && i < 3) { h.i = i; sound.key(h.song[i]); } if (h.st > 2.6) { h.step = 'play'; h.lit = -1; huntSays('Now play the same song on the buttons.', 'now'); } } else if (h.glow > 0) { h.glow -= dt; if (h.glow <= 0) h.lit = -1; } },
    tap() {},
    key(h, n) { if (h.over || h.step !== 'play') return; sound.key(n); h.lit = n; h.glow = 0.3; if (n !== h.song[h.at]) { huntBad('Almost. Listen once more.'); if (!h.over) this.sing(h); return; } h.at++; if (h.at >= 3) huntGood(); },
    draw(w, h) { const s = h.step === 'sing' && h.lit >= 0; shadow(w, h.ax, h.ay + 37, 15, 3); put(w, 'bath_stone', h.ax, h.ay + 36); put(w, kindOf(h, s ? 1 : 0), h.ax, h.ay); if (s) { const c = NOTE_COLOURS[h.lit], x = h.ax - 24, y = Math.round(h.ay - 16 - (h.st % 0.85) * 14); w.fillStyle = '#4a2c34'; w.fillRect(x - 1, y - 10, 9, 12); w.fillStyle = c; w.fillRect(x, y - 3, 4, 4); w.fillRect(x + 3, y - 9, 1, 8); w.fillRect(x + 3, y - 9, 4, 3); } },
  },
  // garden snake: it dances from side to side, tap when it is above the basket
  dance: {
    say: 'It likes to dance. Tap when its head is over the basket.', need: 3, lives: 3,
    start(h) { h.ph = -1.2; h.ax = h.x; h.ay = h.y; h.rest = 0; },
    at: (h) => Math.sin(h.ph),
    move(h, dt) { if (h.rest > 0) h.rest -= dt; h.ph += dt * 1.15; }, // it dances on, so every good tap needs its own moment
    tap(h) { if (h.rest > 0) return; h.rest = 0.7; if (Math.abs(this.at(h)) < 0.4) { if (!huntGood()) huntSays(['', 'Good! Two more times.', 'Good! One more time.'][h.good], 'now'); h.hit = h.t; } else { h.good = Math.max(0, h.good - 1); huntBad('Not yet. Wait for the middle.'); } },
    draw(w, h) { const s = this.at(h), x = h.x + Math.round(s * 62), f = clamp(Math.round((s + 1) * 2), 0, 4), on = Math.abs(s) < 0.4; shadow(w, h.x, h.y + 26, 18, 3); put(w, 'basket', h.x, h.y + 26); for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2 + h.t * 0.4; w.fillStyle = on ? '#fff3b0' : '#ffffff'; w.fillRect(Math.round(h.x + Math.cos(a) * 25) - 1, Math.round(h.y - 29 + Math.sin(a) * 15) - 1, 3, on ? 3 : 2); } shadow(w, x, h.y, 13, 2); put(w, 'snakeup' + f, x, h.y + 1 - (h.rest > 0 && h.hit > h.t - 0.7 ? 3 : 0)); if (on) bang(w, x, h.y - 38, '#ffe98a'); },
  },
  // gecko: it is hungry, so tap the slow little flies for it
  feed: {
    say: 'It is hungry. Tap the fly when it rests in the air.', need: 3, lives: 3,
    start(h) { h.ax = h.x; h.ay = h.y + 18; h.lick = 0; this.fly(h, h.half * 0.7); },
    fly(h, from) { h.fx = h.x + (from || (Math.random() < 0.5 ? -1 : 1) * h.half * 0.8); h.fy = h.y - 30 + Math.random() * 20; h.tx = h.fx; h.ty = h.fy; h.sit = 0.3; h.life = 14; },
    move(h, dt) {
      if (h.lick > 0) { h.lick -= dt; if (h.lick <= 0) this.fly(h); return; }
      h.life -= dt; if (h.life <= 0) { huntBad('That one flew away. Here comes another.'); if (!h.over) this.fly(h); return; }
      if (h.sit > 0) { h.sit -= dt; if (h.sit <= 0) { h.tx = h.x + (Math.random() - 0.5) * h.half * 1.5; h.ty = h.y - 42 + Math.random() * 44; } return; }
      const d = Math.hypot(h.tx - h.fx, h.ty - h.fy), v = 62 * dt; if (d <= v) { h.fx = h.tx; h.fy = h.ty; h.sit = 1.5; } else { h.fx += ((h.tx - h.fx) / d) * v; h.fy += ((h.ty - h.fy) / d) * v; }
    },
    tap(h, x, y) { if (h.lick > 0) return; if (Math.hypot(x - h.fx, y - h.fy) < 20) { h.lick = 0.9; if (!huntGood()) huntSays(['', 'Yum! Two more flies.', 'Yum! One more fly.'][h.good], 'now'); } else huntBad('Missed it. Wait until it rests.'); },
    draw(w, h) {
      const x = Math.round(h.fx), y = Math.round(h.fy + (h.lick > 0 ? 0 : Math.sin(h.t * 6) * 2)), right = h.fx > h.ax, eat = h.lick > 0.62; shadow(w, h.ax, h.ay, 13, 2);
      w.fillStyle = '#4a2c34'; ellipse(w, h.ax, h.ay + 1, 27, 8); w.fillStyle = '#a9765a'; ellipse(w, h.ax, h.ay, 26, 7); w.fillStyle = '#c4946f'; ellipse(w, h.ax - 3, h.ay - 1, 20, 4); face(w, kindOf(h, eat ? 1 : 0), h.ax, h.ay + Math.round(Math.sin(h.t * 2) * 0.5), right);
      if (eat) { const a = h.ax + (right ? 13 : -13), b = h.ay - 7, n = Math.round(Math.hypot(x - a, y - b)); w.fillStyle = '#e9788f'; for (let i = 0; i <= n; i++) w.fillRect(Math.round(a + ((x - a) * i) / n), Math.round(b + ((y - b) * i) / n), 2, 2); }
      if (h.lick > 0 && !eat) return; const up = Math.floor(h.t * 16) % 2; if (h.sit > 0 && !eat) { w.fillStyle = '#fff3b0'; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + h.t; w.fillRect(Math.round(x + Math.cos(a) * 12) - 1, Math.round(y + Math.sin(a) * 12) - 1, 2, 2); } }
      w.fillStyle = '#eefaff'; w.fillRect(x - 5, y - (up ? 5 : 2), 4, 3); w.fillRect(x + 2, y - (up ? 5 : 2), 4, 3); w.fillStyle = '#2e2a3c'; w.fillRect(x - 2, y - 2, 5, 4); w.fillRect(x - 1, y - 3, 3, 6); w.fillStyle = '#d4574e'; w.fillRect(x + (right ? -2 : 1), y - 2, 2, 2);
    },
  },
  // turtle: pull the lettuce slowly and it follows
  lead: {
    say: 'Hold the lettuce and pull it slowly to the basket.', need: 1, lives: 3,
    start(h) { h.ax = h.x - h.half + 30; h.ay = h.y + 4; h.lx = h.ax + 34; h.ly = h.ay + 2; h.bx = h.x + h.half - 24; h.by = h.y + 8; h.shy = 0; h.fast = 0; },
    move(h, dt) { if (h.grab && h.gx != null) { const v = Math.hypot(h.gx - h.lx, h.gy - h.ly) / Math.max(dt, 0.008); h.fast = h.fast * 0.9 + v * 0.1; h.lx = h.gx; h.ly = h.gy; } else h.fast *= 0.9; const dx = h.lx - 15 - h.ax, d = Math.hypot(dx, h.ly - h.ay); h.far = d > 64; if (h.shy > 0) { h.shy -= dt; if (h.shy <= 0) huntSays(this.say); return; } if (h.fast > 230 && d < 90) { h.shy = 2.2; h.fast = 0; sound.no(); huntSays('Too fast. It hides. Pull slowly.', 'oops'); return; } if (h.t > 90) return huntEnd(false); if (h.far && h.t - (h.toldAt || -9) > 4) { h.toldAt = h.t; huntSays('Too far away. Bring the lettuce closer to it.'); } h.walk = !h.far && d > 5; if (h.walk) { const s = 17 * dt; h.ax += clamp(dx, -s, s); h.ay += clamp(h.ly - h.ay, -s * 0.7, s * 0.7); } if (Math.hypot(h.bx - h.ax, h.by - h.ay) < 26) huntGood(); },
    tap() {},
    grabAt(h, x, y) { if (near(x, y, h.lx, h.ly - 6, 30)) { h.grab = true; h.dx = h.lx - x; h.dy = h.ly - y; h.gx = h.lx; h.gy = h.ly; } },
    pull(h, x, y) { if (h.grab) { h.gx = clamp(x + h.dx, h.x - h.half + 20, h.x + h.half + 6); h.gy = clamp(y + h.dy, h.y - 40, h.y + 44); } },
    drop(h) { h.grab = false; },
    draw(w, h) { put(w, 'basket', h.bx, h.by + 6); if (!h.grab) mark(w, h.lx, h.ly - 1, Math.sin(h.t * 5) > 0); shadow(w, h.ax, h.ay, 11, 2); put(w, kindOf(h, h.shy > 0 ? 2 : h.walk ? Math.floor(h.t * 4) % 2 : 0), h.ax, h.ay); put(w, 'lettuce', h.lx, h.ly - (h.grab ? 3 : 0)); if (!h.grab && h.t < 12) { const t = (h.t * 0.6) % 1; w.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) { const x = Math.round(h.lx + 18 + i * 9 + t * 9); w.fillRect(x, Math.round(h.ly - 7), 2, 2); w.fillRect(x + 2, Math.round(h.ly - 5), 2, 2); w.fillRect(x, Math.round(h.ly - 3), 2, 2); } } },
  },
  // fox: walk while it sniffs, stand still while it looks
  tiptoe: {
    say: 'Press and hold to tiptoe. Let go when the fox looks up.', need: 1, lives: 3,
    start(h) { h.ax = h.x + h.half - 30; h.ay = h.y; h.nx = h.x - h.half + 24; h.look = false; h.st = 2.6; h.hush = 0; },
    move(h, dt) { h.st -= dt; h.seen = (h.seen || 0) + dt; if (h.st <= 0) { h.look = !h.look; h.st = h.look ? 1.8 + Math.random() * 0.8 : 2.4 + Math.random() * 1.4; h.held = h.seen = 0; if (h.look) { sound.drop(); huntSays('It looks! Let go.', 'oops'); } else huntSays('It sniffs the grass. Hold to tiptoe.', 'now'); } if (h.hush > 0) { h.hush -= dt; return; } if (!h.down) { h.held = 0; return; } if (h.look) { h.held += dt; if (h.held > 0.75) { h.nx = Math.max(h.x - h.half + 24, h.nx - 50); h.hush = 1; h.down = false; huntBad('It saw you. Step back and try again.'); } return; } h.nx += 27 * dt; if (h.nx > h.ax - 34) huntGood(); },
    tap() {}, grabAt(h) { h.down = true; if (h.look && h.seen > 0.7) h.held = 0.76; else if (h.look) h.held = 0.4; }, pull() {}, drop(h) { h.down = false; },
    draw(w, h) { const go = h.down && !h.look && !(h.hush > 0), y = h.y + 6 - (go ? Math.abs(Math.round(Math.sin(h.t * 7) * 2)) : 0); w.fillStyle = '#fff6cf'; for (let x = h.nx + 20; x < h.ax - 26; x += 9) w.fillRect(Math.round(x), h.y + 8, 4, 2); shadow(w, h.nx, h.y + 10, 10, 2); put(w, 'ui_net', h.nx, y - 6); face(w, kindOf(h, h.look ? 1 : 0), h.ax, h.ay + 8, false, 18); if (h.look || h.st < 0.7) bang(w, h.ax - 8, h.ay - 26, h.look ? '#f08672' : '#ffe98a'); },
  },
  // squirrel: follow the pot with the nut
  pots: {
    say: 'Watch the pot with the nut. Keep looking at it.', need: 3, lives: 2,
    start(h) { h.q = Math.min(62, h.half * 0.55); h.o = [0, 1, 2]; this.deal(h); },
    deal(h) { h.o = [0, 1, 2]; h.nut = Math.floor(Math.random() * 3); h.step = 'show'; h.st = 1.9; h.left = 2 + h.good; h.pos = h.o.map((i) => i - 1); h.pick = -1; },
    move(h, dt) { h.st -= dt; if (h.st > 0) return; if (h.step === 'show') { h.step = 'swap'; this.swap(h); } else if (h.step === 'swap') { h.pos = h.pos.map((p, i) => h.goal[i]); if (--h.left > 0) this.swap(h); else { h.step = 'choose'; huntSays('Which pot has the nut? Tap it.', 'now'); } } else if (h.step === 'open') { huntSays(this.say); this.deal(h); } },
    swap(h) { const a = Math.floor(Math.random() * 3); let b; do b = Math.floor(Math.random() * 3); while (b === a); h.a = a; h.b = b; h.goal = [...h.pos]; h.goal[a] = h.pos[b]; h.goal[b] = h.pos[a]; h.st = h.dur = 1.15; sound.tap(); },
    tap(h, x, y) { if (h.step !== 'choose') return; let b = -1; h.pos.forEach((p, i) => { if (Math.abs(x - h.x - p * h.q) < h.q / 2 && y > h.y - 24 && y < h.y + 44) b = i; }); if (b < 0) return; h.pick = b; h.step = 'open'; h.st = 1.8; if (b === h.nut) { if (!huntGood()) huntSays(['', 'Yes! Two more times.', 'Yes! One more time.'][h.good], 'now'); } else huntBad('The nut was in the other pot.'); },
    draw(w, h) { face(w, kindOf(h, h.step === 'show' && h.st > 1.1 ? 0 : 1), h.x, h.y - 20, false, 10); const L = h.pos.map((p, i) => { let x = p, y = 0; if (h.step === 'swap' && (i === h.a || i === h.b)) { const t = ease(1 - Math.max(0, h.st) / h.dur); x = p + (h.goal[i] - p) * t; y = Math.sin(t * Math.PI) * (i === h.a ? 13 : -9); } return [h.x + x * h.q, h.y + 24 + y, i]; }).sort((a, b) => a[1] - b[1]); for (const [x, y, i] of L) { const up = (h.step === 'show' && i === h.nut) || (h.step === 'open' && (i === h.nut || i === h.pick)) ? Math.round(18 * clamp(h.step === 'show' ? h.st * 2 : (1.8 - h.st) * 5, 0, 1)) : 0; shadow(w, x, y, 11, 3); if (i === h.nut && up) put(w, 'nut', x, y); if (h.step === 'choose') mark(w, x, y + 1, Math.sin(h.t * 5) > 0); putUpside(w, ['pot0_clay', 'pot0_blue', 'pot0_yellow'][i], x, y - up); } },
  },
};
const NOTE_COLOURS = ['#f4a3bd', '#ffd35c', '#8ecf86'];
function putUpside(w, n, x, y) { const s = SPRITES[n]; w.save(); w.translate(Math.round(x), Math.round(y)); w.scale(1, -1); w.drawImage(art.sprites, s[0], s[1], s[2], s[3], -s[4], 0, s[2], s[3]); w.restore(); }
