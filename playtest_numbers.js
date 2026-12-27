// playtest_numbers.js — THE NUMBERS PROBE (2026-12-27, repo-only dev tooling, never uploaded to R2).
// The floating numbers' worst cases in a real VS CPU arena fight, fired through the real engine, each photographed at its
// thickest moment and measured (how big a number is, how much of the bodies the pops cover, pops lying on pops, a pop
// nearer another unit than its own):
//   hybrid  = the Hybrid Assault combo, five hits on one Bigfoot · roots = Bigfoot's Entangling Roots over four foes in a file
//   file    = a number + two words on each of four foes in a file, no spell camera · nexus = the acting unit in the central Nexus
//   TAG=before SCENES=hybrid,roots,file,nexus node playtest_numbers.js   (needs npm start; never two probes at once)
//   a scene written old:<scene> runs with EW_OLD_NUMBERS + EW_NEXUS_LOW (as before 12-27), for an A/B in one run · STORE='{"ux":{...}}' = a UI Maker store · W, H
//   -> shots/numbers/<TAG>_<scene>_<n>.png + <TAG>.json. Notes: docs/notes/spells-vfx.md "EACH UNIT ITS OWN STACK".
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'shots', 'numbers'); fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'run', MAP = process.env.MAP || '';
const FLAGS = (process.env.FLAGS || '').split(',').filter(Boolean);
const SCENES = (process.env.SCENES || 'hybrid,roots,file,nexus').split(',');
const W = +(process.env.W || 1280), H = +(process.env.H || 720);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const FOES = 5;

const START = () => { const st = GAME.state; try { window.applyPartyBuild(false); } catch (e) {}
  const set = (p, i, race, gender) => { st.partyMeta[p] = st.partyMeta[p] || []; st.partyMeta[p][i] = Object.assign({}, st.partyMeta[p][i] || st.partyMeta[p][0], { race, gender }); delete st.partyMeta[p][i].customSpells; delete st.partyMeta[p][i].appearance; };
  try { set(1, 0, 'bigfoot', 'male'); set(1, 1, 'fortune teller', 'male'); set(1, 2, 'cyborg', 'male'); set(2, 0, 'bigfoot', 'male'); } catch (e) {}
  st.teamLockedIn = true; try { window.startMatch(); } catch (e) { return 'err ' + e.message; } return 'started'; };

/* the stage: everyone well, nobody acting; then the scene's own places */
const STAGE = (scene) => {
  const st = GAME.state, P = window.__nbSpot, bw = GAME.bw(), bh = GAME.bh();
  const p1 = st.units.filter(u => u.player === 1), p2 = st.units.filter(u => u.player === 2);
  const put = (u, x, y) => { u.x = x; u.y = y; try { u.z = getHeightAt(x, y); } catch (e) {} };
  st.controllers = { 1: 'local', 2: 'local' };
  st.units.forEach(u => { u.dead = false; u._dying = false; u.maxHp = Math.max(u.maxHp, 9000); u.hp = u.maxHp; u.mp = u.maxMp = 999; u.status = {}; u._lastComboRound = -99; u.ap = 9; u._spellCooldowns = {}; u._spellsUsedThisTurn = {}; });
  let k = 0; const used = new Set(), away = (u) => { for (;;) { const x = k % bw, y = (k / bw | 0) ? bh - 1 : 0; k++; if (!used.has(x + ',' + y)) { put(u, x, y); return; } } };
  const big = st.units.find(u => u.player === 1 && u.race === 'bigfoot') || p1[0], foeBig = st.units.find(u => u.player === 2 && u.race === 'bigfoot') || p2[0];
  const S = window.__nb = { cast: null, foes: [] };
  let act = big;
  if (scene === 'hybrid') { const A = p1.find(u => u !== big), B = p1.find(u => u !== big && u !== A); A.types = ['alien']; B.types = ['human']; put(foeBig, P.x, P.y); put(A, P.x - 2, P.y); put(B, P.x - 2, P.y + 1); act = A; S.B = B.id; S.foes = [foeBig.id]; st.units.forEach(u => { if (u !== A && u !== B && u !== foeBig) away(u); }); }
  else if (scene === 'roots' || scene === 'file') { const F = p2.slice(0, 4); put(big, P.x - 1, P.y); F.forEach((u, i) => put(u, P.x + i, P.y)); S.foes = F.map(u => u.id); S.aim = [P.x + 1, P.y]; S.cam = { x: P.x + 1.5, y: P.y, yaw: 90 }; st.units.forEach(u => { if (u !== big && !F.includes(u)) away(u); }); }
  else if (scene === 'nexus') { const n = Object.entries(st.nexusPoints || {}).find(([k2, v]) => v && !v.isSpawn) || Object.entries(st.nexusPoints || {}).find(([, v]) => v && v.zoneX != null); if (!n) return 'no nexus ' + Object.keys(st.nexusPoints || {}); const z = n[1]; put(big, z.zoneX, z.zoneY); put(foeBig, z.zoneX + 3, z.zoneY + 1); z.progress = 2; S.cam = { x: z.zoneX + 0.5, y: z.zoneY + 0.5 }; S.foes = [foeBig.id]; S.zone = [z.zoneX, z.zoneY, z.zoneSize]; st.units.forEach(u => { if (u !== big && u !== foeBig) away(u); }); }
  S.cast = act.id;
  st._blitzActiveUnitId = act.id; st.selectedUnitId = act.id; st.aiThinking = false; st.currentPlayer = 1; st.activePlayer = 1; st._actionExecuting = false; st.actionMode = null;
  S.foes.forEach(id => { const u = st.units.find(q => q.id === id); try { setUnitFacing(u, -1, 0); } catch (e) {} });
  try { setUnitFacing(act, 1, 0); } catch (e) {}
  try { ThreeRenderer.invalidateUnits(); GAME.markDirty(); GAME.renderIfDirty && GAME.renderIfDirty(); } catch (e) {}
  return 'staged ' + JSON.stringify(st.units.map(u => u.race + '@' + u.x + ',' + u.y));
};
const FIRE = (scene) => {
  const st = GAME.state, S = window.__nb, u = st.units.find(q => q.id === S.cast), f = st.units.find(q => q.id === S.foes[0]);
  S.at = performance.now(); S.pops = 0; S.first = 0;
  const A = window.ThreeAnim; if (!A.__nb) { A.__nb = A.floatingText; A.floatingText = function (x, y, t) { const r = A.__nb.apply(this, arguments); if (r && /^-\d/.test(String(t))) { window.__nb.pops++; if (!window.__nb.first) window.__nb.first = performance.now(); } return r; }; }
  try {
    if (scene === 'hybrid') return 'combo ' + GAME.doComboAttack(u, st.units.find(q => q.id === S.B), f.x, f.y, f.z);
    if (scene === 'roots') { const all = [].concat(...Object.values(window.SPELL_ROWS_FOR_PROBE || {})); let sp = (u.spells || []).concat(u._raceAbilities || []).find(s => s && s.id === 'raceEntanglingRoots') || all.find(s => s.id === 'raceEntanglingRoots');
      if (!sp) { const lists = [typeof SPELL_LIBRARY !== 'undefined' ? SPELL_LIBRARY : null, typeof SPELLS !== 'undefined' ? SPELLS : null, typeof RACE_ABILITIES !== 'undefined' ? RACE_ABILITIES : null, typeof RACE_SPELLS !== 'undefined' ? RACE_SPELLS : null]; const dig = (o, d) => { if (!o || d > 4 || typeof o !== 'object') return null; if (o.id === 'raceEntanglingRoots') return o; for (const v of Array.isArray(o) ? o : Object.values(o)) { const r = dig(v, d + 1); if (r) return r; } return null; }; for (const l of lists) { sp = dig(l, 0); if (sp) break; } }
      if (!sp) return 'no roots row'; u.spells = [sp].concat((u.spells || []).filter(s => s.id !== sp.id)); st.selectedTool = sp.name; st.actionMode = 'spell'; return 'roots ' + (GAME.doSpell || window.doSpell)(u, S.aim[0], S.aim[1], getHeightAt(S.aim[0], S.aim[1])); }
    if (scene === 'file') { S.foes.forEach((id, i) => { const v = st.units.find(q => q.id === id); showFloatingTextForUnit(v, '-' + (218 + i * 37), 'damage', { _hitPct: 22, _hitType: 'nature', _hitP: 2, _hitW: 1, durationMs: 1500 }); showFloatingTextForUnit(v, 'ROOTED', 'debuff', { durationMs: 1500 }); showFloatingTextForUnit(v, 'SUPER EFFECTIVE!', 'mult', { durationMs: 1500 }); }); return 'file'; }
    if (scene === 'nexus') { (window.channelNexus || GAME.channelNexus)(u); return 'channel'; }
  } catch (e) { return 'threw ' + e.message; }
};
const MEASURE = () => {
  const st = GAME.state, S = window.__nb, box = e => {
    const r = e.getBoundingClientRect(), bw0 = parseFloat(e.style.width) || e.width || 0, bh0 = parseFloat(e.style.height) || e.height || 0, kx = bw0 ? r.width / bw0 : 1, ky = bh0 ? r.height / bh0 : 1;
    const mL = e._ewMarginL != null ? e._ewMarginL : (e._ewMarginX || 0), mR = e._ewMarginR != null ? e._ewMarginR : (e._ewMarginX || 0);
    return { l: r.left + mL * kx, r: r.right - mR * kx, t: r.top + (e._ewMarginTop || 0) * ky, b: r.bottom - (e._ewMarginBot || 0) * ky, hero: !!e._ewHero }; };
  const pops = [...document.querySelectorAll('#floatTextOverlay > canvas')].filter(e => +e.style.opacity > 0.15).map(box).filter(b => b.r > b.l && b.b > b.t);
  const ov = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t)), ar = a => (a.r - a.l) * (a.b - a.t);
  let lap = 0; for (let i = 0; i < pops.length; i++) for (let j = i + 1; j < pops.length; j++) if (ov(pops[i], pops[j]) > 0.06 * Math.min(ar(pops[i]), ar(pops[j]))) lap++;
  const bodies = [S.cast].concat(S.foes).map(id => { const b = ThreeRenderer.unitScreenBox(id); if (!b) return null; const w = Math.max(10, b.h * 0.42); const B = { l: b.x - w / 2, r: b.x + w / 2, t: b.y - b.h / 2, b: b.y + b.h / 2 }; let n = 0; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const x = B.l + (i + .5) * w / 8, y = B.t + (j + .5) * b.h / 8; if (pops.some(p => x > p.l && x < p.r && y > p.t && y < p.b)) n++; } return Math.round(n / 0.64); });
  const hero = pops.filter(p => p.hero);
  return { pops: pops.length, nums: hero.length, numH: hero.map(p => +(100 * (p.b - p.t) / innerHeight).toFixed(1)), numW: hero.map(p => +(100 * (p.r - p.l) / innerWidth).toFixed(1)), overlaps: lap, bodyCover: bodies, sinceFire: Math.round(performance.now() - S.at), hits: S.pops, shot: camera._cineShotId != null,
    nexus: ThreeRenderer.nexusPlates ? ThreeRenderer.nexusPlates() : null };
};

(async () => {
  const browser = await require('./probe-fast.js').launch(chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, ignoreHTTPSErrors: true });
  await ctx.addInitScript(([flags]) => { try { localStorage.setItem('ew_cinematicActionCam', '1'); } catch (e) {} for (const f of flags) { const [k, v] = f.split('='); window[k] = v === undefined ? true : (isNaN(+v) ? v : +v); } }, [FLAGS]);
  const page = await ctx.newPage();
  page.on('console', m => { const t = m.text(); if (m.type() === 'error' && !/Raycaster|Failed to load resource|ERR_/.test(t)) console.log('CONERR', t.slice(0, 200)); });
  page.on('pageerror', e => console.log('PAGEERR', e.message.split('\n')[0].slice(0, 200)));
  await page.goto('http://localhost:3000/', { waitUntil: 'load', timeout: 120000 });
  for (let i = 0; i < 120; i++) { if (await page.evaluate(() => typeof window._goToVsCpu === 'function' && !!window.GAME).catch(() => false)) break; await sleep(1000); }
  await sleep(4000);
  console.log('build', await page.evaluate(() => JSON.stringify(window.EW_BUILD || null)));
  await page.evaluate(() => { window.EW_DISABLE_INTRO_CINE = true; window._goToVsCpu(); });
  await sleep(2500);
  console.log('launch', await page.evaluate((id) => { try { const mi = id ? MS_MAP_LIST.findIndex(x => x.modeId === id || x.id === id) : -1; if (mi >= 0) _msSelectedMap = mi; const gi = MS_GAME_MODES.findIndex(x => x.id === 'arena'); if (gi >= 0) _msSelectedGM = gi; window._msConfirm(); return 'map ' + mi + ' mode ' + gi + ' ' + MS_GAME_MODES.map(x => x.id); } catch (e) { return 'err ' + e.message; } }, MAP));
  await sleep(2500);
  console.log('start', await page.evaluate(START));
  { let ok = 0; for (let i = 0; i < 150 && ok < 5; i++) { await sleep(1000); const ph = await page.evaluate(() => GAME.state.phase); if (ph === 'battle') ok++; else { ok = 0; if (i % 10 === 9) { console.log('restart (phase ' + ph + ')'); await page.evaluate(START); } } } }
  await page.evaluate(() => { GAME.state.controllers = { 1: 'local', 2: 'local' }; });
  const LOADING = () => { const vis = e => e && e.offsetParent && getComputedStyle(e).opacity > 0.1; return [...document.querySelectorAll('.ls-status, .ls-hint')].some(vis) || [...document.querySelectorAll('div,span')].some(e => e.childElementCount === 0 && /TAP TO SKIP/.test(e.textContent) && vis(e)); };
  for (let i = 0; i < 480; i++) { if (!(await page.evaluate(LOADING).catch(() => true))) break; if (i % 30 === 0) console.log('loading…'); await sleep(1000); }
  await sleep(6000);
  console.log('spot', await page.evaluate(() => { const bw = GAME.bw(), bh = GAME.bh(); let best = null, bs = 1e9;
    for (let y = 2; y < bh - 2; y++) for (let x = 3; x < bw - 4; x++) { let hs = [], bad = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -2; dx <= 4; dx++) { const X = x + dx, Y = y + dy; if (!GAME.isInside(X, Y)) { bad += 5; continue; } hs.push(getHeightAt(X, Y) || 0); try { if (getObjectAt(X, Y)) bad += 2; if (isWaterTile(X, Y)) bad += 3; } catch (e) {} } const s = (Math.max(...hs) - Math.min(...hs)) * 4 + bad; if (s < bs) { bs = s; best = { x, y }; } }
    window.__nbSpot = best || { x: 4, y: 4 }; return JSON.stringify([bw, bh, best, bs]); }));
  const rows = []; let PRE = '';
  /* the picture at a mark on the page's own clock: hits = n numbers landed + ms */
  const shot = async (name, hits, ms) => { name = PRE + name;
    await page.evaluate(([hits, ms]) => { window.__nbHeld = 0; const t0 = performance.now(); let seen = 0; const iv = setInterval(() => { const S = window.__nb, now = performance.now(); if (!seen && (S.pops >= hits || now - t0 > 12000)) seen = now; if (seen && now - seen >= ms) { clearInterval(iv); window.__ewHold = true; window.__nbHeld = now; } }, 4); }, [hits, ms]);
    for (let i = 0; i < 1600; i++) { if (await page.evaluate(() => window.__nbHeld > 0).catch(() => false)) break; await sleep(25); }
    const m = await page.evaluate(MEASURE).catch(e => ({ err: e.message }));
    await page.screenshot({ path: `${OUT}/${TAG}_${name}.png` });
    await page.evaluate(() => { if (window.__ewRelease) window.__ewRelease(); else window.__ewHold = false; });
    rows.push(Object.assign({ name }, m)); console.log('SHOT', name, JSON.stringify(m));
  };
  for (const s0 of SCENES) {
    const old = s0.startsWith('old:'), sc = s0.replace('old:', ''); PRE = old ? 'old_' : '';
    await page.evaluate((o) => { window.EW_OLD_NUMBERS = o; window.EW_NEXUS_LOW = o; }, old);
    console.log(sc, await page.evaluate(STAGE, sc)); await sleep(3500);
    /* a steady lens on the scene for the pictures without a spell camera (CAM='{"zoom":3,"tilt":45}') */
    const aim = () => page.evaluate((c) => { const S = window.__nb; if (S.cam) camera.snap(Object.assign({ _force: true, zoom: 1.7, tilt: 40 }, S.cam, c)); }, process.env.CAM ? JSON.parse(process.env.CAM) : {});
    if (sc !== 'hybrid') { await aim(); await sleep(1500); await aim(); await sleep(400); }
    if (sc === 'nexus' && process.env.SWEEP) {   // SWEEP=1: the lens on the acting unit, on and behind the zone, two tilts, old and new: how much of its body the counter covers
      const rows = []; let cx = 0;
      for (const zoom of [1.4]) for (const tilt of [35, 55]) for (const [dx, dy] of [[-1, -1], [-1, 0]]) {
        const r = []; for (const o of [true, false]) { r.push(await page.evaluate(async ([o, dx, dy, tilt, zoom]) => {
          window.EW_NEXUS_LOW = o; const S = window.__nb, u = GAME.state.units.find(q => q.id === S.cast), nap = async k => { for (let i = 0; i < k; i++) await new Promise(f => requestAnimationFrame(f)); }; GAME.state._blitzActiveUnitId = GAME.state.selectedUnitId = u.id; GAME.state._actionExecuting = false;
          const x = S.zone[0] + dx, y = S.zone[1] + dy; if (u.x !== x || u.y !== y) { u.x = x; u.y = y; try { u.z = getHeightAt(x, y); } catch (e) {} ThreeRenderer.invalidateUnits(); GAME.markDirty(); GAME.renderIfDirty && GAME.renderIfDirty(); await nap(4); }
          const lens = { _force: true, x, y, zoom, tilt, yaw: 45 }; const t0 = performance.now(); for (let i = 0; i < 6 || performance.now() - t0 < 500; i++) { camera.snap(lens); GAME.markDirty(); await nap(1); }
          const n = ThreeRenderer.nexusPlates(), i = n.plates.findIndex(p => !/spawn/.test(p.key)), b = n.boxes[i], me = (n.bodies.find(q => q.id === u.id) || {}).box; if (!b || !me) return null;
          const w = Math.min(b[2], me[2]) - Math.max(b[0], me[0]), h = Math.min(b[3], me[3]) - Math.max(b[1], me[1]);
          return { c: w > 0 && h > 0 ? Math.round(100 * w * h / ((me[2] - me[0]) * (me[3] - me[1]))) : 0, up: n.plates[i].up, op: n.plates[i].op, me: me.join(), at: b.join() }; }, [o, dx, dy, tilt, zoom])); }
        if (r[0] && r[1]) rows.push({ zoom, tilt, dx, dy, old: r[0], now: r[1] }); console.log('VIEW', tilt, dx, dy, JSON.stringify(r)); }
      const bad = rows.filter(q => q.old.c > 0).sort((a, b) => b.old.c - a.old.c);
      console.log('SWEEP', rows.length, 'views; covered before', bad.length, 'after', rows.filter(q => q.now.c > 0).length); bad.slice(0, 14).forEach(q => console.log('SWEEPROW', JSON.stringify(q)));
      for (const q of bad.slice(0, 2)) { cx++; for (const o of [true, false]) { await page.evaluate(async ([o, q]) => { window.EW_NEXUS_LOW = o; const S = window.__nb, u = GAME.state.units.find(v => v.id === S.cast); u.x = S.zone[0] + q.dx; u.y = S.zone[1] + q.dy; try { u.z = getHeightAt(u.x, u.y); } catch (e) {} ThreeRenderer.invalidateUnits(); GAME.markDirty(); for (let i = 0; i < 6; i++) { camera.snap({ _force: true, x: u.x, y: u.y, zoom: q.zoom, tilt: q.tilt, yaw: 45 }); await new Promise(f => setTimeout(f, 200)); } }, [o, q]); PRE = o ? 'old_' : ''; await shot('nexus_sweep' + cx, 0, 100); } }
      continue; }
    if (sc === 'nexus' && process.env.CAMS) {   // CAMS='[{"zoom":1,"tilt":60,"yaw":45}]': the counter from several lenses, old and new
      let ci = 0; for (const c of JSON.parse(process.env.CAMS)) { ci++; for (const o of [true, false]) { await page.evaluate((o) => { window.EW_NEXUS_LOW = o; }, o); for (let i = 0; i < 4; i++) { await page.evaluate((c) => { camera.snap(Object.assign({ _force: true }, window.__nb.cam, c)); }, c); await sleep(500); } PRE = o ? 'old_' : ''; await shot('nexus_cam' + ci, 0, 100); } } continue; }
    if (sc === 'nexus') { await shot('nexus_rest', 0, 200); console.log(await page.evaluate(FIRE, sc)); await shot('nexus_channel', 0, 500); continue; }
    console.log('fire', await page.evaluate(FIRE, sc));
    if (sc === 'hybrid') { await shot('hybrid_3', 3, 200); await shot('hybrid_5', 5, 250); }
    else if (sc === 'roots') { await shot('roots_1', 1, 450); await shot('roots_2', 1, 800); }
    else await shot('file_1', 1, 600);
    for (let i = 0; i < 80; i++) { if (await page.evaluate(() => camera._cineShotId == null && !GAME.state._actionExecuting)) break; await sleep(250); }
    await sleep(3000);
  }
  fs.writeFileSync(`${OUT}/${TAG}.json`, JSON.stringify(rows, null, 1));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
