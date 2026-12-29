// playtest_match.js — ONE WHOLE ONLINE MATCH (2026-12-29, performance plan job 05). Repo-only dev tooling. Needs npm start.
//   node playtest_match.js            squad desk -> room -> READY -> fight (opposite cameras, fog, a dropped guest) -> result -> rematch -> a draw -> rematch
//   MODE=clash WIPE=1 = both sides fall to one blow. SECS=<most seconds a match> MAPID=<site> MODE=tdm|arena ROUNDS=5 DRAW=1 (draw the pictures, slow) DROP=guest|host|reload|none STOP=1 (after match 1)
// Writes shots/match-<seat>-<step>.png (DRAW=1) and shots/match-report.json: every order of the guest and what became of it, every beat that came
// twice, every packet that held the tile of an enemy the guest cannot see, the pictures' gaps and (apart from them) the orders' answer times.
const fs = require('fs'), pw = require(__dirname + '/node_modules/playwright'), fast = require('./probe-fast.js');
const E = process.env; if (!E.EW_PROBE_GL) E.EW_PROBE_GL = 'webgpu'; const SECS = +(E.SECS || 420), DRAW = !!E.DRAW, DROP = E.DROP || 'guest', MODE = E.MODE || 'tdm', ROUNDS = +(E.ROUNDS || 5);
const sleep = ms => new Promise(r => setTimeout(r, ms)), T0 = Date.now(), say = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0) + 's', ...a);
const until = async (page, fn, ms, arg) => { const end = Date.now() + ms; while (Date.now() < end) { const v = await page.evaluate(fn, arg).catch(() => null); if (v) return v; await sleep(250); } return null; };
const R = { errors: [], matches: [] };
const EMPTY = () => { const P = window.GPURenderPassEncoder && GPURenderPassEncoder.prototype; if (P) ['draw', 'drawIndexed', 'drawIndirect', 'drawIndexedIndirect', 'executeBundles'].forEach(k => { P[k] = function () {}; });
  const Q = window.GPUQueue && GPUQueue.prototype; if (Q) ['writeTexture', 'copyExternalImageToTexture'].forEach(k => { Q[k] = function () {}; }); };   // two whole games in one machine: nothing is drawn, so no picture is sent either

/* in each page: the socket's two ends */
const TAP = (seat) => {
  if (window.__M) return; const M = window.__M = { seat, out: [], in: [], leak: {}, pic: [], q: 0, act: null, moods: [] };
  const NUM = v => typeof v === 'number' && isFinite(v);
  const PAIRS = [['x', 'y'], ['tx', 'ty'], ['cx', 'cy'], ['fromX', 'fromY'], ['toX', 'toY'], ['casterX', 'casterY'], ['srcX', 'srcY'], ['tgtX', 'tgtY'], ['_dyingX', '_dyingY'], ['ox', 'oy'], ['col', 'row'], ['lastX', 'lastY'], ['homeX', 'homeY'], ['landX', 'landY']];
  const scan = (type, data) => { if (!window._ewGuestView) return; let v = null; try { v = window._ewGuestView(); } catch (e) {} if (!v || !v.n) return; M.masked = (M.masked || 0) + 1;
    const H = {}; state.units.forEach(u => { if (v.hidden[u.id]) H[u.x + ',' + u.y] = u; });
    const hit = (p, u, ex) => { const k = type + ' ' + p; const L = M.leak[k] || (M.leak[k] = { n: 0, tiles: {}, ex: '' }); L.n++; L.tiles[u.id + '@' + u.x + ',' + u.y] = 1; if (!L.ex) { try { L.ex = JSON.stringify(ex).slice(0, 260); } catch (e) {} } };
    const letter = {}; Object.keys(H).forEach(k => { const [x, y] = k.split(','); letter[String.fromCharCode(65 + +x) + (+y + 1)] = H[k]; });
    const walk = (o, p, d) => { if (d > 9 || o == null) return;
      if (typeof o === 'string') { if (H[o]) hit(p + ':text', H[o], o); else if (o.length > 3 && o.length < 400) { const m = o.match(/\b[A-Z]\d{1,2}\b/g); if (m) m.forEach(c => { if (letter[c]) hit(p + ':words', letter[c], o); }); } return; }
      if (typeof o !== 'object') return;
      if (Array.isArray(o)) { if (o.length >= 2 && o.length <= 5 && NUM(o[0]) && NUM(o[1]) && H[o[0] + ',' + o[1]]) hit(p + '[x,y]', H[o[0] + ',' + o[1]], o); o.forEach(q => walk(q, p + '[]', d + 1)); return; }
      for (const [a, b] of PAIRS) if (NUM(o[a]) && NUM(o[b]) && H[Math.round(o[a]) + ',' + Math.round(o[b])]) hit(p + '{' + a + '}', H[Math.round(o[a]) + ',' + Math.round(o[b])], o);
      for (const k in o) { if (H[k]) { hit(p + ':key', H[k], o[k]); continue; } walk(o[k], p + '.' + (/^\d|,|^[a-z]\d|-/.test(k) ? '#' : k), d + 1); } };
    const SKIP = { boardTerrain: 1, boardHeights: 1, boardObjects: 1, columns: 1, _at: 1 };
    if (type === 'state') { for (const k in data) if (!SKIP[k]) walk(data[k], k, 0); } else walk(data, '', 0); };
  const arm = () => { const S = window._NET && window._NET.socket; if (!S || S.__tapped) return; S.__tapped = 1;
    const em = S.emit; S.emit = function (ev, d) { try {
      if (ev === 'game-action' && d) { d._q = ++M.q; M.act = { q: d._q, t: Date.now(), what: [d.type, d.fn || d.mode || '', d.tool || ''].filter(Boolean).join(' '), sync: 0 }; M.out.push(M.act); }
      if (seat === 'host' && ev === 'relay') { d._rn = M.rn = (M.rn || 0) + 1; d._rt = Date.now(); }
      if (seat === 'host' && ev === 'relay') scan('relay ' + d.type + (d.fn ? ' ' + d.fn : ''), d);
      if (seat === 'host' && ev === 'state-sync') { scan('state', d); M.bytes = (M.bytes || 0) + JSON.stringify(d).length; M.syncs = (M.syncs || 0) + 1; }
    } catch (e) { M.err = e.stack; } return em.apply(this, arguments); };
    S.on('relay', d => { try { M.in.push({ t: Date.now(), k: d.type + (d.fn ? ' ' + d.fn : ''), why: d.why, id: d.unitId, rn: d._rn, rt: d._rt, j: JSON.stringify(Object.assign({}, d, { _rn: 0, _rt: 0 })).slice(0, 700) }); if (M.in.length > 9000) M.in.shift(); } catch (e) {} });
    S.on('state-sync', d => { const t = Date.now(); M.syncIn = (M.syncIn || 0) + 1; M.out.forEach(a => { if (!a.sync && d._didQ >= a.q) a.sync = t; }); }); };
  setInterval(arm, 100); arm();
  if (seat === 'host') { M.got = []; const f = window._executeRemoteAction; window._executeRemoteAction = function (d) { const u = d && state.units && state.units.find(q => q.id === d.unitId), had = u && u.ap; if (d && !d.__seen) { d.__seen = 1; M.got.push({ q: d._q, t: Date.now(), act: d.activationId, mine: state.shotClock && state.shotClock.activationId }); } const r = f.apply(this, arguments); if (d && d._q) state._didQ = d._q; return r; }; }
  /* pictures, apart from the orders */
  let last = 0; const tick = t => { if (last && t - last > 0) M.pic.push(Math.round(t - last)); if (M.pic.length > 40000) M.pic.shift(); last = t; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
};
const watch = (page, tag) => { page.on('pageerror', e => { const m = tag + ' ' + e.message.split('\n')[0].slice(0, 220) + ' @ ' + ((e.stack || '').split('\n')[1] || '').trim().slice(0, 140); R.errors.push(m); say('PAGEERR', m); });
  page.on('framenavigated', f => { if (f === page.mainFrame()) say(tag, 'PAGE LOADED', f.url()); }); page.on('console', m => { const t = m.text(); if (/GL_INVALID/.test(t)) return; if (/threw|reload|device lost|MISMATCH|Remote action error|Serialize error|cyclic|NETMASK|restore failed|Rejoin failed/i.test(t)) { R.errors.push(tag + ' ' + t.slice(0, 220)); say(tag, t.slice(0, 220)); } }); };
const load = async (page, url) => { await page.goto(url || 'http://localhost:3000/?nomenu3d&ew_gpu=webgpu', { waitUntil: 'load', timeout: 180000 }); await until(page, () => !!window.GAME && !!window._NET && typeof window._goToOnline === 'function', 180000); await sleep(2000); };
const boot = async (browser, tag) => { const ctx = await browser.newContext({ viewport: { width: 1100, height: 620 }, ignoreHTTPSErrors: true }); await ctx.addInitScript(() => { try { sessionStorage.setItem('ew_lamps_reloaded', '1'); } catch (e) {} }); if (!DRAW) await ctx.addInitScript(EMPTY);
  const page = await ctx.newPage(); watch(page, tag); await load(page); await page.evaluate(() => { try { window.doorIdentSkip(); } catch (e) {} try { window.enterGameFromTitle(); } catch (e) {} }); await sleep(1500); await page.evaluate(TAP, tag.toLowerCase()); return page; };
const click = (page, sel, ms) => until(page, s => { const b = [...document.querySelectorAll(s)].find(q => !q.disabled && q.offsetParent !== null); if (!b) return false; b.click(); return true; }, ms || 20000, sel);
const snap = async (page, name) => { if (DRAW) try { await page.screenshot({ path: __dirname + '/shots/match-' + name + '.png', timeout: 60000 }); } catch (e) {} };

/* one order of the unit whose turn it is, through the seat's own functions; 'w' = nothing to do now */
const ORDER = (me) => { const st = state, G = GAME; if (st.winner || st._winCondition === 'draw') return 'over'; if (st.phase !== 'battle') return 'w'; const u = st.units.find(q => q.id === st._blitzActiveUnitId);
  if (st._gauntletPendingReplace && st._gauntletPendingReplace.player === me) return 'pick';
  if (!u || u.player !== me || u.dead || st._actionExecuting || st._walkAnimActive || !window._NET.connected || (typeof isCinematicPresent === 'function' && isCinematicPresent())) return 'w';
  const P = window.__P = window.__P || {}; const act = st.shotClock && st.shotClock.activationId; if (P.act !== act) { P.act = act; P.n = 0; P.moved = 0; }
  if (P.at && Date.now() - P.at < 900) return 'w'; P.at = Date.now(); P.n++; const vis = q => { try { return G.isInVision(u, q.x, q.y, q.z) || G._shouldCameraFollowUnit(q); } catch (e) { return true; } };
  const foes = st.units.filter(q => q.player !== me && !q.dead && q.x >= 0 && vis(q)); const D = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  if (P.n > 7 || !(u.ap > 0)) { window.triggerEndTurn(); return 'end'; }
  try { if (P.n % 2 === 0 || Math.random() < 0.5) for (const s of (u.spells || []).slice().sort(() => Math.random() - 0.5)) { if (!s || !G.canAffordSpell(u, s) || G.getSpellCooldownRemaining(u, s) > 0) continue; const R = G.getSpellRangeTiles(u, s) || []; const f = foes.find(q => R.some(t => t.x === q.x && t.y === q.y)); if (!f || /heal|buff|summon|wall|trap/i.test(String(s.kind))) continue; st.selectedTool = s.name; const r = doSpell(u, f.x, f.y, f.z); if (r) return 'spell ' + s.name; } } catch (e) { P.err = e.message; }
  const A = (G.getAttackTiles(u) || []).map(t => foes.find(q => q.x === t.x && q.y === t.y)).filter(Boolean)[0]; if (A && u.ap > 0) { const r = doAttack(u, A.x, A.y, A.z); if (r) return 'attack ' + A.id; }
  if (!P.moved && G.canUnitMove(u)) { const T = G.getMoveTiles(u) || [], c = { x: CONFIG.boardWidth / 2, y: CONFIG.boardHeight / 2 }, goal = foes.sort((a, b) => D(u, a) - D(u, b))[0] || c; const t = T.slice().sort((a, b) => D(a, goal) - D(b, goal))[0]; if (t) { P.moved = 1; doMove(u, t.x, t.y, t.z); return 'move'; } }
  window.triggerEndTurn(); return 'end'; };
const DIG = () => ({ phase: state.phase, r: state.round, w: state.winner, wc: state._winCondition || null, k: JSON.stringify(state.matchKills || {}), ap: state.activePlayer, u: (state.units || []).map(u => [u.id, Math.round(u.hp), Math.round(u.mp || 0), u.ap, u.dead ? 1 : 0].join(':')).sort().join(' ') });

async function start(host, guest, n) { const t = Date.now();
  const ok = await until(host, () => state.phase === 'battle' && !state.winner && state._winCondition !== 'draw' && !!state._blitzActiveUnitId, 300000), ok2 = await until(guest, () => state.phase === 'battle' && !state.winner && state.units.length > 0, 60000);
  await until(guest, () => !(typeof isCinematicPresent === 'function' && isCinematicPresent()), 60000);
  const see = p => p.evaluate(() => ({ round: state.round, limit: state.matchClock && state.matchClock.roundLimit, map: activeGameMode, mode: activeMultiplayerMode, fog: !!state.fogOfWar, units: state.units.length, cam: state.cinematicActionCam, id: window._NET.matchId, no: state.matchNumber }));
  const a = await see(host), b = await see(guest); say('MATCH ' + n + ' stands on the host ' + !!ok + ', on the guest ' + !!ok2 + ' after ' + Math.round((Date.now() - t) / 1000) + ' s', JSON.stringify(a), JSON.stringify(b)); return !!(ok && ok2); }

async function interrupt(host, guest, kind) { say('INTERRUPTION: ' + kind); const p = kind === 'host' ? host : guest, o = p === host ? guest : host;
  if (kind === 'reload' || kind === 'hostreload') { const q = kind === 'reload' ? guest : host, w = kind === 'reload' ? 'guest' : 'host'; await q.reload({ waitUntil: 'load', timeout: 180000 }); await until(q, () => !!window.GAME && !!window._NET, 120000); await q.evaluate(TAP, w); }
  else { await p.evaluate(() => window._NET.socket.io.engine.close()); await p.context().setOffline(true); await sleep(5000); const seen = await o.evaluate(() => ({ connected: window._NET.connected })).catch(() => null); await p.context().setOffline(false); }
  const t = Date.now(), ok = await until(host, () => window._NET.connected && state.phase === 'battle', 120000), ok2 = await until(guest, () => window._NET.connected && state.phase === 'battle', 120000); await sleep(1500);
  const H = await host.evaluate(DIG), G = await guest.evaluate(DIG); const r = { kind, back: !!(ok && ok2), secs: Math.round((Date.now() - t) / 1000), agree: JSON.stringify(H) === JSON.stringify(G) }; say('   back', JSON.stringify(r)); if (!r.agree) say('   H ' + JSON.stringify(H) + '\n   G ' + JSON.stringify(G)); return r; }

async function play(host, guest, n, o) { const t0 = Date.now(), M = { n, orders: { host: {}, guest: {} }, apart: 0, checks: 0, stuck: [], interruptions: [], rounds: 0 }; R.matches.push(M); let last = '', since = Date.now(), drops = (o.drops || []).slice(), diffN = 0;
  while (Date.now() - t0 < SECS * 1000) {
    const [a, b] = await Promise.all([host.evaluate(ORDER, 1).catch(e => 'ERR ' + e.message.split('\n')[0]), guest.evaluate(ORDER, 2).catch(e => 'ERR ' + e.message.split('\n')[0])]);
    for (const [s, r] of [['host', a], ['guest', b]]) if (r !== 'w' && r !== 'over') { const k = r.split(' ')[0]; M.orders[s][k] = (M.orders[s][k] || 0) + 1; if (/^ERR/.test(r)) say(s, r); if (E.LOUD) say(s, r); }
    if (drops.length && b !== 'w' && /attack|spell|move/.test(b) && await guest.evaluate(q => state.round >= q, drops[0].round)) { const d = drops.shift(); await sleep(150); M.interruptions.push(await interrupt(host, guest, d.kind)); since = Date.now(); continue; }
    const H = await host.evaluate(DIG), G = await guest.evaluate(DIG); M.rounds = H.r; if (H.w || H.wc === 'draw') break;
    const j = JSON.stringify(H); M.checks++; if (j !== JSON.stringify(G)) { if (++diffN === 12) { M.apart++; say('SEATS APART for 12 looks\n   H ' + j + '\n   G ' + JSON.stringify(G)); } } else diffN = 0;
    if (j !== last) { last = j; since = Date.now(); } else if (Date.now() - since > 60000) { const w = await Promise.all([host, guest].map(p => p.evaluate(() => ({ act: state._blitzActiveUnitId, ap: state.activePlayer, busy: state._actionExecuting, walk: state._walkAnimActive, rb: state._remoteBusyId, con: window._NET.connected, rec: window._NET._recovering, cine: typeof isCinematicPresent === 'function' && isCinematicPresent(), pend: !!state._gauntletPendingReplace, txt: [...document.querySelectorAll('.overlay,[id*=verlay]')].filter(e => e.offsetParent && e.innerText).map(e => e.id + ':' + e.innerText.slice(0, 60)).slice(0, 4) })))); M.stuck.push(w); say('NOTHING MOVED FOR 60 s', JSON.stringify(w)); since = Date.now(); if (M.stuck.length > 2) break; }
    await sleep(200); }
  M.secs = Math.round((Date.now() - t0) / 1000); return M; }

/* the guest's own hand zoom has to live through the host's packets; a Key nobody on its side has found has to have no square */
async function own(host, guest) { await host.evaluate(() => { state.userZoomScale = 0.61; state._userPanning = true; }); await guest.evaluate(() => { state.userZoomScale = 1.37; state._userPanning = false; }); await sleep(3500);
  const z = await guest.evaluate(() => ({ zoom: state.userZoomScale, pan: !!state._userPanning })); await host.evaluate(() => { state._userPanning = false; state.userZoomScale = 0; });
  const keys = s => s.evaluate(() => (state.hourglasses || []).map(h => ({ x: h.x, y: h.y, seen: h.visibleTo && !!h.visibleTo[2], carried: h.carriedBy || h.carrierId || null }))); say('OWN CAMERA: guest zoom 1.37 reads ' + z.zoom + ', host drag on the guest ' + z.pan); const H = await keys(host), G = await keys(guest); if (H.length || G.length) say('KEYS host ' + JSON.stringify(H) + '\n      guest ' + JSON.stringify(G)); }
/* THE VIEW OWNER (job 06): each seat sets a view of its own by hand; at the end of the match both must still stand, and no automatic move may have run under a held button */
async function seats(host, guest) { for (const [p, z, y] of [[host, 0.45, 40], [guest, 1.6, -70]]) await p.evaluate(([z, y]) => { camera.snap({ _force: true, zoom: z }); camera.handZoom(z); const yaw = (camera.yaw || 0) + y; camera.snap({ _force: true, yaw, tilt: 46 });
    const C = window.__cam = { z, yaw, by: {}, held: 0, n: 0 }; const o = camera.moveTo; camera.moveTo = function () { const g = this._moveGen; const r = o.apply(this, arguments); if (this._moveGen !== g) { C.n++; if (state._userPanning || state._userOrbiting) C.held++; const w = (new Error().stack || '').split('\n').slice(2, 7).map(x => (x.match(/at (?:Object\.|window\.)?([\w$.]+)/) || [])[1]).filter(x => x && x !== 'eval').slice(0, 2).join('<'); C.by[w] = (C.by[w] || 0) + 1; } return r; }; }, [z, y]); }
async function seatsEnd(host, guest) { for (const [w, p] of [['host', host], ['guest', guest]]) say('OWN VIEW ' + w, JSON.stringify(await p.evaluate(() => ({ zoomSet: __cam.z, zoomNow: state.userZoomScale, sticks: isUserZoomEngaged(), headingSet: Math.round(__cam.yaw), headingNow: Math.round(camera._restYaw), moves: __cam.n, underTheHand: __cam.held, by: __cam.by }))));
  say('ROUND END beats sent', JSON.stringify(await guest.evaluate(() => { const L = __M.in.filter(x => /^eor-/.test(x.k)), c = {}; let dup = 0; L.forEach((x, i) => { c[x.k] = (c[x.k] || 0) + 1; const d = JSON.parse(x.j); if (x.k === 'eor-focus' && L.some((y, k) => k !== i && y.k === 'eor-shot-focus' && Math.abs(y.rt - x.rt) < 60 && JSON.parse(y.j).x === d.x && JSON.parse(y.j).y === d.y)) dup++; }); return { c, sameMoveTwice: dup }; }))); }
async function report(host, guest, M) { await sleep(6000);
  const g = await guest.evaluate(() => { const m = window.__M, r = { out: m.out.splice(0), in: m.in.splice(0), pic: m.pic.splice(0), syncIn: m.syncIn }; m.syncIn = 0; return r; }), h = await host.evaluate(() => { const m = window.__M, r = { got: m.got.splice(0), leak: m.leak, masked: m.masked, pic: m.pic.splice(0), syncs: m.syncs, bytes: m.bytes, err: m.err }; m.leak = {}; m.masked = m.syncs = m.bytes = 0; return r; });
  const got = {}; h.got.forEach(x => { got[x.q] = x; }); const pct = (a, p) => { a = a.slice().sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : null; };
  const lost = g.out.filter(x => !got[x.q]), ref = {}; g.in.filter(x => x.k === 'act-refused').forEach(x => { ref[x.why] = (ref[x.why] || 0) + 1; });
  const late = h.got.filter(x => x.act != null && x.mine != null && x.act !== x.mine).length, up = g.out.filter(x => got[x.q]).map(x => got[x.q].t - x.t), back = g.out.filter(x => x.sync).map(x => x.sync - x.t);
  const twice = {}; for (let i = 0; i < g.in.length; i++) for (let k = i + 1; k < g.in.length && g.in[k].rt - g.in[i].rt < 400; k++) if (g.in[k].j === g.in[i].j && !/^sfx|float|vfx3d/.test(g.in[i].k)) { twice[g.in[i].k] = twice[g.in[i].k] || { n: 0, ex: g.in[i].j.slice(0, 260), gap: g.in[k].rt - g.in[i].rt }; twice[g.in[i].k].n++; break; }
  const seen = {}, again = g.in.filter(x => x.rn && (seen[x.rn] || (seen[x.rn] = 1, false))).length, nums = Object.keys(seen).map(Number), missed = nums.length ? Math.max(...nums) - Math.min(...nums) + 1 - nums.length : 0;   // the host numbers its beats: the same one twice, or one that never came
  const gaps = p => ({ pictures: p.length, mid: pct(p, 0.5), p99: pct(p, 0.99), worst: Math.max(0, ...p), over100: p.filter(x => x > 100).length });
  Object.assign(M, { sent: g.out.length, arrived: h.got.length, lost: lost.map(x => x.what), refused: ref, lateAtHost: late, toHost: { mid: pct(up, 0.5), p95: pct(up, 0.95) }, answered: { n: back.length, mid: pct(back, 0.5), p95: pct(back, 0.95) }, hostGaps: gaps(h.pic), guestGaps: gaps(g.pic), beats: g.in.length, sameBeatTwice: again, beatsMissed: missed, twice, syncs: h.syncs, kbPerSync: Math.round((h.bytes || 0) / Math.max(1, h.syncs) / 102.4) / 10, masked: h.masked, leaks: {}, tapErr: h.err });
  Object.keys(h.leak).sort((a, b) => h.leak[b].n - h.leak[a].n).forEach(k => { M.leaks[k] = { n: h.leak[k].n, tiles: Object.keys(h.leak[k].tiles).length, ex: h.leak[k].ex }; });
  fs.writeFileSync(__dirname + '/shots/match-report.json', JSON.stringify(R, null, 1)); const { leaks, twice: tw, ...rest } = M; say('REPORT', JSON.stringify(rest)); for (const k in tw) say('  TWICE', k, JSON.stringify(tw[k])); for (const k in leaks) say('  LEAK', k, JSON.stringify(leaks[k])); }

async function result(host, guest, n) { const look = () => { const o = document.getElementById('resultOverlay'), b = document.getElementById('nextMatchBtn'); return { up: !!(o && o.offsetParent !== null && !o.classList.contains('hidden')), w: state.winner, wc: state._winCondition, btn: b && b.offsetParent !== null && !b.disabled ? b.textContent : null, k: JSON.stringify(state.matchKills), head: o ? o.innerText.replace(/\s+/g, ' ').slice(0, 110) : '' }; };
  await until(host, look, 90000); const up = p => until(p, () => { const b = document.getElementById('nextMatchBtn'); return !!b && b.offsetParent !== null; }, 120000); const a = await up(host), b = await up(guest); const H = await host.evaluate(look), G = await guest.evaluate(look); say('RESULT ' + n + ' host', JSON.stringify(H)); say('RESULT ' + n + ' guest', JSON.stringify(G)); await snap(host, 'host-result' + n); await snap(guest, 'guest-result' + n); return a && b; }
async function rematch(host, guest) { const a = await click(guest, '#nextMatchBtn', 30000); await sleep(2500); const seen = await host.evaluate(() => (document.getElementById('nextMatchBtn') || {}).textContent); const b = await click(host, '#nextMatchBtn', 30000); say('REMATCH asked by the guest ' + !!a + ', the host reads "' + seen + '", accepted ' + !!b); }
const cams = (host, guest, h, g) => Promise.all([host.evaluate(v => { state.cinematicActionCam = v; }, h), guest.evaluate(v => { state.cinematicActionCam = v; }, g)]);

(async () => { const browser = await fast.launch(pw.chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const host = await boot(browser, 'HOST'), guest = await boot(browser, 'GUEST');
    for (const [p, w] of [[host, 'host'], [guest, 'guest']]) { await p.evaluate(() => { window._goToOnline(); }); await click(p, '[data-sq-random]'); await sleep(800); await click(p, '[data-sq-go]'); await sleep(700); if (await p.evaluate(() => !!document.querySelector('#sqPick.is-open'))) say(w, 'the pick opened'); await sleep(1800); await p.evaluate(() => window._goToFriendlyMatch()); await sleep(800); say(w, 'squad', await p.evaluate(() => window._ewSquad && window._ewSquad.slots.map(s => s.race).join(', '))); }
    await click(host, '#lobbyCreateBtn'); const code = await until(host, () => window._NET.roomCode, 20000); await host.evaluate(([m, r, id]) => { window.friendlySetMode(m); if (id && window.friendlySetMap) window.friendlySetMap(id); if (window.friendlySetBoard) window.friendlySetBoard(9); for (let i = 0; i < 8; i++) window.friendlyStepRounds(-5); }, [MODE, ROUNDS, E.MAPID || '']); await sleep(500);
    await guest.evaluate(c => { document.getElementById('lobbyJoinInput').value = c; }, code); await click(guest, '#lobbyJoinBtn'); await until(guest, () => window._NET.role === 'guest', 20000); await sleep(800); await snap(host, 'host-room');
    await click(guest, '#lrReadyBtn'); await sleep(600); await click(host, '#lrReadyBtn');
    say('online', await until(host, () => window._NET.online, 30000), await until(guest, () => window._NET.online, 30000)); await cams(host, guest, true, false);
    if (!await start(host, guest, 1)) throw new Error('match 1 did not start: ' + JSON.stringify(await Promise.all([host, guest].map(p => p.evaluate(() => ({ ph: state.phase, w: state.winner, lock: window._NET._lockState, rr: (document.getElementById('rrStatusText') || {}).textContent }))))));
    await snap(host, 'host-m1'); await snap(guest, 'guest-m1');
    await own(host, guest); await seats(host, guest);
    const M1 = await play(host, guest, 1, { drops: DROP === 'none' ? [] : DROP.split(',').map((k, i) => ({ kind: k, round: 2 + i })) });
    if (E.WIPE) { await host.evaluate(() => { state.units.forEach(u => { u.hp = 0; u.dead = true; }); checkWin(); }); await sleep(1500); say('BOTH SIDES GONE: ' + JSON.stringify(await host.evaluate(() => ({ w: state.winner, wc: state._winCondition })))); }   // one blow takes the last unit of both sides (MODE=clash)
    if (!await host.evaluate(() => !!state.winner || state._winCondition === 'draw')) { say('match 1 not decided in time: the last blow by hand'); await host.evaluate(() => { state.winner = 1; state._winCondition = 'most_kills'; checkWin(); }); }
    await seatsEnd(host, guest); await report(host, guest, M1); M1.result = await result(host, guest, 1);
    if (!E.STOP) { await rematch(host, guest); await cams(host, guest, false, true);
      R.rematch = await start(host, guest, 2); if (!R.rematch) say('NO REMATCH', JSON.stringify(await Promise.all([host, guest].map(p => p.evaluate(() => ({ ph: state.phase, w: state.winner, lock: window._NET._lockState, con: window._NET.connected, rr: (document.getElementById('rrStatusText') || {}).textContent }))))));
      else { await sleep(8000); const M2 = await play(host, guest, 2, { drops: [] , }); await report(host, guest, M2); say('a DRAW by hand (equal scores when the rounds run out)'); }
      if (E.DRAWN !== '0' && R.rematch && !await host.evaluate(() => !!state.winner)) { await host.evaluate(() => { state.winner = 0; state._winCondition = 'draw'; state._winLogged = true; addLog('A draw.'); finalizeMatch(); }); await result(host, guest, 2); await rematch(host, guest); R.afterDraw = await start(host, guest, 3); say('REMATCH AFTER A DRAW: ' + R.afterDraw); } }
  } catch (e) { say('PROBE FAILED', e.stack.slice(0, 900)); R.errors.push(e.message); }
  fs.writeFileSync(__dirname + '/shots/match-report.json', JSON.stringify(R, null, 1)); say('page errors', JSON.stringify(R.errors)); await browser.close(); process.exit(0); })();
