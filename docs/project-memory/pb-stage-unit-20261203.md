---
name: pb-stage-unit-20261203
description: 12-03 Party Builder spell hover now plays every unit as in battle (forms, body acts, held looks) via THE STAGE UNIT, PR #2892 live
metadata:
  type: project
  modified: 2026-12-03T11:33:09.473Z
---
2026-12-03: mondo asked that EVERY unit's spell hover in the Party Builder show the ability as it plays in battle, form changes included. His example was the Time Cop turning into the sheriff and the cop.

**Why previews were missing:**
- Form swaps lived only in battle.js `UNIT_ANIM_OVERRIDES`.
- Body acts are uid-keyed and need `unitEntries`, which the stage had no part in.
- Some race moves are fired by battle.js itself.

**Fix, PR #2892 (live on R2, token 20261203-pbstage-01-cors):**
- The stage hero is a unit entry on `CV_STAGE_UID`.
- `_unitBodyTicksA/B` are shared by the board and the stage.
- `ewStageCastLook`, `ewStageCastStatus` and `ewStageCastActs` are in battle.js.

Notes are in spells-vfx.md "THE STAGE UNIT". Probes: `playtest_stage_forms.js` and `playtest_stage_audit.js` (SPECIAL=1 / PLAIN=1).

**How to apply:** a new race that fires its own VFX3D.fire('xxact') from battle.js at a cast must add a line to `ewStageCastActs`. A body act must size off `_entTs(e)` and use `_entCam(e)`. (thread in the owner project). Waits his look.
