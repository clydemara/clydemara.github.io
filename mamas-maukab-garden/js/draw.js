'use strict';
// Draws the garden. Everything is drawn at its real size on one pixel grid: nothing is ever stretched.
const view = { k: 4, u: 2, w: 320, h: 200, top: 0 }; // k: screen dots for one art pixel, u: the same in page units
const cam = { x: 0, y: 0, vx: 0, vy: 0, tx: null, ty: null };
const screen = document.getElementById('garden');
const ctx = screen.getContext('2d');
const layer = () => { const c = document.createElement('canvas'); return { c, x: c.getContext('2d') }; };
const world = layer(), copy = layer(), glow = layer();
const art = {};
const LAWN = 2240; // how wide the picture of the lawn is
const SIDE = 62; // grass to the left of the garden, so that the buttons never lie over a plant
let solid = null; // which dots of the sprite sheet are filled, for exact taps

function loadArt() {
  const files = { sprites: 'sprites', ground: 'ground', hills_day: 'hills_day', hills_eve: 'hills_eve', river: 'river' };
  return Promise.all(Object.entries(files).map(([k, f]) => new Promise((ok, no) => {
    const i = new Image(); i.onload = () => { art[k] = i; ok(); }; i.onerror = () => no(new Error('Picture missing: ' + f)); i.src = `img/${f}.png?v=2`;
  }))).then(() => {
    try {
      const t = layer(); t.c.width = art.sprites.width; t.c.height = art.sprites.height; t.x.drawImage(art.sprites, 0, 0);
      const d = t.x.getImageData(0, 0, t.c.width, t.c.height).data; solid = { w: t.c.width, a: new Uint8Array(d.length / 4) };
      for (let i = 0; i < solid.a.length; i++) solid.a[i] = d[i * 4 + 3] > 40 ? 1 : 0;
    } catch (e) { solid = null; }
  });
}

function fitScreen() {
  const dpr = window.devicePixelRatio || 1, W = window.innerWidth, H = window.innerHeight;
  const want = clamp(214 + (H - 390) * 0.2, 196, 320); // how much garden fits from top to bottom
  let k = Math.max(1, Math.round((H * dpr) / want));
  k = Math.max(1, Math.min(k, Math.floor((W * dpr) / 200)));
  const mid = { x: cam.x + view.w / 2, y: cam.y + view.h / 2 }, first = !view.ready;
  view.k = k; view.u = k / dpr; view.w = Math.ceil((W * dpr) / k); view.h = Math.ceil((H * dpr) / k); view.ready = true;
  for (const c of [screen, world.c, copy.c, glow.c]) { c.width = view.w; c.height = view.h; }
  screen.style.width = view.w * view.u + 'px'; screen.style.height = view.h * view.u + 'px';
  document.documentElement.style.setProperty('--u', view.u + 'px');
  if (!first) { cam.x = mid.x - view.w / 2; cam.y = mid.y - view.h / 2; }
  holdCamera();
}
function cameraRange() {
  if (river) { const y = Math.round(Math.min(178 - view.h * 0.56, 290 - view.h)), over = Math.max(0, (view.w - RIVER.width) / 2); return { x0: -over, x1: RIVER.width - view.w + over, y0: y, y1: y }; }
  const D = GARDENS[G.here], edge = landEdge(), last = garden().land >= land().length;
  const right = Math.min(LAWN, edge + (last ? 30 : 120)) + 46; // room to see past the buttons
  return { x0: -SIDE, x1: Math.max(-SIDE, Math.min(right, LAWN + 46) - view.w), y0: Math.min(-44, D.height - view.h), y1: D.height - view.h };
}
function holdCamera() {
  if (!G) return;
  const r = cameraRange(), lift = view.lift || 0; r.x1 += view.side || 0;
  if (r.x1 < r.x0 + 1) cam.x = (r.x0 + r.x1) / 2; else cam.x = clamp(cam.x, r.x0, r.x1);
  cam.y = clamp(cam.y, r.y0, r.y1 + lift);
}
function lookAt(x, y, now_) { // glide there; lift keeps the spot above an open panel
  const lift = view.lift || 0;
  cam.tx = x - (view.w - (view.side || 0)) / 2; cam.ty = y - (view.h - lift) * (view.side ? 0.84 : 0.62); cam.vx = cam.vy = 0;
  if (now_) { cam.x = cam.tx; cam.y = cam.ty; cam.tx = null; }
  holdCamera();
}
function goHome() { const first = garden().items[0]; cam.x = view.w < 300 && first ? first.x - view.w * 0.36 : -SIDE; cam.tx = null; holdCamera(); } // the left end of the garden, or the first bed on a narrow screen
const toWorld = (px, py) => ({ x: px / view.u + Math.round(cam.x), y: py / view.u + Math.round(cam.y) });
const toPage = (x, y) => ({ x: (x - Math.round(cam.x)) * view.u, y: (y - Math.round(cam.y)) * view.u });

function put(c, n, x, y, flip) {
  const s = SPRITES[n]; if (!s) return;
  x = Math.round(x); y = Math.round(y);
  if (flip) { c.save(); c.translate(x, 0); c.scale(-1, 1); c.drawImage(art.sprites, s[0], s[1], s[2], s[3], -s[4], y - s[5], s[2], s[3]); c.restore(); } else c.drawImage(art.sprites, s[0], s[1], s[2], s[3], x - s[4], y - s[5], s[2], s[3]);
}
function putSway(c, n, x, y, d, flip) { // the upper half leans one pixel in the wind
  const s = SPRITES[n]; if (!s) return; if (!d || flip) return put(c, n, x, y, flip);
  const cut = Math.round(s[3] * 0.55), X = Math.round(x) - s[4], Y = Math.round(y) - s[5];
  c.drawImage(art.sprites, s[0], s[1] + cut, s[2], s[3] - cut, X, Y + cut, s[2], s[3] - cut);
  c.drawImage(art.sprites, s[0], s[1], s[2], cut, X + d, Y, s[2], cut);
}
const SHADE = {};
function shadow(c, x, y, rx, ry) {
  const id = rx + '_' + ry; let s = SHADE[id];
  if (!s) {
    s = SHADE[id] = document.createElement('canvas'); s.width = rx * 2 + 1; s.height = ry * 2 + 1; const g = s.getContext('2d'); g.fillStyle = '#4f8a5a';
    for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j / (ry + 0.4)) ** 2))); g.fillRect(rx - w, ry + j, w * 2 + 1, 1); }
  }
  c.globalAlpha = 0.62; c.drawImage(s, Math.round(x) - rx, Math.round(y) - ry); c.globalAlpha = 1;
}

// ---- what a plant looks like now ----
function plantSprite(p) {
  const P = PLANTS[p.s], v = p.c;
  if (p.dead) return `${p.s}${Math.min(3, p.g)}d`;
  const own = `${p.s}${p.g}_${v}`, base = SPRITES[own] ? own : `${p.s}${p.g}`;
  return p.g < 4 && p.need && p.need !== 'bend' && SPRITES[base + 'w'] ? base + 'w' : base;
}
function spotOf(it, i) { const s = THINGS[it.k].slots[i]; return { x: it.x + (it.flip ? -s[1] : s[1]), y: it.y + s[2], kind: s[0] }; }
function bubbleSpot(p, it, i) {
  const s = spotOf(it, i), a = SPRITES[plantSprite(p)], h = a ? a[5] : 20, tree = s.kind === 'tree' && p.g > 2;
  return { x: s.x, y: s.y - h - 1 - (p.cov ? [13, 19, 30][coverSize(p, s.kind)] + 2 : 0) + (tree ? 14 : 0) + (s.kind === 'arch' && p.g > 2 ? 4 : 0) };
}
const thingSprite = (it, c) => (it.k === 'pond' || it.k === 'tree' ? it.k + '_stone' : `${it.k}_${c || it.c}`);

function groundOf(it) { const T = THINGS[it.k]; return { x0: it.x - T.w, x1: it.x + T.w, y0: it.y - T.d, y1: it.y }; }

// small wild plants and stones on the empty grass; they step aside for anything she places
function tufts(items) {
  const L = [];
  for (let i = 0; i < 94; i++) {
    const x = i < 52 ? 14 + ((i * 197) % 1215) : 1229 + ((i * 197) % 985), y = 142 + ((i * 83) % 140), n = 'tuft' + [0, 3, 1, 4, 2, 5, 0, 3, 1, 6, 2, 4, 3][i % 13];
    if (!items.some((it) => { const g = groundOf(it); return x > g.x0 - 16 && x < g.x1 + 16 && y > g.y0 - 6 && y < g.y1 + 15; })) L.push({ n, x, y });
  }
  return L;
}

// ---- one picture of the garden ----
let clock = 0;
function drawGarden(dt, scene) {
  clock += dt; if (river) { airMove(dt); return drawRiver(); }
  const X = Math.round(cam.x), Y = Math.round(cam.y), night = G.night, hz = 120;
  airMove(dt); drawSky(X, Y);
  const hx = clamp(Math.round(X * 0.6), -60, LAWN - view.w + 60); const H = night ? art.hills_eve : art.hills_day;
  ctx.fillStyle = night ? '#36506d' : '#6aa57a'; ctx.fillRect(0, 108 - Y, view.w, 18);
  ctx.drawImage(H, -hx, 40 - Y); if (hx < 0) { ctx.save(); ctx.translate(-hx, 0); ctx.scale(-1, 1); ctx.drawImage(H, 0, 40 - Y); ctx.restore(); }

  // the garden itself
  const w = night ? world.x : ctx; if (night) w.clearRect(0, 0, view.w, view.h);
  w.save(); w.translate(-X, -Y);
  w.drawImage(art.ground, 0, 116);
  for (const side of [0, LAWN * 2]) if (side ? X + view.w > LAWN : X < 0) { w.save(); w.translate(side, 0); w.scale(-1, 1); w.drawImage(art.ground, 0, 116); w.restore(); } // past the edges the grass goes on, mirrored
  if (Y + view.h > 290) { w.save(); w.translate(0, 580); w.scale(1, -1); w.drawImage(art.ground, 0, 116); w.restore(); } // and below, behind an open panel
  const edge = landEdge(), open = garden().land >= land().length;
  if (!open) { w.fillStyle = 'rgba(38,92,74,.34)'; w.fillRect(edge, 119, LAWN + 200, 352); for (let y = 119; y < 470; y += 2) { w.fillRect(edge - 1 - ((y * 7) % 5), y, 1 + ((y * 7) % 5), 2); } }

  const items = garden().items, D = []; // things to draw, from back to front
  const ghost = scene.ghost;
  for (const it of items) if (THINGS[it.k].flat && it.k !== 'pond') put(w, thingSprite(it, scene.colour(it)), it.x, it.y, it.flip);
  for (const it of items) if (it.k === 'pond') drawPond(w, it, scene, D);
  for (const it of items) {
    const T = THINGS[it.k]; if (T.flat) continue;
    D.push([it.y, () => drawThing(w, it, scene)]);
  }
  for (const f of tufts(items)) if (f.x < edge - 6 && f.x > X - 30 && f.x < X + view.w + 30) put(w, f.n, f.x, f.y);
  for (const f of scene.wild(edge, open)) D.push([f.y, () => { if (f.n === 'sign') shadow(w, f.x, f.y - 1, 20, 3); put(w, f.n, f.x, f.y); }]);
  for (const f of scene.guests()) D.push([f.y, () => { if (f.sh) shadow(w, f.x, f.sy || f.y, f.sh, 2); put(w, f.n, f.x, f.y - (f.up || 0), f.flip); }]);
  if (ghost) { const g = groundOf(ghost); w.globalAlpha = 0.45; w.fillStyle = scene.ghostOk ? '#fff3b0' : '#e2574c'; w.fillRect(Math.round(g.x0), Math.round(g.y0), Math.round(g.x1 - g.x0), Math.round(g.y1 - g.y0)); w.globalAlpha = 1; }
  D.sort((a, b) => a[0] - b[0]); for (const d of D) d[1]();
  w.restore();
  if (night) drawNight(X, Y, items, scene);

  drawAir(X, Y); ctx.save(); ctx.translate(-X, -Y);
  scene.overlay(ctx);
  ctx.restore();
}
function disc(c, x, y, r) { for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r + r * 0.8 - j * j)); c.fillRect(x - w, y + j, w * 2 + 1, 1); } }

function drawPond(w, it, scene, D) {
  put(w, 'pond_stone', it.x, it.y, it.flip); const on = scene.extras(it), x = it.x, y = it.y;
  w.fillStyle = '#cfeef0'; for (let i = 0; i < 7; i++) { const t = (clock * 0.25 + i * 0.37) % 1, a = Math.sin(t * Math.PI); if (a > 0.35) w.fillRect(Math.round(x - 52 + ((i * 47) % 100)), Math.round(y - 54 + ((i * 29) % 40)), Math.round(3 + a * 4), 1); }
  if (it === firstPond()) swimmers(w, x, y);
  const bob = Math.round(Math.sin(clock * 1.6));
  if (on.includes('fish')) put(w, 'pond+fish', x + Math.round(Math.sin(clock * 0.4) * 3), y, it.flip);
  for (const e of on) if (e !== 'fish') D.push([y + EXTRA_DEPTH[e] + 0.5, () => put(w, 'pond+' + e, x + (e === 'ducks' ? Math.round(Math.sin(clock * 0.3) * 4) : 0), y + (e === 'ducks' && bob > 0 ? 1 : 0), it.flip)]);
  it.p.forEach((p, i) => { const s = spotOf(it, i); if (p) D.push([s.y, () => drawPlant(w, p, s, scene)]); else if (scene.glow('pond')) D.push([s.y, () => spotMark(w, s.x, s.y - 2, 11, 5)]); });
}
const firstPond = () => garden().items.find((i) => i.k === 'pond');
function swimmers(w, x, y) { // the ones she keeps, under the water
  if (demo) return; G.pond.forEach((f, i) => { const s = SPRITES['fs_' + f.k], far = Math.max(6, 42 - Math.abs(((i * 2) % 5) - 1.5) * 5 - s[2] / 2), t = clock * (0.16 + (i % 3) * 0.05) + i * 2.3, px = x + Math.sin(t) * far, py = y - 42 + ((i * 2) % 5) * 6 + Math.sin(t * 1.7) * 2; w.globalAlpha = 0.88; put(w, 'fs_' + f.k, px, py, Math.cos(t) > 0); w.globalAlpha = 1; });
}
function drawThing(w, it, scene) {
  const T = THINGS[it.k], on = scene.extras(it), hop = scene.hop(it);
  if (T.sh) shadow(w, it.x + 1, it.y - T.sh[1] + 1, T.sh[0], T.sh[1]); else if (it.k === 'bed') { w.globalAlpha = 0.5; w.fillStyle = '#4f8a5a'; w.fillRect(it.x - 24, it.y, 49, 2); w.globalAlpha = 1; }
  const y = it.y - hop, more = (e) => put(w, `${it.k.startsWith('pot') ? 'pot' : it.k}+${e}`, it.x, y, it.flip);
  put(w, thingSprite(it, scene.colour(it)), it.x, y, it.flip);
  const front = (e) => (EXTRA_DEPTH[e] || 0) > 0 || it.k.startsWith('pot');
  if (!it.p.length || it.k === 'arch') { if (it.k !== 'arch') for (const e of on) more(e); }
  it.p.forEach((p, i) => {
    const s = spotOf(it, i); s.y -= hop;
    if (p) drawPlant(w, p, s, scene); else if (scene.glow(s.kind)) s.kind === 'arch' ? spotMark(w, s.x, s.y - 4, 22, 5) : spotMark(w, s.x, s.y - (s.kind === 'pot' ? 1 : 3), s.kind === 'pot' ? 7 : 14, s.kind === 'pot' ? 2 : 6);
  });
  if (it.k === 'arch') for (const e of on) more(e); else if (it.p.length) for (const e of on) if (front(e)) more(e);
}
function spotMark(w, x, y, rx, ry) { const on = Math.sin(clock * 5) > 0; w.fillStyle = on ? '#ffe98a' : '#fff6cf'; w.globalAlpha = 0.9; for (let a = 0; a < 40; a++) { const t = (a / 40) * Math.PI * 2; w.fillRect(Math.round(x + Math.cos(t) * rx), Math.round(y + Math.sin(t) * ry), 2, 1); } w.globalAlpha = 1; }
function drawPlant(w, p, s, scene) {
  const n = plantSprite(p), P = PLANTS[p.s];
  if (s.kind !== 'pond' && s.kind !== 'arch' && s.kind !== 'pot') { const r = s.kind === 'tree' ? [0, 9, 14, 24, 32][p.g] : [0, 5, 9, 13, 16][p.g]; if (s.kind === 'tree') shadow(w, s.x + 4, s.y + 2, r, Math.round(r / 5) + 1); }
  const gust = air.gust * (WEATHER.wind.blow ? 1 : 0), t = clock + s.x * 0.7, d = p.dead ? 0 : gust > 0.3 ? Math.round(Math.sin(clock * 3.2 + s.x * 0.05) * 0.7 + 0.7) : Math.sin(t * 0.9) > 0.86 ? 1 : 0, pop = p.pop > 0 ? Math.round(Math.abs(Math.sin(p.pop * 9)) * 4 * p.pop) : 0, shake = p.need && p.h <= 1 && Math.sin(clock * 22) > 0.4 && Math.sin(clock * 2) > 0 ? 1 : 0;
  if (p.need === 'soak') { w.globalAlpha = 0.85; w.fillStyle = '#5f93b8'; ellipse(w, s.x, s.y + 1, 13, 3); w.fillStyle = '#a9d3e6'; ellipse(w, s.x - 2, s.y, 6 + Math.round(Math.sin(clock * 4)), 1); w.globalAlpha = 1; }
  drawBehind(w, p, s);
  if (p.need === 'bend') putBent(w, n, s.x, s.y, 5 + Math.round(Math.sin(clock * 5) * 2));
  else putSway(w, n, s.x + shake, s.y - pop + (s.kind === 'pond' ? Math.round(Math.sin(t) * 0.5) : 0), s.kind === 'pond' || s.kind === 'arch' || p.tie ? 0 : d);
  drawOver(w, p, s);
}
function putBent(c, n, x, y, lean) { // each row leans a little more than the one below
  const s = SPRITES[n]; if (!s) return; const X = Math.round(x) - s[4], Y = Math.round(y) - s[5]; for (let r = 0; r < s[3]; r++) { const q = Math.max(0, (s[5] - r) / s[5]); c.drawImage(art.sprites, s[0], s[1] + r, s[2], 1, X + Math.round(lean * q * q * (1 + s[3] / 60)), Y + r, s[2], 1); }
}
const LAMPS = { arch: [[-21, -50, 24], [0, -80, 26], [21, -50, 24]], topiary: [[0, -40, 30]] };
function drawNight(X, Y, items, scene) {
  const L = glow.x; L.globalCompositeOperation = 'source-over'; L.fillStyle = '#6e74b8'; L.fillRect(0, 0, view.w, view.h);
  const lamps = [];
  for (const it of items) {
    const on = scene.extras(it); let l = [];
    if (it.k === 'lantern') l = THINGS.lantern.light; if (it.k === 'gazebo') l = on.includes('lights') ? THINGS.gazebo.light : [[0, -36, 46]];
    if (on.includes('lights') && LAMPS[it.k]) l = LAMPS[it.k]; for (const a of l) lamps.push([it.x + a[0] - X, it.y + a[1] - Y, a[2], it.y - Y]);
  }
  for (const [r, c] of [[1, '#8f86b4'], [0.7, '#c2a29c'], [0.42, '#f6d08f']]) { L.fillStyle = c; for (const a of lamps) { ellipse(L, a[0], a[1], a[2] * r, a[2] * r * 0.9); ellipse(L, a[0], a[3], a[2] * r * 1.05, a[2] * r * 0.36); } }
  copy.x.globalCompositeOperation = 'copy'; copy.x.drawImage(world.c, 0, 0);
  const w = world.x; w.globalCompositeOperation = 'multiply'; w.drawImage(glow.c, 0, 0); w.globalCompositeOperation = 'destination-in'; w.drawImage(copy.c, 0, 0); w.globalCompositeOperation = 'source-over';
  ctx.drawImage(world.c, 0, 0);
  ctx.save(); ctx.translate(-X, -Y);
  for (const it of items) {
    if (scene.extras(it).includes('lights')) put(ctx, it.k + '+lights', it.x, it.y, it.flip);
    if (it.k === 'lantern') { ctx.fillStyle = '#fff6c8'; ctx.fillRect(it.x - 2, it.y - 51, 4, 5); ctx.fillStyle = '#ffd978'; ctx.fillRect(it.x - 2, it.y - 46, 4, 2); }
  }
  for (let i = 0; i < 9; i++) { const x = X + ((i * 97 + Math.sin(clock * 0.3 + i) * 30 + 500) % view.w), y = 150 + ((i * 41) % 110) + Math.sin(clock * 0.7 + i * 2) * 8; if (Math.sin(clock * 1.7 + i * 1.3) > 0) { ctx.fillStyle = '#fff3a0'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); ctx.fillStyle = 'rgba(255,236,140,.35)'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); } }
  ctx.restore();
}
function ellipse(c, x, y, rx, ry) { x = Math.round(x); y = Math.round(y); rx = Math.round(rx); ry = Math.max(1, Math.round(ry)); for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(1 - (j / (ry + 0.3)) ** 2)); c.fillRect(x - w, y + j, w * 2 + 1, 1); } }

// does this spot of the picture touch a filled dot of the drawing?
function touches(n, sx, sy, x, y, flip) {
  const s = SPRITES[n]; if (!s) return false; const px = Math.floor(s[4] + (flip ? x - sx : sx - x)), py = Math.floor(s[5] + sy - y);
  if (px < 0 || py < 0 || px >= s[2] || py >= s[3]) return false;
  return solid ? solid.a[(s[1] + py) * solid.w + s[0] + px] === 1 : true;
}
