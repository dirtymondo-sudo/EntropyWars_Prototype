// playtest_attack.js - ONE ATTACK, START TO FINISH (performance plan job 07, repo-only dev tooling, never uploaded to R2).
// Casts Ki Wave and Double Pump in the real game and writes down WHEN each part of the cast happened on the page's own clock:
// camera moves, the caster's clip, every beam on screen (its two ends), each hit's damage, freeze, flinch, number and sound.
//   node playtest_attack.js                     one seat, real pictures (PICS=1 = screenshots through each cast)
//   SEATS=2 node playtest_attack.js             two browsers online: the host's cast and the guest's, each seat's own list
//   CLOCK=1 + a pics_ case = pictures at AT=ms,ms on a stepped clock · LIVE=1 = the match stays open: echo "ki pump:EW_NO_X pics_ki quit" > shots/attack/cmd.txt runs those cases (code is the one loaded at the start)
//   LANE=long = a flat, open five-square lane instead of the slope and the wall
//   CASES=ki,pump,killki,killpump,fastki,fastpump (x4),death,leaveki,leavepump or any spell id (kill/fast/die/leave in front: killdragonSlash), combo_all, combo_<Name>, sweep_impact, js_<file in shots/attack>    MAP=<name> FLAGS=EW_NO_HIT_SEQ TAG=
// Needs npm start on :3000. One run at a time.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const E = process.env, SEATS = +(E.SEATS || 1); if (SEATS === 2 && !E.EW_PROBE_GL) E.EW_PROBE_GL = 'webgpu';
const REPO = __dirname, OUT = path.join(__dirname, 'shots', 'attack'); fs.mkdirSync(OUT, { recursive: true });
const TAG = E.TAG || 'base', MAP = E.MAP || 'AREA 51', FLAGS = (E.FLAGS || '').split(',').filter(Boolean), CASES = (E.CASES || 'ki,pump').split(',');
const W = +(E.W || 1280), H = +(E.H || 720), T0 = Date.now(), say = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0) + 's', ...a);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (page, fn, ms, arg) => { const end = Date.now() + ms; while (Date.now() < end) { const v = await page.evaluate(fn, arg).catch(() => null); if (v) return v; await sleep(200); } return null; };
const click = (page, sel, ms) => until(page, s => { const b = [...document.querySelectorAll(s)].find(q => !q.disabled && q.offsetParent !== null); if (!b) return false; b.click(); return true; }, ms || 20000, sel);
const EMPTY = () => { const P = window.GPURenderPassEncoder && GPURenderPassEncoder.prototype; if (P) ['draw', 'drawIndexed', 'drawIndirect', 'drawIndexedIndirect', 'executeBundles'].forEach(k => { P[k] = function () {}; });
  const Q = window.GPUQueue && GPUQueue.prototype; if (Q) ['writeTexture', 'copyExternalImageToTexture'].forEach(k => { Q[k] = function () {}; }); };

/* in the page: the list. Nothing in the game is changed, every part is only listened to. */
const WATCH = () => {
  if (window.__A) return; const A = window.__A = { ev: [], on: false, ids: [], t0: 0, beams: [], last: {} };
  const now = () => Math.round(performance.now() - A.t0), log = (k, o) => { if (A.on) A.ev.push(Object.assign({ t: now(), k }, o || {})); };
  A.start = ids => { A.ev = []; A.ids = ids; A.beams = []; A.last = {}; A.t0 = performance.now(); A.on = true; };
  const wrap = (obj, name, before, after) => { const f = obj && obj[name]; if (typeof f !== 'function') return; const w = function () { if (before) try { before.apply(null, arguments); } catch (e) {} const r = f.apply(this, arguments); if (after) try { after(r, arguments); } catch (e) {} return r; }; obj[name] = w; };
  const who = () => (new Error().stack || '').split('\n').slice(3, 8).map(x => (x.match(/at (?:Object\.|window\.)?([\w$.]+)/) || [])[1]).filter(x => x && !/^(w|A|wrap|eval)$/.test(x)).slice(0, 2).join('<');
  const gw = (name, b, a) => { const o = { f: window[name] }; if (typeof o.f !== 'function') { console.log('no ' + name); return; } wrap(o, 'f', b, a); window[name] = o.f; };
  gw('playOffensiveActionCamera', null, (r, a) => log('shot', { src: r && Math.round(r.sourceHold), travel: r && Math.round(r.travelMs), total: r && Math.round(r.totalMs) }));
  gw('applyDamageToUnit', (t, d) => log('damage', { id: t && t.id, d: Math.round(d) }));
  let sfxAt = {}; const oSfx = window.playSfx; window.playSfx = function (key) { const was = sfxLastPlayedAt[key]; const r = oSfx.apply(this, arguments); log('sound', { key, played: sfxLastPlayedAt[key] !== was, by: who() }); return r; };
  wrap(ThreeAnim, 'floatingText', (x, y, txt, kind) => { log('number', { x, y, txt: String(txt).replace(/<[^>]+>/g, '').slice(0, 24), kind }); });
  wrap(ThreeAnim, 'hitstop', ms => log('freeze', { ms: Math.round(ms) }));
  gw('shakeBoard', k => log('shake', { kind: k, by: who() }));   // every signature shakes the board on its own strike
  wrap(ThreeVFXEffects, 'fire', (k, id, p) => log('fx', { fx: k + ' ' + id, x: p && p.tx, y: p && p.ty }));
  const cm = camera.moveTo; camera.moveTo = function () { const g = this._moveGen, r = cm.apply(this, arguments); if (this._moveGen !== g) log('camera', { x: +this._tx.toFixed(1), y: +this._ty.toFixed(1), z: +this._tz.toFixed(2), by: who() }); return r; };
  /* long thin glowing things that join the scene during the cast = beams */
  const add = THREE.Object3D.prototype.add; THREE.Object3D.prototype.add = function (o) { if (A.on && o && o.isMesh && o.geometry && o.material && o.material.transparent && A.beams.length < 400) A.beams.push({ o, t: now(), best: 0 }); return add.apply(this, arguments); };
  const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), V = {};
  const tick = () => { requestAnimationFrame(tick); if (!A.on) return; const st = GAME.state;
    A.frames = (A.frames || 0) + 1;
    for (const id of A.ids) { const u = st.units.find(q => q.id === id); if (!u) continue; const L = A.last[id] || (A.last[id] = { hp: u.hp, clip: '', fl: false, dead: !!u.dead });
      if (u.hp !== L.hp) { log('hp', { id, from: Math.round(L.hp), to: Math.round(u.hp) }); L.hp = u.hp; }
      const c = ThreeRenderer.ifClipOf(id), s = c ? (c[1] || '-') + '/' + (c[4] || '') : ''; if (s !== L.clip) { if (c && c[1]) log('clip', { id, clip: c[1], again: L.clip.split('/')[0] === c[1] || undefined }); L.clip = s; }
      const f = !!(st.hitFlashIds && st.hitFlashIds.has(id)); if (f !== L.fl) { log(f ? 'flash' : 'flash off', { id }); L.fl = f; }
      if (!!u.dead !== L.dead) { log('dead', { id }); L.dead = !!u.dead; } }
    for (const b of A.beams) { const o = b.o, op = o.material.uniforms && o.material.uniforms.uOpacity ? o.material.uniforms.uOpacity.value : o.material.opacity; if (!(op > 0.03) || !o.visible || !o.parent) continue; let top = o, seen = true; while (top.parent) { top = top.parent; if (!top.visible) seen = false; } if (!top.isScene || !seen) continue; const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox; o.updateWorldMatrix(true, false);
      const ax = ['x', 'y', 'z'], ln = ax.map((a, i) => (bb.max[a] - bb.min[a]) * v0.setFromMatrixColumn(o.matrixWorld, i).length()), m = ln.indexOf(Math.max(...ln)); const oth = ln.filter((_, i) => i !== m); if (ln[m] < Math.max(...oth) * 5) continue;
      v0.set(0, 0, 0); v1.set(0, 0, 0); v0[ax[m]] = bb.min[ax[m]]; v1[ax[m]] = bb.max[ax[m]]; ['x', 'y', 'z'].forEach((a, i) => { if (i !== m) v0[a] = v1[a] = (bb.min[a] + bb.max[a]) / 2; }); v0.applyMatrix4(o.matrixWorld); v1.applyMatrix4(o.matrixWorld);
      const ts = CONFIG.tileSize || 128; b.t1 = now(); if (b.t0 == null) b.t0 = b.t1; if (ln[m] > b.best) { b.best = ln[m]; b.full = b.t1; b.r = { sq: +(ln[m] / ts).toFixed(2), a: [v0.x, v0.y, v0.z].map(q => +(q / ts).toFixed(2)), b: [v1.x, v1.y, v1.z].map(q => +(q / ts).toFixed(2)), w: +(Math.max(...oth) / ts).toFixed(2), g: g.type }; } } };
  requestAnimationFrame(tick);
  A.stop = () => { A.on = false; const B = A.beams.filter(b => b.r && b.r.sq > 0.8).map(b => Object.assign({ from: b.t0, full: b.full, to: b.t1 }, b.r)); A.beams = []; return { ev: A.ev, beams: B, busy: !!GAME.state._actionExecuting }; };
};
/* on the engine's side: a caster, a victim on another level in a clear line, a wall behind it, a second foe behind the wall */
const STAGE = ([player, id, far]) => { const st = GAME.state, act = st.units.find(q => q.id === st._blitzActiveUnitId), u = act && act.player === player ? act : null; if (!u) return null; const sp = Object.assign({}, getSpellById(id)); if (!sp.id) return { err: 'no spell ' + id };
  const foes = st.units.filter(q => !q.dead && q.player !== player), h = (x, y) => getHeightAt(x, y), free = (x, y) => isInside(x, y) && isTerrainPassable(x, y) && !st.units.some(o => !o.dead && !foes.slice(0, 2).includes(o) && o !== u && o.x === x && o.y === y); const keep = foes.concat(u).map(o => [o, o.x, o.y, o.z]);
  let best = null; const put = (o, x, y) => { o.x = x; o.y = y; o.z = h(x, y); }; foes.concat(u).forEach(o => { if (foes.indexOf(o) < 2) { o.x = -50 - foes.indexOf(o); o.y = -50; } });
  for (let y = 0; y < GAME.bh(); y++) for (let x = 0; x < GAME.bw(); x++) { if (!free(x, y)) continue; u.x = x; u.y = y; u.z = h(x, y); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const n of window.__lane === 'long' ? [3, 4] : [1, 2, 3]) { if (n < 2 && (sp.range || 3) > 1) continue; const tx = x + dx * n, ty = y + dy * n; if (!free(tx, ty) || n > (sp.range || 3)) continue; const tz = h(tx, ty); let cells; try { cells = lineBeamPlan(u, Object.assign({ range: 5 }, sp, { kind: 'line', range: 5 }), dx, dy, { x: tx, y: ty, lineZ: tz }).cells.length; } catch (e) { continue; } if (cells < n) continue;
    const wx = x + dx * (cells + 1), wy = y + dy * (cells + 1), wall = cells < 5 && isInside(wx, wy), bx = wx + dx, by = wy + dy, slope = Math.abs(tz - u.z); let s = (slope === 1 ? 3 : slope === 2 ? 1.5 : 0) + (wall ? 3 : 0) + (wall && free(bx, by) ? 1 : 0) - Math.hypot(x - GAME.bw() / 2, y - GAME.bh() / 2) * 0.05; if (window.__lane === 'long') s = cells * 2 - slope * 3 - (n - 3) - Math.hypot(x - GAME.bw() / 2, y - GAME.bh() / 2) * 0.05; if (!best || s > best.s) best = { s: +s.toFixed(2), x, y, dx, dy, n, tx, ty, slope: tz - u.z, cells, wall, behind: wall && free(bx, by) ? [bx, by] : null }; } }
  keep.forEach(([o, x, y, z]) => { o.x = x; o.y = y; o.z = z; }); if (!best) return { err: 'no lane' }; put(u, best.x, best.y); put(foes[0], best.tx, best.ty); if (best.behind && foes[1]) put(foes[1], best.behind[0], best.behind[1]);
  st.fogOfWar = false; foes[0].hp = foes[0].maxHp; if (!(u.spells || []).some(s => s.id === sp.id)) u.spells = (u.spells || []).concat(sp); u.ap = Math.max(u.ap || 0, 3); u.mp = Math.max(u.mp || 0, 200); u.maxMp = Math.max(u.maxMp || 0, 200); if (u.spellCooldowns) u.spellCooldowns = {}; for (const q of st.units) { if (q.dead) continue; q.status = Array.isArray(q.status) ? [] : {}; q.hp = q.maxHp; } if (u.silenced) u.silenced = 0; scheduleBoardRender();
  return { me: u.id, foe: foes[0].id, behind: best.behind && foes[1] ? foes[1].id : null, name: sp.name, x: best.tx, y: best.ty, z: foes[0].z, best, race: u.race }; };
const CAST = s => { const st = GAME.state, u = st.units.find(q => q.id === s.me); st.selectedUnitId = u.id; st.actionMode = 'spell'; st.selectedTool = s.name; const r = doSpell(u, s.x, s.y, s.z); if (!r) { const L = [(st.logEntries || [])[0], (st.logEntries || []).slice(-1)[0]].map(e => e && (e.text || e.msg || e)); console.error('REFUSED ' + s.name + ' ' + JSON.stringify(L).slice(0, 260)); } return r; };   // the page's own doSpell: online.js wraps it (a guest's order goes to the host)
const line = e => { const { t, k, ...o } = e; return String(t).padStart(6) + '  ' + k.padEnd(9) + JSON.stringify(o).replace(/["{}]/g, '').replace(/,/g, ' '); };
const show = (name, r, s) => { fs.writeFileSync(path.join(OUT, TAG + '_' + name + '.json'), JSON.stringify({ s, r }, null, 1)); say('== ' + name, JSON.stringify(s)); r.ev.forEach(e => console.log(line(e))); r.beams.forEach(b => console.log('  BEAM ' + JSON.stringify(b).replace(/"/g, ''))); const D = r.ev.filter(e => e.k === 'damage'), N = r.ev.filter(e => e.k === 'number' && /^-\d/.test(e.txt)), F = r.ev.filter(e => e.k === 'clip' && s && e.id === s.foe && /^hit/.test(e.clip)); say('   SUM', name, JSON.stringify({ damage: D.map(e => e.t), strikes: r.ev.filter(e => e.k === 'shake').map(e => e.kind + '@' + e.t).join(' '), numbers: N.map(e => e.t), flinches: F.map(e => e.t), hp: r.ev.filter(e => e.k === 'hp').map(e => e.t), beams: r.beams.length, sounds: r.ev.filter(e => e.k === 'sound' && e.played).map(e => e.key + '@' + e.t).join(' '), cams: r.ev.filter(e => e.k === 'camera').length })); };

async function one(browser) {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, ignoreHTTPSErrors: true });
    await ctx.addInitScript((flags) => { try { localStorage.setItem('ew_cinematicActionCam', '1'); } catch (e) {} for (const f of flags) { const [k, val] = f.split('='); window[k] = val === undefined ? true : (isNaN(+val) ? val : +val); } }, FLAGS);
    const page = await ctx.newPage(); if (E.BEAT) { const iv = setInterval(async () => { if (page.__up) return clearInterval(iv); say('beat', await page.evaluate(() => GAME.state.phase + ' ' + ((document.querySelector('.ls-status') || {}).innerText || '')).catch(e => 'busy')); }, 10000); }
    page.on('console', m => { const t = m.text(); if (m.type() === 'error' && !/Raycaster/.test(t) && !/Failed to load resource|ERR_/.test(t)) console.log('CONERR', t.slice(0, 200)); });
    page.on('pageerror', e => console.log('PAGEERR', e.message.split('\n')[0].slice(0, 200)));
    if (E.CLOCK) await page.clock.install();
    await page.goto('http://localhost:3000/' + (E.EW_PROBE_GL ? '?nomenu3d&ew_gpu=webgpu' : ''), { waitUntil: 'load', timeout: 120000 });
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
    await sleep(3000); page.__up = 1;
  return page; }
async function two(browser) { const load = async (tag) => { const ctx = await browser.newContext({ viewport: { width: 1100, height: 620 }, ignoreHTTPSErrors: true }); await ctx.addInitScript(() => { try { sessionStorage.setItem('ew_lamps_reloaded', '1'); } catch (e) {} }); await ctx.addInitScript(f => { f.forEach(k => { window[k] = true; }); }, FLAGS); await ctx.addInitScript(EMPTY); const page = await ctx.newPage(); page.on('pageerror', e => say('PAGEERR', tag, e.message.split('\n')[0].slice(0, 200)));
    await page.goto('http://localhost:3000/?nomenu3d&ew_gpu=webgpu', { waitUntil: 'load', timeout: 180000 }); await until(page, () => !!window.GAME && !!window._NET && typeof window._goToOnline === 'function', 180000); await sleep(2000); await page.evaluate(() => { try { window.doorIdentSkip(); } catch (e) {} try { window.enterGameFromTitle(); } catch (e) {} }); await sleep(1500); return page; };
  const host = await load('HOST'), guest = await load('GUEST');
  for (const p of [host, guest]) { await p.evaluate(() => { window._goToOnline(); }); await click(p, '[data-sq-random]'); await sleep(800); await click(p, '[data-sq-go]'); await sleep(2500); await p.evaluate(() => window._goToFriendlyMatch()); await sleep(800); }
  await click(host, '#lobbyCreateBtn'); const code = await until(host, () => window._NET.roomCode, 20000); await host.evaluate(id => { window.friendlySetMode('tdm'); if (id && window.friendlySetMap) window.friendlySetMap(id); }, E.MAPID || ''); await sleep(500);
  await guest.evaluate(c => { document.getElementById('lobbyJoinInput').value = c; }, code); await click(guest, '#lobbyJoinBtn'); await until(guest, () => window._NET.role === 'guest', 20000); await sleep(800); await click(guest, '#lrReadyBtn'); await sleep(600); await click(host, '#lrReadyBtn');
  await until(host, () => window._NET.online && GAME.state.phase === 'battle' && !!GAME.state._blitzActiveUnitId, 300000); await until(guest, () => GAME.state.phase === 'battle' && GAME.state.units.length > 0 && !(typeof isCinematicPresent === 'function' && isCinematicPresent()), 60000); await sleep(4000); return [host, guest]; }
const settle = p => until(p, () => { const s = GAME.state; return !s._actionExecuting && !s._walkAnimActive && performance.now() > (camera._impactHoldUntil || 0) && !(typeof isCinematicPresent === 'function' && isCinematicPresent()); }, 15000);

/* SWEEP: every spell's hit signature fired by itself on a stepped clock; when does it shake the board (its own strike)? Needs CLOCK=1. word: sweep_<intent>[_<regex>] */
async function sweep(page, word) { const [, intent, rx] = word.split('_'); const ids = await page.evaluate(([k, r]) => { const S = new Set(); try { Object.keys(SPELL_BY_ID).forEach(q => S.add(q)); } catch (e) {} return [...S].filter(i => ThreeVFXEffects.hasMapping(i, k) && getSpellById(i) && (!r || new RegExp(r).test(i))).map(i => { const s = getSpellById(i), st = GAME.state, a = st.units[0], b = st.units.find(u => u.player !== a.player); let t = '?'; try { t = resolveTravel(s, a, b); } catch (e) {} return [i, t, s.kind || s.type, ThreeVFXEffects.hitLeadMs(i) || 0]; }); }, [intent, rx || '']);
  say('sweep', intent, ids.length); await page.evaluate(() => { window.EW_PROBE_NO_DRAW = true; }); for (let k = 1; k <= 12; k++) { try { await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 300 * k * k)); break; } catch (e) {} } const rows = [];
  for (const [id, travel, kind, lead] of ids) { try { await page.evaluate(([i, k]) => { const st = GAME.state, a = st.units.find(u => !u.dead), b = st.units.find(u => !u.dead && u.player !== a.player); ThreeVFXEffects.clearAll && 0; __A.start([]); ThreeVFXEffects.fire(k, i, { tx: b.x, ty: b.y, fromX: a.x, fromY: a.y }); }, [id, intent]); await page.clock.runFor(1800); const sh = await page.evaluate(() => { const r = __A.stop(); return r.ev.filter(e => e.k === 'shake').map(e => e.kind + '@' + e.t); }); rows.push({ id, travel, kind, lead, sh }); if (sh.length) console.log(id, travel, kind, 'lead', lead, sh.join(' ')); } catch (e) { console.log('ERR', id, e.message.slice(0, 120)); } }
  await page.clock.resume(); fs.writeFileSync(path.join(OUT, 'sweep_' + intent + '.json'), JSON.stringify(rows)); say('sweep done', intent, rows.length); }
/* one case = [warm_|pics_]<ki|pump|kill|killki|fast|skip|death|leave>[:FLAG[+FLAG]] ; EVAL:<js> runs a line in the page */
/* a dual tech: combo_<Name_With_Underscores> or combo_all. The piece's launch + its own clock (dt) against the damage */
const COMBO = name => { const st = GAME.state, R = COMBO_REGISTRY, key = Object.keys(R).find(k => R[k].name.replace(/[^A-Za-z]+/g, '_') === name); if (!key) return { err: 'no combo ' + name }; const [tA, tB] = key.split('|'), P = st.units.filter(u => u.player === 1), foe = st.units.find(u => u.player === 2 && !u.dead), A = P[0], B = P[1];
  st.units.forEach(u => { u.dead = false; u._dying = false; u.maxHp = Math.max(u.maxHp, 9000); u.hp = u.maxHp; u.status = []; u._lastComboRound = -99; }); let S = null; const h = (x, y) => getHeightAt(x, y), ok = (x, y) => isInside(x, y) && isTerrainPassable(x, y);
  for (let y = 1; y < GAME.bh() - 1 && !S; y++) for (let x = 0; x < GAME.bw() - 2; x++) if (ok(x, y) && ok(x, y + 1) && ok(x + 2, y) && h(x, y) === h(x + 2, y) && h(x, y) === h(x, y + 1) && h(x + 1, y) <= h(x, y)) { S = [x, y]; break; } if (!S) return { err: 'no spot' };
  let k = 0; st.units.forEach(u => { if (u !== A && u !== B && u !== foe) { u.x = GAME.bw() - 1 - (k % 2); u.y = GAME.bh() - 1 - (k >> 1); u.z = h(u.x, u.y); k++; } }); const put = (u, x, y) => { u.x = x; u.y = y; u.z = h(x, y); }; put(A, S[0], S[1]); put(B, S[0], S[1] + 1); put(foe, S[0] + 2, S[1]);
  A._types0 = A._types0 || A.types; B._types0 = B._types0 || B.types; A.types = [tA]; B.types = [tB]; A.ap = B.ap = 9; A.mp = B.mp = 300; st._blitzActiveUnitId = A.id; st.activePlayer = 1; st.fogOfWar = false; scheduleBoardRender(); if (!window.__cbW) { window.__cbW = 1; const f = ThreeVFXEffects.comboPiece; ThreeVFXEffects.comboPiece = function (L) { const r = f(L); __A.ev.push({ t: Math.round(performance.now() - __A.t0), k: 'piece', dt: Math.round(L.dt), hits: L.hits, gap: Math.round(L.gap), drawn: r }); return r; }; }
  __A.start([A.id, B.id, foe.id]); const ms = GAME.doComboAttack(A, B, foe.x, foe.y, foe.z); return { me: A.id, foe: foe.id, name, ms }; };
async function combo(page, word) { const names = word === 'combo_all' ? await page.evaluate(() => Object.values(COMBO_REGISTRY).map(c => c.name.replace(/[^A-Za-z]+/g, '_'))) : [word.slice(6)]; await page.evaluate(() => { window.EW_PROBE_NO_DRAW = true; });
  for (const n of names) { const s = await page.evaluate(COMBO, n); if (s.err) { say('COMBO', n, s.err); continue; } await sleep(Math.min(9000, (s.ms || 4000) + 700)); await settle(page); const r = await page.evaluate(() => __A.stop()); fs.writeFileSync(path.join(OUT, TAG + '_combo_' + n + '.json'), JSON.stringify(r)); const g = k => r.ev.filter(e => e.k === k), pc = g('piece')[0];
    console.log('COMBO', n.padEnd(22), 'piece lands', pc ? pc.t + pc.dt : '-', pc && !pc.drawn ? 'REFUSED' : '', 'shakes', g('shake').map(e => e.kind + '@' + e.t).join(' '), 'damage', g('damage').filter(e => e.id === s.foe).map(e => e.t).join(' '), 'flinch', g('clip').filter(e => e.id === s.foe && /^hit/.test(e.clip)).map(e => e.t).join(' '), 'numbers', g('number').filter(e => /^-\d/.test(e.txt)).map(e => e.t).join(' '), 'returned', s.ms); } }
async function runCase(page, word) { try { if (/^js_/.test(word)) return console.log('JS', word, JSON.stringify(await page.evaluate(fs.readFileSync(path.join(OUT, word.slice(3) + '.js'), 'utf8')))); if (/^combo_/.test(word)) return await combo(page, word); if (/^sweep_/.test(word)) return await sweep(page, word);
  if (word.startsWith('EVAL:')) { say('eval', JSON.stringify(await page.evaluate(q => { try { return String(JSON.stringify((0, eval)(q))); } catch (e) { return 'ERR ' + e.message; } }, word.slice(5)))); return; }
  const [c, fl] = word.split(':'), flags = (fl || '').split('+').filter(Boolean), pics = /^pics_/.test(c), k = c.replace(/^(warm|pics)_/, ''), id = E['SPELL_' + k] || (/^(ki|killki|fastki|leaveki)$/.test(k) ? 'raceKiWave' : /^(pump|killpump|fastpump|death|leavepump)$/.test(k) ? 'doubleShot' : k.replace(/^(kill|fast|die)(?=[a-z]+[A-Z])/, ''));
  await page.evaluate(([f, d]) => { (window.__pf || []).forEach(q => { window[q] = false; }); window.__pf = f; f.forEach(q => { window[q] = true; }); window.EW_PROBE_NO_DRAW = d; }, [flags, !pics]);
  let s = null; for (let i = 0; i < 6 && !s; i++) { const p = await page.evaluate(() => state.activePlayer); s = await page.evaluate(STAGE, [p, id]); if (!s) await sleep(1500); } if (!s || s.err) { say('no stage', c, JSON.stringify(s)); return; }
  await page.evaluate(() => { try { window._ewTurnStartCamera(state.units.find(u => u.id === state._blitzActiveUnitId)); } catch (e) {} }); await sleep(pics ? 3000 : 1800);
  await page.evaluate(q => { const s = q.s, t = state.units.find(u => u.id === s.foe); if (/^kill/.test(q.k)) t.hp = Math.min(t.hp, 60); if (/^(death$|die)/.test(q.k)) setTimeout(() => { const u = state.units.find(z => z.id === s.foe); if (u && !u.dead) applyDamageToUnit(u, 99999, 'probe: ', {}); }, 1500); GAME.state.devSimSpeed = /^fast/.test(q.k) ? 4 : 1; if (/^leave/.test(q.k)) setTimeout(() => { state.phase = 'probe'; }, 1500); __A.frames = 0; __A.start([s.me, s.foe, s.behind].filter(Boolean)); }, { k, s });
  const nm = word.replace(/[^\w]/g, '_'); if (pics) await page.evaluate(() => { window.__shots = []; const cv = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0]; window.__cvw = cv.width; });
  let at = 0; if (pics) { for (let k = 1; k <= 12; k++) { try { await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 300 * k * k)); break; } catch (e) { if (k === 12) say('clock would not pause'); } } await page.evaluate(() => { window.EW_PROBE_NO_DRAW = true; __A.t0 = performance.now(); }); }
  const cast = page.evaluate(CAST, s); if (pics) { await cast; for (const T of (E.AT || '1250,1320,1400,1480,1560,1700,1900,2200').split(',').map(Number)) { while (at < T - 34) { await page.clock.runFor(33); at += 33; } await page.evaluate(() => { window.EW_PROBE_NO_DRAW = false; }); await page.clock.runFor(33); at += 33; await sleep(700); await page.screenshot({ path: path.join(OUT, TAG + '_' + nm + '_' + String(T).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 85 }); await page.evaluate(() => { window.EW_PROBE_NO_DRAW = true; }); say('picture', T); } await page.clock.resume(); }
  const ret = await cast; await sleep(pics ? 500 : 4800); if (/^leave/.test(k)) await page.evaluate(() => { state.phase = 'battle'; }); await settle(page); await sleep(800); const r = await page.evaluate(() => { const r = __A.stop(); r.frames = __A.frames; return r; }); say('cast returned', ret, 'frames', r.frames); show(nm, r, s); } catch (e) { say('CASE FAILED', word, e.message.slice(0, 300)); } }

(async () => { const browser = await require(path.join(REPO, 'probe-fast.js')).launch(chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    if (SEATS === 2) { const [host, guest] = await two(browser); say('online'); for (const p of [host, guest]) { await p.evaluate(() => { GAME.state.audioUnlocked = true; GAME.state.cinematicActionCam = true; }); await p.evaluate(WATCH); }
      for (const me of [1, 2]) for (const [c, id] of CASES.map(q => [q, { ki: 'raceKiWave', pump: 'doubleShot' }[q] || q])) { let s = null; for (let i = 0; i < 40 && !s; i++) { s = await host.evaluate(STAGE, [me, id]); if (!s) { const w = await host.evaluate(() => state.activePlayer); await (w === 1 ? host : guest).evaluate(() => window.triggerEndTurn()); await sleep(1500); } } if (!s || s.err) { say('no stage', c, JSON.stringify(s)); continue; }
        await host.evaluate(() => { state.fogOfWar = false; scheduleBoardRender(); if (window._broadcastState) window._broadcastState(); }); await sleep(3500); await guest.evaluate(s => { const u = state.units.find(q => q.id === s.me); return [u.x, u.y, (u.spells || []).some(q => q.name === s.name)]; }, s).then(v => say('guest sees', JSON.stringify(v)));
        for (const p of [host, guest]) await p.evaluate(ids => __A.start(ids), [s.me, s.foe, s.behind].filter(Boolean)); const w = me === 1 ? host : guest; const ret = await w.evaluate(CAST, s); await sleep(7000); await settle(host); const [a, b] = [await host.evaluate(() => __A.stop()), await guest.evaluate(() => __A.stop())]; say('cast returned', ret); show(c + '_by' + me + '_host', a, s); show(c + '_by' + me + '_guest', b, s); await sleep(1500); }
    } else { const page = await one(browser); await page.evaluate(l => { GAME.state.audioUnlocked = true; GAME.state.cinematicActionCam = true; window.__lane = l; }, E.LANE || ''); await page.evaluate(WATCH);
      if (E.LIVE) { const box = path.join(OUT, (E.CMD || 'cmd') + '.txt'); try { fs.unlinkSync(box); } catch (e) {} say('LIVE: write a line of cases into ' + box); for (;;) { await sleep(400); let t = null; try { t = fs.readFileSync(box, 'utf8').trim(); } catch (e) { continue; } if (!t) continue; fs.unlinkSync(box); if (t === 'quit') break; for (const w of t.split(/\s+/)) await runCase(page, w); say('LIVE done ' + t); } }
      else for (const c of CASES) { await runCase(page, 'warm_' + c); await runCase(page, c); } }
  } catch (e) { say('PROBE FAILED', e.stack.slice(0, 900)); }
  await browser.close(); process.exit(0); })();
