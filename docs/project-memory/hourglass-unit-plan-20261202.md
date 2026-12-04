---
name: hourglass-unit-plan-20261202
description: The Hourglass unit (glass+sand girl, 3 forms) built PR #2885; sand inside her PR #2890; own spell VFX PR #2894; waits his look
metadata:
  type: project
  modified: 2026-12-02T23:51:05.173Z
---
(thread in the owner project) "Design the Hourglass unit". mondo 12-02 picked pitch 11 from [[shape-units-pitch-20261202]]: "make the hourglass fan servicey, like a girl with an hourglass body". Female only.
Plan doc (Claude Doc) https://claude.ai/artifact/Y2kTUbgVvcbXHf2KigXARz.
Concepts (Meshy nano-banana-pro, gen.py/items.py) /mnt/project-files/hourglass-unit/: A brass+walnut gold sand, B sand siren (sand hair), C gothic red sand, D desert, E chrome blue sand, F showgirl pink sand; sheet hourglass_concepts.jpg. Meshy blocked "sheer veil" as NSFW; keep prompts clothed.
- Race id must be 'hourglass girl': 'hourglass' is the Keys status/pickup name in code. Display "The Hourglass".
- Rule THE SAND RUNS: 10 grains; spells run grains down; +5% dmg per grain in bottom; 0 on top = Run Out (basic/Flip only).
- Kit: T1 Sandblast (line 4, blind first), T2 Pour (single Root + heap) / Bottom Heavy (hip check, unpushable), T3 Flip (refill + clear cooldowns, cd4) / Pinch the Waist (single stun), T4 Last Grains; finisher Time's Up; death = cracks, sand heap. Fire resist, water weak.
- Waits: look pick, kit OK (Flip clears all cooldowns too strong?), home (Desert / Chronocult / DC casino).
12-03 00:14Z mondo: likes B and E, wants to see both, and D. Made Meshy image-to-3D (unrigged, 30k, PBR, a-pose) /mnt/project-files/hourglass-unit/models/a_sandhair|a_chrome|a_desert.glb (model.py), turntables hourglass_models_B_D_E.jpg. Meshy paints the glass opaque white; in game glass = see-through material + sand level. Waits his pick.
12-03 00:19Z mondo: USE ALL 3 like the Time Cop: B = base (PRESENT), D = PAST, E = FUTURE; the spell cast picks the form (overrideForms). Doc section added: present Sandblast/Flip/Last Grains, past Pour/Bottom Heavy, future new Fast Forward (blink 4 + Slow)/Pinch the Waist; 7 spells (drop Bottom Heavy if he wants 6). Grains carry across forms, sand colour changes. Still waits: kit OK, home.
BUILT + LIVE 12-03 PR #2885 (token 20261203-hourglass-01-cors): 3 forms like Time Cop (HOURGLASS_LOOKS/overrideForms, hgForm), rule in battle.js THE HOURGLASS (_hgTop, _hgCastRow, _hgAfterCast), +Fast Forward = 7 spells, home Desert (mondo picked) post in Giza Sand Sea (districts/G.js). Probe playtest_hourglass.js. Waits his look.
12-03 SAND LIVE PR #2890 (token 20261203-hgsand-02-cors): mondo "make the sand actually fall and fill up" + "saturn uses an hourglass already" -> glass split by baked UV mask (hourglass_<form>_glass.png, glassmask.py), Saturn's _saGlassKit sand inside her on Spine02 by _hgTop (sprites.js HG_SAND per form). Proof /mnt/project-files/hourglass-unit/proof/. Waits his look.
12-03 SPELL VFX LIVE PR #2894 (token 20261203-hgvfx-01-cors), mondo "she doesnt even have spell fx?": three-vfx-effects.js THE HOURGLASS _hgStage (sand per form, side-colour rings, clock for Pinch). Finisher Time's Up still borrows petrified look. Proof /mnt/project-files/hourglass-unit/proof/hourglass_spell_vfx.jpg. Coordinator/polish thread handle the other units missing VFX.
