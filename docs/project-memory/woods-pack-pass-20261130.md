---
name: woods-pack-pass-20261130
description: 11-30 PSX Melee pack = 64 mel_* decor props; Woods cabins/ranger/shelter/Grove camp house/camps dressed with melee + mh_ + west_ packs (PR #2796 live), waits his look
metadata:
  type: project
  modified: 2026-11-30T13:14:24.630Z
---
(thread in the owner project) "Dress the Woods with the three packs" (mondo 11-30: "random tools and weapons ... use those and these to dress the woods").

- PR #2796 merged + live (token 20261130-woodspack-01-cors, data.js d305e24d). Pack filed at /mnt/project-files/asset-packs/psx-melee/ (rar sha 2001bc85, no maker/licence); inbox copy removed + logged.
- `bake-melee-pack.py` (plain Python, OBJ -> GLB, real metres). R2 Assets/world/packs/psx_melee/. Keys `mel_<tool>` lying, `_lean` (8 long tools lean 14 deg to model -Z), `_bloody` (unused), colour looks. Group "PSX Melee pack". All 64 kept by find-unoptimized.
- FACE RULE (verified): model turns (180 - face) deg; a `_lean` tool tips toward (-sin face, cos face) in room x,z: wall at +x = 270, -x = 90, +z = 0, -z = 180.
- Fixed on the way: Grove camp house east half (throne, bar goods) sat 84 m away with the Stage plot -> ow-move.js `with: '<feature id>'` on props. Ranger station back-wall props were on its roof since plan 3 -> its P helper writes `liftY` (lift over terrain).
- Notes: models-assets.md "THE PSX MELEE PACK", areas-complexes.md "THE WOODS, THE PACK PASS". Proof /mnt/project-files/woods-pack-dressing/.
- 11-30 clear-out DONE (his "do all"): ranger map_table->west_table, radio_console out; cabin mattress, rug_round, ceiling lamp, cauldron out; Grove cups->west_glass, hw_candles->mh_candle_l/m. PR #2797 live (data.js 5b3c7152, token woodspack-02). Waits his look.
- Not done: bloody looks unplaced; other zones only suggested. Related [[medieval-hut-pack-20261130]] [[western-pack-nowhere-20261130]]
