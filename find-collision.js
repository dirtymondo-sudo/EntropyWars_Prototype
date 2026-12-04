#!/usr/bin/env node
/* THE COLLISION AUDIT (2026-12-04, mondo: "Why are the hitboxes and collision just so off and wonky ... Fix the collision of all
   objects everywhere in the game").

     node find-collision.js <room id> [<room id> …] [--spots 4] [--r 30] [--step 0.5] [--at x,z[;x,z…]] [--onlyglb <regex>] [--before]

   Opens each room in the probe browser (probe-fast.js, through playtest_city.js), stands the walker at a few spots and runs
   three-renderer.js `ThreeRenderer.hq.dev.audit` there: a grid of falling rays reads what is DRAWN (the top surface at every half
   metre of a 60 m square), and the walker's own rules are asked the same spots. It prints every place the two disagree, by what was
   drawn there:

     hole    a drawn top the body falls through (a roof, a deck, a kerb): the landing is over 0.3 m under it
             (hole-steep: the same on a face steeper than 44 degrees, a cliff's side: nobody stands there)
     noair   the air over a drawn top is refused (the jump onto it stops dead), with nothing drawn beside it to refuse it
     ghost   a landing with nothing drawn at it (the body stands on air)
     thru    a drawn mass a body's height tall the walker walks through
     wall    open ground refused with nothing drawn within a body's reach (an unseen wall), and by what
     shut    (with THE SOLID LOOK) ground the room's rules allowed that a building's collider now refuses, nothing drawn near
     rise    a floor a building's collider raised over 0.3 m

   Spots: the room's spawn + the squares where most of its architecture stands (or --at). The whole of Disaster City with every model
   runs the cloud browser out of memory: give it --onlyglb zzzz (no models; a prop then shows as `wall | blocker:<key>`, which is the
   probe's doing, not the game's). --before also audits with the building colliders off (the room as it was).
   Made for rooms under the sky. A room with floors over floors or a cave's roof (the D.U.M.B., a stacked building) reads its top
   floor only, and its numbers want a look by hand. A thing whose model the probe did not load (a parapet, a statue) shows as a
   `ghost` or a `noair` over nothing.
   No test, no CI: a probe a thread runs after it changes how a room is walked. Notes: docs/notes/models-assets.md "THE SOLID LOOK". */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const args = process.argv.slice(2), rooms = [], opt = { spots: 4, r: 30, step: 0.5 };
for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--spots') opt.spots = +args[++i]; else if (a === '--r') opt.r = +args[++i]; else if (a === '--step') opt.step = +args[++i];
    else if (a === '--at') opt.at = args[++i].split(';').map(s => s.split(',').map(Number)); else if (a === '--onlyglb') opt.glb = args[++i];
    else if (a === '--before') opt.before = true; else if (a === '--timeout') opt.timeout = +args[++i];
    else rooms.push(a);
}
if (!rooms.length) { console.log('usage: node find-collision.js <room id> [<room id> …] [--spots 4] [--r 30] [--step 0.5] [--at x,z;x,z] [--onlyglb <regex>] [--before]'); process.exit(1); }
const S = require('./load-data.js').loadGameData();
const OUT = path.join(__dirname, 'shots', 'city');
function spotsOf(id) {
    if (opt.at) return opt.at.map(p => ({ x: p[0], z: p[1], why: 'asked' }));
    const room = S.DOOR_HQ.rooms[id], out = [], F = (room.terrain && room.terrain.features) || [], cell = 2 * opt.r, B = new Map();
    if (room.spawn && isFinite(room.spawn.x)) out.push({ x: +room.spawn.x, z: +room.spawn.z, why: 'spawn' });
    F.forEach(f => {
        if (f.k !== 'arch' || !f.parts || f.solid === false) return;
        const c = Math.cos((f.rot || 0) * Math.PI / 180), s = Math.sin((f.rot || 0) * Math.PI / 180);
        f.parts.forEach(p => { if (!p.p || p.kind === 'over') return; const x = f.x + p.p[0] * c - p.p[2] * s, z = f.z + p.p[0] * s + p.p[2] * c, k = Math.floor(x / cell) + ',' + Math.floor(z / cell); let b = B.get(k); if (!b) B.set(k, b = { n: 0, x: 0, z: 0 }); b.n += (p.s === 'roof' || p.s === 'dome') ? 6 : 1; b.x += x; b.z += z; b.c = (b.c || 0) + 1; });
    });
    [...B.values()].sort((a, b) => b.n - a.n).forEach(b => { const x = b.x / b.c, z = b.z / b.c; if (out.length < opt.spots && !out.some(o => Math.hypot(o.x - x, o.z - z) < opt.r * 1.2)) out.push({ x: +x.toFixed(1), z: +z.toFixed(1), why: 'architecture ' + b.n }); });
    return out;
}
let bad = 0;
for (const id of rooms) {
    if (!S.DOOR_HQ.rooms[id]) { console.log('no room ' + id); continue; }
    const spots = spotsOf(id), views = spots.map((p, i) => ({ name: 'au' + i, x: p.x, z: p.z, ground: true, y: 0, face: 0, pitch: -0.5, dist: 9, fp: false, noshot: true,
        dump: 'new Promise(function(r){var t0=performance.now();var t=setInterval(function(){var D=ThreeRenderer.hq.dev,st=D.mcStat();if(!st.jobs||performance.now()-t0>150000){clearInterval(t);' +
              'var o={stat:st,wait:Math.round(performance.now()-t0)};' + (opt.before ? 'o.before=D.audit({r:' + opt.r + ',step:' + opt.step + ',noLook:true});' : '') + 'o.after=D.audit({r:' + opt.r + ',step:' + opt.step + ',diff:true});r(o);}},700);})' }));
    console.log('\n══ ' + id + ' · ' + spots.length + ' spots: ' + spots.map(p => '(' + p.x + ', ' + p.z + ') ' + p.why).join(' · '));
    const a = ['playtest_city.js', id, JSON.stringify(views), '--flags=EW_HQ_NO_SURVEY,EW_HQ_NO_ENCOUNTER']; if (opt.glb) a.push('--onlyglb=' + opt.glb);
    const r = cp.spawnSync(process.execPath, a, { cwd: __dirname, encoding: 'utf8', timeout: (opt.timeout || 1500) * 1000, killSignal: 'SIGKILL', maxBuffer: 64 << 20, env: Object.assign({ EW_PROBE_TRIES: '2' }, process.env) });
    const log = (r.stdout || '') + (r.stderr || '');
    if (!/DUMP /.test(log)) { console.log('  THE PROBE DID NOT ANSWER: ' + log.split('\n').filter(l => /ready|closed|Error|STALE|MISMATCH/.test(l)).slice(-3).join(' | ')); bad++; continue; }
    const tot = {};
    spots.forEach((p, i) => {
        let d = null; try { d = JSON.parse(fs.readFileSync(path.join(OUT, id + '_au' + i + '.json'), 'utf8')); } catch (e) {}
        if (!d || !d.after) { console.log('  (' + p.x + ', ' + p.z + '): no answer ' + (typeof d === 'string' ? d : '')); return; }
        const A = d.after, line = ['  (' + p.x + ', ' + p.z + '): ' + A.ok + ' of ' + A.samples + ' spots agree' + (A.steep ? ', ' + A.steep + ' steep' : '') + (A.closed ? ', ' + A.closed + ' inside drawn mass' : '') + (A.beside ? ', ' + A.beside + ' beside a wall' : '') + ' · colliders ' + (d.stat.lookSt ? d.stat.lookSt[2] : 0) + ' of ' + d.stat.looks + ' rows, ' + (d.stat.lookBytes / 1048576).toFixed(1) + ' MB'];
        if (d.before) line.push('     before: ' + d.before.ok + ' of ' + d.before.samples + ' agreed');
        Object.keys(A.groups).sort((x, y) => A.groups[y].n - A.groups[x].n).forEach(k => { const g = A.groups[k]; line.push('     ' + String(g.n).padStart(5) + '  ' + k + (g.max ? '  (up to ' + g.max + ' m)' : '') + '  e.g. ' + g.at.map(q => '(' + q[0] + ', ' + q[2] + ' y ' + q[1] + ')').join(' ')); const t = tot[k] || (tot[k] = { n: 0, max: 0 }); t.n += g.n; if (g.max > t.max) t.max = g.max; });
        console.log(line.join('\n'));
    });
    const ks = Object.keys(tot).sort((x, y) => tot[y].n - tot[x].n);
    if (ks.length) console.log('  ── the room: ' + ks.map(k => tot[k].n + ' ' + k).join(' · '));
}
process.exit(bad ? 1 : 0);
