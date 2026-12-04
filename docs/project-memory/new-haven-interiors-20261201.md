---
name: new-haven-interiors-20261201
description: 12-01/02 New Haven (DCU, districts/U.js) interiors: PR #2857 pack + PR #2863 four real rooms live; all 3 PRs live (#2857, #2863, #2865); waits his look
metadata:
  type: project
  modified: 2026-12-02T00:52:30.622Z
---
(thread in the owner project) "Improve New Haven's school interiors". mondo 12-01: no new school, make New Haven better with real insides; his inbox drop (Japanese School pack, jsch_*) = approval of the plan ("use the desks and stuff for the school and classroom").
Plan pictures: /mnt/project-files/new-haven-interiors/1..6_*.png; proof shots nh_*.png same folder.
DONE: PR #2857 (Japanese School pack, jsch_* GLBs). PR #2863 merged + data.js live 12-02 (token 20261202-newhaven-01-cors): lecture hall + seminar classroom, observatory + planetarium, bookshop + gallery, annex = chemistry classroom (U.js `REAL` rows). Also fixed city-wide: 14 roof-bridge stairs that stood inside hollowed buildings -> hung treads (bake-disaster-city.js roofFlightsIn). Notes: areas-complexes.md "NEW HAVEN, THE REAL INSIDES".
LEARNT (REAL rows): plinth boxes must be top:false (a top = false floor); FILL props are floor props (no top flag); wall boards >= 0.45 m off the wall.
DONE PR #2865 live 12-02 (token 20261202-newhaven-02-cors, data.js e6bd7d45): bike repair shop (workshop), print shop (newsstand), guard post (gatehouse), gift pavilion as REAL rows; Meshy nh_bicycle / nh_bike_stand / nh_printing_press (Assets/world/props/meshy/newhaven/). Shut walk-ins are NOT hollow when U.js runs: give them REAL + doors. Known flaw: bicycle spokes show shard artifacts. Dorm kept its existing room (no common room/laundry added). Home-pack thread told U.js is free.
Split: the HOSPITAL thread owns the CLINIC P01-07-B1 in U.js; D.U.M.B. psychic classroom = its own thread (done PR #2858, tape recorder there).
12-02 mondo FURIOUS: guard post had DOOR HQ `monitor_stack` (DOOR room feeds) on a code box desk. RULE: never code-made boxes for furniture/counters, never DOOR HQ props outside DOOR; use his packs (home_tv_*, psx_table_large_2/3). Fixed PR #2868 live (data.js 1a8e9379): guard post TV bank, lab/psych/secret monitor walls, PR 3 counters. Chem lab benches / demo bench / bookshop counters (PR 2) are still code boxes (no pack lab bench).
