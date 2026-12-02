// playtest_combos.js — THE COMBO PROBE (2026-12-02, repo-only dev tooling, never uploaded to R2).
// Every dual tech (data.js COMBO_REGISTRY) is a SPELL for any VFX / animation pass: this probe fires them all through the
// real GAME.doComboAttack (cut-in page, action camera, the set piece, damage numbers) in a real VS CPU match with the real
// R2 assets. Two P1 units stand side by side, one P2 unit two squares off; the pair is given the combo's two types.
// One picture per mark (a fresh combo per picture: a held screenshot stops the frame loop, not the combo's timers):
//   l600 = 600 ms after the LAUNCH (the piece's charge), h150 = 150 ms after the hit, s1200 = 1200 ms after the combo starts.
//   COMBOS=all TIMES=l700,h120,h600 TAG=after node playtest_combos.js          (needs `npm start`; never two probes at once)
//   COMBOS="Crusader's Charge,Void Rift" · FLAGS=EW_NO_COMBO_PIECES (the old looks + the old pace) · SLOW=0.25 (slow clock)
//   -> shots/combos/<TAG>_<combo>_<mark>.png + <TAG>.json (launch -> hit ms, the fps)
// Notes: docs/notes/spells-vfx.md "THE DUAL TECH SET PIECES".
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const REPO = __dirname;
const OUT = path.join(REPO, 'shots', 'combos'); fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'run';
const MAP = process.env.MAP || '';
const FLAGS = (process.env.FLAGS || '').split(',').filter(Boolean);
const TIMES = (process.env.TIMES || 'l700,h150').split(',');
const W = +(process.env.W || 1280), H = +(process.env.H || 720);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const FIRE = (a) => {
  const st = GAME.state, R = window.COMBO_REGISTRY || (typeof COMBO_REGISTRY !== 'undefined' ? COMBO_REGISTRY : null);
  const key = Object.keys(R).find(k => R[k].name === a.name); if (!key) return { err: 'no combo ' + a.name };
  const [tA, tB] = key.split('|');
  const p1 = st.units.filter(u => u.player === 1), foe = st.units.find(u => u.player === 2);
  if (p1.length < 2 || !foe) return { err: 'units' };
  const A = p1[0], B = p1[1];
  st.controllers = { 1: 'local', 2: 'local' };
  st.units.forEach(u => { u.dead = false; u._dying = false; u.maxHp = Math.max(u.maxHp, 9000); u.hp = u.maxHp; u.status = []; u.statuses && (u.statuses.length = 0); u._lastComboRound = -99; });
  const P = window.__cbSpot, put = (u, x, y) => { u.x = x; u.y = y; try { u.z = getHeightAt(x, y); } catch (e) {} };
  put(foe, P.x, P.y); put(A, P.x - 2, P.y); put(B, P.x - 2, P.y + 1);
  { let k = 0; st.units.forEach(u => { if (u !== A && u !== B && u !== foe) put(u, P.far.x + (u.player === 1 ? 0 : 1), P.far.y + (k++ % 3)); }); }
  A.types = [tA]; B.types = [tB];
  A.ap = 9; B.ap = 9; st._blitzActiveUnitId = A.id; st.aiThinking = false; st.currentPlayer = 1; st._actionExecuting = false;
  try { setUnitFacing(A, 1, 0); setUnitFacing(B, 1, -1); } catch (e) {}
  try { ThreeRenderer.invalidateUnits(); GAME.markDirty(); GAME.renderIfDirty && GAME.renderIfDirty(); } catch (e) {}
  const t0 = performance.now();
  let ms = 0;
  try { ms = GAME.doComboAttack(A, B, foe.x, foe.y, foe.z); } catch (e) { return { err: 'threw ' + e.message }; }
  return { ms: ms || 1, at: t0, key };
};

(async () => {
  const browser = await require(path.join(REPO, 'probe-fast.js')).launch(chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, ignoreHTTPSErrors: true });
  await ctx.addInitScript((flags) => { try { localStorage.setItem('ew_cinematicActionCam', '1'); } catch (e) {} for (const f of flags) { const [k, val] = f.split('='); window[k] = val === undefined ? true : (isNaN(+val) ? val : +val); } }, FLAGS);
  const page = await ctx.newPage();
  page.on('console', m => { const t = m.text(); if (/\[COMBO\]|\[VFX\]/.test(t) || (m.type() === 'error' && !/Raycaster/.test(t) && !/Failed to load resource|ERR_/.test(t))) console.log('CON', t.slice(0, 240)); });
  page.on('pageerror', e => console.log('PAGEERR', e.message.split('\n')[0].slice(0, 240)));
  await page.goto('http://localhost:3000/', { waitUntil: 'load', timeout: 120000 });
  for (let i = 0; i < 120; i++) { if (await page.evaluate(() => typeof window._goToVsCpu === 'function' && !!window.GAME).catch(() => false)) break; await sleep(1000); }
  await sleep(4000);
  console.log('build', await page.evaluate(() => JSON.stringify(window.EW_BUILD || null)));
  await page.evaluate(() => { window.EW_DISABLE_INTRO_CINE = true; });
  await page.evaluate(() => window._goToVsCpu());
  await sleep(2500);
  console.log('launch', await page.evaluate((id) => {
    try {
      const mi = id ? MS_MAP_LIST.findIndex(x => x.modeId === id || x.id === id) : -1;
      if (mi >= 0) _msSelectedMap = mi;
      const gi = MS_GAME_MODES.findIndex(x => x.id === 'tdm'); if (gi >= 0) _msSelectedGM = gi;
      if (typeof window._msConfirm === 'function') { window._msConfirm(); return 'confirm map ' + mi; }
    } catch (e) { return 'err:' + e.message; }
    return 'none';
  }, MAP));
  await sleep(2500);
  const START = () => { const st = GAME.state; try { window.applyPartyBuild(false); } catch (e) {} st.teamLockedIn = true; try { window.startMatch(); } catch (e) { return 'err ' + e.message; } return 'started'; };
  console.log('start', await page.evaluate(START));
  { let ok = 0; for (let i = 0; i < 120 && ok < 5; i++) { await sleep(1000); const ph = await page.evaluate(() => GAME.state.phase); if (ph === 'battle') ok++; else { ok = 0; if (i % 10 === 9) { console.log('restart (phase ' + ph + ')'); await page.evaluate(START); } } } }
  await page.evaluate(() => { window.GAME.state.controllers = { 1: 'local', 2: 'local' }; });
  const LOADING = () => { const vis = e => e && e.offsetParent && getComputedStyle(e).opacity > 0.1; return [...document.querySelectorAll('.ls-status, .ls-hint')].some(vis) || [...document.querySelectorAll('div,span')].some(e => e.childElementCount === 0 && /TAP TO SKIP/.test(e.textContent) && vis(e)); };
  for (let i = 0; i < 480; i++) { if (!(await page.evaluate(LOADING).catch(() => true))) break; if (i % 30 === 0) console.log('loading…'); await sleep(1000); }
  await sleep(6000);
  const NAMES = await page.evaluate(() => Object.values(window.COMBO_REGISTRY || COMBO_REGISTRY).map(c => c.name));
  const LIST = (!process.env.COMBOS || process.env.COMBOS === 'all') ? NAMES : process.env.COMBOS.split(',');
  /* warm every combo prop before the first picture (the match drip would get there, this is quicker) */
  await page.evaluate((L) => { const V = window.ThreeVFXEffects; if (V && V.comboWarm) L.forEach(n => V.comboWarm(n)); }, LIST);
  await sleep(15000);
  console.log('spot', await page.evaluate(() => {
    const bw = GAME.bw(), bh = GAME.bh(); let best = null, bs = 1e9;
    for (let y = 2; y < bh - 2; y++) for (let x = 4; x < bw - 2; x++) {
      let hs = [], bad = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -3; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (!GAME.isInside(X, Y)) { bad += 5; continue; } hs.push(getHeightAt(X, Y) || 0); try { if (getObjectAt(X, Y)) bad += 2; if (typeof isWaterTile === 'function' && isWaterTile(X, Y)) bad += 3; } catch (e) {} }
      const s = (Math.max(...hs) - Math.min(...hs)) * 4 + bad + Math.hypot(x - bw / 2, y - bh / 2) * 0.3;
      if (s < bs) { bs = s; best = { x, y }; }
    }
    if (!best) best = { x: bw >> 1, y: bh >> 1 };
    best.far = { x: 0, y: 0 };
    window.__cbSpot = best; return JSON.stringify([bw, bh, best, bs]);
  }));
  if (process.env.SLOW) await page.evaluate((k) => { const pn = performance.now.bind(performance), base = pn(); let v = base, last = base; performance.now = () => { const t = pn(); if (!window.__ewHold) v += (t - last) * k; last = t; return v; }; }, +process.env.SLOW);
  await page.evaluate(() => { let n = 0, t0 = performance.now(); const f = () => { n++; const t = performance.now(); if (t - t0 >= 1000) { window.__cbFps = Math.round(n * 1000 / (t - t0)); n = 0; t0 = t; } (window.__ewRawRaf || requestAnimationFrame)(f); }; f(); });
  const rows = [];
  for (const name of LIST) {
    for (const T of TIMES) {
      const r = await page.evaluate(FIRE, { name });
      if (r.err) { console.log('FIRE FAIL', name, JSON.stringify(r)); break; }
      const kind = String(T)[0], val = +String(T).slice(1);
      /* the page parks its own frame loop at the mark (probe-fast's hold) */
      await page.evaluate((a) => {
        window.__cbHeld = 0;
        const hold = () => { window.__ewHold = true; window.__cbHeld = performance.now(); };
        /* wait on the PAGE's clock (a SLOW clock runs slower than a timer) */
        const holdAt = (t) => { const w = setInterval(() => { if (performance.now() >= t) { clearInterval(w); hold(); } }, 4); };
        if (a.kind === 's') { holdAt(a.at + a.val); return; }
        const iv = setInterval(() => {
          const s = window.__cbStat && window.__cbStat();
          const ok = s && s.launch > a.at;
          if (ok || performance.now() - a.at > 15000) {
            clearInterval(iv);
            const ref = ok ? (a.kind === 'l' ? s.launch : s.hit) : performance.now();
            holdAt(ref + a.val);
          }
        }, 8);
      }, { kind, val, at: r.at });
      for (let i = 0; i < 1600; i++) { if (await page.evaluate(() => window.__cbHeld > 0).catch(() => false)) break; await sleep(25); }
      const info = await page.evaluate((at) => { const s = window.__cbStat ? window.__cbStat() : null; return { props: s && JSON.stringify(s.props), held: Math.round(window.__cbHeld - at), fps: window.__cbFps, launch: s && s.launch > at ? Math.round(s.launch - at) : null, hit: s && s.hit > at ? Math.round(s.hit - at) : null }; }, r.at);
      const pic = `${TAG}_${name.replace(/[^A-Za-z]+/g, '_')}_${T}.png`;
      await page.evaluate(() => { const hit = [...document.querySelectorAll('div,section,aside')].filter(e => e.childElementCount > 2 && /END TURN/.test(e.textContent || '') && e.getBoundingClientRect().width < innerWidth * 0.6); hit.forEach(e => { e.style.visibility = 'hidden'; }); });
      await page.screenshot({ path: `${OUT}/${pic}` });
      await page.evaluate(() => { if (window.__ewRelease) window.__ewRelease(); else window.__ewHold = false; });
      rows.push({ name, T, pic, info });
      console.log('SHOT', name, T, JSON.stringify(info));
      await sleep(3500);
      for (let i = 0; i < 60; i++) { if (await page.evaluate(() => camera._cineShotId == null && !GAME.state._actionExecuting)) break; await sleep(250); }
    }
  }
  fs.writeFileSync(`${OUT}/${TAG}.json`, JSON.stringify(rows, null, 1));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
