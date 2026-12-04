---
name: claymation-kid-plan-20261202
description: 12-03 Claymation Kid + Girl BUILT + live PR #2889; own clay spell VFX live PR #2899; waits his look
metadata:
  type: project
  modified: 2026-12-02T23:33:35.573Z
---
(thread in the owner project) "Plan the Claymation Kid unit". mondo picked pitch 7 on 12-02 ([[shape-units-pitch-20261202]]).
Plan doc (Claude Doc) https://claude.ai/artifact/LDzaJgFv8icj9xj79o8cbo.
- Home Calamity Pictures = DC Film Studio P11-05 Stage 1 (districts/E.js, inside built). ~1.2 m, anomaly, bruiser, fire weak / water resist, no backstory.
- Rule SOFT CLAY: each hit = a dent (max 4, fire = 2), -5% dmg each; Re-sculpt heals 6%/dent; Squash spends dents (+15% each).
- Kit: T1 Hammer Fist, T2 Stretch / Squash, T3 Re-sculpt / Ball Up (bounces enemy to enemy, not a line, to avoid Tangram Arrowfish), T4 Claysaurus (separate Meshy clay dino swapped via the lump). Finisher Back in the Tub ("That's a Wrap" taken by Cameraman + Actor). Golem owns Clay Grip/Crush.
- Look: clips/shape keys/moves at 12 fps (on twos) + boil; the Animator's Hand (one Meshy hand) for Squash, Re-sculpt, finisher, death.
- Build: 2 threads after the Goo pipeline ([[black-goo-rework]] (thread in the owner project)).
- Waits his answers: kit OK, female version?, concept art first?, flat colours vs marbled, dinosaur or other monster.
HIS ANSWERS 12-02 23:45Z: kit OK; wants a Claymation GIRL too (adult young woman, same kit); concept art first; flat colours; Claysaurus = VELOCIRAPTOR. Concepts (Meshy nano-banana-pro, gen.py/items.py) /mnt/project-files/claymation-kid/: Kid A holiday / B 80s TV / C off-set, Girl A skater / B 60s mod / C cartoon, raptor (reads T-rex-ish). Sheet claymation_concepts.jpg. Waits his picks.
PICKS 12-03 00:08Z: Kid A + Girl A; homes Calamity Pictures + NORTH POLE too; Girl model must have NO stand. Meshy image-to-3D (unrigged, a-pose, 30k): models/kid_a.glb, girl_a_nostand.glb (stand cut with trimesh below y -0.889; girl_a.glb = with stand), raptor2.glb (concept raptor2, slim + sickle claws). Sheet claymation_models.jpg. Kid's mittens came out as bare hands. Waits his look; rig + shape keys in build thread after Goo pipeline.
DEMON FACE 12-03 (his ask: a spell or finisher turns them into a terrifying demonic clay face, funny contrast): finisher renamed SAY CHEESE (sweet smile -> face splits into demon head, drops to ones for ~2 s, swallows victim, snaps back cute); demon head = own Meshy model swap + split shape key. Concepts claymation_demon_forms.jpg (demon_kid, demon_kid_face half-turned, demon_girl). Waits his look.
HIS PICK 12-03 00:22Z: demon head GROWS OFF ONE SIDE of the face, other half stays cute (demon_kid_face + demon_girl), not the full-face demon.
BUILT 12-03 ((thread in the owner project)): PR #2889 merged + live. Race 'claymation' m+f, bake-shapes.py `clay` recipe, bake-claysaurus.py, parts Assets/characters/races/claymation/ (claysaurus, animator_hand, demon_head). Homes Calamity Pictures + North Pole (Workshop / Frozen Lake). Proof /mnt/project-files/claymation-kid/proof_ingame.jpg. Ball Up not cast in a probe. Waits his look (heightRatio kid 0.7 / girl 0.88 tunable).

SPELL VFX 12-03 (mondo: "she doesnt even have spell fx?"): PR #2899 live, token 20261203-clayfx-01-cors. Clay splats/chunks/coil/raptor print/striped ball in their own colours, on twos; `EW_NO_CLAY_VFX`; probe playtest_clayfx.js (FX=1 SLOW=20 TIMES=c1000,c1450). Proof /mnt/project-files/claymation-kid/vfx/clay_vfx_proof.jpg. (thread in the owner project). Waits his look.
