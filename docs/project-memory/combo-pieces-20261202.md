---
name: combo-pieces-20261202
description: 12-02 all 21 combo (dual tech) attacks got Demiurge-standard set pieces with R2 props + slower pace; spell passes must include combos
metadata:
  type: project
  modified: 2026-12-02T14:47:57.188Z
---
2026-12-02: mondo was angry that the combo attacks never got spell-VFX passes. Crusader's Charge still used code-built spears. He also said combos go by way too fast.

**Why passes missed them:** combos (data.js COMBO_REGISTRY) fire through battle.js `doComboAttack` → `_comboPlayPresentation`. They never touch doSpell, VFX3D.fire or SPELL_MAP, so spell audits didn't see them.

**What was done:**
- three-vfx-effects.js `COMBO_PIECES` gives one set piece per combo (21). Each uses R2 props (real Spear.fbx etc.), the side colour (own cyan, enemy pink-orange), a spell sky, and the piece clock.
- battle.js slows the pace: a longer windup and flight, and 560 ms between hits.
- The old look comes back with `window.EW_NO_COMBO_PIECES=true`.
- The probe is `playtest_combos.js`.

The rule is written in owner-rules.md §3 and in the CLAUDE.md spells-vfx row.

**How to apply:** any "all spells" or VFX pass must also cover the 21 combos. Notes are in spells-vfx.md "THE DUAL TECH SET PIECES". (thread in the owner project). Waits his look.
