---
name: clown-balloon-dog-20261202
description: Clown's Balloon Dog summon (Big Top T2, decoy that pops, red + code marker face) built + live PR #2881, waits his look
metadata:
  type: project
  modified: 2026-12-02T23:31:59.814Z
---
(thread in the owner project). From the shape-unit pitches ([[shape-units-pitch-20261202]]): mondo wants the Balloon Dog as a Clown spell/summon, not a unit.
Clown kit today: own Big Top family = Pie in the Face (T1) + Jack-in-the-Box (T3) only; tree rungs Dark Justice, Fear, Trick Room, No Mercy; families trickery, dirtyfighting, shadow.
Plan sent 12-02: new Big Top T2 spell "Balloon Dog" = summonUnit (runs + nips) + decoyTaunt (Provokes enemies within 2) + one hit pops it with a 3x3 bang (new engine flag for a blast on a summon's death). Model = Meshy concept -> image-to-3d, cut at the twist knots in Blender into rigid pieces hung on bones, code moves the pieces (no code-built model). Look: mondo picked RED with the marker face drawn on in code (like the Interface's face), one model for both Clowns.
BUILT + live 12-03 PR #2881 (token 20261202-balloondog-01-cors): sigBalloonDog, summonDef.decoyTaunt + popBlast (battle.js _summonPop, _clearSummonTaunts, getTauntDecoy resolves _tauntSummonId), ai.js swing at it, R2 Assets/world/animals/balloon_dog.glb (+opt), three-renderer.js proc 'balloon' + _bdFace (grin/toothy/wince). Proof /mnt/project-files/clown-balloon-dog/proof_board.jpg. Waits his look. Notes champions-combat.md THE BALLOON DOG.
