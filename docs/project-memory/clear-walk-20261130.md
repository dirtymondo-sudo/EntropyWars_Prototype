---
name: clear-walk-20261130
description: Disaster City sidewalk rule (no props mid-walk), the bake's last pass + find-cramped.js, PR #2787 live 11-30; waits mondo's look
metadata:
  type: project
  modified: 2026-11-30T04:59:49.715Z
---
(thread in the owner project) "Fix cramped sidewalk props in the city". PR #2787 LIVE (data.js a5993f65, token 20261130-clearwalk-01-cors).

mondo 11-30 (bench mid-quay by the mall's Canal Doors): "too thin to have a bench just randomly placed in the middle, this is the lazy and bad placement and layout we are trying to fix. Fix this and any other similar issues with the sidewalks."

**How to apply:** street furniture stands in the wall band (bench back on the wall, along the walk) or the kerb band, never in the walking line; keep 1.5 m to pass; nothing in front of a door or glass bay. Applies to any zone's walks.

- `docs/disaster-city/sidewalk-pass.js` runs LAST in `node bake-disaster-city.js` on the finished room (adds ~2 min, bake ~4 min; `DC_NO_WALK=1` skips). `node find-cramped.js` lists what is left. Notes: areas-complexes.md "DISASTER CITY, THE CLEAR WALK".
- First run: 88 moved, 10 left. Planters / dumpsters are reported only (plot-edge barriers).
- Mall quay (B.js mallShell THE CLEAR QUAY): benches at wall between hall ends; 23 office-furniture rows of the two replaced buildings REMOVED (told mondo; he may want them back).
- Not done: 3D proof of the other 88 moves (checked on top-down maps only).
