// playtest_finishers.js — THE FINISHER PROBE (2026-12-02, repo-only dev tooling, never uploaded to R2; from playtest_divine.js).
// A real VS CPU match; P1's first unit is RACE, a victim stands two squares off, the gauge is filled and the REAL doFinisher runs.
// One picture per mark in TIMES (ms after doFinisher; a fresh finisher per picture).
//   RACE=catgirl TIMES=3000,5000,7000 TAG=after node playtest_finishers.js
//   FLAGS=EW_FIN_TEXT TAG=before ...   = the old captions back (the before picture)
//   -> shots/finishers/<TAG>_<race>_<ms>.png. Needs the server (npm start). Never run two probes at once.
// Notes: docs/notes/spells-vfx.md "SHOW IT, DON'T SAY IT".
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const REPO = __dirname;
const OUT = path.join(__dirname, 'shots', 'finishers'); fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'run';
const RACE = process.env.RACE || 'catgirl';
const MAP = process.env.MAP || '';
const FLAGS = (process.env.FLAGS || '').split(',').filter(Boolean);
const ALL = ['saNotice', 'saMoonshot', 'saRedTape', 'saHorizon', 'saDeadline', 'saBorrowed', 'saEclipse', 'saRings'];
const SPELLS = (!process.env.SPELLS || process.env.SPELLS === 'all') ? ALL : process.env.SPELLS.split(',');
const TIMES = (process.env.TIMES || '3000,5000,7000').split(',');
const W = +(process.env.W || 1280), H = +(process.env.H || 720);
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* stand the caster and three enemies, hand over the spell, cast it. Returns what doSpell returned (its ms) or why not. */
const CAST = () => {
  const st = GAME.state;
  const caster = st.units.find(u => u.player === 1 && u.race === window.__pRace);
  if (!caster) return { err: 'no ' + window.__pRace };
  const foes = st.units.filter(u => u.player === 2).slice(0, 1);
  st.controllers = { 1: 'local', 2: 'local' };
  st.units.forEach(u => { u.dead = false; u._dying = false; u.maxHp = Math.max(u.maxHp, 6000); u.hp = u.maxHp; u.status = []; u.statuses && (u.statuses.length = 0); });
  const P = window.__dmSpots;
  const put = (u, x, y) => { u.x = x; u.y = y; try { u.z = getHeightAt(x, y); } catch (e) {} };
  put(foes[0], P.x, P.y); put(caster, P.x - 2, P.y); st.doors = [];
  { let k = 0; st.units.forEach(u => { if (u !== caster && foes.indexOf(u) < 0) put(u, P.far.x + (u.player === 1 ? 0 : 1), P.far.y + (k++ % 3)); }); }
  try { ThreeRenderer.invalidateUnits(); GAME.markDirty(); GAME.renderIfDirty && GAME.renderIfDirty(); } catch (e) {}
  foes[0].hp = 1;
  caster.ap = 9; st._blitzActiveUnitId = caster.id; st.aiThinking = false; st.currentPlayer = 1; st._actionExecuting = false;
  st.entropyGauge = st.entropyGauge || {}; st.entropyGauge[1] = 99999;
  let ok = false; try { ok = window.doFinisher(caster, foes[0].id); } catch (e) { return { err: 'finisher threw ' + e.message }; }
  return { ms: ok === false ? 0 : 1, at: performance.now(), fin: (window.getFinisherFor && (window.getFinisherFor(caster) || {}).name) };
};

(async () => {
  const browser = await require(path.join(REPO, 'probe-fast.js')).launch(chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, ignoreHTTPSErrors: true });
  await ctx.addInitScript((flags) => { try { localStorage.setItem('ew_cinematicActionCam', '1'); } catch (e) {} for (const f of flags) { const [k, val] = f.split('='); window[k] = val === undefined ? true : (isNaN(+val) ? val : +val); } }, [...FLAGS, '__pRace=' + RACE]);
  const page = await ctx.newPage();
  page.on('console', m => { const t = m.text(); if (/\[DMX\]|SIG3D|\[VFX\]|pz signature/.test(t) || (m.type() === 'error' && !/Raycaster/.test(t) && !/Failed to load resource|ERR_/.test(t))) console.log('CON', t.slice(0, 240)); });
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
  /* both forms on P1, then start */
  const START = (RACE) => { const st = GAME.state; try { window.applyPartyBuild(false); } catch (e) {}
    st.partyMeta[1] = st.partyMeta[1] || [];
    st.partyMeta[1][0] = Object.assign({}, st.partyMeta[1][0], { race: RACE, gender: 'male' }); delete st.partyMeta[1][0].customSpells; delete st.partyMeta[1][0].appearance;
    st.teamLockedIn = true; try { window.startMatch(); } catch (e) { return 'err ' + e.message; } return 'started'; };
  console.log('start', await page.evaluate(START, RACE));
  for (let i = 0; i < 60; i++) { if (await page.evaluate(() => window.GAME?.state?.phase) === 'battle') break; await sleep(1000); }
  { let ok = 0; for (let i = 0; i < 90 && ok < 5; i++) { await sleep(1000); const ph = await page.evaluate(() => GAME.state.phase); if (ph === 'battle') ok++; else { ok = 0; if (i % 8 === 7) { console.log('restart (phase ' + ph + ')'); await page.evaluate(START, RACE); } } } }
  await page.evaluate(() => { window.GAME.state.controllers = { 1: 'local', 2: 'local' }; });
  const LOADING = () => { const vis = e => e && e.offsetParent && getComputedStyle(e).opacity > 0.1; return [...document.querySelectorAll('.ls-status, .ls-hint')].some(vis) || [...document.querySelectorAll('div,span')].some(e => e.childElementCount === 0 && /TAP TO SKIP/.test(e.textContent) && vis(e)); };
  for (let i = 0; i < 480; i++) { if (!(await page.evaluate(LOADING).catch(() => true))) break; if (i % 30 === 0) console.log('loading…'); await sleep(1000); }
  await sleep(6000);
  console.log('units', await page.evaluate(() => JSON.stringify(GAME.state.units.map(u => [u.id, u.player, u.race, u.gender, u.x, u.y]))));
  /* an open spot: the flattest 5 x 3 patch near the middle of the board, and a far corner for the bystanders */
  console.log('spot', await page.evaluate(() => {
    const bw = GAME.bw(), bh = GAME.bh(); let best = null, bs = 1e9;
    for (let y = 1; y < bh - 1; y++) for (let x = Math.min(5, bw >> 1); x < bw - 1; x++) {
      let hs = [], bad = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -4; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (!GAME.isInside(X, Y)) { bad += 5; continue; } hs.push(getHeightAt(X, Y) || 0); try { if (getObjectAt(X, Y)) bad += 2; if (typeof isWaterTile === 'function' && isWaterTile(X, Y)) bad += 3; } catch (e) {} }
      const s = (Math.max(...hs) - Math.min(...hs)) * 4 + bad + Math.hypot(x - bw / 2, y - bh / 2) * 0.3;
      if (s < bs) { bs = s; best = { x, y }; }
    }
    if (!best) best = { x: bw >> 1, y: bh >> 1 };
    best.far = { x: 0, y: 0 };
    window.__dmSpots = best; return JSON.stringify([bw, bh, best, bs]);
  }));
  await page.evaluate(() => { let n = 0, t0 = performance.now(); const f = () => { n++; const t = performance.now(); if (t - t0 >= 1000) { window.__dmFps = Math.round(n * 1000 / (t - t0)); n = 0; t0 = t; } (window.__ewRawRaf || requestAnimationFrame)(f); }; f(); });
  if (process.env.EVAL) { console.log('EVAL', await page.evaluate(process.env.EVAL).catch(e => 'ERR ' + e.message)); }
  const rows = [];
  for (const T of TIMES) {
    const r = await page.evaluate(CAST);
    if (r.err || !r.ms) { console.log('FIN FAIL', JSON.stringify(r)); break; }
    const val = +T;
    await page.evaluate((a) => { window.__dmHeld = 0; setTimeout(() => { window.__ewHold = true; window.__dmHeld = performance.now(); }, Math.max(0, a.val - (performance.now() - a.at))); }, { val, at: r.at });
    for (let i = 0; i < 1600; i++) { if (await page.evaluate(() => window.__dmHeld > 0).catch(() => false)) break; await sleep(25); }
    const pic = `${TAG}_${RACE.replace(/\s+/g, '_')}_${T}.png`;
    await page.evaluate(() => { const hit = [...document.querySelectorAll('div,section,aside')].filter(e => e.childElementCount > 2 && /END TURN/.test(e.textContent || '') && e.getBoundingClientRect().width < innerWidth * 0.6); hit.forEach(e => { e.style.visibility = 'hidden'; }); });
    await page.screenshot({ path: `${OUT}/${pic}` });
    await page.evaluate(() => { if (window.__ewRelease) window.__ewRelease(); else window.__ewHold = false; });
    rows.push({ T, pic, fin: r.fin }); console.log('SHOT', r.fin, T, pic);
    for (let i = 0; i < 200; i++) { if (await page.evaluate(() => !GAME.state._actionExecuting && camera._cineShotId == null)) break; await sleep(250); }
    await sleep(2500);
  }
  fs.writeFileSync(`${OUT}/${TAG}.json`, JSON.stringify(rows, null, 1));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
