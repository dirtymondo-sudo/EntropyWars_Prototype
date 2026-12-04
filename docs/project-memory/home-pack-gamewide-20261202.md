---
name: home-pack-gamewide-20261202
description: 12-02 PSX Home Interior pack (home_*) placed game-wide: city interior kits + DOOR HQ rooms incl. player's office as janitor's closet, PR #2862 live; zones not yet done
metadata:
  type: project
  modified: 2026-12-02T00:21:46.737Z
---
(thread in the owner project) (mondo 12-01: use the home pack "throughout the entire game in any interiors or rooms it would be appropriate", player's office stays a janitor's closet). Import = garage thread PR #2861 (323 `home_*`, optimized there).
- PR #2862 merged + live (token 20261202-homepack-01-cors, data.js dc5b6015). kits.js `HOME`/`homeWall`/`besideDoor` dress every Disaster City kit room (flat, office, shop, antique, bar, back); DOOR HQ rows marked THE HOME PACK in office, lostfound, clockroom, laundry, supply, executive, records, cubicles, continuity, cryptid, spirit, extraterrestrial.
- LEARNED: city kit props with `y >= 1` are absolute (room level 0) and sank to the floor in upper-floor flats; wall pieces now use `mount: <m over floor>` (fixed the western paintings/deer heads/pegboard too). home_vacuum_cleaner is modelled lying down. DOOR HQ free-prop face = heading (0 north, 180 south). City probe: --onlyglb must match file names (PSX Mega Pack files are `furniture/...`, not `psx_`).
- 12-02 zones done PR #2864 live (Ranch farmhouse, Ski Lodge, North Pole cottages/Post Office/Toy Shop). New Haven older rooms done PR #2866 live (real rooms + clinic untouched). 12-02 PR #2867: monitor_stack/dream_screen/world_clocks/barber_mirror procs now build from home_* GLBs via _hqCatGlb (server_rack still code, no model). mondo angry first pass was thin: audit code-built props, prefer real assets. Woods + Haunted House are mondo's own. Waits his look.
Related [[western-pack-nowhere-20261130]] [[construction-pack-industrial-20261130]]
