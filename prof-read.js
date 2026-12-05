#!/usr/bin/env node
/* prof-read.js — reads a Chrome .cpuprofile (playtest_perf.js --profile=<file>) six ways. Repo dev tooling, not a game file.
   (2026-12-05, the steady 60 thread, piece 12: these were scratch scripts through pieces 7 to 12.)

     node prof-read.js incl    <file> <frames> [top N] [regex]   inclusive ms a frame by function. A function that calls itself
                                                                 (three's render inside a render, _projectObject) is counted
                                                                 once a sample, so the numbers stay true under recursion.
     node prof-read.js self    <file> <frames> <root fn> [N]     self ms a frame, only of the samples under <root fn>, by file
                                                                 and by function: where the time under a function really is.
     node prof-read.js runs    <file> <leaf fn>                  the unbroken runs of samples whose leaf is <leaf fn>: how long
                                                                 single calls took. A native call (writeBuffer, setPipeline)
                                                                 with runs of 20 ms and more was WAITING (the software GPU),
                                                                 not working: do not count it as the page's work.
     node prof-read.js callers <file> <fn prefix> [frames]       who calls it (nine frames up), with its inclusive ms.
     node prof-read.js win     <file> <t0 ms> <t1 ms> [N] [regex] self + inclusive ms of the samples inside a time window.
     node prof-read.js tasks   <file> <t0 ms> <t1 ms> [min ms]   the busy and idle runs inside a window, in order, each busy run
                                                                 with the functions it was made of: the timeline of a hitch
                                                                 (a fight's start: which frame did what).
     win / tasks count their window from the profile's START. A profile's FIRST sample carries a start offset (2 s and more
     in the probe's fight mode): `tasks <file> 0 99999 60` shows where the work begins; the probe's "+1274 ms" after a strike
     is that offset later (piece 14).

   <frames> = the frames the profile covers (the probe prints it: "FRAMES … : 311 in 30 s"); 1 = totals in ms.
   Names print as `function file:line`. Notes: PLAYTEST_NOTES.md "THE PERF PROBE". */
'use strict';
const fs = require('fs');
const [mode, file] = process.argv.slice(2);
if (!mode || !file || !/^(incl|self|runs|callers|win|tasks)$/.test(mode)) { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0].split('\n').slice(1).join('\n')); process.exit(mode ? 1 : 0); }
const p = JSON.parse(fs.readFileSync(file, 'utf8'));
const byId = new Map(); p.nodes.forEach(n => byId.set(n.id, n));
const dt = p.timeDeltas || [], self = new Map();
for (let i = 0; i < p.samples.length; i++) self.set(p.samples[i], (self.get(p.samples[i]) || 0) + (dt[i] || 0) / 1000);
const fileOf = (n) => String(n.callFrame.url || '').split('/').pop().split('?')[0];
const nm = (n) => (n.callFrame.functionName || '(anon)') + ' ' + fileOf(n) + ':' + (n.callFrame.lineNumber + 1);
const row = (ms, F, text) => console.log('  ' + (ms / F).toFixed(2).padStart(8) + '  ' + text);

if (mode === 'incl') {
    const F = +process.argv[4] || 1, N = +process.argv[5] || 80, RX = process.argv[6] ? new RegExp(process.argv[6]) : null, incl = new Map();
    (function walk(n, stack) {
        const k = nm(n), s = self.get(n.id) || 0, st = stack.indexOf(k) < 0 ? stack.concat(k) : stack;
        if (s) st.forEach(q => incl.set(q, (incl.get(q) || 0) + s));
        (n.children || []).forEach(c => walk(byId.get(c), st));
    })(p.nodes[0], []);
    [...incl.entries()].filter(e => !RX || RX.test(e[0])).sort((a, b) => b[1] - a[1]).slice(0, N).forEach(e => row(e[1], F, e[0]));
} else if (mode === 'self') {
    const F = +process.argv[4] || 1, R = process.argv[5] || '', N = +process.argv[6] || 50, ss = new Map(), ff = new Map(); let tot = 0;
    (function walk(n, inR) {
        const k = nm(n); inR = inR || k.startsWith(R + ' ');
        const s = self.get(n.id) || 0;
        if (inR && s) { tot += s; ss.set(k, (ss.get(k) || 0) + s); const f = fileOf(n) || '(native)'; ff.set(f, (ff.get(f) || 0) + s); }
        (n.children || []).forEach(c => walk(byId.get(c), inR));
    })(p.nodes[0], false);
    console.log('under ' + R + ': ' + (tot / F).toFixed(2) + ' ms a frame');
    console.log('BY FILE'); [...ff.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).forEach(e => row(e[1], F, e[0]));
    console.log('BY FUNCTION'); [...ss.entries()].sort((a, b) => b[1] - a[1]).slice(0, N).forEach(e => row(e[1], F, e[0]));
} else if (mode === 'runs') {
    const want = process.argv[4] || '', S = p.samples, runs = []; let cur = 0, tot = 0;
    for (let i = 0; i < S.length; i++) {
        const is = (byId.get(S[i]).callFrame.functionName || '(anon)') === want, d = (dt[i] || 0) / 1000;
        if (is) { cur += d; tot += d; } else if (cur > 0) { runs.push(cur); cur = 0; }
    }
    if (cur > 0) runs.push(cur);
    runs.sort((a, b) => b - a);
    const B = [0.5, 1, 2, 5, 10, 20, 50, Infinity], cnt = B.map(() => 0), sum = B.map(() => 0);
    runs.forEach(r => { for (let k = 0; k < B.length; k++) if (r < B[k]) { cnt[k]++; sum[k] += r; break; } });
    console.log(want + ': ' + tot.toFixed(0) + ' ms in ' + runs.length + ' runs; longest ' + runs.slice(0, 12).map(x => x.toFixed(1)).join(' '));
    B.forEach((x, k) => { if (cnt[k]) console.log('  ' + (x === Infinity ? '50 ms and over' : 'under ' + x + ' ms') + ': ' + cnt[k] + ' runs, ' + sum[k].toFixed(0) + ' ms'); });
} else if (mode === 'win') {
    const T0 = +process.argv[4] * 1000, T1 = +process.argv[5] * 1000, N = +process.argv[6] || 40, RX = process.argv[7] ? new RegExp(process.argv[7]) : null;
    p.nodes.forEach(n => (n.children || []).forEach(c => { byId.get(c).parent = n.id; }));
    const incl = new Map(), sf = new Map(); let t = 0, tot = 0;
    for (let i = 0; i < p.samples.length; i++) {
        const d = dt[i] || 0; t += d; if (t < T0 || t > T1) continue; tot += d;
        const seen = new Set(); let x = byId.get(p.samples[i]); sf.set(nm(x), (sf.get(nm(x)) || 0) + d);
        for (; x; x = byId.get(x.parent)) { const k = nm(x); if (seen.has(k)) continue; seen.add(k); incl.set(k, (incl.get(k) || 0) + d); }
    }
    console.log('window ' + process.argv[4] + '..' + process.argv[5] + ' ms: ' + (tot / 1000).toFixed(0) + ' ms sampled');
    console.log('SELF'); [...sf.entries()].sort((a, b) => b[1] - a[1]).slice(0, Math.min(N, 25)).forEach(e => row(e[1] / 1000, 1, e[0]));
    console.log('INCLUSIVE'); [...incl.entries()].filter(e => !RX || RX.test(e[0])).sort((a, b) => b[1] - a[1]).slice(0, N).forEach(e => row(e[1] / 1000, 1, e[0]));
} else if (mode === 'tasks') {
    const T0 = +process.argv[4] * 1000, T1 = +process.argv[5] * 1000, MIN = (+process.argv[6] || 20) * 1000, SKIP = /three\.webgpu\.js|three\.core\.js|^\(anon\) :\d|react/, runs = [];
    p.nodes.forEach(n => (n.children || []).forEach(c => { byId.get(c).parent = n.id; }));
    let t = 0, cur = null;
    for (let i = 0; i < p.samples.length; i++) {
        const d = dt[i] || 0; t += d; if (t < T0 || t > T1) continue;
        const chain = []; for (let x = byId.get(p.samples[i]); x; x = byId.get(x.parent)) chain.push(nm(x)); chain.reverse();
        const key = /^\(idle\)/.test(chain[1] || '(root)') ? 'idle' : 'busy';
        if (!cur || cur.key !== key) { cur = { key, at: t - d, ms: 0, incl: new Map() }; runs.push(cur); }
        cur.ms += d;
        const seen = new Set(); chain.forEach(k => { if (seen.has(k)) return; seen.add(k); cur.incl.set(k, (cur.incl.get(k) || 0) + d); });
    }
    const ms = (v) => (v / 1000).toFixed(0);
    runs.forEach(r => { if (r.ms < MIN) return;
        console.log('+' + ms(r.at - T0) + ' ms  ' + r.key + ' ' + ms(r.ms) + ' ms' + (r.key === 'idle' ? '' : '\n     ' + [...r.incl.entries()].filter(e => !SKIP.test(e[0]) && e[0] !== '(root) :0').sort((a, b) => b[1] - a[1]).slice(0, 34).map(e => ms(e[1]) + ' ' + e[0].replace(/ three-renderer\.js/, ' tr').replace(/ three-post\.js/, ' tp')).join(' · '))); });
} else {
    const R = process.argv[4] || '', F = +process.argv[5] || 1, tot = new Map(), g = new Map();
    p.nodes.forEach(n => (n.children || []).forEach(c => { byId.get(c).parent = n.id; }));
    const total = (n) => { if (tot.has(n.id)) return tot.get(n.id); let t = self.get(n.id) || 0; (n.children || []).forEach(c => { t += total(byId.get(c)); }); tot.set(n.id, t); return t; };
    p.nodes.forEach(n => {
        if (!nm(n).startsWith(R)) return;
        const st = []; for (let q = byId.get(n.parent); q && st.length < 9; q = byId.get(q.parent)) st.push(nm(q));
        const k = st.join(' < '); g.set(k, (g.get(k) || 0) + total(n));
    });
    [...g.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).forEach(e => row(e[1], F, R + ' < ' + e[0]));
}
