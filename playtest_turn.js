// playtest_turn.js — PROTECT THE TURN (2026-12-28, performance plan job 04). Repo-only dev tooling. Needs npm start.
//   node playtest_turn.js cpu     the CPU's refunded second action against its timers, old way and new, a stall of each kind
//   node playtest_turn.js walk    a walk into a blow and into a counter: when the blow starts, what is hit, what is paid
//   node playtest_turn.js online  two browsers: a second order under the first, an order of the wrong unit, what each seat sees
// SECS=<seconds a pass> · MAP=<map id>
const pw = require(__dirname + '/node_modules/playwright'), fast = require('./probe-fast.js');
const WHAT = process.argv[2] || 'cpu', SECS = +(process.env.SECS || 120), MAP = process.env.MAP || 'prebuilt_training';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (page, fn, ms, arg) => { const end = Date.now() + ms; while (Date.now() < end) { const v = await page.evaluate(fn, arg).catch(() => null); if (v) return v; await sleep(300); } return null; };
const watch = (page, tag) => { page.on('pageerror', e => console.log(tag, 'PAGEERR', e.message.split('\n')[0].slice(0, 200)));
  page.on('console', m => { const t = m.text(); if (/EW BUILD|threw|MISMATCH|Remote action error/i.test(t)) console.log(tag, t.slice(0, 200)); }); };
const EMPTY = () => { const P = window.GPURenderPassEncoder && GPURenderPassEncoder.prototype; if (P) ['draw', 'drawIndexed', 'drawIndirect', 'drawIndexedIndirect', 'executeBundles'].forEach(k => { P[k] = function () {}; }); };
const boot = async (browser, tag) => { const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, ignoreHTTPSErrors: true }); await ctx.addInitScript(EMPTY);
  const page = await ctx.newPage(); watch(page, tag);
  await page.goto('http://localhost:3000/?nomenu3d&ew_gpu=webgpu', { waitUntil: 'load', timeout: 180000 });
  await until(page, () => typeof window._goToVsCpu === 'function' && !!window.GAME && !!window._NET, 180000); await sleep(2500);
  await page.evaluate(() => { try { window.doorIdentSkip(); } catch (e) {} try { window.enterGameFromTitle(); } catch (e) {} window.EW_DISABLE_INTRO_CINE = true; });
  await sleep(1500); return page; };
const vsCpu = async (page) => {
  await page.evaluate(() => window._goToVsCpu()); await sleep(2000);
  const pick = () => page.evaluate((id) => { const mi = MS_MAP_LIST.findIndex(x => x.modeId === id || x.id === id); if (mi < 0) throw new Error('no map ' + id); _msSelectedMap = mi; const gi = MS_GAME_MODES.findIndex(x => x.id === 'tdm'); if (gi >= 0) _msSelectedGM = gi; window._msConfirm(); }, MAP);
  await pick(); for (let i = 0; i < 40; i++) { await sleep(1000); if (await page.evaluate((id) => activeGameMode === id, MAP)) break; if (i % 10 === 9) await pick(); }
  await sleep(2000);
  const go = () => page.evaluate(() => { try { window.applyPartyBuild(false); } catch (e) {} GAME.state.teamLockedIn = true; try { window.startMatch(); } catch (e) { return e.message; } });
  await go(); for (let i = 0, ok = 0; i < 120 && ok < 4; i++) { await sleep(1000); if (await page.evaluate(() => GAME.state.phase) === 'battle') ok++; else if (i % 10 === 9) await go(); }
  await until(page, () => !!state._blitzActiveUnitId && !(typeof isCinematicPresent === 'function' && isCinematicPresent()), 120000); await sleep(3000);
};

/* in the page: note every press, every AP payment, every CPU cut, every CPU decision */
const TAP = () => {
  const T = window.__T = { ev: [], t0: performance.now() };
  const n = (k, o) => T.ev.push(Object.assign({ t: Math.round(performance.now() - T.t0), k }, o));
  T.note = n;
  const ap = applyPressTurn; applyPressTurn = function (u, out, o) { const r = ap.call(this, u, T.weak && out === PRESS_OUTCOME.NORMAL ? PRESS_OUTCOME.WEAK : out, o); n('impact', { id: u && u.id, out, ap: u && u.ap }); return r; };
  const rc = runComputerTurn; runComputerTurn = function () { const u = state.units.find(q => q.id === state._blitzActiveUnitId); n('decide', { id: u && u.id, ap: u && u.ap }); if (T.stall === 'think') { T.stall = ''; n('stalled on purpose', {}); return; } return rc.apply(this, arguments); };
  const da = doAttack; doAttack = function (u) { const r = da.apply(this, arguments); n('attack', { id: u.id, ap: u.ap, ms: r, walkLeft: _walkTweenLeftMs(u) }); return r; };
  const ds = doSpell; doSpell = function (u) { const s = state.selectedTool, r = ds.apply(this, arguments); n('spell', { id: u.id, s, ap: u.ap, ms: r }); return r; };
  const fc = finishComputerAction; finishComputerAction = function () { if (T.stall === 'finish') { T.stall = ''; n('finish lost on purpose', {}); return; } return fc.apply(this, arguments); };
  let sf = state._aiSafetyFires || 0, rv = state._aiRecoveries || 0;
  setInterval(() => { const a = state._aiSafetyFires || 0, b = state._aiRecoveries || 0; if (a !== sf) { sf = a; n('CUT by the 3 s timer', { id: state._blitzActiveUnitId }); } if (b !== rv) { rv = b; n('recovered', { id: state._blitzActiveUnitId }); } }, 15);
};
/* a press that left AP: did that unit decide again? */
const JUDGE = (ev) => { let kept = 0, lost = 0, spent = 0; const show = [];
  ev.forEach((e, i) => { if (e.k !== 'impact') return; if (!(e.ap > 0)) { spent++; return; } const later = ev.slice(i + 1).find(x => x.k === 'decide' || /CUT/.test(x.k)); if (!later) return; if (later.k === 'decide' && later.id === e.id) kept++; else { lost++; show.push(ev.slice(Math.max(0, i - 2), i + 4).map(x => JSON.stringify(x)).join('\n      ')); } });
  return { kept, lost, spent, cuts: ev.filter(x => /CUT/.test(x.k)).length, recovered: ev.filter(x => x.k === 'recovered').length, longest: Math.max(0, ...ev.map(x => +x.ms || 0)), show }; };

async function cpu(browser) {
  const page = await boot(browser, 'CPU'); await vsCpu(page); await page.evaluate(TAP);
  await page.evaluate(() => { __T.weak = true; state.units.forEach(u => { u.maxHp = u.hp = 9999; }); state.controllers = { 1: CTRL.AI, 2: CTRL.AI }; try { maybeTriggerComputerTurn(); } catch (e) {} });
  for (const old of [true, false]) {
    await page.evaluate((o) => { window.EW_AI_OLD_GUARD = o; }, old); await sleep(9000);
    await page.evaluate(() => { __T.ev = []; }); await sleep(SECS * 1000);
    const j = JUDGE(await page.evaluate(() => __T.ev)), sh = j.show; delete j.show;
    console.log(old ? 'OLD WAY' : 'NEW WAY', JSON.stringify(j)); if (sh[0]) console.log('   a lost one:\n      ' + sh[0]);
  }
  for (const s of ['think', 'finish']) {
    await page.evaluate((k) => { __T.ev = []; __T.stall = k; }, s);
    await until(page, () => !__T.stall, 60000); await sleep(16000);
    const ev = await page.evaluate(() => __T.ev), i = ev.findIndex(x => /on purpose/.test(x.k));
    console.log('STALL (' + s + '), what followed:'); ev.slice(Math.max(0, i - 2), i + 6).forEach(x => console.log('   ' + JSON.stringify(x)));
  }
  console.log('winner', await page.evaluate(() => state.winner), 'round', await page.evaluate(() => state.round));
}

async function walk(browser) {
  const page = await boot(browser, 'WALK'); await vsCpu(page); await page.evaluate(TAP);
  for (const c of [{ n: 'old wait', old: true }, { n: 'new wait' }, { n: 'dodged + countered', dodge: true }, { n: 'COUNTERED', counter: true }, { n: 'a kill', kill: true }, { n: 'the walker dies on the way', die: true }].filter((c, i) => !process.env.CASES || process.env.CASES.includes(i))) {
    await page.evaluate(() => { state.units.forEach(u => { if (!u.dead) { u.maxHp = Math.max(u.maxHp, 5000); u.hp = 5000; } }); });
    const mine = await until(page, () => { const u = state.units.find(q => q.id === state._blitzActiveUnitId); if (u && u.player === 1 && !state.aiThinking && !state._actionExecuting && u.ap > 0) return u.id; if (u && u.player === 2) { u.ap = 0; state.aiThinking = false; endUnitIfDone(u); } return null; }, 90000);
    if (!mine) { console.log(c.n, 'no turn of ours'); continue; } await sleep(1500);
    const r = await page.evaluate(async (c) => {
      if (!window.__as) window.__as = _afterStep; _afterStep = c.old ? (u, ms, next) => setTimeout(next, ms) : window.__as;
      const T = window.__T; T.ev = []; const u = state.units.find(q => q.id === state._blitzActiveUnitId), foe = state.units.find(q => q.player === 2 && !q.dead && !q._isCube);
      u._unitBaseAtk = 1; const reach = getEffectiveRange(u);
      /* the foe stands so that three walked squares bring it into reach */
      let pick = null; for (const t of GAME.getMoveTiles(u) || []) { const p = GAME.findMovePath(u, t.x, t.y, t.z); const L = Array.isArray(p) ? p.length : (p && p.path ? p.path.length : 0); if (L < 3) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = t.x + dx, y = t.y + dy; if (unitAt(x, y) || getHeightAt(x, y) !== getHeightAt(t.x, t.y) || Math.abs(x - u.x) + Math.abs(y - u.y) <= reach) continue; pick = { t, x, y, L }; break; } if (pick) break; }
      if (!pick) return { none: true, moves: (GAME.getMoveTiles(u) || []).length };
      foe.x = pick.x; foe.y = pick.y; foe.z = getHeightAt(pick.x, pick.y); foe.hp = c.kill ? 1 : 5000; markDirty('board');
      const hp0 = [u.hp, foe.hp], ap0 = u.ap; T.weak = false; const rnd = Math.random;
      if (c.die) setTimeout(() => { u.hp = 0; u.dead = true; }, 300);
      const ge = window.getEvasionChance; if (c.counter) { window.__rc = window.__rc || rollCounter; rollCounter = () => true; rollEvasion = () => false; setUnitFacing(foe, pick.t.x - foe.x, pick.t.y - foe.y); } if (c.dodge) { foe.status = foe.status || {}; foe._forceDodge = true; Math.random = () => 0; }
      let blows = 0; const wp = window.__hits = []; const iv = setInterval(() => { const l = wp[wp.length - 1]; if (!l || l[1] !== u.hp || l[2] !== foe.hp) wp.push([Math.round(performance.now()), u.hp, foe.hp, u.ap]); }, 10);
      const t0 = performance.now(); _moveThenAttack(u, { x: pick.t.x, y: pick.t.y, z: pick.t.z }, pick.x, pick.y, foe.z);
      await new Promise(r => setTimeout(r, 7000)); Math.random = rnd; clearInterval(iv);
      if (c.die) { u.dead = false; u.hp = 5000; }
      return { walked: pick.L, ap0, ap: u.ap, busy: !!state._actionExecuting, mode: state.actionMode, active: state._blitzActiveUnitId === u.id, hp: wp.map(x => [Math.round(x[0] - t0), x[1], x[2], x[3]]), ev: T.ev.map(e => [e.k, e.out || '', 'ap ' + e.ap, e.walkLeft != null ? 'takes ' + e.ms + ' walk left ' + Math.round(e.walkLeft) + ' ms, at ' + Math.round(e.t + T.t0 - t0) : ''].join(' ').trim()) };
    }, c);
    console.log(c.n, JSON.stringify(r));
    await page.evaluate(() => { const u = state.units.find(q => q.id === state._blitzActiveUnitId); if (u) { u.ap = 0; endUnitIfDone(u); } }); await sleep(2500);
  }
}

async function online(browser) {
  const host = await boot(browser, 'HOST'), guest = await boot(browser, 'GUEST');
  await host.evaluate(() => window.lobbyCreateRoom()); const code = await until(host, () => window._NET.roomCode, 20000); console.log('room', !!code);
  await guest.evaluate((c) => { let i = document.getElementById('lobbyJoinInput'); if (!i) { i = document.createElement('input'); i.id = 'lobbyJoinInput'; document.body.appendChild(i); } i.value = c; window.lobbyJoinRoom(); }, code);
  await until(guest, () => window._NET.role === 'guest' && !!document.getElementById('lrReadyBtn'), 20000); await sleep(800);
  await host.evaluate(() => window.lobbyToggleReady()); await guest.evaluate(() => window.lobbyToggleReady());
  console.log('online', await until(host, () => window._NET.online === true, 30000), await until(guest, () => window._NET.online === true, 30000)); await sleep(4000);
  await guest.evaluate(() => { state.teamLockedIn = true; try { window.applyPartyBuild(false); } catch (e) {} }); await sleep(2000);
  await host.evaluate(() => { state.teamLockedIn = true; try { window.applyPartyBuild(false); } catch (e) {} const L = window._NET._lockState; if (L) { L.host = true; L.guestPartyReceived = true; } window.startMatch(); });
  console.log('battle', await until(host, () => state.phase === 'battle' && !!state._blitzActiveUnitId, 180000), await until(guest, () => state.phase === 'battle', 60000)); await sleep(8000);
  const dig = () => ({ r: state.round, ap: state.activePlayer, w: state.winner, u: state.units.map(u => [u.id, Math.round(u.hp), u.ap, u.dead ? 1 : 0].join(':')).sort().join(' ') });
  await guest.evaluate(() => { window.__ref = []; const a = window._ewApplyRelay; window._ewApplyRelay = function (d) { if (d && d.type === 'act-refused') window.__ref.push(d.why); return a.apply(this, arguments); }; });
  await host.evaluate(() => { window.__hits = []; const f = applyPressTurn; applyPressTurn = function (u, o) { const r = f.apply(this, arguments); window.__hits.push([u.id, o, u.ap]); return r; };
    const w = _runRemoteOrder; _runRemoteOrder = function (f, a) { const r = w.apply(this, arguments); window.__hits.push(['order', a[0] && a[0].id, 'returned ' + r, 'under way ' + state._remoteBusyId]); return r; }; });
  for (const c of [{ n: 'OLD WAY, two attacks sent 150 ms apart', old: true, second: 'attack' }, { n: 'NEW WAY, two attacks sent 150 ms apart', second: 'attack' }, { n: 'NEW WAY, a move under the swing', second: 'move' }, { n: 'NEW WAY, END TURN under the swing', second: 'end' }, { n: 'NEW WAY, another unit orders out of turn', second: 'other' }].filter((c, i) => !process.env.CASES || process.env.CASES.includes(i))) {
    /* on to a turn of the guest's */
    const id = await until(host, () => { const u = state.units.find(q => q.id === state._blitzActiveUnitId); if (!u || state._actionExecuting) return null; if (u.player === 2 && u.ap > 0) return u.id; if (u.player === 1) { u.ap = 0; endUnitIfDone(u); } return null; }, 90000);
    if (!id) { console.log(c.n, 'no guest turn'); continue; } await sleep(2500);
    await host.evaluate(([id, old]) => { window.EW_NET_OLD_ORDERS = old; window.__hits.length = 0; const u = state.units.find(q => q.id === id), foe = state.units.find(q => q.player === 1 && !q.dead);
      state.units.forEach(q => { if (!q.dead) { q.maxHp = Math.max(q.maxHp, 5000); q.hp = 5000; } });
      const flat = (x, y) => x >= 0 && y >= 0 && x < CONFIG.boardWidth && y < CONFIG.boardHeight && !unitAt(x, y) && Math.abs(getHeightAt(x, y) - 1) < 99;
      out: for (let y = 1; y < CONFIG.boardHeight - 1; y++) for (let x = 1; x < CONFIG.boardWidth - 2; x++) { if (!flat(x, y) || !flat(x + 1, y) || getHeightAt(x, y) !== getHeightAt(x + 1, y)) continue; const was = [u.x, u.y, u.z, foe.x, foe.y, foe.z];
        u.x = x; u.y = y; u.z = getHeightAt(x, y); foe.x = x + 1; foe.y = y; foe.z = u.z; if ((GAME.getAttackTiles(u) || []).some(t => t.x === foe.x && t.y === foe.y)) break out; [u.x, u.y, u.z, foe.x, foe.y, foe.z] = was; } window.__foe = foe.id; window._broadcastState(); }, [id, !!c.old]); await sleep(1200);
    const foe = await host.evaluate(() => { const f = state.units.find(q => q.id === window.__foe); return { id: f.id, x: f.x, y: f.y, z: f.z }; });
    const ap0 = await host.evaluate((i) => state.units.find(q => q.id === i).ap, id);
    const g = await guest.evaluate(async ([id, f, second]) => { window.__ref.length = 0; const u = state.units.find(q => q.id === id), S = window._NET.socket, act = state.shotClock && state.shotClock.activationId, M = window._NET.matchId;
      const send = d => S.emit('game-action', Object.assign({ activationId: act, matchId: M }, d)); const atk = i => ({ type: 'engine', fn: 'doAttack', unitId: i, x: f.x, y: f.y, z: f.z });
      if (second === 'other') { const o = state.units.find(q => q.player === 2 && !q.dead && q.id !== id); send(atk(o.id)); await new Promise(r => setTimeout(r, 1500)); return { shut: !!state._actionExecuting }; }
      const r = doAttack(u, f.x, f.y, f.z); await new Promise(r => setTimeout(r, 150));
      if (second === 'attack') send(atk(id)); if (second === 'end') send({ type: 'triggerEndTurn', _selectedUnitId: id }); if (second === 'move') { const t = (GAME.getMoveTiles(u) || [])[0]; if (t) send({ type: 'engine', fn: 'doMove', unitId: id, x: t.x, y: t.y, z: t.z }); }
      await new Promise(r => setTimeout(r, 200)); return { sent: r, shut: !!state._actionExecuting, busy: state._remoteBusyId != null, ownsAnother: _guestOwnsAction(state.units.find(q => q.id === id)) }; }, [id, foe, c.second]);
    await sleep(9000);
    const H = await host.evaluate(dig), G = await guest.evaluate(dig), hits = await host.evaluate((i) => window.__hits.filter(h => h[0] === i || h[0] === 'order'), id), me = await host.evaluate((i) => { const u = state.units.find(q => q.id === i); return [u.ap, state._blitzActiveUnitId === i, state._remoteBusyId]; }, id);
    console.log(c.n + ': AP ' + ap0 + ' -> ' + me[0] + ', still its turn ' + me[1] + ', blows paid on the host ' + JSON.stringify(hits) + ', refused ' + JSON.stringify(await guest.evaluate(() => window.__ref)) + ', guest just after ' + JSON.stringify(g) + ', guest menu shut now ' + await guest.evaluate(() => !!state._actionExecuting) + ', seats agree ' + (JSON.stringify(H) === JSON.stringify(G)));
    if (JSON.stringify(H) !== JSON.stringify(G)) console.log('   host ' + JSON.stringify(H) + '\n   guest ' + JSON.stringify(G));
    await host.evaluate((i) => { const u = state.units.find(q => q.id === i); if (state._blitzActiveUnitId === i) { u.ap = 0; endUnitIfDone(u); } }, id); await sleep(2500);
  }
}
(async () => { const browser = await fast.launch(pw.chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try { await ({ cpu, walk, online })[WHAT](browser); } catch (e) { console.log('PROBE FAILED', e.stack.slice(0, 600)); } await browser.close(); process.exit(0); })();
