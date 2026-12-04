---
name: hyperbolea-beasts-20261130
description: 11-30 Rider (M+F)/Mammoth/Beast Tamer built + live PR #2824 (picks 1,3,5,7); first-pass kits wait mondo's look; Mammoth on one square, 4-square body still owed
metadata:
  type: project
  modified: 2026-11-30T18:23:44.462Z
---
(thread in the owner project) (Hyperbolea plan https://claude.ai/artifact/NTGDv3f8SQnu2qLTYnRvrU, thread 6).
- mondo picked 1 (rider man on raptor), 3 (rider woman on raptor), 5 (Mammoth A red tribe saddle), 7 (Tamer A leopard).
- PR #2824 merged + uploaded 11-30: races 'rider' (both), 'mammoth' (male), 'beast tamer' (female). Rider: raptor has own HP (rdMount, 55%), dismount -> appearance.form 'foot' (RIDER_FOOT_3D), rdOnFoot MOV-2, killer Marked 3, kit swap via _ratSwapKit (RIDER_FOOT_SPELLS). Mammoth: Thick Wool 20% less physical, colossal. Tamer: Call the Lion (new summon key lion), Wolf Pack, Sic 'Em, Elephant; beasts +20% bite, +1 hit.
- Tools bake-rider.py, bake-mammoth.py; procRigs riderMount / mammothBody play the files' own clips. Files in /mnt/project-files/hyperbolea-beasts/ (models/, sprites/, proof_in_game.jpg).
- Asked mondo (decision card) whether Mammoth ships on one square now, four later (recommended). 4-square unit = new engine rule, not built. Claims row still holds the 4 squares.
- 11-30 mondo: riders' legs bent backwards on the raptor. Bake sign error (thighs turned back); re-baked rider_<m|f>_mounted_v2.glb, PR #2832 live. Game draws the file's leg pose as-is.
- 11-30 riders now _mkUAL: library animates top half, legs held, raptor clips under (procRig riderMount = _rdBuild, Centaur-style), PR #2834 live.
Related [[sword-sorcery-plan-20261130]]
