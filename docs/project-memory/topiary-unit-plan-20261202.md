---
name: topiary-unit-plan-20261202
description: 12-02 Topiary unit: 7 Meshy concepts (3 rest forms + lion/swan/elephant/overgrown) + kit plan doc, home Looking-Glass Garden; nothing built, waits his picks
metadata:
  type: project
  modified: 2026-12-02T23:51:21.749Z
---
(thread in the owner project) "Design the Topiary unit". mondo 12-02 picked pitch 12 (+ Hourglass, own thread) from [[shape-units-pitch-20261202]].
Doc "The Topiary: concepts and kit plan" https://claude.ai/artifact/1WPDASpXpyr72nPzTKyHhg. Concepts /mnt/project-files/topiary/ (gen.py = Meshy nano-banana-pro copied from glass-saint, items.py; concepts/<key>_1.png, overgrown_2.png is the good one; sheet_rest.jpg, sheet_shapes.jpg).
- Signature on every form: dark clipped boxwood, amber eyes, white rose half painted red.
- Rest forms: 1 hedge man (my pick), 2 potted topiary, 3 hedge knight. Shapes: lion, swan, elephant, overgrown.
- Rule GROWING BACK: turn without a clip = +1 growth (max 3, +5% DEF, 3% heal each); next clip spends it, +10% dmg/step.
- Kit: Hedge Slap basic, T1 Clippings (cone) / Lion Clip (leap 3, +15% ATK form), T2 Swan Clip (glide 4 over hazards, shove), T3 Elephant Clip (trunk throw, +40% DEF form), T4 Overgrown (roots adjacent, root walls, can't move). Finisher Best in Show (free name). Pounce/Stampede names taken. Fire weak, water resist.
- Distinct from Tree Person (Take Root/Timber), Gnome (Garden Shears, Garden Variety), nature family Entangling Roots/Overgrowth.
- Home: Looking-Glass Garden (Came A Lot district L, docs/areas/camelot/districts/L.js), post on The Lawn P00-02. Its still models can replace the 55 drawn hedge-top topiary (district file asks for a topiary model).
- Build plan: Meshy image-to-3D per form; quadrupeds rigged in code (Meshy won't), swan wing bones; clip = leaf-burst VFX swap. 2 threads.
Waits his: rest form, redo any shape, rose y/n, kit swaps, gender. Meshy balance 1840 at start.
HIS ANSWERS 12-02 23:57Z: rest form 2 POTTED topiary, shapes good, rose stays, kit fine, NO GENDER. My call: clip = hedge bursts out of the pot into the animal (pot hidden inside), settles back when the shape ends; new concept overgrown_pot_1.png replaces the hedge-man overgrown. Meshy image-to-3D (model.py, model.log) of rest_b_1, lion_1, swan_1, elephant_1, overgrown_pot_1 -> models/. Form swap in game = existing overrideForms + unit._spriteOverride (Time Cop/Actor/Sedan pattern).
12-03 00:05Z: 5 models done (models/*.glb, models_sheet.jpg). Asked coordinator for ONE build thread "Build the Topiary unit" (rig, overrideForms swap, rule, kit, finisher, VFX, Lawn post). This design thread is done.
12-03 00:10Z CHANGE (mondo): rest form = 3 HEDGE KNIGHT WITHOUT the square base (concepts/knight_nobase_1.png, image edit); Overgrown = the ORIGINAL overgrown_2 (he didn't want it changed: don't alter approved pictures). NO POT anywhere; rest_b_1 + overgrown_pot_1 dropped. Models knight_nobase_1.glb + overgrown_2.glb (a-pose) sent to build (thread in the owner project).

12-03 SPELL VFX LIVE PR #2898 (token 20261203-tpvfx-01-cors), mondo "she doesnt even have spell fx?": three-vfx-effects.js THE TOPIARY'S SPELLS _tpStage (snips, leaf spray, claws, wingbeat, trunk streak, thorny roots), side-colour rings. Proof /mnt/project-files/topiary/proof/topiary_spell_vfx.jpg. Probe playtest_topiary_vfx.js CLK=1 (frozen clock: cloud ~1 fps). Waits his look.
