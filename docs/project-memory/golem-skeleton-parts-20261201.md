---
name: golem-skeleton-parts-20261201
description: 12-01 Golem + Skeleton rebuilt from SEPARATE whole Meshy parts (PR #2848), skeleton jaw/joints fixed PR #2849; the 11-27 one-model-cut-up build was a mistake mondo called out
metadata:
  type: project
  modified: 2026-12-01T11:50:45.787Z
---
2026-12-01 mondo: "the golem is all cut up and jagged ... i asked you to make individual parts/rocks ... you made it one meshy model and split it up yourself. redo the golem. and if the skeleton is the same way then redo him too."
- Both were one fused Meshy model cut by bone weight (PR #2676). PR #2848 rebuilt both from whole Meshy models, one per part, set on the old rig, 100 % one bone each: Golem 11 models / 18 rocks (`golem_stone_parts.glb`), Skeleton 15 models / 37 bones.
- Round 2 (PR #2849, token 20261201-skeljoints-01-cors): mondo "golem looks decent"; skeleton had two jaws (Meshy text skulls always include a jaw) -> jawless skull by image-to-3D from a clipped picture; forearm/hand remade without stubs; all joints fitted (layout drop/ends_x/gain). File now `skeleton_bone_parts_2.glb`.
- Tool: bake-parts.py + docs/models/parts/. Part GLBs + task ids: project files golem-skeleton-parts/.
- Meshy spent 1,285 + 214 (balance 2,437). Skeleton round 2 waits his look.
**Why:** when he asks for a model "made of parts", generate each part as its own model; never cut one model up.
Related [[golem-rock-spells-20261201]]
