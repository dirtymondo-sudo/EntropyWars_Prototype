---
name: shape-polish-20261203
description: 12-03 polish pass on the 8 new shape-shifter units: Saint panes-never-home bug + Topiary death fixed, PR #2895 live; what was seen fine
metadata:
  type: project
  modified: 2026-12-03T12:18:09.864Z
---
(thread in the owner project) "Polish the new shape-shifter units" (mondo 12-03 asked a polish pass; party-builder previews, Neon outline and spell VFX audit were other threads).
PR #2895 merged + R2 live (token 20261203-shpolish-01-cors):
- Stained Glass Saint: breakable `_bkTick` refreshed bone worlds only via mesh.parent; her skeleton is beside the mesh, so pushes piled up and her body stayed scattered after Rose Window/Kaleidoscope. Fixed with B.boneTop refresh. Any future breakable Meshy unit benefits.
- Topiary death: slumps into its clipping heap (tw.tpCrumble), not a body fall.
Seen fine: Goo flood finisher, Claymation thumbprint death + Say Cheese, Tangram death, Saint Canonized + glass pile, Best in Show, Balloon Dog.
Hourglass + Neon deaths LIVE PR #2897 (token 20261203-gndeath-01-cors): Hourglass cracks, glints, sand heap in form colour, she slumps in; Neon tube sputters dark with sparks + smoke (fire('deathlook'), tw.nsSputter). Waits his look.
Probe: playtest_spellpolish.js ACTS=OWN FIN=1 DIE=1 ACTWATCH. Cloud browser runs 2-3 fps: timed shape acts look 4x late, not stuck.
Proof /mnt/project-files/shape-polish/.
