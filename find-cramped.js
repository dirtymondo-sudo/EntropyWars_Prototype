#!/usr/bin/env node
/* find-cramped.js — THE WALKWAY CHECK (2026-11-30, repo-only tooling; mondo, by the mall's canal doors: "this little walkway/sidewalk outside the mall is
   too thin to have a bench just randomly placed in the middle, this is the lazy and bad placement and layout we are trying to fix. Fix this and any other
   similar issues with the sidewalks"). It reads the FINISHED Disaster City room the way the walker walks it (data.js hqTerrainFeet) and lists every
   outdoor prop that stands in a walk's walking line, by the rule of docs/disaster-city/sidewalk-pass.js (THE CLEAR WALK, which the city bake runs):

     MID     off both edges of a walk under 9 m wide (not against the wall, not in the kerb band)
     PINCH   whichever side people pass on is under 1.5 m

       node find-cramped.js                 the city room, street furniture only (the pieces the pass moves): exit 1 when one is found
       node find-cramped.js --all           every outdoor prop, the reported kinds too (planters, wall things, a district's sets)
       node find-cramped.js --near x,z[,r]  only within r m (default 30) of a place (the F3 line's metres)
       node find-cramped.js --json <file>   the rows as JSON

   It moves nothing. A row the bake's pass could not place ("left") or one a later stage stood there (a district's `last` hook, the spread, the
   harbour) is fixed in the file that wrote it. The compile takes about two minutes. Notes: docs/notes/areas-complexes.md "DISASTER CITY, THE CLEAR WALK". */
'use strict';
const path = require('path'), vm = require('vm'), fs = require('fs');
const ARGS = process.argv.slice(2), flag = n => ARGS.includes(n), opt = (n, d) => { const i = ARGS.indexOf(n); return i >= 0 ? ARGS[i + 1] : d; };
const ROOM = 'site_prebuilt_downtown_streets';
const sb = require('./load-data.js').loadGameData({ quiet: true });
const room = vm.runInContext('DOOR_HQ.rooms.' + ROOM, sb), T = room.terrain, CAT = vm.runInContext('DOOR_HQ.catalogue', sb);
console.error('compiling the room (about two minutes) ...');
const info = sb.hqTerrainInfo(ROOM);
/* a road = within half its width of a street's line */
const segs = []; (T.gen.streets || []).forEach(s => { for (let i = 0; i + 1 < s.pts.length; i++) segs.push([s.pts[i], s.pts[i + 1], s.w / 2]); });
const road = (x, z) => { for (const s of segs) { const a = s[0], b = s[1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1; let t = ((x - a[0]) * dx + (z - a[1]) * dz) / l2; t = Math.max(0, Math.min(1, t)); if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) <= s[2]) return true; } return false; };
const R = require('./docs/disaster-city/sidewalk-pass.js')({ props: room.props, features: T.features, lamps: T.gen.lamps, busStops: T.busStops, signals: T.signals, CAT, C: 3.5, REPO: __dirname, fix: false, skip: require('./docs/disaster-city/coast-hills-polish.js').atBed,
    feet: (x, z) => { try { return sb.hqTerrainFeet(info, x, z, null); } catch (e) { return null; } }, wet: (x, z) => { try { return !!sb.hqTerrainFluidAt(info, x, z); } catch (e) { return false; } }, road });
let rows = R.report; const near = opt('--near', null);
if (near) { const q = near.split(',').map(Number), r = q[2] || 30; rows = rows.filter(w => Math.hypot(w.x - q[0], w.z - q[1]) <= r); }
if (!flag('--all')) rows = rows.filter(w => w.act === 'found');
if (opt('--json', null)) fs.writeFileSync(opt('--json'), JSON.stringify(rows, null, 1));
console.log('THE WALKWAY CHECK · ' + ROOM + ' · ' + R.tally.outdoor + ' outdoor props, ' + R.tally.judged + ' measured, ' + rows.length + ' listed');
rows.forEach(w => console.log('  ' + w.why.padEnd(5) + ' ' + w.key.padEnd(28) + ' x ' + String(w.x).padStart(9) + '  z ' + String(w.z).padStart(9) + '   walk ' + w.W.toFixed(1) + ' m across ' + w.across + ' (' + w.edges.join(' | ') + '), passes ' + w.clear.toFixed(1) + ' m, off its edge ' + w.hug.toFixed(1) + ' m' + (w.act === 'found' ? '' : '   [' + w.act + ']')));
process.exit(rows.some(w => w.act === 'found') ? 1 : 0);
