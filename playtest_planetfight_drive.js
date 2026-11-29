// playtest_planetfight_drive.js — THE PLANET FIGHT'S DRIVER (2026-11-29). Not a probe of its own: a readout file for
// playtest_planetfight.js (EW_PROBE_EVAL=playtest_planetfight_drive.js). Its first run installs window.__pl in the page; the steps
// file then plays Player 1 with it:  __pl.go(n) = n turns walking one great circle round the planet (the best forward move square),
// __pl.hold(n) = n turns standing (a basic attack when a foe is in reach), __pl.meet(n) = close in and hit until two hits landed,
// __pl.info() = where everybody stands (square, net face, degrees walked, the frame's basis). It also keeps the CPU's top pick of
// each turn (EW_AI_DEBUG). A lap of the Moon with a fight at both ends:
//   EW_PROBE_EVAL=playtest_planetfight_drive.js node playtest_planetfight.js site_prebuilt_moon_plots --at=750,147 --tgt=-7,0 \
//     --race=grey --flags=EW_PL_LOG --steps=<steps.json>     steps = [{ "name": "a1", "eval": "window.__pl.go(3)", "ms": 1500 }, …]
// Notes: docs/notes/areas-complexes.md "THE WHOLE PLANET IS THE BOARD".
(function () {
  if (window.__pl) return window.__pl.info();
  var S = function () { return GAME.state; };
  var rec = function () { var r = window._ewEncounterRoom(); return r && r.field && r.field.board; };
  var dirOf = function (x, y) { var b = rec(), P = b.round; return hqRoundFrameDir(P, b.x0 + (x + 0.5) * b.C, b.z0 + (y + 0.5) * b.C); };
  var dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; };
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var me = function () { return S().units.filter(function (u) { return u.player === 1 && !u.dead; })[0]; };
  var quiet = function () { var s = S(); return !s._walkAnimActive && !s._actionExecuting && !s.aiThinking; };
  var u0 = me(), d0 = dirOf(u0.x, u0.y), dE = dirOf(u0.x + (window.__plDX || 1), u0.y + (window.__plDY || 0));
  var k = dot(dE, d0), e = [dE[0] - d0[0] * k, dE[1] - d0[1] * k, dE[2] - d0[2] * k], el = Math.hypot(e[0], e[1], e[2]); e = [e[0] / el, e[1] / el, e[2] / el];
  var A = [d0[1] * e[2] - d0[2] * e[1], d0[2] * e[0] - d0[0] * e[2], d0[0] * e[1] - d0[1] * e[0]];
  var phi = function (d) { return Math.atan2(dot(d, e), dot(d, d0)); };
  var total = 0, last = 0, log = [];
  window.EW_AI_DEBUG = 1; window.__ai = [];
  var cl0 = console.log; console.log = function () { try { if (typeof arguments[0] === 'string' && arguments[0].indexOf('[AI]') === 0 && arguments[1]) { var fo = S().units.filter(function (q) { return q.player === 2 && !q.dead; })[0], mu = me(); window.__ai.push({ foe: fo && [fo.x, fo.y], me: mu && [mu.x, mu.y], c: arguments[1] }); } } catch (e) {} return cl0.apply(console, arguments); };
  window.__pl = {
    dirOf: dirOf, phi: phi, log: log,
    info: function () { var u = me(), s = S(); return { u: u ? (u.x + ',' + u.y + ' hp' + u.hp + ' ap' + u.ap) : null, face: u ? planetFaceAt(u.x, u.y) : null, deg: Math.round(total * 180 / Math.PI), basis: s._planet ? hqRoundBasisKey(s._planet.basis) : null, ver: s._planet && s._planet.ver, round: s.round, active: s._blitzActiveUnitId, foes: s.units.filter(function (q) { return q.player === 2 && !q.dead; }).map(function (q) { return q.x + ',' + q.y + ' hp' + q.hp + ' face ' + planetFaceAt(q.x, q.y); }), winner: s.winner, ai: (window.__ai || []).splice(0, 99).slice(-1).map(function (q) { return q.c && q.c[0] && (q.c[0].type + ' ' + (q.c[0].intent || q.c[0].spell || '')); }), cam: [+GAME._camera.x.toFixed(1), +GAME._camera.y.toFixed(1), Math.round(GAME._camera.yaw)] }; },
    waitMine: async function (ms) { var t0 = Date.now(); while (Date.now() - t0 < (ms || 90000)) { var s = S(), u = me(); if (s.winner != null || !u) return false; if (s._blitzActiveUnitId === u.id && quiet() && u.ap > 0) return true; await sleep(250); } return false; },
    move: async function () {
      var u = me(); if (!u) return 'no unit';
      var tiles = GAME.getMoveTiles(u) || [], best = null, bs = -1e9, d1 = dirOf(u.x, u.y), p1 = phi(d1);
      for (var i = 0; i < tiles.length; i++) { var t = tiles[i], d = dirOf(t.x, t.y), dp = phi(d) - p1; dp = ((dp + Math.PI * 3) % (Math.PI * 2)) - Math.PI; var sc = dp - Math.abs(dot(d, A)) * 0.6; if (sc > bs) { bs = sc; best = t; best._dp = dp; } }
      if (!best || best._dp <= 0.001) return 'no forward tile of ' + tiles.length;
      var ok = (window.doMove || GAME.doMove)(u, best.x, best.y, best.z);
      var t0 = Date.now(); await sleep(300); while (Date.now() - t0 < 20000 && !quiet()) await sleep(150);
      await sleep(500);   // the settle tick lays the frame round a new face
      total += best._dp;
      return (ok === false ? 'REFUSED ' : '') + 'to ' + best.x + ',' + best.y + ' +' + (best._dp * 180 / Math.PI).toFixed(1) + ' of ' + tiles.length;
    },
    endTurn: async function () { var u = me(); if (!u) return; u.ap = 0; window.endUnitIfDone(u); await sleep(400); },
    atk: async function () {
      var u = me(); if (!u) return 'no unit';
      var tiles = GAME.getAttackTiles(u) || [], foes = S().units.filter(function (q) { return q.player === 2 && !q.dead; }), hit = null, f = null;
      for (var i = 0; i < tiles.length && !hit; i++) for (var j = 0; j < foes.length; j++) if (foes[j].x === tiles[i].x && foes[j].y === tiles[i].y) { hit = tiles[i]; f = foes[j]; break; }
      if (!hit) return 'no foe in ' + tiles.length + ' attack tiles';
      var hp0 = f.hp, fa = planetFaceAt(u.x, u.y), fb = planetFaceAt(f.x, f.y);
      (window.doAttack || GAME.doAttack)(u, hit.x, hit.y, hit.z);
      var t0 = Date.now(); await sleep(600); while (Date.now() - t0 < 25000 && !quiet()) await sleep(150);
      return 'HIT from ' + u.x + ',' + u.y + ' (face ' + fa + ') at ' + hit.x + ',' + hit.y + ' (face ' + fb + ') hp ' + hp0 + ' -> ' + f.hp;
    },
    hold: async function (rounds) {
      var out = [];
      for (var r = 0; r < rounds; r++) {
        if (!(await window.__pl.waitMine())) { out.push('not my turn'); break; }
        var u = me(), a = await window.__pl.atk(); out.push('hp' + u.hp + ' ' + a);
        if (S().winner != null) break;
        if (S()._blitzActiveUnitId === (me() || {}).id) await window.__pl.endTurn();
      }
      await window.__pl.waitMine(60000);
      out.push(window.__pl.info()); return out;
    },
    close: async function () {
      var u = me(), foes = S().units.filter(function (q) { return q.player === 2 && !q.dead; }); if (!u || !foes.length) return null;
      var f = foes[0], tiles = GAME.getMoveTiles(u) || [], best = null, bd = Math.abs(u.x - f.x) + Math.abs(u.y - f.y);
      for (var i = 0; i < tiles.length; i++) { var t = tiles[i], d = Math.abs(t.x - f.x) + Math.abs(t.y - f.y); if (d >= 1 && d < bd) { bd = d; best = t; } }
      if (!best) return null;
      var fa = planetFaceAt(u.x, u.y);
      (window.doMove || GAME.doMove)(u, best.x, best.y, best.z);
      var t0 = Date.now(); await sleep(300); while (Date.now() - t0 < 20000 && !quiet()) await sleep(150);
      await sleep(500); u = me();
      return 'closed in to ' + u.x + ',' + u.y + ' (face ' + fa + ' -> ' + planetFaceAt(u.x, u.y) + ')';
    },
    meet: async function (maxRounds) {
      var out = [], hits = 0;
      for (var r = 0; r < maxRounds; r++) {
        if (!(await window.__pl.waitMine())) { out.push('not my turn'); break; }
        var u = me(), a = await window.__pl.atk();
        if (a.indexOf('HIT') !== 0 && S()._blitzActiveUnitId === u.id) { var c = await window.__pl.close(); if (c) { out.push(c); a = await window.__pl.atk(); } }
        if (a.indexOf('HIT') === 0) { hits++; out.push('r' + S().round + ' hp' + u.hp + ' ' + a); }
        if (S().winner != null) break;
        if (S()._blitzActiveUnitId === (me() || {}).id) await window.__pl.endTurn();
        if (hits >= 2) break;
      }
      await window.__pl.waitMine(60000);
      out.push(window.__pl.info()); return out;
    },
    go: async function (rounds) {
      var out = [];
      for (var r = 0; r < rounds; r++) {
        if (!(await window.__pl.waitMine())) { out.push('not my turn: ' + JSON.stringify(window.__pl.info())); break; }
        out.push(await window.__pl.move());
        if (S()._blitzActiveUnitId === (me() || {}).id) await window.__pl.endTurn();
      }
      await window.__pl.waitMine(60000);
      out.push(window.__pl.info()); return out;
    }
  };
  return window.__pl.info();
})()
