---
name: medieval-hut-pack-20261130
description: 11-30 mondo's medieval hut pack = 21 mh_* catalogue props; Came A Lot houses/Inn/Smithy/Chapel/castle dressed with it (PR #2795 live), waits his look + the pack's store page
metadata:
  type: project
  modified: 2026-11-30T12:18:05.315Z
---
(thread in the owner project) "Dress Came A Lot interiors with medieval pack" (mondo 11-30: "i have this medieval pack to dress the camelot interiors ... utilize this asset pack along with whats already there, add to model list, see where else these would be useful").

- PR #2795 merged + live (token 20261130-medievalhut-02-cors). Pack filed at /mnt/project-files/asset-packs/medieval-hut-interior/ (zip sha 894a7671, unzipped, glb, contact sheets). R2 Assets/world/packs/medieval_hut_interior/mh_*.glb (21). Tool `bake-medieval-hut.py` (needs pip bpy; the pack's objects are hidden in the .blend, unhide before export).
- Catalogue keys (data.js HQ_CATALOGUE_ALL top, group "Medieval Hut pack"): mh_barrel, mh_bed, mh_candle_l/_m, mh_carpet_1_leather / _2_fur / _3_woven, mh_chest, mh_crate, mh_kerosene_lantern(_lit), mh_lantern(_lit), mh_pottery, mh_sack, mh_sack_laying, mh_shelf, mh_stool, mh_table, mh_tub, mh_tub_water.
- How each piece stands (bed head direction, shelf on a wall, jug on a table, carpets need y 0.04) + where else they fit: docs/notes/models-assets.md "THE MEDIEVAL HUT PACK". What was dressed: areas-complexes.md "CAME A LOT, THE MEDIEVAL HUT PACK".
- OPEN: no maker / licence in the zip (asked mondo for the store page; list-models.js SOURCES row says "maker and licence not in the zip").  Proof: /mnt/project-files/camelot-medieval-pack/.
- Sibling thread same day: western pack for Nowhere (PR #2794, west_* props). See [[model-list-master]].
- 11-30 later, mondo: "Go ahead and add these to those other places you said, except the woods". PR #2799 merged + live (token 20261130-medievalhut-03-cors, data.js 418a3484): Nowhere (desert W.js), Estate Barn + Farmhouse (R.js; needs bake-estate AND bake-route R7), Haunted cellar + Dutchman's hold (data.js rows; hold's cardboard cargo swapped for mh crates), Katana insides.js by room kind, Harbour Quay Shed (H.js; bake-beach AND bake-disaster-city), North Pole workshop/stable/coal (N.js). Notes: areas-complexes.md "THE MEDIEVAL HUT PACK, THE OTHER PLACES". Proof other_places_1/2 jpg in the proof folder. Waits his look. Probe tip: plot rooms need view `"ground": true` or the walker stands under the floor.
