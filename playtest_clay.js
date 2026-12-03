// playtest_clay.js — THE CLAYMATION KID PROBE (2026-12-03, repo-only dev tooling, never uploaded to R2; the setup is playtest_shapes.js).
// Pictures of the Kid + Girl: rest, the shapes, the dents, the ball, the Claysaurus, the Animator's Hand, Say Cheese; then real casts of
// the kit through doSpell on his turns (frames after each hit). shots/clay/<TAG>_*.png.
//   UNITS=claymation:male,claymation:female SPELLS=ckHammerFist,ckStretch,ckSquash,ckResculpt,ckBallUp,ckClaysaurus TAG=clay node playtest_clay.js
// (the lines below are playtest_shapes.js' own header)
// A real VS CPU battle; P1 = the races in UNITS; the first unit with shape keys is held close and poured into every shape in SHAPES
// (ThreeRenderer.shapeAct), one picture each: shots/shapes/<TAG>_<shape>.png. Needs the server (npm start). Never run two probes at once.
//   UNITS="black goo:male" SHAPES=spout,puddle,column,ring,wave,maw,split TAG=goo node playtest_shapes.js
// A real VS CPU battle in which Player 1's units are the races you name and cast THEIR OWN spells through the real doSpell
// pipeline, on their own turns, with the action camera on; a frame is saved ~0.35 s and ~0.9 s after each cast's hit. Enemy
// turns are the real AI. Built for the Leprechaun / Medic / Martian Girl kits; works for any race. Needs the server (npm start).
// Never run two probes at once.
//   UNITS=leprechaun:male,medic:male,medic:female,martian:female SPELLS=lpShillelagh,mdPrescription MINUTES=8 TAG=kit node playtest_kitfight.js
//   -> shots/kit/<TAG>_<spell>_a.png / _b.png + <TAG>.json (what was cast, on whom, errors)
// SPELLS = the rows to try (default: every spell of the named races' kits). MAP = a map id (default: the picker's first).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const REPO = __dirname;
const OUT = path.join(REPO, 'shots', 'clay'); fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'kit';
const MAP = process.env.MAP || '';
const MINUTES = +(process.env.MINUTES || 8);
const UNITS = (process.env.UNITS || 'leprechaun:male,medic:male,medic:female,martian:female').split(',').map(s => { const [race, gender] = s.split(':'); return { race, gender: gender || 'male' }; });
const WANT = (process.env.SPELLS || '').split(',').filter(Boolean);
const FLAGS = (process.env.FLAGS || '').split(',').filter(Boolean);
const REPEAT = +(process.env.REPEAT || 1);                                    // cast each row this many times (Transform: there and back)
const FRAMES = (process.env.FRAMES || '').split(',').map(Number).filter(Boolean);   // FRAMES=10,1200: ten more frames, 1.2 s apart, after a cast (a change that plays on: _f0.._f9)
const EARLY = (process.env.EARLY || '').split(',').map(Number).filter(Boolean);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TURN_FN = eval('(' + fs.readFileSync(path.join(REPO, 'playtest.js'), 'utf8').match(/const TURN_FN = ([\s\S]*?\n\});\n/)[1].replace(/\);\s*$/, '') + ')');
const END = () => { const st = window.GAME.state, u = st.units.find(x => x.id === st._blitzActiveUnitId); if (u && st.controllers[u.player] === 'local') { u.ap = 0; try { window.endUnitIfDone(u); } catch (e) {} } };

/* in the page, on a P1 unit's turn: cast the next untried spell of its own (enemy / ally / tile / fallen ally as the kind wants) */
const CAST = (todo, repeat) => {
  const G = window.GAME, st = G.state;
  if (!st || st.phase !== 'battle') return { status: 'not-battle' };
  if (st.winner != null) return { status: 'done' };
  const unit = st.units.find(u => u.id === st._blitzActiveUnitId);
  if (!unit || unit.dead) return { status: 'no-unit' };
  if (st.controllers[unit.player] !== 'local') return { status: 'ai-turn' };
  window.__kitTried = window.__kitTried || {};
  if ((repeat || 1) > 1 && window.__kitOnly != null && window.__kitOnly !== unit.id) return { status: 'nothing', race: unit.race, has: [] };   // (REPEAT: the same unit casts again, there and back)
  const rows = (unit.spells || []).filter(s => s && todo.indexOf(s.id) >= 0 && (window.__kitTried[s.id] | 0) < (repeat || 1));
  const ENEMY = new Set(['ricochet', 'damage', 'aoe', 'line', 'lifeDrain', 'debuff', 'multiHit', 'barrage', 'linePush', 'tackle', 'pull']);
  const D = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  for (const spell of rows) {
    if (!G.canAffordSpell(unit, spell) || (unit.mp || 0) < (spell.cost || 0)) continue;
    const tiles = G.getSpellRangeTiles(unit, spell) || [];
    let pick = null;
    if (spell.kind === 'healAll' || spell.kind === 'transform' || (spell.kind === 'buff' && !spell.range)) pick = { x: unit.x, y: unit.y, z: unit.z };
    else if (spell.aoeOriginSelf) { if (st.units.some(e => e.player !== unit.player && !e.dead && D(e, unit) <= (spell.aoeRadius || 1))) pick = { x: unit.x, y: unit.y, z: unit.z }; }   // (round the caster: only with somebody in it)
    else if (spell.kind === 'revive') {
      const dead = st.units.find(u => u.player === unit.player && u.dead && D(u, unit) <= (spell.range || 1) + 3);
      if (!dead) continue; pick = { x: dead.x, y: dead.y, z: dead.z };
    } else if (spell.kind === 'teleport') {
      let best = null; for (const t of tiles) { if (G.unitAt(t.x, t.y, t.z)) continue; const d = D(t, unit); if (!best || d > best.d) best = { t, d }; }
      if (best) pick = best.t;
    } else if (spell.kind === 'zoneHeal' || spell.type === 'heal') {
      let best = null; for (const t of tiles) { const a = G.unitAt(t.x, t.y, t.z); if (a && a.player === unit.player && !a.dead) { const miss = a.maxHp - a.hp; if (!best || miss > best.m) best = { t, m: miss }; } }
      if (best) pick = best.t;
    } else if (ENEMY.has(spell.kind)) {
      for (const t of tiles) { const e = G.unitAt(t.x, t.y, t.z); if (e && e.player !== unit.player && !e.dead) { pick = t; break; } }
    }
    if (!pick) continue;
    st.selectedTool = spell.name; st.actionMode = 'spell';
    const L0 = st.logEntries.length;
    let ret, err = null;
    try { ret = G.doSpell(unit, pick.x, pick.y, pick.z); } catch (e) { err = String(e && e.message || e); }
    st.selectedTool = null; st.actionMode = null;
    window.__kitTried[spell.id] = (window.__kitTried[spell.id] | 0) + 1; window.__kitOnly = unit.id;
    const logs = st.logEntries.slice(L0).map(e => typeof e === 'string' ? e : e.m).slice(0, 6);
    return { status: 'cast', spell: spell.id, race: unit.race, gender: unit.gender, at: pick, ret: ret === undefined ? 'undef' : ret, err, logs, gold: unit.lpGold | 0 };
  }
  return { status: 'nothing', race: unit.race, has: (unit.spells || []).map(s => s.id) };
};

(async () => {
  const browser = await require(path.join(REPO, 'probe-fast.js')).launch(chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true });
  await ctx.addInitScript((flags) => { try { localStorage.setItem('ew_cinematicActionCam', '1'); } catch (e) {} for (const f of flags) { const [k, val] = f.split('='); window[k] = val === undefined ? true : (isNaN(+val) ? val : +val); } }, FLAGS);
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', m => { const t = m.text(); if (/\[PROBE\]/.test(t)) console.log(t); if ((m.type() === 'error' || /\[VFX\]/.test(t)) && !/Raycaster|Failed to load resource|ERR_/.test(t)) { errs.push(t.slice(0, 300)); console.log('CONERR', t.slice(0, 240)); } });
  page.on('pageerror', e => { errs.push('PAGE ' + e.message); console.log('PAGEERR', e.message.split('\n')[0].slice(0, 240)); });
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
  /* P1's units = the races named, their loadouts = their own kits (the AI side keeps its random teams) */
  console.log('party', await page.evaluate((units) => {
    const st = window.GAME.state; st.partyMeta = st.partyMeta || {}; st.partyMeta[1] = st.partyMeta[1] || [];
    const out = [];
    for (let i = 0; i < Math.min(units.length, st.partyBuilds[1].length); i++) {
      const U = units[i], cls = st.partyBuilds[1][i];
      st.partyMeta[1][i] = Object.assign({}, st.partyMeta[1][i] || {}, { race: U.race, gender: U.gender });
      try { st.loadouts[1][i] = window.randomSpellLoadoutForClass ? window.randomSpellLoadoutForClass(cls, U.race, U.gender) : st.loadouts[1][i]; } catch (e) { out.push('lo err ' + e.message); }
      out.push(U.race + ':' + U.gender);
    }
    return out.join(' ');
  }, UNITS));
  for (let i = 0; i < 2; i++) { await page.evaluate(() => { const b = document.querySelector('.pb-btn-primary') || [...document.querySelectorAll('button')].find(x => /SEAL YOUR FATE/i.test(x.innerText)); if (b) b.click(); }); await sleep(1500); if (await page.evaluate(() => window.GAME.state.phase) === 'battle') break; }
  await page.evaluate(() => { const st = window.GAME.state; if (st.phase !== 'battle') { try { window.applyPartyBuild(false); } catch (e) { console.log('[PROBE] apply err ' + e.message); } st.teamLockedIn = true; try { window.startMatch(); } catch (e) { console.log('[PROBE] start err ' + e.message); } } console.log('[PROBE] phase ' + st.phase + ' pb ' + typeof window.applyPartyBuild + ' sm ' + typeof window.startMatch); });
  for (let i = 0; i < 60; i++) { if (await page.evaluate(() => window.GAME?.state?.phase) === 'battle') break; await sleep(1000); }
  await page.evaluate(() => { window.GAME.state.controllers = { 1: 'local', 2: 'ai' }; });
  const LOADING = () => { const vis = e => e && e.offsetParent && getComputedStyle(e).opacity > 0.1; return [...document.querySelectorAll('.ls-status, .ls-hint')].some(vis) || [...document.querySelectorAll('div,span')].some(e => e.childElementCount === 0 && /TAP TO SKIP/.test(e.textContent) && vis(e)); };
  for (let i = 0; i < 480; i++) { if (!(await page.evaluate(LOADING).catch(() => true))) break; if (i % 30 === 0) console.log('loading…'); await page.evaluate(() => { try { window.maybeAdvanceTurn(); } catch (e) {} }).catch(() => {}); await sleep(1000); }
  /* every P1 unit carries its race's whole kit (a random loadout holds 4 of them): the rows go on the unit as the game builds them */
  await page.evaluate((units) => { window.__kitUnits = units; }, UNITS);
  await sleep(6000);
  const todo = await page.evaluate((want) => {
    const st = window.GAME.state, all = [];
    let k = 0;
    for (const u of st.units) {
      if (u.player !== 1) continue;
      if (window.__kitUnits && window.__kitUnits[k]) u.gender = window.__kitUnits[k].gender; k++;
      const kit = (window.RACE_ABILITIES && window.RACE_ABILITIES[u.race]) || [];
      const off = (typeof window.raceGenderOffSpellIds === 'function') ? window.raceGenderOffSpellIds(u.race, u.gender) : [];
      const mine = kit.filter(s => off.indexOf(s.id) < 0 && (/^(lp|md|go(Hypno|Brain))/.test(s.id) || want.indexOf(s.id) >= 0));
      for (const s of mine) { if (!(u.spells || []).some(x => x.id === s.id)) { u.spells = (u.spells || []).concat([Object.assign({}, s)]); } if (all.indexOf(s.id) < 0) all.push(s.id); }
      u.mp = u.maxMp = Math.max(u.maxMp || 0, 999);
    }
    return want.length ? want : all;
  }, WANT);
  console.log('units', await page.evaluate(() => JSON.stringify(window.GAME.state.units.filter(u => u.player === 1).map(u => [u.race, u.gender, u.spells.length]))));
  console.log('todo', todo.join(','));
  const SHAPES = (process.env.SHAPES || 'spout,puddle,column,ring,wave,maw,split').split(',');
  for (let i = 0; i < 90; i++) { if (await page.evaluate(() => GAME.state.phase === 'battle' && GAME.state.units.some(x => x.player === 1 && !x.dead && ThreeRenderer.shapeKind(x.id) === 'clay')).catch(() => false)) break; if (i % 15 === 0) console.log('waiting for the model…', await page.evaluate(() => GAME.state.phase)); await sleep(1000); }
  const uid = await page.evaluate(() => { const u = GAME.state.units.find(x => x.player === 1 && !x.dead && ThreeRenderer.shapeKind(x.id) === 'clay' && x.gender === 'male') || GAME.state.units.find(x => x.player === 1 && !x.dead && ThreeRenderer.shapeKind(x.id) === 'clay'); return u ? u.id : null; });
  const gid = await page.evaluate((k) => { const u = GAME.state.units.find(x => x.player === 1 && !x.dead && x.id !== k && ThreeRenderer.shapeKind(x.id) === 'clay'); return u ? u.id : null; }, uid);
  console.log('shape unit', uid, 'phase', await page.evaluate(() => GAME.state.phase));
  /* the forge screen can stay drawn over a battle started from the probe: hide it */
  console.log('hid', await page.evaluate(() => { let n = 0; document.querySelectorAll('.ms-crt-forge, .pb-tarot').forEach(e => { const r = e.closest('[id]') || e; r.style.display = 'none'; n++; }); return n; }));
  if (uid == null) { console.log('NO UNIT WITH SHAPE KEYS'); await browser.close(); process.exit(1); }
  const ZOOM = +(process.env.ZOOM || 2.0);
  const shot = async (n) => { await page.screenshot({ path: path.join(OUT, TAG + '_' + n + '.png') }); console.log('shot', n); };
  /* the camera held on the unit's face (cineFaceCam, re-applied so the turn camera never pulls back); dist in squares */
  const DIST = +(process.env.DIST || 2.2), TILT = +(process.env.TILT || 16);
  const look = async (id, z) => page.evaluate(([i, d, t]) => { clearInterval(window.__ckCam); const go = () => { try { const u = GAME.state.units.find(x => x.id === i); cineFaceCam(u, { dist: d, tilt: t, cut: true, duration: 0 }); } catch (e) {} }; go(); window.__ckCam = setInterval(go, 150); }, [id, DIST * (z ? ZOOM / z : 1), TILT]);
  const st = async (id, k, v) => page.evaluate(([i, kk, vv]) => { const u = GAME.state.units.find(x => x.id === i); u.status = u.status || {}; if (vv) u.status[kk] = vv; else delete u.status[kk]; }, [id, k, v]);
  await look(uid); await sleep(2500); await shot('kid_rest');
  for (const sh of ['mallet', 'snake', 'pancake', 'tall', 'ball', 'lump', 'split']) {
    await page.evaluate(([i, s]) => { const w = {}; w[s] = 1; return ThreeRenderer.shapeAct(i, [{ d: 250, w: w }], { hold: 60000, force: true }); }, [uid, sh]);
    await sleep(1400); await shot('kid_' + sh);
  }
  await page.evaluate((i) => ThreeRenderer.shapeAct(i, [{ d: 200, w: {} }], { hold: 0, force: true }), uid); await sleep(800);
  await st(uid, 'ckDent4', 99); await sleep(1500); await shot('kid_dents4'); await st(uid, 'ckDent4', 0);
  await page.evaluate(() => { window.EW_CK_SLOW = 4; });
  await page.evaluate((i) => ThreeRenderer.ckAct(i, 'press'), uid); await sleep(1500); console.log('peek', JSON.stringify(await page.evaluate((i) => ThreeRenderer.ckAct(i, 'peek'), uid))); await shot('kid_hand_down'); await sleep(1000); await shot('kid_hand_press'); await sleep(3000);
  await page.evaluate((i) => ThreeRenderer.ckAct(i, 'smooth'), uid); await sleep(2600); await shot('kid_hand_smooth'); await sleep(4500);
  await page.evaluate(() => { window.EW_CK_SLOW = 0; });
  await st(uid, 'ckSaurus', 2); await sleep(3000); await look(uid, ZOOM * 0.6); await sleep(600); await shot('kid_claysaurus'); await st(uid, 'ckSaurus', 0); await sleep(1500);
  await look(uid); await sleep(800);
  const foe = await page.evaluate((i) => { const u = GAME.state.units.find(x => x.id === i); const e = GAME.state.units.filter(x => x.player !== 1 && !x.dead).sort((a, b) => (Math.abs(a.x - u.x) + Math.abs(a.y - u.y)) - (Math.abs(b.x - u.x) + Math.abs(b.y - u.y)))[0]; return e ? { x: e.x, y: e.y } : null; }, uid);
  console.log('cheese', await page.evaluate(([i, f]) => { const u = GAME.state.units.find(x => x.id === i); return window.VFX3D && VFX3D.sigSayCheese3D ? VFX3D.sigSayCheese3D(u.x, u.y, f.x, f.y, { uid: i, growAt: 400, hitAt: 3200, ms: 5200 }) : 'no fn'; }, [uid, foe]));
  for (const [t, n] of [[300, 'cheese_smile'], [1100, 'cheese_grow'], [1100, 'cheese_big'], [500, 'cheese_swallow'], [900, 'cheese_after']]) { await sleep(t); await look(uid, ZOOM * 0.85); await shot(n); }
  if (gid != null) { await look(gid); await sleep(2000); await shot('girl_rest'); await page.evaluate((i) => ThreeRenderer.shapeAct(i, [{ d: 250, w: { mallet: 1 } }], { hold: 60000, force: true }), gid); await sleep(1400); await shot('girl_mallet'); await page.evaluate((i) => ThreeRenderer.shapeAct(i, [{ d: 200, w: {} }], { hold: 0, force: true }), gid); }
  await page.evaluate(() => clearInterval(window.__ckCam));
  /* the real kit: cast on P1's turns */
  if (todo.length && !process.env.NOCAST) {
    const until = Date.now() + MINUTES * 60000;
    while (Date.now() < until) {
      const r = await page.evaluate(`(${CAST.toString()})(${JSON.stringify(todo)}, 1)`).catch(e => ({ status: 'err', err: String(e) }));
      if (r.status === 'done') break;
      if (r.status === 'cast') { console.log('CAST', JSON.stringify(r).slice(0, 400)); await sleep(900); await shot('cast_' + r.spell); await sleep(1800); await page.evaluate(END).catch(() => {}); }
      else if (r.status === "nothing") { await page.evaluate(END).catch(() => {}); }
      if (await page.evaluate((t) => t.every(s => (window.__kitTried || {})[s]), todo).catch(() => false)) break;
      await page.evaluate(() => { try { window.maybeAdvanceTurn(); } catch (e) {} }).catch(() => {});
      await sleep(1500);
    }
    console.log('state', await page.evaluate((i) => { const u = GAME.state.units.find(x => x.id === i); return JSON.stringify({ dent: u._ckDent, status: Object.keys(u.status || {}).filter(k => /^ck/.test(k)), hp: u.hp, x: u.x, y: u.y }); }, uid));
  }
  console.log('errors', JSON.stringify(errs.slice(0, 12)));
  await browser.close();
})();
