---
name: pushed-buildings-20261130
description: Disaster City buried building (PR #2783) + shop doors buried behind plot steps (PR #2792), both live 11-30; spread.js straddlers take their ground; find-step-doors.js
metadata:
  type: project
  modified: 2026-11-30T04:45:55.239Z
---
(thread in the owner project). LIVE PR #2783 (data.js 09f6f64d, token 20261130-grounded-03-cors).
- Cause: THE SPREAD's straddler push (spread.js section 0) moved a back-lot building onto one side of a cut but kept its old floor height: dc:inM10 in a 3.5 m pit, the new road's lattice hung down to it (the "dipping sidewalk"). Same in dc:in93, dc:inM0, dc:inM1.
- Fix: after the push the footprint takes the ground before its door (or its other three sides when the door faces the new road); in67 left (a side already at its floor). Rows with its id + own `y` go up too.
- Scan idea (not a tool): each texbuilding's footprint height vs the squares round it in `slope.cells`. Still lists OLDER district buildings on a level step, not looked at in game: P09-04-B2, P09-06-B2/B3, P09-07-B2, P10-07-B2, P08-09-B2, P03-05-B1-u2.
- Probe tip: the city (with the Harbour) ran the cloud browser out of memory with textures halved; QUARTER them in the `--pre` createImageBitmap wrap and it ran (about 400 s).
- When main merges a city rebake while yours waits: take main's data.js, rebake (bake-disaster-city, bake-mall, bake-hero-tower, bake-map city), never hand-merge the block.
Notes: areas-complexes.md "THE SPREAD, THE PUSHED BUILDINGS STAND ON THEIR GROUND". Pictures /mnt/project-files/buried-building/. Related [[slope-medians-wires-20261124]].

FOLLOW-UP, THE DOORS OFF THE STEPS (PR #2792, live, data.js 01aa8451, token 20261130-stepdoors-01-cors): the "older level-step buildings" above were shops whose ONLY door (a back service door the door pass opened) was buried 1.75 m behind a plot step, hung over a drop, or sat in the Hills' slope. Fixed: E.js service doors moved to a level side wall (7 shops), 5 more spots in bake-disaster-city.js WINDOWS_AT, billboards.js keeps adverts off opened doorways. New tool `node find-step-doors.js` (19 -> 7, the 7 are walked slope squares).

FOLLOW-UP 2 (PR #2793, live, data.js 9c40707e, three-renderer.js 0909faea, token 20261130-twodoors-01-cors): Petal Pushers (dc:P08-09-B2) is a walk-in with a south street door, rotunda + shed one room (B.js FLORIST_ARCS; a design row with `doorLx` is laid hollow). THE SECOND DOORWAY: _hqArchDoorCut cut one hole a wall panel, so a second door on the same wall stayed blind; it now splits the panel between the doorways. P09-04-B1 has both doors on its west wall. Waits mondo's look. Notes: areas-complexes.md "THE FLORIST'S DOOR + THE SECOND DOORWAY".
