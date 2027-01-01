'use strict';
// The river: looking along it, throwing the line where she taps, waiting, and bringing the catch in.
// The small games that bring a catch in are in bites.js.
let river = null; // null while she is in the garden
const WATER = { top: 128, foot: 222 };
const hasPond = () => Object.values(G.gardens).some((g) => g.items.some((it) => it.k === 'pond'));
const kinds = () => Object.keys(G.fish).length;
const sizeWords = (cm) => (cm >= 100 ? `${(cm / 100).toFixed(2)} m` : `${cm < 10 ? cm.toFixed(1) : Math.round(cm)} cm`);

function goRiver() {
  river = { step: 'look', t: 0, tip: null, back: { x: cam.x, y: cam.y }, cast: null, rings: [] };
  play.away = true; play.visitor = null; cam.tx = null; cam.vx = 0; const n = Object.values(PARTS); cam.x = clamp(G.river.x ?? (n[1].to + n[2].to) / 2 - view.w / 2, 0, RIVER.width); setMode('river'); holdCamera(); sound.water(); count('river');
}
function leaveRiver() { const b = river.back; G.river.x = Math.round(cam.x); river = null; bite = null; play.away = false; cam.x = b.x; cam.y = b.y; cam.vx = 0; ui.toast = null; setMode('garden'); holdCamera(); save(); }

// ---- how many fish are waiting. They come back slowly while she plays, in the garden too. ----
function waiting() {
  const r = G.river, n = Math.floor((G.playSeconds - r.at) / RIVER.rest); if (r.pool >= RIVER.bites) r.at = G.playSeconds; else if (n > 0) { r.pool = Math.min(RIVER.bites, r.pool + n); r.at += n * RIVER.rest; } return r.pool;
}
const weightOf = (k) => (biteNow(k) ? FISH[k].chance * (FISH[k].when ? 2 : 1) * (G.fish[k] ? 1 : 1.2) : 0); // what only comes out now is easier to meet now, and a new kind a little more so
function whoBites(part) {
  let L = Object.keys(FISH).filter((k) => FISH[k].part === part && biteNow(k)); if (!kinds()) { const low = Math.min(...L.map((k) => FISH[k].hard)); L = L.filter((k) => FISH[k].hard === low); }
  let n = Math.random() * L.reduce((a, k) => a + weightOf(k), 0); for (const k of L) { n -= weightOf(k); if (n <= 0) return k; } return L[0];
}
function whatComes(part) { // nothing, trash or a catch. The first two throws always bring something alive.
  const r = G.river, first = (G.count.casts || 0) <= 2, pool = waiting(); let q = Math.random();
  if (pool < 1) return q < 0.3 ? { trash: pick(Object.keys(TRASH)) } : { quiet: true };
  if (!first && q < 0.27) return {}; if (!first && q < 0.47) return { trash: pick(Object.keys(TRASH)) };
  r.pool--; return { k: whoBites(part) };
}

// ---- throwing the line ----
function tapRiver(w) {
  if (river.step === 'up' || river.step === 'bite' || river.calm > 0) return; // calm: a last quick tap in a small game must not throw the line again
  if (w.y < WATER.top - 6 || w.y > 244) { say('Tap the water to throw your line.', 'hint'); return refresh(); }
  const x = clamp(w.x, 6, RIVER.width - 6), low = x > 274 && x < 362 ? 206 : x > 112 && x < 268 ? 208 : WATER.foot, y = clamp(w.y, WATER.top + 6, low), part = partAt(x);
  count('casts'); river.cast = { x, y, part }; river.step = 'fly'; river.t = 0; river.wait = 1.5 + Math.random() * 2.6; river.next = null; ui.toast = null; sound.tap(); refresh();
}
function moveRiver(dt) {
  const r = river; r.t += dt; if (r.calm > 0) r.calm -= dt; for (const q of r.rings) q.t += dt; r.rings = r.rings.filter((q) => q.t < 1.4);
  if (r.step === 'fly' && r.t > 0.55) { r.step = 'wait'; r.t = 0; r.rings.push({ x: r.cast.x, y: r.cast.y, t: 0 }); sound.water(); say(PARTS[r.cast.part].cast, 'hint'); ui.toast.left = 9; }
  else if (r.step === 'wait') {
    if (Math.floor(r.t * 0.7) !== Math.floor((r.t - dt) * 0.7)) r.rings.push({ x: r.cast.x, y: r.cast.y, t: 0 });
    if (r.t > r.wait) {
      const c = whatComes(r.cast.part); r.t = 0; r.next = c;
      if (c.k) { r.step = 'bite'; say('Something is biting!', 'good'); sound.warn(); } else { r.step = 'up'; if (c.trash) { G.river.trash = (G.river.trash || 0) + 1; count('trash'); say(pick(TRASH_SAID).replace('{x}', TRASH[c.trash]), 'hint'); sound.drop(); } else { say(pick(c.quiet ? QUIET_SAID : EMPTY_SAID), 'hint'); sound.no(); } save(); }
      ui.hud = 0;
    }
  } else if (r.step === 'up' && r.t > (r.next.trash ? 1.5 : 0.7)) { r.step = 'look'; r.cast = null; r.next = null; }
  else if (r.step === 'bite' && r.t > 0.9 && !bite) startBite(r.next.k);
}

// ---- after a catch ----
function rollSize(k) { const f = FISH[k]; return Math.max(0.5, f.cm * (0.62 + Math.pow(Math.random(), 1.4) * 0.5)); }
function landed(k) {
  const fresh = !G.fish[k], cm = +rollSize(k).toFixed(1), was = G.fish[k] || { n: 0, cm: 0 }, best = !fresh && cm > was.cm; G.fish[k] = { n: was.n + 1, cm: Math.max(was.cm, cm), at: was.at || today() }; count('fished'); addXp(fresh ? 6 : 1); if (fresh) count('newfish');
  ui.catch = { k, cm }; river.step = 'look'; river.cast = null; const n = kinds(), g = fresh && BOOK_GIFTS[n]; if (g) { G.coins += g; ui.queue.push({ pic: 'ui_book', head: n === 50 ? 'Your fish book is full!' : `${n} kinds of catches!`, text: n === 50 ? `You found all 50. David is very proud of you, and gives you ${g} coins.` : `David likes your fish book. He gives you ${g} coins.`, ok: 'Lovely' }); }
  save(); sound.grown(); showCatch(fresh, best);
}
function showCatch(fresh, best) {
  const { k, cm } = ui.catch, F = FISH[k], full = G.pond.length >= KEEP;
  windowOpen(`<div class="row catch"><span class="pool">${ic('f_' + k)}</span><div class="grow">${fresh ? '<span class="new">New in your fish book</span>' : best ? '<span class="new">Your biggest one</span>' : ''}<h2>${cap(F.name)}</h2><p><b>${sizeWords(cm)}</b>${RARE(k) ? `, ${RARE(k).toLowerCase()}` : ''}</p><p>${F.fact}</p></div></div>
  <div class="row wrap acts">${btn('sellcatch', `Sell to David for ${F.pay} ${ic('ui_coin')}`, 'green')}${hasPond() && !full ? btn('keepcatch', `Keep in my pond <small>${G.pond.length}/${KEEP}</small>`) : ''}${btn('freecatch', 'Let it go')}</div>${hasPond() && full ? '<p class="soft">Your pond already has 5. Sell one or let one go to make room.</p>' : ''}`, false);
}
const DAVID_FISH = ['That is a fine one.', 'My favourite.', 'Jinit will cook tonight.', 'Still fresh. Thank you.', 'You have good hands.'];
function paidFor(k) { const n = FISH[k].pay; G.coins += n; count('fishsold'); count('fromDavid', n); sound.coin(); save(); return n; }
Object.assign(DOmore, {
  river: () => { sound.tap(); goRiver(); }, book: (p) => { sound.tap(); book(p); },
  sellcatch: () => { if (!ui.catch) return; const n = paidFor(ui.catch.k); ui.catch = null; windowClose(); say(`David gives you ${n} coins. “${pick(DAVID_FISH)}”`, 'good'); refresh(); },
  keepcatch: () => { if (!ui.catch || G.pond.length >= KEEP) return; G.pond.push({ k: ui.catch.k, cm: ui.catch.cm }); count('kept'); const n = FISH[ui.catch.k].name; ui.catch = null; save(); sound.good(); windowClose(); say(`The ${n} lives in your pond now. Tap the pond at home to look at it.`, 'good'); refresh(); },
  freecatch: () => { if (!ui.catch) return; const n = FISH[ui.catch.k].name; ui.catch = null; sound.water(); windowClose(); say(`Goodbye, ${n}.`, 'good'); refresh(); },
  look: (i) => { sound.tap(); pondView(ui.fish === +i ? null : +i); }, pondsell: () => { const f = G.pond.splice(ui.fish, 1)[0]; if (!f) return; const n = paidFor(f.k); G.pond.length ? pondView(null, `David gives you ${n} coins.`) : windowClose(); }, pondfree: () => { const f = G.pond.splice(ui.fish, 1)[0]; if (!f) return; sound.water(); save(); G.pond.length ? pondView(null, `Goodbye, ${FISH[f.k].name}.`) : windowClose(); },
  pondplant: () => { windowClose(); ui.seed = null; seedTray(); }, ponddeco: () => { windowClose(); const it = garden().items.find((i) => i.k === 'pond'); if (it) decorate(it); },
});

// ---- her own pond, close by ----
const CRAWLS = /crab|snail|mussel|clam|crayfish|prawn|shrimp|lobster/; // these stay on the bottom
function pondView(i = null, words = '') {
  ui.fish = i != null && G.pond[i] ? i : null; const f = G.pond[ui.fish], S = (k) => (SPRITES['f_' + k][2] > 78 ? 'fs_' : 'f_') + k;
  windowOpen(`${closeX('closewin')}<div class="head"><h2>Your pond</h2><span class="soft">${G.pond.length} of ${KEEP}</span></div><div class="swim">${G.pond.map((q, n) => `<span class="sw" style="--d:${17 + n * 4}s;--a:${-n * 7 - 3}s;${CRAWLS.test(q.k) ? 'bottom:3%' : `top:${6 + n * 13}%`}">${ic(S(q.k))}</span>`).join('')}</div>
  <div class="kept">${G.pond.map((q, n) => `<button class="tile ${ui.fish === n ? 'on' : ''}" data-do="look:${n}"><span class="pic">${ic((SPRITES['f_' + q.k][2] > 62 || SPRITES['f_' + q.k][3] > 36 ? 'fs_' : 'f_') + q.k)}</span><span>${cap(FISH[q.k].name)}</span></button>`).join('')}</div>
  ${f ? `<div class="row"><p class="grow">${sizeWords(f.cm)}. ${FISH[f.k].fact}</p>${btn('pondsell', `Sell for ${FISH[f.k].pay} ${ic('ui_coin')}`, 'green')}${btn('pondfree', 'Let it go')}</div>` : `<div class="row"><p class="grow soft">${words || 'Tap one to read about it.'}</p>${btn('pondplant', 'Plant here')}${btn('ponddeco', 'Change the pond')}</div>`}`);
}

// ---- the fish book ----
function book(part) {
  ui.part = part = PARTS[part] ? part : ui.part || (river && partAt(cam.x + view.w / 2)) || 'rocks'; const L = Object.keys(FISH).filter((k) => FISH[k].part === part), of = (p) => Object.keys(FISH).filter((k) => FISH[k].part === p);
  windowOpen(`${closeX('closewin')}<div class="head"><h2>Fish book</h2><span class="soft">${kinds()} of 50 found</span>${river ? '' : btn('album', 'Plants')}</div>
  <div class="parts">${Object.keys(PARTS).map((p) => `<button class="tile ${p === part ? 'on' : ''}" data-do="book:${p}" aria-label="${cap(PARTS[p].name)}">${ic('part_' + p)}<small>${of(p).filter((k) => G.fish[k]).length}/${of(p).length}</small></button>`).join('')}</div><h3>${cap(PARTS[part].name)} <small>Throw your line ${PARTS[part].where}.</small></h3>
  <div class="scroll book">${L.map((k) => { const F = FISH[k], g = G.fish[k]; return `<div class="entry ${g ? '' : 'un'}"><span class="pic">${ic((SPRITES['f_' + k][2] > 62 ? 'fs_' : 'f_') + k)}</span><div><b>${g ? cap(F.name) : 'Not found yet'}</b>${g ? `<small>Caught ${g.n}. Biggest ${sizeWords(g.cm)}.</small>` : ''}<p>${F.when ? ic(WHEN[F.when].pic) : ''}${hintOf(k)}${g ? '' : `${RARE(k) ? ` ${RARE(k)}.` : ''} ${EASY[F.hard]}.`}</p></div></div>`; }).join('')}</div>`);
}

// ---- the picture ----
const dim = layer();
function shape(c, n, x, y, colour, flip) { // the same picture as one flat colour: a shadow in the water
  const s = SPRITES[n]; if (!s) return; if (dim.c.width < s[2] || dim.c.height < s[3]) { dim.c.width = Math.max(dim.c.width, s[2]); dim.c.height = Math.max(dim.c.height, s[3]); }
  const d = dim.x; d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, dim.c.width, dim.c.height); d.drawImage(art.sprites, s[0], s[1], s[2], s[3], 0, 0, s[2], s[3]); d.globalCompositeOperation = 'source-in'; d.fillStyle = colour; d.fillRect(0, 0, s[2], s[3]);
  x = Math.round(x); y = Math.round(y); if (flip) { c.save(); c.translate(x, 0); c.scale(-1, 1); c.drawImage(dim.c, 0, 0, s[2], s[3], -s[4], y - s[5], s[2], s[3]); c.restore(); } else c.drawImage(dim.c, 0, 0, s[2], s[3], x - s[4], y - s[5], s[2], s[3]);
}
function oval(c, x, y, rx, ry) { const n = Math.max(12, Math.round(rx * 3)); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; c.fillRect(Math.round(x + Math.cos(a) * rx), Math.round(y + Math.sin(a) * ry), 1, 1); } }
function drawRiver() {
  const X = Math.round(cam.x), Y = Math.round(cam.y), night = G.night, r = river; drawSky(X, Y); const H = night ? art.hills_eve : art.hills_day;
  ctx.fillStyle = night ? '#36506d' : '#6aa57a'; ctx.fillRect(0, 108 - Y, view.w, 18); ctx.drawImage(H, -Math.round(X * 0.4) - 200, 40 - Y);
  const w = night ? world.x : ctx; if (night) w.clearRect(0, 0, view.w, view.h); w.save(); w.translate(-X, -Y); w.drawImage(art.river, 0, RIVER.from);
  for (const s of [0, RIVER.width * 2]) if (s ? X + view.w > RIVER.width : X < 0) { w.save(); w.translate(s, 0); w.scale(-1, 1); w.drawImage(art.river, 0, RIVER.from); w.restore(); }
  if (Y + view.h > 290) { w.fillStyle = '#8cbf63'; w.fillRect(X, 290, view.w, view.h); }
  // moving light on the water, the waterfall, and rain rings
  w.fillStyle = '#e6fbf6'; for (let i = 0; i < 64; i++) { const t = (clock * 0.22 + i * 0.618) % 1, a = Math.sin(t * Math.PI), x = (i * 97.3) % RIVER.width, y = 126 + ((i * 41) % 92); if (a > 0.45 && !(x > 244 && x < 390 && i % 2)) { w.globalAlpha = 0.5; w.fillRect(Math.round(x + t * 6), y, Math.round(2 + a * 5), 1); } } w.globalAlpha = 1;
  if (X < 90) { w.fillStyle = '#f4fffc'; for (let i = 0; i < 16; i++) { const q = (clock * 1.5 + i * 0.37) % 1; w.fillRect(48 + ((i * 11) % 38), Math.round(82 + q * 42), 1, 5); } for (let i = 0; i < 9; i++) { const q = (clock * 0.9 + i * 0.29) % 1; w.fillRect(Math.round(46 + ((i * 17) % 42)), Math.round(131 - q * 5), 2, 1); } }
  if (WEATHER[G.sky.k].drops) { w.fillStyle = '#d6eff2'; const n = WEATHER[G.sky.k].drops * 16; for (let i = 0; i < n; i++) { const t = (clock * 1.1 + i * 0.37) % 1, s = Math.floor(clock * 1.1 + i * 0.37); w.globalAlpha = 0.7 * (1 - t); oval(w, ((i * 131 + s * 57) % RIVER.width), 130 + ((i * 37 + s * 23) % 88), 1 + t * 5, 0.5 + t * 2); } w.globalAlpha = 1; }
  for (const q of r.rings) { w.globalAlpha = 0.8 * (1 - q.t / 1.4); w.fillStyle = '#f4fffc'; oval(w, q.x, q.y + 1, 4 + q.t * 13, 1.5 + q.t * 4); } w.globalAlpha = 1;
  w.restore(); if (night) drawNight(X, Y, [], RIVER_NIGHT);
  drawAir(X, Y); ctx.save(); ctx.translate(-X, -Y); drawLine(X, Y); drawFx(ctx); ctx.restore(); if (bite) drawBite(ctx);
}
const RIVER_NIGHT = { guests: () => [], wild: () => [], extras: () => [], glow: () => false };
function drawLine(X, Y) { // the rod in her hands, and the line to the float
  const r = river, c = r.cast, mid = X + view.w / 2, want = { x: clamp(c ? mid + (c.x - mid) * 0.5 : mid + 20, X + 30, X + view.w - 60), y: Y + view.h - 74 };
  if (!r.tip) r.tip = { ...want }; r.tip.x += (want.x - r.tip.x) * 0.12; r.tip.y = want.y; let tx = r.tip.x, ty = r.tip.y + Math.round(Math.sin(clock * 1.2));
  if (r.step === 'fly') { const q = r.t / 0.55; ty += Math.round(-14 * Math.sin(Math.min(1, q * 1.6) * Math.PI)); tx += Math.round(18 * Math.cos(q * Math.PI) * (1 - q)); } if (r.step === 'bite' || bite) ty += 5 + Math.round(Math.sin(clock * 20));
  const line = (x, y, sag) => { ctx.fillStyle = G.night ? '#cfe0ee' : '#fffbe9'; const n = Math.ceil(Math.hypot(x - tx, y - ty)); for (let i = 0; i <= n; i++) { const t = i / n; ctx.fillRect(Math.round(tx + (x - tx) * t), Math.round(ty + (y - ty) * t + Math.sin(t * Math.PI) * sag), 1, 1); } };
  if (c) {
    let x = c.x, y = c.y, on = null; if (r.step === 'fly') { const q = Math.min(1, r.t / 0.55); x = tx + (c.x - tx) * q; y = ty + (c.y - ty) * q - Math.sin(q * Math.PI) * 46; } if (r.step === 'up') { const q = Math.min(1, r.t / 0.6); y = c.y - q * 26; x = c.x + (tx - c.x) * q * 0.3; on = r.next.trash; }
    const dip = r.step === 'wait' ? Math.round(Math.sin(clock * 2.4) * 1) : r.step === 'bite' || bite ? 4 + Math.round(Math.sin(clock * 16) * 2) : 0; line(x, y - 9 + dip, r.step === 'fly' ? 2 : 9);
    if (r.step === 'up' || r.step === 'fly') put(ctx, 'bob', x, y); else { const s = SPRITES.bob, h = s[3] - Math.max(0, dip + 4); if (h > 0) ctx.drawImage(art.sprites, s[0], s[1], s[2], h, Math.round(x) - s[4], Math.round(y) - s[5] + dip, s[2], h); ctx.fillStyle = '#e6fbf6'; ctx.fillRect(Math.round(x) - 6, Math.round(y) + 2, 12, 1); }
    if (on) put(ctx, 'r_' + on, x, y + 8 + (SPRITES['r_' + on][3] >> 1)); if (r.step === 'bite') { put(ctx, 'ui_bubble2', x, y - 14 + Math.round(Math.sin(clock * 9))); put(ctx, 'ui_fish', x, y - 23 + Math.round(Math.sin(clock * 9))); }
  } else line(tx - 2, ty + 26, 0), put(ctx, 'bob', tx - 2, ty + 32);
  put(ctx, 'rod', tx, ty);
}
