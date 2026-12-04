---
name: glass-saint-plan-20261202
description: Stained Glass Saint unit (look C) BUILT + live 12-03 PR #2882/#2887, own spell VFX PR #2900, waits his look
metadata:
  type: project
  modified: 2026-12-02T23:34:17.980Z
---
(thread in the owner project) "Design the Stained Glass Saint". mondo 12-02 picked pitch 5 from [[shape-units-pitch-20261202]]: sleek, sharp, badass, feminine (Eva plating, old Digimon-movie battle angel, Origami Girl in glass). Home Vatican. Body shatters + welds via THE BREAKABLE BODIES.
Doc "Stained Glass Saint: concepts and kit plan" https://claude.ai/artifact/N4PwPoPUsVCcvMpQUjaccT. Concepts /mnt/project-files/glass-saint/ (gen.py = Meshy nano-banana-pro, items.py/items2.py, glass_saint_concepts.jpg sheet).
Looks: A biomech visor+horns, B biomech face, C battle angel 4 wings, D fallen 6 blades, E facets, F icon saint, G = A+D (my pick), H = sleeker C.
Plan (first pass): rule CRACKED (spells spend panes, +15% dmg / +10% taken a step, max 3, weld at turn start heals 4%/step); stats 820/240/90/55/120/150, weak sonic + earth, resist light; specialist divine; kit Shard Lance T1, Rose Window | Refraction T2, Stained Shield | Kaleidoscope T3, Shattered Saint T4; finisher "Canonized" (NOW IN STAINED GLASS); death = glass pile; wings via bake-winged.py; post in Basilica.
Waits his: look, wings y/n, kit/rule swaps, female only?, lore. Nothing built.
12-02 23:41Z mondo: "i like c and g, maybe we can try modeling both". Meshy image-to-3D done (unrigged, 30k tris, PBR): /mnt/project-files/glass-saint/models/angel_a.glb + mix_g.glb, turntables glass_saint_models_C_G.jpg. Halo came out a separate floating ring. Waits his pick of C or G before rigging + build.
12-02 23:50Z: he likes C but helmet too Digimon, G head too Iron Man. Islands: C halo separate, wings fused; G both wing fans + halo separate (blades within a fan fused). Made head alternates C1-3, G1-3 (glass_saint_heads.jpg, concepts/c_head*,g_head*). Plan for build: wingless haloless body + wing/blade + halo modelled on their own (bake-wing-part.py way).
12-03 mondo: "lets go ahead and go with the original C with the helmet". BUILT + live: PR #2882 (race 'glass saint' female, kit, CRACKS rule in battle.js, breakable acts _BK_RACES.glass, Vatican Basilica post, bake-wing-cut.py + bake-halo.py) and PR #2887 (halo v1 hid in the helmet; v2 model Meshy_AI_glass_saint_v2_Running.glb hangs it 18 cm clear). Lone Meshy wings came out holed, so wings are CUT from the whole look angel_a.glb. Probe playtest_glass_saint.js (cast cam picks; IDLE close cam doesn't zoom). Pictures /mnt/project-files/glass-saint/glass_saint_in_game.jpg + closeup. Waits his look at her + kit.

12-03 SPELL VFX LIVE PR #2900 (token 20261203-gsvfx-02-cors), mondo "she doesnt even have spell fx?": three-vfx-effects.js _gsStage = light through coloured glass per spell (rose window, split beams, lancet window light, kaleidoscope wheels, glass chips), borrowed aliases removed. Finisher Canonized still borrows Flash Frozen. Proof /mnt/project-files/glass-saint/proof/glass_saint_spell_vfx.jpg. Probe FX=1 SLOW=20 playtest_glass_saint.js. Waits his look.
