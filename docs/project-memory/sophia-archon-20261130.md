---
name: sophia-archon-20261130
description: 11-30 SOPHIA (Radiant / Fallen) + THE ARCHON (Warden / Jailer) built as two races with two forms each; kit doc, files, what waits mondo
metadata:
  type: project
  modified: 2026-11-30T04:08:36.602Z
---
(thread in the owner project) ("Build Sophia and Archon spells"), from [[unit-concepts-20261129-ten]] (mondo 11-30: "start some fable threads to make their spells and animations and vfx").
- BUILT + LIVE PR #2780 (token 20261130-gnostics-01-cors), waits his look. Proof: /mnt/project-files/unit-concepts-20261129-ten/gnostics/ingame_proof_1.jpg.
- Races `sophia` + `archon`, each ONE race with TWO forms on the gender slot (Demiurge / Bear pattern): Sophia Radiant (male slot, healer) / Sophia Fallen (female slot, drain + control); Archon Warden (male slot, chain bruiser) / Archon Jailer (female slot, lockdown caster). 16 spells, all on existing rule fields (no battle.js change).
- Kit doc (names + kits are the THREAD'S design, he has not OK'd them): https://claude.ai/artifact/VfqjfoQWivJqV7rFEDet7G. Three questions open: names, story ties / home zones (stand-ins in EW_RACE_BIOMES), should Sophia fly. No lore invented (board only says the Demiurge's maker is "a fallen angel or Sophia. Unknown for now").
- Parts in code (three-renderer.js THE GNOSTICS, `gear.gn`): Radiant three gold rings, Fallen cracked halo + light wings on casts, Warden seven-sphere disc + wrist chains, Jailer pale disc + ring of seven keys. VFX three-vfx-effects.js THE GNOSTICS.
- Files: R2 `Assets/characters/races/sophia/{radiant,fallen}/`, `archon/{warden,jailer}/` (Meshy GLB + `_px.png` sprite; optimized copies made). Sprite scripts + proof: /mnt/project-files/unit-concepts-20261129-ten/gnostics/.
- Notes: docs/notes/champions-combat.md "SOPHIA + THE ARCHON". Probe: playtest_interface.js with FLAGS=__pgRace=…,__pgGender=….
- NOT DONE: Jailer's fused wings do not move; own finisher stagings (borrowed); no ai.js rows.
- TOOL TRAPS: `find-unoptimized.js --fix` writes false "kept the original" rows in OPTIMIZE_KEPT.json when npm tools are missing; install ALL in one `npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer sharp ktx2-encoder@0.6` (separate --no-save installs prune each other); `--keys` are space separated. Sprite AI: 10 tokens used here.
