#!/usr/bin/env node
// bake-pipe-book.js — THE PIPELINE BOOK's gathering half (2026-12-24, master plan job 03; repo-only dev tooling).
//
// three-renderer.js keeps the finished descriptor of every GPU pipeline a page used (THE PIPELINE BOOK) and makes them behind
// the title and the loading cards, so nothing is compiled in play. A first visit has nothing of its own yet, so the game ships
// a book: this tool plays through every unit, spell and map in a browser and writes what they used.
//
//   node bake-pipe-book.js --gather <out dir> [--shard 0/2] [--only 3,7] [--matches 24]
//        real VS CPU boards (Firefox WebGPU), ten units a match, another map each: every unit fires each of its spells and its
//        basic attack through the real engine calls, the camera goes round, units fade and die. One <n>.book.json a match; one
//        already there is skipped and one whose page died goes on at its unit, so run it again until all are there. Needs `npm start`. About 3 minutes a match; two shards fit 4 cores.
//   node bake-pipe-book.js --pack <dir> [<dir> …] --out pipe_book.json [--with <the list before>]
//        joins them: every map a pipeline was met on, everybody whose turn brought it on (s), in how many matches (n).
//   then: node sync-zip.js --put pipe_book.json Assets/data/pipe_book.json     (the game re-reads it, no ?v= token)
//
// WHEN: after a change to shaders, lights, post or a batch of new units or spells. An old book is never wrong, only less useful:
// a pipeline is taken from it only if the game asks for that very one, and each browser learns the rest from its own play.
// Notes: docs/notes/rendering-loading-perf.md "THE PIPELINE BOOK".
'use strict';
const fs = require('fs'), path = require('path');
const REPO = __dirname, args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const say = (...a) => { if (process.env.LIVE) console.log('  ', new Date().toISOString().slice(14, 19), ...a); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ───────── pack ───────── */
function pack(dirs, out, older) {
  const J = { v: 1, codes: {}, pipes: {} }; let files = 0;
  for (const dir of dirs) for (const f of fs.readdirSync(dir).filter(x => /\.book\.json$/.test(x)).sort()) {
    const B = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); files++;
    const had = Object.keys(J.pipes).length;
    for (const k in B.pipes) {
      const e = B.pipes[k], h = J.pipes[k];
      J.codes[e.d.v.module] = B.codes[e.d.v.module]; if (e.d.f) J.codes[e.d.f.module] = B.codes[e.d.f.module];
      if (!h) { J.pipes[k] = { d: e.d, m: e.m, u: e.u, s: e.s || [], b: e.b, n: 1 }; continue; }
      if (h.m !== '*') { h.m = e.m === '*' ? '*' : [...new Set([...(h.m || []), ...(e.m || [])])]; }   // every map it was met on: a map's fog and light make its own version of an effect
      if (e.u) h.u = h.u ? h.u.filter(r => e.u.includes(r)) : e.u;
      h.s = [...new Set([...h.s, ...(e.s || [])])];   // everybody whose turn brought it on
      if (e.b) h.b = [...new Set([...(h.b || []), ...e.b])];   // the units on whose own body it was drawn
      h.n++;
    }
    console.log(f, Object.keys(B.pipes).length, 'pipelines,', Object.keys(J.pipes).length - had, 'new');
  }
  if (older) {   // what the last list knew and no match here met (another unit on another map): kept with its own words, no casters (.s) known
    const O = JSON.parse(fs.readFileSync(older, 'utf8')); let kept = 0;
    for (const k in O.pipes) if (!J.pipes[k]) { const e = O.pipes[k]; J.pipes[k] = e; J.codes[e.d.v.module] = O.codes[e.d.v.module]; if (e.d.f) J.codes[e.d.f.module] = O.codes[e.d.f.module]; kept++; }
    console.log(older, kept, 'more kept from it');
  }
  fs.writeFileSync(out, JSON.stringify(J));
  const P = Object.values(J.pipes);
  console.log(files, 'matches ->', P.length, 'pipelines,', Object.keys(J.codes).length, 'shader texts,', (fs.statSync(out).size / 1e6).toFixed(1), 'MB; met on ten maps and more', P.filter(e => e.m && e.m.length >= 10).length, '· in one match only', P.filter(e => e.n === 1).length);
}

/* ───────── gather ───────── */
function plan(n) {
  const g = require('./load-data.js').loadGameData();
  const spriteOnly = new Set(['android', 'cyclops', 'demon prince', 'droid', 'chosen one', 'super sentai', 'watcher']);
  const races = Object.keys(g.RACE_ABILITIES).filter(r => !spriteOnly.has(r) && g.AVAILABLE_RACES.includes(r));
  const M = []; let k = 0;
  for (let i = 0; i < n; i++) {
    const L = []; for (let j = 0; j < 10; j++, k++) { const r = races[k % races.length]; L.push(r + ':' + ((k + Math.floor(k / races.length)) % 2 ? 'female' : 'male')); }
    M.push(L);
  }
  return { M, need: Math.ceil(races.length / 10), races: races.length };
}
/* one unit's turn at everything it has: page side */
const FIRE = ([ui, si]) => {
  const st = GAME.state, U = st.units.filter(u => !u._gone && u.race), pg = U[ui]; if (!pg) return 'end';
  const ids = (RACE_ABILITIES[pg.race] || []).map(s => s && s.id).filter(Boolean), arg = si < ids.length ? ids[si] : si === ids.length ? '@attack' : null; if (!arg) return 'next';
  window._PB_UNIT = pg.race;   // what it brings on is its own, until another match shows it with somebody else
  st.units.forEach(u => { u.dead = false; u._dying = false; u.maxHp = Math.max(u.maxHp, 9000); u.hp = u.maxHp; u.mp = u.maxMp = 400; u._spellCooldowns = {}; u._spellsUsedThisTurn = {}; });
  st.controllers = { 1: 'local', 2: 'local' }; st._blitzActiveUnitId = pg.id; st.selectedUnitId = pg.id; st.currentPlayer = pg.player; st._actionExecuting = false; st.winner = null; st.aiThinking = false;
  const near = L => L.filter(u => u.x != null).sort((a, b) => Math.hypot(a.x - pg.x, a.y - pg.y) - Math.hypot(b.x - pg.x, b.y - pg.y));
  const foe = near(st.units.filter(u => u.player !== pg.player))[0], pal = near(st.units.filter(u => u.player === pg.player && u !== pg))[0];
  /* the nearest foe comes within reach */
  if (foe && Math.hypot(foe.x - pg.x, foe.y - pg.y) > 2.3) for (const [a, b] of [[2, 0], [0, 2], [-2, 0], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [0, 1]]) {
    const x = pg.x + a, y = pg.y + b; if (!GAME.isInside(x, y) || st.units.some(u => u.x === x && u.y === y) || getObjectAt(x, y)) continue; foe.x = x; foe.y = y; try { foe.z = getHeightAt(x, y); } catch (e) {} break; }
  try { ThreeRenderer.invalidateUnits(); } catch (e) {}
  pg.ap = 9; pg.movesLeft = 9; pg.hasMoved = false; pg.hasAttacked = false;
  try {
    if (arg === '@attack') { GAME.doAttack(pg, foe.x, foe.y, foe.z); return 'attack'; }
    const sp = JSON.parse(JSON.stringify(SPELL_BY_ID[arg] || null)); if (!sp) return 'no ' + arg;
    const was = pg.spells, wasS = pg._spellSlots; pg.spells = [sp]; pg._spellSlots = [arg];
    const arm = () => { pg.ap = 9; pg.mp = 400; st.actionMode = 'spell'; st.selectedTool = sp.name; };
    const self = !!sp.aoeOriginSelf || !(sp.range > 0), order = self ? [pg, foe, pal] : (sp.type === 'heal' || sp.type === 'buff') ? [pal, pg, foe] : [foe, pal, pg];
    let ok = null;
    for (const t of order) { if (!t) continue; arm(); if (GAME.doSpell(pg, t.x, t.y, t.z)) { ok = 'cast'; break; } }
    if (!ok) for (const [a, b] of [[1, 0], [2, 0], [1, 1], [1, -1], [0, 1], [-1, 0], [0, -1], [3, 0]]) { const X = pg.x + a, Y = pg.y + b; if (!GAME.isInside(X, Y) || st.units.some(u => !u.dead && u.x === X && u.y === Y)) continue; arm(); if (GAME.doSpell(pg, X, Y, getHeightAt(X, Y))) { ok = 'tile'; break; } }
    setTimeout(() => { pg.spells = was; pg._spellSlots = wasS; }, 1500);
    return (ok || 'refused') + ' ' + arg;
  } catch (e) { return 'threw ' + arg + ' ' + e.message.slice(0, 80); }
};
async function gather(dir) {
  const n = +arg('--matches', 0), P0 = plan(1), N = n || P0.need + 12, P = plan(N), [sh, of] = arg('--shard', '0/1').split('/').map(Number), only = arg('--only', '') ? arg('--only', '').split(',').map(Number) : null;
  fs.mkdirSync(dir, { recursive: true });
  process.env.EW_PROBE_GL = process.env.EW_PROBE_GL || 'firefox';
  console.log(P.races, 'units,', P.need, 'matches show each once;', N, 'planned, shard', sh + '/' + of);
  /* a match is its own process: a browser that will not close (seen: minutes) goes with it */
  if (!only) {
    const cp = require('child_process');
    for (let i = sh; i < N; i += of) {
      if (fs.existsSync(path.join(dir, String(i).padStart(2, '0') + '.book.json'))) continue;
      cp.spawnSync(process.execPath, [__filename, '--gather', dir, '--only', String(i), '--matches', String(N)], { stdio: 'inherit', timeout: 480000, killSignal: 'SIGTERM' });
    }
    process.exit(0);
  }
  const pw = require('playwright'), b = await require('./probe-fast.js').launch(pw.chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  for (let i = 0; i < N; i++) {
    if (!only.includes(i)) continue;
    const file = path.join(dir, String(i).padStart(2, '0') + '.book.json'), part = file.replace('.book.', '.part.');
    let P1 = null; try { P1 = JSON.parse(fs.readFileSync(part, 'utf8')); } catch (e) {}   // a match whose page died goes on at the unit it had reached
    const t0 = Date.now(), ctx = await b.newContext({ viewport: { width: 640, height: 360 }, ignoreHTTPSErrors: true });
    try {
      await ctx.addInitScript(() => { window.EW_SOFT_CANVAS = true; window._PB_GATHER = 1; const Q = window.GPURenderPassEncoder && GPURenderPassEncoder.prototype; if (Q) ['draw', 'drawIndexed', 'drawIndirect', 'drawIndexedIndirect', 'executeBundles'].forEach(k => { Q[k] = function () {}; }); });   // nothing is really drawn: only what would be
      const page = await ctx.newPage(), got = {};
      page.on('pageerror', e => { got.err = (got.err | 0) + 1; if (got.err < 4) console.log('  pageerror', e.message.split('\n')[0].slice(0, 160)); });
      await page.goto('http://localhost:' + (process.env.PORT || 3000) + '/?nomenu3d&ew_gpu=webgpu', { waitUntil: 'load', timeout: 180000 });
      await page.waitForFunction(() => typeof window._goToVsCpu === 'function' && !!window.GAME, null, { timeout: 120000 }); await sleep(2000);
      await page.evaluate(() => { try { window.doorIdentSkip(); } catch (e) {} try { window.enterGameFromTitle(); } catch (e) {} }); await sleep(1500);
      await page.evaluate(() => { window.EW_DISABLE_INTRO_CINE = true; window._goToVsCpu(); }); await sleep(1500);
      const map = await page.evaluate(i => { const L = MS_MAP_LIST.map((x, k) => [x, k]).filter(x => x[0].arena && !x[0].custom && !x[0].sizeOf), p = L[i % L.length]; _msSelectedMap = p[1]; const g = MS_GAME_MODES.findIndex(x => x.id === 'tdm'); if (g >= 0) _msSelectedGM = g; window._msConfirm(); return p[0].modeId + ' (' + (i % L.length + 1) + ' of ' + L.length + ')'; }, i);
      for (let k = 0; k < 60; k++) { await sleep(1000); if (await page.evaluate(() => { const a = hqArenaOf(activeGameMode); return !a || !!a.ready; })) break; }
      await sleep(1500);
      const START = L => { const pm = GAME.state.partyMeta; [L.slice(0, 5), L.slice(5)].forEach((T, s) => { pm[s + 1] = pm[s + 1] || []; T.forEach((r, j) => { const q = r.split(':'); pm[s + 1][j] = Object.assign({}, pm[s + 1][j], { race: q[0], gender: q[1] }); delete pm[s + 1][j].customSpells; delete pm[s + 1][j].appearance; }); }); try { window.applyPartyBuild(false); } catch (e) {} GAME.state.teamLockedIn = true; try { window.startMatch(); } catch (e) { return 'err ' + e.message; } return 'started'; };
      say('map', map); await page.evaluate(START, P.M[i]); say('started');
      for (let k = 0, ok = 0; k < 150 && ok < 3; k++) { await sleep(1000); if (await page.evaluate(() => GAME.state.phase) === 'battle') ok++; else if (k % 12 === 11) await page.evaluate(START, P.M[i]); }
      say('card'); await page.waitForFunction(() => !window._ewBattleCard, null, { timeout: 150000 });
      await page.evaluate(() => { GAME.state.controllers = { 1: 'local', 2: 'local' }; });
      say('fight'); const tally = {}; let yaw = 0;
      const keep = async next => { const B = await page.evaluate(() => ThreeRenderer.pipeBook('export')); if (P1) { for (const c in P1.B.codes) if (!B.codes[c]) B.codes[c] = P1.B.codes[c]; for (const k in P1.B.pipes) if (!B.pipes[k]) B.pipes[k] = P1.B.pipes[k]; } 
        if (next >= 5 && !Object.values(B.codes).some(c => /skinIndex/.test(c))) throw new Error('no 3D bodies on this page: the CDN hands its models only to localhost:3000 (12-24: a whole gather on another port knew no body at all)');
        fs.writeFileSync(part, JSON.stringify({ next, B })); return B; };
      for (let u = P1 ? P1.next : 0; u < 12; u++) { if (u) await keep(u); for (let s = 0; s < 14; s++) {
        const r = await page.evaluate(FIRE, [u, s]); if (r === 'end') { u = 99; break; } if (r === 'next') break;
        say(u, s, r); const w = r.split(' ')[0]; tally[w] = (tally[w] | 0) + 1; if (w === 'threw' || w === 'refused') got.bad = (got.bad || '') + ' ' + r;
        await page.evaluate(y => { try { const c = window.camera || (typeof camera !== 'undefined' && camera); if (c) { c.yaw = y; } } catch (e) {} }, yaw += 47);
        await sleep(1900);
      } }
      /* everybody falls: the death fades */
      await page.evaluate(() => { window._PB_UNIT = ''; const st = GAME.state; st.units.slice().forEach((u, k) => setTimeout(() => { try { u.hp = 1; u.maxHp = 1; const by = st.units.find(x => x.player !== u.player); window._PB_UNIT = u.race; applyDamageToUnit(u, 99, by ? by.name : '', { attacker: by }); } catch (e) {} try { if (u.hp > 0) u.hp = 0; } catch (e) {} }, k * 900)); }); await sleep(12000);
      const B = await keep(12); fs.writeFileSync(file, JSON.stringify(B)); fs.unlinkSync(part);
      console.log('#' + i, map, P.M[i].join(' '), '|', Object.keys(B.pipes).length, 'pipelines |', JSON.stringify(tally), Math.round((Date.now() - t0) / 1000) + ' s', got.bad ? '\n   ' + got.bad.slice(0, 500) : '');
    } catch (e) { console.log('#' + i, 'FAILED', String(e.message).split('\n')[0]); }
    await Promise.race([ctx.close().catch(() => {}), sleep(5000)]);
  }
  await Promise.race([b.close(), sleep(5000)]); process.exit(0);
}
if (args[0] === '--gather') gather(args[1]).catch(e => { console.error(e); process.exit(1); });
else if (args[0] === '--pack') pack(args.slice(1).filter((x, i, L) => !/^--(out|with)$/.test(x) && !/^--(out|with)$/.test(L[i - 1] || '')), arg('--out', 'pipe_book.json'), arg('--with', ''));
else console.log(fs.readFileSync(__filename, 'utf8').split('\n').filter(l => /^\/\//.test(l)).join('\n'));
