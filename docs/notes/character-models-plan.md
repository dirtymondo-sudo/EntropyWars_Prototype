# CHARACTER MODELS PLAN — the tracker for all new character-model work

Started 2026-11-01 at mondo's ask: "We need a plan doc to keep track of all this new model stuff and any thread
working on it needs to reference it."

**Rule for every thread that touches character models** (MPFB bodies, the character creator, clothes, hair, sway,
Meshy parts, faces/mouths, wiring a race to a new model): read this file first, work from its table, and update the
row you worked on (status + what's next) in the same PR as your change. Copy the updated file to
`/mnt/project-files/character-models-plan.md` too. Technical detail stays in `models-assets.md` ("THE SWAY",
"THE MPFB BODIES") and `character-creator.md`; this file is the status board, not the notes.

Status words: **DONE** (merged and shipped), **IN PROGRESS** (a thread is on it now), **NOT STARTED**,
**WAITING ON MONDO** (needs his call or his Meshy work).

---

## 1. Where things were said (sources)

| What | Where |
|---|---|
| The original research + plan (parts list, five ways to make parts, sway, mouths, recommended path) | The modular-characters research thread `cmsg_01XWpxyTn3nnw98znVzKdFjsHxKYgEwywVd1HkgWBdc1vE`, report = Claude Doc https://claude.ai/artifact/RKFPXXHKcruZtWtR9xSQHr ; renders of all 161 rigged models = project files `character-models-plan/every_model_00..06.jpg` |
| **"The current creator clothes weren't made properly"** | Same report, section "What the models are today": the creator's garments are "GENERATED in code as a shell pushed out from the skin. That is why it took 12 revisions to stop skirts and coats tearing and poking through ... garments modelled as real meshes and fitted to the body are the normal industry method." The options table repeats it: "The creator's coded garments took 12 revisions and still look generated." Thread reply 04:54 (`cmsg_01XWpxyTn3nnw98znVzKdFjsFFQ9wkaWtr1hUnP5sUUeCS`): "Not Meshy for clothes ... A free CC0 clothing kit or your own Blender work would be better. I'd do the fitting, rigging and merging by running Blender in the cloud." |
| mondo's decision | Same thread 05:07 (`cmsg_01XWpxyTn3nnw98znVzKdFjsFm9YVB8tzybgePrRRH1nwM`): MPFB2 for base bodies + face expressions, not Quaternius ("too fortnite"); mouths not top priority but heads right from the start; "i want you to use blender in the cloud, and just tell me what to make on meshy"; go ahead with the one-character spring-bone test. |
| **The Meshy-list promise** | Same thread 05:25 (`cmsg_01XWpxyTn3nnw98znVzKdFjsWYWBgehAaYzq1aEYVXh5c9`): "Nothing to make on Meshy yet. Hats, horns and the rest need to fit the MPFB body, so I'll send that list once the body is in." The bodies are in now (PRs #725-#727); the final list is section 4 (2026-11-01). mondo's ask that prompted it, 10:22 (`cmsg_01XWpxyTn3nnw98znVzKdFjsPMuuo486qWpnh7eg1jrmxj`): "what is the updated meshy list? ... what is the gap in what the current character models have vs what is available in the character creator?" |
| MPFB body build | Thread "Build MPFB2 base character bodies" `cmsg_01XWpxyTn3nnw98znVzKdFjsUC2z1Cxfvwf2ibnT5pFeQ3`; files `/mnt/project-files/mpfb2-bodies/` (README.md, bake-mpfb.py, images) |
| MPFB in-game test, packs, creator rebuild | Thread "Test MPFB2 bodies in the game" `cmsg_01XWpxyTn3nnw98znVzKdFjsQBTj9QqYThjvG1NFQK8mz9` (PRs #725, #726, #727; the 5-step creator plan is its 06:56 reply `cmsg_01XWpxyTn3nnw98znVzKdFjs6d3EFAcerspbiNFxK7G1ft`) |
| MakeHuman asset packs | All 64 zips in project files `mhpacks/` (3.3 GB, 940 assets: 590 CC0, 350 CC-BY). Per-asset author/licence: repo `charactercreation/mpfb/ASSET_PACKS_CATALOGUE.json`. Credits used so far: `charactercreation/mpfb/CREDITS.json`. mondo is OK with a credits screen, so CC-BY is allowed, but every CC-BY asset used must be credited. |

---

## 2. Decisions mondo has made (do not re-ask)

- Base bodies + faces = **MPFB2 (MakeHuman)**. NOT Quaternius bodies.
- **Claude runs Blender headless in the cloud** (`pip install bpy==5.2.3`). No device connection, no Blender on his side.
- Claude **tells mondo what to make on Meshy**: solid pieces (hats, horns, helmets, crowns, heads, tails, wings).
  Meshy is NOT used for soft clothes (it makes closed lumps that don't fit a body).
- Clothes = **real meshes fitted to the MPFB body** (MakeHuman pack clothes, plus pieces Claude builds in cloud Blender),
  replacing the code-generated shells over time. The classic MALE / FEMALE bodies and the existing coded garments STAY
  as picks until mondo says otherwise (never delete content he didn't name).
- **Sway = spring bones**, not cloth simulation. Cosmetic, runs on each screen, nothing relayed online.
- Mouths: not top priority. MPFB heads already carry 52 ARKit face shapes + 15 visemes, so humans need no separate head.
  Creature heads will be separate pieces with a jaw bone.
- CC-BY packs are allowed; keep the credits list. Face shapes stay in (he tests on his own PC; don't cut them for the
  friend's PC).
- MPFB bodies are NOT wired to any race yet; that needs mondo's OK per race.
- **Fit clothes to the MPFB bodies ONLY** (mondo 2026-11-03, `cmsg_01XWpxyTn3nnw98znVzKdFjsTUS1PNwrfzz73n7w7n3Qfo`: "the clothes
  just fit better with the mpfb bodies (not the classic), so we'll use those from now on and you dont have to worry about fitting
  stuff to the mpfb classic bodies anymore"). Check and fix clothes on `mpfb_male` / `mpfb_female` (and the other MPFB builds);
  don't spend work fitting to `mpfb_classic_*` or the classic Meshy bases. Keep those bodies as picks (never delete content he
  didn't name); they just don't get fitting passes.

---

## 3. The work, piece by piece

| # | Piece of work | Owner thread | Status | What's next |
|---|---|---|---|---|
| 1 | Research: inventory all 161 rigged models, parts list, process comparison | Modular-characters research thread (`…HxKYgEwywVd1HkgWBdc1vE`) | **DONE** (report doc above) | Nothing. |
| 2 | Sway pilot 1: superhero male cape (bake-sway.py + three-renderer.js THE SWAY) | same | **DONE**, PR #724, zip 20261101-0524 | mondo to judge it in the game. |
| 3 | Sway pilots 2-5: King Arthur cape, cowboy coat, werewolf tail, bunny ears (new presets in bake-sway.py) | none yet | **NOT STARTED** | Start after mondo OKs the superhero cape. |
| 4 | Build the 5 MPFB bodies (male, female, heavy, thin, short), Meshy bone names | Build MPFB2 base character bodies (`…UC2z1Cxfvwf2ibnT5pFeQ3`) | **DONE** (handed over; merged via PR #725) | Nothing; that thread is finished. |
| 5 | Stock skins, brows, lashes, eyes, hair, 52 ARKit + 15 visemes, real in-game animation check | Test MPFB2 bodies in the game (`…QBTj9QqYThjvG1NFQK8mz9`) | **DONE**, PR #725 | Nothing. |
| 6 | Download all 64 MakeHuman packs + licence catalogue | same | **DONE**, PR #726 | Keep CREDITS.json current as assets get used. |
| 7 | MPFB bodies in the character creator + Height slider | same | **DONE**, PR #726, zip 20261101-0649 | Nothing. |
| 8 | Creator step 1: existing hair, coded clothes, layers, sliders on MPFB bodies (THE BODY MAP) | same | **DONE**, PR #727, zip 20261101-0727 | Fix the known flaw (row 9). Checked 11-01 07:40 UTC: every R2 file, the five MPFB GLBs included, matches main live. |
| 9 | Fix: long coat over a skirt/gown shows the under-layer at the lifted thigh in the wide idle; specks on coat over trousers. **11-03 mondo: "Still getting pants clipping through coats ... and it looks like the coat or the collar is making the hair stick up in the back"** (his Cowboy: open Blender long coat over pack jeans) | Stop pants clipping through coats (`cmsg_01XWpxyTn3nnw98znVzKdFjsFf6h4MhPmejuZ9oVkLGqJF`) | **DONE** 2026-11-03 (runtime, no GLB rebake) | THE COAT HANG: every Blender coat / robe skirt that hangs below the hips gets 16 runtime spring chains rooted on the hips, pushed out of capsules fitted to the trousers / boots on each thigh + shin (the standard spring-bone + collider fix); THE HAIR AT THE NAPE: nape hair rides the neck, not the bowing head. Chains follow the coat's own baked movement and only push out where a leg would come through, so coats keep their A-line. His Cowboy: 785 -> 64 px of jeans through the coat (idle / walk / kick / hit x 4 views); telepath 1,260 -> 91; cassock + cult robe hems no longer shred. Known: small specks at the cowgirl's open front in her wide idle; a soft crease at the seat on curvy female bodies. Notes: character-creator.md "THE COAT HANG". Shots: /mnt/project-files/coat-hang/. **11-03 pass 2 = THE FLAPS FIX** (thread `cmsg_01XWpxyTn3nnw98znVzKdFjsTUS1PNwrfzz73n7w7n3Qfo`, mondo: "all of the coats have these 2 parts sticking up and out of the sides ... when the coats are closed the legs still clip through ... flickering between the coat and the leg"): **DONE** - chains' first bone follows the coat's own weights, chains start at the waist, thigh collider starts a quarter down the thigh (+ a seat part behind), legs swing the cloth at most 30 / 40 deg, gravity 0.2, 3 cm clearance. His closed greatcoat in the Wide stance 1,325 / 1,834 -> 54 / 0 px of jeans through; flaps gone on greatcoat, duster, cult robe, lab coat, long coat. Notes: character-creator.md "THE FLAPS FIX". Shots: /mnt/project-files/coat-flaps/. Checked on MPFB bodies only (rule in section 2). **11-05 pass 3 = THE BUMPS FIX** (thread `cmsg_01XWpxyTn3nnw98znVzKdFjsTMtQNY6h6CqMCyRFBsUfXj`, mondo: "all of the coats still have these 2 weird bumbs on the side. Some have the 2 bumps on the back side"): **DONE** - the bumps were pass 2's leg-push clearance multiplied by the straight chain bones (not the coats, not the classic fit); the clearance now grows along each bone and is full only when a pose turns a leg 35 deg+ off its bind direction (COAT_HANG limT / poseA). Notes: character-creator.md "THE BUMPS FIX". Shots: /mnt/project-files/coat-bumps/. Known: MPFB short lab coat shows the jeans' seat at the back in Upright (its own fit, with or without the push). **Pass 2 (same day, mondo: the pointy sides were still in every after shot + horizontal lines in the wide stance + a hole at the back)**: THE BAKED SHAPE - chain bones lie along the coat's own baked segments (the lines), the side / back top bone half way to the thighs + clearance x t (the hip point), sleeve cuffs left out of the skirt (a side slab); character-creator.md "THE BAKED SHAPE". **Pass 4 (11-14, mondo on the remade halfdemon M: the coat sticks out at the hip in the walk)**: THE COAT IN THE WALK - the skirt chains were left behind on a snap turn and on slow frame rates; substeps + fresh hang after a hitch + the turn carried (COAT_HANG hitch / sub / turnRate). Open: shirt lines at the overcoat's back waist; character-creator.md "THE COAT IN THE WALK". |
| 10 | Creator step 2: MakeHuman pack hair as hair styles (70 styles: 35 CC0 + 35 CC-BY, hair colour picker; credits in CREDITS.json creator_hair) | Test MPFB2 bodies in the game | **DONE**, PR #730, zip 20261101-0754 | Hair sway is row 11c. |
| 10b | **Fix: pack hair that stays black / dark brown whatever colour is picked + a second hair colour** (mondo 11-01 11:31: "hair 14, curly 01, alpha 7 curly, alpha 7 long 2, double mh braid, etc") | Fix MakeHuman hair colour picking (`…YcBFp3GPRAvuhnYLMM37T6`) | **DONE**, hair colour PR | All 70 checked: ~35 textures are painted near-black and the grey mask only lifted x2.4; pack hair now takes its own texture range (models-assets.md THE PACK HAIR COLOUR). 12 styles with a separate band / tie / beads / flower get a "Second hair colour" row (Original colours / Pick a colour). |
| 11 | **Creator step 3: MakeHuman pack clothes as picks** (real meshes made for this body, fitted in cloud Blender) — this is the "new clothes built properly" promise | same | **DONE** (this PR): all 476 garments of the system assets + 38 clothing packs fitted to all five MPFB bodies with MPFB weights; skin under each garment hidden; creator CLOTHES > "MakeHuman clothes" (MPFB bodies); CREDITS.json creator_wear | Not yet: colour/fabric tint on pack clothes, heeled-shoe foot pose, following the body sliders (11b). Coded garments stay as picks. **Poses audit (11-01):** two pack garments worn together now fold the lower (z_depth; underwear always lowest) under the upper (`wearLayers`), and every coded layer is hidden under any pack garment as under a Blender coat (character-creator.md "THE POSES AUDIT"). |
| 11b | **Body sliders that shape the body** (mondo 11-01 08:13: none of height, build, chest, waist, hips, head width, jaw width work, on MPFB or classic) + **a new Bust slider**; pack clothes must follow them | same | **DONE** (PR after #738): MPFB = MakeHuman's own targets (mpfb_shapes.glb), classic = shaped in the rig; Bust added; coded + pack clothes follow; Height checked working by mouse | Tune gains if mondo wants bigger/smaller ranges (SHAPE_GAIN). **Bust fix (11-01, mondo: classic female pointy, MPFB classic female natural):** the classic FEMALE now takes MakeHuman's breast target carried across from the MPFB classic female (`node bake-classic-bust.js` -> mpfb/mpfb_classic_bust.glb, 19 KB, by vertex; the Gaussian lobes are gone); Bust is hidden and ignored on every non-female body (classic male, MPFB male/heavy/thin/short/classic male). MPFB FEMALE moved fine in our browser checks (Chrome WebGL + WebGPU) before and after. |
| 11c | **Hair sway**: spring bones on the long pack hair, like the cape (PR #724) | same | **DONE**, hair sway PR | Any creator hair below the jaw gets 7 spring chains (models-assets.md THE HAIR SWAY). **Hair on the shoulders (11-01, mondo: the cowgirl's hair clips through her shoulder):** long hair is held off the clothes worn below the jaw (hairClear) and hangs from the neck bone, not the bowing head; rev 2: hair lying on the clothes rides the garment's own weights, so it stays on the coat when posed (character-creator.md "THE HAIR ON THE SHOULDERS"). **Poses audit (11-01, mondo: "make sure all the clothes and hairs and accesorries etc also move out the way for all poses/idles"):** hair is pulled under hats / helmets / hoods / a crown mask and rides the hat; short hair rides the nape skin; hair on a raised shoulder follows the upper arm half way (character-creator.md "THE POSES AUDIT"). Known: an arm swung up through a front strand still passes through it. |
| 11d | **Chest + butt jiggle** (mondo 11-02: "similar to the capes and the hair, can we add jiggle physics to the boobs and butt? In the character creator") | thread `…LTtvNHaysqcGf87PNZ7mJW` | **DONE**, jiggle PR | Every MPFB body (the 5 + the female 3 + the 2 MPFB classic) gets 4 soft spots (each breast, each glute) on the shared spring idea of THE SWAY: 12 extra bones `ewjig_<spot>_<bone>` riding the bones that carry that skin, a world spring per spot that only answers a CHANGE of speed (a step's bob, a start / stop, a landing, a turn), so a steady walk or the idle barely moves it. Every skinned layer on the body (skin, coded clothes, pack + Blender clothes, the hair lying on them) is weighted onto the same bones by where it sits, so clothes over a spot move with it and don't clip. Creator BODY > Jiggle: Chest / Butt sliders (appearance.jiggleChest / jiggleButt, 0..100, 50 default, 0 = still; a male body's chest at 35 %). Saved in the look, so race looks carry it. Notes: models-assets.md "THE JIGGLE". Not on the classic (Meshy) creator bases or Meshy race models. |
| 12 | **Clothes the packs don't have, built by Claude in cloud Blender** (real meshes modelled on the MPFB body and weighted to it, NOT shells pushed out from the skin like the classic coded clothes). Full per-race list = section 4d (capes, long coats, lab coat, tailcoat, cassock, habit, uniforms, gi, luchador mask + singlet, loincloths, ragged / leaf dresses, ghost sheet, mummy wraps...) — part of the same promise | the pilot thread (`cmsg_01XWpxyTn3nnw98znVzKdFjsN1hur7rXFTR9dmB4YyYLJV`); the 4d list thread (`cmsg_01XWpxyTn3nnw98znVzKdFjs7zrx4rDCafmx2hwFCFxDwa`) | **PILOT DONE** (trench coat), rest of 4d **IN PROGRESS** in the list thread | PILOT 11-01: `bake-garment.py` builds the trench coat from pattern pieces (wrap sheet + crossed fronts, lapels, collar, belt, buttons, epaulettes, pocket flaps, cuffs) on all five MPFB bodies and writes `charactercreation/wear/ewb_trench.glb`; creator Outer layer > "Trench coat (Blender)" (id `btrench`), next to the coded "Trench coat". Before/after shots in the creator: /mnt/project-files/blender-clothes/. The classic coded clothes are NOT replaced yet: mondo looks at the pilot first. Notes: models-assets.md "THE BLENDER COAT". Capes/coat tails get sway bones (row 3 tooling). BATCH 1 (capes) DONE 11-01: `bake-clothes.py` (imports bake-garment.py) builds the 8 capes + cloaks of 4d (Royal cape, Overlord cape, Hero cape, Sea cape, Knight cloak, Hooded cape, Leaf cloak, Fur cloak) -> `charactercreation/wear/ewb_cape_<name>.glb`; their own creator layer "Cape" (appearance.cape, MPFB bodies + the two MPFB classic bodies) over any coat, with fabric / tint / print; spring-bone sway chains (THE SWAY); fur / leaf cloaks keep their own R2 terrain tile; gold clasps / fur trims are accents. Notes: models-assets.md "THE BLENDER CAPES". **THE DRAPE (11-05, mondo: the capes don't connect to the body and are way too wide):** all 8 rebaked: the collar rings the base of the neck, the cloth lies on the shoulder slope and over the whole shoulder cap (rides the upper arm there, so the shirt no longer comes through), the sides fall in under the shoulders; MPFB bodies checked (male, heavy, thin, short, female, female heavy / thin), shots /mnt/project-files/capes-fit/ (models-assets.md "THE DRAPE"). BATCH 2 (long coats) DONE 11-01: 9 Outer layer picks `b<key>` -> `ewb_<key>.glb` (sprites.js EW_BLENDER_COATS): Duster (cowboy), Pirate coat, Leather coat (telepath), Long coat (homosapien), Greatcoat (marksman), Overcoat (conspiracy), Frock coat (Dorian), Tailcoat (ringmaster, the tails sway), Lab coat; a pick starts at its race's colour + fabric. Known: on MPFB heavy a few specks of the shirt show at the shoulder tops / belly, the same as the pilot trench. BATCH 3 (robes) DONE 11-01: 6 more Outer layer picks: Cassock (priest), Nun's habit (nun; no veil, that stays with 4b), White robe (cult leader), Annunaki robe, Silk robe (succubus), Ragged robe (giant). BATCH 4a (uniforms + fighter tops) DONE 11-01: 7 more Outer layer picks: Police uniform (badge, belt, chest pockets), General uniform (gold epaulettes, ribbon bars), Turnout coat (firefighter, reflective bands), Riot suit (time cop, shoulder pads, chest plate), Chef jacket, Gi (ki fighter, with the sash), Football jersey (shoulder pads, short sleeves, stripes). BATCH 4b (tight clothes) DONE 11-01: 3 more MakeHuman-clothes picks built from the body itself (each row = the body's own cross-section + a few mm): Football pants (Bottoms; knee pads, side stripes; take the Bottoms colour / fabric), Wrestling singlet (Suits; scoop neck, deep armholes, straps, side stripe, the front rises over a bust; takes the Top colour / fabric), Luchador mask (Masks; eye + mouth holes with gold trims, white stripe over the crown; its own red). Each body hides its own skin under them (ewWear.delBy). Known: on the MPFB female bodies the painted bra on the skin shows at the singlet's armholes / back scoop (a bra under a singlet); a small speck of the coded Briefs shows at the front of the singlet on MPFB classic male; hair sits over the mask (pick Bald) [fixed 11-01 by the poses audit: the hair goes under a mask that covers the crown]. BATCH 5a (costumes) DONE 11-01: 8 more Outer layer picks: Santa coat (white fur trim, fur cuffs + collar, black belt), Robin Hood tunic (dagged hem), Knight tabard (red cross, cap sleeves), Krampus fur coat (its own fur tile, crossed harness), Fringe jacket (hippie), Scarecrow tunic (patches, rope belt, torn hem), Tattered shirt (zombie's tattered edges), Clown suit (ruff, pompoms). Notes: models-assets.md "THE BLENDER COSTUMES". BATCH 5b (skirts) DONE 11-01: 4 Bottoms picks that take the Bottoms colour and sway at the hem: Ragged skirt (demon F), Valkyrie skirt, Linen kilt (Anubis), Loincloth (demon M, minotaur, goatman); + Leaf dress (fairy) as an Outer pick with its own leaf tile and loose leaves. Notes: models-assets.md "THE BLENDER SKIRTS". BATCH 5c DONE 11-01 (the 4d list is now complete): 8 more pack picks: Mummy wraps (Suits; bandage turns round the body, arms, legs, over the shoulders), Ghost sheet (Suits; over the head and the whole body, dark eye patches, the hem sways on 12 chains), Scale leggings (Bottoms, atlantean), Do-rag (Hats, gangster), Suspenders (Equipment, mime / Otto), Belly-dancer top (Tops) + Coin belt (Equipment) (fortune teller F), Off-shoulder top (Tops, necromancer). Notes: models-assets.md "THE BLENDER COSTUME PIECES". **The coat over the clothes (11-01, mondo: an outer layer makes the clothes under it clip through):** under a Blender Outer pick the coded top / bottoms / belt / glove cuffs are left out over the skin the coat hides (character-creator.md "THE COAT OVER THE CLOTHES"). |
| 12c | **Shoes built in Blender** (mondo 11-01: "what about shoes? can you redo the shoes in blender like you did the capes and stuff, or were there no shoes and footwear from those asset packs") | Rebuild creator shoes in Blender (`cmsg_01XWpxyTn3nnw98znVzKdFjsRoTjWLJoqVK6Jcna9qmAVi`) | **DONE** (2026-11-01) | The packs DO have 65 shoes / boots (shoes01-03 + system shoes01-06), already picks since row 11 (MakeHuman clothes > Shoes, MPFB bodies, no colour pick yet). The Feet row's four coded shells (Sneakers, Boots, High boots, Sandals) are now ALSO built in Blender + Cowboy boots (no pack has them): `bake-clothes.py` SHOES -> `charactercreation/wear/ewb_shoe_<key>.glb`; Feet row picks "Sneakers (Blender)" ... "Cowboy boots" (sprites.js EW_BLENDER_FEET), painted by the Feet colour / fabric / print; soles, laces, eyelets, stitching are accents. A classic Meshy base wears the coded twin. Coded picks kept. Coded trousers tuck into a Blender boot (three-renderer.js CC_MESH_TUCK). Before/after shots: /mnt/project-files/blender-clothes/shoes/. Known: a small step shows where a boot's shaft meets its foot at the front of the ankle. Not done: the cowboy race look still wears his baked coded High boots (re-export from the forge to switch); pack jeans sit over a boot shaft (FIXED 11-03 by row 12q: OUTSIDE / TUCKED IN); heels do not lift the foot (a heel shows as a taller sole at the back). Notes: models-assets.md "THE BLENDER SHOES". |
| 12d | **A second Outer layer** (mondo 11-01: "i want to be able to add another outer layer ... with the coats and stuff. And the layers and clothes beneath it shouldn't clip through it") | Add second outer layer in creator (`cmsg_01XWpxyTn3nnw98znVzKdFjsSE75SDAn1K7i5WfiYynyy2`) | **DONE** (2026-11-01) | ＋ ADD LAYER > SECOND OUTER LAYER: every Outer pick (coded + Blender) over the Outer layer, own fabric / colour / print; coded and Blender picks layer over each other without clipping. Notes: character-creator.md "THE SECOND OUTER LAYER". Pass 2 (2026-11-02, "still getting some layers clipping through"): 26 combos x 15 poses incl. the idle picker; coded coats no longer cut open down the spine, coded/Blender/tail layers under it hidden when posed (character-creator.md "Pass 2"). |
| 12e | **Idle pose picker** (mondo 11-01: "can we also add an option to change their idle pose in the character creator?") | Add idle pose picker to creator (`cmsg_01XWpxyTn3nnw98znVzKdFjsJwF72zny2jdCVfHqURE6Dc`) | **DONE** (2026-11-01) | BODY > "Idle pose": Default (the body's own idle) + 14 standing idles already in the animation library (sprites.js EW_IDLE_POSES). Saved in the look (`appearance.idle`): EXPORT DEFAULT LOOK, bake-looks.js, the board, exploration. 2026-11-02: Pistol ready's off hand cups the gun hand on every body (THE SUPPORT HAND, "Pass 3"). Classic bodies: door gun along the hand + palms rolled onto the library's (THE CLASSIC HANDS, "Pass 4"). Notes: character-creator.md "THE IDLE POSE". |
| 12f | **Retire the classic coded clothes** (mondo 11-02: "get rid of any classic clothes and shoes ... make sure we have a replacement, except for the classic male and female bodies, make sure those stay"; + "bat wing and dragon wing models ... in the same section as the feathered wings"; card answer: the classic bodies get the new clothes fitted) | Replace classic clothes with Blender ones (`cmsg_01XWpxyTn3nnw98znVzKdFjs46xw8K2RPCWTLoUcPnsaZu`) | **DONE** 2026-11-02, PR (this thread) | Every coded Top / Bottoms / Outer / Feet / Gloves / Belt / Neckwear / Glasses pick is gone from the creator; sprites.js EW_RETIRED_CLOTHES maps each one to its replacement and normalizeCharacterAppearance (retireClassicClothes) swaps it on every read (saves, locker, race looks, online). New Blender pieces (bake-clothes.py THE BLENDER BASICS): Long-sleeve top + Henley (Tops, top layer), Sweatpants (Bottoms), Jacket / Blazer / Waistcoat / Cardigan (Outer picks bjacket/bblazer/bvest/bcardigan), Belt (Equipment, belt layer; shirts fold under it), Tie + Bow tie (Equipment, tintable). THE CLASSIC FIT: the classic MALE / FEMALE bodies wear every pack + Blender piece through bake-classic-fit.js -> mpfb/mpfb_classic_fit_<g>.glb (three-renderer ensureClassicFit). Wings row: Feathered, Bat, Dragon. Known: small shirt specks at the shoulder tops under a coat; classic MALE crotch skin patch under pack trousers in the wide stance; a long Blender shirt under an open coat on the classic bodies shows a few dark specks at its hem. |
| 12g | **Open + closed fronts, shirt collars, a tucked collared shirt, the Cowboy match** (mondo 11-02: "a lot of collars are missing ... any coat or jacket etc option needs to have an open and closed option ... long coats that i want to use for the cowboy but they are closed when his original model his coat is open ... a longsleeve collared shirt that is tucked in but with no tie ... take a look at the cowboy again") | Fix coat fronts, collars and shirts (`cmsg_01XWpxyTn3nnw98znVzKdFjsJ8iDJrE9ZPNqjdN3q6cGwV`) | **DONE** 2026-11-02 | OPEN / CLOSED: 29 Blender Outer picks have their other front baked (bake-clothes.py FRONTS -> `ewb_<coat>_open.glb` / `_closed.glb`); creator Outer + second outer show a Front OPEN / CLOSED row (appearance.outerFront / outer2Front, sprites.js EW_OUTER_FRONT / getOuterMeshUrl). Pullovers (habit, jersey, Robin Hood, tabard, clown, leaf dress) have none. SHIRTS (bake-clothes.py SHIRTS, Clothes > Tops, Top layer colour / fabric): Collared shirt (tucked, buttoned up, no tie), Open-collar shirt (tucked), Work shirt (tucked, flap chest pockets: the Cowboy's), Collared shirt (untucked), Short-sleeve shirt, Polo shirt; real turned-down collars (shirt_collar), the polo a knit one. Cowboy: a matched look (work shirt maroon, open dark duster, jeans over Blender cowboy boots, belt, beard, dark hat) is in /mnt/project-files/clothes-fronts-shirts/ as a bake-looks export, NOT baked (mondo's call). Still missing vs his Meshy model: gun belt + holster (Meshy list #2), the worn-leather look, a silver buckle. Known: on the classic body the shirt collar looks a little crumpled in the bind pose; a few shirt specks at the shoulder tops under a coat (as 12f). Notes: character-creator.md "THE OPEN + CLOSED FRONTS + THE BLENDER SHIRTS". |
| 12h | **Joined beards: a full beard with its moustache connected, + a few more from the pack pieces** (mondo 11-02: "i cant find a full beard that has a mustache too. the one that says full beard doesnt have a mustache connected. Use blender to edit some of the existing ones into new ones?") | Add full beard with mustache options (`cmsg_01XWpxyTn3nnw98znVzKdFjs6NH5TVA8g8pfUMKqdHGX4r`) | **DONE** 2026-11-02 | Four new Facial hair picks (MPFB bodies, FACE > Facial hair), each a pack beard + a pack moustache edited in cloud Blender into ONE piece (bake-beards.py -> `ewb_beard_<key>.glb`): **Full beard with moustache** (grinsegold full beard + moustache), **Full beard with bushy moustache** (+ the viking moustache), **Viking beard with moustache** (RehmanPolanski beard + moustache), **Scruffy beard with moustache** (WDG scruffy beard + grinsegold moustache; a faun beard + moustache was tried and dropped: its ends had to stretch 5 cm to the goatee and thinned to strings). THE JOIN: the moustache's ends are turned down along the mouth corners and laid on the beard's surface, past its wispy top edge, so there is no skin gap at the corners; one mesh, the two textures on one sheet, so the Facial hair colour row tints it all. Fitted + weighted by MPFB on all five bodies like the pack pieces (the classic MPFB bodies read them through the classic fit). Checked in the creator stage on MPFB male / heavy / thin and MPFB classic male, front + three-quarter: /mnt/project-files/joined-beards/. Notes: character-creator.md "THE JOINED BEARDS". |
| 12i | **Fix the holes / clipping in the clothes** (mondo 11-02: "this tucked in shirt makes a hole in my waist. and adding the cowboy hat puts holes in my head near my hair ... Any clothes with collars look pretty bad. Holes around the shoulders, armpits, back", with his cowboy look export) | Fix clothes holes and clipping (`cmsg_01XWpxyTn3nnw98znVzKdFjs1vnk2Xw2CMPceqJgpz7HKm`) | **DONE** 2026-11-02 (runtime fix, no GLB rebake) | three-renderer.js: THE SKIN UNDER THE CLOTHES (skin hidden only where cloth really covers it, pulled in under cloth at the edges, kept where you can see past an open edge), THE CLOTHES UNDER THE CLOTHES (a shirt under an open coat no longer comes through the lapels), THE CLASSIC RESHAPE (Blender garments no longer shredded at collars / shoulders on the MPFB classic bodies). Checked on mondo's cowboy look from 12 angles with a hole detector + a sweep of the pack / Blender pieces. Before / after: /mnt/project-files/clothes-holes/. Known: pack tank tops on the classic bodies still tear at one strap; tucked shirt with no trousers shows tuck specks. Cowboy look BAKED 2026-11-02 at mondo's pick (his export: open greatcoat, collared shirt, belt, cowboy hat, full beard, pack jeans + ankle boots, Idle_11; bake-looks.js -> sprites.js RACE_CREATOR_LOOKS.cowboy.male). Notes: character-creator.md "THE SKIN UNDER THE CLOTHES". |
| 12j | **Tuck the Cowboy's shirt all the way + a belt height slider** (mondo 11-02: "his shirt still doesnt tuck all the way into these jeans and his belt is too low on his waist. Anyway we can add a height slider to the belt so it fits with many different pants?") | Tuck Cowboy shirt + belt height slider (`cmsg_01XWpxyTn3nnw98znVzKdFjsMY2urn7BRtK1v41tnmY9Rb`) | **DONE** 2026-11-02 (runtime fix, no GLB rebake) | three-renderer.js THE TUCK (wearTuckIn: a tucked top's band laid inside any trousers' waistband + belt, skin bones there) and THE BELT HEIGHT (appearance.beltHeight, creator CLOTHES > Belt row > Belt height, ±8 cm, wearBeltLift keeps the belt on the body and outside the trousers, waist bones). The Cowboy wears belt height 0.7. Before / after: /mnt/project-files/cowboy-tuck-belt/. Notes: character-creator.md "THE TUCK + THE BELT HEIGHT". |
| 12k | **Organize the creator menus** (mondo 11-02: "there are wings at the bottom but then there are wings in equipment or another tab ... male and female clothes scattered all throughout, it should be separated by male and female. Just organize all of the models better") | Organize the character creator menus (`cmsg_01XWpxyTn3nnw98znVzKdFjs9muCfNepb2BG9n8Je1UyTW`) | **DONE** 2026-11-02 (display only) | One tab per kind: CLOTHES (MEN / WOMEN switch; Tops ... Masks, Coats + capes holds the Outer / second outer / Cape layers, Shoes holds the Feet layer, Belts + ties) and ACCESSORIES (Wings = flapping + costume wings, Horns + antlers, Tails, Nails, Held items + gear); facial hair only under FACE; skins split women's / men's. Nothing removed, data categories unchanged, saved + race looks load as before. Notes: character-creator.md "THE SHELVES". Shots: /mnt/project-files/creator-shelves/. |
| 12m | **Dev tool: hide creator items** (mondo 11-03: "a devtool that let's me remove models like certain clothes and hairstyles from the character creator ... some hairstyles that are not as high quality as the others, and it would be easier for me to manually exclude them") | Add a dev tool to hide creator items (`cmsg_01XWpxyTn3nnw98znVzKdFjsE6qCSDuJdPKcb6uaqz2RNt`) | **DONE** 2026-11-03 (tool); his hidden list NOT baked yet | Settings > Developer > Creator Item Hider ON: a ✕ / SHOW on every hair style, facial hair, clothing piece, outer / feet / cape / wings layer pick, accessory, skin, eye colour, brows, lashes, idle pose; the bar on top of the creator = MARKS on/off (player view), HIDDEN LIST (SHOW each / SHOW ALL), EXPORT HIDDEN LIST -> `node bake-hidden.js <file>` -> sprites.js EW_CREATOR_HIDDEN. Nothing deleted; looks wearing a hidden piece load; RANDOM skips hidden picks. Notes: character-creator.md "THE HIDDEN PICKS". Shots: /mnt/project-files/creator-hider/. |
| 12n | **Creator tabs + clothes by body part** (mondo 11-03: "In the character creator, can we have tabs instead of one long list where i have to scroll through everything. And I want the clothes+accessories organized by body part like a typical rpg; head, torso, left arm, right arm, legs, footwear, etc.") | Organize creator clothes by body part (`cmsg_01XWpxyTn3nnw98znVzKdFjsKX6czX9LTgLV7CBZhLZTrW`) | **DONE** 2026-11-03 | The creator = 5 tabs (BODY, FACE, SKIN, HAIR, OUTFIT; the bar stays on screen while a tab scrolls). OUTFIT = 10 body parts (Head, Face, Neck, Torso, Back, Left arm, Right arm, Waist, Legs, Footwear), one kind at a time inside each (Hats + helmets, Tops, Coats + jackets, In the hand ...). All 568 shelved pieces placed, none removed; pairs (gloves, nails, sleeves, arm armour) on both arm tabs under BOTH ARMS; left / right from the piece's side in the bind pose. Display only (sprites.js EW_WEAR_SLOTS / EW_WEAR_GROUPS / wearGroupOf; shelves + categories + saved looks unchanged). Notes: character-creator.md "THE TABS + THE BODY SLOTS". Shots: /mnt/project-files/creator-tabs/. |
| 12o | **Rename creator picks** (mondo 11-03: "can i change the names of the models of the character creator? Or maybe in the same place where i can hide models in the creator? ... i need to access it from the character creator obviously") | Rename creator models in the hider (`cmsg_01XWpxyTn3nnw98znVzKdFjsDaYTWX2fFsP2h2VstJfUGi`) | **DONE** 2026-11-03 (tool); his names NOT baked yet | F2 in the creator (or Settings > Developer) opens the item hider; every pick it covers gets a ✎ beside its ✕: a rename box under the tile (SAVE NAME / ORIGINAL NAME / CANCEL, Enter / Esc). The bar = DEV · ITEM HIDER + NAMES: + RENAMED list (RENAME / ORIGINAL NAME each, ALL ORIGINAL NAMES), CLOSE (F2), EXPORT HIDDEN + NAMES -> Entropy_Wars_Creator_Picks_<stamp>.json -> `node bake-hidden.js <file>` -> sprites.js EW_CREATOR_HIDDEN + EW_CREATOR_NAMES. Display only (ids, catalogues, looks unchanged). Notes: character-creator.md "THE RENAMED PICKS". Shots: /mnt/project-files/creator-rename/. |
| 12p | **Viking boots + pants worn together, + a fabric choice for pack trousers** (mondo 11-03: "putting on the viking boots removed my viking pants, and vice versa. Also can we add the option to change the pants textures like cotton and leather") | Fix viking boots removing pants (`cmsg_01XWpxyTn3nnw98znVzKdFjsTeE9UWMCv3c9K3iS1uaHq2`) | **DONE** 2026-11-03 | CAUSE: the pack filed the viking boots, pants and tunic (and the EMT uniform pants + jackets) all under Suits, and normalizeWearList keeps one per category. FIX: sprites.js EW_WEAR_KIND (boots = shoes, pants = bottoms, tunic = tops, EMT pants = bottoms; also the renderer's layering cat, so the trouser legs come down over the boots) + EW_WEAR_PICK_AS_COAT (EMT jackets, winter coat pick as coats). Checked every other piece: no other boots / pants mis-filed (Domsjeans1 under Shoes really is a shoe). FABRICS: OUTFIT > LEGS > BOTTOMS, under a worn pack pair of trousers' colour: Original texture or any creator fabric (the Bottoms layer's tiles); appearance.wearFabric, three-renderer.js THE PACK FABRICS (fabric tile x the piece's own grey shading, repeat measured in metres from its UVs). MPFB bodies only like all pack clothes. Shots /mnt/project-files/pack-fabrics/. Notes: character-creator.md "THE PACK FABRICS". |
| 12q | **Pants inside or outside boots** (mondo 11-03: "Can we make pants fit inside boots or have the option for them to be inside or outside?") | Pants inside or outside boots (`cmsg_01XWpxyTn3nnw98znVzKdFjsAX2ogSpgP9tAuNgyFenVtL`) | **DONE** 2026-11-03 (runtime fit, no GLB rebake) | OUTFIT > LEGS > Bottoms and FOOTWEAR > Shoes + boots show "Pants + boots: OUTSIDE / TUCKED IN" while long trousers are worn with a boot whose shaft is over their hem (appearance.pantsTuck, default outside; sprites.js EW_BOOT_TOPS / EW_PANT_HEMS / pantsBootsWorn). OUTSIDE: the hem flares over the boot and the boot is drawn in under the trouser leg (the viking fur no longer pokes through jeans, row 12p's known case). TUCKED IN: the trouser leg goes inside the shaft, rides the boot's / shin's bones, the boot is drawn over it (coats still over the boot). All 29 pack boots + Blender Boots / High boots / Cowboy boots, 20 long trousers; MPFB bodies only. Kill-switch window.EW_DISABLE_BOOT_FIT. Known: a jeans fleck at the cowboy boot's stitched band when posed. Notes: character-creator.md "THE PANTS IN THE BOOTS". Shots: /mnt/project-files/pants-boots/. |
| 12r | **Layers 1, 2, 3 on the torso** (mondo 11-04: "there really needs to be some sort of layer system in the character creator. Like layer 1, 2, and 3. I dont like how i can only add an outer layer of coats") | Add clothing layers 1-3 to creator (`cmsg_01XWpxyTn3nnw98znVzKdFjsESatTKXLRmqYYFd7KreLBT`) | **DONE** 2026-11-04 (runtime, no GLB rebake) | OUTFIT > TORSO > LAYERS 1 · 2 · 3 (replaces the separate Tops + Coats + jackets kinds): three tabs from the skin out, each naming what it holds, each one pick, ✕ TAKE LAYER n OFF. LAYER 1 = shirt / top (the Tops pick). LAYER 2 = a SECOND shirt / top over it (new appearance.wear2; a Blender one takes the new top2 colour / fabric / print rows, a pack one its tint), OR any Outer pick (vests + jackets listed first), OR a pack coat. LAYER 3 = a coat (the second outer layer, coats listed first). Same keys as before, so old looks show their layers as they were. Renderer: wear2 laid over every Layer 1 top (z), under the coats. Clipping fixed: a shirt under a pack sweater showed at the sleeve seams + armpits (wearUnderCover: points on skin the upper garment hides, or whose tilted lines hit it, count as covered); a hoodie / sweater under an OPEN coat was cut full of holes down the chest (wearUnderOuter2: a point that looks out through the opening stays). Checked on MPFB male + female, 14 looks x 4 views, posed. Notes: character-creator.md "THE LAYERS 1 2 3". Shots: /mnt/project-files/creator-layers/. Known: an untucked Blender shirt shows a dark patch of the jeans' seat at the back (also worn alone, not from the layers). |
| 12s | **Icons on the creator tabs + body parts** (mondo 11-04: "i just want to add icons for the different tabs and wear to make it easier to navigate" + the SunGraphica Minimal Game Icons pack) | Add icons to character creator tabs (`cmsg_01XWpxyTn3nnw98znVzKdFjsPHwFVMqQ9bXY513NAkLYFt`) | **DONE** 2026-11-04 (UI only) | BODY / FACE / SKIN / HAIR / OUTFIT tabs get an icon over the name; OUTFIT's ten body parts are icon tiles in two even rows with a gold dot when something is worn there. 15 icons cut from mondo's full SunGraphica pack by bake-creator-icons.py, on R2 Assets/Icons/creator/, drawn as masks in the label's colour. Credit: EW_CREDITS ICONS. Notes: character-creator.md "THE CREATOR ICONS". Shots: /mnt/project-files/creator-icons/. |
| 12t | **TAKE ALL OFF per kind + a red CLEAR ALL** (mondo 11-05: "the button that says \"take all off\", can it only take off the category of clothes you have selected? And there should be another button that says \"Clear All\" and it should be red") | Split take all off and Clear All (`cmsg_01XWpxyTn3nnw98znVzKdFjs4FgV53bSwC4LA1NKgNL7bu`) | **DONE** 2026-11-05 (UI only) | TAKE ALL OFF = the open kind only, CLEAR ALL (red) = every piece of clothing. Notes character-creator.md "THE TAKE ALL OFF SPLIT". |
| 12u | **Strings on the pendants** (mondo 11-05: "all of the pendants in teh character creator need strings in attached to them that hang around the character's neck, make the string yourself") | Add neck strings to creator pendants (`cmsg_01XWpxyTn3nnw98znVzKdFjsA2w4yjRpH3jXzY9CsJundi`) | **DONE** 2026-11-05 (code, no model file) | Every OUTFIT > Neck > Pendants piece (cross, talisman, hagstone; any later pendant too) wears a cord built at run time: a rope pinned at the bail, pulled tight round the neck, out of the skin + the shirt the pendant hangs over, skinned to what it lies on. Fit checked on the MPFB bodies + sliders. Notes character-creator.md "THE PENDANT CORDS". |
| 12v | **Santa Clause look: coat, collar, belt, boots** (mondo 11-05: "santa claus has a lot of issues. His coat is all fucked up, the head opening is wayyyyy too wide and there is red clipping through the belt. I have pants tucked in toggles but the pants are still clipping through the boots.") | Fix Santa coat clipping (`cmsg_01XWpxyTn3nnw98znVzKdFjsLW3YxKjy4N5mdMWQ3TkM3A`) | **DONE** 2026-11-05 (runtime fit, no GLB rebake) | Every Blender coat on every MPFB body (three-renderer.js wearCoatFit, kill-switch window.EW_DISABLE_COAT_FIT): the collar comes in to the neck (never inside the skin or a shirt collar under it; the Santa stand collar was ~2.4x the neck), the cloth under the white bands / belt / buckle stays behind them and moves with them when posed (cloth wholly under a trim + the skin under it are not drawn), sleeve tops stay under the body piece, the coat stays outside the skin (the heavy body's shoulders showed in notches). TUCKED IN trousers stay inside tight boots (wearBootFit THE TIGHT BOOT: the medieval boot hugs the ankle, no room for the 1 cm stand-off). Checked: his Santa (heavy) + the same coat on plain MPFB male, his cowboy (greatcoat unchanged), demon, catgirl. Notes: character-creator.md "THE COAT TRIMS + THE COLLAR". Shots: /mnt/project-files/santa-coat/. Known: small skin specks through the pack trousers on the heavy shins (also with OUTSIDE, also before).
| 12w | **Collision between the MPFB bodies and the clothes** (mondo 11-05: "Can you not just add collision to all the mpfb bodies and clothes?") | Add collision between bodies and clothes (`cmsg_01XWpxyTn3nnw98znVzKdFjsRJYzgHjRXtmeoBaW2t94T1`) | **DONE** 2026-11-05 (runtime, every garment, no GLB rebake) | three-renderer.js THE CLOTH COLLISION: every cloth vertex of every worn piece (coded shells, pack + Blender wear, accents) gets an anchor on the body skin at fit time (bones + shape sliders + jiggle included, 5-40 ms once per clothes change); every frame the vertex shader skins the anchor with the body's own bones and pushes the cloth back into its band off the skin (never inside it, never further out than half the gap to the next layer); a second anchor at joints (outward only, off in creases). Layers get their own depth slot by how far they sit off the skin (polygonOffset by rank) = no flicker between shirt / coat / accents. Same code on the node renderer (?ew_gpu=webgpu). Frame time: same within noise (+1-3 % on a software GPU). Cloth inside the posed skin in the mocap idles: cowboy 213 -> 136, Santa 139 -> 121, vampire 18 -> 7, coded sword swing 233 -> 162 points. Arms out of the thighs = PR #920 (_ccArmClear). Kill-switch: window.EW_CLOTH_COLLIDE.x = 0 / ?ew_collide=0 / EW_DISABLE_CLOTH_COLLIDE. Notes: character-creator.md "THE CLOTH COLLISION". Shots: /mnt/project-files/cloth-collision/. Known: tight creases (seat when sitting, inner elbow when arms fold) still press cloth in: no push can clear a fold; a hand in a pocket still goes into the coat (hands are not cloth). |
| 13 | Creator step 4: skin / eye / brow picks from the packs (incl. skins03 zombie, alien, elf, white walker...) | Test MPFB2 bodies in the game | **DONE**, looks PR | 78 skins, 9 eye colours, 26 brows, 9 lashes, all CC0 (models-assets.md THE LOOKS). |
| 14 | Creator step 5: MPFB body as the creator default + credits list | same | **DONE**, default + credits PR | CREATE APPEARANCE / RANDOM / RESET and a new officer start on the MPFB body of the slot's gender; classic bodies stay one click away. Creator CREDITS section lists CREDITS.json by author (CC-BY first). |
| 14b | **Classic bodies with the MPFB head + skin** (mondo 11-01 09:44: "i like the old bodies, but i like the skin texture of the new bodies ... i also want the head of the new bodies on the old bodies") | Put MPFB head and skin on classic bodies (`…Wti4Bjhx5kFAAsKZ4FkzzY`) | **DONE**, classic-MPFB PR | Two new BODY buttons, MPFB CLASSIC MALE / FEMALE: bake-mpfb-classic.py reshapes the MPFB male / female below the neck onto the classic creator bases (within 1-3 mm; the classic normals carried over); MPFB head (face shapes), hands and feet stay, so every skin / eye / brow pick, the sliders and the pack clothes work (garments follow the reshape). Old MALE / FEMALE untouched. Not yet: the game plays no blinks / mouth shapes on any body (row 21). |
| 14d | Fix: MPFB CLASSIC shoulders folded + wrists pinched in poses (mondo 11-01 10:28) | same | **DONE**, idle-face PR | Joints now follow the reshaped skin (keep MPFB's place inside the limb); hands / feet re-seated on the reshaped wrists / ankles. |
| 14c | **Female chest choice** (same message: "remove the band from the female's chest model ... a nipple option and no nipple option") | same | **DONE**, same PR | "Chest" row (Band / Nipples / No nipples; Band gone 11-02 with the underwear, row 14e) on MPFB female + MPFB classic female (appearance.mhChest). The band is paint in the fixed look layer; Nipples leaves it out (the stock skins have nipples), No nipples also covers them with the skin just above. Works with every skin. |
| 14e | **No painted underwear on the MPFB bodies** (mondo 11-02: "Can we remove the black underwear from the mpfb body and mpfb classic body, it is messing up some of the other clothes") | Remove black underwear from MPFB bodies (`cmsg_01XWpxyTn3nnw98znVzKdFjsL3r6xGaowhJmhMBnC76mQv`) | **DONE** 2026-11-02 | The dark briefs / shorts / chest band were paint, not a mesh: in each body's skin sheet (the JPEG inside mpfb_<body>.glb) and in looks/look_fixed_<body>.png (painted over any picked skin). All 8 MPFB bodies + both MPFB classic bodies: the underwear pixels swapped for the body's own stock skin; the 5 fixed layers keep only teeth + tongue. bake-mpfb.py paints none on a rebake. The Chest row lost its "Band" choice (no band left to show): Nipples / No nipples. Before / after: /mnt/project-files/no-underwear/. Notes: models-assets.md "THE NO UNDERWEAR". |
| 15 | **The Meshy list for mondo** (solid pieces the packs and his R2 pieces don't cover) | Update Meshy list from creator gaps (`…2ZR9Eq91cmJWjnWTMNTfi9`) | **DONE** (list sent 2026-11-01) → **MODELLED BY CLAUDE ON MESHY 2026-11-03** (thread "Make Meshy models from the list", `cmsg_01XWpxyTn3nnw98znVzKdFjs9XEeetZo21YVMJLnhYMm2X`) → **WAITING ON MONDO** redo calls | Section 4: 46 pieces (4a), per race (4c). Before he makes the five maybe-pieces, Claude bakes the animal-pack head / ear targets on an MPFB body (4b). Cowboy hat + gun belt first (row 17). 2026-11-03 mondo: Claude makes the list itself through the Meshy API (his key, never stored in the repo): a concept image first (text-to-image, nano-banana-pro), his approval, then image-to-3D in Meshy's low-poly mode (the old `lowpoly` mode retires 2026-11-30; its replacement is Smart Topology `meshy-t2.5`, triangles, 2K PBR textures). Poly targets scale by size against the ~30k MPFB body (mondo: "closer to 30k"): badges / ear / phone ~2-3k, hats ~5-8k, heads / helmets / armour / packs ~10-12k, mermaid tail ~16k. 73 pieces done: 4a #2-46 (#1 cowboy hat is mondo's own; #2 also 02b thigh holster; #42 split into 42a tail + 42b dorsal fin) and 6b/6c #47-72. Changes mondo asked for at concept stage: the phone screen is blank / dark (lit in game), no strings / chains / cords on any piece (cross, totem, talisman, censer, hagstone, binoculars end in a solid loop). Files: /mnt/project-files/meshy/ (concepts/ + prompts, models/<num>_<name>.glb + Meshy preview, renders/ front / side / back, models_sheet_*.jpg). Raw Meshy GLBs (~5-10 MB, PNG textures): run optimize-assets.js before R2. NOT wired into the game (only on his ask); fitting = row 16. Redos 11-03 on mondo's calls: 56 cup, 33 grey alien (matte concept), 40 moth wing, 44 wolf tail (clumped fur), 31 neck bolt (one-ended post). #58 playing cards DROPPED (mondo will use an asset pack). #49 bullwhip: Meshy made the handle only; Claude built the lash in cloud Blender (1.8 m tapered braided tube, 8 sides x 90 rings, cracker tip) on a 21-bone chain (whip_handle + whip_lash_01..20) so it can be animated like a real whip: models/49_bullwhip_rigged.glb (script meshy/build_whip_lash.py). |
| 16 | Fitting Meshy pieces onto MPFB (pin hats/horns to Head, weight tails/wings, sway bones, merge to one mesh) | Cowboy + cowgirl test (`…W8jcB8gBU1u9oGRN2t3LDe`) | **DONE** (2026-11-03): 71 Meshy pieces are creator picks | bake-clothes.py SOLIDS: mondo's own piece (.blend/.fbx + his textures, nothing generated) levelled, centred on its crown, fitted per body (hat line between eyes and crown, tilt, ease) and pinned to Head; written as a pack-wear GLB (`ewb_<id>.glb`, `solid: true`). First piece: his cowboy hat (wear/cowboyhat → `ewb_cowboyhat`, Hats). Horns / tails / wings still to do. Notes: models-assets.md "THE SOLID PIECES". 2026-11-01 THE WEAR TINT (thread `…4STDXXsdJruGdgZnuVKB7Y`): the hat and every pack piece (clothes, shoes, hats, wear) take a picked colour over their own texture's shading, or keep their original colours (appearance.wearTint, exported + baked with the look). Notes: character-creator.md "THE WEAR TINT". 2026-11-03 THE MESHY PIECES (thread `…K8utQGWVu1m4EcXH3NTrHU`, PR see log): `bake-meshy.py` (cloud Blender, MPFB) fits every piece of 4a + 6b/6c (but the whip #49, left to the spell side, and #58 dropped) on the five MPFB bodies as `ewm_<key>.glb` (solid, own texture + the wear tint): hats/helmets/crowns on Head; 7 creature heads (33-39) on Head with the head skin, hair, facial hair and eye pack hidden; badges/pendants/collar on the chest; belts + hip pieces on the hips; breastplate, shoulder pads, pauldrons (#19 split), gauntlets, greaves, bands on their bones, pairs mirrored; back gear on the spine; lizard/shark/wolf tails on sway chains; hooves + beast feet over hidden feet; mermaid tail over hidden legs (+ trousers/shoes hidden); 12 props in the right hand on THE GRIP's seat, the hand closed round them. New creator tabs: Armour, Creature heads, In the hand, Badges + jewellery, Back gear, Ears/feet/fins. Meshy models stay the unit defaults. Shots: /mnt/project-files/meshy-creator/. Notes: models-assets.md "THE MESHY PIECES". 2026-11-03 THE WORN HATS + THE BAND TINT (thread "Retexture the cowboy hat with Meshy", `…TG6PxTW2fPvGYipM6zMPvg`): Meshy Retexture painted his hat on his own UVs (mesh untouched); mondo picked F (worn dark) + H (worn tan) -> `ewb_cowboyhat_worn` / `ewb_cowboyhat_worntan` beside his original; all three hats' bands are their own primitive with their own colour row (wearTint['<id>:band']). Notes: models-assets.md "THE SOLID PIECES". |
| 17 | One full test character from parts beside its current Meshy model (report suggested the cowboy) | Cowboy + cowgirl test (`…W8jcB8gBU1u9oGRN2t3LDe`) | **DONE** (2026-11-01) → **WAITING ON MONDO** go/no-go | Cowboy = MPFB classic male, cowgirl = MPFB classic female, in his cowboy hat + pack/creator clothes, revolver in hand; replaces their battle look. Edit in the forge, EXPORT DEFAULT LOOK, `node bake-looks.js <file>` bakes it into sprites.js RACE_CREATOR_LOOKS (the path for every race). USE ORIGINAL MODEL keeps the Meshy model per slot; `EW_DISABLE_RACE_LOOKS` all. SHOW ORIGINAL MODEL (stage toggle, 2026-11-01) puts the Meshy model on the creator stage as a reference, nothing saved. Gun belt (Meshy 4a #2) not made yet: the coded belt stands in. Notes: character-creator.md "THE RACE LOOKS". |
| 18 | Creature bodies on the MPFB body: the 17 races in section 4c "Creatures on a human body" (heads with a jaw bone, mermaid tail, hooves / clawed feet, tails) + coloured / fur / scale / stone skins | cmsg_01XWpxyTn3nnw98znVzKdFjs3hjMkk9659Nd5NvLKbiEMb | **STARTED** (werewolf pilot 2026-11-03: MPFB hair editor whole-body fur shell `ewf_fur` + wolf head target + baked werewolf look; Meshy stays the default) | Each creature that needs its own proportions gets a baked preset body (bake-mpfb.py BODIES macros + FIT_FROM, see row 27).  After row 17. Pieces = Meshy list 4a + the 4b checks. Insect, ape, robot and other non-human bodies keep their model (4e). |
| 19 | Grow the creator: body type, head, skin, ears, horns, tail pickers; a saved look per race | none yet | **NOT STARTED** | After rows 11-18. |
| 20 | Wire a race to an MPFB/creator look instead of its Meshy file | Make new character models from the creator (`cmsg_01XWpxyTn3nnw98znVzKdFjsM1PMCb4Vp2NHAibpUZUW2t`) | **BATCH 1 BAKED** 2026-11-02 (mondo: "make new character models for a batch of about 15, using the character creator. Do the ones where you know all the necessary parts of the outfit and sliders will allow you to make it look good") | 19 looks / 17 races baked with bake-looks.js (RACE_CREATOR_LOOKS): men in black, politician, professor, priest (M), mad scientist (M + F), conspiracy theorist, chef, gangster, telepath (M + F), vampire (F), halfdemon (M + F), superhero (M + F), ringmaster, santa clause, cult leader (+ the cowboy from row 17). Skipped (a part is missing or would not look right): popstar (no clean white top / white heels), luchador (mask + singlet prints don't match), nun (cross pendant, Meshy 4a #28), wizard M + F (no hooded robe; frock coat + mini skirt), demon princess (corset + slit gown), every creature race (row 18). Long coats / robes idle on Idle_11 (Upright). Side-by-sides + clipping sheets: project files race-looks-batch1/. USE ORIGINAL MODEL / EW_DISABLE_RACE_LOOKS bring any Meshy model back. Notes: character-creator.md "THE RACE LOOKS, BATCH 1". |
| 20b | **Meshy stays the default; the creator opens on every unit** (mondo 11-03: "Let the character creator be available to all units so i can make custom models for them. Don't get rid of the old models, the old models should stay the default until i say so or we have all new characters models through the character creator. So even the cowboy, its default model should still be the meshy model" + "make sure that custom cowboy is still saved and there as an option") | thread "Open the creator to every unit" (`cmsg_01XWpxyTn3nnw98znVzKdFjsMws3JuYTpLfBdet2oBcMzq`) | **DONE** 2026-11-03 | Every race (and every CPU) wears its own Meshy model / sprite again; the baked RACE_CREATOR_LOOKS rows (row 17 cowboy + cowgirl, row 20 batch 1) are kept as SAVED LOOKS: forge > a slot > GEAR > CHARACTER CREATOR shows USE THE SAVED <RACE> LOOK on those races, CREATE APPEARANCE / RANDOM on every race (sprite-only races too: the stage stands the creator body). USE ORIGINAL MODEL drops the slot's look; RESET TO SAVED LOOK; EXPORT RACE LOOK (was EXPORT DEFAULT LOOK) on every race, bake-looks.js takes any race. sprites.js `EW_RACE_LOOKS_ARE_DEFAULT = false` (or `window.EW_RACE_LOOKS_ARE_DEFAULT = true`) is the one switch that makes the saved looks the default again: mondo's call only. Notes: character-creator.md "THE MESHY DEFAULT". |
| 20c | **Assign + export many looks at once** (mondo 11-03: "one button should be to assign the created character to the character (not the same as saving the character) and one button should be to export all newly assigned created characters so i can give to you to bake in") | thread "Export all assigned creator characters" (`cmsg_01XWpxyTn3nnw98znVzKdFjsBk29kZJCGiW8A2haK7hFfN`) | **DONE** 2026-11-03 | Forge creator: ASSIGN TO <RACE> ♂/♀ (localStorage `ew_assigned_looks`, one per race + gender) + EXPORT ALL ASSIGNED (n) = one `entropy-wars-race-looks` file with every assigned look not already baked; `node bake-looks.js <file>` bakes them all. Chips NEW / EXPORTED / IN THE GAME, ✕ unassigns. 11-05: pressing a chip LOADS that look into the creator (thread "Load assigned race looks from creator buttons"). Notes: character-creator.md "THE ASSIGNED LOOKS" + "LOADED". |
| 21 | Mouths: drive visemes/jaw from the dialogue text crawl (no audio) | none yet | **NOT STARTED** (low priority) | Shapes already exist on MPFB bodies. The IDLE face (blinks, glances, brows, faint smile, jaw breath) is DONE (row 21b). The face lab's TALK (row 21c, three-renderer.js EW_FACE_LAB `phonemes`) already turns text into visemes on the creator stage; wiring it to the dialogue crawl is what is left. |
| 21c | **Face lab** (mondo 11-11: "experimental dev mode where i can mess with the mouth and eye animations ... open their mouth and let them talk and roll their eyes and laugh and moan and cry and scream ... I just wanna see what the capabilities are") | Build a face animation dev mode (`cmsg_01XWpxyTn3nnw98znVzKdFjsUcdJdAgiFAsLGT1fwx9Zqd`) | **DONE** 2026-11-11, hidden | Settings > Developer > Face Lab or `?facelab=1`: FACE LAB button in both creators opens a window over the stage: 36 moves (mouth / eyes / feelings), TALK reads a typed line into visemes (the row 21 idea, working on the stage), 67 raw sliders, head turns, beards follow the jaw. No Blender needed: all 10 MPFB bodies carry the 67 shapes + teeth + tongue. Classic bases + Meshy race models have none. Notes character-creator.md "THE FACE LAB". |
| 21d | **Meshy remake into separate clothes + expressive heads** (mondo 11-12: "Is meshy capable of making separate parts/clothes, with their new models? ... take the old meshy models for the units and remake them ... get their clothes and possible their heads to wire them up with the makehuman mouth and eye stuff") | Assess remaking Meshy units with separate clothes and expressive heads (`cmsg_01XWpxyTn3nnw98znVzKdFjsWPGBdEGhSiVfhBBZnXMNqv`) | **PILOT BUILT IN BLENDER** 2026-11-12 (mondo: "go") → mondo 11-12 picked **ROUTE 2** ("i like route 2 better ... try it with a couple more different characters") → 3 units built → **WAITING ON MONDO** (go on wiring into the game / more units) **IN THE GAME 11-12 (mondo "Go"):** `bake-outfit.py` (repo root) turns a T2 a-pose remake into creator pieces in the compact wear layout, solid, fitted on all five bodies: `ewm_t2cowboy_hat/outfit`, `ewm_t2knight_outfit`, `ewm_t2wizard_hat/outfit` (Armour + Hats tabs). sprites.js `RACE_REMADE_LOOKS` (cowboy male = his saved look's body + face with the remade clothes; knight female + wizard male = pack hair, light face shaping) + forge buttons USE THE REMADE <RACE> LOOK / REMADE LOOK. Meshy models stay default; the saved cowboy look stays. Seen in the forge stage (WebGL2 headless); NOT yet seen in a battle. Open: softer than the originals, knight/wizard faces only lightly shaped, capes/skirts no sway (leg weight shared), small boot pokes through the wizard robe, the default idle of knight/wizard crouches a creator rig (looks use Idle_11). Notes: models-assets.md "THE MESHY OUTFITS". FIXES 11-12 (his first look): the remade button now shows on knight + wizard (it was gated on a saved look); boots stiff on the walk, spurs laid flat. ROUND 3 11-12: wizard robe points (sleeve test) + knight calf slivers (whole leg segment hidden) fixed; wizard elbows unconfirmed. ROUND 4 11-12: wizard boots through the robe front fixed (the cloth over a leg follows that leg; models-assets.md Round 4). WAITING ON MONDO: his look at the three in game, then which units next. | Checked on the live API with the cowboy (85 credits). Today's cowboy GLB is one fused mesh. (a) Image to 3D `model_type: smart-topology`, `ai_model: meshy-t2`, `texture_model: meshy-n1`, `pose_mode: a-pose`, fed a front render of the old unit: one GLB object but ~15-30 loose shells = hat, trousers, each boot, belt, buckle, holster, gun, hands, eyeballs; coat + shirt come as ONE shell and the head sometimes fuses into it (varies per run). `meshy-t2.5` does NOT separate (body fused, only hat / hands / gun loose). (b) `meshy-7.1` + Auto Split (`POST /openapi/v1/print/split`, `mode: by_parts`, a prompt naming up to 10 parts, `keep_texture: true`, 10 credits; not for T2 models) cuts named parts (hat, head, coat, shirt, jeans, boots, belt) as 12 objects, but they are closed print solids, ~600k faces, need a remesh. Neither gives layered garments: no body under the clothes, a coat is a hollow shell. A-pose output lines up with the MPFB male at one scale (rough unfitted mock-up in project files `meshy-parts-20261112/`). HEADS: a Meshy head has a sealed mouth, no teeth / tongue / eyelids, so MPFB's 67 shapes cannot drive it properly; the path is the MPFB head made to look like the unit (face sliders / custom shape + pack or Meshy hair / beard / hat pieces), which keeps all 67 shapes. Fitting = bake-meshy.py style (shrink to the body, weights from the body, hide skin under it). PILOT (stills only, not in the game; project files `meshy-parts-20261112/` cowboy_pilot_bodies.jpg + cowboy_pilot_faces.jpg, scripts/build.py + r2.py): ROUTE 1 = the cowboy's own GLB, faces weighted to Head cut away, the mpfb_male head + neck (0.93 scale, all 67 shapes) bound to his Head / neck bones with hair, `ewb_beard_full` (shapes copied from the nearest skin) and `ewb_cowboyhat_worn`, skin tinted to his hands; outfit unchanged. ROUTE 2 = the T2 a-pose shells (hands / eyes / hat dropped, head cut off the coat shell) at scale 1.9 on mpfb_male, the body's arms posed down the sleeves, weights copied from the posed body, clothes un-skinned back to the rest pose, skin hidden under them. Both pose and take expressions. Open: the head is the stock MakeHuman face, not yet made to look like him. ROUTE 2 ON THREE UNITS (cowboy, knight female, wizard; `route2_three_characters.jpg`, scripts/unit.py = one general script, gen2.py = the Meshy call, 15 credits a unit): scale from the Meshy eyeballs (two tiny shells) to the MPFB eyes (verts the blink shapes move); the shell holding the face has its skin flood-filled away from the eye zone (colour within 0.20 of the face tone), so the collar stays whole and the body's own skin shows in an open collar; leftovers above the eyes = hair kept as a wig, below = dropped; skin-coloured shells at the arm tips = bare hands, dropped for the MPFB hands; hats / hair sized to the MPFB head and pushed 8 mm outside the scalp; body arms + legs aimed down the Meshy sleeves / boots before weights are copied; body skin hidden wherever a ray along its normal (7 cm out, 5 cm in) meets a piece, hands / feet all-or-nothing at 35 % covered (gauntlets, boots). Known: Meshy T2 gives high hairlines (knight) and no fringe under a hat (wizard): pack hair would be better; robe skirts / capes take leg weights (no sway yet); faces are stock. Meshy stays the unit default (row 20b). |
| 21e | **The Meshy remake plan: the rest of the roster + accurate faces** (mondo 11-12: "make a plan doc for future sessions to continue this process for the rest of the roster ... make the models more realistic and iron out the kinks ... get the faces a little more accurate") | same thread as 21d | **PLAN WRITTEN 2026-11-12; FACE PILOT DONE on the cowboy 11-12** (bake-face.py, `cowboyFace` + skin `ew_face_cowboy` on the remade cowboy look; character-creator.md THE UNIT FACES); first batch = demo starters: **BATCH ONE CLOTHES DONE 11-12** (zombie F, catgirl F, robinhood M, quarterback M; thread `cmsg_01XWpxyTn3nnw98znVzKdFjsGV8yg5cG5Z1QyFywBdAzvT`; faces next, then mummy + angel; djinn refused by Meshy's safety check) | `docs/notes/meshy-remake-plan.md`: the per-unit recipe, THE LOOK CHECK, kinks solved + open, the FACE pilot (custom head shape + custom skin per unit from its own Meshy head, the PR #1134 mechanism; unproven, cowboy first), roster groups + batch order, status table. WAITING ON MONDO: face pilot yes/no, first batch. **11-13: the rest of group A is split over three threads (meshy-remake-batches.md); batch 1 of 3 first pass shipped: 19 looks, creator headgear / props / wings first, status in meshy-remake-plan.md section 8.** |
| 21b | **Idle face** (mondo 11-01 10:18: "yes lets add the idle blinking and movements") | Put MPFB head and skin on classic bodies | **DONE**, idle-face PR | Every MPFB body (classic MPFB too) plays its own ARKit shapes: blink every 2-6 s, eye glances, brow drift/lift, faint smile, jaw breath. Cosmetic, per screen. Kill switch window.EW_DISABLE_FACE_IDLE. |
| 22 | Credits screen built from CREDITS.json | thread "Build a real game credits screen" | **DONE** (2026-11-01) | Main menu → CREDITS (map.js `_renderCredits`, data.js `EW_CREDITS`); the CREDITS.json authors moved there out of the creator. Any new CC-BY asset: bake-mpfb.py writes it into CREDITS.json and the page shows it. |
| 23 | Races that keep their own model (no parts): the row's original one-offs (dino, dragon, kaiju, kraken, Nessie, jellyfish, starfish, deep-sea fish, voidweaver, Civic, seraphim x2, Occulus, unicorn, chess) + insects, apes, robots and other non-human bodies (full list section 4e; a recommendation, mondo can overrule) | — | **No rebuild planned** | Can still get sway bones for tails/tentacles/wings. |
| 24 | **Props in the hands + worn equipment** (section 6): spells hold their weapon (sword, shield, gun) instead of the board-sized prop; finishers stay big; any gear (jetpack...) worn on any model, pinned to a bone | Use Meshy props in spells and whip crack (`cmsg_01XWpxyTn3nnw98znVzKdFjsKGchNRvDm7p9VY8hiiSC75`) | **SPELLS + GEAR DONE** 2026-11-03 | The Meshy pieces #47-72 are on R2 `Assets/props/` (optimize-assets.js --size 512: 157 MB -> 5 MB, shipped under their plain names). **Spells (6b):** 12 new `_WPN_MODELS` rows (potionFlask, scalpel, wrench, blowpipe, phone, handMirror, camera, milkCookies, cup, halo, wand, staff) + `whip`; three-vfx-effects.js `_HELD_PROPS` puts the prop in the caster's hand bone on the cast's windup beat (ThreeRenderer.unitHoldProp: THE GRIP's seat, the creator body's fingers curl for the cast and open after; the palm of a Meshy hand), held through the launch, gone just after the hit. 18 spells: Acid Flask / Antidote / Chain Reaction (flask), Vivisection (scalpel), Repair (wrench), Poison Dart (blowpipe), Doomscroll / Ratio'd (phone, its blank screen lit), the four mirror spells (mirror), Out of the Dark / Eyewitness (camera, the flash fires), Milk and Cookies, Dosed (cup), Broken Halo, Crack the Whip; the wizard's casts point the wand (not finishers). Acid Flask + Broken Halo throw the same model (it leaves the hand on the bolt). **Crack the Whip:** `bullwhip_rigged.glb` in the hand; its 20 lash bones are posed in code every frame (hang, drawn back over the shoulder, a loop rolled down the lash, the tip snaps at the target with a flash + sparks as the sound wave leaves, then it drops in a dying wave). Online: all of it rides the relayed windup / bolt beats (RULE #2), nothing new in state. **Gear (6c):** three-renderer.js `UNIT_GEAR_WEAR` wears the 12 pieces while `unit.equipment` carries them, placed off the bone's own skin in the bind pose (jetpack on the back of the chest, binoculars + pendants on the chest, walkie / totem / flare gun / spyglass / censer / dowsing rod at the hip, grapple gauntlet on the right forearm, Echo Band sized round the left upper arm). Off switches: EW_NO_HELD_PROPS, EW_NO_GEAR_WEAR. Not done: the 6a weapons that still float beside the caster (swords, shield, spear...) — guns already ride the hand (FX-2); staff has no spell yet (mondo's pick); #58 cards dropped. Notes: spells-vfx.md "THE PROPS IN THE HAND". |
| 25 | **AAA creator, phase 1: face sliders** (mondo 11-02: "a standard AAA video game character creator where you can control the size of the eyes and the lips and everything") — 45 MakeHuman face modifiers in 8 FACE tabs (Eyes, Brows, Nose, Mouth, Jaw + chin, Cheeks, Head, Ears + neck) on every MPFB head | Make the character creator AAA-grade (`cmsg_01XWpxyTn3nnw98znVzKdFjs8DoZvWaZte6K7uACSkjWtg`) | **DONE** (2026-11-02, face sliders PR) | Section 7. Proof: project files `aaa-creator/face_sliders_proof.png`. |
| 26 | **Phase 2: true MakeHuman body sliders** — Weight + Muscle macros (female thick / athletic / thin without new GLBs) + 12 body details (shoulders, V-shape, pecs, belly, glutes, thighs, calves, arms, hands, feet, bust spacing / height) | same | **DONE** (2026-11-02, mondo picked "Both": presets AND sliders) | Presets: MPFB FEMALE HEAVY / FEMALE TALL THIN / FEMALE SHORT (bake-mpfb.py BODIES female_*, wear the female's clothes fit via _FIT_D, no garment rebake). Sliders: BODY > Body shape on every MPFB body: Weight + Muscle (MakeHuman macros, gender-matched, gain 1.4 / 1.25) + Shoulders, V-shape, Chest muscle, Belly, Glutes, Thighs, Calves, Upper arms, Bust spacing / height (female). Known: Muscle +100 shows two small specks through a tight tee. |
| 26b | **Sliders too weak on the MPFB bodies** (mondo 11-02: "most of the sliders dont really work for the mpfb body, only the mpfb classic body?") | Make creator sliders work on MPFB bodies (`cmsg_01XWpxyTn3nnw98znVzKdFjsT25kniS2k3Qv23kaufMjpY`) | **DONE** 2026-11-02 | Measured: every slider moved the same mm on every MPFB body; MakeHuman's +-1 is only mm for most of the face, and the tall bodies (heavy, thin, female tall thin) got ~25 % less after the stage shrinks them. Now each slider's ends are stronger (SHAPE_GAIN per slider, toned down where it tore) and scale with the body's height, so the same slider = the same change everywhere. Before/after: project files creator-sliders/. Notes: character-creator.md "THE SLIDER STRENGTH". |
| 26c | **Lip colour + one Eyes tab** (mondo 11-03: "still not seeing a way to change the lip color? There are different makeups in the skin tab, but what if i just want to change the lips specifically? Also I think it's weird how there is an eyes tab, but then there is another make human skin and face eyes tab, all of those settings need to appear together") | Add lip color and merge eye tabs (`cmsg_01XWpxyTn3nnw98znVzKdFjsU4RSSvDHthBZbp6WaVbawF`) | **DONE** 2026-11-03 | MPFB bodies: FACE > MOUTH > Lip colour (Skin's own / Pick a colour, appearance.lipTint + the existing lipColor), painted on the lips only (sprites.js EW_MH_LIPS outline read off the pack's lipstick skins; three-renderer.js tintLips keeps the skin's shading and replaces a skin's painted lipstick). FACE > EYES now holds the eye sliders + Eye colour + Lashes; FACE > BROWS the brow sliders + Brows; the old MakeHuman skin and face block is just SKIN (+ Chest), under the facial hair. Nothing removed, same saved keys. Before/after: project files creator-lips-eyes/. Notes: character-creator.md "THE LIP COLOUR + THE ONE EYES TAB". **Pass 2 (11-03, mondo: "There are still 2 brows tabs. And why can i not just pick a skin color under the skin tab? ... Everything that can possibly have one needs a tint/color picker"):** every tab walked and shot (project files creator-usability/); each setting in one place; Original colours / (Same as hair) / Pick a colour rows + picker for Skin colour (first under SKIN), Iris colour, Lash colour, Brow colour (appearance.skinTint / eyeTint / lashTint / browTint, three-renderer.js tintSheet / tintLayer); "MakeHuman hair" renamed "More hair styles". |
| 27 | ~~Phase 3: leg / arm / torso length sliders that move the skeleton~~ | same | **DROPPED** (mondo 11-02: "works for me") | Most of the roster is regular people (Height + the shape sliders cover them). The creatures that need other proportions (long-thin: grey, martian, mothman, eagleman; short-squat: goblin, machine elves; long-armed heavy: werewolf, minotaur, krampus, goatman, giant, Frankenstein) get their own BAKED preset body in row 18, like the female presets (bake-mpfb.py BODIES + FIT_FROM). |
| 28 | **Phase 4: head shapes + community targets** — oval / round / square / heart / diamond / triangle picker; CC0 nose / cheek / ear extras; creature heads + muzzles (jaldmic CC-BY: bear, cat, fox, lion, rabbit, dog, horse, donkey heads; feline / canine / reptile / shark mouths; elf, cat, bunny ears) for row 18 | same | **STARTED** (wolf head `wolfHead`, jaldmic CC-BY, slider "Animal head", 2026-11-03 cmsg_01XWpxyTn3nnw98znVzKdFjs3hjMkk9659Nd5NvLKbiEMb; CAT EARS `catEars` (titleknown CC0) + `felineEars` (jaldmic CC-BY) on OUTFIT > Head > Ears, 2026-11-03 thread "Find cat ears in character creator" cmsg_01XWpxyTn3nnw98znVzKdFjs4LP2aDSssmVADtBWvpRJFh; notes character-creator.md "THE SHAPED EARS") | CC-BY ones go in CREDITS.json + EW_CREDITS. |
| 29b | **Face presets from MakeHuman community characters** (mondo 11-03: "can you point me to some resources or websites or asset packs where i can get makehuman face presets? Or download a few yourself?") | Make attractive default MPFB faces (`cmsg_01XWpxyTn3nnw98znVzKdFjsTK693FhAsFAaLac9qQ24at`) | **IMPORTER DONE** 2026-11-03; presets baked 2026-11-03: Warrior ♀, Gnome ♂ (CC0) + 27 FaReT faces (GPL-3, mondo took the risk) | `node bake-faces.js <file.mhm|mpfb preset.json> [--author --license --source --label --gender]` maps a character's face modifiers onto the FACE sliders (value / SHAPE_GAIN) and writes sprites.js EW_MPFB_FACE_PRESETS; the creator shows each as a FACE button next to DEFAULT / NEUTRAL FACE; the credits page lists their authors. Body macros (gender / age / ethnic mix) and face modifiers with no slider (head shapes, lip extras) do not carry. Sources: the MakeHuman user-contributed asset repository (www.makehumancommunity.org, its community services were offline 11-03), MakeHuman 1.2's Community tab, itch.io (Sam). The 64 packs and MPFB hold no .mhm. Downloads: a full-network thread drops files in project files mhm-faces/. Notes: character-creator.md "THE FACE PRESETS". |
| 29 | **Phase 5: AAA polish** — per-tab RANDOM, face presets to start from, symmetry off (left / right sliders), teeth shapes (6 CC0), high-poly eyes | same | **NOT STARTED** | Optional. |
| 29c | **MakeHuman Eye Texture Pack** (mondo 11-03 uploaded 36 eye PNGs to R2 looks/eyes/eyetextures/: "please add them to the character creator") — also delivers row 29's "high-poly eyes" for these picks | Add MakeHuman eye textures to creator (`cmsg_01XWpxyTn3nnw98znVzKdFjs7W6vFfwSycTwHZnSzPuAA5`) | **DONE** 2026-11-03 | FACE > EYES > Eye textures: 31 picks (plain, bloodshot, cat eyes, all black) on every MPFB body, worn by MakeHuman's high-poly eye mesh at the PNG's full 1024 px with its normal map; Iris colour recolours them. bake-eyes.py -> eye_proxy.json. Stock eye colours unchanged. Notes: character-creator.md "THE EYE PACK". Shots: project files creator-eye-pack/. |
| 29d | **MakeHuman system eye + hair materials** (mondo 11-03: "can we download the system_eyes_materials 1 through 3 and system_hair_materials 1 and 2 from this page, if we havent already, and implement them in the character creator?") | Add MakeHuman eye and hair materials (`cmsg_01XWpxyTn3nnw98znVzKdFjs2eU4GhvNr32EQMgwh3CaDk`) | **DONE** 2026-11-03 | Before: only system_hair_materials01 was downloaded (mhpacks), none wired. Now all 5 packs in mhpacks/. FACE > EYES: 3 new rows (Eye materials: human 13, non-human 19, various 20 = CC-BY, credited) worn by THE EYE PACK's mesh (same key mhEyes; 5 PNGs without a clear cornea got the stock cornea alpha). HAIR > Hair texture (only on Bob 01/02, Braid 01, Long 01, Ponytail 01, Short 01/02/04): 67 recolours in their own colours (appearance.hairMat); Hair colour shows again on Style's own. Notes: character-creator.md "THE EYE + HAIR MATERIALS". Shots: project files creator-mh-materials/. |
| 29e | **Hair that looks like hair** (mondo 11-05: "why do so many of the hairstyles look like shit? They look like shiny rubber gloves. Are they missing textures or something?") | Make hairstyles look like hair (`cmsg_01XWpxyTn3nnw98znVzKdFjsPzjxyn8vpgfmX2CWvCMa3w`) | **DONE** 2026-11-05 | Cause: bake-mpfb.py --hair-styles shrank every pack texture to 512 px (the packs ship 1024-3600) and dropped the 30 normal maps; the creator gave every style one MeshStandard roughness 0.55 (a round plastic highlight + the stage's lilac rim); ~10 styles are one sculpted shell painted a flat colour with collapsed UVs (Hair 05/06/11/12/13/14, Bobcut, Wavy bob, Anime hair). Fix: bake-hair-tex.py re-packs all 70 GLBs with their own diffuse at up to 1024 + their own normal map (mesh untouched); three-renderer.js THE HAIR SHADER (strand-direction anisotropic highlight tinted by the hair colour, alpha-to-coverage tips, 3D strands on the flat shells: sprites.js `strands`). 11-05 pass 2 (mondo: "fix it everywhere"): the same hair material on the board, the HQ walk, the team room, finisher actors, holograms and body doubles, classic + WebGPU (THE HAIR EVERYWHERE). Notes: character-creator.md "THE HAIR SHADER". Shots: /mnt/project-files/hair-look/. Better free hair: none beyond the MakeHuman packs (all 70 used); next real step = grow styles with the MPFB hair editor in cloud Blender and bake them to cards. |
| 29a | **Good-looking default faces** (mondo 11-03: "are there any references for people making attractive and good looking faces with these make human models? ... Can you make male and female faces on the mpfb bodies that are good looking that we can use as a default?") | Make attractive default MPFB faces (`cmsg_01XWpxyTn3nnw98znVzKdFjsTK693FhAsFAaLac9qQ24at`) | **DONE** 2026-11-03 | sprites.js EW_MPFB_DEFAULT_FACES (male / female, existing face sliders only, tuned on screen front / three-quarter / profile). A new MPFB look starts on its gender's face (CREATE APPEARANCE, the mirror's new look + RESET, a body switch while the face is untouched or still a default face); FACE > DEFAULT FACE / NEUTRAL FACE swap it. Never applied by normalize, so saved looks and every baked race look keep their faces. Shots: project files default-faces/. Notes: character-creator.md "THE DEFAULT FACES". Left as is: the MPFB bases rest with the lips slightly parted (teeth line shows) and the stock skin / eyes; both are outside the sliders. |
| 29f | **Pictures on every creator pick + one eye list + creator QoL** (mondo 12-21: "can we make preview images of all the stuff like the hair and the eyes? otherwise im just playing a complete guessing game") | thread "Add previews to character creator choices" (`…DWsW9nLLkAhxc7wyerLn9w`) | **DONE** (this PR): photo tiles from baked sheets (`bake-creator-thumbs.js`), eyes one list, hair one list short to long, picks above sliders, hover photo, undo / redo / last saved, wearing-now strip, wide creator, real names | A new pick gets its picture in the same PR (character-creator.md "THE PICK PICTURES"). |

Weights to keep in mind: an MPFB body is ~2.5-2.9 MB with the face shapes; three builds a ~16 MB GPU morph texture per
body type the first time a face moves.

---

## 4. The Meshy list (FINAL, 2026-11-01 — per race, gaps only)

**How it was made (2026-11-01, thread "Update Meshy list from creator gaps"):** every current model was looked at in
the renders (`character-models-plan/every_model_00..06.jpg`, front / side / back), its parts listed, and everything the
creator already has was struck off:
- **Bodies + skins:** 5 MPFB bodies + 2 MPFB classic bodies, 78 stock skins (incl. zombie, grey, green alien, elf,
  white walker, Dr Manhattan blue, tigra / black fur, baboon, orc).
- **Pack pieces (render-checked on the MPFB bodies, row 11):** 476 garments incl. wizard / witch / chef / Santa / top /
  bowler / trilby / patrol / newsboy hats, 14 helmets (motorcycle, skull, templar, horned, M1, KZ45 military, pith...),
  hero masks + hoods, monk robe + hood, plague doctor, gas mask, bandana, "bag on head" sack, goggles, headset, beards,
  gloves, hand claws, faun / minotaur / demon / longhorn / gazelle / unicorn horns, antlers, devil / tigra / cat / fluffy
  tails, dragon / butterfly / bone / fairy-moth / dragonfly wings, hero suits, sci-fi armour (Helios / Jupiter7 /
  Guardian), Mars suit, wizard robe, gowns, suits, EMT, coveralls, tactical vest, bow, sword, war hammer, guns.
- **mondo's own Meshy pieces already on R2:** single angel / bat / dragon wings (`Assets/misc/wings/`, doubled and
  mirrored by `_ewWingPair`), the Occulus wings, unicorn horn, and props: revolver, pistol, shotgun, sniper rifle,
  plasma gun, master sword, shield, throwing knife, microphone, crystal ball, wooden cross, bible, skull, football,
  guitar, trumpet, voodoo doll, syringe, dynamite, grenade, burlap sack, tongs, rope.

What is left falls in three piles. Only the first is mondo's work:
1. **Meshy** (solid pieces): section 4a.
2. **Claude in cloud Blender** (soft clothes, real meshes fitted to the MPFB body): row 12, list in 4d.
3. **Claude, no new model** (colour / texture work): coloured skins (red, blue, pink, black, glowing gold, stone,
   brown / white fur, green scales, bandage wrap), tints on pack clothes (red robe, green hood...), and dark / purple /
   stone versions of the R2 angel and bat wings (fallen angel, Annunaki, nephilim, gargoyle).

**Rules for mondo on Meshy:** one object per file, no body or skin in it, neutral pose. For anything in pairs (ears,
hooves, feet, shoulder plates, gauntlets, shin plates) make **one** and Claude mirrors it, like the wings. Heads get a
mouth Claude can cut and hinge on a jaw bone.

### 4a. The Meshy shopping list (46 pieces, each made once)

Make the first two first: they are the test character's (row 17, the cowboy).

| # | Piece | Used by |
|---|---|---|
| 1 | Cowboy hat | cowboy (M + F), sheriff |
| 2 | Gun belt with a hip holster (+ a thigh-holster strap variant) | cowboy (M + F), sheriff, police officer, barbarella, spy (thigh) |
| 3 | Pirate tricorn hat | pirate (M + F) |
| 4 | Peaked officer cap | general |
| 5 | Firefighter helmet | firefighter |
| 6 | Firefighter air tank backpack | firefighter |
| 7 | Football helmet | quarterback |
| 8 | Football shoulder pads | quarterback |
| 9 | Astronaut helmet | astronaut |
| 10 | Astronaut life-support backpack | astronaut |
| 11 | Royal crown | King Arthur |
| 12 | Ice crown (spiky) | ice queen |
| 13 | Tall horned Annunaki headdress | annunaki |
| 14 | Horned overlord helmet | overlord |
| 15 | Mushroom cap hat | mushroom girl |
| 16 | Beret | mime |
| 17 | Floppy straw hat | scarecrow |
| 18 | Armour: breastplate | knight, King Arthur, valkraye, overlord, nephilim |
| 19 | Armour: shoulder plate (one) | same |
| 20 | Armour: gauntlet (one) | same |
| 21 | Armour: shin + knee plate (one) | same |
| 22 | Egyptian broad gold collar | anubis |
| 23 | Sheriff star | sheriff |
| 24 | Police badge | police officer |
| 25 | Quiver with arrows | robinhood |
| 26 | Small backpack | sidekick |
| 27 | Tool belt with pouches | Otto (cast) |
| 28 | Cross pendant necklace | priest (nun) |
| 29 | Katana in a back sheath | swordfighter |
| 30 | Trident | atlantean |
| 31 | Neck bolts (one) | Frankenstein (cast) |
| 32 | Pointed elf ear (one; Claude scales it up for the goblin) | fairy, machine elves, goblin |
| 33 | Grey alien head, big black eyes | grey, martian (green skin) |
| 34 | Jackal head with the striped pharaoh headdress | anubis |
| 35 | Goat head (horns come from the packs) | goatman, krampus |
| 36 | Eagle head | eagleman |
| 37 | Shark head | sharkman |
| 38 | Lizard head | reptilian |
| 39 | Moth head (red eyes, feelers) | mothman |
| 40 | Moth wing (one, dark) | mothman |
| 41 | Lizard tail | reptilian |
| 42 | Shark tail + dorsal fin | sharkman |
| 43 | Mermaid tail (whole lower body, waist down) | mermaid, siren (2D-only today) |
| 44 | Wolf tail (the pack's fluffy tail is a white fox tail) | werewolf |
| 45 | Hoof (one, for fur legs) | minotaur, goatman, krampus |
| 46 | Clawed beast foot (one) | demon (M), werewolf, gargoyle |

Up to five more only if the checks in 4b fail (wolf head, bull head, rabbit head, cat ear, bunny ear).

### 4b. Check first: packs that might cover these (Claude checks before mondo makes them)

The MakeHuman animal packs (animal01-04) are face **shape targets** on the MPFB head, not separate meshes, and none
are baked into the game yet. If they look right on the body they replace a Meshy head; if not, the head goes on the
list:
- Wolf head (animal03) → werewolf. Else Meshy **wolf head**.
- Cow head (animal03) + the pack minotaur horns → minotaur. Else Meshy **bull head**.
- Rabbit head (animal03) → rabbit. Else Meshy **rabbit head**.
- Cat / bunny ears (animal01 catgirl ears, animal02 feline + bunny ears) → catgirl, bunny girl, Kit (cast). They
  reshape the human ear, so they will likely NOT give ears on top of the head. Else Meshy **cat ear** and **bunny ear**
  (one each, mirrored; they get sway bones). CHECKED 2026-11-03: the two cat ones DO grow up the sides of the head; both are
  creator picks now (character-creator.md "THE SHAPED EARS"). Bunny not done.
- Charity veil (hats03) → the nun. Else Claude builds the veil in Blender (soft).

### 4c. Per race: what each needs vs what the creator has

M / F = which models the race has today. "Pack" = MakeHuman pack piece in the creator; "R2" = mondo's piece already
on R2; "Blender" = Claude builds it (4d); "skin" = a colour / texture Claude does.

**People in clothes** (MPFB body; most need nothing from Meshy)

| Race | Meshy (the gap) | Already covered | Claude does |
|---|---|---|---|
| angel (F) | none | R2 angel wings, pack goddess dress | — |
| annunaki (M) | 13 headdress | R2 angel wings, pack beard | dark wings, Blender long robe |
| antihero (M) | none | pack hero suit, boots | Blender cape |
| astronaut (M) | 9 helmet, 10 backpack | pack Mars suit, boots | — |
| atlantean (F) | 30 trident | pack bikini top, hair | Blender long cape, scale leggings |
| barbarella (F) | 2 gun belt | pack swimsuit, boots, gloves | — |
| bunny girl (F) | bunny ears (4b) | pack bodysuit, stockings, fluffy tail, heels | — |
| catgirl (F) | cat ears (4b) | pack cat tail, crop top, shorts, fishnets, boots | — |
| chef (M) | none | pack chef hat, apron, trousers | Blender chef jacket **BAKED 2026-11-02 (row 20 batch 1)** |
| clown (M) | none | — | Blender ragged clown suit, face-paint skin |
| conspiracy theorist (M) | none | pack headset, shirt + tie, jeans | Blender overcoat **BAKED 2026-11-02 (row 20 batch 1)** |
| cowboy (M + F) | 1 hat, 2 gun belt | R2 revolver, pack jeans, boots | Blender duster coat (M) |
| cult leader (M) | none | pack hair, beard, sandals | Blender white robe **BAKED 2026-11-02 (row 20 batch 1)** |
| demon (F) | none | pack demon horns, devil tail | red skin, Blender ragged skirt |
| demon princess (F) | none | pack horns, gown, hair | — |
| djinn (M) | none | pack harem pants | blue skin |
| fairy (F) | 32 elf ear | pack fairy / butterfly wings, sandals | Blender tattered leaf dress |
| fallen angel (F) | none | R2 angel wings, pack gown | black wings |
| firefighter (M) | 5 helmet, 6 air tank | pack gloves, boots | Blender turnout coat + trousers |
| fortune teller (M + F) | none | R2 crystal ball, pack monk robe + hood, tiered skirt | red robe tint, Blender belly-dancer top + coin belt (F) |
| gangster (M) | none | pack jeans, sneakers | Blender bandana do-rag **BAKED 2026-11-02 (row 20 batch 1)** |
| general (M) | 4 officer cap | pack boots | Blender general's uniform |
| ghost (F) | none | pack gown, hair | pale see-through skin |
| ghost (M) | none | — | Blender ghost sheet (with sway) |
| giant (M) | none | pack beard, hair | Blender ragged robe + fur cloak |
| glitch (M) | none | — | blue glitch skin |
| halfdemon (M + F) | none | pack demon horns, suit, gown | — **BAKED 2026-11-02 (row 20 batch 1)** |
| hippie (M + F) | none | pack fringe dress, jeans, hair, fishing hat (M) | Blender fringe jacket |
| homosapien (M) | none | pack trousers, boots | Blender long coat |
| ice queen (F) | 12 ice crown | pack gown | pale blue tint |
| ki fighter (F) | none | pack trousers | Blender gi top + sash |
| King Arthur (M) | 11 crown, 18-21 armour | R2 master sword, pack boots | Blender cape + tunic |
| knight (F) | 18-21 armour | pack hair | Blender tabard + cloak |
| luchador (M) | none | pack boots | Blender mask + singlet (tight, built from the body) |
| mad scientist (M + F) | none | pack goggles, trousers, boots | Blender lab coat **BAKED 2026-11-02 (row 20 batch 1)** |
| marksman (M + F) | none | R2 sniper rifle, pack tactical vest, cargo pants, gloves, boots | Blender greatcoat (M) |
| men in black (M) | none | pack suit, sunglasses | — **BAKED 2026-11-02 (row 20 batch 1)** |
| mime (F) | 16 beret | pack striped shirt, skirt, shoes | Blender suspenders, white face skin |
| mummy (F) | none | pack hair | Blender bandage wraps |
| mushroom girl (F) | 15 mushroom cap | pack ruffle dress, boots | — |
| necromancer (F) | none | pack hair, slit skirt | Blender off-shoulder top |
| nephilim (M) | 18-21 armour | R2 angel wings, pack boots | purple wings, pink skin |
| nordic (M) | none | pack hair, coveralls / skinsuit | — |
| orb of light (F) | none | pack hair | glowing gold skin |
| overlord (M) | 14 helmet, 18-21 armour | — | Blender cape |
| pirate (M + F) | 3 tricorn | R2 sword, pack pirate boots, shorts | Blender pirate coat + sash |
| police officer (M) | 2 gun belt, 24 badge | pack shoes | Blender police uniform |
| politician (M) | none | pack suit + tie | — **BAKED 2026-11-02 (row 20 batch 1)** |
| popstar (F) | none | pack crop top, mini skirt, heels | — |
| priest (M) | none | pack shoes | Blender cassock **BAKED 2026-11-02 (row 20 batch 1)** |
| priest (F, nun) | 28 cross pendant | veil (4b) | Blender habit |
| professor (M) | none | pack suit | — **BAKED 2026-11-02 (row 20 batch 1)** |
| quarterback (M) | 7 helmet, 8 shoulder pads | R2 football | Blender jersey + pants |
| ringmaster (M) | none | pack top hat, trousers, boots | Blender tailcoat **BAKED 2026-11-02 (row 20 batch 1)** |
| robinhood (M) | 25 quiver | pack bow, hood, boots, gloves | green tint, Blender tunic |
| santa clause (M) | none | pack Santa hat, full beard, boots | white beard, Blender Santa coat with fur trim **BAKED 2026-11-02 (row 20 batch 1)** |
| scarecrow (M) | 17 straw hat | pack "bag on head" sack | Blender patched tunic |
| shaman (F) | none | pack hood, sandals | Blender leaf / moss cloak |
| sheriff (M) | 1 hat, 2 gun belt, 23 star | R2 revolver, pack boots | Blender jacket |
| sidekick (M) | 26 backpack | pack hero suit, domino mask, boots | — |
| spy (F) | 2 gun belt (thigh) | R2 pistol, pack dress, heels | — |
| succubus (F) | none | pack horns, devil tail | pink skin, Blender robe |
| superhero (M + F) | none | pack hero suits, boots | Blender cape **BAKED 2026-11-02 (row 20 batch 1)** |
| swordfighter (F) | 29 katana | pack jacket, shorts, boots | — |
| symbiote (F) | none | — | glossy black skin |
| telepath (M + F) | none | pack gown (F) | Blender long leather coat (M) **BAKED 2026-11-02 (row 20 batch 1; M in the Blender leather coat)** |
| time cop (M) | none | pack KZ45 helmet, tactical vest, sci-fi armour, boots | Blender riot suit |
| valkraye (F) | 18-21 armour | R2 angel wings, pack boots | Blender short skirt |
| vampire (F) | none | pack gown, hair | — **BAKED 2026-11-02 (row 20 batch 1)** |
| wizard (M + F) | none | pack wizard hat / witch hat, wizard robe | Blender coat (F) |
| zombie (F) | none | pack zombie skin, tank, shorts | Blender tattered edges |
| cast: belle, doorman, dorian, elle, father, glass, janitor, knox, locke, mother, player, rhonda, ringer, door agent (M + F) | none | pack suits, dresses, coveralls, shoes | Blender frock coat (Dorian) |
| cast: cult 1-5 | none | pack monk robe + hood | — |
| cast: Frankenstein | 31 neck bolts | pack heavy body, boots | green skin, Blender work clothes |
| cast: Kit | cat ears (4b) | pack crop top, stockings | Blender hooded cape |
| cast: Otto | 27 tool belt | pack jeans, boots, shirt | Blender suspenders / harness |

**Creatures on a human body** (MPFB body + new head / limbs / skin; build after the test character, row 18)

| Race | Meshy (the gap) | Already covered | Claude does |
|---|---|---|---|
| anubis (M) | 34 jackal head, 22 collar | pack sandals | Blender kilt, gold arm bands |
| demon (M) | 46 clawed foot | pack demon horns, devil tail, R2 bat wings | red skin, Blender loincloth |
| eagleman (M) | 36 eagle head | pack suit, gloves | — |
| gargoyle (F) | 46 clawed foot | pack horns, devil tail, R2 bat wings | stone skin + stone wings |
| goatman (M) | 35 goat head, 45 hoof | pack horns | fur legs skin, Blender loincloth |
| goblin (M) | 32 ear (scaled up) | pack small demon horns, suit | grey skin |
| grey (M) | 33 alien head | pack grey skin, thin body | — |
| krampus (M) | 35 goat head, 45 hoof | pack longhorn / faun horns | fur skin, Blender fur coat + harness |
| machine elves (M) | 32 elf ear | pack goggles, wizard hat, short body | Blender tunic |
| martian (M) | 33 alien head | pack green alien skin | — |
| mermaid (F) | 43 mermaid tail | pack bikini top, hair | — |
| minotaur (M) | bull head (4b), 45 hoof | pack minotaur horns | brown fur skin, Blender loincloth |
| mothman (M) | 39 moth head, 40 moth wing | — | dark skin |
| rabbit (M) | rabbit head (4b) | pack fluffy tail | fur skin |
| reptilian (M) | 38 lizard head, 41 lizard tail | pack suit + tie | green scale skin |
| sharkman (M) | 37 shark head, 42 tail + fin | pack hand claws | grey skin |
| werewolf (M) | wolf head (4b), 44 wolf tail, 46 clawed foot | pack hand claws | fur skin |

**2D-only races today** (no 3D model; only if mondo wants them built from the creator): siren = 43 mermaid tail;
demon prince = pack horns + R2 bat wings, nothing new; chosen one = nothing new; skinwalker = Meshy deer-skull head
(antlers from the pack); cyclops = Meshy one-eyed head; super sentai = Meshy sentai helmet (suit from the pack);
android, droid = keep as robots (4e); watcher = needs a look at its sprite first.

### 4d. Soft clothes Claude builds in cloud Blender (row 12, from the gaps above)

Real meshes modelled on the MPFB body and weighted to it (the way the pack clothes are made), NOT the old method that
pushed a shell out from the skin. Capes, coat tails, skirts and the ghost sheet get sway bones.
- Capes and cloaks: King Arthur, overlord, superhero / antihero, atlantean, knight, Kit's hooded cape, shaman's leaf
  cloak, giant's fur cloak.
- Long coats: cowboy duster, pirate coat, telepath leather coat, homosapien coat, marksman greatcoat, conspiracy
  overcoat, Dorian's frock coat, ringmaster tailcoat, lab coat.
- Robes: cassock (priest), nun's habit (+ veil if 4b fails), cult leader's white robe, Annunaki robe, succubus robe,
  giant's ragged robe.
- Uniforms: police, general, firefighter turnout gear, time cop riot suit, football jersey + pants, chef jacket.
- Fighters: martial-arts gi + sash (ki fighter), luchador mask + singlet.
- Ragged and costume: tattered leaf dress (fairy), ragged skirt (demon F), tattered edges (zombie), clown suit,
  scarecrow tunic, ghost sheet, mummy wraps, loincloths / kilts (demon M, minotaur, goatman, anubis), belly-dancer top
  + coin belt (fortune teller F), Santa coat with fur trim, Robin Hood tunic, knight tabard, valkyrie skirt, Krampus fur
  coat + harness, fringe jacket (hippie), suspenders (mime, Otto), bandana do-rag (gangster), scale leggings
  (atlantean), off-shoulder top (necromancer).

### 4e. Keep their own model (nothing to make) — my recommendation, mondo can overrule

Their bodies are not a human body in clothes, so rebuilding them from parts would mean Meshy making the whole body
again for nothing gained. They keep their current model and can still get sway bones (tails, tentacles, wings):
dinosaur, dragon, kaiju, kraken, loch ness monster, jellyfish, starfish, deep sea fish, voidweaver, honda civic,
seraphim, occulus, unicorn, chess piece (row 23) **plus** antperson, bee queen, mantid, dreameater, flesheater, undead,
swamp monster, shadow entity, tree person, crystal guardian, golem, juggernaut, black goo, cosmic wraith, ghoul,
skeleton, jack o lantern, gnome, bligblog, mech, robot, ai, cyborg, bigfoot, yeti, king kong.
(The last three could become a heavy MPFB body + an ape head + fur skin later; that would add one Meshy **ape head**.)

---

## 6. Props in the hands + wearable equipment (2026-11-01, mondo's ask)

mondo 11-01 10:39 (`cmsg_01XWpxyTn3nnw98znVzKdFjsQu7KJc1NDNZzh4N96muKAm`): units should **hold the weapon their attack
uses** (sword, shield, gun in the model's hand) instead of the big board-sized prop the spell effect conjures today;
the big version can stay for **ultimates / finishers** and pure VFX. Equipment (the jetpack...) should be **worn on the
model**, and any model must be able to wear any gear.

**Checked:** all 185 spells in SPELL_LIBRARY and the 16 gear items (EQUIP_DEFS / GEAR_PASSIVES) against what is already
on R2 (three-vfx-effects.js `_WPN_MODELS`: revolver, pistol, plasma gun, shotgun, sniper rifle, master sword, shield,
throwing knife, spear, arrow, crystal ball, cauldron, tarot cards + deck, wooden cross, bible, skull, bones, syringe,
tongs, trumpet, microphone, dynamite, grenade, landmine, rope, voodoo doll, crystal shards, football; the eleven
instruments; the pocket watch) and the pack props (bow, dagger, crude sword, war hammer, sceptre, kali sticks, AKM,
L1A1, M1911, hand claws, suitcase, guitar). The 136 finishers stay board-sized (mondo: "cool for ultimate spells").

### 6a. Spells: already covered (no Meshy work)
- Guns: Double Pump (shotgun), Crossfire (two pistols), Precision Shot / Take Aim / Dead Eye (sniper rifle), Kneecap
  Shot + Slap Leather (revolver), Railgun (plasma gun).
- Blades: Brave Charge, Dragon Slash, Cross Slash, Sword Beam, Blade Waltz (sword; the swordfighter's katana is Meshy
  list #29), Sneak Slash (dagger), Knife Throw + Open Vein (throwing knife).
- Shield: Iron Dome, Shield Bash, Fortify. Lance: Lance (spear). Bow: Robin Hood's shots (bow + arrow).
- Others: Place Bomb (dynamite), Anthem (microphone), Lullaby / Discordance / Encore (harp, violin, guitar), Hogtie /
  Rescue Line / Rustle / Round Up / Snare (rope), Needle Work (voodoo doll), Premonition / Harbinger (crystal ball),
  Stacked Deck (tarot deck), Skull Crack (war hammer).
- Bare hands / voice / magic from the hand need no prop: fist, claw and most magic spells.

### 6b. Spells: Meshy pieces still needed (14)
| # | Piece | For |
|---|---|---|
| 47 | Potion flask / beaker | Acid Flask, Antidote, Chain Reaction (mad scientist) |
| 48 | Scalpel | Vivisection |
| 49 | Bullwhip | Crack the Whip (ringmaster) |
| 50 | Wrench | Repair |
| 51 | Blowpipe | Poison Dart |
| 52 | Smartphone | Doomscroll, Ratio'd |
| 53 | Hand mirror | Mirror Shard, Seven Years, Shattered Mirror, Hall of Mirrors |
| 54 | Old camera with a flash | Out of the Dark, Eyewitness |
| 55 | Plate of cookies + a glass of milk | Milk and Cookies (Santa) |
| 56 | Drinking cup | Dosed |
| 57 | Broken halo | Broken Halo (fallen angel) |
| 58 | Deck of playing cards | Jackpot (bunny girl) |
| 59 | Magic wand | wizard + the magic casters' basic attack (optional) |
| 60 | Wizard staff | same (optional; the pack sceptre is the stand-in) |

### 6c. Equipment worn on the model (16 gear items)
Already covered: Chrono Locket = the R2 pocket watch; Archon's Focus = an R2 crystal shard floating at the shoulder;
Mason's Gauntlets = pack gloves; Berserker's Brand = a glowing mark painted on the skin (Claude, no model).
Meshy pieces still needed (12):

| # | Piece | Gear | Worn |
|---|---|---|---|
| 61 | Jetpack | Jetpack | back |
| 62 | Binoculars | Binoculars | on a neck strap |
| 63 | Walkie talkie | Walkie Talkie | shoulder / belt clip |
| 64 | Flare gun | Signal Flare | hip |
| 65 | Small carved totem | Ward Totem | belt (the placed ward stays board-sized) |
| 66 | Collapsible spyglass | Telescope | hip |
| 67 | Talisman pendant | Martyr's Talisman | neck |
| 68 | Hanging censer on a chain | Censer of Purity | hip, swings |
| 69 | Forearm gauntlet with a grappling hook | Grapnel Gauntlet | right forearm |
| 70 | Arm band | Echo Band | upper arm |
| 71 | Stone with a hole, on a cord | Hagstone | neck |
| 72 | Forked dowsing rod | Dowsing Rod | back / belt |

Total with section 4a: **72 Meshy pieces.**

### 6d. Will gear and clothes fit every model, including the ones that keep their own model?
- **Solid pieces fit every model with no extra versions.** Every one of the 161 models, the MPFB and classic bodies
  and the 4e "keep" models alike, carries the same Meshy bone names (Hips, Spine02, Head, RightHand...). A jetpack,
  hat, helmet, backpack, gun belt, pendant or held sword is pinned to a bone (the way the creator wings ride Spine02 and
  the door gun sits in the hand), sized from the model's measured bounds. A robot gets the same jetpack file as anyone;
  only an odd shape (kraken, starfish, Civic) needs a per-model nudge of where it sits.
- **Hands:** the MPFB bodies have real finger bones, so they can close round a grip (a grip pose is new work). The
  Meshy models have no finger bones (mitten hands; only priest, bligblog, Frankenstein and swamp monster have fingers),
  so a prop sits in the closed mitt. That still reads as holding it at game distance.
- **Soft clothes do NOT bend round a different body by themselves.** A T-shirt, trousers or coat is fitted to one
  body's shape. Putting one on the robot means Claude refits it to the robot in cloud Blender: shrink-wrap the garment
  onto that model's surface and copy its bone weights across. That is automatic per model, so mondo makes nothing
  extra, but it only works on roughly human-shaped models (robot, cyborg, ai, yeti, golem...), it is one file per
  garment per model, so it is done per race on request rather than for every garment on every model, and very bulky
  shapes (King Kong, juggernaut) will look stretched. A tie, badge or medal is a solid piece and just pins to the chest.
- Online: both screens already play the cast and its effects, so a held prop is part of that same moment. When it is
  built it rides the existing cast relay (RULE #2), with no new state.

### 6e. THE WEAPONS IN THE HANDS (2026-11-22, thread "Make units hold their weapons")
mondo 11-22: MPFB versions matter "for characters where holding a weapon is a big part of their identity ... hold their weapons
correctly with their fingers and have their weapon models separate"; then "get the models made and fingers holding the weapons
first", the new attack / spell animations come after, in separate threads; "after i approve them they can become the default for
these units"; the Samurai Slug keeps his own model ("it just needs to look good"). The roster report (who, why, which weapon) is
the Claude Doc "Weapon-holding units: who gets an MPFB version".

- HOW: `sprites.js RACE_CREATOR_LOOK_DEFS[race].hold` = `{ key (data.js catalogue), bone, h, grip: { c, down, barrel, cant, depth, back } }`.
  Any creator-body look of the race (saved or remade) closes its fist on the weapon (three-renderer.js THE GRIP, THE SEAT); the race's
  Meshy model is untouched and still the default. `grip` is read off the weapon GLB: `c` the handle's centre, `down` toward the pommel /
  butt, `barrel` the way the edge or muzzle leads. NEW `grip.cant` (degrees, `_gripTurnTo`): the weapon turned about the palm's normal so
  a blade lies slanted over the palm and its point drops in front of the feet on a hanging arm (35 on blades + the baton, 0 on guns).
- Read a weapon's handle with `node /mnt/project-files/weapon-hands/scripts/glbprofile.js <file.glb> 10` (bounds + the cross-section
  along the long axis). Look check: `scripts/hold.js` there (the look probe on probe-fast.js; `TURN=1 TAGS=front,side,side2`).
  JUDGE FROM THE SIDE: a blade in a hanging fist points at the camera in a front view and reads as a stub.
- DONE (14 units, first pass, forge viewer only, not seen in a battle): swordfighter F (kt_katana), knight F (sword), king arthur
  (wp_excalibur), pirate M + F (wp_cutlass), sheriff (shotgun), marksman M + F (sniper), gangster + spy (pistol), barbarella (plasma),
  police officer (psx_police_baton_mp_1), popstar (meshy_microphone), scarecrow (wp_sickle), men in black (wp_deneuralizer), robinhood
  (creator wear: the pack bow in the left hand + ewm_quiver). The cowboy's revolver was the model for all of it (11-01).
- NEW WEAPON MODELS (Meshy, 11 files, `Assets/world/props/meshy/weapons/`, data.js `wp_*`): war fan, cutlass, shuriken, gladiator net,
  taser, pepper spray, harpoon gun, sickle, deneuralizer, gladius, excalibur. Jobs + originals: project files `weapon-hands/`.
- OPEN: (1) wizard: the staff (1.8 m, a big head) cannot look right in a hanging fist (it lies level, or its head covers his face);
  it needs a raised-forearm idle = the animation threads, or the wand. (2) ONE hold a unit today (`def.hold`): the knight's shield, the
  gladiator's shield + net, the police officer's taser / spray need a second hold (left hand) or a swap per spell. (3) valkraye: the spear
  is an FBX, `_unitAttachHeld` loads GLBs. (4) Robin Hood's T2 outfit still has a bow on its back (two bows now) and the pirate's has a
  loose disc at the hip: a rebake with `DROPAT` (no weapons in an outfit). (5) time cop: which weapon is his (revolver, rifle, taser,
  plasma)? (6) MPFB versions to build: shogun, gladiator M + F, ninja M + F, swordfighter M; then their holds (katana + wp_war_fan,
  wp_gladius, wp_shuriken). (7) two-hand holds (rifle, bow draw, katana stance) + the weapon attack animations = the animation threads.
  (8) making the MPFB look the default for these units waits for his approval.
- BATCH 2 (11-22, same thread): SIX NEW MPFB LOOKS, first pass, stock faces, non-default (`RACE_REMADE_LOOKS`): swordfighter M, shogun,
  gladiator M + F, ninja M + F (`ewm_t2<unit>_outfit/_hat`; T2 jobs + originals in project files `weapon-hands/units/`). Bakes: shogun
  `EYE=0,-0.07,0.336 --headgear` (no eye shells under the helmet), gladiator M `EYE=0,-0.075,0.352 --headgear`, ninja M
  `RAY_IN=0.12 RAY_OUT=0.12 --headgear` (chest + shoulders came through the suit), the others plain (`--headgear` on gladiator F).
  Holds: shogun katana + NEW `def.hold2` (the other hand: `wp_war_fan` in LeftHand; three-renderer.js, board + viewer), gladiator
  `wp_gladius`, ninja `wp_shuriken`, time cop `revolver` (mondo: "his weapon should switch depending which one he is/which spell he
  uses" = the spell threads), wizard `item_wizard_staff` (mondo: "staff ... we will do the animations later"): upright beside the arm
  with `cant: -80` and `down` tilted 20 degrees off the fist's axis (`[0, -0.94, 0.34]`) so its head clears his face.
  KNOWN FLAWS of the first pass: gladiator M + F jagged cape / skin edges and a hole in her cape, swordfighter M torn collar + sleeve
  slits, ninja F jagged neckline + shoulder cut-outs, no unit faces yet (bake-face.py), nothing seen in a battle.
- THE FLAW ROUND (11-22, mondo: "go ahead and fix those issues ... Would blender be easier"): it IS Blender, by script (bake-outfit.py).
  THE CAUSE of the jagged dark bands was not the cloth's edge: the body's skin is hidden a little past it (the hide rays), and the
  cloth's dark inside shows through. NEW env `SHOWRING=2` (shown skin grows two rings under every cloth edge, only where cloth is in
  front and none behind), `EDGECLEAN=6`, `HOLEFILL=24`, `EDGERELAX`. Rebaked: gladiator M (`EYE=0,-0.075,0.352 --headgear`) + F
  (`--headgear`) with all three: collar, chest, waist clean, the hole in her cape closed. Ninja F with all three: little change.
  Swordfighter M with `EDGECLEAN HOLEFILL SLEEVESEED=0.15 SLEEVER=0.24`, NO SHOWRING (his shoulders came through the kimono).
  TRIED AND DROPPED: `EDGERELAX=20` (opened holes), `DROPCOL` / `CUTCOL` of the ninja F's painted skin (her bracers lost their arm
  and stretched into spikes). STILL OPEN: ninja F a light strip under the top at the back + a spot on the skirt's hip + a bit under
  the skirt; gladiator F ragged cloth round the knee guards + a hole at the hip; swordfighter M the collar's V.
  NINJA F REGENERATED (same day): her first T2 run had her skin fused into the top's shell (midriff, arms), which no cut got clean
  (`CUTCOL` + new `SEEDTO=0.9`, so bracers cut loose from the sleeve still count as sleeve, left see-through bands at the waist and
  elbows; cause not found). A second T2 run of the same picture (`weapon-hands/units/ninjaf_t2b.glb`, 15 credits) came out with clean
  shells: baked plain with `EDGECLEAN=6 HOLEFILL=24 SHOWRING=2`. Her look no longer wears `ewm_t2ninjaf_hat` (the hair tie came out
  as floating bits; the ponytail is pack hair). LESSON: when the skin is fused into a garment's shell, regenerate first.
  THE OTHER TWO REGENERATED (same day, the coordinator on mondo's "fix those issues"): swordfighter M (`swordfighterm_t2b.glb`, baked
  `EDGECLEAN=6 HOLEFILL=24 SLEEVESEED=0.15 SLEEVER=0.24`, no SHOWRING: the collar's V is whole with its white undershirt; still a
  slit at the armpit of the wide sleeve and pointed shoulder tops) and gladiator F (`gladiatorf_t2b.glb`, `--headgear EDGECLEAN=6
  HOLEFILL=24 SHOWRING=2`: clean greaves and thighs, an open-faced helmet). Ninja F's loose hair strands by the collarbones and neck:
  `DROP='-0.08,0.23,-0.09,0.13;0.034,0.023,-0.162,0.03'` on the t2b bake.
  THE ROBE'S ARMPIT (same day, mondo: "the male swordfighter's robe is still fucked up, holes in it from the side around the arm
  seam"): the holes were the body's bare flank + upper arm seen through the open armpit of the wide sleeve (a kimono's sleeve is its own
  panel), made wider by the bake cutting the stretched faces at the seam. Bake now `HIDETORSO=1 TORN=9` + the flags above: new env
  HIDETORSO hides all skin on hips, spine, shoulders, upper arms and thighs, so the opening shows the robe's dark inside; TORN=9 keeps
  the seam faces. Proof `/mnt/project-files/weapon-hands/swordfighter_robe_closed.jpg`. Still: pointed shoulder tops.
- THE WEAPON IN THE SPELL (11-22, thread "Use held weapons in unit spells", pass 1): the holders cast with the weapon (the cast kind by
  what the race holds, the spell's own weapon switched into the fist, shots from the real muzzle). Notes: spells-vfx.md "THE WEAPON IN
  THE SPELL" (what is done, what is next: a two-hand rifle clip, the bespoke gun looks, Robin Hood's bow, thrown stars, second holds).
- THE WEAPON IN THE BASIC ATTACK (11-22, thread "Use held weapons in basic attacks"; mondo: "They should also use them for their
  basic attacks"). A `RACE_CREATOR_LOOK_DEFS` row with a `hold` now names the basic attack its weapon makes (`basicAttackKind`), and
  on the creator-body look that wins over battle.js's race tables (`def.weaponKind`, read first in `basicAttackKindOf`): `slash` (NEW
  kind, three-renderer.js `_attackChainFor`: castSlash = Right_Hand_Sword_Slas, baked for the swing by `_castClipWarm`) for the
  swordfighter, shogun, gladiator, knight, king arthur, pirate (was the quick-draw bullet), police officer (the baton; was a bullet),
  scarecrow; `ranged` for sheriff, marksman, gangster, spy, barbarella, time cop, men in black, cowboy (the quick-draw clip: the gun
  comes level at the hip on the strike frame); `throw` + `weaponProj: 'proj-shuriken'` for the ninja (the star in the fist flies,
  `_PROJ_MODELS`, and is out of the hand while it does, `unitHideHeldFor`); `magic` for the wizard and the popstar; robinhood
  `arrow` + `ownBow` (no spectral bow over the bow he wears; `BASIC_ATTACK_RACE_FIRST` robinhood is `arrow` on every look now).
  THE WEAPON'S END: ONE way to find it, the spells thread's `unitHeldInfo(uid).tip()` (three-renderer.js THE WEAPON IN THE SPELL);
  `ThreeAnim.unitShotOrigin(unit, kind)` gives that point (or the bow hand, or, for a gun /
  thrown thing on a Meshy model, the right hand) and battle.js `playBasicAttackShot` starts the bolt, the flash and the flying round
  there (`origin` on `fireBoltDirect`, a 9th argument on `ThreeAnim.projectile`; a round that leaves a weapon is 0.45 its old
  size, it was a metre long on the 3.5 m squares). THE DRAW IN TIME: with no action shot the beat before the shot is shorter than the
  quick-draw, so the clip starts that much in (`state._attackAnimSkip`, `_maybeStartModelAnim`'s 4th argument) and the gun is level
  when the round leaves. ONLINE: nothing new is relayed; the guest's replay
  of `basic-shot` / `strike-leap` runs the same functions and reads its own rig. The Meshy default looks keep their kinds; only their
  gun shots moved to the right hand. Look probe: project files `weapon-attacks/scripts/attack.js` (the forge viewer held on the
  strike frame, `EWCharViewer.seekPreview`), battle probe `battle.js` beside it (a real VS-CPU board, the clock frozen on the shot).
  OPEN: two-hand rifle / bow-draw / staff clips (the long guns fire from the hip one-handed), the second-hand weapons (shield, fan),
  the time cop's weapon per spell (the spells thread).

---

## 7. The AAA creator: what MakeHuman offers and how it reaches the game (2026-11-02, rows 25-29)

mondo asked (11-02): were there other face / head options, is there an established way to use these models in a creator,
what about female short / thick / tall-thin, can we control eye and lip size like a AAA creator, doesn't the head have
more bones. Answers, measured on the MPFB2 checkout (HEAD 6ff1eb35) and the pack catalogue:

- **MakeHuman IS a slider creator.** Every slider is a "target" (a morph: per-vertex offsets on the shared hm08 mesh).
  MPFB2 ships ~1,250 of them; until 11-02 the game used 9 (build, chest, bust, waist, hips, head width, jaw width, nose,
  cheeks). Face alone: eyes 68, mouth 44, nose 42, ears 44, head 27 (incl. 7 head shapes), neck 20, cheeks 16, chin 15,
  forehead 8, brows 6. Body: arms 50, legs 58, torso 34, feet 30, hands 22, hips 14, stomach 8, breast 228 (cup/firmness
  grid). The packs add 160 community targets (131 CC0, 29 CC-BY), incl. animal heads and muzzles (row 28).
- **The plumbing already existed** (PR #739): `bake-mpfb.py --shapes` writes the targets sparse into
  `mpfb/mpfb_shapes.glb`; three-renderer.js `shapeBody` adds them to the bind-pose skin once when a look builds, by
  `_BASE_INDEX`, on every MPFB body and the MPFB classic bodies' MPFB head. Clothes, hair and hats already follow the skin.
  Phase 1 only adds keys: `SHAPE_TARGETS` (bake), `EW_MPFB_FACE_SLIDERS` (sprites.js: groups + labels, limits -1..1),
  `FACE_KEYS` (three-renderer.js), the FACE tabs (party-builder.js). No new mechanism. Not online-relevant: the look is
  the appearance object every client already builds itself.
- **Range:** MakeHuman's own +-1 is the shipped range. Pushed to 2x (proof image) the eye lids gap, the nose bridge
  creases and the forehead flattens, so wider ranges need per-slider testing.
- **Female short / thick / tall-thin:** the five MPFB bodies are five macro presets (bake-mpfb.py BODIES); heavy, thin
  and short are all male (gender 1.0 / 0.8). MakeHuman's macros (gender, age, muscle, weight, height, proportions) blend
  "universal" targets. Weight / muscle deltas on the female are skin-only, ~90 KB each (row 26). Height / proportions /
  limb lengths also move the bones: MPFB places every bone at a "joint-*" helper cube, which the targets also move, so a
  per-slider joint offset can be baked and the bind skeleton moved at build (row 27). Fallback = bake more presets: ~2.7 MB
  a body + one more fitted morph in every one of the 476 pack garments.
- **Bones:** our bodies use MPFB's `game_engine` rig (52 bones, no face bones). MPFB's `default` rig has ~60 face bones
  (jaw, eyes, tongue, lips = oris / levator / risorius, lids = orbicularis / oculi, temporalis) made for posing
  MakeHuman's expressions, not for face shape. AAA face SHAPE is mostly blendshapes; morphs baked once into the mesh cost
  nothing per frame, while 60 more bones per unit would cost skinning every frame on every unit and every library clip
  would need retargeting onto them. Expressions are already covered by the 52 ARKit + 15 viseme morphs (row 21 / 21b).
  Recommendation: no face bones.
- **Weights (phase 1):** mpfb_shapes.glb 637 KB -> 1.75 MB raw (~310 KB gzip, brotli on the CDN), loaded once a session,
  shared by every MPFB body. CPU: only moved sliders are added, once per look build (a few hundred to a few thousand
  vertices each); zero per-frame cost on the board. Memory: the per-vertex tables are now cached per body mesh (were one
  copy per unit). Could be halved later with int16 offsets.
- **Licences:** MakeHuman's own targets (all of phase 1-3) are CC0. Only the CC-BY community targets (row 28) need credits.
- **Community references for good-looking faces (asked 11-03):** none that plug in. MakeHuman's community shares characters as
  .mhm files (slider values for MakeHuman's own modifiers, CC0 output), but there is no curated "attractive face" preset library,
  none of the 64 asset packs carries a .mhm, and MakeHuman's forum / docs only describe what each slider does. Because our FACE
  sliders ARE MakeHuman's own modifiers (with SHAPE_GAIN on top), any .mhm's face lines would map across key by key (divide by the
  gain), so a CC0 .mhm he likes can be dropped in later. The defaults (row 29a) follow the usual attractiveness cues instead
  (averageness, clear dimorphism: jaw / chin / brow for the male; smaller jaw, high cheekbones, almond eyes, small nose for the
  female). The CC0 nose01 / cheek01 pack targets (row 28) would add finer shapes; not needed for the defaults.

---

## 5. Log (newest last; one line per change to this file)

- 2026-11-01 — file created from the research thread, PRs #724-#727, the two MPFB threads and mhpacks/. Meshy list
  drafted (section 4), not yet confirmed or sent.
- 2026-11-01 — row 8: live R2 matches main (all scripts + the five MPFB GLBs), nothing to upload.
- 2026-11-01 — row 10 DONE (PR #730); row 11 DONE (pack clothes); rows 11b (body sliders + bust) and 11c (hair sway) added
  from mondo's 08:13 message; section 4b render-checked on the MPFB bodies.
- 2026-11-01 — row 11b DONE (body sliders + Bust).
- 2026-11-01 — row 11c DONE (hair sway).
- 2026-11-01 — row 13 DONE (skin / eye / brow / lash picks).
- 2026-11-01 — row 14 DONE (MPFB default + creator credits). Creator plan steps 1-5 all done.
- 2026-11-01 — rows 14b (classic bodies with the MPFB head + skin) and 14c (female chest choice) added and DONE.
- 2026-11-01 — section 4 rewritten as the FINAL Meshy list: every model checked against the pack pieces + mondo's R2
  pieces; 46 Meshy pieces (4a), 5 pack checks (4b), per race (4c), Blender clothes list (4d, row 12), keep-own-model
  list (4e, row 23). Rows 12, 15, 18, 23 updated.
- 2026-11-01 — row 14d (classic MPFB shoulders / wrists fix) and 21b (idle face) DONE.
- 2026-11-01 — section 6 + row 24 added (props in the hands + worn equipment): 185 spells and 16 gear items checked; 26
  more Meshy pieces (#47-72), and the answer on gear / clothes fitting models that keep their own model.
- 2026-11-01 — row 11b: Bust natural on the classic female (bake-classic-bust.js), hidden on non-female bodies.
- 2026-11-01 — row 12 pilot DONE: the trench coat built in cloud Blender (bake-garment.py, ewb_trench.glb), a creator Outer
  layer pick beside the coded one; classic clothes not replaced yet (mondo decides after the screenshots).
- 2026-11-01 — row 12 batch 1 DONE: 8 Blender capes + cloaks (bake-clothes.py, ewb_cape_*.glb) on a new creator Cape layer
  with sway chains; classic clothes still not replaced.
- 2026-11-01 — row 12 batch 2 DONE: 9 Blender long coats as Outer layer picks (bake-clothes.py COATS), tailcoat tails
  sway; long skirts on the classic body smoothed over the garment (spaceSmooth).
- 2026-11-01 — row 10b added and DONE (pack hair colour + second hair colour).
- 2026-11-01 — row 12 batch 3 DONE: 6 Blender robes as Outer layer picks (cassock, habit, white robe, Annunaki, silk,
  ragged); buttons / belts below the hips ride the hanging skirt.
- 2026-11-01 — row 12 batch 4a DONE: 7 Blender uniform / fighter tops as Outer layer picks (police, general, turnout,
  riot, chef, gi + sash, football jersey).
- 2026-11-01 — row 12 batch 4b (football pants, wrestling singlet, luchador mask: tight clothes built from the body) DONE.
- 2026-11-01 — row 12 batch 5a DONE: 8 Blender costume tops as Outer layer picks (Santa coat, Robin Hood tunic, knight
  tabard, Krampus fur coat + harness, fringe jacket, scarecrow tunic, tattered shirt, clown suit).
- 2026-11-01 — row 12 batch 5b DONE: ragged skirt, valkyrie skirt, linen kilt, loincloth (Bottoms picks, the hem sways) +
  leaf dress (Outer pick).
- 2026-11-01 — row 12 batch 5c DONE (4d list complete): mummy wraps, ghost sheet (hem sways), scale leggings, do-rag,
  suspenders, belly-dancer top + coin belt, off-shoulder top (pack picks).
- 2026-11-01 — rows 16 STARTED + 17 DONE: mondo's cowboy hat fitted as a solid piece (`ewb_cowboyhat`); cowboy + cowgirl
  rebuilt from the creator on MPFB classic, baked as race looks (bake-looks.js); old Meshy models kept (USE ORIGINAL MODEL).
- 2026-11-01 — row 17 follow-up: facial hair pick + colour on MPFB bodies (pack beards, beardTint/beardColor); the grip:
  the classic MPFB rig already has skinned finger bones, a held prop curls its hand (`_gripHand`), no hand graft needed.
- 2026-11-01 — creator FACE CAMERA: face / hair / headwear edits glide the stage camera to a face close-up, body and
  clothes edits glide back (character-creator.md "THE FACE CAMERA").
- 2026-11-01 — row 17 follow-up: the revolver is seated in the cowboy's closed fist (`_gripFrame`, hold `grip`), not at the wrist.
- 2026-11-02 — row 24 start: the door gun uses the same grip (`HQ_PORTAL_RULES.gun.grip`, 0.21 m), on creator bodies, the HQ
  walker, and Meshy hands (`_gripFrameMesh`: the handle on the palm read off the skin; fingers stay open). door-gun-skate-vehicles.md.
- 2026-11-02: row 12g added (open + closed fronts, Blender shirts with collars, Cowboy match) — thread cmsg_01XWpxyTn3nnw98znVzKdFjsJ8iDJrE9ZPNqjdN3q6cGwV.
- 2026-11-02: row 12h DONE (joined beards: full beard + moustache and three more, bake-beards.py) — thread cmsg_01XWpxyTn3nnw98znVzKdFjs6NH5TVA8g8pfUMKqdHGX4r.
- 2026-11-02: row 12i DONE (clothes holes / clipping: skin cover, clothes under clothes, classic reshape) — thread cmsg_01XWpxyTn3nnw98znVzKdFjs1vnk2Xw2CMPceqJgpz7HKm.
- 2026-11-02: row 12j DONE (the shirt tucks fully into the trousers, belt height slider, the Cowboy's belt raised) — thread cmsg_01XWpxyTn3nnw98znVzKdFjsMY2urn7BRtK1v41tnmY9Rb.
- 2026-11-02: rows 25-29 + section 7 (AAA creator: face sliders phase 1, body macros, skeleton proportions, head shapes / creature targets, polish) — thread cmsg_01XWpxyTn3nnw98znVzKdFjs8DoZvWaZte6K7uACSkjWtg.
- 2026-11-02: row 26 DONE (three female presets + Weight / Muscle / body detail sliders) — same thread.
- 2026-11-02: row 27 DROPPED at mondo's OK; creature proportions = baked preset bodies in row 18.
- 2026-11-02: row 20 BATCH 1 BAKED (19 creator looks over 17 races replace their Meshy models; 4c rows marked) — thread cmsg_01XWpxyTn3nnw98znVzKdFjsM1PMCb4Vp2NHAibpUZUW2t.
- 2026-11-03: row 29a DONE (male + female default faces on the MPFB bodies; community references answer in section 7) — thread cmsg_01XWpxyTn3nnw98znVzKdFjsTK693FhAsFAaLac9qQ24at.
- 2026-11-03: row 29b importer (bake-faces.js + FACE preset buttons + credits) — same thread; presets wait on downloads.
- 2026-11-03: row 29b first presets (Warrior, Gnome; CC0, OpenGameArt) — thread cmsg_01XWpxyTn3nnw98znVzKdFjsTHKVw5UGfN1Xh11MkoyXNF; MakeHuman repo offline; FaReT (GPL-3) asked, then 27 FaReT faces baked on mondo's say.
- 2026-11-03: row 15 MODELLED: 73 Meshy pieces (4a #2-46, 6b/6c #47-72) made by Claude through the Meshy API, concept-approved by mondo, Smart Topology low poly — thread cmsg_01XWpxyTn3nnw98znVzKdFjs9XEeetZo21YVMJLnhYMm2X; files in /mnt/project-files/meshy/.
- 2026-11-03: row 15 redos (31, 33, 40, 44, 56), #58 dropped, #49 whip = Meshy handle + Blender-built rigged lash — same thread.
- 2026-11-03: row 16 DONE: 71 Meshy pieces fitted on the MPFB bodies (bake-meshy.py) and wired as creator picks on new tabs — thread cmsg_01XWpxyTn3nnw98znVzKdFjsK8utQGWVu1m4EcXH3NTrHU.
- 2026-11-03: row 24 SPELLS + GEAR DONE (props in the hand for 18 spells + the wizard's wand, the whip crack on its 20 bones, 12 gear pieces worn on bones) — thread cmsg_01XWpxyTn3nnw98znVzKdFjsKGchNRvDm7p9VY8hiiSC75.
- 2026-11-03: row 16 THE WORN HATS (Meshy Retexture on mondo's hat UVs, worn dark + worn tan picks) + THE BAND TINT (a hat band coloured apart) — thread cmsg_01XWpxyTn3nnw98znVzKdFjsTG6PxTW2fPvGYipM6zMPvg.
- 2026-11-03: row 12n DONE: the creator in tabs, clothes + accessories by body part (Head ... Footwear, left / right arm) — thread cmsg_01XWpxyTn3nnw98znVzKdFjsKX6czX9LTgLV7CBZhLZTrW.
- 2026-11-03: row 12o DONE (tool): rename creator picks in the item hider (✎), F2 opens the hider in the creator, one export for hides + names — thread cmsg_01XWpxyTn3nnw98znVzKdFjsDaYTWX2fFsP2h2VstJfUGi.
- 2026-11-03: row 18 STARTED (werewolf fur pilot: bake-fur.py, MPFB hair editor fur shell ewf_fur, werewolf saved look) + row 28 STARTED (wolf head target) — thread cmsg_01XWpxyTn3nnw98znVzKdFjs3hjMkk9659Nd5NvLKbiEMb.
- 2026-11-03: rows 18/28: Wolf head moved to Creature heads; Meshy-retextured werewolf fur skin + matching tail/feet + recoloured fur shell; wolf tail root tapered + sunk — thread cmsg_01XWpxyTn3nnw98znVzKdFjs3hjMkk9659Nd5NvLKbiEMb.
- 2026-11-03: row 9 pass 2 THE FLAPS FIX (coat side flaps, legs through closed coats, coat/leg flicker) + section 2 rule: fit clothes to MPFB bodies only, not MPFB classic — thread cmsg_01XWpxyTn3nnw98znVzKdFjsTUS1PNwrfzz73n7w7n3Qfo.
- 2026-11-03: row 13 FIX: stock Lashes 1-4 + every body's own lashes were drawn on the cut eyelash helper (invisible); bake-lashes.py redraws them on the lids (character-creator.md "THE LID LASHES") — thread cmsg_01XWpxyTn3nnw98znVzKdFjsJcjBzhtRBRzWyeq2wLoLnx.
- 2026-11-03: row 12q DONE: pants OUTSIDE / TUCKED IN boots (appearance.pantsTuck, three-renderer.js wearBootFit); 12c's "pack jeans sit over a boot shaft" fixed by it — thread cmsg_01XWpxyTn3nnw98znVzKdFjsAX2ogSpgP9tAuNgyFenVtL.
- 2026-11-04: row 12r DONE: torso LAYERS 1 · 2 · 3 in the creator (appearance.wear2 = a second top), layer clipping fixes — thread cmsg_01XWpxyTn3nnw98znVzKdFjsESatTKXLRmqYYFd7KreLBT
- 2026-11-04: row 12s DONE: icons on the creator tabs + OUTFIT body parts (SunGraphica Minimal Game Icons, bake-creator-icons.py) — thread cmsg_01XWpxyTn3nnw98znVzKdFjsPHwFVMqQ9bXY513NAkLYFt
- 2026-11-05: THE MOCAP LIBRARY (lib 5, MOC1_CMU.glb, bake-mocap.py): mocap idles + walks for superhero, priest, cowboy, mad scientist, gangster (creator looks inherit them) + 5 new creator idle poses; notes models-assets.md "THE MOCAP LIBRARY" — thread cmsg_01XWpxyTn3nnw98znVzKdFjsKsjATQxBGixPMvpPtinyZp
- 2026-11-05 (rev 2): mondo: the idles were bad (fidget did not loop, hands on hips + a twisted ankle, Calm = Weight shift). The five races' defaults are BACK to what they were; the mocap is CREATOR PICKS ONLY: 6 idles (Heroic stance, Calm, Weight shift, Fidget, Tough stance, Hands in pockets) + the new Walk row (8 walks, appearance.walk); bake-mocap.py rev 2 (clean rest, flat feet, searched loop points); notes models-assets.md "THE MOCAP LIBRARY rev 2" — thread cmsg_01XWpxyTn3nnw98znVzKdFjsBvSsCv85zKcxo62j65yG1q
- 2026-11-05: lizard + shark tail roots tapered + sunk like the wolf tail (bake-meshy.py taper/sink) — thread cmsg_01XWpxyTn3nnw98znVzKdFjs3hjMkk9659Nd5NvLKbiEMb.
- 2026-11-05: row 12v DONE: Santa Clause look fixed (Blender coat collar / trims / shoulders on slider bodies, tucked trousers in tight boots) — thread cmsg_01XWpxyTn3nnw98znVzKdFjsLW3YxKjy4N5mdMWQ3TkM3A.
- 2026-11-05: row 29e DONE: hair textures back at full size + normal maps, THE HAIR SHADER — thread cmsg_01XWpxyTn3nnw98znVzKdFjsPzjxyn8vpgfmX2CWvCMa3w.
- 2026-11-05: row 29e pass 2: THE HAIR EVERYWHERE (board, walk, team room, actors, doubles; WebGPU twin) — same thread.
- 2026-11-05: row 9 pass 3 THE BUMPS FIX (the two bumps at the sides / seat of every long coat came from the coat hang's leg push) — thread cmsg_01XWpxyTn3nnw98znVzKdFjsTMtQNY6h6CqMCyRFBsUfXj.
- 2026-11-05: row 12w DONE: THE CLOTH COLLISION (every garment pushed out of the posed MPFB skin on the GPU, layer depth order) — thread cmsg_01XWpxyTn3nnw98znVzKdFjsRJYzgHjRXtmeoBaW2t94T1.
- 2026-11-11: THE MESHY ANIMATION PULL: 130 Meshy library clips through the API (libs 7 MAL4 + 8 MAL5; pull-meshy-anims.py + build-mal.py), 16 idles + 19 walks as creator picks, combat clips unassigned (notes models-assets.md) — thread cmsg_01XWpxyTn3nnw98znVzKdFjsXSsMZ8FeMKTuiKwDFUnTFe.
- 2026-11-13: row 21e: remake batch 3 of 3 (politician .. wizard F, 23 models) in the game as remade looks; status meshy-remake-plan.md section 8 + meshy-remake-batches.md.
- 2026-11-13: row 21e, REMAKE BATCH 2 of 3 (glitch .. police officer, 25 models, first pass: creator pieces first, 20 T2 outfits, 23 unit faces; status per unit = meshy-remake-plan.md section 8) — thread cmsg_01XWpxyTn3nnw98znVzKdFjsWH3rhCgkRMUqVPYHgtTn7T.
- 2026-11-14: row 9 pass 4: THE COAT IN THE WALK (the skirt no longer stays behind on a turn / a slow frame rate); shirt lines at the back waist still open.
- 2026-11-16 — THE NEW RACES (thread cmsg_01XWpxyTn3nnw98znVzKdFjsDBJn8bnEMtiLUUxL1w51CS): Meshy units made + rigged by Claude (Sewer Gator B, Skater F, Banker, Mole Man, Tech CEO, Magician, feathered serpent prop; female politician / professor / clown / lifeguard; 15 male variants under way), files /mnt/project-files/new-races/. Banker wired first (champions-combat.md "THE NEW RACES").
- 2026-11-17 — THE NEW RACES 2 (thread cmsg_01XWpxyTn3nnw98znVzKdFjsDHFgcJVn5weGXFasUcmtg6): 11 Meshy units made + rigged by Claude from mondo's zone-character picks (Delivery Boy, Librarian F, Televangelist, Influencer F, Referee, Florida Man, Boltzmann Brain (unrigged), Wendigo, Karate Frog, Samurai Slug, Cicada Brood), files /mnt/project-files/new-races-2/; all wired as races (champions-combat.md "THE NEW RACES 2").
- 2026-11-19 — THE NEW RACES 3: 4 Meshy units from the 11-19 concepts (Cameraman = R2 folder `paparazzi` + held DSLR `gear/held/paparazzi_camera.glb`, Mechanic, Janitor, Trucker `_v2`), files /mnt/project-files/new-char-concepts-20261119/models/; Sprite AI 128 px sprites; wired as races (champions-combat.md "THE NEW RACES 3"). Other picks of that thread (gambler, hacker, pharaohs, monk, shogun, diver, supers) are not wired here.
- 2026-11-28 — THE DEEP SEA FISH IN PIECES (thread "Remake the deep sea fish with moving parts"): Meshy concepts (three looks, mondo picked C) -> five part models (jawless head, gulper jaw, lure jellyfish, eel tail, side fan) put together by Claude (project files deep-sea-fish/tools/assemble.py) on one 38-joint skeleton, procRig `deepFish`; its own clips for Lure and Abyss Jaws. Notes champions-combat.md "THE DEEP SEA FISH IN PIECES". Waits his look.
- 2026-11-27 — THE SNOWMAN (thread "Add a snowman character"): Meshy concepts -> five part models (snowball, carrot, stick, top hat, scarf) put together by Claude (project files snowman/tools/assemble.py) into one 26-node file, procRig `snowman`; wired as a race with its kit (champions-combat.md "THE SNOWMAN").
- 2026-11-27 — THE COMING RACES 3 (thread "Make Meshy concepts for new characters"): Meshy concepts (realistic) -> image-to-3d + rig by Claude: monster truck (4 parts, assembled), nutcracker (+ jaw bone), leopard girl, draconian, flower girl, leprechaun M/F, doctor + nurse (race `medic`), female martian, Agent Forrest (story cast model); files project files character-concepts/; wired as coming races (champions-combat.md "THE COMING RACES 3").

## THE MUSHROOM GIRL'S NEW MODEL (2026-11-28)
mondo 11-28: a new Meshy mushroom girl from his references, more fan service. Concepts + models in project files `mushroom-girl/`
(gen.py text-only prompts, model.py; four covered variants classic/pink/ghost/glow + two fan-service ones classic_fs/pink_fs).
His pick `pink_fs` (pink hair, frill bandeau + mini skirt, glossy dripping cap) is the race's model now: sprites.js RACE_MODELS_3D
'mushroom girl' -> `Assets/characters/races/mushroomgirl/female/Meshy_AI_mushroom_girl_fs_Running.glb` (+ .opt.glb, in ASSET_MANIFEST).
The first model stays on R2; the sprite, portrait and the remade creator look are unchanged. Proof: project files mushroom-girl/proof/.
Then (same day) mondo's OWN Meshy model replaced it: `Meshy_AI_mushroom_girl_v3_Running.glb` (brown bob, frill growths). Meshy's
auto-rig tore its feet (the legs stood ~1 cm apart), so project files `mushroom-girl/spread.mjs` turns each leg 8 deg out about the
hip before rigging (`rig.py`: Meshy rigging by data URI). Use the same trick on any model whose legs or feet touch.
Then (11-28 morning) his second take replaced it: `Meshy_AI_mushroom_girl_v4_Running.glb`, same leg spread + rig.
Mermaid (F), 11-28: mondo's own Meshy model replaced the f2: `mermaid_tail_v1.glb`, rigged in the cloud (Meshy out of credits) by
`bake-mermaid.py` with the legs weighing nothing and a swimming tail chain. Notes champions-combat.md "THE MERMAID'S TAIL".

## THE OCTOPUS GIRL + THE KRAKEN'S ARMS (2026-11-28)
mondo's own Meshy model (R2 `dirtymondo` inbox/Meshy_AI_Octopus_girl_20261128_texture_remesh_tri.glb, left in the inbox) = the new race
'octopus girl': Meshy rig (1.7 m, 5 credits) + `bake-writhe.py --hair --locks 1` -> `Assets/characters/races/octopus_girl/female/
Meshy_AI_octopus_girl_writhe_Running.glb` (+ .opt.glb); sprite `octopus_girl_px.png` (Sprite AI restyle of a render). The Kraken's
model is now `Meshy_AI_kraken_writhe_Character_output.glb` (the old file stays on R2). Notes: models-assets.md "THE WRITHING TENTACLES",
champions-combat.md "THE OCTOPUS GIRL".
Succubus (F), 11-28: remade from mondo's picture (pink demon, ram horns, black lace + harness, stockings, platform heels, spade tail):
a WINGLESS Meshy body + ONE Meshy bat wing modelled on its own, hung on each side of the back by `bake-wing-part.py` (bones
`ewwing_L/R`, beat `succubus`); the tail swings on `bake-tail.py --narrow 0.028,0.45`. `Meshy_AI_succubus_v3_Running.glb` (v3 11-28: his "scale down her wings a little", `--span 0.69`, was 0.86). Concepts,
scripts and the raw models: project files `succubus/`. Notes models-assets.md "THE WING PART". Her map sprite (same day): `succubus_f_px2.png`, a Sprite AI restyle of the v3 front render (px2: figure 124 px tall, brighter front light, the face prompted; px had a small, flat face).

**12-22, WHO STILL HOLDS SOMETHING ON A HAND WITH NO FINGER BONES** (mondo's ask; the Music Producer is done, champions-combat.md "THE MUSIC PRODUCER ON REAL HANDS"; the Point Guard too, 12-24, same file "THE POINT GUARD ON REAL HANDS"). Not rebuilt, waits his pick.
- Holds it all the time, no MPFB body made yet: Cameraman (camera), Farmer (pitchfork), Demiurge M + F (staff), Cherub (sword), Weatherman (umbrella), News Anchor (microphone),
  Plastic Surgeon (scalpel), Hacker (mouse + keyboard).
- An MPFB body with a finger grip IS made, but the Meshy body is still the default (his OK pending since 11-22): Spy, Men in Black, Witch F, Wizard M, Cowboy M + F, Knight F, Pirate M + F, Marksman M + F, Scarecrow,
  Barbarella, King Arthur, Gangster, Police Officer, Popstar, Gladiator M + F, Shogun, Ninja M + F, Sheriff, Time Cop, Swordfighter M + F, Robin Hood. No MPFB body for: Witch M, Wizard F, Knight M.
- Empty hands until a spell puts a prop in them (three-vfx-effects.js `_HELD_PROPS`), Meshy body, no MPFB one: Medic, Janitor, Plastic Surgeon (Acid Flask, Antidote, Chain Reaction), Gnome, Mechanic, Deep Sea Diver (Repair wrench), Antihero,
  Monarch, Reptilian (Poison Dart blowpipe), Hacker, Cameraman (Doomscroll phone), Artist (Dosed cup), Beast Tamer (whip), Referee (taser), Astronaut (railgun).

### THE REMAKE (2026-11-28, same day; mondo: "her feet are kinda close together and mess up with the animations. I wanted you to remake the models you need in meshy, not use these old models")
Both are NEW Meshy models now (project files `octopus-girl/`: gen.py = concepts on nano-banana-pro with the old model's render as the
reference, model.py = image-to-3D (+ Meshy rig for her), krig.py = the kraken's rig in code; proof `proof/v2_*`).
- Octopus Girl `Meshy_AI_octopus_girl_v2_writhe.glb`: a-pose, feet at shoulder width, twelve-odd tentacles hanging FREE of her back.
  Her hair's colour is her skin's, so the colour mask fails: `--cut 0.857` = under that line the hair hangs free of the body, so the
  hair is every piece of the skin under the line that is not the biggest. 14 locks.
- Kraken `Meshy_AI_kraken_v2_writhe.glb`: an upright squid with ten arms splayed apart. Meshy rigging is for people, so krig.py fits
  Meshy's 24 bone names in code (Hips at 0.30 of the height, the spine up the mantle, limbs unweighted). `--persist 1` = one tip per
  branch the watershed keeps (its suckers and curls made 63 false tips); the spine bones are never freed (the mantle had gone with the
  arms). 10 chains of 6 joints.
Credits: concepts 3 pictures, two models, one rig.

## THE BARBARIAN + THE AMAZON (2026-11-30)
Barbarian (him, her) + Amazon (her) are MPFB creator looks with Meshy T2 outfit pieces and pack bikinis; weapons held by `hold` / `hold2`.
Status: built, playable, waits mondo's look (open: his skin tone, the spear's angle). Owner thread "Build the Barbarian and the Amazon".
Notes: models-assets.md "THE BARBARIAN + THE AMAZON'S PIECES", champions-combat.md "THE BARBARIAN + THE AMAZON".
