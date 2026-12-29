// playtest_viewowner.js - THE VIEW OWNER PROBE (job 06, repo-only dev tooling, never uploaded to R2).
// One real turn on the board with REAL mouse input: does Back give the player's own view back, does browsing targets turn the
// field round, does a preview move the camera under a held button, does hovering turn the unit, and what moves the camera
// between two turns. Every camera.moveTo / snap is logged with its caller. Server on :3000. MAP= TAG= FLAGS= like playtest_handcam.js.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const REPO = __dirname, OUT = path.join(__dirname, 'shots', 'viewowner'); fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'base', MAP = process.env.MAP || 'AREA 51', FLAGS = (process.env.FLAGS || '').split(',').filter(Boolean);
const W = +(process.env.W || 1280), H = +(process.env.H || 720);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await require(path.join(REPO, 'probe-fast.js')).launch(chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, ignoreHTTPSErrors: true });
  await ctx.addInitScript((flags) => { try { localStorage.setItem('ew_cinematicActionCam', '1'); } catch (e) {} for (const f of flags) { const [k, val] = f.split('='); window[k] = val === undefined ? true : (isNaN(+val) ? val : +val); } }, FLAGS);
  const page = await ctx.newPage();
  page.on('console', m => { const t = m.text(); if (m.type() === 'error' && !/Raycaster/.test(t) && !/Failed to load resource|ERR_/.test(t)) console.log('CONERR', t.slice(0, 200)); });
  page.on('pageerror', e => console.log('PAGEERR', e.message.split('\n')[0].slice(0, 200)));
  await page.goto('http://localhost:3000/', { waitUntil: 'load', timeout: 120000 });
  for (let i = 0; i < 120; i++) { if (await page.evaluate(() => typeof window._goToVsCpu === 'function' && !!window.GAME).catch(() => false)) break; await sleep(1000); }
  await sleep(4000);
  console.log('build', await page.evaluate(() => JSON.stringify(window.EW_BUILD || null)));
  await page.evaluate(() => { window.EW_DISABLE_INTRO_CINE = true; });
  await page.evaluate(() => window._goToVsCpu());
  await sleep(2500);
  if (process.env.LISTMAPS) { console.log(await page.evaluate(() => { try { return JSON.stringify(MS_MAP_LIST.map((m, i) => i + ':' + (m.modeId || m.id) + ':' + (m.label || m.name || ''))); } catch (e) { return 'err ' + e.message; } })); await browser.close(); return; }
  console.log('launch', await page.evaluate((id) => {
    try {
      const mi = id ? MS_MAP_LIST.findIndex(x => x.modeId === id || x.id === id || new RegExp(id, 'i').test(x.label || x.name || '')) : -1;
      if (mi >= 0) _msSelectedMap = mi;
      const gi = MS_GAME_MODES.findIndex(x => x.id === 'tdm'); if (gi >= 0) _msSelectedGM = gi;
      if (typeof window._msConfirm === 'function') { window._msConfirm(); return 'confirm map ' + mi; }
    } catch (e) { return 'err:' + e.message; }
    return 'none';
  }, MAP));
  await sleep(2500);
  for (let i = 0; i < 2; i++) { await page.evaluate(() => { const b = document.querySelector('.pb-btn-primary') || [...document.querySelectorAll('button')].find(x => /SEAL YOUR FATE/i.test(x.innerText)); if (b) b.click(); }); await sleep(1500); if (await page.evaluate(() => window.GAME.state.phase) === 'battle') break; }
  await page.evaluate(() => { const st = window.GAME.state; if (st.phase !== 'battle') { try { window.applyPartyBuild(false); } catch (e) {} st.teamLockedIn = true; try { window.startMatch(); } catch (e) {} } });
  for (let i = 0; i < 60; i++) { if (await page.evaluate(() => window.GAME?.state?.phase) === 'battle') break; await sleep(1000); }
  { let ok = 0; for (let i = 0; i < 90 && ok < 6; i++) { await sleep(1000); const ph = await page.evaluate(() => GAME.state.phase); if (ph === 'battle') ok++; else { ok = 0; if (i % 8 === 7) { console.log('restart match (phase ' + ph + ')'); await page.evaluate(() => { const st = GAME.state; try { window.applyPartyBuild(false); } catch (e) {} st.teamLockedIn = true; try { window.startMatch(); } catch (e) {} }); } } } }
  // both seats local: nothing takes the turn away while the hand works the camera
  await page.evaluate(() => { const st = GAME.state; st.controllers = { 1: 'local', 2: 'local' }; st.autoPlayers = {}; });
  // the loading card may still cover the fight
  for (let i = 0; i < 240; i++) { const up = await page.evaluate(() => { const l = document.querySelector('.ls-status'); return !!(l && l.offsetParent) || /TAP TO SKIP/.test(document.body.innerText || ''); }); if (!up) break; await sleep(1000); }
  await sleep(6000);
  await page.evaluate(() => {
    const L = window.__vo = { log: [], face: 0 };
    const who = () => (new Error().stack || '').split('\n').slice(3, 9).map(x => (x.match(/at (?:Object\.|window\.)?([\w$.<>]+)/) || [])[1] || '?').join(' < ');
    for (const k of ['moveTo', 'snap', '_returnCut']) { const o = camera[k]; camera[k] = function (a) { const r = o.apply(this, arguments);
      L.log.push({ t: Math.round(performance.now()), k, hand: !!(a && a._force), pan: !!GAME.state._userPanning, orb: !!GAME.state._userOrbiting, to: { x: +this._tx.toFixed(2), y: +this._ty.toFixed(2), z: +this._tz.toFixed(3), tilt: Math.round(this._tt), yaw: Math.round(((this._tyaw % 360) + 360) % 360) }, r: k === '_returnCut' ? r : undefined, who: who() }); return r; }; }
    window.__pose = () => ({ x: +camera.x.toFixed(2), y: +camera.y.toFixed(2), zoom: +camera.zoom.toFixed(3), tilt: +camera.tilt.toFixed(1), yaw: +((((camera.yaw % 360) + 360) % 360).toFixed(1)), uz: +(GAME.state.userZoomScale || 0).toFixed(3), eng: isUserZoomEngaged(), def: +getDefaultZoom().toFixed(3) });
    window.__scr = (id) => { const p = [0, 0, 0]; if (!ThreeRenderer.getUnitWorldPos(id, p)) return null; const v = new THREE.Vector3(p[0], p[1] + CONFIG.tileSize * 0.45, p[2]).project(ThreeCamera.getCamera()); const c = [...document.querySelectorAll('canvas')].sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0].getBoundingClientRect(); return { x: c.left + (v.x + 1) / 2 * c.width, y: c.top + (1 - v.y) / 2 * c.height, in: Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95 && v.z < 1 }; };
  });
  /* the PROPOSED pick frame, drawn as a mock-up only: the player's own heading, turned just as far as keeps the two bodies apart and in sight */
  await page.evaluate(() => { window.__mock = (uid, tid, my) => { const st = GAME.state, u = st.units.find(x => x.id === uid), t = st.units.find(x => x.id === tid), A = _menuCamBody(u), B = _menuCamBody(t), fa = _menuFreeArea(true), line = Math.atan2(-(B.x - A.x), -(B.z - A.z)) * 180 / Math.PI; let best = null;
    for (const d of [0, 15, -15, 30, -30, 45, -45, 60, -60]) { const c = _menuCamSolve(A, B, my.yaw + d, Math.min(my.tilt, 52), fa, []); if (!c) continue; const sep = Math.abs(Math.sin((my.yaw + d - line) * Math.PI / 180)); c.score = c.occl * 4 + Math.abs(d) / 40 + (sep < 0.45 ? (0.45 - sep) * 4 : 0); c.d = d; if (!best || c.score < best.score) best = c; }
    const p = _menuPoseOf(best, ThreeCamera.getBaseDist()); p.zoom = Math.min(p.zoom, my.zoom * 1.35); camera.moveTo({ x: p.x, y: p.y, zoom: p.zoom, tilt: p.tilt, yaw: p.yaw, elevZ: p.elevZ, duration: 300, _allowZoomChange: true, _bypassCap: true, _fogAllowed: true, _menuShot: true }); return { turned: best.d, occl: best.occl, zoom: p.zoom }; }; });
  const cx = Math.round(W * 0.55), cy = Math.round(H * 0.4), out = { cases: [] };
  const pose = () => page.evaluate(() => __pose());
  const shot = async n => { try { await page.screenshot({ path: `${OUT}/${TAG}_${n}.png` }); } catch (e) { console.log('shot failed', n); } };
  const still = async () => { let a = '', b = 0; for (let i = 0; i < 60 && b < 3; i++) { await sleep(250); const p = JSON.stringify(await pose()); b = p === a ? b + 1 : 0; a = p; } };
  const mark = () => page.evaluate(() => { const n = __vo.log.length; __vo.from = n; return n; });
  const moves = () => page.evaluate(() => __vo.log.slice(__vo.from));
  const drag = async (dx, dy, btn, hold) => { await page.mouse.move(cx, cy); await page.mouse.down({ button: btn }); for (let i = 1; i <= 8; i++) { await page.mouse.move(cx + dx * i / 8, cy + dy * i / 8); await sleep(60); } if (hold) await hold(); await page.mouse.up({ button: btn }); };
  const diff = (a, b) => ({ squares: +Math.hypot(a.x - b.x, a.y - b.y).toFixed(2), turn: +Math.abs((((b.yaw - a.yaw) % 360) + 540) % 360 - 180).toFixed(1), tilt: +(b.tilt - a.tilt).toFixed(1), zoom: 'x' + (b.zoom / a.zoom).toFixed(2) });
  const say = (n, o) => { out.cases.push({ n, o }); console.log('CASE', n, JSON.stringify(o)); };
  const info = await page.evaluate(() => { const st = GAME.state, u = st.units.find(x => x.id === st._blitzActiveUnitId); return { me: u && u.id, name: u && (u.name || u.race), at: u && [u.x, u.y], ap: u && u.ap, bw: GAME.bw(), bh: GAME.bh(), foes: st.units.filter(x => !x.dead && u && x.player !== u.player).map(x => x.id) }; });
  console.log('info', JSON.stringify(info));
  // stage: two foes on opposite sides of the acting unit, on ground it can see
  const st = await page.evaluate(() => { const st = GAME.state, u = st.units.find(x => x.id === st._blitzActiveUnitId), foes = st.units.filter(x => !x.dead && x.player !== u.player); const c = { x: Math.floor(GAME.bw() / 2), y: Math.floor(GAME.bh() / 2) };
    const free = (x, y, me) => isInside(x, y) && !st.units.some(o => o !== me && !o.dead && o.x === x && o.y === y) && Math.abs(getHeightAt(x, y) - getHeightAt(u.x, u.y)) <= 1;
    const put = (o, x, y) => { o.x = x; o.y = y; o.z = getHeightAt(x, y); };
    let best = null; for (let y = 3; y < GAME.bh() - 3; y++) for (let x = 3; x < GAME.bw() - 3; x++) { if (!free(x, y, u)) continue; for (const [dx, dy] of [[0, 3], [3, 0], [2, 2], [2, -2]]) { if (free(x + dx, y + dy, u) && free(x - dx, y - dy, u)) { const d = Math.hypot(x - c.x, y - c.y); if (!best || d < best.d) best = { d, x, y, dx, dy }; } } }
    if (!best) return null; put(u, best.x, best.y); put(foes[0], best.x + best.dx, best.y + best.dy); put(foes[1], best.x - best.dx, best.y - best.dy); st.fogOfWar = false; scheduleBoardRender(); try { window._ewTurnStartCamera(u); } catch (e) {} return { best, a: foes[0].id, b: foes[1].id }; });
  console.log('stage', JSON.stringify(st)); await sleep(1500); await still(); await shot('0_turn');
  if (process.env.CASES === 'more') {
    const hand = async () => { await drag(-160, -60, 'left'); await sleep(150); await drag(120, 0, 'right'); await sleep(150); await still(); return pose(); };
    const goto = id => page.evaluate(id => { const o = GAME.state.units.find(x => x.id === id); _ewMenuCamTarget({ uid: id, x: o.x, y: o.y }); }, id);
    let m = await hand(); await goto(st.a); await sleep(800); await still(); const s1 = await pose(); await page.mouse.move(cx, cy); await page.mouse.wheel(0, -100); await sleep(300); await still(); const s2 = await pose(); await page.evaluate(() => _ewMenuCamHome(true)); await sleep(800); await still(); say('wheel in the shot', { shot: diff(s1, s2), back: diff(m, await pose()), uz: (await pose()).uz });
    m = await pose(); await goto(st.a); await sleep(800); await still(); const o1 = await pose(); await drag(80, 0, 'right'); await still(); const o2 = await pose(); await page.evaluate(() => _ewMenuCamHome(true)); await sleep(800); await still(); say('orbit in the shot', { shot: diff(o1, o2), back: diff(m, await pose()) });
    m = await pose(); await page.evaluate(() => setActionMode('move')); await sleep(900); await still(); const mv = await pose(); await shot('5_move'); await page.keyboard.press('Escape'); await sleep(1200); await still(); say('move pick, back', { pick: diff(m, mv), back: diff(m, await pose()), mode: await page.evaluate(() => GAME.state.actionMode) });
    await mark(); m = await pose(); const own0 = await page.evaluate(() => ({ own: camera._ownView, pre: !!camera._preCineView, shot: camera._cineShotId, tps: !!camera._tpsHold, menu: !!camera._menuShot })); const sp = await page.evaluate(() => { const u = getSelectedUnit(), s = (u.spells || []).find(s => isSpellTileTargeted(s) && !isSpellSelfCast(s)) || (u.spells || [])[0]; setTool('spell', s.name); return s.name; }); await sleep(1200); await still(); const sv = await pose(); await shot('5_spell'); await page.keyboard.press('Escape'); await sleep(600); await page.keyboard.press('Escape'); await sleep(1200); await still(); say('spell pick, back', { sp, pick: diff(m, sv), back: diff(m, await pose()), own0, calls: (await moves()).map(c => [c.k, c.to && c.to.x, c.to && c.to.y, c.who]).slice(0, 10), mode: await page.evaluate(() => GAME.state.actionMode) });
    // a basic attack on a neighbour, then the menu lets go
    await page.evaluate(id => { const u = getSelectedUnit(), o = GAME.state.units.find(x => x.id === id); for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (isInside(u.x + dx, u.y + dy) && !unitAt(u.x + dx, u.y + dy) && getHeightAt(u.x + dx, u.y + dy) === getHeightAt(u.x, u.y)) { o.x = u.x + dx; o.y = u.y + dy; o.z = getHeightAt(o.x, o.y); break; } u.ap = 3; scheduleBoardRender(); }, st.a);
    await sleep(500); m = await pose(); await mark(); await page.evaluate(id => { const o = GAME.state.units.find(x => x.id === id); setTool('attack'); selectTargetFromMenu(o.x, o.y, o.z); }, st.a); await sleep(1200); await still(); const at = await pose(); await shot('5_attack');
    await page.evaluate(id => { const o = GAME.state.units.find(x => x.id === id); clickTile(o.x, o.y); }, st.a); await sleep(4500); await still(); await shot('5_struck'); const af = await pose(); say('attack', { pick: diff(m, at), after: diff(m, af), hp: await page.evaluate(id => { const o = GAME.state.units.find(x => x.id === id); return [o.hp, o.maxHp, !!camera._menuShot]; }, st.a), calls: (await moves()).map(c => [c.k, c.to.x, c.to.y, c.to.z, c.to.yaw, c.who.split(' < ').slice(0, 3).join('<')]) });
    await page.evaluate(() => { try { cancelActionSelection(); } catch (e) {} }); await sleep(1500); await still(); say('attack, then the root menu', diff(m, await pose()));
    // the round's end at a close zoom: two burning far apart, one beside another
    await page.evaluate(() => { const st = GAME.state, al = st.units.filter(u => !u.dead); st.units.forEach(u => { u.status = u.status || {}; }); [al[0], al[1], al[al.length - 1]].forEach(u => { try { GAME.applyStatus(u, 'burn', 2); } catch (e) { u.status.burn = 2; } }); });
    await page.evaluate(() => { window.__r0 = GAME.state.round; window.__g = setInterval(() => { const st = GAME.state, u = st.units.find(x => x.id === st._blitzActiveUnitId); if (u && st.round === __r0 && !st._actionExecuting && window.__gl !== u.id) { window.__gl = u.id; __vo.from = __vo.log.length; __vo.g0 = performance.now(); __vo.p0 = __pose(); GAME.doGuard(u); } }, 700); });
    for (let i = 0; i < 200; i++) { await sleep(500); if (await page.evaluate(() => GAME.state.round > __r0 && GAME.state._blitzActiveUnitId != null)) break; } await page.evaluate(() => clearInterval(__g)); await sleep(1500); await still(); await shot('5_round');
    say('round, close', await page.evaluate(() => { const u = GAME.state.units.find(x => x.id === GAME.state._blitzActiveUnitId); return { ms: Math.round(performance.now() - __vo.g0), p0: __vo.p0, now: __pose(), next: [u.id, u.x, u.y], scr: __scr(u.id), units: GAME.state.units.map(x => [x.id, x.x, x.y, !!x.dead, Object.keys(x.status || {}).join()]), calls: __vo.log.slice(__vo.from).map(c => [c.k, c.to.x, c.to.y, c.to.z, c.to.yaw, c.who.split(' < ').slice(0, 3).join('<')]) }; }));
    fs.writeFileSync(`${OUT}/${TAG}.json`, JSON.stringify(out, null, 1)); await browser.close(); return;
  }
  // 1 · BACK: the hand picks a view, clicks a foe, presses Escape
  await drag(-220, -90, 'left'); await sleep(200); await drag(150, 30, 'right'); await sleep(200); await page.mouse.move(cx, cy); for (let i = 0; i < 2; i++) { await page.mouse.wheel(0, 100); await sleep(120); } await still();
  const mine = await pose(); await shot('1_mine'); await mark();
  let pt = await page.evaluate(id => __scr(id), st.a); console.log('foe at', JSON.stringify(pt));
  if (pt && pt.in) { await page.mouse.move(pt.x, pt.y); await sleep(400); await page.mouse.click(pt.x, pt.y); } else await page.evaluate(id => { const o = GAME.state.units.find(x => x.id === id); _ewMenuCamTarget({ uid: id, x: o.x, y: o.y }); }, st.a);
  await sleep(900); await still(); const two = await pose(); await shot('1_picked'); say('pick', { menuShot: await page.evaluate(() => !!camera._menuShot), from: mine, to: two, d: diff(mine, two) });
  say('mock pick', await page.evaluate(([a, b, m]) => __mock(a, b, m), [info.me, st.a, mine])); await sleep(500); await still(); await shot('1_mock');
  await page.mouse.move(cx, 40); await page.keyboard.press('Escape'); await sleep(900); await still(); const back = await pose(); await shot('1_back'); say('back', { d: diff(mine, back), back, calls: await moves() });
  // 2 · BROWSE: the cursor steps between two foes on opposite sides
  await page.evaluate(() => { const u = getSelectedUnit(); _ewTurnStartCamera(u); }); await still(); await mark();
  const seq = []; for (const id of [st.a, st.b, st.a, st.b]) { const f0 = await page.evaluate(() => { const u = getSelectedUnit(), f = getUnitFacing(u); return f && [f.dx, f.dy]; }); await page.evaluate(id => { const o = GAME.state.units.find(x => x.id === id); _ewMenuCamTarget({ uid: id, x: o.x, y: o.y }); }, id); await sleep(700); await still(); const p = await pose(); const f1 = await page.evaluate(() => { const u = getSelectedUnit(), f = getUnitFacing(u); return f && [f.dx, f.dy]; }); seq.push({ yaw: p.yaw, zoom: p.zoom, tilt: p.tilt, f0, f1 }); await shot('2_browse' + seq.length); }
  say('browse', seq);
  { let my = Object.assign({}, mine); const ms = []; for (const id of [st.a, st.b]) { ms.push(await page.evaluate(([a, b, m]) => __mock(a, b, m), [info.me, id, my])); await sleep(500); await still(); my.yaw = (await pose()).yaw; ms[ms.length - 1].yaw = my.yaw; await shot('2_mock' + ms.length); } say('mock browse', ms); } await page.evaluate(() => _ewMenuCamHome(true)); await still();
  // 3 · THE HELD BUTTON: a preview arrives while the hand drags
  await mark(); await drag(60, 0, 'right', async () => { await page.evaluate(id => { const o = GAME.state.units.find(x => x.id === id); _ewMenuCamTarget({ uid: id, x: o.x, y: o.y }); }, st.a); await sleep(500); }); await still(); say('held', (await moves()).filter(m => !m.hand)); await page.evaluate(() => _ewMenuCamHome(true)); await still();
  // 4 · ZOOMED OUT by hand, then the next turn
  await page.mouse.move(cx, cy); for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 120); await sleep(100); } await still(); const wide = await pose(); await shot('4_wide');
  await mark(); const t0 = Date.now(); await page.evaluate(() => { const u = getSelectedUnit(); window.__was = u.id; GAME.doGuard(u); });
  for (let i = 0; i < 40; i++) { await sleep(400); if (await page.evaluate(() => GAME.state._blitzActiveUnitId != null && GAME.state._blitzActiveUnitId !== __was)) break; } await sleep(1200); await still(); const nxt = await pose(); await shot('4_next'); say('wide then next turn', { wide, nxt, d: diff(wide, nxt), calls: await moves(), endfns: await page.evaluate(() => Object.keys(GAME).filter(k => /end|wait|pass/i.test(k))) });
  // 5 · THE ROUND HAND-OFF: everyone guards, two units burn; what moves the camera from the last action to the next unit's turn
  await page.evaluate(() => { const st = GAME.state; const al = st.units.filter(u => !u.dead); [al[0], al[al.length - 1]].forEach(u => { try { GAME.applyStatus ? GAME.applyStatus(u, 'burn', 2) : applyStatus(u, 'burn', 2); } catch (e) { u.statuses = u.statuses || []; u.statuses.push({ id: 'burn', duration: 2 }); } }); });
  const r0 = await page.evaluate(() => GAME.state.round); await page.evaluate(() => { window.__g = setInterval(() => { const st = GAME.state, u = st.units.find(x => x.id === st._blitzActiveUnitId); if (u && st.round === __r0 && !st._actionExecuting) { if (window.__gl !== u.id) { window.__gl = u.id; __vo.from = __vo.log.length; __vo.g0 = performance.now(); GAME.doGuard(u); } } }, 700); window.__r0 = GAME.state.round; });
  for (let i = 0; i < 200; i++) { await sleep(500); if (await page.evaluate(() => GAME.state.round > __r0 && GAME.state._blitzActiveUnitId != null)) break; }
  await page.evaluate(() => clearInterval(__g)); await sleep(1500); await still(); say('round hand-off', await page.evaluate(() => ({ round: GAME.state.round, ms: Math.round(performance.now() - __vo.g0), calls: __vo.log.slice(__vo.from) })));
  fs.writeFileSync(`${OUT}/${TAG}.json`, JSON.stringify(out, null, 1));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
