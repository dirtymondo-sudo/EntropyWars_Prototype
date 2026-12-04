---
name: hyperbolea-surface-20261130
description: 11-30 Hyperbolea moved from under Hollow Earth to the SURFACE south of Came A Lot's Forest (PR #2835 live); natural ridge edges, Old Oak trail; DUMB link note
metadata:
  type: project
  modified: 2026-11-30T19:53:51.725Z
---
mondo 11-30 asked: Hyperbolea on the surface with real sky/sun, natural boundaries (mountains, rocks, skulls, trees), south of the Camelot forest; DUMB should join the Cavern not Hollow Earth. Done PR #2835 (thread "Move Hyperbolea to the surface"), data.js + ui.js + map pngs live. Updates [[hyperbolea-room-20261130]].
- Room id unchanged `site_prebuilt_hollow_earth_ug_hyperbolea`; world { hub: 'kingdom', layer: 'surface', wx -27, wy 8 }; hubs.kingdom lists it in `rooms`.
- Edges: bake-hyperbolea.js `ridgeLv` + "THE NATURAL EDGE, DRESSED"; after-v13.js row 12 = rock plots round it (mountains past the line).
- Way in: seam `ow_h_m25_8` Forest Old Oak <-> Bone Gate (bake-camelot.js OUT row). Hollow Earth cleft link removed; colosseum_pit kept (tunnel, route seams).
- DUMB: its link `cave_dumb` already went to The Cavern; the "Hollow Earth join" was Hyperbolea's old under-map spot touching the DUMB. Gone with the move.
- Board (D1 boards/main): Hyperbolea place now top-level, district src map:kingdom:*; planner q_hyperbolea reworded. Backups backup/20261130T2010Z/*. "Land the Flood never reached" kept (mountains held the water out) = his call.
- Trail strip fixed PR #2836 (THE PATH BENDS AWAY: climbing trails past any edge bend + fade). Bone Gate view north opened PR #2837 (bake `mouthLv` saddle, edge land at way height, path on low ground); thin haze slivers at the line beside the gate remain (open polish).
