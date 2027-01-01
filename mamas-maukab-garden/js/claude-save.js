'use strict';
// Only used when the game runs as a private page inside Claude: the garden is also kept with the page,
// so it opens the same on a tablet and a phone. On any other address this file does nothing.
window.claudeSaves = false;
(() => {
  if (!window.claude || !window.claude.use) return;
  const me = Math.random().toString(36).slice(2); // this visit
  let doc = null, ready = false, busy = false, waiting = null, timer = 0, lastSent = 0, answered = null;
  const mine = () => ui.kept || (demo ? readSave() : G); // the real garden, also while an example is on screen
  const unpack = (d) => { try { return tidy(JSON.parse(d.garden)); } catch (e) { return null; } };

  window.openClaudeSave = () => {
    const play = $('play'); play.disabled = true; play.textContent = 'One moment…';
    const open = () => { if (!answered) return; answered = null; play.disabled = false; play.textContent = 'Play'; };
    answered = open; setTimeout(open, 6000); // never make her wait longer than this
    connect().catch(() => {}).then(() => { if (!doc) open(); });
  };
  async function connect() {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); const id = db && user && (await user.id()); if (!id) return;
    doc = db.doc(`data/users/${id}/garden`);
    doc.onSnapshot((s) => {
      if (!s.exists) { if (s.metadata && s.metadata.fromCache) return; if (!ready) begun(null); return; }
      const d = s.data(); if (!ready) { if (s.metadata && s.metadata.fromCache) return; begun(d); return; }
      if (d.by !== me && d.savedAt > lastSent && !window.gardenHeld) elsewhere(d);
    }, () => { if (answered) answered(); });
  }
  // the first answer: the newer garden wins, and one with nothing in it never replaces a real one
  function begun(d) {
    ready = true; window.claudeSaves = true; const g = d && unpack(d), here = mine(); lastSent = d ? d.savedAt : 0;
    const a = (g && g.resetAt) || 0, b = (here && here.resetAt) || 0; // a reset counts on the other device too, and an old garden never comes back by itself
    if (g && (a > b || (a === b && hasProgress(g) && (!hasProgress(here) || g.savedAt > here.savedAt)))) { if (ui.mode === 'title') swap(g); else { window.gardenHeld = true; offer(g, 'Your saved garden is here'); } }
    if (answered) answered(); if (!window.gardenHeld && !demo) window.onGardenSaved(G);
  }
  function elsewhere(d) { const g = unpack(d); if (!g || ui.mode === 'title') { if (g) { swap(g); lastSent = d.savedAt; } return; } window.gardenHeld = true; offer(g, 'Played on another device'); }
  function swap(g) { ui.kept = null; demo = false; G = g; air.k = air.was = G.sky.k; play.visitor = null; play.guests = []; goHome(); save(); }
  function offer(g, head) {
    ui.incoming = g; if (hunt) leaveHunt(); if (ui.mode === 'shop') closeShop(); setMode('garden');
    windowOpen(`<div class="head"><h2>${head}</h2></div><div class="scroll"><p><b>Saved there:</b> ${describe(g)}.</p><p><b>On this screen:</b> ${describe(mine())}.</p><p>Which one do you want to keep?</p></div><div class="row wrap acts">${btn('claudeuse', 'The saved one', 'green')}${btn('claudekeep', 'This one')}</div>`, false);
  }
  DOmore.claudeuse = () => { window.gardenHeld = false; useCopy(); };
  DOmore.claudekeep = () => { window.gardenHeld = false; ui.incoming = null; windowClose(); save(); };

  window.onGardenSaved = (g) => { if (!ready || window.gardenHeld || demo) return; waiting = { garden: JSON.stringify(g), savedAt: g.savedAt, v: g.v, by: me }; if (!timer && !busy) timer = setTimeout(send, 700); };
  async function send() {
    timer = 0; if (!waiting || busy || window.gardenHeld) return; busy = true; const d = waiting; waiting = null; lastSent = Math.max(lastSent, d.savedAt);
    try { await doc.set(d); window.claudeSaves = true; } catch (e) { window.claudeSaves = false; if (!waiting) waiting = d; }
    busy = false; if (waiting && !timer) timer = setTimeout(send, window.claudeSaves ? 700 : 8000);
  }
  for (const e of ['pagehide', 'visibilitychange']) addEventListener(e, () => { if (timer && (e === 'pagehide' || document.hidden)) { clearTimeout(timer); send(); } });
})();
