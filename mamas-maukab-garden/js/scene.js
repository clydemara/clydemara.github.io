'use strict';
// The look of the weather: sky colours, clouds, rain, wind and sun. Only drawing, no rules.
const SKIES = {
  clear: ['#8fcbe0', '#a9d9e3', '#c5e6e2', '#dff0df', '#f3f3d8'], cloudy: ['#a3bfcc', '#b6ced6', '#c9dbdd', '#dbe7e0', '#ebeeda'], light: ['#8fb0c4', '#a5c1cf', '#bacfd6', '#cddcda', '#dfe7d6'],
  hot: ['#6fc0e6', '#9bd4e6', '#d2e6cf', '#f7e6ab', '#ffd98a'], heavy: ['#6d84a0', '#7f96ae', '#93a8ba', '#a9bbc3', '#c0cdc8'], wind: ['#86bcd6', '#a2cfdd', '#bcdcdd', '#d6e8dc', '#ecf0da'],
  night: ['#3b3a74', '#57498a', '#82589a', '#bb6d98', '#f0958c'], nightwet: ['#2f3461', '#434676', '#5f5686', '#85688f', '#b18394'],
};
const TINT = { heavy: ['#5d7fa8', 0.2], light: ['#7d9fb8', 0.1], cloudy: ['#8fa6b4', 0.08], hot: ['#ffb347', 0.13], wind: ['#9ac0c8', 0.05] };
const mixHex = (a, b, t) => { const f = (h, i) => parseInt(h.slice(i, i + 2), 16); return '#' + [1, 3, 5].map((i) => Math.round(f(a, i) + (f(b, i) - f(a, i)) * t).toString(16).padStart(2, '0')).join(''); };
const air = { k: 'clear', was: 'clear', t: 1, bow: 0, gust: 0 }; // the change from one weather to the next takes a few seconds
function airMove(dt) {
  const k = G.sky.k; if (k !== air.k) { air.was = air.k; air.k = k; air.t = 0; if (WEATHER[air.was].wet && !WEATHER[k].wet) air.bow = 26; }
  air.t = Math.min(1, air.t + dt / 3); air.bow = Math.max(0, air.bow - dt); air.gust = WEATHER[k].blow ? air.t : WEATHER[air.was].blow ? 1 - air.t : 0;
}
const airIs = (k) => (air.k === k ? air.t : air.was === k ? 1 - air.t : 0); // how much of this weather is in the air, 0 to 1
function skyColours() {
  const pal = (k) => (G.night ? SKIES[WEATHER[k].clouds ? 'nightwet' : 'night'] : SKIES[k]); if (air.t >= 1) return pal(air.k);
  const t = Math.round(air.t * 12) / 12, a = pal(air.was), b = pal(air.k); return a.map((c, i) => mixHex(c, b[i], t));
}
function drawSky(X, Y) {
  const night = G.night, S = skyColours(), yb = [-400, 18, 36, 52, 66, 160];
  for (let i = 0; i < 5; i++) { ctx.fillStyle = S[i]; ctx.fillRect(0, yb[i] - Y, view.w, yb[i + 1] - yb[i] + 1); }
  for (let i = 1; i < 5; i++) { ctx.fillStyle = S[i]; for (let x = -(X % 4) - 4; x < view.w; x += 4) ctx.fillRect(x, yb[i] - Y - 1, 1, 1); ctx.fillStyle = S[i - 1]; for (let x = -(X % 4) - 2; x < view.w; x += 4) ctx.fillRect(x, yb[i] - Y, 1, 1); }
  if (night && !WEATHER[air.k].clouds) {
    ctx.fillStyle = '#ffe9b8'; for (let i = 0; i < 86; i++) { const x = ((i * 137.5) % 2400) - X * 0.25, y = ((i * 53) % 84) - 44 - Y; if (Math.sin(clock * 0.8 + i) > -0.7) ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }
    const mx = Math.round(view.w * 0.62), my = 4 - Y; ctx.fillStyle = '#fff3c9'; disc(ctx, mx, my, 9); ctx.fillStyle = S[0]; disc(ctx, mx + 4, my - 3, 8);
  }
  if (!night) { // a small sun on clear days and a big one when it is hot
    const h = airIs('hot'), c = Math.max(airIs('clear'), airIs('wind') * 0.8); if (h > 0.05 || c > 0.05) { const r = Math.round(7 + 6 * h), x = Math.round(view.w * 0.7), y = Math.round(20 - Y + 34 * (1 - Math.max(h, c))); ctx.globalAlpha = 0.35; ctx.fillStyle = '#fff6cf'; disc(ctx, x, y, r + 5 + (h > 0.5 ? Math.round(Math.sin(clock * 2)) : 0)); ctx.globalAlpha = 1; ctx.fillStyle = '#ffd35c'; disc(ctx, x, y, r); ctx.fillStyle = '#fff0a0'; disc(ctx, x - 1, y - 1, r - 3); if (h > 0.5) { ctx.fillStyle = '#ffd35c'; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.13, q = r + 8 + (i % 2); for (let j = 0; j < 5; j++) ctx.fillRect(Math.round(x + Math.cos(a) * (q + j)), Math.round(y + Math.sin(a) * (q + j)), 2, 2); } } }
    if (air.bow > 0) { const a = Math.min(1, air.bow / 6, (26 - air.bow) / 4) * 0.55, x = Math.round(view.w * 0.3 - X * 0.1), y = 112 - Y; ctx.globalAlpha = a; ['#ee7f78', '#f7b267', '#fbe68b', '#96cf87', '#79b3dd', '#a78bd0'].forEach((c, i) => { ctx.fillStyle = c; const r = 92 - i * 3; for (let d = 0; d <= 1; d += 0.0035) { const q = Math.PI * d; ctx.fillRect(Math.round(x - Math.cos(q) * r), Math.round(y - Math.sin(q) * r), 3, 3); } }); ctx.globalAlpha = 1; }
  }
  const row = (k, a, n, fast) => { if (a <= 0.02 || !k) return; ctx.globalAlpha = a; for (let i = 0; i < n; i++) { const w = 1700, x = ((((i * (1700 / n) * 1.05 + clock * (2 + (i % 3)) * fast) % w) + w) % w) - 130 - X * 0.2; put(ctx, k + (i % 3), x, [20, 2, 34, -14, 12, 28, -4, 16][i % 8] - Y); } ctx.globalAlpha = 1; };
  const kind = (k) => (night ? (WEATHER[k].clouds ? 'gcloud' : null) : { m: 'mcloud', g: 'gcloud' }[WEATHER[k].clouds] || 'cloud'), many = (k) => (WEATHER[k].clouds === 'g' ? 22 : WEATHER[k].clouds ? 13 : k === 'hot' ? 2 : 6), f = 1 + air.gust * 7;
  if (air.t < 1) row(kind(air.was), 1 - air.t, many(air.was), f); row(kind(air.k), air.t, many(air.k), f);
}
// in front of the garden: a soft tint, rain drops, leaves in the wind. Never so much that a plant is hard to see.
function drawAir(X, Y) {
  for (const k in TINT) { const a = airIs(k); if (a > 0.02 && !(G.night && k === 'hot')) { ctx.globalAlpha = TINT[k][1] * a; ctx.fillStyle = TINT[k][0]; ctx.fillRect(0, 0, view.w, view.h); } } ctx.globalAlpha = 1;
  const big = airIs('heavy'), small = airIs('light'), area = view.w * view.h / 90000;
  if (small > 0.05) { ctx.fillStyle = G.night ? '#b9c9ee' : '#f2fbff'; ctx.globalAlpha = 0.75; for (let i = 0; i < 46 * area * small; i++) { const x = (((i * 71.3 - X) % view.w) + view.w) % view.w, y = (i * 131.7 + clock * (120 + (i % 5) * 14)) % view.h; ctx.fillRect(Math.round(x), Math.round(y), 1, 4); } }
  if (big > 0.05) {
    ctx.fillStyle = G.night ? '#a9bbe6' : '#e4f2fb'; ctx.globalAlpha = 0.72; for (let i = 0; i < 120 * area * big; i++) { const y = (i * 131.7 + clock * (290 + (i % 5) * 26)) % view.h, x = (((i * 71.3 - X - y * 0.3) % view.w) + view.w) % view.w; for (let j = 0; j < 3; j++) ctx.fillRect(Math.round(x) - j, Math.round(y) + j * 3, 1, 3); }
    ctx.globalAlpha = 0.9; for (let i = 0; i < 34 * area * big; i++) { const t = (clock * 2.2 + i * 0.37) % 1, n = Math.floor(clock * 2.2 + i * 0.37), x = Math.round((i * 97 + n * 61) % view.w), y = Math.round(134 - Y + ((i * 41 + n * 29) % 150)); if (t < 0.5) { const d = Math.round(t * 6); ctx.fillRect(x - d - 1, y - 1, 1, 1); ctx.fillRect(x + d + 1, y - 1, 1, 1); if (t < 0.2) ctx.fillRect(x, y - 2, 1, 2); } }
  }
  ctx.globalAlpha = 1;
  if (air.gust > 0.05) {
    const g = air.gust; for (let i = 0; i < 11 * area * g; i++) { const sp = 70 + (i % 4) * 22, W = view.w + 60, x = ((i * 113 + clock * sp) % W) - 30, y = (i * 67) % (view.h - 30) + 14 + Math.sin(clock * 3 + i) * 7; put(ctx, 'bit' + ((i + Math.floor(clock * 4 + i)) % 3), x, y); }
    ctx.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) { const t = (clock * 0.45 + i * 0.21) % 1, x0 = t * (view.w + 220) - 160, y0 = 22 + ((i * 71) % (view.h - 60)); ctx.globalAlpha = 0.5 * Math.sin(t * Math.PI) * g; for (let j = 0; j < 76; j++) ctx.fillRect(Math.round(x0 + j), Math.round(y0 + Math.sin(j * 0.07 + i) * 2.5), 1, 1); for (let a = 0; a < 5; a += 0.16) ctx.fillRect(Math.round(x0 + 76 + Math.sin(a) * 6), Math.round(y0 + Math.sin(75 * 0.07 + i) * 2.5 - 6 + Math.cos(a) * 6), 1, 1); } ctx.globalAlpha = 1;
  }
}
const coverSize = (p, kind) => (kind === 'tree' && p.g > 2 ? 2 : p.g > 2 || kind === 'tree' ? 1 : p.g > 1 ? 1 : 0);
function drawBehind(w, p, s) { // the stick a plant is tied to, and the pole of its cover
  const a = SPRITES[plantSprite(p)], h = a ? a[5] : 12;
  if (p.tie) put(w, 'stick' + (h < 18 ? 0 : h < 34 ? 1 : h < 54 ? 2 : 3), s.x - (h < 18 ? 5 : 3), s.y);
  if (p.cov) { const top = Math.round(s.y - h - 5), x = s.x + Math.round((a ? a[2] : 12) * 0.3) + 2; w.fillStyle = '#5b3a36'; w.fillRect(x - 1, top, 4, s.y - top + 1); w.fillStyle = '#cf9a62'; w.fillRect(x, top, 2, s.y - top); }
}
function drawOver(w, p, s) { if (p.cov) { const a = SPRITES[plantSprite(p)], h = a ? a[5] : 12; put(w, 'cover' + coverSize(p, s.kind), s.x + 1, s.y - h - 3 + (p.pop > 0 ? -Math.round(p.pop * 6) : 0)); } }
