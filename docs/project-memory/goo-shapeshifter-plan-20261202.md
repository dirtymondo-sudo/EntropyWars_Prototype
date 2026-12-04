---
name: goo-shapeshifter-plan-20261202
description: Black Goo shape-shifter rework BUILT + live 12-03 PR #2888 (shape keys per spell, Reel In replaces Eyes Go Black, flood finisher); waits his look
metadata:
  type: project
  modified: 2026-12-02T23:39:35.592Z
---
(thread in the owner project) "Rework the Black Goo as a shape-shifter". mondo picked pitch #1 of [[shape-units-pitch-20261202]]: same unit, body reshapes per spell. Nothing built yet.
Plan + live three.js mock-up: https://claude.ai/artifact/MeRLfwmz3cR9JuphwCtN6n (source /mnt/project-files/goo-shapeshifter/).
- Shapes: Spout, Puddle, Column, Ring, Wave, Maw, Split (+ standing figure). Goo Shot spout; Corrosive Splash column->spout; Ooze Trail spout+puddle; Icky Surprise puddle->column; Splash ring; Toxic Nova column->ring; Absorb maw; Engulf wave->puddle; Mitosis split (Blob gets shapes too); family spells by kind; death = puddle soaks in; finisher = HIS CALL 12-02: stretches out over the WHOLE BOARD (Flood), eye slides to the victim, drains back, victim gone; codex text proposal "The ooze spreads over every square on the board. When it pulls back, the victim is gone." (captions are off on screen).
- Build: repo tool bake-shapes.py (even remesh, weights copied back, eye cut out, shapes made in code from a recipe; Claymation Kid = same tool, other recipe) + renderer shape player beside Origami's oriAct; online via existing VFX relay + status. No spell/number changes. Oil-sheen clear coat as material only (no repaint).
- Questions: (1) walk on legs (my pick) or slide as blob; (2) finisher text proposal "The ooze rises from every tile and closes over the victim. Nothing comes back up."; (3) Eyes Go Black (possess) vs no-host ruling: my pick keep mechanic, reframe as the one eye's stare (also blackoil family text "rides other bodies"). HIS 12-02: CHANGE the spell (not reword). HE PICKED REEL IN 23:48Z (spout grabs enemy within 3, drags adjacent, Goo 2 rounds; same slot/cost/cooldown); also fix blackoil family text.
Goo rulings: [[story-answers-20261124-eve]] [[story-answers-20261124-night]].

BUILT 12-03 PR #2888 live: black_goo_shapes.glb (8 shapes), renderer shapeAct/shapeHas (bind pose set by ROOT bone's current world, else body vanished: rig bones 30x mesh size), every Goo spell reshapes, Reel In live, flood finisher (not probed on screen yet). Probe playtest_shapes.js. Walks on legs. Proof pics /mnt/project-files/goo-shapeshifter/ingame-*.png.
