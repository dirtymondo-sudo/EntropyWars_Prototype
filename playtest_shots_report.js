// playtest_shots_report.js — THE SHOT CHECK's score and tables (2026-12-05). Repo-only dev tooling (see playtest_shots.js).
//   node playtest_shots_report.js <run.jsonl> [more.jsonl…]            the summary + the worst 40 casts
//   node playtest_shots_report.js --ab <old.jsonl,…> <new.jsonl,…>      old vs new, cast by cast (same key + map + spot)
//   --worst N · --md <file> (the table as Markdown) · --csv <file> · --flag HIT_UNSEEN (only casts with that flag)
// The score of a cast (0-100, 100 = every subject read):
//   the hit bodies seen (in the frame and not covered) from the hit through the next 0.8 s      40
//   the caster seen through the cast                                                           18
//   each hit body seen on the frame its number pops                                            12
//   the size of the body the hit is about (full marks from 28 % of the screen height, none at 10 %; cropped past 66 %;
//   a hit on 2 / 3 / 4+ bodies: full marks from 24 / 20 / 16 %)                                 12
//   that body in the middle band (its centre within 45 % of the half width)                     8
//   the lens (10): minus 3 a jump cut (two cuts 0.2-0.45 s apart), 1.5 a cut set again within 0.2 s (RECUT), 4 a crossing of
//   the caster -> target line, up to 6 for a lens that moves on its own (turns / slides that are not cuts).
// Not counted as a miss: a caster its own spell hides, a body gone from the board; a body that only got a word over it (no HP
// lost) weighs a third. EARLY_HIT = the rules dealt the damage as the cast was committed (a trap sprung under a body): that
// body is measured over the director's own hit beat.
// A line that still holds its samples (rows) is scored again when it is read, so a change here needs no new run.
'use strict';
const fs = require('fs');
const TS = 128;   // a square in world units (CONFIG.tileSize at the battle's scale; only used for "squares moved")

const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
const mean = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;

/* the spells that pick their own victim (data.js `autoTargetLowestHp`, read from the real data) */
let _ownAim = null;
function ownAim() {
  if (_ownAim) return _ownAim;
  _ownAim = new Set(['raceBloodFrenzy']);
  try { const vm = require('vm'), sb = require(require('path').join(__dirname, 'load-data.js')).loadGameData(); const L = vm.runInContext('SPELL_LIBRARY', sb); for (const sp of L) if (sp && sp.autoTargetLowestHp) _ownAim.add(sp.id); } catch (e) {}
  return _ownAim;
}
function score(rows, hits, spellId) {
  const out = { score: 0, flags: [] };
  if (!rows || !rows.length) { out.flags.push('NO_ROWS'); return out; }
  hits = hits || {};
  const live = rows.filter(r => r.shot);
  out.shotMs = live.length ? live[live.length - 1].t - live[0].t : 0;
  if (!live.length) { out.flags.push('NO_SHOT'); out.score = null; return out; }
  /* the last deep (ray) answer rides forward to the samples between */
  const lastVis = {};
  for (const r of rows) for (const s of r.s) { if (s.vis != null) lastVis[s.id] = { vis: s.vis, blk: s.blk }; else if (lastVis[s.id] && !s.gone && !s.behind) { s.vis = lastVis[s.id].vis; s.blk = lastVis[s.id].blk; s._carried = 1; } }
  const sub = (r, id) => r.s.find(s => s.id === id);
  const okHit = (s) => !!s && !s.gone && s.in >= 0.8 && (s.vis == null || s.vis >= 0.6);
  const casterId = (rows[0].s.find(s => s.r === 'c') || {}).id;
  /* the caster through the cast (the guard's own cast phase; with none, the first 500 ms of the shot) */
  let castRows = live.filter(r => r.ph === 'cast');
  if (!castRows.length) castRows = live.filter(r => r.t - live[0].t <= 500);
  /* (a caster its own spell hides, gone invisible / inside a prop / behind a first-person lens, is not a miss) */
  const cs = castRows.map(r => sub(r, casterId)).filter(s => s && !s.gone);
  out.castSeen = cs.length ? +(cs.filter(s => s.in >= 0.7 && (s.vis == null || s.vis >= 0.6)).length / cs.length).toFixed(2) : null;
  out.castH = cs.length ? med(cs.map(s => s.h || 0)) : null;
  /* the hit bodies */
  const ids = new Set();
  for (const r of rows) for (const s of r.s) if (s.r !== 'c') ids.add(s.id);
  const hitInfo = [];
  let firstHitT = Infinity;
  for (const id of ids) { if (hits[id] != null) firstHitT = Math.min(firstHitT, hits[id]); }
  let wSum = 0, seenSum = 0, impSum = 0, impW = 0, outSum = 0, blkSum = 0, unitBlk = 0, worldBlk = 0;
  let main = null;
  /* (a spell that picks its own victim, "strikes the enemy with the lowest HP", hurt another body than the one the cast
     was aimed at: the aimed-at body is no part of that cast) */
  const hurtIds = [...ids].filter(id => hits[id] != null);
  for (const id of ids) {
    let win;
    let th = hits[id];
    if (th == null && hurtIds.length && ownAim().has(spellId) && rows.some(r => { const s = sub(r, id); return s && s.r === 't'; })) continue;
    /* damage the rules deal the moment the cast is committed (a trap sprung under a body, an instant curse), its picture
       still to come: the body is measured over the director's own hit beat, the cast is flagged EARLY_HIT */
    if (th != null && th <= 150) { const r0 = rows.find(r => r.t >= th); if (r0 && r0.shot && r0.ph === 'cast' && live.some(r => r.ph === 'hit' && sub(r, id))) { th = null; out.early = true; } }
    if (th != null) win = rows.filter(r => r.t >= th - 100 && r.t <= th + 800);
    else win = live.filter(r => r.ph === 'hit' && sub(r, id));
    /* (a body gone from the board, killed and cleared or swallowed, has nothing left to show) */
    const ss = win.map(r => sub(r, id)).filter(s => s && !s.gone);
    if (!ss.length) continue;
    /* (a body that only got a word over it, a resist, a buff's name, and lost no HP weighs a third of a hurt one) */
    const role = ss[0].r, w = (role === 't' || (main == null && hits[id] != null && hits[id] === firstHitT)) ? 2 : hits[id] == null ? 0.35 : 1;
    const seen = ss.filter(okHit).length / ss.length;
    const o = { id, role, w, th: th == null ? null : th, seen: +seen.toFixed(2), out: +(ss.filter(s => s.gone || s.in < 0.8).length / ss.length).toFixed(2),
      blocked: +(ss.filter(s => !s.gone && s.in >= 0.8 && s.vis != null && s.vis < 0.6).length / ss.length).toFixed(2), h: med(ss.map(s => s.h || 0)), cx: med(ss.map(s => Math.abs(s.cx || 0))) };
    for (const s of ss) if (s.blk && !s._carried) { worldBlk += s.blk[0]; unitBlk += s.blk[1]; }
    if (th != null && !(sub(rows.reduce((b, r) => (Math.abs(r.t - th - 60) < Math.abs(b.t - th - 60) ? r : b), rows[0]), id) || {}).gone) { const at = rows.reduce((b, r) => (Math.abs(r.t - th - 60) < Math.abs(b.t - th - 60) ? r : b), rows[0]); const s = sub(at, id); o.impact = okHit(s) ? 1 : 0; impSum += o.impact * w; impW += w; }
    wSum += w; seenSum += seen * w; outSum += o.out * w; blkSum += o.blocked * w;
    hitInfo.push(o);
    if (w === 2 && !main) main = o;
  }
  if (!main && hitInfo.length) main = hitInfo[0];
  out.nHit = hitInfo.length;
  out.hitSeen = wSum ? +(seenSum / wSum).toFixed(2) : null;
  out.hitOut = wSum ? +(outSum / wSum).toFixed(2) : null;
  out.hitBlocked = wSum ? +(blkSum / wSum).toFixed(2) : null;
  out.impactSeen = impW ? +(impSum / impW).toFixed(2) : null;
  out.mainH = main ? main.h : null; out.mainCx = main ? main.cx : null;
  out.blk = [worldBlk, unitBlk];
  /* the pile (12-27, THE SPREAD): over the hit's 0.8 s, how much the hurt bodies share columns of the screen (0 none, 1 all in one); not scored */
  { const hr = rows.filter(r => firstHitT < Infinity && r.t >= firstHitT && r.t <= firstHitT + 800), v = [];
    for (const r of hr) { const bs = r.s.filter(s => hits[s.id] != null && s.r !== 'c' && s.box); let sum = 0, n = 0;
      for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = bs[i].box, b = bs[j].box; n++; sum += Math.max(0, 1 - Math.abs(a[0] + a[1] - b[0] - b[1]) / 2 / Math.max(0.26, (a[1] - a[0] + b[1] - b[0]) / 2)); }
      if (n) v.push(sum / n); }
    out.pile = v.length ? +mean(v).toFixed(2) : null; }
  /* the lens: cuts, jump cuts, moves that are not cuts, line crossings */
  let cuts = [], turn = 0, move = 0, flips = 0, lastSide = null;
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i];
    if (!a.shot && !b.shot) continue;
    /* (the gaze is stored to four places: the angle is taken between the two as unit vectors, or two equal ones read 0.8 degrees) */
    const dot = Math.max(-1, Math.min(1, (a.f[0] * b.f[0] + a.f[1] * b.f[1] + a.f[2] * b.f[2]) / (Math.hypot(a.f[0], a.f[1], a.f[2]) * Math.hypot(b.f[0], b.f[1], b.f[2]) || 1)));
    const ang = (a.f[0] === b.f[0] && a.f[1] === b.f[1] && a.f[2] === b.f[2]) ? 0 : Math.acos(dot) * 57.2958, mv = Math.hypot(b.e[0] - a.e[0], b.e[1] - a.e[1], b.e[2] - a.e[2]) / TS;
    const dt = Math.max(1, b.t - a.t) / 33.3;
    const isCut = ang / dt >= 7 || mv / dt >= 0.9;
    if (isCut) { if (a.shot && b.shot) cuts.push(b.t); }
    else if (a.shot && b.shot) { turn += ang; move += mv; }
    if (b.shot && b.side) { if (lastSide != null && b.side !== lastSide) flips++; lastSide = b.side; }
  }
  out.cuts = cuts.length;
  /* (a cut set again within 200 ms, the hit's bodies coming in a few frames after it, is counted on its own: RECUT) */
  out.jumpCuts = 0; out.recuts = 0; for (let i = 1; i < cuts.length; i++) { const g = cuts[i] - cuts[i - 1]; if (g < 200) out.recuts++; else if (g < 450) out.jumpCuts++; }
  out.turn = Math.round(turn); out.move = +move.toFixed(1); out.flips = flips;
  /* a spell aimed at bare ground with no body hit: the square it was aimed at, in the frame over the shot's second half */
  let tileSeen = null;
  if (!hitInfo.length) { const pr = live.filter(r => r.p && r.t - live[0].t >= out.shotMs * 0.4); if (pr.length) tileSeen = +(pr.filter(r => r.p[2]).length / pr.length).toFixed(2); }
  out.tileSeen = tileSeen;
  /* the score */
  let sc = 100;
  const hs = out.hitSeen == null ? (tileSeen == null ? 1 : tileSeen) : out.hitSeen, cst = out.castSeen == null ? 1 : out.castSeen, im = out.impactSeen == null ? hs : out.impactSeen;
  sc -= 40 * (1 - hs) + 18 * (1 - cst) + 12 * (1 - im);
  /* the size of the body the hit is about (a caster-only cast: the caster's): full marks from 28 % of the screen height, none at 10 % */
  const isHit = out.mainH != null, mh = isHit ? out.mainH : out.castH;
  let sizeLoss = 0;
  if (mh != null) {
    /* (a hit on several bodies reads smaller: three bodies at 20 % each is a full frame) */
    const g = !isHit ? 1 : out.nHit >= 4 ? 0.57 : out.nHit === 3 ? 0.71 : out.nHit === 2 ? 0.86 : 1;
    out.sizeK = g;
    const full = (isHit ? 0.28 : 0.35) * g, crop = isHit ? 0.66 : 1.15;
    if (mh < full) sizeLoss = Math.min(12, (full - mh) / (full - 0.10 * g) * 12); else if (mh > crop) sizeLoss = Math.min(8, (mh - crop) * 30);
  }
  sc -= sizeLoss;
  /* its place: off the middle band */
  let placeLoss = 0;
  if (out.mainCx != null && out.mainCx > 0.45) placeLoss = Math.min(8, (out.mainCx - 0.45) / 0.4 * 8);
  sc -= placeLoss;
  sc -= Math.min(10, 3 * out.jumpCuts + 1.5 * out.recuts + 4 * Math.min(2, out.flips) + Math.min(6, Math.max(0, (turn - 20) / 15) + Math.max(0, (move - 2) / 1.5)));
  out.score = Math.max(0, Math.round(sc));
  if (out.hitSeen != null && out.hitSeen < 0.5) out.flags.push('HIT_UNSEEN'); else if (out.hitSeen != null && out.hitSeen < 0.85) out.flags.push('HIT_PART');
  if (out.hitBlocked != null && out.hitBlocked >= 0.25) out.flags.push('BLOCKED');
  if (out.hitOut != null && out.hitOut >= 0.25) out.flags.push('OUT_OF_FRAME');
  if (out.impactSeen != null && out.impactSeen < 0.99) out.flags.push('IMPACT_MISSED');
  if (tileSeen != null && tileSeen < 0.7) out.flags.push('AIM_UNSEEN');
  if (out.castSeen != null && out.castSeen < 0.5) out.flags.push('CAST_UNSEEN'); else if (out.castSeen != null && out.castSeen < 0.85) out.flags.push('CAST_PART');
  if (mh != null && mh < (isHit ? 0.12 * out.sizeK : 0.15)) out.flags.push('TINY'); else if (mh != null && mh < (isHit ? 0.2 * out.sizeK : 0.25)) out.flags.push('SMALL');
  if (out.early) out.flags.push('EARLY_HIT');
  if (mh != null && mh > (isHit ? 0.66 : 1.15)) out.flags.push('CROPPED');
  if (out.mainCx != null && out.mainCx > 0.62) out.flags.push('EDGE');
  if (out.jumpCuts) out.flags.push('JUMPCUT');
  if (out.recuts) out.flags.push('RECUT');
  if (out.flips) out.flags.push('LINE_CROSS');
  if (turn > 35 || move > 3.5) out.flags.push('LENS_MOVES');
  out.hit = hitInfo;
  return out;
}
module.exports = { score };
if (require.main !== module) return;

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const WORST = +(opt('--worst') || 40), MD = opt('--md'), CSV = opt('--csv'), FLAG = opt('--flag');
const AB = args.indexOf('--ab') >= 0; if (AB) args.splice(args.indexOf('--ab'), 1);
const read = (list) => { const out = []; for (const f of list.split(',')) { if (!fs.existsSync(f)) { console.log('missing ' + f); continue; } for (const l of fs.readFileSync(f, 'utf8').split('\n')) { if (!l.trim()) continue; try { const j = JSON.parse(l); if (j && j.rows) { Object.assign(j, score(j.rows, j.hits, j.id)); delete j.rows; } if (j && j.key && !j.skip && j.score != null) out.push(j); } catch (e) {} } }
  /* (a cast a run holds twice, the page died after the old take and the pair was cast again: the last one counts) */
  const last = new Map(); for (const j of out) last.set(j.key + '|' + (j.map || '') + '|' + (j.spot || ''), j); return [...last.values()]; };
const summary = (rows, label) => {
  const n = rows.length; if (!n) { console.log(label + ': no casts'); return; }
  const cnt = {}; for (const r of rows) for (const f of (r.flags || [])) cnt[f] = (cnt[f] || 0) + 1;
  const withHit = rows.filter(r => r.hitSeen != null);
  console.log(label + ': ' + n + ' casts, mean score ' + mean(rows.map(r => r.score)).toFixed(1) + ', median ' + med(rows.map(r => r.score)) + ', clean (no flag) ' + rows.filter(r => !(r.flags || []).length).length + ' (' + Math.round(100 * rows.filter(r => !(r.flags || []).length).length / n) + ' %)');
  console.log('  hit seen ' + (100 * mean(withHit.map(r => r.hitSeen))).toFixed(1) + ' % of the hit frames (' + withHit.length + ' casts with a hit body) · caster seen ' + (100 * mean(rows.filter(r => r.castSeen != null).map(r => r.castSeen))).toFixed(1) + ' % · impact seen ' + (100 * mean(rows.filter(r => r.impactSeen != null).map(r => r.impactSeen))).toFixed(1) + ' % · main body ' + (100 * med(rows.filter(r => r.mainH != null).map(r => r.mainH))).toFixed(0) + ' % of the screen height (median)');
  console.log('  cuts a cast ' + mean(rows.map(r => r.cuts)).toFixed(2) + ' · lens turn off the cuts ' + mean(rows.map(r => r.turn)).toFixed(1) + ' deg a cast · slide ' + mean(rows.map(r => r.move)).toFixed(2) + ' squares a cast');
  console.log('  flags: ' + Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).map(k => k + ' ' + cnt[k]).join(' · '));
};
const fmt = (r) => String(r.score).padStart(3) + '  ' + (r.race + ':' + r.id).padEnd(40) + ' ' + String(r.name || '').slice(0, 24).padEnd(24) + ' ' + (r.room ? r.room.replace(/^site_prebuilt_/, '') : (r.map || '').replace(/^prebuilt_|_delta$/g, '') + (r.board ? ' ' + r.board : '')).slice(0, 12).padEnd(12) + ' hit ' + (r.hitSeen == null ? ' - ' : String(Math.round(r.hitSeen * 100)).padStart(3)) + ' cast ' + (r.castSeen == null ? ' - ' : String(Math.round(r.castSeen * 100)).padStart(3)) + ' h ' + (r.mainH == null ? ' - ' : String(Math.round(r.mainH * 100)).padStart(3)) + ' cuts ' + r.cuts + ' ' + (r.flags || []).join(' ');
if (!AB) {
  let rows = read(args.join(','));
  if (FLAG) rows = rows.filter(r => (r.flags || []).includes(FLAG));
  summary(rows, 'run');
  rows.sort((a, b) => a.score - b.score);
  console.log('\nthe worst ' + Math.min(WORST, rows.length) + ':');
  for (const r of rows.slice(0, WORST)) console.log(fmt(r));
  if (CSV) fs.writeFileSync(CSV, 'score,race,spell,name,map,spot,hitSeen,castSeen,impactSeen,mainH,cuts,jumpCuts,turn,move,flips,flags\n' + rows.map(r => [r.score, r.race, r.id, JSON.stringify(r.name || ''), r.map, r.spot, r.hitSeen, r.castSeen, r.impactSeen, r.mainH, r.cuts, r.jumpCuts, r.turn, r.move, r.flips, (r.flags || []).join(' ')].join(',')).join('\n') + '\n');
} else {
  const A = read(args[0]), B = read(args[1]);
  const k = (r) => r.key + '|' + r.map + '|' + r.spot;
  const mb = new Map(B.map(r => [k(r), r]));
  const pairs = A.filter(r => mb.has(k(r))).map(r => [r, mb.get(k(r))]);
  summary(pairs.map(p => p[0]), 'OLD'); summary(pairs.map(p => p[1]), 'NEW');
  const better = pairs.filter(p => p[1].score > p[0].score + 2).length, worse = pairs.filter(p => p[1].score < p[0].score - 2).length;
  console.log('\n' + pairs.length + ' casts in both: ' + better + ' better, ' + worse + ' worse, ' + (pairs.length - better - worse) + ' the same (within 2 points)');
  pairs.sort((a, b) => (a[1].score - a[0].score) - (b[1].score - b[0].score));
  console.log('\nworse with NEW (the first ' + Math.min(WORST, worse) + '):');
  for (const p of pairs.slice(0, Math.min(WORST, worse))) console.log(String(p[0].score).padStart(3) + ' -> ' + fmt(p[1]));
  console.log('\nstill the worst with NEW:');
  for (const p of pairs.slice().sort((a, b) => a[1].score - b[1].score).slice(0, WORST)) console.log(String(p[0].score).padStart(3) + ' -> ' + fmt(p[1]));
  console.log('\nthe most improved:');
  for (const p of pairs.slice().reverse().slice(0, WORST)) console.log(String(p[0].score).padStart(3) + ' -> ' + fmt(p[1]));
  if (MD) {
    const L = ['| Spell | Race | Board | Old | New | Old flags | New flags |', '|---|---|---|---|---|---|---|'];
    for (const p of pairs.slice().sort((a, b) => a[0].score - b[0].score)) L.push('| ' + (p[0].name || p[0].id) + ' | ' + p[0].race + ' | ' + (p[0].map || '').replace(/^prebuilt_|_delta$/g, '') + ' | ' + p[0].score + ' | ' + p[1].score + ' | ' + (p[0].flags || []).join(' ') + ' | ' + (p[1].flags || []).join(' ') + ' |');
    fs.writeFileSync(MD, L.join('\n') + '\n');
  }
}
