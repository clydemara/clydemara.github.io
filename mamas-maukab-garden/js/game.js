'use strict';
// The rules: how plants grow, what they ask for, what Jinit pays and what the garden wishes for.
const HEART_TIME = 48; // seconds until a young plant that is not helped loses a heart (it has three)
const MOST_ASKING = 3; // never more than three plants ask for something at the same time
const HARD_TIME = 34; // the same when hard weather is the trouble
const patience = (p) => clamp(PLANTS[p.s].gap / 60, 1, 2); // plants that take long to grow also wait longer for help
const play = { paused: true, guests: [], nextGuest: 60, visitor: null, sinceSave: 0, fx: [], wishWait: 0 };

const key = (p) => `${p.s}_${p.c}`;
const unkey = (k) => { const i = k.lastIndexOf('_'); return { s: k.slice(0, i), c: k.slice(i + 1) }; };
const plantName = (p, colour = false) => (colour ? hue(p.s, p.c) : '') + PLANTS[p.s].name;
const hue = (s, c) => (Object.keys(PLANTS[s].colours).length > 1 ? PLANTS[s].colours[c][1].toLowerCase() + ' ' : ''); // no colour word for a plant that has only one
const some = (s, n) => { const P = PLANTS[s]; return P.fruit ? P.fruit[n === 1 ? 0 : 1] : `${P.name.replace(' tree', '')} cutting${n === 1 ? '' : 's'}`; }; // what she takes from it: fruit, or cuttings
const cutName = (k, n) => { const { s, c } = unkey(k); return hue(s, c) + some(s, n); };
const manyOf = (w) => (/(s|x|ch|sh)$/.test(w) ? w + 'es' : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's');
const count = (k, n = 1) => { G.count[k] = (G.count[k] || 0) + n; };
const isReady = (p) => p.g >= 4 && now() >= (p.ready || 0);
const open = (s, l = level()) => Object.keys(PLANTS[s].colours).filter((c) => PLANTS[s].colours[c][0] <= l);

// ---- the clock of the garden. It only runs while the game is open and no window covers it. ----
function tick(dt) {
  G.playSeconds += dt; play.sinceSave += dt; sky(dt);
  const W = WEATHER[G.sky.k], list = [...plants()].filter(([p]) => p.g < 4 && !p.dead), asking = list.filter(([p]) => p.need).length;
  let free = (W.hard ? MOST_ASKING + 2 : MOST_ASKING) - asking;
  for (const [p, it, i] of list) {
    if (play.away && (p.need || (W.hard && p.wx > 0))) continue; // while she is at the river, a plant that needs her simply waits
    if (W.hard && p.wx > 0) { // hard weather reaches this plant after a while, if nobody protected it
      p.wx -= dt; if (p.wx <= 0) { if (!atRisk(p, it)) p.wx = 0; else if (p.need || free <= 0) p.wx = 2; else { free--; p.wx = 0; p.need = W.asks; p.t = HARD_TIME * patience(p); sound.drop(); } }
    }
    p.t -= dt * (!p.need && W.dry && !p.cov ? 1.5 : 1);
    if (p.t > 0) continue;
    if (!p.need) { const n = free > 0 ? nextNeed(p) : null; if (n) { free--; p.need = n; p.t = HEART_TIME * patience(p); sound.drop(); } else if (W.wet && free > 0 && PLANTS[p.s].needs.includes('water')) helped(p, it, i); else p.t = 1.5; continue; } // rain does the watering
    p.h--; p.t = NEEDS[p.need].weather || (W.asks === p.need) ? HARD_TIME * patience(p) : HEART_TIME * patience(p);
    if (p.h <= 0) lose(p, it, i); else if (p.h === 1) { sound.warn(); save(); }
  }
  for (const [p] of plants()) if (p.pop > 0) p.pop = Math.max(0, p.pop - dt);
  guests(dt); if (!play.away) visits(dt); wishes(dt); sound.hum(dt); movePuffs(dt);
  if (play.sinceSave > 5) { play.sinceSave = 0; rescue(); save(); }
}
function movePuffs(dt) { for (const f of play.fx) f.t += dt; play.fx = play.fx.filter((f) => f.t < f.life); }
function nextNeed(p) { // what it asks for now. Rain waters, clouds and covers keep it cool, hot sun makes it thirsty.
  const W = WEATHER[G.sky.k]; if (p.n === 0 && p.g === 1 && !W.wet) return PLANTS[p.s].needs[0];
  const L = PLANTS[p.s].needs.filter((n) => !(n === 'water' && W.wet) && !(n === 'shade' && (p.cov || W.clouds)));
  if (W.dry && L.includes('water') && Math.random() < 0.6) return 'water'; return L.length ? pick(L) : null;
}

// ---- the weather ----
const outside = (it) => it.k !== 'pond' && it.k !== 'arch'; // lilies and climbers stand firm by themselves
function atRisk(p, it, k = G.sky.k) { const W = WEATHER[k]; return !!W.hard && p.g < 4 && !p.dead && outside(it) && !(W.guard === 'tie' ? p.tie : p.cov); }
const forecast = () => (WEATHER[G.sky.next].hard && G.sky.t < WEATHER_SOON && !WEATHER[G.sky.k].hard ? G.sky.next : null);
const danger = () => (WEATHER[G.sky.k].hard ? G.sky.k : forecast()); // the hard weather to get ready for, if any
function sky(dt) {
  const s = G.sky; s.t -= dt; const W = WEATHER[s.k];
  if (W.wet && Math.floor(s.t) !== Math.floor(s.t + dt)) for (const [p, it, i] of plants()) if (p.need === 'water' && it.k !== 'pond' && Math.random() < 0.5) { helped(p, it, i); break; }
  if (s.t > 0) return;
  for (const [p] of plants(true)) { if (W.hard && p.need === W.asks) { p.need = null; p.t = 8 + Math.random() * 8; } p.cov = false; p.wx = 0; }
  s.was = s.k; s.k = s.next; const N = WEATHER[s.k]; s.t = N.secs[0] + Math.random() * (N.secs[1] - N.secs[0]); s.next = nextWeather();
  if (N.hard) for (const [p, it] of plants()) if (atRisk(p, it)) p.wx = 4 + Math.random() * 22;
  if (play.away) say(`${N.name}. ${N.hard ? 'Your plants wait for you, nothing happens to them.' : 'Something else may bite now.'}`, 'hint'); else if (N.hard) say(`${N.say} ${[...plants()].some(([p, it]) => atRisk(p, it)) ? N.todo : 'Your garden is ready.'}`, 'hint'); else if (N.say) say(N.say, 'good');
  save();
}
function nextWeather() {
  const s = G.sky; s.n++; if (s.n < WEATHER_FIRST.length) return WEATHER_FIRST[s.n];
  const calmFirst = WEATHER[s.k].hard, L = []; for (const k in WEATHER) if (k !== s.k && !(calmFirst && WEATHER[k].hard)) for (let i = 0; i < WEATHER[k].often; i++) L.push(k);
  return pick(L);
}
function protect(p, it, i) { // cover it or tie it up, before or during the hard weather
  const k = danger(); if (!k) return false; const W = WEATHER[k], s = spotOf(it, i);
  if (W.guard === 'tie') p.tie = true; else p.cov = true; p.wx = 0; sound[CARE[W.guard].sound](); count('guarded');
  if (p.need === W.asks) { p.h = Math.min(3, p.h + 1); p.need = null; p.t = Math.max(6, PLANTS[p.s].gap * 0.7); addXp(1); play.fx.push({ kind: 'rise', n: 'ui_heart', x: s.x, y: bubbleSpot(p, it, i).y, t: 0, life: 1.2 }); }
  p.pop = 0.5; puff(s.x, s.y - 10, 'spark', 4); save(); return true;
}

// ---- animals that visit. The time is counted in play and saved, so closing the game never brings one sooner. ----
const freeSpot = (w = 14) => { for (let a = 0; a < 60; a++) { const x = Math.round(clamp(cam.x + 50 + Math.random() * (view.w - 190), 20, landEdge() - 24)), y = Math.round(150 + Math.random() * 126); if (!garden().items.some((it) => { const g = groundOf(it), T = THINGS[it.k]; return T.flat !== true && x > g.x0 - w && x < g.x1 + w && y > g.y0 - 6 && y < g.y1 + 12; })) return { x, y }; } return w > 5 ? freeSpot(5) : { x: Math.round(clamp(cam.x + view.w * (0.3 + Math.random() * 0.35), 30, landEdge() - 30)), y: 284 }; }; // in a full garden it sits at the front
function visits(dt) {
  const v = play.visitor; if (v) { v.t += dt; if (v.t > VISIT.stay) { play.visitor = null; } return; }
  if (G.playSeconds < G.visit.at || (G.count.grown || 0) < 1 || WEATHER[G.sky.k].hard || forecast()) return;
  const s = freeSpot(); if (!s) return; const l = level(), L = [];
  for (const k in ANIMALS) { const A = ANIMALS[k]; if (A.level > l || k === G.visit.last || (A.rare && G.playSeconds < G.visit.rareAt)) continue; const n = A.often * (A.likes && garden().items.some((i) => i.k === A.likes) ? 2 : 1); for (let i = 0; i < n; i++) L.push(k); }
  if (!L.length) L.push('butterfly'); const k = pick(L), A = ANIMALS[k];
  play.visitor = { k, c: pick(Object.keys(A.colours)), x: s.x, y: s.y, t: 0 }; G.visit.last = k; G.visit.at = G.playSeconds + VISIT.gap[0] + Math.random() * (VISIT.gap[1] - VISIT.gap[0]); if (A.rare) G.visit.rareAt = G.playSeconds + VISIT.rare;
  count('visits'); sound.good(); say(`A ${A.name} is visiting! Tap it if you want to catch it.`, 'good', { x: s.x, y: s.y }); save();
}
function caught(v) { const k = `${v.k}_${v.c}`; G.friends[k] = (G.friends[k] || 0) + 1; if (!G.met[k]) { G.met[k] = today(); addXp(4); } count('caught'); count('caught:' + v.k); addXp(2); sound.grown(); save(); }
const friendName = (k, n = 1) => { const { s, c } = unkey(k), A = ANIMALS[s]; return `${Object.keys(A.colours).length > 1 ? A.colours[c].toLowerCase() + ' ' : ''}${A.name}${n > 1 ? (A.name.endsWith('x') ? 'es' : 's') : ''}`; };
function sellFriend(k) { if (!(G.friends[k] > 0)) return 0; if (--G.friends[k] <= 0) delete G.friends[k]; const pay = ANIMALS[unkey(k).s].pay; G.coins += pay; count('friends'); count('fromDavid', pay); sound.coin(); save(); return pay; }

function lose(p, it, i) {
  p.dead = true; p.need = null; sound.sad(); count('lost'); const s = spotOf(it, i);
  say(`Your ${plantName(p)} has died. It waited too long.`, 'bad', { x: s.x, y: s.y }); save();
}
function clearDead(it, i) { const s = spotOf(it, i); it.p[i] = null; if (it.k === 'tree') garden().items = garden().items.filter((o) => o !== it); puff(s.x, s.y - 8, 'spark', 5); sound.cut(); rescue(); save(); }

// Nobody gets stuck: with nothing growing, nothing to sell and no money, Jinit gives a plant.
function rescue() {
  if (G.coins >= PLANTS.keladi.seed) return false;
  for (const [p] of plants(true)) if (!p.dead) return false;
  if (Object.values(G.cuts).some((n) => n > 0)) return false;
  const have = (kind) => garden().items.some((it) => (THINGS[it.k].slots || []).some((s) => s[0] === kind));
  for (const [k, n] of Object.entries(G.seeds)) { const kind = PLANTS[unkey(k).s].kind; if (n > 0 && (kind === 'bed' || kind === 'tree' || have(kind))) return false; }
  G.seeds.keladi_pink = (G.seeds.keladi_pink || 0) + 2; gift(JINIT.gift[0]); save(); return true;
}

// ---- planting and caring ----
const fits = (s, kind) => { const P = PLANTS[s]; return P.kind === kind || (kind === 'pot' && !!P.pot); };
function plantSeed(k, it, i) {
  const { s, c } = unkey(k); if (!(G.seeds[k] > 0) || it.p[i]) return false;
  if (--G.seeds[k] <= 0) delete G.seeds[k];
  it.p[i] = { s, c, g: 1, n: 0, need: null, t: (G.count.planted || 0) < 1 ? 3 : 6, h: 3, pop: 0.5 };
  const a = spotOf(it, i); puff(a.x, a.y - 4, 'spark', 4); count('planted'); count('planted:' + s); addXp(1); sound.good(); save(); return true;
}
function care(p, it, i, what) {
  const s = spotOf(it, i), C = CARE[what];
  play.fx.push({ kind: 'tool', n: 'ui_' + C.icon, x: s.x, y: bubbleSpot(p, it, i).y - 2, t: 0, life: 1, what }); sound[C.sound]();
  if (NEEDS[p.need].care !== what) { p.t = Math.max(1, p.t - 8); say(`${C.no} It ${NEEDS[p.need].short}.`, 'hint'); save(); return false; }
  const k = danger(); if (k && WEATHER[k].guard === what) { if (what === 'tie') p.tie = true; else p.cov = true; p.wx = 0; }
  if (NEEDS[p.need].weather || WEATHER[G.sky.k].asks === p.need) { protect(p, it, i); return true; }
  helped(p, it, i); return true;
}
function helped(p, it, i) {
  const P = PLANTS[p.s], s = spotOf(it, i);
  p.need = null; p.h = Math.min(3, p.h + 1); p.n++; p.pop = 0.5; count('cared'); addXp(1);
  play.fx.push({ kind: 'rise', n: 'ui_heart', x: s.x, y: bubbleSpot(p, it, i).y, t: -0.5, life: 1.2 });
  const calm = 1 + Math.max(0, [...plants()].filter(([q]) => q.g < 4 && !q.dead).length - 3) * 0.12;
  p.t = P.gap * (0.85 + Math.random() * 0.4) * (1 + 0.3 * (p.g - 1)) * calm;
  if (p.n >= P.cares) { p.n = 0; p.g++; p.pop = 1; puff(s.x, s.y - 14, 'spark', 7); if (p.g >= 4) grown(p, it, i); else say(p.g === 3 ? `Your ${plantName(p)} is nearly grown.` : `Your ${plantName(p)} is getting bigger.`, 'good'); }
  save();
}
function grown(p, it, i) {
  p.need = null; p.h = 3; p.cov = p.tie = false; p.wx = 0; p.ready = now() + 20000; const first = !G.album[key(p)], s = spotOf(it, i);
  count('grown'); count('grown:' + p.s); addXp(3 + Math.round(PLANTS[p.s].seed / 12)); puff(s.x, s.y - 20, 'spark', 14); sound.grown();
  if (first) { G.album[key(p)] = today(); addXp(6); }
  say(`Your ${plantName(p, true)} is grown! ${(G.count.grown || 0) <= 3 ? 'It can never die now.' : first ? 'It is new in your album.' : ''}`.trim(), 'good');
}
function takeCutting(p, it, i) {
  const s = spotOf(it, i); G.cuts[key(p)] = (G.cuts[key(p)] || 0) + 1; p.ready = now() + PLANTS[p.s].back * 1000; p.pop = 0.5; count('cut'); count('cut:' + p.s); addXp(1); sound.cut();
  play.fx.push({ kind: 'rise', n: 'i_' + key(p), x: s.x, y: bubbleSpot(p, it, i).y + 6, t: 0, life: 1.1 }); save();
}
function addXp(n) {
  const was = level(); G.xp += n; const is = level(); if (is <= was) return; const fresh = [];
  for (const s in PLANTS) for (const c in PLANTS[s].colours) if (PLANTS[s].colours[c][0] > was && PLANTS[s].colours[c][0] <= is) fresh.push(c === Object.keys(PLANTS[s].colours)[0] ? PLANTS[s].name : `${PLANTS[s].colours[c][1].toLowerCase()} ${PLANTS[s].name}`);
  for (const k in THINGS) if (THINGS[k].level > was && THINGS[k].level <= is) fresh.push(THINGS[k].name);
  const gift_ = 10 + is * 5; G.coins += gift_; levelUp(is, fresh, gift_);
}

// ---- Jinit ----
function makeDeal(what) { // what: {cuts: {key: n}} or {plant: [item, place]}
  let fair = 0, wanted = false, n = 0; const good = (k) => { const w = k === G.want; wanted = wanted || w; return w ? 1.6 : 1; };
  if (what.cuts) for (const [k, m] of Object.entries(what.cuts)) { fair += PLANTS[unkey(k).s].cut * m * good(k); n += m; }
  else { const p = what.plant[0].p[what.plant[1]]; fair = PLANTS[p.s].whole * good(key(p)); n = 1; }
  return { what, n, fair, wanted, offer: Math.max(n, Math.round(fair * (0.7 + Math.random() * 0.1))), asks: 0, last: false, words: wanted ? JINIT.want[0] : pick(JINIT.look), mood: wanted ? 1 : 0 };
}
function askMore(d) {
  if (d.last) return; count('asked'); const ok = Math.random() < [0.75, 0.55, 0.4][Math.min(2, d.asks)]; d.asks++;
  if (ok) { d.offer = Math.max(d.offer + 1, Math.round(d.offer * (1.1 + Math.random() * 0.08))); d.words = pick(JINIT.more); d.mood = 1; sound.coin(); if (d.asks >= 3) { d.last = true; d.words = 'That is all of my money. Truly.'; } } else { d.last = true; d.offer = Math.max(d.n, Math.round(d.offer * 0.93)); d.words = pick(JINIT.stop); d.mood = 2; sound.no(); }
  save();
}
function finishDeal(d) {
  if (d.what.cuts) { for (const [k, m] of Object.entries(d.what.cuts)) { G.cuts[k] -= m; if (G.cuts[k] <= 0) delete G.cuts[k]; count('soldcut:' + unkey(k).s, m); } } else {
    const [it, i] = d.what.plant; count('whole:' + it.p[i].s); it.p[i] = null; if (it.k === 'tree') garden().items = garden().items.filter((o) => o !== it);
  }
  G.coins += d.offer; count('sold', d.n); count('earned', d.offer); addXp(Math.max(1, Math.round(d.offer / 18))); sound.coin(); save();
}
const priceOf = (k) => { const T = THINGS[k]; let n = G.box.filter((i) => i.k === k).length; for (const o of Object.values(G.gardens)) n += o.items.filter((i) => i.k === k).length; return T.price + (T.more || 0) * Math.max(0, n - (k === 'bed' ? 3 : 0)); };
const coloursOf = (k) => [Object.keys(THINGS[k].colours)[0], ...(G.colours[k] || [])];

// ---- room in the garden ----
function roomFor(it, x, y, items = garden().items) {
  const T = THINGS[it.k], a = groundOf({ ...it, x, y }); if (a.x0 < 8 || a.x1 > landEdge() - 4 || a.y0 < 128 || y > GARDENS[G.here].height - 5) return false;
  for (const o of items) {
    if (o === it || o.id === it.id) continue; const U = THINGS[o.k]; if ((T.flat === true && U.flat !== 'water') || (U.flat === true && T.flat !== 'water')) { if (!(T.flat === true && U.flat === true && Math.abs(o.x - x) < 8 && Math.abs(o.y - y) < 8)) continue; }
    const b = groundOf(o); if (a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0) return false;
  }
  return true;
}
function nearestRoom(it, x, y) {
  if (roomFor(it, x, y)) return { x, y };
  for (let r = 4; r < 900; r += r < 120 ? 4 : 12) { const n = Math.max(12, Math.round(r / 3)); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, px = Math.round(x + Math.cos(a) * r), py = Math.round(y + Math.sin(a) * r * 0.6); if (roomFor(it, px, py)) return { x: px, y: py }; } }
  return null;
}

// ---- small surprises ----
function guests(dt) { // a cat comes by to sleep in the sun
  play.nextGuest -= dt; if (play.nextGuest < 0 && !play.guests.length) { play.nextGuest = 150 + Math.random() * 120; const s = freeSpot(18); if (s && !WEATHER[G.sky.k].hard) play.guests.push({ n: 'cat', x: s.x, y: s.y, t: 0, stay: 60 }); }
  for (const g of play.guests) g.t += dt; play.guests = play.guests.filter((g) => g.t < g.stay);
}
function greet(g) { if (g.met) return; g.met = true; play.fx.push({ kind: 'rise', n: 'ui_heart', x: g.x, y: g.y - 20, t: 0, life: 1.2 }); sound.good(); say('The cat likes your garden.', 'good'); }
function newDay() {
  if (G.day === today()) return; const first = !G.day; G.day = today(); if (!first) G.parcel = true;
  const all = []; for (const s in PLANTS) for (const c of open(s)) all.push(`${s}_${c}`); G.want = pick(all); save();
}
function openParcel() {
  G.parcel = false; const coins = 15 + Math.min(level(), 12) * 5; G.coins += coins; const s = pick(Object.keys(PLANTS).filter((s) => open(s).length && PLANTS[s].kind !== 'tree' && (PLANTS[s].kind === 'bed' || garden().items.some((i) => i.k === (PLANTS[s].kind === 'arch' ? 'arch' : 'pond'))))), k = `${s}_${pick(open(s))}`;
  G.seeds[k] = (G.seeds[k] || 0) + 1; sound.grown(); save(); return { coins, k };
}
function puff(x, y, n, many) { for (let i = 0; i < many; i++) play.fx.push({ kind: 'puff', n, x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 22, vy: -8 - Math.random() * 10, t: -Math.random() * 0.25, life: 0.5 + Math.random() * 0.5 }); }

// ---- wishes: one small thing to do next, for ever ----
function currentWish() { if (G.wish < WISHES.length) return WISHES[G.wish]; const w = G.wishMade; if (!w || (G.playSeconds > (w.till || 0) && wishDone(w) < 1)) { G.wishMade = makeWish(); G.wishMade.till = G.playSeconds + 900; } return G.wishMade; } // a wish nobody starts on makes way for another one
function wishDone(w) { if (w.now) { let n = 0; for (const [p] of plants(true)) if (p.g >= 4) n++; return Math.min(w.n, n); } return Math.min(w.n, (G.count[w.count] || 0) - (w.from || 0)); }
const canPaint = () => garden().items.some((it) => Object.keys(THINGS[it.k].extras).some((e) => !it.own.includes(e)) || coloursOf(it.k).length < Object.keys(THINGS[it.k].colours).length);
function makeWish() {
  const l = level(), s = pick(Object.keys(PLANTS).filter((s) => open(s).length && (PLANTS[s].kind === 'bed' || garden().items.some((i) => i.k === PLANTS[s].kind || i.k === 'tree')))), P = PLANTS[s], many = (n) => n + Math.floor(Math.random() * 2), last = G.wishMade && G.wishMade.count;
  const one = (c, n, text, hint, coins) => ({ count: c, from: G.count[c] || 0, n, text, hint, coins: Math.round(coins) }); let L = [];
  const a = many(2), b = many(3); L.push(one('grown:' + s, P.seed > 100 ? 1 : a, `Grow ${P.seed > 100 ? a_(P.name) : `${a} ${manyOf(P.name)}`}`, 'Jinit has the seeds.', P.seed * 1.2 + 12 + l * 2));
  L.push(one('cut:' + s, b, `Take ${b} ${some(s, b)}`, 'Tap the grown plant when the scissors show.', P.cut * 2 + 10 + l * 2)); L.push(one('sold', 6, 'Sell 6 things to Jinit', 'Cuttings count too.', 18 + l * 4)); L.push(one('pretty', 2, 'Make 2 things prettier', 'New colours and small ornaments both count.', 25 + l * 5));
  L.push(one('asked', 3, 'Ask Jinit for more, 3 times', 'She may say no. That is fine.', 15 + l * 3)); L.push(one('planted', 4, 'Plant 4 seeds', 'Any kind you like.', 15 + l * 4)); L.push(one('things', 1, 'Put one new thing in your garden', 'Look under Things in the shop.', 25 + l * 5));
  L.push(one('fished', 3, 'Catch 3 things in the river', 'Turtles, crabs and snails count too.', 12 + l * 3)); if (kinds() < 50) L.push(one('newfish', 1, 'Find something new in the river', 'Your fish book tells you where to look.', 14 + l * 4));
  return pick(L.filter((w) => w.count !== last && (w.count !== 'pretty' || canPaint())));
}
function wishes(dt) {
  if (play.wishWait > 0) { play.wishWait -= dt; return; } const w = currentWish(); if (wishDone(w) < w.n) return;
  G.coins += w.coins; if (G.wish < WISHES.length) G.wish++; else G.wishMade = null; count('wishes'); play.wishWait = 3.4; sound.coin(); say(`Wish done: ${w.text.charAt(0).toLowerCase() + w.text.slice(1)}. You get ${w.coins} coins.`, 'good'); save();
}

// ---- an example of a full garden, to look at. It is never saved. ----
function fullGarden() {
  const g = newGarden(); g.gardens.home.land = GARDENS.home.land.length; g.coins = 2480; g.xp = 5200; g.wish = WISHES.length; g.day = today(); g.count = { planted: 90, grown: 80, cared: 400 }; g.seeds = { rose_lilac: 2, hibiscus_pink: 1, keladi_red: 3 }; g.cuts = { rose_pink: 3, rambutan_red: 2, sunflower_yellow: 2 };
  const items = []; const add = (k, x, y, c, on = [], ps = []) => { const it = makeThing(k, x, y, g); if (c) it.c = c; it.on = on; it.own = [...on]; ps.forEach((p, i) => { if (p) { const [s, v, st] = p; it.p[i] = { s, c: v, g: st || 4, n: 0, need: null, t: 15 + i * 5, h: 3, ready: now() + (i % 2 ? 0 : 60000) }; } }); items.push(it); };
  add('tree', 60, 170, '', [], [['rambutan', 'red']]); add('bed', 128, 172, 'white', ['edge'], [['sunflower', 'yellow']]); add('bed', 186, 172, 'white', ['edge'], [['sunflower', 'orange']]); add('fence', 128, 136, 'white', ['boxes']); add('fence', 184, 136, 'white'); add('fence', 240, 136, 'white', ['boxes']); add('fence', 296, 136, 'white'); add('fence', 352, 136, 'white', ['boxes']);
  add('gazebo', 300, 196, 'rose', ['vines', 'lights', 'baskets']); for (const y of [284, 242]) add('steps', 300, y, 'stone'); add('bed', 128, 226, 'rose', ['edge'], [['rose', 'pink']]); add('bed', 186, 226, 'rose', ['edge'], [['rose', 'red']]); add('bed', 128, 276, 'wood', [], [['keladi', 'pink']]); add('bed', 186, 276, 'wood', [], [['keladi', 'white']]); add('lantern', 232, 222, 'navy', ['baskets']); add('lantern', 368, 222, 'navy', ['baskets']);
  add('pot1', 236, 262, 'blue', ['bow'], [['rose', 'white']]); add('pot0', 364, 262, 'yellow', ['dots'], [['keladi', 'red']]); add('bench', 60, 240, 'teal', ['cushions', 'cat']);
  add('bed', 424, 176, 'teal', ['edge'], [['hibiscus', 'red']]); add('bed', 482, 176, 'teal', ['edge'], [['hibiscus', 'yellow']]); add('pond', 490, 270, '', ['fish', 'ducks', 'reeds', 'fountain'], [['waterlily', 'pink'], ['waterlily', 'yellow'], ['waterlily', 'lilac']]); add('tree', 574, 168, '', [], [['frangipani', 'white']]); add('arch', 618, 232, 'white', ['lights'], [['bougain', 'magenta']]); add('steps', 618, 278, 'stone');
  add('table', 690, 200, 'rose', ['cake', 'parasol']); add('bath', 750, 236, 'stone', ['birds']); add('topiary', 660, 262, 'teal', ['bow']); add('topiary', 790, 262, 'teal', ['bow']); add('bed', 724, 280, 'brick', ['sign'], [['pitcher', 'green']]); add('bed', 826, 190, 'white', [], [['rose', 'yellow']]); add('bed', 884, 190, 'white', [], [['rose', 'lilac', 2]]); add('tree', 950, 172, '', [], [['rambutan', 'yellow', 3]]);
  add('bed', 850, 250, 'wood', [], [['hibiscus', 'pink', 3]]); add('bed', 910, 250, 'wood', [], [['sunflower', 'yellow', 2]]); add('pot2', 960, 250, 'teal', [], [['pitcher', 'red']]); add('bed', 1020, 220, 'wood', [], [null]);
  const row = (x, y, c, L, on = []) => L.forEach((p, i) => add('bed', x + i * 58, y, c, on, [p]));
  add('tree', 1080, 168, '', [], [['coconut', 'green']]); add('tree', 1160, 166, '', [], [['banana', 'yellow']]); add('arch', 1236, 214, 'rose', ['lights'], [['jadevine', 'jade']]); add('steps', 1236, 262, 'stone'); row(1078, 232, 'brick', [['ixora', 'red'], ['canna', 'yellow']], ['edge']); row(1078, 284, 'brick', [['marigold', 'orange'], ['petunia', 'purple']], ['edge']);
  row(1302, 176, 'white', [['sunflower', 'red'], ['corn', 'yellow'], ['tomato', 'red'], ['eggplant', 'purple']], ['sign']); row(1302, 232, 'wood', [['pumpkin', 'orange'], ['pineapple', 'orange'], ['chilli', 'red'], ['strawberry', 'red']]); add('tree', 1548, 170, '', [], [['mango', 'yellow']]); add('bench', 1548, 236, 'rose', ['cushions']); for (const x of [1310, 1366, 1422]) add('fence', x, 290, 'white', ['boxes']);
  add('pond', 1690, 262, '', ['reeds', 'fountain'], [['lotus', 'pink'], ['papyrus', 'green'], ['hyacinth', 'violet']]); add('arch', 1644, 176, 'green', [], [['butterflypea', 'blue']]); add('arch', 1716, 176, 'green', ['lights'], [['grape', 'purple']]);
  add('tree', 1806, 166, '', [], [['flametree', 'red']]); row(1830, 226, 'rose', [['hydrangea', 'blue'], ['dahlia', 'red'], ['tulip', 'pink']], ['edge']); row(1830, 280, 'rose', [['lavender', 'violet'], ['pansy', 'yellow'], ['gerbera', 'pink']], ['edge']);
  add('tree', 1920, 162, '', [], [['starfruit', 'yellow']]); row(2010, 180, 'teal', [['heliconia', 'red'], ['birdparadise', 'orange'], ['torchginger', 'pink']], ['edge']); add('lantern', 2000, 240, 'navy', ['baskets']); add('pot1', 2038, 244, 'white', ['bow'], [['orchid', 'purple']]); add('pot2', 2076, 244, 'yellow', [], [['anthurium', 'red']]); add('bed', 2130, 244, 'brick', ['edge'], [['rafflesia', 'red']]); add('tree', 2172, 168, '', [], [['durian', 'green']]);
  g.gardens.home.items = items; for (const k of ['keladi_pink', 'keladi_red', 'keladi_white', 'sunflower_yellow', 'sunflower_orange', 'rose_pink', 'rose_red', 'rose_white', 'rose_yellow', 'hibiscus_red', 'hibiscus_yellow', 'pitcher_green', 'pitcher_red', 'bougain_magenta', 'waterlily_pink', 'waterlily_yellow', 'waterlily_lilac', 'frangipani_white', 'rambutan_red']) g.album[k] = today();
  for (const it of items) for (const p of it.p) if (p && p.g === 4) g.album[`${p.s}_${p.c}`] = today();
  for (const k of Object.keys(FISH)) if (FISH[k].hard < 4) g.fish[k] = { n: 1 + (k.length % 3), cm: FISH[k].cm, at: today() };
  g.pond = ['koi', 'tilapia', 'terrapin', 'arowana', 'mudcrab'].filter((k) => FISH[k]).map((k) => ({ k, cm: FISH[k].cm })); g.count.fished = 60; g.count.casts = 90;
  return g;
}
