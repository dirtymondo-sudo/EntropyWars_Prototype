// playtest_interface.js — THE INTERFACE PROBE (2026-11-29, playtest_jelly.js with her on P1; ACTS=idle,attack,ifPlug,ifSurge,ifBalance,ifUpload,hit,death;
// FLAGS=__pgTilt=25,__pgDy=-1 moves the view). Was: THE JELLYFISH PROBE (2026-11-28, repo-only dev tooling, never uploaded to R2). playtest_brain.js with the
// jellyfish (male) on P1: its idle, attack, four spells, a hit and its death, each picture with the live rig's numbers (the bell's
// pulse, the rim, lift / nod / turn, three tentacle tips against their roots). MODEL=<url> swaps the file (the deep sea crown).
// Needs the server (npm start). Never run two probes at once.
//   TAG=a SHOTS=8 GAP=700 ZOOM=6 node playtest_jelly.js   -> shots/jelly/<TAG>_*.png + <TAG>.json
// Notes: docs/notes/champions-combat.md "THE JELLYFISH, A REAL ONE".
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const REPO = __dirname;
const OUT = path.join(__dirname, 'shots', process.env.OUTDIR || 'interface'); fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'run', MAP = process.env.MAP || '';
const FLAGS = (process.env.FLAGS || '').split(',').filter(Boolean);
const N = +(process.env.SHOTS || 8), GAP = +(process.env.GAP || 110), ZOOM = +(process.env.ZOOM || 6);
const ACTS = (process.env.ACTS || 'idle,attack,raceJellySting,raceJellyBloom,raceJellyNet,raceJellyRebirth,hit,death').split(',');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const READ = () => {
  const sc = ThreeRenderer.hq.dev.scene(); const out = [];
  if (!window.__ifN || !window.__ifN.length || !window.__ifN[0].parent) { window.__ifN = []; sc.traverse(n => { if (n.userData && n.userData.ewIf && n.parent) { let v = true; for (let p = n; p; p = p.parent) if (p.visible === false) v = false; if (v) window.__ifN.push(n); } }); }
  const V = new THREE.Vector3();
  for (const R of window.__ifN) { const g = n => { const o = R.getObjectByName(n); return o ? o.getWorldPosition(V).toArray().map(x => +x.toFixed(2)) : null; };
    const w = R.getObjectByName('ewIfWires'); const S = R._ewIf;
    out.push({ root: R.getWorldPosition(V).toArray().map(x => +x.toFixed(2)), scale: +R.getWorldScale(V).x.toFixed(3), cube: g('ewIfCube'), head: g('Head'), hips: g('Hips'), foot: g('LeftFoot'), lhand: g('LeftHand'), wires: w ? (w.geometry.attributes.position ? w.geometry.attributes.position.count : 0) : null, wvis: w ? w.visible : null, expr: S ? S.expr : null, plugs: S && S.plugs ? S.plugs.map(p => p && p.tid) : null }); }
  let clip = null; try { const u = GAME.state.units.find(x => x.player === 1 && x.race === 'interface'); clip = (window.__jfClipOf && window.__jfClipOf(u)) || null; } catch (e) {}
  return { n: out.length, rigs: out.slice(0, 2), clip };
};
(async () => {
  const browser = await require(path.join(REPO, 'probe-fast.js')).launch(chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true });
  await ctx.addInitScript((flags) => { try { localStorage.setItem('ew_cinematicActionCam', flags.indexOf('__noCine=1') >= 0 ? '0' : '1'); } catch (e) {} for (const f of flags) { const [k, val] = f.split('='); window[k] = val === undefined ? true : (isNaN(+val) ? val : +val); } }, FLAGS);
  const page = await ctx.newPage();
  page.on('console', m => { const t = m.text(); if (/animation library|PropertyBinding|unit gear|\[3D\]|\[VFX\]/.test(t) || (m.type() === 'error' && !/Raycaster/.test(t) && !/Failed to load resource|ERR_/.test(t))) console.log('CON', t.slice(0, 300)); });
  page.on('pageerror', e => console.log('PAGEERR', e.message.split('\n')[0].slice(0, 240)));
  await page.goto('http://localhost:3000/', { waitUntil: 'load', timeout: 120000 });
  for (let i = 0; i < 120; i++) { if (await page.evaluate(() => typeof window._goToVsCpu === 'function' && !!window.GAME).catch(() => false)) break; await sleep(1000); }
  await sleep(4000);
  console.log('build', await page.evaluate(() => JSON.stringify(window.EW_BUILD || null)));
  await page.evaluate(() => { window.EW_DISABLE_INTRO_CINE = true; });
  if (process.env.MODEL) console.log('model', await page.evaluate((m) => { RACE_MODELS_3D.jellyfish.male.model = m; return m; }, process.env.MODEL));
  await page.evaluate(() => window._goToVsCpu());
  await sleep(2500);
  console.log('launch', await page.evaluate((id) => {
    try {
      const mi = id ? MS_MAP_LIST.findIndex(x => x.modeId === id || x.id === id) : -1; if (mi >= 0) _msSelectedMap = mi;
      const gi = MS_GAME_MODES.findIndex(x => x.id === 'tdm'); if (gi >= 0) _msSelectedGM = gi;
      if (typeof window._msConfirm === 'function') { window._msConfirm(); return 'confirm map ' + mi; }
    } catch (e) { return 'err:' + e.message; }
    return 'none';
  }, MAP));
  await sleep(2500);
  const START = () => { const st = GAME.state; try { window.applyPartyBuild(false); } catch (e) {}
    st.partyMeta[1] = st.partyMeta[1] || [];
    st.partyMeta[1][0] = Object.assign({}, st.partyMeta[1][0], { race: (window.__pgRace || 'interface'), gender: window.__pgGender || 'female' }); delete st.partyMeta[1][0].customSpells; delete st.partyMeta[1][0].appearance;
    st.teamLockedIn = true; try { window.startMatch(); } catch (e) { return 'err ' + e.message; } return 'started'; };
  console.log('start', await page.evaluate(START));
  for (let i = 0; i < 60; i++) { if (await page.evaluate(() => window.GAME?.state?.phase) === 'battle') break; await sleep(1000); }
  { let ok = 0; for (let i = 0; i < 90 && ok < 5; i++) { await sleep(1000); const ph = await page.evaluate(() => GAME.state.phase); if (ph === 'battle') ok++; else { ok = 0; if (i % 8 === 7) { console.log('restart (phase ' + ph + ')'); await page.evaluate(START); } } } }
  await page.evaluate(() => { window.GAME.state.controllers = { 1: 'local', 2: 'local' }; });
  const LOADING = () => { const vis = e => e && e.offsetParent && getComputedStyle(e).opacity > 0.1; return [...document.querySelectorAll('.ls-status, .ls-hint')].some(vis) || [...document.querySelectorAll('div,span')].some(e => e.childElementCount === 0 && /TAP TO SKIP/.test(e.textContent) && vis(e)); };
  for (let i = 0; i < 480; i++) { if (!(await page.evaluate(LOADING).catch(() => true))) break; if (i % 30 === 0) console.log('loading…'); await sleep(1000); }
  await sleep(6000);
  console.log('spot', await page.evaluate(() => {
    const bw = GAME.bw(), bh = GAME.bh(); let best = null, bs = 1e9;
    for (let y = 1; y < bh - 1; y++) for (let x = Math.min(5, bw >> 1); x < bw - 1; x++) {
      let hs = [], bad = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -4; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (!GAME.isInside(X, Y)) { bad += 5; continue; } hs.push(getHeightAt(X, Y) || 0); try { if (getObjectAt(X, Y)) bad += 2; if (typeof isWaterTile === 'function' && isWaterTile(X, Y)) bad += 3; } catch (e) {} }
      const s = (Math.max(...hs) - Math.min(...hs)) * 4 + bad + Math.hypot(x - bw / 2, y - bh / 2) * 0.3;
      if (s < bs) { bs = s; best = { x, y }; }
    }
    window.__pgSpot = best || { x: bw >> 1, y: bh >> 1 }; return JSON.stringify(window.__pgSpot);
  }));
  /* the Point Guard at the spot, one foe three squares off, everybody else in a corner */
  const STAGE = (zoom) => { const st = GAME.state, P = window.__pgSpot, pg = st.units.find(u => u.player === 1 && u.race === (window.__pgRace || 'interface')); if (!pg) return 'no jellyfish: ' + st.units.map(u => u.race).join(',');
    const foe = st.units.find(u => u.player === 2), put = (u, x, y) => { u.x = x; u.y = y; try { u.z = getHeightAt(x, y); } catch (e) {} };
    st.units.forEach(u => { u.dead = false; u._dying = false; u.maxHp = Math.max(u.maxHp, 6000); u.hp = u.maxHp; if (!window.__keep) u.status = []; });
    const ally = st.units.find(u => u.player === 1 && u !== pg), foe2 = st.units.find(u => u.player === 2 && u !== foe); put(pg, P.x - (window.__pgDist || 2), P.y); put(foe, P.x, P.y); put(ally, P.x - 3, P.y + 2); put(foe2, P.x - 1, P.y - 2); if (window.__hurt) { foe.hp = Math.round(foe.maxHp * 0.9); ally.hp = Math.round(ally.maxHp * 0.3); pg.hp = Math.round(pg.maxHp * 0.5); } let k = 0; st.units.forEach(u => { if (u !== pg && u !== foe && u !== ally && u !== foe2) put(u, u.player === 1 ? 0 : 1, k++ % 4); });
    pg.facing = 'right'; st.controllers = { 1: 'local', 2: 'local' }; st._blitzActiveUnitId = pg.id; st.aiThinking = false; st.currentPlayer = 1; st._actionExecuting = false;
    try { ThreeRenderer.invalidateUnits(); GAME.markDirty(); GAME.renderIfDirty && GAME.renderIfDirty(); } catch (e) {}
    /* the battle camera frames the board by itself: the probe holds its own close view (CAM=0 leaves the game's) */
    clearInterval(window.__pgCam);
    if (zoom > 0 && window.__pgLock && !camera.__pgLocked) { camera.__pgLocked = 1; const T = window.__pgTilt || 40; for (const [k, v] of [['zoom', zoom], ['_tz', zoom], ['tilt', T], ['_tt', T]]) { try { Object.defineProperty(camera, k, { get: () => v, set() {}, configurable: true }); } catch (e) {} } }   // __pgLock=1: a cast's own camera cannot pull out (parts + VFX seen close)
    if (zoom > 0) window.__pgCam = setInterval(() => { try { const u = GAME.state.units.find(q => q.id === pg.id), c = camera; c.x = c._tx = u.x + (window.__pgDx || 0); c.y = c._ty = u.y + (window.__pgDy || 0); c.zoom = c._tz = zoom; c.tilt = c._tt = window.__pgTilt || 40; } catch (e) {} }, 30);
    return 'staged ' + pg.id + ' at ' + pg.x + ',' + pg.y; };
  console.log(await page.evaluate(STAGE, ZOOM));
  await sleep(14000);   // the round banner goes
  const hideMenu = () => page.evaluate(() => { [...document.querySelectorAll('div,section,aside')].filter(e => e.childElementCount > 2 && /END TURN/.test(e.textContent || '') && e.getBoundingClientRect().width < innerWidth * 0.6).forEach(e => { e.style.visibility = 'hidden'; }); });
  const shot = async (name, waitMs) => {
    await page.evaluate((ms) => { window.__pgHeld = 0; setTimeout(() => { window.__ewHold = true; window.__pgHeld = performance.now(); }, ms); }, waitMs);
    for (let i = 0; i < 1600; i++) { if (await page.evaluate(() => window.__pgHeld > 0).catch(() => false)) break; await sleep(25); }
    const info = await page.evaluate(READ).catch(e => ({ err: e.message }));
    await hideMenu(); await page.screenshot({ path: `${OUT}/${TAG}_${name}.png` });
    await page.evaluate(() => { if (window.__ewRelease) window.__ewRelease(); else window.__ewHold = false; });
    console.log('SHOT', name, JSON.stringify(info)); return info;
  };
  const rows = [];
  for (const act0 of ACTS) {
    const one = act0.match(/~(\d+)$/), act = act0.replace(/~\d+$/, '');   // <act>~<ms> = ONE picture that long after it (a held picture stops the frame, not an effect's clock)
    if (act === 'idle') { for (let i = 0; i < N; i++) rows.push([act, i, await shot('idle_' + i, 400 + i * GAP)]); continue; }
    console.log(await page.evaluate(STAGE, ZOOM)); await sleep(2500);
    const r = await page.evaluate((act) => { const st = GAME.state, pg = st.units.find(u => u.player === 1 && u.race === (window.__pgRace || 'interface')), foe = st.units.find(u => u.player === 2 && u.x === window.__pgSpot.x);
      pg.ap = 9; pg.mp = pg.maxMp = 999; pg._spellCooldowns = {}; pg._spellsUsedThisTurn = {}; pg.movesLeft = 9; pg.hasMoved = false; pg.hasAttacked = false;
      try {
        if (act === 'hit') { foe.ap = 9; foe.hasAttacked = false; foe.x = pg.x + 1; foe.y = pg.y; ThreeRenderer.invalidateUnits(); st._blitzActiveUnitId = foe.id; st.currentPlayer = 2; st.actionMode = 'attack'; const f = GAME.doAttack || window.doAttack; return 'hit ' + (f ? f(foe, pg.x, pg.y, pg.z) : 'none'); }
        if (act === 'death') { foe.ap = 9; foe.hasAttacked = false; pg.hp = 1; foe.x = pg.x + 1; foe.y = pg.y; ThreeRenderer.invalidateUnits(); st._blitzActiveUnitId = foe.id; st.currentPlayer = 2; st.actionMode = 'attack'; const f = GAME.doAttack || window.doAttack; return 'death ' + (f ? f(foe, pg.x, pg.y, pg.z) : 'none'); }
        if (act === 'walk') { st.actionMode = 'move'; const f = GAME.doMove || window.doMove; return 'move ' + (f ? f(pg, pg.x + 2, pg.y, pg.z) : 'none'); }
        if (act === 'attack') { pg.x = foe.x - 2; ThreeRenderer.invalidateUnits(); st.actionMode = 'attack'; const f = GAME.doAttack || window.doAttack; return 'attack ' + (f ? f(pg, foe.x, foe.y, foe.z) : 'none'); }
        if (/^geo:/.test(act)) { if (window.__slow && !window.__slowOn) { window.__slowOn = 1; const p0 = performance.now.bind(performance), t0 = p0(), k = +window.__slow; performance.now = () => t0 + (p0() - t0) * k; }   /* FLAGS=__slow=0.2: effects run in slow motion so a held picture lands on the moment */ const q = act.split(':'), al = st.units.find(u => u.player === 1 && u !== pg && u.y === window.__pgSpot.y + 2); if (q[2] === 'ally') { al.x = foe.x; al.y = foe.y; foe.x += 3; ThreeRenderer.invalidateUnits(); } const T = q[2] === 'ally' ? al : foe; return 'geo ' + ThreeVFXEffects.fireGeometry(q[1], T.x, T.y, +q[3] || undefined, { fromX: pg.x, fromY: pg.y, owner: pg.player }); }   // geo:<spell>:<foe|ally>[:radius] = the spell's 3D effect alone, the probe's camera held
        if (/:/.test(act)) { const who = act.split(':')[1], t = who === 'ally' ? st.units.find(u => u.player === 1 && u !== pg && u.y === window.__pgSpot.y + 2) : st.units.find(u => u.player === 2 && u !== foe && u.y === window.__pgSpot.y - 2); const sp0 = JSON.parse(JSON.stringify(SPELL_BY_ID[act.split(':')[0]])); pg.spells = [sp0]; pg._spellSlots = [sp0.id]; st.actionMode = 'spell'; st.selectedTool = sp0.name; return 'spell on ' + who + ' ' + (t && t.race) + ' ' + GAME.doSpell(pg, t.x, t.y, t.z); }
        if (/@/.test(act)) { const d = act.split('@')[1].split('_').map(Number), spA = JSON.parse(JSON.stringify(SPELL_BY_ID[act.split('@')[0]])); pg.spells = [spA]; pg._spellSlots = [spA.id]; st.actionMode = 'spell'; st.selectedTool = spA.name; return 'spell at ' + d + ' ' + GAME.doSpell(pg, pg.x + d[0], pg.y + d[1], getHeightAt(pg.x + d[0], pg.y + d[1])); }   // <spell>@dx_dy = cast at a square beside the caster
        if (act === 'swing') { triggerAttackAnim(pg, foe.x, foe.y); return 'swing ' + JSON.stringify(ThreeRenderer.ifClipOf(pg.id)) + ' kind ' + (GAME.state._attackAnimKind && GAME.state._attackAnimKind[pg.id]); }   // the basic attack's clip alone, no delivery
        if (act === 'state') return JSON.stringify(st.units.filter(u => u._plugSrcId || u === pg).map(u => [u.race, u.player, u.hp + '/' + u.maxHp, u.mp, JSON.stringify(u.status), u._plugSeq]));
        const sp = JSON.parse(JSON.stringify(SPELL_BY_ID[act === 'slam' ? 'ifPlug' : act])); if (act === 'slam') { sp.animSlot = 'castMelee'; }   /* slam = the basic attack's clip seen as a cast (the holds line up with a cast) */ pg.spells = [sp]; pg._spellSlots = [sp.id]; st.actionMode = 'spell'; st.selectedTool = sp.name;
        const self = !(sp.range > 0); return 'spell ' + GAME.doSpell(pg, self ? (window.__pgSelf ? pg.x : pg.x + 2) : foe.x, self ? pg.y : foe.y, self && window.__pgSelf ? pg.z : foe.z);
      } catch (e) { return 'threw ' + e.message; } }, act);
    console.log('ACT', act, r);
    if (process.env.TRACE) {   // no pictures: her swing sampled every 50 ms for TRACE ms (PIC=ms,ms takes a picture at those times, no hold)
      const pics = (process.env.PIC || '').split(',').filter(Boolean).map(Number); const t0 = Date.now();
      const trP = page.evaluate((ms) => new Promise(res => { const R = (window.__ifN || [])[0], out = [], t0 = performance.now(); if (!R) return res([]);
        const sw = R.getObjectByName('ewIfSwing'), hg = R.getObjectByName('ewIfHang'), cb = R.getObjectByName('ewIfCube'), E = new THREE.Euler();
        const iv = setInterval(() => { const t = performance.now() - t0; E.setFromQuaternion(sw.quaternion, 'XYZ'); out.push([Math.round(t), +E.x.toFixed(2), +E.y.toFixed(2), +E.z.toFixed(2), +hg.position.y.toFixed(2), +cb.position.z.toFixed(2), (ThreeRenderer.ifClipOf(GAME.state.units.find(q => q.race === 'interface' && q.player === 1).id) || []).join('/')]); if (t > ms) { clearInterval(iv); res(out); } }, 50); }), +process.env.TRACE);
      for (const pm of pics) { await sleep(Math.max(0, pm - (Date.now() - t0))); await page.screenshot({ path: `${OUT}/${TAG}_${act}_t${pm}.png` }); }
      const tr = await trP; console.log('TRACE', act, JSON.stringify(tr.filter((x, i) => i % 2 === 0)));
      await sleep(2500); continue;
    }
    const marks = one ? [+one[1]] : process.env.MARKS ? process.env.MARKS.split(',').map(Number) : (act === 'walk' ? [150, 300, 450, 600] : [350, 700, 1100, 1700]);
    let last = 0; for (const m of marks) { rows.push([act, m, await shot(act.replace(/:/g, '-') + '_' + m, m - last)]); last = m; }
    await sleep(3500);
  }
  fs.writeFileSync(`${OUT}/${TAG}.json`, JSON.stringify(rows, null, 1));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
