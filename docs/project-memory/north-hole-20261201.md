---
name: north-hole-20261201
description: 12-01 North Hole built + live (PR #2839): North Pole room grew 2 columns east, fenced guarded ~60 m hole, ledge down to Agartha's new north gate
metadata:
  type: project
  modified: 2026-12-01T02:13:56.065Z
---
Built from the approved connected-underground plan, layout A ([[underground-poles-plan-20261201]]). Thread "Build the North Pole hole" ((owner-project id)). PR #2839 merged, data.js + 2 map pngs live on R2. Waits mondo's look.
- `site_prebuilt_northpole_plots` is now 6 plot columns wide (district 'The North Hole' = 8 plots, x squares 48..71). The plan is `docs/areas/mountains/districts/hole.js`, the dressing `H.js`. bake-mountains.js `makeRoom({ east: HOLE })`. Hand-written North Pole metres were shifted by -42.
- The hole: ~60 m wide, a chain fence ring with one gate (booth, guard house, boom gate), 4 watch towers + followspots, barbed wire. The ledge goes one turn and 16 levels down to the tunnel mouth (anchor 'shaft').
- Link `northpole_agartha` (draft) leads to Agartha's new north gate (ug-agartha.js step + door at 38,0; bake-agartha.js DOORS).
- Engine: data.js `gen.pits` [{x,z,r}]. Inside a pit's disc the STRAIGHT RAISE lifts only ring 1, so the middle stays deep with no sliver off the ledge. find-softlocks shows 0 everywhere.
- Open: nobody guards it yet (no residents); the hole reads a bit squared from above (3.5 m grid); fog greys the depths. The South Hole (Antarctica) is a separate thread.
