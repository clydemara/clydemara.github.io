'use strict';
// Buttons, cards, windows and fingers. The rules live in game.js, the drawing in draw.js.
const $ = (id) => document.getElementById(id);
const ui = { mode: 'title', toast: null, seed: null, item: null, show: null, card: null, tab: 'sell', pick: null, deal: null, queue: [], drag: null, known: {}, hud: 0, line: '', lid: 0 };
const ic = (n, more = '') => { const s = SPRITES[n]; return s ? `<i class="ic ${more}" style="--x:${s[0]};--y:${s[1]};--w:${s[2]};--h:${s[3]}"></i>` : ''; };
const coin = (n) => `<span class="price">${ic('ui_coin')}${n}</span>`;
const crops = {}, crop = (n) => { // the fullest part of a big drawing, at its real size, for a small button
  const s = SPRITES[n]; if (!s) return ''; if (crops[n]) return crops[n];
  const w = Math.min(s[2], 46), h = Math.min(s[3], 24); let best = -1, bx = (s[2] - w) >> 1, by = (s[3] - h) >> 1;
  if (solid) for (let y = 0; y <= s[3] - h; y += 3) for (let x = 0; x <= s[2] - w; x += 3) {
    let c = 0; for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) { const a = solid.a[(s[1] + y + j) * solid.w + s[0] + x + i]; if (a) c += 10 - Math.abs(i - w / 2) * 0.2 - Math.abs(j - h / 2) * 0.2; }
    if (c > best) { best = c; bx = x; by = y; }
  }
  return (crops[n] = `<i class="ic" style="--x:${s[0] + bx};--y:${s[1] + by};--w:${w};--h:${h}"></i>`);
};
const fill = (e, html) => { if (e.dataset.was !== html) { e.dataset.was = html; e.innerHTML = html; } };
const btn = (act, words, look = '', more = '') => `<button class="btn ${look}" data-do="${act}" ${more}>${words}</button>`;
const a_ = (w) => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
const hearts = (n) => `<span class="hearts" role="img" aria-label="${n} of 3 hearts">${[1, 2, 3].map((i) => ic(i <= n ? 'ui_heart' : 'ui_heart0')).join('')}</span>`;
const SWATCH = { wood: '#b97f55', white: '#fff4e0', brick: '#c9644f', teal: '#5aa58c', rose: '#ee93a8', clay: '#d98458', blue: '#7fb0dc', yellow: '#f6cf63', lilac: '#b79bd8', stone: '#b9b6ae', green: '#6fae62', navy: '#4a6596' };

// ---- words at the top: one thing at a time ----
function say(text, kind = 'good', spot = null) { ui.toast = { text, kind, spot, left: kind === 'bad' ? 6 : kind === 'hint' ? 5 : 3.8 }; ui.hud = 0; }
function gift(words) { ui.queue.push({ pic: 'i_keladi_pink', head: 'A small gift', text: words, ok: 'Thank you' }); }
function levelUp(l, fresh, coins) { ui.queue.push({ pic: 'ui_star', head: `Level ${l}!`, text: `You get ${coins} coins.${fresh.length ? ` New in the shop: ${fresh.slice(0, 4).join(', ')}${fresh.length > 4 ? ' and more' : ''}.` : ''}`, ok: 'Lovely' }); }
const shown = (x, y) => { const p = toPage(x, y); return p.x > 40 && p.x < innerWidth - 130 - (view.side || 0) * view.u && p.y > 60 && p.y < innerHeight - 16 - (view.lift || 0) * view.u; };
function worstPlant() { let w = null; for (const [p, it, i] of plants()) if (p.g < 4 && !p.dead && p.need && (!w || p.h < w[0].h || (p.h === w[0].h && p.t < w[0].t))) w = [p, it, i]; return w; }
const pick_ = (L) => L[Math.floor(G.playSeconds / 60) % L.length]; // the same words for a while
function banner() {
  if (ui.mode === 'bite') return { kind: bite.mood === 'oops' ? 'warn' : bite.mood === 'hint' ? 'hint' : 'good', html: `<span class="grow">${bite.words}</span>` };
  if (ui.mode === 'hunt') return { kind: hunt.mood === 'oops' ? 'warn' : hunt.mood === 'now' || hunt.mood === 'won' ? 'good' : 'hint', html: `<span class="grow">${hunt.words}</span>` };
  if (ui.toast) { const t = ui.toast; return { kind: t.kind === 'bad' ? 'warn' : t.kind, html: `<span class="grow">${t.text}</span>${t.spot && !shown(t.spot.x, t.spot.y) && ui.mode === 'garden' ? btn('see', 'Show me', '', `data-x="${Math.round(t.spot.x)}" data-y="${Math.round(t.spot.y)}"`) : ''}` }; }
  if (ui.mode === 'plant') return { kind: 'hint', html: ui.seed ? `<span>Tap a glowing spot to plant your ${plantName(unkey(ui.seed), true)}.</span>` : '<span>Choose a seed.</span>' };
  if (ui.mode === 'decorate') return { kind: 'hint', html: ui.item ? (ui.fresh ? '<span>Drag it where you like it. Then tap Done.</span>' : '<span>Drag it to move it. Choose its colours here.</span>') : '<span>Tap anything to change it. Drag to move it.</span>' };
  if (ui.mode === 'river') { const q = waiting(); return { kind: 'hint', html: river.step === 'look' ? `<span>${q < 1 ? pick_(QUIET_SAID) : 'Tap the water to throw your line.'}<small>${q < 1 ? '' : 'Drag to look along the river.'}</small></span>` : '<span>Wait for it…</span>' }; }
  if (ui.mode !== 'garden') return null;
  if (demo) return { kind: 'hint', html: '<span>An example of a full garden. Your own is safe.</span>' };
  if (G.cantSave && !window.claudeSaves) return { kind: 'warn', html: '<span class="grow">This browser cannot keep your garden. Please save a copy.</span>' + btn('backup', 'Save') };
  const w = worstPlant(); if (w && w[0].h <= 1) { const s = spotOf(w[1], w[2]); return { kind: 'warn', html: `<span class="grow">Your ${plantName(w[0])} will die soon! It ${NEEDS[w[0].need].short}.</span>${shown(s.x, s.y - 10) ? '' : btn('see', 'Show me', '', `data-x="${s.x}" data-y="${s.y}"`)}` }; }
  const k = danger(), open_ = k && [...plants()].filter(([p, it]) => atRisk(p, it, k)); if (k && open_.length) { const s = spotOf(open_[0][1], open_[0][2]), W = WEATHER[k]; return { kind: WEATHER[G.sky.k].hard ? 'warn' : 'good', html: `${ic('ui_w_' + k)}<span class="grow">${WEATHER[G.sky.k].hard ? W.say : W.soon} ${W.todo}</span>${open_.some(([p, it, i]) => { const q = spotOf(it, i); return shown(q.x, q.y); }) ? '' : btn('see', 'Show me', '', `data-x="${s.x}" data-y="${s.y}"`)}` }; }
  if (k && !WEATHER[G.sky.k].hard) return { kind: 'good', html: `${ic('ui_w_' + k)}<span>${WEATHER[k].soon} Your garden is ready.</span>` };
  if (w && (G.count.cared || 0) < 3) return { kind: 'hint', html: `${ic('ui_' + NEEDS[w[0].need].bubble)}<span>Your ${plantName(w[0])} ${NEEDS[w[0].need].short}. Tap it.</span>` };
  const q = currentWish(), d = wishDone(q); return { kind: 'hint', html: `${ic('ui_star')}<span class="grow">${q.text}<small>${q.hint}</small></span>${q.n > 1 ? `<span class="n">${d} of ${q.n}</span>` : ''}` };
}
function refresh(force) {
  const m = ui.mode, garden_ = m === 'garden'; document.body.dataset.mode = m;
  $('hud').hidden = m === 'title'; $('purse').hidden = m === 'hunt' || m === 'bite' || demo; $('side').hidden = !garden_ || demo; $('small').hidden = !(garden_ || m === 'river') || demo; $('done').hidden = !(m === 'decorate' || m === 'plant' || m === 'hunt' || m === 'river' || m === 'bite' || (garden_ && demo));
  const asking = river ? [...plants()].filter(([p]) => p.g < 4 && !p.dead && p.need).length : 0;
  fill($('done'), m === 'river' ? `Back to the garden${asking ? `<span class="num" aria-label="${asking} plants need you">${asking}</span>` : ''}` : m === 'bite' ? 'Let it go' : m === 'hunt' ? (hunt.over ? 'Back to the garden' : 'Let it go') : m === 'plant' ? 'Close' : demo && garden_ ? 'Back to my garden' : 'Done'); $('done').className = 'btn ' + (m === 'bite' || (m === 'hunt' && !hunt.over) ? '' : 'green');
  const l = level(), a = xpFor(l), b = xpFor(l + 1), f = forecast();
  fill($('coins'), `${ic('ui_coin')}<span>${G.coins}</span>`); fill($('level'), `${ic('ui_star')}<span>${l}</span><span class="bar"><i style="width:${Math.round(((G.xp - a) / (b - a)) * 46)}px"></i></span>`); $('level').setAttribute('aria-label', `Level ${l}`);
  fill($('weather'), `${ic('ui_w_' + G.sky.k)}<span>${WEATHER[G.sky.k].name}</span>${f ? `<span class="next">${ic('ui_w_' + f)}</span>` : ''}`);
  const seeds = Object.values(G.seeds).reduce((x, y) => x + y, 0), goods = Object.values(G.cuts).reduce((x, y) => x + y, 0) + Object.values(G.friends).reduce((x, y) => x + y, 0);
  fill($('bShop'), `${ic('ui_stall')}<span>Shop</span>${goods ? `<span class="num" aria-label="${goods} things to sell">${goods}</span>` : ''}`); fill($('bPlant'), `${ic('ui_seeds')}<span>Plant</span>${seeds ? `<span class="num green" aria-label="${seeds} seeds">${seeds}</span>` : ''}`); fill($('bDeco'), `${ic('ui_brush')}<span>Decorate</span>`); fill($('bRiver'), `${ic('ui_rod')}<span>River</span>`);
  fill($('bNight'), ic(G.night ? 'ui_sun' : 'ui_moon')); $('bNight').setAttribute('aria-label', G.night ? 'Make it day' : 'Make it evening');
  const n = banner(); $('banner').hidden = !n; if (n) { $('banner').className = 'frame ' + n.kind + (demo && m === 'garden' ? ' left' : ''); fill($('banner'), n.html); if (ui.line !== n.html) { ui.line = n.html; } }
  const H = m === 'hunt' ? hunt : m === 'bite' ? bite : null; $('pips').hidden = !H || !!H.over; if (H) { const w = m === 'bite' ? H : H.way; fill($('pips'), (w.need > 1 ? `<span>${Array.from({ length: w.need }, (_, i) => `<i class="dot ${i < H.good ? 'on' : ''}"></i>`).join('')}</span>` : '') + `<span>Tries ${Array.from({ length: w.lives }, (_, i) => ic(i < w.lives - H.bad ? 'ui_heart' : 'ui_heart0')).join('')}</span>`); }
  $('keys').hidden = !(m === 'hunt' && hunt.way.keys && !hunt.over); if (!$('keys').hidden) for (let i = 0; i < 3; i++) { const e = $('key' + i); e.classList.toggle('lit', hunt.lit === i); e.disabled = hunt.step !== 'play'; }
}

// ---- cards at the bottom of the garden ----
function sheet(html, cls = '') {
  const e = $('sheet'), was = view.lift || view.side || 0; e.hidden = !html; e.className = 'frame ' + cls; if (html) fill(e, html);
  if (html && !was) ui.camY = cam.y;
  const beside = !!html && cls === 'beside'; view.lift = html && !beside ? e.offsetHeight / view.u + 6 : 0; view.side = beside ? e.offsetWidth / view.u + 6 : 0; document.body.classList.toggle('besides', beside);
  if (!html && was && ui.camY != null) { cam.tx = cam.x; cam.ty = ui.camY; ui.camY = null; } // glide back to where she was looking
}
function setMode(m) { ui.mode = m; play.paused = m !== 'garden' && m !== 'river'; if (m === 'garden' || m === 'river') { ui.item = ui.seed = ui.card = ui.show = null; ui.fresh = false; sheet(''); } ui.hud = 0; refresh(); }
const closeX = (act = 'close') => btn(act, ic('ui_cross'), 'x', 'aria-label="Close"');

function seedTray() {
  const list = Object.entries(G.seeds).filter(([, n]) => n > 0); ui.mode = 'plant'; play.paused = true; if (ui.seed && !(G.seeds[ui.seed] > 0)) ui.seed = null;
  if (!list.length) { sheet(`<div class="row"><div class="grow" style="padding-left:6px">You have no seeds yet. Jinit sells them in her shop.</div>${btn('shop:seeds', `${ic('ui_stall')} Shop`, 'green')}</div>`); return refresh(); }
  if (list.length === 1 && !ui.seed) ui.seed = list[0][0];
  sheet(`<div class="strip seedrow">${list.map(([k, n]) => { const u = unkey(k); return `<button class="tile ${ui.seed === k ? 'on' : ''}" data-do="seed:${k}"><span class="pic">${ic('i_' + k)}</span><span class="two">${cap(plantName(u))}<small>${Object.keys(PLANTS[u.s].colours).length > 1 ? PLANTS[u.s].colours[u.c][1] : '&nbsp;'}</small></span><span class="num">${n}</span></button>`; }).join('')}<button class="tile" data-do="shop:seeds"><span class="pic">${ic('ui_stall')}</span><span class="two">More<small>seeds</small></span></button></div>`); refresh(); if (ui.seed) checkSpots();
}
const freeSpots = (s) => garden().items.flatMap((it) => it.p.map((p, i) => (!p && THINGS[it.k].slots && it.k !== 'tree' && fits(s, THINGS[it.k].slots[i][0]) ? [it, i] : null)).filter(Boolean));
function checkSpots() { // is there a free place for this seed? If not, say what to do.
  const s = unkey(ui.seed).s, P = PLANTS[s], L = freeSpots(s);
  if (P.kind === 'tree') { say('Tap the grass where your tree should grow.', 'hint'); return; }
  if (!L.length) { const need = { bed: 'bed', arch: 'arch', pond: 'pond' }[P.kind], have = garden().items.some((i) => i.k === need); say(have ? `Every place for ${a_(P.name)} is full. Buy one more ${THINGS[need].name} in the shop.` : `${cap(a_(P.name))} needs ${a_(THINGS[need].name)}. Jinit sells one.`, 'hint'); return; }
  if (!L.some(([it, i]) => { const q = spotOf(it, i); return shown(q.x, q.y); })) { const q = spotOf(...L[0]); lookAt(q.x, q.y); }
}
function plantAt(it, i) { const k = ui.seed; if (!k || it.p[i] || !fits(unkey(k).s, THINGS[it.k].slots[i][0])) return false; plantSeed(k, it, i); if (!Object.values(G.seeds).some((n) => n > 0)) setMode('garden'); else { if (!(G.seeds[k] > 0)) ui.seed = null; seedTray(); } return true; }
function plantTree(x, y) {
  const it = makeThing('tree', Math.round(x), Math.round(y)), r = nearestRoom(it, it.x, it.y); if (!r) { say('There is no room for a tree. Move something first.', 'hint'); return; }
  it.x = r.x; it.y = r.y; garden().items.push(it); plantSeed(ui.seed, it, 0); if (Object.values(G.seeds).some((n) => n > 0)) { ui.seed = null; seedTray(); } else setMode('garden');
}

function openCard(p, it, i) { ui.card = [p, it, i]; ui.mode = 'card'; play.paused = true; drawCard(); const s = spotOf(it, i); lookAt(s.x, s.y - 12); refresh(); }
const STAGE = ['', 'Just planted', 'Small', 'Nearly grown', 'Grown'];
function drawCard() {
  const [p, it, i] = ui.card, P = PLANTS[p.s], name = cap(plantName(p, true)), k = danger(), risk = k && atRisk(p, it, k), W = k && WEATHER[k];
  const stage = `<span class="steps4" aria-hidden="true">${[1, 2, 3, 4].map((n) => `<i class="${p.g >= n ? 'on' : ''}"></i>`).join('')}</span>`;
  if (p.g >= 4) {
    const wait = Math.max(0, (p.ready || 0) - now()), m = Math.ceil(wait / 60000), what = P.fruit ? P.fruit[0] : 'cutting';
    return sheet(`${closeX()}<div class="row sick"><div class="pic">${ic('i_' + key(p))}</div><div class="grow"><h2>${name}</h2><div class="soft">${wait > 0 ? `New ${what} in about ${m} minute${m === 1 ? '' : 's'}. It can never die.` : 'It is grown. It can never die.'}</div></div></div><div class="fact">${P.fact}</div><div class="row wrap acts">${btn('cut', `${ic('ui_shears')} Take ${what}`, wait > 0 ? 'grey' : 'green', wait > 0 ? 'disabled' : '')}${btn('sellplant', `${ic('ui_stall')} Sell the whole plant`)}</div>`, 'care');
  }
  if (!p.need) {
    const go = risk ? btn('guard', `${ic('ui_' + CARE[W.guard].icon)} ${W.guard === 'tie' ? 'Tie it up now' : 'Cover it now'}`, 'green') : '', safe = k && outside(it) && !risk;
    return sheet(`${closeX()}<div class="row sick"><div class="pic">${ic('i_' + key(p))}</div><div class="grow"><h2>${name}</h2><div class="soft">${STAGE[p.g]} ${stage} ${hearts(p.h)}</div></div></div><div class="fact">${risk ? `${W.hard && WEATHER[G.sky.k].hard ? W.say : W.soon} ${W.guard === 'tie' ? 'A stick keeps it standing.' : 'A cover keeps it safe.'}` : safe ? 'It is safe from the weather.' : 'It is happy now. Come when you see a bubble above it.'}</div>${go ? `<div class="row wrap acts">${go}</div>` : ''}`, 'care');
  }
  const N = NEEDS[p.need];
  sheet(`${closeX()}<div class="row sick"><div class="pic">${ic('ui_' + N.bubble)}</div><div class="grow"><h2>${N.say}</h2><div class="soft">${name} ${hearts(p.h)}</div></div></div><div class="btns">${Object.entries(CARE).map(([c, C]) => `<button class="btn ${(G.count.cared || 0) < 2 && c === N.care ? 'green' : ''}" data-do="care:${c}"><span class="pic">${ic('ui_' + C.icon)}</span><span>${C.button}</span></button>`).join('')}</div>`, 'care');
}

// ---- decorating ----
function decorate(it = null) { ui.mode = 'decorate'; play.paused = true; ui.item = it; ui.show = null; decoSheet(); if (it) showThing(it); refresh(); }
function showThing(it) { // the whole thing in the free part of the screen, its roof included
  const h = (THINGS[it.k].tall || (SPRITES[`${it.k}_${it.c}`] || [0, 0, 0, 40])[3]), free = view.h - (view.lift || 0), top = 58 / view.u;
  lookAt(it.x, it.y); cam.ty = it.y + 8 - h / 2 - top - (free - top) / 2;
}
function decoSheet() {
  const it = ui.item; if (!it) {
    const B = G.box; return sheet(B.length ? `<div class="soft" style="padding:0 4px">In your box</div><div class="strip">${B.map((b, n) => `<button class="tile" data-do="unbox:${n}"><span class="pic">${ic('t_' + b.k)}</span><span>${cap(THINGS[b.k].name)}</span></button>`).join('')}</div>` : '');
  }
  const T = THINGS[it.k], S = ui.show, cols = Object.entries(T.colours), ex = Object.entries(T.extras), name = it.k === 'tree' ? plantName(it.p[0]) : T.name;
  const mine = (c) => coloursOf(it.k).includes(c), tile = (kind, id, pic, words, own, on, price) => `<button class="tile deco ${on ? 'on' : ''}" data-do="try:${kind}:${id}">${pic}<span>${words}</span>${on && own ? '<small>On</small>' : own ? '<small>Yours</small>' : coin(price)}</button>`;
  const buy = S && !S.own ? btn('paint', `Buy for ${S.price} ${ic('ui_coin')}`, G.coins >= S.price ? 'green' : 'grey') : '';
  sheet(`<div class="row head"><h2 class="grow">${cap(name)}</h2>${buy}${buy ? '' : `${btn('turn', `${ic('ui_flip')} Turn`)}${it.k === 'tree' ? '' : btn('away', `${ic('ui_box')} Put away`)}`}</div>${cols.length || ex.length ? `<div class="strip">${ex.map(([e, [w, pr]]) => tile('e', e, `<span class="cut">${crop(`${it.k.startsWith('pot') ? 'pot' : it.k}+${e}`)}</span>`, w, it.own.includes(e), S && S.kind === 'e' && S.id === e ? true : it.on.includes(e), pr)).join('')}${cols.map(([c, w]) => tile('c', c, `<span class="sw" style="background:${SWATCH[c] || '#ccc'}"></span>`, w, mine(c), S && S.kind === 'c' ? S.id === c : it.c === c, T.paint)).join('')}</div>` : ''}`, innerHeight < 560 && innerWidth > innerHeight ? 'beside' : '');
}
function tryOn(kind, id) {
  const it = ui.item, T = THINGS[it.k]; sound.tap();
  if (kind === 'c') { if (coloursOf(it.k).includes(id)) { it.c = id; ui.show = null; save(); } else ui.show = ui.show && ui.show.id === id ? null : { kind, id, price: T.paint }; } else if (it.own.includes(id)) { it.on = it.on.includes(id) ? it.on.filter((e) => e !== id) : [...it.on, id]; ui.show = null; save(); } else ui.show = ui.show && ui.show.id === id ? null : { kind, id, price: T.extras[id][1] };
  decoSheet(); refresh();
}
function buyLook() {
  const it = ui.item, S = ui.show; if (!S) return; if (G.coins < S.price) { sound.no(); say(`You need ${S.price - G.coins} more coins for this.`, 'hint'); return refresh(); }
  G.coins -= S.price; if (S.kind === 'c') { (G.colours[it.k] = G.colours[it.k] || []).push(S.id); it.c = S.id; } else { it.own.push(S.id); it.on.push(S.id); } count('pretty'); addXp(3); sound.grown(); puff(it.x, it.y - 20, 'spark', 10); ui.show = null; save(); say(S.kind === 'c' ? `Lovely. Every ${THINGS[it.k].name} can be ${THINGS[it.k].colours[S.id].toLowerCase()} now.` : 'Lovely. It is yours now.', 'good'); decoSheet(); refresh();
}
function putAway() { const it = ui.item; if (it.p.some((p) => p && !p.dead)) { sound.no(); say('A plant lives in it. Sell the plant first, or move it as it is.', 'hint'); return refresh(); } it.p = it.p.map(() => null); garden().items = garden().items.filter((o) => o !== it); G.box.push(it); sound.tap(); save(); decorate(null); say('It waits in your box. Tap Decorate to take it out.', 'good'); }
function placeNew(it) { const r = nearestRoom(it, Math.round(cam.x + view.w / 2 - 20), 236); if (!r) return false; it.x = r.x; it.y = r.y; garden().items.push(it); return true; }

// ---- Jinit and David ----
function openShop(tab = 'sell') { ui.mode = 'shop'; ui.tab = tab; ui.pick = ui.deal = null; ui.words = tab === 'animals' ? pick(DAVID.hello) : pick(JINIT.hello); ui.mood = 0; play.paused = true; sheet(''); $('shop').hidden = false; drawShop(); refresh(); }
function closeShop() { $('shop').hidden = true; setMode('garden'); }
const sellable = () => { const m = {}; for (const [p, it, i] of plants()) if (p.g >= 4) (m[key(p)] = m[key(p)] || []).push([it, i]); return m; };
function drawShop() {
  const t = ui.tab, d = ui.deal, david = t === 'animals'; let body = '', foot = '';
  $('keeper').src = `img/${david ? 'david' : 'jinit'}${david ? (ui.mood ? 1 : 0) : ui.mood}.png`; $('keeper').alt = david ? 'David, with his straw hat and net' : 'Jinit in her shop';
  const tabs = [['sell', 'Sell'], ['seeds', 'Seeds'], ['things', 'Things'], ['animals', 'David']];
  if (d) {
    const q = d.what.plant ? plantName(d.what.plant[0].p[d.what.plant[1]], true) : Object.keys(d.what.cuts).length > 1 ? `${d.n} cuttings` : `${d.n} ${cutName(Object.keys(d.what.cuts)[0], d.n)}`;
    body = `<div class="deal"><div class="showit">${(d.what.plant ? [key(d.what.plant[0].p[d.what.plant[1]])] : Object.keys(d.what.cuts).slice(0, 5)).map((k) => ic('i_' + k)).join('')}</div><div>${d.what.plant ? `The whole ${q}` : q}</div><div class="big">${coin(d.offer)}</div><div class="row wrap mid">${btn('deal', 'Sell', 'green')}${d.last ? '' : btn('more', 'Ask for more', 'pink')}${btn('nodeal', 'Not now')}</div>${d.what.plant && !d.asks ? '<small class="soft">Jinit takes the plant. Its bed stays yours.</small>' : d.last ? '' : '<small class="soft">She may say no and pay a little less.</small>'}</div>`;
  } else if (t === 'sell') {
    const cuts = Object.entries(G.cuts).filter(([, n]) => n > 0), whole = Object.entries(sellable()), total = cuts.reduce((x, [, n]) => x + n, 0), want = (k) => (k === G.want ? `<span class="wantm">${ic('ui_star')}</span>` : '');
    body = `<div class="scroll goods">${cuts.length ? `<h3>Cuttings${cuts.length > 1 ? btn('sellall', `Sell all ${total}`, 'green') : ''}</h3>` + cuts.map(([k, n]) => `<button class="tile" data-do="sellcut:${k}"><span class="pic">${ic('i_' + k)}</span><span>${cap(cutName(k, 2).replace(' cuttings', ''))}</span><span class="num">${n}</span>${want(k)}</button>`).join('') : ''}${whole.length ? '<h3>Whole plants</h3>' + whole.map(([k, L]) => `<button class="tile" data-do="sellwhole:${k}"><span class="pic">${ic('i_' + k)}</span><span>${cap(plantName(unkey(k), true))}</span>${L.length > 1 ? `<span class="num">${L.length}</span>` : ''}${want(k)}</button>`).join('') : ''}${cuts.length || whole.length ? '' : '<p class="none">Nothing to sell yet. Grow a plant first, then bring her a cutting or the whole plant.</p>'}</div>`;
    if (G.want) foot = `<div class="buy"><span class="pic">${ic('ui_star')}</span><span class="grow">Today she wants ${a_(plantName(unkey(G.want), true))}. She pays more for it.</span></div>`;
  } else if (t === 'seeds') {
    const l = level(); ui.kind = ui.kind || 'small'; body = `<div class="kinds">${Object.entries(GROUPS).map(([g, w]) => `<button class="btn ${ui.kind === g ? 'on' : ''}" data-do="kind:${g}">${w}</button>`).join('')}</div><div class="scroll goods seeds">${Object.entries(PLANTS).filter(([s]) => groupOf(s) === ui.kind).sort((a, b) => firstLevel(a[1]) - firstLevel(b[1])).map(([s, P]) => Object.entries(P.colours).map(([c, [lv, w]]) => { const k = `${s}_${c}`, ok = lv <= l; return !ok && lv > l + 3 ? '' : `<button class="tile ${ok ? '' : 'off'} ${ui.pick === k ? 'on' : ''}" data-do="pick:${k}"><span class="pic">${ic('i_' + k)}</span><span>${cap(P.name)}</span><small>${w}</small>${ok ? coin(P.seed) : `<span class="price">${ic('ui_lock')}Level ${lv}</span>`}</button>`; }).join('')).join('')}</div>`;
    if (ui.pick && PLANTS[unkey(ui.pick).s]) { const u = unkey(ui.pick), P = PLANTS[u.s], lv = P.colours[u.c][0], ok = lv <= l; foot = `<div class="buy"><span class="grow">${ok ? `${P.size}. ${paceOf(P)} ${{ bed: P.pot ? 'For a bed or a pot.' : 'For a flower bed.', arch: 'For a garden arch.', pond: 'For a pond.', tree: 'Grows in the grass.' }[P.kind]}${G.seeds[ui.pick] ? ` You have ${G.seeds[ui.pick]}.` : ''}` : `She sells this at level ${lv}.`}</span>${ok ? btn('buyseed', `Buy for ${P.seed} ${ic('ui_coin')}`, G.coins >= P.seed ? 'green' : 'grey') : ''}</div>`; }
  } else if (t === 'things') {
    const l = level(); body = `<div class="scroll goods">${Object.entries(THINGS).filter(([, T]) => T.level < 50).map(([k, T]) => { const ok = T.level <= l; return `<button class="tile ${ok ? '' : 'off'} ${ui.pick === k ? 'on' : ''}" data-do="pick:${k}"><span class="pic">${ic('t_' + k)}</span><span>${cap(T.name)}</span>${ok ? coin(priceOf(k)) : `<span class="price">${ic('ui_lock')}Level ${T.level}</span>`}</button>`; }).join('')}</div>`;
    if (ui.pick && THINGS[ui.pick]) { const T = THINGS[ui.pick], ok = T.level <= l, p = priceOf(ui.pick); foot = `<div class="buy"><span class="grow">${ok ? `${T.about}.${Object.keys(T.extras).length ? ' You can decorate it later.' : ''}` : `She sells this at level ${T.level}.`}</span>${ok ? btn('buything', `Buy for ${p} ${ic('ui_coin')}`, G.coins >= p ? 'green' : 'grey') : ''}</div>`; }
  } else {
    const F = Object.entries(G.friends); body = `<div class="scroll goods">${F.length ? F.map(([k, n]) => `<button class="tile ${ui.pick === k ? 'on' : ''}" data-do="pick:${k}"><span class="pic">${ic(`a_${k}0`)}</span><span>${cap(friendName(k))}</span>${coin(ANIMALS[unkey(k).s].pay)}${n > 1 ? `<span class="num">${n}</span>` : ''}</button>`).join('') : `<p class="none">Animals visit your garden now and then. Tap one to catch it, and bring it to David. He keeps them on his little farm.</p>`}</div>`;
    if (ui.pick && G.friends[ui.pick]) foot = `<div class="buy"><span class="grow">${ANIMALS[unkey(ui.pick).s].fact}</span>${btn('sellfriend', `Sell for ${ANIMALS[unkey(ui.pick).s].pay} ${ic('ui_coin')}`, 'green')}</div>`;
  }
  const at = $('desk').querySelector('.scroll'), top = at && ui.drawn === t ? at.scrollTop : 0; ui.drawn = t;
  fill($('desk'), `${closeX('closeshop')}<div class="tabs" role="tablist">${tabs.map(([k, w]) => `<button class="btn ${t === k ? 'green' : ''}" role="tab" aria-selected="${t === k}" data-do="tab:${k}">${w}</button>`).join('')}<span class="price mine">${ic('ui_coin')}${G.coins}</span></div><div class="says" aria-live="polite">${ui.words}</div>${body}${foot}`);
  const s = $('desk').querySelector('.scroll'); if (s) s.scrollTop = top;
}
function shopSay(words, mood = 0) { ui.words = words; ui.mood = mood; }
const firstLevel = (P) => Math.min(...Object.values(P.colours).map((c) => c[0]));
const paceOf = (P) => { const s = P.cares * P.gap; return s < 120 ? 'Grows quickly.' : s < 260 ? 'Takes its time.' : s < 600 ? 'Grows slowly.' : 'Grows very slowly.'; };
function startDeal(what) { ui.deal = makeDeal(what); shopSay(ui.deal.words, ui.deal.mood); sound.tap(); drawShop(); }
function buySeed() { const k = ui.pick, P = PLANTS[unkey(k).s]; if (G.coins < P.seed) { sound.no(); shopSay(JINIT.poor[G.coins % 2], 2); return drawShop(); } G.coins -= P.seed; G.seeds[k] = (G.seeds[k] || 0) + 1; count('seeds'); sound.coin(); shopSay(pick(JINIT.seed), 1); save(); drawShop(); }
function buyThing() {
  const k = ui.pick, p = priceOf(k); if (G.coins < p) { sound.no(); shopSay(JINIT.poor[G.coins % 2], 2); return drawShop(); } const it = makeThing(k, 0, 0); if (!placeNew(it)) { G.nextId--; shopSay('Your garden is full, dear. Make room first.', 2); return drawShop(); }
  G.coins -= p; count('things'); addXp(Math.max(2, Math.round(p / 30))); sound.coin(); save(); $('shop').hidden = true; decorate(it); ui.fresh = true; refresh();
}

// ---- windows ----
function windowOpen(html, wide = true) { ui.mode = 'window'; play.paused = true; sheet(''); $('cover').hidden = false; $('win').className = 'frame window' + (wide ? '' : ' small'); fill($('win'), html); refresh(); const f = $('win').querySelector('button'); if (f) f.focus({ preventScroll: true }); }
function windowClose() { $('cover').hidden = true; setMode(river ? 'river' : 'garden'); }
const ask = (head, text, yes, act, no = 'Not now') => windowOpen(`<div class="head"><h2>${head}</h2></div><p>${text}</p><div class="row wrap acts">${btn(act, yes, 'green')}${btn('closewin', no)}</div>`, false);
function notice(n) { windowOpen(`<div class="row note"><span class="pic">${ic(n.pic)}</span><div class="grow"><h2>${n.head}</h2><p>${n.text}</p></div></div><div class="row acts">${btn('closewin', n.ok, 'green')}</div>`, false); }
function album(g) {
  ui.page = g = g || ui.page || 'small'; const tabs = `<div class="kinds">${[...Object.entries(GROUPS), ['visitors', 'Visitors']].map(([k, w]) => `<button class="btn ${g === k ? 'on' : ''}" data-do="pages:${k}">${w}</button>`).join('')}</div>`;
  const have = Object.keys(G.album).length, all = Object.values(PLANTS).reduce((n, P) => n + Object.keys(P.colours).length, 0);
  windowOpen(`${closeX('closewin')}<div class="head"><h2>Your album</h2><span class="soft">${have} of ${all} plants grown</span>${btn('book', `${ic('ui_fish')} Fish book`)}</div>${tabs}<div class="scroll pages">${g === 'visitors' ? '' : Object.entries(PLANTS).filter(([s]) => groupOf(s) === g).map(([s, P]) => { const any = Object.keys(P.colours).some((c) => G.album[`${s}_${c}`]); return `<h3><span>${cap(P.name)}</span><small>${any ? P.fact : P.size}</small></h3>` + Object.entries(P.colours).map(([c, [, w]]) => `<div class="tile ${G.album[`${s}_${c}`] ? '' : 'hid'}"><span class="pic">${ic(`i_${s}_${c}`)}</span><small>${G.album[`${s}_${c}`] ? w : '?'}</small></div>`).join(''); }).join('')}${g !== 'visitors' ? '' : `<h3><span>Visitors</span><small>They come now and then.</small></h3>${Object.entries(ANIMALS).map(([s, A]) => Object.keys(A.colours).map((c) => `<div class="tile ${G.met[`${s}_${c}`] ? '' : 'hid'}"><span class="pic">${ic(`a_${s}_${c}0`)}</span><small>${G.met[`${s}_${c}`] ? cap(friendName(`${s}_${c}`)) : '?'}</small></div>`).join('')).join('')}`}</div>`);
}
const standalone = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
function settings() {
  windowOpen(`${closeX('closewin')}<div class="head"><h2>Settings</h2></div><div class="scroll"><div class="list">${btn('sound', G.sound ? 'Sound is on' : 'Sound is off', G.sound ? 'green' : '')}${btn('help', 'How to play')}${btn('backup', 'Save a copy')}${btn('bring', 'Bring back a garden')}${btn('home', 'Put it on the Home Screen')}${btn('full', document.fullscreenElement ? 'Leave full screen' : 'Full screen')}${btn('demo', 'Look at a full garden')}</div><p class="soft" style="margin:12px 4px 0">${demo ? '' : saveWords()}</p>${demo ? '' : `<div class="apart">${btn('reset', 'Reset the game')}</div>`}</div>`);
}
// Two questions in plain words. The second one does not listen in its first moment, so a double tap changes nothing.
function askReset() {
  windowOpen(`<div class="head"><h2>Reset the game?</h2></div><div class="scroll"><p>You start again with a new, empty garden.</p><p><b>Your garden now:</b> ${describe(G)}.</p></div><div class="row wrap acts">${btn('closewin', 'Keep my garden', 'green')}${btn('reset2', 'Reset')}</div>`, false);
}
function askReset2() {
  ui.askedAt = performance.now();
  windowOpen(`<div class="head"><h2>Are you sure?</h2></div><div class="scroll"><p>Your plants, coins, album and fish book all start again from nothing.</p><p>Your old garden is put aside on this device. To get it back: Settings, Bring back a garden.</p></div><div class="row wrap acts sure">${btn('reset3', 'Yes, start again', 'red')}${btn('closewin', 'No, keep my garden', 'green')}</div>`, false);
}
function doReset(sure) {
  if (demo) return; if (!resetGarden(sure)) return windowOpen(`<div class="head"><h2>Save a copy first</h2></div><div class="scroll"><p>This browser has no room to put your old garden aside. Nothing was changed.</p><p>Save a copy, or your old garden cannot come back.</p></div><div class="row wrap acts">${btn('reset4', 'Reset without a copy', 'red')}${btn('closewin', 'Keep my garden')}${btn('backup', 'Save a copy', 'green')}</div>`, false);
  clearScreen(); windowClose(); say('A new garden. Tap Plant to begin.', 'good'); sound.good();
}
function clearScreen() { if (river) leaveRiver(); play.visitor = null; play.guests = []; play.fx = []; ui.queue = []; ui.item = null; ui.seed = null; ui.pick = null; ui.fish = null; ui.known = {}; air.k = air.was = G.sky.k; goHome(); }
const saveWords = () => (window.claudeSaves ? 'Your garden is saved by itself, on this page.' : G.cantSave ? 'This browser cannot keep your garden. Save a copy.' : 'Your garden is saved by itself, on this device.');
function help() {
  windowOpen(`${closeX('closewin')}<div class="head"><h2>How to play</h2></div><div class="scroll"><ol><li><b>Plant.</b> Tap Plant, choose a seed, tap a glowing bed.</li><li><b>Care.</b> A bubble means a young plant needs help. Tap the plant and give what it asks for.</li><li><b>Hearts.</b> A young plant has three hearts. If nobody helps, it loses them and dies. Nothing dies while the game is closed.</li><li><b>Grown plants never die.</b> Take cuttings again and again, or sell the whole plant.</li><li><b>Weather.</b> Cover young plants before hot sun and heavy rain. Tie them up before strong wind. Light rain waters them for you.</li><li><b>Visitors.</b> Tap an animal to catch it. David buys it. If it gets away, nothing is lost.</li><li><b>River.</b> Tap River, then tap the water. Each part of the river has its own fish. Sometimes nothing bites, and sometimes it is only a twig. Sell a catch to David, or keep up to 5 in your pond. Your fish book gives a hint for every one. Your plants wait while you fish.</li><li><b>Decorate.</b> Tap Decorate, then tap or drag anything.</li></ol><p>Swipe the garden to look around.</p></div>`);
}
const copyName = () => `mamas-maukab-garden-${today()}.txt`;
async function backup() {
  const text = await packCopy(G), head = `Mama's Maukab Garden, a copy from ${today()}. Keep this file. To bring the garden back: Settings, Bring back a garden.\n\n`; ui.copy = head + text;
  const file = window.File && new File([ui.copy], copyName(), { type: 'text/plain' }), share = file && navigator.canShare && navigator.canShare({ files: [file] }); ui.file = file;
  windowOpen(`${closeX('closewin')}<div class="head"><h2>Save a copy</h2></div><div class="scroll"><p>This keeps ${describe(G)}. Use it to get your garden back, or to carry it to your other tablet or phone.</p><div class="list">${share ? btn('sharefile', 'Send it or keep it', 'green') : ''}${btn('savefile', 'Save as a file', share ? '' : 'green')}${btn('copytext', 'Copy as text')}</div><p id="told" class="soft" role="status"></p></div>`);
}
function bring() { const old = oldGardens(); windowOpen(`${closeX('closewin')}<div class="head"><h2>Bring back a garden</h2></div><div class="scroll">${old.length ? `<p>Put aside when the game was reset:</p><div class="list one">${old.map((g, i) => btn(`old:${i}`, `${new Date(g.savedAt).toLocaleDateString('en', { month: 'short', day: 'numeric' })}: ${describe(g)}`)).join('')}</div><p style="margin-top:14px">Or choose the file you saved, or paste the copied text.</p>` : '<p>Choose the file you saved, or paste the copied text.</p>'}<div class="list">${btn('choosefile', 'Choose the file', 'green')}</div><p style="margin-top:10px"><label for="paste">Paste here</label></p><textarea id="paste" spellcheck="false" autocomplete="off"></textarea><div class="row acts">${btn('usepaste', 'Use this text')}</div><p id="told" class="soft" role="status"></p></div>`); }
function askOld(i) {
  const g = oldGardens()[i]; if (!g) return; ui.incoming = g; ui.old = i; if (demo || !hasProgress(G)) return useOld();
  windowOpen(`<div class="head"><h2>Bring this one back?</h2></div><div class="scroll"><p><b>The old garden:</b> ${describe(g)}.</p><p><b>Your garden now:</b> ${describe(G)}. It is put aside in the same place.</p></div><div class="row wrap acts">${btn('closewin', 'Keep this garden')}${btn('useold', 'Bring it back', 'green')}</div>`, false);
}
function useOld() {
  const all = oldGardens(), rest = all.filter((_, i) => i !== ui.old), here = !demo && hasProgress(G) ? [G] : []; if (here.length && !keepOld([...here, ...rest, all[ui.old]].slice(0, OLD_MOST))) return say('There is no room for that. Save a copy first.', 'warn');
  clearScreen(); useCopy(); keepOld([...here, ...rest]);
}
async function offerCopy(text) {
  const g = await openCopy(text); if (!g) { const t = $('told'); if (t) t.textContent = 'This is not a garden copy, or a part of it is missing.'; sound.no(); return; } ui.incoming = g;
  if (!hasProgress(G)) return useCopy();
  windowOpen(`<div class="head"><h2>Replace your garden?</h2></div><div class="scroll"><p><b>In the copy:</b> ${describe(g)}.</p><p><b>On this device now:</b> ${describe(G)}.</p><p>The garden on this device will be gone.</p></div><div class="row wrap acts">${btn('closewin', 'Keep my garden', 'green')}${btn('usecopy', 'Use the copy')}</div>`, false);
}
function useCopy() { ui.incoming.resetAt = Math.max(ui.incoming.resetAt || 0, G.resetAt || 0); G = ui.incoming; ui.incoming = null; demo = false; play.visitor = null; play.guests = []; air.k = air.was = G.sky.k; save(); goHome(); windowClose(); say('Your garden is back.', 'good'); sound.grown(); }
function homeScreen() {
  windowOpen(`${closeX('closewin')}<div class="head"><h2>Put it on the Home Screen</h2></div><div class="scroll">${standalone() ? '<p>It is already on your Home Screen.</p>' : window.claude ? "<p>This is the page for trying the game. The Home Screen picture comes when the game has its own web address.</p>" : `${ui.install ? `<div class="list">${btn('install', 'Add it now', 'green')}</div><p></p>` : ''}<p>On an Android tablet or phone, in Chrome:</p><ol><li>Tap the three dots at the top right.</li><li>Tap <b>Add to Home screen</b>.</li><li>Tap <b>Install</b> or <b>Add</b>.</li></ol><p>Then open the garden from its own picture, like any app.</p>`}</div>`);
}
function startDemo() { save(); demo = true; G = fullGarden(); play.visitor = null; play.guests = []; air.k = air.was = G.sky.k; windowClose(); lookAt(300, 200, true); }
function endDemo() { demo = false; G = loadGarden() || ui.kept || newGarden(); air.k = air.was = G.sky.k; play.visitor = null; goHome(); setMode('garden'); }

// ---- every button goes through here ----
const DO = {
  shop: (t) => { sound.tap(); openShop(t || (Object.keys(G.cuts).length || !Object.keys(G.friends).length ? 'sell' : 'animals')); }, plant: () => { sound.tap(); ui.seed = null; ui.toast = null; seedTray(); }, deco: () => { sound.tap(); ui.toast = null; decorate(); }, album: () => { sound.tap(); river ? book() : album(); }, pages: (g) => { sound.tap(); album(g); }, kind: (g) => { sound.tap(); ui.kind = g; ui.pick = null; drawShop(); }, night: () => { G.night = !G.night; sound.tap(); save(); refresh(); }, gear: () => { sound.tap(); settings(); },
  done: () => { sound.tap(); if (ui.mode === 'hunt') return leaveHunt(); if (ui.mode === 'bite') return bite.over ? null : quitBite(); if (ui.mode === 'river') return leaveRiver(); if (demo && ui.mode === 'garden') return endDemo(); save(); setMode('garden'); }, close: () => { sound.tap(); setMode('garden'); }, closewin: () => { sound.tap(); windowClose(); }, closeshop: () => { sound.tap(); closeShop(); },
  see: (_, e) => { lookAt(+e.dataset.x, +e.dataset.y); ui.toast = null; },
  seed: (k) => { sound.tap(); ui.toast = null; ui.seed = ui.seed === k ? null : k; seedTray(); },
  care: (c) => { const [p, it, i] = ui.card, ok = care(p, it, i, c); setMode('garden'); if (!ok) refresh(); }, guard: () => { const [p, it, i] = ui.card; protect(p, it, i); nextRisk(); },
  cut: () => { const [p, it, i] = ui.card; if (isReady(p)) takeCutting(p, it, i); setMode('garden'); }, sellplant: () => { const [, it, i] = ui.card; openShop('sell'); startDeal({ plant: [it, i] }); },
  try: (kind, e, id) => tryOn(kind, id), paint: buyLook, turn: () => { ui.item.flip = !ui.item.flip; sound.tap(); save(); }, away: putAway, unbox: (n) => { const it = G.box[+n]; if (placeNew(it)) { G.box.splice(+n, 1); save(); decorate(it); ui.fresh = true; refresh(); } else { say('There is no room for it. Move something first.', 'hint'); refresh(); } },
  tab: (t) => { sound.tap(); ui.tab = t; ui.pick = ui.deal = null; shopSay(t === 'animals' ? (Object.keys(G.friends).length ? pick(DAVID.hello) : DAVID.none[0]) : pick(JINIT.hello)); drawShop(); }, pick: (k) => { sound.tap(); ui.pick = ui.pick === k ? null : k; drawShop(); },
  sellcut: (k) => startDeal({ cuts: { [k]: G.cuts[k] } }), sellall: () => startDeal({ cuts: { ...G.cuts } }), sellwhole: (k) => startDeal({ plant: sellable()[k][0] }), deal: () => { finishDeal(ui.deal); ui.deal = null; shopSay(pick(JINIT.sold), 1); drawShop(); }, more: () => { askMore(ui.deal); shopSay(ui.deal.words, ui.deal.mood); drawShop(); }, nodeal: () => { ui.deal = null; sound.tap(); shopSay('Suit yourself, dear. I am here all day.'); drawShop(); },
  buyseed: buySeed, buything: buyThing, sellfriend: () => { sellFriend(ui.pick); if (!G.friends[ui.pick]) ui.pick = null; shopSay(pick(DAVID.sold), 1); drawShop(); },
  land: () => { const L = land()[garden().land]; if (!L || G.coins < L.price) return windowClose(); G.coins -= L.price; garden().land++; addXp(20); count('land'); save(); sound.grown(); windowClose(); say('Your garden is bigger now.', 'good'); lookAt(landEdge() - 90, 200); },
  sound: () => { G.sound = !G.sound; sound.tap(); save(); settings(); }, help, backup, bring, home: homeScreen, demo: startDemo, full: () => { goFull(!document.fullscreenElement); windowClose(); }, install: () => { if (ui.install) { ui.install.prompt(); ui.install = null; } windowClose(); },
  savefile: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ui.copy], { type: 'text/plain' })); a.download = copyName(); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); $('told').textContent = 'The file is in your Downloads. If nothing was saved, use Copy as text.'; },
  sharefile: () => navigator.share({ files: [ui.file], title: "Mama's Maukab Garden" }).then(() => { $('told').textContent = 'Done. Keep it somewhere safe.'; }, () => {}), copytext: async () => { try { await navigator.clipboard.writeText(ui.copy); $('told').textContent = 'Copied. Paste it in a message to yourself, or in a note.'; } catch (e) { $('told').innerHTML = '<textarea readonly id="out"></textarea>'; $('out').value = ui.copy; $('out').select(); } },
  choosefile: () => $('file').click(), usepaste: () => offerCopy($('paste').value), usecopy: useCopy, reset: () => { sound.tap(); askReset(); }, reset2: () => { sound.tap(); askReset2(); }, reset3: () => { if (performance.now() - ui.askedAt > 1200) doReset(); }, reset4: () => doReset(true), old: (i) => { sound.tap(); askOld(+i); }, useold: useOld, key: (n) => hunt && hunt.way.key(hunt, +n), upright: () => { document.body.classList.add('upright'); fitScreen(); }, start: () => startGame(),
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; sound.wake(); const [act, ...rest] = b.dataset.do.split(':'); (DO[act] || DOmore[act])(rest[0], b, rest[1]); });
$('file').addEventListener('change', () => { const f = $('file').files[0]; $('file').value = ''; if (f && f.size < 3e6) f.text().then(offerCopy); else if ($('told')) $('told').textContent = 'This file is not a garden copy.'; });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (ui.mode === 'shop') closeShop(); else if (ui.mode === 'window') windowClose(); else if (ui.mode === 'hunt') leaveHunt(); else if (ui.mode === 'bite') quitBite(); else if (ui.mode === 'river') leaveRiver(); else if (ui.mode !== 'title') setMode('garden'); } if (ui.mode !== 'title' && !/TEXTAREA/.test(e.target.tagName)) { if (e.key === 'ArrowRight') cam.vx = 160; if (e.key === 'ArrowLeft') cam.vx = -160; } });
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ui.install = e; });
function goFull(on) { try { if (!on) return document.exitFullscreen(); const r = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (r) r.then(() => screen_lock(), () => {}); } catch (e) { /* not allowed here */ } }
function screen_lock() { try { const l = window.screen.orientation && window.screen.orientation.lock && window.screen.orientation.lock('landscape'); if (l) l.catch(() => {}); } catch (e) { /* not on this device */ } }
function nextRisk() { const k = danger(); setMode('garden'); const L = k ? [...plants()].filter(([p, it]) => atRisk(p, it, k)) : []; if (L.length) openCard(...L[0]); else if (k) { say('All your young plants are safe.', 'good'); refresh(); } }

// ---- catching ----
function goHunt(v) { ui.toast = null; startHunt(v); ui.mode = 'hunt'; play.paused = true; sheet(''); view.lift = hunt.way.keys ? Math.min(60, 110 / view.u) : 0; ui.camBefore = { x: cam.x, y: cam.y }; cam.vx = cam.vy = 0; centreHunt(); refresh(); }
function centreHunt() { cam.tx = hunt.x - view.w / 2; cam.ty = hunt.y - (view.h - (view.lift || 0)) * 0.58; }
function leaveHunt() { if (!hunt) return; if (!hunt.over) { play.visitor = null; say(`You let the ${hunt.A.name} go. It will visit again.`, 'good'); } hunt = null; view.lift = 0; cam.tx = ui.camBefore.x; cam.ty = ui.camBefore.y; setMode('garden'); save(); }

// ---- fingers ----
const spotHit = (w, s, r) => Math.abs(w.x - s.x) < r && Math.abs(w.y - s.y) < r;
function bubbleAt(w) { let best = null, d = 19; for (const [p, it, i] of plants()) { if (!p.need && !isReady(p)) continue; const b = bubbleSpot(p, it, i), q = Math.hypot(w.x - b.x, w.y - (b.y - 14)); if (q < d) { d = q; best = [p, it, i]; } } return best; }
function plantAtPoint(w) {
  let best = null, by = -1e9; for (const [p, it, i] of plants()) { const s = spotOf(it, i); if (s.y > by && touches(plantSprite(p), w.x, w.y, s.x, s.y)) { best = [p, it, i]; by = s.y; } } if (best) return best;
  let d = 17; for (const [p, it, i] of plants()) { const s = spotOf(it, i), a = SPRITES[plantSprite(p)], q = Math.hypot(w.x - s.x, w.y - (s.y - Math.min(20, a[5] / 2))); if (q < d) { d = q; best = [p, it, i]; } } return best;
}
function thingAt(w) {
  let best = null, by = -1e9; for (const it of garden().items) { const flat = THINGS[it.k].flat, y = it.y - (flat ? 400 : 0); let on = touches(thingSprite(it), w.x, w.y, it.x, it.y, it.flip) || it.p.some((p, i) => { if (!p) return false; const s = spotOf(it, i); return touches(plantSprite(p), w.x, w.y, s.x, s.y); }); if (!on && !flat) { const g = groundOf(it); on = w.x > g.x0 - 4 && w.x < g.x1 + 4 && w.y > g.y0 - 8 && w.y < g.y1 + 4; } if (on && y > by) { best = it; by = y; } } return best;
}
function tapGarden(w) {
  const v = play.visitor; if (v && (spotHit(w, { x: v.x, y: v.y - 8 }, 20) || spotHit(w, { x: v.x, y: v.y - SPRITES[`a_${v.k}_${v.c}0`][5] - 16 }, 17))) return goHunt(v);
  const b = bubbleAt(w) || plantAtPoint(w); if (b) { const [p, it, i] = b; sound.tap(); if (p.dead) { clearDead(it, i); say('The bed is free again. You can plant a new seed.', 'good'); return; } if (isReady(p)) { takeCutting(p, it, i); return; } openCard(p, it, i); return; }
  for (const g of play.guests) if (spotHit(w, { x: g.x, y: g.y - 8 }, 17)) return greet(g);
  if (G.parcel && spotHit(w, { x: PARCEL.x, y: PARCEL.y - 10 }, 18)) { const r = openParcel(); ui.queue.push({ pic: 'i_' + r.k, head: 'A parcel for you!', text: `Inside: ${r.coins} coins and ${a_(plantName(unkey(r.k), true))} seed. A new parcel comes every day you play.`, ok: 'Thank you' }); return; }
  const L = land()[garden().land]; if (L && w.x > landEdge() - 2) { sound.tap(); const sx = signAt(); if (w.x < sx + 60) { if (demo) return; if (G.coins < L.price) { say(`More garden costs ${L.price} coins. You have ${G.coins}.`, 'hint'); return refresh(); } return ask('A bigger garden?', `This piece of land costs ${L.price} coins. You have ${G.coins}.`, `Buy for ${L.price}`, 'land'); } return; }
  const it = thingAt(w); if (it && it === firstPond() && G.pond.length) { sound.tap(); return pondView(); }
  if (it) { sound.tap(); const i = it.p.findIndex((p) => !p); if (i >= 0 && it.k !== 'tree') { ui.seed = null; const S = Object.entries(G.seeds).filter(([k, n]) => n > 0 && fits(unkey(k).s, THINGS[it.k].slots[i][0])); if (S.length === 1) { ui.seed = S[0][0]; } seedTray(); return; } decorate(it); }
}
function tapPlant(w) {
  if (!ui.seed) return; const s = unkey(ui.seed).s; if (PLANTS[s].kind === 'tree') { if (w.y > 126 && w.x < landEdge()) plantTree(w.x, clamp(w.y, 150, 284)); return; }
  let best = null, d = 30; for (const [it, i] of freeSpots(s)) { const q = spotOf(it, i), e = Math.hypot(w.x - q.x, w.y - q.y); if (e < d) { d = e; best = [it, i]; } } if (best) return plantAt(...best);
  const it = thingAt(w); if (it && it.p.length) { sound.no(); say(it.p.every(Boolean) ? 'A plant already grows there. Choose a glowing spot.' : `That is not the right place for ${a_(PLANTS[s].name)}.`, 'hint'); refresh(); }
}
const PARCEL = { x: -8, y: 268 }, signAt = () => landEdge() + 34;
const fingers = new Map();
screen.addEventListener('pointerdown', (e) => {
  e.preventDefault(); if (fingers.size) return; sound.wake(); try { screen.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } const w = toWorld(e.clientX, e.clientY), f = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, t: performance.now(), lt: performance.now(), moved: false, w }; fingers.set(e.pointerId, f); cam.vx = cam.vy = 0;
  if (ui.mode === 'bite') { tapBite(e.clientX, e.clientY); return; }
  if (ui.mode === 'hunt') { if (hunt.over) return; if (hunt.way.grabAt) hunt.way.grabAt(hunt, w.x, w.y); else tapHunt(w.x, w.y); return; } cam.tx = null;
  if (ui.mode === 'decorate') { let it = ui.item && nearItem(ui.item, w) ? ui.item : thingAt(w); if (it) f.item = it; if (it) { f.ox = it.x; f.oy = it.y; } }
});
const nearItem = (it, w) => { const g = groundOf(it), s = SPRITES[thingSprite(it)]; return w.x > g.x0 - 6 && w.x < g.x1 + 6 && w.y < g.y1 + 8 && w.y > it.y - Math.max(24, s ? s[5] : 20) - 4; };
screen.addEventListener('pointermove', (e) => {
  const f = fingers.get(e.pointerId); if (!f) return; const w = toWorld(e.clientX, e.clientY); if (ui.mode === 'bite') return; if (ui.mode === 'hunt') { if (hunt.way.pull) hunt.way.pull(hunt, w.x, w.y); return; }
  if (!f.moved && Math.hypot(e.clientX - f.sx, e.clientY - f.sy) > 12) f.moved = true; if (!f.moved || ui.mode === 'title') return;
  if (f.item && ui.mode === 'decorate') { if (!ui.drag) { ui.drag = { it: f.item, x: f.ox, y: f.oy }; if (ui.item !== f.item) { ui.item = f.item; ui.show = null; } sheet(''); } const d = ui.drag; d.px = e.clientX; d.py = e.clientY; d.dx = f.w.x - f.ox; d.dy = f.w.y - f.oy; dragTo(); return; }
  const n = performance.now(), dt = Math.max(1, n - f.lt) / 1000; cam.x = f.cx - (e.clientX - f.sx) / view.u; cam.y = f.cy - (e.clientY - f.sy) / view.u; cam.vx = cam.vx * 0.6 - ((e.clientX - f.x) / view.u / dt) * 0.4; f.x = e.clientX; f.y = e.clientY; f.lt = n; holdCamera();
});
function dragTo() { const d = ui.drag, w = toWorld(d.px, d.py), T = THINGS[d.it.k]; d.x = Math.round(clamp(w.x - d.dx, 8 + T.w, landEdge() - 4 - T.w)); d.y = Math.round(clamp(w.y - d.dy, 128 + T.d, GARDENS[G.here].height - 5)); d.it.x = d.x; d.it.y = d.y; d.ok = roomFor(d.it, d.x, d.y); }
function lift(e) {
  const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (ui.mode === 'bite' || f.w === null) return; if (ui.mode === 'hunt') { if (hunt.way.drop) hunt.way.drop(hunt); return; }
  if (ui.drag) { const { it, x, y } = ui.drag; ui.drag = null; it.x = -9999; const r = nearestRoom(it, x, y) || { x: f.ox, y: f.oy }; it.x = r.x; it.y = r.y; sound.drop(); count('moved'); save(); decoSheet(); refresh(); return; }
  if (f.moved) { if (performance.now() - f.lt > 80) cam.vx = 0; cam.vx = clamp(cam.vx, -500, 500); return; } if (e.type === 'pointercancel') return; const w = toWorld(f.sx, f.sy);
  if (ui.mode === 'river') { tapRiver(w); return; }
  if (ui.mode === 'garden') tapGarden(w); else if (ui.mode === 'plant') tapPlant(w); else if (ui.mode === 'card') setMode('garden'); else if (ui.mode === 'decorate') { const it = f.item || null; if (it !== ui.item) { sound.tap(); ui.fresh = false; ui.toast = null; decorate(it); } } refresh();
}
screen.addEventListener('pointerup', lift); screen.addEventListener('pointercancel', lift); screen.addEventListener('contextmenu', (e) => e.preventDefault());
screen.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false }); // so that one tap never also presses a button that has just appeared under the finger
screen.addEventListener('wheel', (e) => { if (ui.mode === 'hunt' || ui.mode === 'bite' || ui.mode === 'title') return; cam.x += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) / view.u; holdCamera(); }, { passive: true });

// ---- what the drawing asks for ----
const scene = {
  colour: (it) => (it === ui.item && ui.show && ui.show.kind === 'c' ? ui.show.id : it.c), extras: (it) => (it === ui.item && ui.show && ui.show.kind === 'e' ? [...it.on, ui.show.id] : it.on),
  wild(edge, open_) { const L = []; if (G.parcel) L.push({ n: 'parcel', x: PARCEL.x, y: PARCEL.y }); if (open_) return L; L.push({ n: 'sign', x: signAt(), y: 214 }); for (let i = 0; i < 26; i++) { const x = edge + 24 + ((i * 61) % 330), y = 146 + ((i * 47) % 138); if (Math.abs(x - signAt()) > 52 || y < 166) L.push({ n: 'wild' + (i % 4), x, y }); } return L; },
  guests() { const L = play.guests.map((g) => ({ n: g.n, x: g.x, y: g.y, sh: 11 })); const v = play.visitor; if (v && !hunt) { const fly = v.k === 'butterfly' || v.k === 'bird', f = v.k === 'butterfly' ? Math.floor(clock * 5) % 2 : v.k === 'bird' ? (Math.sin(clock * 1.3) > 0.6 ? 1 : 0) : v.k === 'turtle' || v.k === 'snake' || v.k === 'gecko' || v.k === 'rabbit' || v.k === 'fox' ? Math.floor(clock * 0.8) % 2 : 0; L.push({ n: `a_${v.k}_${v.c}${f}`, x: v.x, y: v.y, up: v.k === 'butterfly' ? 10 + Math.round(Math.sin(clock * 2) * 4) : 0, sh: fly ? 5 : Math.round(SPRITES[`a_${v.k}_${v.c}0`][2] * 0.42), sy: v.y }); } return L; },
  get ghost() { return ui.drag ? ui.drag.it : null; }, get ghostOk() { return ui.drag && ui.drag.ok; }, glow: (kind) => ui.mode === 'plant' && !!ui.seed && fits(unkey(ui.seed).s, kind), hop: (it) => (ui.drag && ui.drag.it === it ? 5 : 0),
  overlay(c) {
    if (hunt) { drawHunt(c); drawFx(c); return; }
    const calm = ui.mode === 'garden' || ui.mode === 'card' || ui.mode === 'title', d = Math.round(Math.sin(clock * 2.6));
    if (calm) for (const [p, it, i] of plants()) { if (p.dead) { const b = bubbleSpot(p, it, i); put(c, 'ui_bubble', b.x, b.y); put(c, 'ui_cross', b.x, b.y - 14); continue; } if (p.need) { const b = bubbleSpot(p, it, i), urgent = p.h <= 1; put(c, ['', 'ui_bubble3', 'ui_bubble2', 'ui_bubble'][p.h], b.x, b.y + (urgent ? Math.round(Math.sin(clock * 9)) : d)); put(c, 'ui_' + NEEDS[p.need].bubble, b.x, b.y - 14 + (urgent ? Math.round(Math.sin(clock * 9)) : d)); } else if (isReady(p)) { const b = bubbleSpot(p, it, i); put(c, 'ui_ready', b.x, b.y + d); } }
    const v = play.visitor; if (v && calm) { const h = SPRITES[`a_${v.k}_${v.c}0`][5] + (v.k === 'butterfly' ? 14 : 2); put(c, 'ui_bubble2', v.x, v.y - h + d); put(c, 'ui_net', v.x, v.y - h - 15 + d); }
    const L = land()[garden().land]; if (L) { c.font = '10px Jersey'; signText(c, L.price); }
    if (ui.mode === 'decorate' && ui.item && !ui.drag) { const g = groundOf(ui.item), on = '#fff3b0'; c.fillStyle = '#4a2c34'; corners(c, g.x0 - 4, g.y0 - 4, g.x1 + 4, g.y1 + 4, 3); c.fillStyle = on; corners(c, g.x0 - 3, g.y0 - 3, g.x1 + 3, g.y1 + 3, 1); }
    drawFx(c);
  },
};
function corners(c, x0, y0, x1, y1, t) { for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { c.fillRect(Math.round(Math.min(x, x + sx * 9)), Math.round(y) - (t >> 1), 9, t); c.fillRect(Math.round(x) - (t >> 1), Math.round(Math.min(y, y + sy * 9)), t, 9); } }
// the land sign has its own small pixel letters, because a real font turns to crumbs at this size
const SIGNFONT = { 0: '.##.|#..#|#..#|#..#|#..#|#..#|.##.', 1: '.#.|##.|.#.|.#.|.#.|.#.|###', 2: '.##.|#..#|...#|..#.|.#..|#...|####', 3: '###.|...#|...#|.##.|...#|...#|###.', 4: '#..#|#..#|#..#|####|...#|...#|...#', 5: '####|#...|#...|###.|...#|...#|###.', 6: '.##.|#...|#...|###.|#..#|#..#|.##.', 7: '####|...#|...#|..#.|..#.|.#..|.#..', 8: '.##.|#..#|#..#|.##.|#..#|#..#|.##.', 9: '.##.|#..#|#..#|.###|...#|...#|.##.', M: '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#', o: '....|....|.##.|#..#|#..#|#..#|.##.', r: '...|...|#.#|##.|#..|#..|#..', e: '....|....|.##.|#..#|####|#...|.###', ' ': '..|..|..|..|..|..|..', l: '#|#|#|#|#|#|#', a: '....|....|.##.|...#|.###|#..#|.###', n: '....|....|###.|#..#|#..#|#..#|#..#', d: '...#|...#|.###|#..#|#..#|#..#|.###' };
const signWidth = (t) => [...String(t)].reduce((n, ch) => n + SIGNFONT[ch].indexOf('|') + 1, -1);
function signWrite(c, t, x, y) { for (const ch of String(t)) { const R = SIGNFONT[ch].split('|'); R.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') c.fillRect(x + i, y + j, 1, 1); }); x += R[0].length + 1; } }
function signText(c, price) { const x = signAt(), w = signWidth(price) + 14; c.fillStyle = '#4a2c34'; signWrite(c, 'More', Math.round(x - signWidth('More') / 2), 176); const l = Math.round(x - w / 2); put(c, 'ui_coin', l + 5, 189); c.fillStyle = '#4a2c34'; signWrite(c, price, l + 14, 186); }
function drawFx(c) {
  for (const f of play.fx) { if (f.t < 0) continue; const t = f.t / f.life;
    if (f.kind === 'puff') put(c, f.n, f.x, f.y + f.vy * f.t); else if (f.kind === 'rise') { c.globalAlpha = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1; put(c, f.n, f.x, f.y - 6 - t * 20); c.globalAlpha = 1; }
    else { const s = Math.round(Math.sin(f.t * 14) * 1.5); put(c, f.n, f.x + s, f.y - 8); if (f.what === 'water') { c.fillStyle = '#6fb3e0'; for (let i = 0; i < 7; i++) { const q = (f.t * 2.4 + i / 7) % 1; c.fillRect(Math.round(f.x - 12 + ((i * 5) % 13) - q * 3), Math.round(f.y + 2 + q * 24), 1, 3); } } if (f.what === 'spray' || f.what === 'feed') { c.fillStyle = f.what === 'spray' ? '#e9f7ff' : '#8a5a3c'; for (let i = 0; i < 9; i++) { const q = (f.t * 2 + i / 9) % 1; c.fillRect(Math.round(f.x - 6 + ((i * 7) % 15)), Math.round(f.y + 4 + q * 20), 2, 2); } } } }
}

// ---- the loop ----
let last = 0, slow = 0;
function frame(t) {
  requestAnimationFrame(frame); if (!G || !art.sprites) return; const dt = Math.min(0.1, (t - last) / 1000 || 0); last = t; step(dt); drawGarden(dt, scene);
}
function step(dt) {
  if (cam.tx != null) { const q = Math.min(1, dt * 7); cam.x += (cam.tx - cam.x) * q; cam.y += ((cam.ty ?? cam.y) - cam.y) * q; if (Math.abs(cam.tx - cam.x) < 0.5 && Math.abs((cam.ty ?? cam.y) - cam.y) < 0.5) cam.tx = null; if (ui.mode !== 'hunt') holdCamera(); } else if (Math.abs(cam.vx) > 3 && !fingers.size) { cam.x += cam.vx * dt; cam.vx *= Math.exp(-dt * 3.5); holdCamera(); }
  if (ui.drag) { const x = ui.drag.px, w = innerWidth, s = x < 70 ? -1 : x > w - 70 - (view.side || 0) * view.u ? 1 : 0; if (s) { cam.x += s * 130 * dt; holdCamera(); dragTo(); } }
  if (ui.toast && ui.mode !== 'shop' && ui.mode !== 'window') { ui.toast.left -= dt; if (ui.toast.left <= 0) { ui.toast = null; ui.hud = 0; } }
  if (river && !document.hidden && !turned()) { if (bite) { moveBite(dt); if (ui.hud > 0.1) ui.hud = 0.1; } else if (ui.mode === 'river') moveRiver(dt); }
  if (ui.mode === 'hunt') { moveHunt(dt); ui.hud = 0; } else if (!play.paused && !document.hidden && !turned()) tick(dt); else { movePuffs(dt); for (const [p] of plants()) if (p.pop > 0) p.pop = Math.max(0, p.pop - dt); }
  if ((ui.mode === 'garden' || (ui.mode === 'river' && river.step === 'look')) && ui.queue.length && !play.fx.some((f) => f.kind === 'tool')) { if ((ui.lid += dt) > 0.9) { ui.lid = 0; notice(ui.queue.shift()); } } else ui.lid = 0;
  ui.hud -= dt; if (ui.hud <= 0) { ui.hud = 0.2; if (ui.mode !== 'title') refresh(); }
}
const turned = () => getComputedStyle($('turn')).display !== 'none';

// ---- starting ----
for (const e of document.querySelectorAll('[data-ic]')) e.outerHTML = ic(e.dataset.ic);
for (const n of [0, 1, 2]) $('key' + n).innerHTML = ic('ui_note');
function startGame() {
  sound.wake(); sound.good(); if (matchMedia('(pointer: coarse)').matches && !standalone() && !window.claude) goFull(true); $('title').hidden = true; if (ui.kept) { G = ui.kept; ui.kept = null; demo = false; goHome(); } askToKeep(); newDay(); rescue(); setMode('garden'); if (hasProgress(G)) say('Welcome back! Your garden waited for you.', 'good'); refresh();
}
async function begin() {
  const r = getComputedStyle(document.documentElement); G = loadGarden() || newGarden(); air.k = air.was = G.sky.k; document.documentElement.style.setProperty('--sw', SHEET[0]); document.documentElement.style.setProperty('--sh', SHEET[1]); fitScreen(); cam.x = -46; cam.y = GARDENS.home.height - view.h - 20; holdCamera();
  if (!hasProgress(G)) { ui.kept = G; G = fullGarden(); demo = true; cam.x = 180; holdCamera(); } // a promise of what it can become, behind the name
  await Promise.all([loadArt(), document.fonts ? document.fonts.load('20px Jersey') : 0]); $('load').hidden = true; $('play').hidden = false; requestAnimationFrame(frame); if (window.openClaudeSave) window.openClaudeSave(); else if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {}); // opens without internet too
}
window.addEventListener('resize', () => { fitScreen(); if (hunt) centreHunt(); if (ui.mode === 'decorate') decoSheet(); });
for (const e of ['pagehide', 'visibilitychange']) addEventListener(e, () => { if (e === 'pagehide' || document.hidden) if (ui.mode !== 'title') save(); });
begin().catch(() => { $('load').textContent = 'The pictures could not load. Check the internet and open the game again.'; });
