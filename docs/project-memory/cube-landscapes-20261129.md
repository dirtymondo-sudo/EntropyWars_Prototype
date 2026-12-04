---
name: cube-landscapes-20261129
description: 11-29 mondo's three cube screenshots built as real places (North Pole skyline, mountain trail cube ledge, ivy ruin by Came A Lot), PR #2775 live, waits his look
metadata:
  type: project
  modified: 2026-11-29T18:53:44.629Z
---
mondo 11-29: three screenshots (snowy town + ice castle + giant white tree + saucers; green valley + crags + black cube on its corner; ivy ruin + skulls + autumn wood + cube over a lake) to stand in the game for cutscenes. Thread "Build cube landscapes from screenshots". Refs + in-game pictures: /mnt/project-files/cube-landscapes/.
- Built, PR #2775, live: (1) North Pole `site_prebuilt_northpole_plots` north skyline (N.js `picture()`), view x 19 z -10 face 5 at night; (2) mountain trail `site_ow_l3` ledge (routes/L3.js), view x -8.75 z -43.75 face 270; (3) Stone Path `site_ow_r12` (routes/R12.js), view x 16 z 8 face 238.
- Reusable: catalogue procs `black_cube` (size, tilt:'corner', halo, shade) + `saucer_lights`; tree kinds `world_tree`, `autumn_red/amber/gold/gold_tall`; `edges.views` (no edge-land trees in a view lane; route hook `exports.views`).
- Found + fixed: recoloured trees (`rt:<file>#rrggbb`: cherry, maple) drew plain green wherever an optimized KTX2 copy was listed; they now load the readable copy.
- No Meshy used. Notes: docs/notes/areas-complexes.md "THE CUBE LANDSCAPES".
**How to apply:** more cube sightings = a `black_cube` prop row; waits mondo's look (ruin stone reads dark grey in shade, valley floor under the cube is flat grass).
- 11-29 evening, mondo: castle + ruin "look bad and not textured", castle covered the tree; "surely we have greek columns / modular castle wall pieces". REBUILT from pack models (PR #2776): castle = Castle and Fort pack pieces, moved west of the tree; ruin = pack tower/gate/ruined walls + greek_column + fallen_column + stone arch + moss. Lesson: never draw a building in code shapes; open the pack FILE (the castle file has 26 pieces, the list named 5).
- 11-29 late, mondo: castle TAKEN OUT ("nothing in there and no way to walk in it ... we already have camelot castle") and saucers TAKEN OUT ("that would be for a cutscene, not just a static part of the environment"), PR #2779. North Pole keeps the World Tree + spires only. RULES: no building that can't be walked into; event things (ships in the sky) belong to the cutscene, not the standing room.
