'use strict';
// The garden in memory, and how it is kept. It is saved by itself after every change.
const SAVE_KEY = 'little-garden';
const SAVE_VERSION = 2;
let G = null; // the garden being played
const DOmore = {}; // buttons that other files add
let demo = false; // an example garden is on screen: nothing is saved

const now = () => Date.now();
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

function newGarden() {
  const g = { v: SAVE_VERSION, savedAt: 0, startedAt: now(), playSeconds: 0, coins: 40, xp: 0, here: 'home', nextId: 1, gardens: {},
    seeds: { keladi_pink: 2, sunflower_yellow: 1 }, cuts: {}, friends: {}, met: {}, sky: { k: 'clear', t: 150, next: 'light', n: 1 }, visit: { at: VISIT.first, rareAt: 0 }, box: [], colours: {}, album: {}, count: {},
    wish: 0, wishMade: null, day: '', want: '', parcel: false, night: false, sound: true, persist: null, fish: {}, pond: [], river: { pool: RIVER.bites, at: 0 } };
  g.gardens.home = { land: 1, items: [] };
  for (const [k, x, y] of GARDENS.home.start) g.gardens.home.items.push(makeThing(k, x, y, g));
  return g;
}
function makeThing(k, x, y, g = G) {
  const T = THINGS[k];
  return { id: g.nextId++, k, c: Object.keys(T.colours)[0] || 'stone', x, y, flip: false, on: [], own: [], p: (T.slots || []).map(() => null) };
}
const garden = () => G.gardens[G.here];
const land = () => GARDENS[G.here].land;
const landEdge = () => land()[garden().land - 1].to;
function* plants(all = false) {
  for (const name of all ? Object.keys(G.gardens) : [G.here]) for (const it of G.gardens[name].items) for (let i = 0; i < it.p.length; i++) if (it.p[i]) yield [it.p[i], it, i];
}
const level = (xp = G.xp) => { let l = 1; while (xp >= xpFor(l + 1)) l++; return l; };
const xpFor = (l) => Math.round(15 * (l - 1) ** 2);

// ---- keeping the garden ----
function save() {
  if (demo || !G || window.gardenHeld) return; // held: she is being asked which of two gardens to keep
  G.savedAt = now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); G.cantSave = false; } catch (e) { G.cantSave = true; }
  if (window.onGardenSaved) window.onGardenSaved(G);
}
function readSave(key = SAVE_KEY) {
  try { return tidy(JSON.parse(localStorage.getItem(key))); } catch (e) { return null; }
}
const CARES_V1 = { keladi: 1, sunflower: 1, hibiscus: 2, rose: 2, pitcher: 2, bougain: 3, waterlily: 3, frangipani: 3, rambutan: 4 };
// Brings an older garden up to date. Later versions add their own step here, so nobody loses a garden.
function tidy(g) {
  if (!g || typeof g !== 'object' || !g.gardens || !g.gardens.home || !Array.isArray(g.gardens.home.items)) return null;
  const fresh = newGarden();
  const out = { ...fresh, ...g };
  if ((g.v || 1) < 2) { // version 2: plants grow more slowly, in more steps. A growing plant keeps its stage and its share of the way.
    for (const o of Object.values(out.gardens)) for (const it of o.items) for (const p of it.p || []) if (p && p.g < 4 && CARES_V1[p.s] && PLANTS[p.s]) p.n = Math.min(PLANTS[p.s].cares - 1, Math.ceil((p.n / CARES_V1[p.s]) * PLANTS[p.s].cares));
    if (out.wish >= 5) out.wish++; // a new wish came in after the first five
  }
  out.fish = Object.fromEntries(Object.entries(out.fish || {}).filter(([k, f]) => FISH[k] && f && f.n > 0)); out.pond = (Array.isArray(out.pond) ? out.pond : []).filter((f) => f && FISH[f.k]).slice(0, KEEP); out.river = { ...fresh.river, ...out.river }; if (!(out.river.at <= out.playSeconds)) out.river.at = out.playSeconds;
  for (const o of Object.values(out.gardens)) {
    o.items = o.items.filter((it) => THINGS[it.k]);
    for (const it of o.items) { it.on = it.on || []; it.own = it.own || [...it.on]; const n = (THINGS[it.k].slots || []).length; it.p = Array.from({ length: n }, (_, i) => (it.p && it.p[i] && PLANTS[it.p[i].s] ? it.p[i] : null)); }
  }
  for (const k of Object.keys(out.friends)) if (!ANIMALS[unkey(k).s]) delete out.friends[k];
  if (!WEATHER[out.sky.k] || !WEATHER[out.sky.next]) out.sky = fresh.sky;
  out.box = (out.box || []).filter((it) => THINGS[it.k]);
  out.v = Math.max(SAVE_VERSION, g.v || 1);
  return out;
}
function loadGarden() {
  let g = readSave();
  if (!g) g = readSave(SAVE_KEY + '-before'); // the copy from the last visit, if the newest one cannot be read
  if (g) try { localStorage.setItem(SAVE_KEY + '-before', JSON.stringify(g)); } catch (e) { /* full or blocked */ }
  return g;
}
// ---- starting over: the old garden is put aside first, so a reset can always be undone ----
const OLD_KEY = SAVE_KEY + '-old', OLD_MOST = 3;
function oldGardens() { try { return JSON.parse(localStorage.getItem(OLD_KEY)).map(tidy).filter(Boolean); } catch (e) { return []; } }
function keepOld(list) {
  while (list.length > OLD_MOST) { const rest = list.slice(1), small = rest.reduce((a, g) => (g.xp < a.xp ? g : a)); list = list.filter((g) => g !== small); } // the newest always stays, the smallest goes
  try { localStorage.setItem(OLD_KEY, JSON.stringify(list)); return oldGardens().length === list.length; } catch (e) { return false; }
}
// false: this browser has no room for the old garden, so nothing was changed
function resetGarden(sure = false) {
  if (hasProgress(G) && !keepOld([G, ...oldGardens()]) && !sure) return false;
  const g = newGarden(); g.sound = G.sound; g.persist = G.persist; g.resetAt = now(); G = g; // resetAt tells a second copy of the game that this empty garden is meant
  try { localStorage.setItem(SAVE_KEY + '-before', JSON.stringify(g)); } catch (e) { /* full or blocked */ }
  save(); return true;
}
const hasProgress = (g) => !!g && ((g.count && (g.count.planted || 0) > 0) || g.xp > 0);
function askToKeep() { // asks the browser not to clear the garden when space runs low
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().then((ok) => { if (G) G.persist = ok; }).catch(() => {});
}
function describe(g) {
  let grown = 0, growing = 0;
  for (const o of Object.values(g.gardens)) for (const it of o.items) for (const p of it.p) if (p && !p.dead) p.g >= 4 ? grown++ : growing++;
  return `level ${level(g.xp)}, ${g.coins} coins, ${grown} grown plant${grown === 1 ? '' : 's'}`;
}

// ---- a copy she can carry to another device ----
async function packCopy(g) {
  const text = JSON.stringify(g);
  if (!window.CompressionStream) return 'GARDEN1.' + btoa(unescape(encodeURIComponent(text)));
  const buf = await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();
  let s = ''; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b);
  return 'GARDEN2.' + btoa(s);
}
async function openCopy(text) {
  const m = String(text).replace(/\s+/g, '').match(/GARDEN([12])\.([A-Za-z0-9+/=]+)/);
  if (!m) return null;
  try {
    const raw = atob(m[2]);
    if (m[1] === '1') return tidy(JSON.parse(decodeURIComponent(escape(raw))));
    const bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0));
    return tidy(JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()));
  } catch (e) { return null; }
}
