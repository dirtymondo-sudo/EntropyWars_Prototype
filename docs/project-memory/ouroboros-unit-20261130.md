---
name: ouroboros-unit-20261130
description: 11-30 THE OUROBOROS unit built + playable (bone chain baked onto the straight Meshy snake, ring that turns, all clips in code, first-pass kit + The Cycle passive); kit/home zone wait mondo's OK
metadata:
  type: project
  modified: 2026-11-30T04:03:30.318Z
---
(thread in the owner project) (mondo 11-30: "start some fable threads to make their spells and animations and vfx"). Follows [[unit-concepts-20261129-ten]].

BUILT: race `ouroboros` (party builder, 500). Model = the straight Meshy snake, `bake-ouroboros.py` hangs it on 24 spine bones + head, jaw, two wings and writes the ring as rest pose (numpy, no Blender, 0 Meshy credits; balance still 117). All animation is code: three-renderer.js "THE OUROBOROS" (`_orPose`, `_OR_POSES`, `_PROC_RIGS.ouroboros`). Files in /mnt/project-files/ouroboros-unit/. Sprite from Sprite AI (balance 192 after).

KIT = MY FIRST PASS, NOT HIS (he must OK or change): bruiser, range 2. Turn of the Wheel (dash 4), Constrict (hit + Rooted 2), Eat the Tail (pays 20% HP, cleanse, +1 ATK +1 SPD), Eternal Return (radius 2 blast round itself, pays 15% HP). Passive THE CYCLE (battle.js `_orCycleEat` / `_orCycleReturns`): HP its own spells cost comes back at the start of its next turn. Finisher "Full Circle".

NO LORE: the board has no Ouroboros row; none invented. `EW_RACE_BIOMES` 'ancient' is a stand-in. OPEN for mondo: kit OK?, home zone / who it is in the story, size.

Notes: docs/notes/champions-combat.md "THE OUROBOROS", models-assets.md "THE OUROBOROS' BONES".
