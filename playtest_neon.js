// playtest_neon.js — THE NEON SIGN GIRL PROBE (2026-12-03, repo-only dev tooling, never uploaded to R2; playtest_tangram.js for her).
// A real VS CPU match, both seats taken, she is stood in range of a knot of three enemies and casts through the real GAME.doSpell.
// One picture per mark in TIMES (c1200 = 1200 ms after the cast, h400 = 400 ms after the hit). IDLE=1 = her standing (ZOOM, YAWS=0,90,180,270
// = one picture a side) · UNMADE=1 = her finisher (the real doFinisher). MAP=prebuilt_strip = the Strip.
//   MAP=prebuilt_strip IDLE=1 YAWS=0,90,180,270 SPELLS=nsOpen,nsNeonHeart TIMES=c700 TAG=a node playtest_neon.js
//   -> shots/neon/<TAG>_<spell>_<mark>.png. Needs the server (npm start). Never run two probes at once.
// Notes: docs/notes/champions-combat.md "THE NEON SIGN GIRL".
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const REPO = __dirname;
const OUT = path.join(__dirname, 'shots', 'neon'); fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'run';
const MAP = process.env.MAP || '';
const FLAGS = (process.env.FLAGS || '').split(',').filter(Boolean);
const ALL = ['nsRebend', 'nsNeonHeart', 'nsFlicker', 'nsOpen', 'nsClosed', 'nsBlowout'];
const SPELLS = (!process.env.SPELLS || process.env.SPELLS === 'all') ? ALL : process.env.SPELLS === 'none' ? [] : process.env.SPELLS.split(',');
const TIMES = (process.env.TIMES || 'c700,c1500,h150,h500,h1100').split(',');
const W = +(process.env.W || 1280), H = +(process.env.H || 720);
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* stand the caster and three enemies, hand over the spell, cast it. Returns what doSpell returned (its ms) or why not. */
const CAST = (a) => {
  const st = GAME.state, spellId = a.spellId;
  const sp0 = SPELL_BY_ID[spellId]; if (!sp0) return { err: 'no spell ' + spellId };
  const form = 'female';
  const caster = st.units.find(u => u.player === 1 && u.race === 'neon sign girl');
  if (!caster) return { err: 'no neon sign girl' };
  const foes = st.units.filter(u => u.player === 2).slice(0, 3);
  st.controllers = { 1: 'local', 2: 'local' };
  st.units.forEach(u => { u.dead = false; u._dying = false; u.maxHp = Math.max(u.maxHp, 6000); u.hp = u.maxHp; u.status = []; u.statuses && (u.statuses.length = 0); });
  const P = window.__dmSpots;
  const put = (u, x, y) => { u.x = x; u.y = y; try { u.z = getHeightAt(x, y); } catch (e) {} };
  /* the caster's distance: next to them for the sweep, else what the range allows (2 to 4) */
  const self = !!sp0.aoeOriginSelf, d = self ? 1 : Math.max(1, Math.min(3, (sp0.range || 2)));
  if (sp0.kind === 'linePush') { put(foes[0], P.x, P.y); if (foes[1]) put(foes[1], P.x + 1, P.y); if (foes[2]) put(foes[2], P.x + 2, P.y); }
  else { put(foes[0], P.x, P.y); if (foes[1]) put(foes[1], P.x, P.y + 1); if (foes[2]) put(foes[2], P.x, P.y - 1); }
  if (a.mark) foes.forEach(f => { try { applyStatusPayload(f, { id: a.mark, duration: 3 }, '', caster); } catch (e) {} });
  st.doors = [];
  put(caster, P.x - d, P.y);
  { let k = 0; st.units.forEach(u => { if (u !== caster && foes.indexOf(u) < 0) put(u, P.far.x + (u.player === 1 ? 0 : 1), P.far.y + (k++ % 3)); }); }   /* a real square: a body sent to NaN never comes back */
  if (a.fin) { foes[0].hp = 1; }
  if (window.__saHp) { caster.hp = Math.max(1, Math.round(caster.maxHp * window.__saHp)); }   /* FLAGS=__saHp=0.3: the moons he has lost */
  try { ThreeRenderer.invalidateUnits(); GAME.markDirty(); GAME.renderIfDirty && GAME.renderIfDirty(); } catch (e) {}
  /* PIECE=1: the Unmade set piece alone on its own clock (no banner, no finisher): the cloud's 2 fps cannot keep a whole
     execution in step, so the folds and the lift are checked here */
  if (a.piece) {
    foes[0]._dying = true;   /* the probe's victim stays down: the solved square holds to its sink */
    try { camera.moveTo({ x: foes[0].x, y: foes[0].y, zoom: (typeof getCloseZoom === 'function' ? getCloseZoom() : 1.4) * (a.zoom || 1.6), duration: 0, _fogAllowed: true }); } catch (e) {}
    const t00 = performance.now() - 2;
    const ok = ThreeRenderer.tgAct(foes[0].id, 'sevenboards', { durMs: 1400 });   /* the Seven Boards set piece alone */
    const cuts = () => { const o = []; try { const D = ThreeRenderer.hq.dev; [D.scene(), D.hqScene()].filter(Boolean).forEach(S => S.traverse(n => { if (n.name === 'ew_tangram_cut') { let m = 0, vis = 0, cp = 0; n.traverse(q => { if (q.isMesh) { m++; if (q.visible) vis++; const mt = Array.isArray(q.material) ? q.material[0] : q.material; if (mt && mt.clippingPlanes) cp = mt.clippingPlanes.length; } }); const v = new THREE.Vector3(); n.children[0] && n.children[0].getWorldPosition(v); o.push([m, vis, cp, n.visible, +v.x.toFixed(1), +v.y.toFixed(1), +v.z.toFixed(1)]); } })); } catch (e) { o.push('err ' + e.message); } return JSON.stringify(o); };
    console.log('CUTS', cuts());
    if (ok) window.__tgAt0 = t00; else if (window.__tgAt0) return { ms: 1, form, at: window.__tgAt0, cuts: cuts() };   /* one cut, every mark on its clock */
    return { ms: ok ? 1 : 0, form, at: t00, cuts: cuts() };
  }
  /* UNMADE=1: the finisher itself (the gauge is filled, the real doFinisher runs) */
  if (a.unmade) {
    foes[0].hp = 1;   /* a kill: the execution's whole ending */
    caster.ap = 9; st._blitzActiveUnitId = caster.id; st.aiThinking = false; st.currentPlayer = 1; st._actionExecuting = false;
    st.entropyGauge = st.entropyGauge || {}; st.entropyGauge[1] = 99999;
    let ok = false; try { ok = window.doFinisher(caster, foes[0].id); } catch (e) { return { err: 'finisher threw ' + e.message }; }
    return { ms: ok === false ? 0 : 1, form, at: performance.now(), fin: JSON.stringify(window.getFinisherFor && window.getFinisherFor(caster)) };
  }
  const sp = JSON.parse(JSON.stringify(sp0));
  if (a.fx) {   /* FX=1: the look alone, fired straight at the effects (no cast), a fixed low camera: what the pieces look like */
    const V = window.ThreeVFXEffects, c = caster, t = foes[0], id = spellId;
    try { cineFaceCam(a.look === 'caster' ? c : t, { dist: a.dist || 5, tilt: a.tilt || 66, cut: true, duration: 0 }); } catch (e) {}
    const at = performance.now(), tiles = []; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) tiles.push({ x: c.x + dx, y: c.y + dy });
    try { if (sp.animSlot) ThreeRenderer.strikeRT.playAnim(c.id, [sp.animSlot]); } catch (e) {}
    if (/^ns/.test(id)) {   /* FX=1 on her rows: the tube's shape + the windup + the hit, at a set hold (HOLD ms), the camera between */
      try { camera.moveTo({ x: c.x + 1, y: c.y, zoom: (typeof getCloseZoom === 'function' ? getCloseZoom() : 1.4) * (a.dist || 1.1), duration: 0, _fogAllowed: true }); } catch (e) {}
      const self = !!sp.aoeOriginSelf || sp.range === 0, hold = +(window.__nsHold || 900);
      const r = sp.aoeRadius || 0, ft = []; if (self) { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) ft.push({ x: c.x + dx, y: c.y + dy }); } else for (let k = 1; k <= 4; k++) ft.push({ x: c.x + k, y: c.y });   /* the real footprint */
      const q = { sx: c.x, sy: c.y, tx: self ? c.x : c.x + 4, ty: c.y, uid: c.id, holdMs: hold, tiles: ft, glowKey: 'u' + c.id, glowHostile: 1 };
      if (sp.nsShape) V.fire('nsact', id, { uid: c.id, fx: 'shape', shape: sp.nsShape, big: !!sp.nsBig, durMs: sp.nsMs || 1300, sx: q.sx, sy: q.sy, tx: q.tx, ty: q.ty, owner: c.player });
      V.fire('windup', id, q); setTimeout(() => V.fire('burst', id, { tx: q.tx, ty: q.ty, sx: c.x, sy: c.y }), hold);
      return { ms: 1, form, at };
    }
    if (id === 'saMoonshot') V.fire('bolt', id, { fromX: c.x, fromY: c.y, toX: t.x, toY: t.y, flyMs: 420, casterId: c.id });
    else if (id === 'saRedTape' || id === 'saHorizon') V.fire('aoe', id, { cx: t.x, cy: t.y, tx: t.x, ty: t.y });
    else if (id === 'saEclipse' || id === 'saRings') { const q = { sx: c.x, sy: c.y, tx: c.x, ty: c.y, uid: c.id, holdMs: 1300, tiles }; V.fire('windup', id, q); setTimeout(() => V.fire('burst', id, q), 1300); }
    else V.fire('impact', id, { tx: t.x, ty: t.y, fromX: c.x, fromY: c.y, casterId: c.id });
    return { ms: 1, form, at };
  }
  caster.spells = [sp]; caster._spellSlots = [spellId]; caster._raceAbilities = [];
  caster.ap = 9; caster.mp = caster.maxMp = 999; caster._spellCooldowns = {}; caster._spellsUsedThisTurn = {};
  st._blitzActiveUnitId = caster.id; st.aiThinking = false; st.currentPlayer = 1;
  st.actionMode = 'spell'; st.selectedTool = sp.name;
  let ms = 0;
  if (a.idle) { try { camera.moveTo({ x: caster.x, y: caster.y, zoom: (typeof getCloseZoom === 'function' ? getCloseZoom() : 1.4) * (a.zoom || 1), duration: 0, _fogAllowed: true }); } catch (e) {} if (a.yaw != null) { try { const o = { _force: true, yaw: a.yaw }; if (a.tilt != null) o.tilt = a.tilt; camera.snap(o); } catch (e) {} } return { ms: 1, form, at: performance.now() }; }
  if (sp.pairPicks) { try { GAME.doSpell(caster, caster.x + 1, caster.y + 2, getHeightAt(caster.x + 1, caster.y + 2)); ms = GAME.doSpell(caster, caster.x + 1, caster.y - 2, getHeightAt(caster.x + 1, caster.y - 2)) || 1; } catch (e) { return { err: 'threw ' + e.message }; } return { ms, form, at: performance.now() }; }
  try { ms = GAME.doSpell(caster, self ? caster.x : foes[0].x, self ? caster.y : foes[0].y, self ? caster.z : foes[0].z) || 0; } catch (e) { return { err: 'threw ' + e.message }; }
  return { ms, form, at: performance.now(), impact: (window._EW_LAST_CAST_BEATS && window._EW_LAST_CAST_BEATS.spellId === spellId) ? window._EW_LAST_CAST_BEATS.impactMs : 1800, caster: [caster.x, caster.y], foe: [foes[0].x, foes[0].y] };
};

(async () => {
  const browser = await require(path.join(REPO, 'probe-fast.js')).launch(chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, ignoreHTTPSErrors: true });
  await ctx.addInitScript((flags) => { try { localStorage.setItem('ew_cinematicActionCam', '1'); } catch (e) {} for (const f of flags) { const [k, val] = f.split('='); window[k] = val === undefined ? true : (isNaN(+val) ? val : +val); } }, FLAGS);
  const page = await ctx.newPage();
  page.on('console', m => { const t = m.text(); if (/\[DMX\]|SIG3D|\[VFX\]|pz signature/.test(t) || (m.type() === 'error' && !/Raycaster/.test(t) && !/Failed to load resource|ERR_/.test(t))) console.log('CON', t.slice(0, 240)); });
  page.on('pageerror', e => console.log('PAGEERR', e.message.split('\n')[0].slice(0, 240)));
  await page.goto('http://localhost:3000/' + (process.env.URLQ || ''), { waitUntil: 'load', timeout: 120000 });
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
  const START = () => { const st = GAME.state; try { window.applyPartyBuild(false); } catch (e) {}
    st.partyMeta[1] = st.partyMeta[1] || [];
    st.partyMeta[1][0] = Object.assign({}, st.partyMeta[1][0], { race: 'neon sign girl', gender: 'female' }); delete st.partyMeta[1][0].customSpells; delete st.partyMeta[1][0].appearance;
    st.teamLockedIn = true; try { window.startMatch(); } catch (e) { return 'err ' + e.message; } return 'started'; };
  console.log('start', await page.evaluate(START));
  for (let i = 0; i < 60; i++) { if (await page.evaluate(() => window.GAME?.state?.phase) === 'battle') break; await sleep(1000); }
  { let ok = 0; for (let i = 0; i < 90 && ok < 5; i++) { await sleep(1000); const ph = await page.evaluate(() => GAME.state.phase); if (ph === 'battle') ok++; else { ok = 0; if (i % 8 === 7) { console.log('restart (phase ' + ph + ')'); await page.evaluate(START); } } } }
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
  /* SLOW=20: the page's clock runs 20x slow (performance.now + setTimeout), so the cloud's 1 fps and the effects' clocks agree */
  if (process.env.SLOW) await page.evaluate((k) => { const pn = performance.now.bind(performance), t0 = pn(); performance.now = () => t0 + (pn() - t0) / k; const st = window.setTimeout; window.setTimeout = (f, ms, ...r) => st(f, (ms || 0) * k, ...r); }, +process.env.SLOW);
  if (process.env.EVAL) { console.log('EVAL', await page.evaluate(process.env.EVAL).catch(e => 'ERR ' + e.message)); }
  const rows = [];
  const list = SPELLS.slice(); if (process.env.FIN) list.push('FIN'); if (process.env.UNMADE) list.push('UNMADE'); if (process.env.PIECE) list.push('PIECE'); if (process.env.IDLE) list.unshift('IDLE');
  for (const id of list) {
    for (const T of (id === 'IDLE' && process.env.YAWS ? process.env.YAWS.split(',').map(y => 'y' + y) : TIMES)) {
      const fin = id === 'FIN';
      if (id === 'PIECE') await page.evaluate(() => { const V = window.ThreeVFXEffects; if (V && !V.__dmWrapped) { V.__dmWrapped = true; const f = V.sigTheHarvest3D; V.sigTheHarvest3D = function () { window.__dmU = { t: performance.now(), o: arguments[4] }; return f.apply(this, arguments); }; } });
      const r = await page.evaluate(CAST, id === 'PIECE' ? { spellId: 'nsRebend', piece: true, zoom: +(process.env.ZOOM || 0.8) } : id === 'UNMADE' ? { spellId: 'nsRebend', unmade: true } : id === 'IDLE' ? { spellId: 'nsRebend', idle: true, zoom: +(process.env.ZOOM || 1), yaw: String(T)[0] === 'y' ? +String(T).slice(1) : null, tilt: process.env.TILT ? +process.env.TILT : null } : { spellId: fin ? (process.env.FINSPELL || 'nsRebend') : id, fin, mark: process.env.MARK || '', fx: !!process.env.FX, look: process.env.LOOK || '', dist: +(process.env.DIST || 0), tilt: +(process.env.TILT || 0) });
      if (id === 'UNMADE') console.log('finisher', r.fin);
      if (r.err || !r.ms) { console.log('CAST FAIL', id, JSON.stringify(r)); break; }
      if (r.cuts) console.log('CUTS', T, r.cuts);
      /* 'c1200' = 1200 ms after the cast, 'h400' = 400 ms after the real hit. The page itself parks its frame loop at that
         moment (probe-fast's hold), so the picture is the frame of that instant however slow the round trip is. */
      const kind = String(T)[0] === 'y' ? 'c' : String(T)[0], val = String(T)[0] === 'y' ? 900 : +String(T).slice(1);
      await page.evaluate((a) => {
        window.__dmHeld = 0;
        const hold = () => { window.__ewHold = true; window.__dmHeld = performance.now(); };
        if (a.kind === 'c') { setTimeout(hold, Math.max(0, a.val - (performance.now() - a.at))); return; }
        if (a.kind === 'e') {   /* 'e300' = 300 ms after his turn ends: the loose tans fly home (battle.js _tgTurnEnd, twice: last turn's tans) */
          setTimeout(() => { const c = GAME.state.units.find(u => u.race === 'neon sign girl'); try { window.__dmLoose = JSON.stringify(c._tgLoose) + ' turn ' + c._tgTurn; _tgTurnEnd(c); _tgTurnEnd(c); window.__dmLoose += ' -> ' + JSON.stringify(c._tgLoose) + ' turn ' + c._tgTurn + ' hp ' + GAME.state.units.filter(u => u.player === 2).map(u => u.hp).join('/'); } catch (e) { window.__dmLoose = 'ERR ' + e.message; } setTimeout(hold, a.val); }, 2600);
          return;
        }
        if (a.kind === 'u') {   /* 'u2400' = 2400 ms into the Unmade set piece (its own clock: el) */
          const V = window.ThreeVFXEffects; if (V && !V.__dmWrapped) { V.__dmWrapped = true; const f = V.sigTheHarvest3D; V.sigTheHarvest3D = function () { window.__dmU = { t: performance.now(), o: arguments[4] }; return f.apply(this, arguments); }; }
          const iu = setInterval(() => { const U = window.__dmU; if ((U && U.t > a.at) || performance.now() - a.at > 30000) { clearInterval(iu); setTimeout(hold, Math.max(0, a.val - (U && U.t > a.at ? performance.now() - U.t : 0))); } }, 8);
          return;
        }
        const iv = setInterval(() => { const s = window.__dmxStat && window.__dmxStat(); if ((s && s.hit > a.at) || performance.now() - a.at > 12000) { clearInterval(iv); setTimeout(hold, Math.max(0, a.val - (s && s.hit > a.at ? performance.now() - s.hit : 0))); } }, 8);
      }, { kind, val, at: r.at });
      for (let i = 0; i < 1600; i++) { if (await page.evaluate(() => window.__dmHeld > 0).catch(() => false)) break; await sleep(25); }
      const info = await page.evaluate((at) => ({ doors: (GAME.state.doors || []).length, held: Math.round(window.__dmHeld - at), fps: window.__dmFps, shot: camera._cineShotId, dmx: (window.__dmxStat ? window.__dmxStat() : null), dir: (window.SpellDirector && SpellDirector.log.length ? SpellDirector.log[SpellDirector.log.length - 1].beats : null) }), r.at);
      if (kind === 'u') console.log('unmade clock', await page.evaluate(() => JSON.stringify(window.__dmU && window.__dmU.o)));
      const pic = `${TAG}_${id}_${T}.png`;
      /* the probe's own caster is the active unit, so its command menu is up; a real cast has closed it */
      await page.evaluate(() => { const hit = [...document.querySelectorAll('div,section,aside')].filter(e => e.childElementCount > 2 && /END TURN/.test(e.textContent || '') && e.getBoundingClientRect().width < innerWidth * 0.6); hit.forEach(e => { e.style.visibility = 'hidden'; }); });
      await page.screenshot({ path: `${OUT}/${pic}` });
      await page.evaluate(() => { if (window.__ewRelease) window.__ewRelease(); else window.__ewHold = false; });
      if (kind === 'e') console.log('loose before', await page.evaluate(() => window.__dmLoose), 'after', await page.evaluate(() => JSON.stringify(GAME.state.units.find(u => u.race === 'neon sign girl')._tgLoose)));
      rows.push({ id, T, ms: r.ms, est: r.impact, hitAfter: info.dmx && info.dmx.hit > r.at ? Math.round(info.dmx.hit - r.at) : null, pic, info }); console.log('SHOT', id, T, 'doors', info.doors, 'est', r.impact, 'hitAfter', rows[rows.length - 1].hitAfter, 'heldAt', info.held, 'fps', info.fps, JSON.stringify(info.dir));
      /* let the cast end before the next one */
      await sleep(process.env.SLOW ? 15000 : process.env.FX ? 2600 : 3200);
      if (process.env.FX) await page.evaluate(() => { try { if (typeof cineRelease === 'function') cineRelease(); } catch (e) {} });
      for (let i = 0; i < 40; i++) { if (await page.evaluate(() => camera._cineShotId == null && !GAME.state._execActive)) break; await sleep(250); }
      if (id === 'PIECE') await sleep(6000);
      if (id === 'UNMADE') { for (let i = 0; i < 160; i++) { if (await page.evaluate(() => !GAME.state._actionExecuting && camera._cineShotId == null)) break; await sleep(250); } await sleep(3000); }
    }
  }
  /* VARS='js;;js;;…' (dev): after the shots, each snippet runs on the page and a picture follows (<TAG>_var<i>.png) */
  if (process.env.VARS) { const vs = process.env.VARS.split(';;'); for (let i = 0; i < vs.length; i++) { console.log('VAR', i, await page.evaluate(vs[i]).catch(e => 'ERR ' + e.message)); await sleep(2500); await page.screenshot({ path: `${OUT}/${TAG}_var${i}.png` }); } }
  fs.writeFileSync(`${OUT}/${TAG}.json`, JSON.stringify(rows, null, 1));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
