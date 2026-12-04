# HAND-OFF PROMPTS — open work, updated 2026-11-15 22:15 UTC (+ "SINCE 11-25" update, 2026-12-04)

One prompt per piece of open work. Paste one prompt into a NEW chat on the other account. Each prompt stands alone.

The live state is always `docs/notes/claims.md` (the board). This file is rewritten from it; when the two disagree,
the board wins. A chat that takes a prompt changes that row on the board in its first PR.

**"Waits mondo's OK" means exactly that.** Nothing unapproved gets built.

Paste this block at the top of every prompt (it is the same for all of them):

```
You are working on Entropy Wars in the repo dirtymondo-sudo/EntropyWars_Prototype.
First: git fetch origin main && git merge origin/main. Then read CLAUDE.md, docs/notes/onboarding.md,
docs/notes/owner-rules.md and docs/notes/claims.md, and follow them exactly (delivery workflow, no tests, browser runs only
for visual changes (RULE #1c), mondo's rules, the board). You are pre-approved to commit, push, open a PR, merge it to main and
run node sync-zip.js --upload in the same turn as each change. Paths under /mnt/project-files in the notes do not
exist for you; the plan files you need are in docs/plans/. Do not build anything the notes mark as waiting for
mondo's OK: ask me instead. Take this work's row on the board (side: second) in your first PR.
```

---

## SINCE 11-25 — read this first (update written 2026-12-04)

`docs/plans/PROJECT_HANDOFF.md` (11-25) is still the base: game, rules, shipping, access. Nothing about access or the
delivery workflow changed since. This section only adds what happened after it. `docs/project-memory/` was refreshed
on 12-04 (`INDEX.md` = the owner's memory index as of today; 55 notes written 11-26 to 12-03 sit beside the older ones).

### What shipped 11-25 -> 12-04 (about 330 PRs, #2577-#2904)
- **Story systems:** story spell learning (captives teach a family, #2579-#2582); mystery dungeons (#2577-#2580);
  QUEST STATES, five forward-only states + botched, `bake-quests.js` planner bake (#2870); the QUEST LOG
  (Active / Heard of / Botched / Complete + NEW LEAD / BOTCHED toasts, #2883); Relationship Web flow boards (#2742-#2744,
  #2842-#2843).
- **DOOR HQ 2.0** (11-26, #2595-#2647): rebuilt Lobby, Cafeteria, Training Room, Door Store (Otto, pawn shop), Garage,
  Ring, Works, Penthouse, H-Wing, sixties refit, no invisible walls, crossing glitches fixed. `find-doorways.js` = THE
  DOORWAY CHECK (nothing and nobody in a doorway). Janus's room under H-Wing (#2850, #2856 = a PvP map).
- **Battle camera + readability:** THE CLOSE VIEW, THE CLEAR SHOT, THE CLEAN READ, THE BIG READ, THE HAND ORBIT, THE CUT
  (covered rooms cut one storey over the fighters), THE DEPTH FIT (#2646-#2704).
- **Seamless exploration -> battle:** the fight start builds nothing new (#2816, #2833). Fights keep the walked room.
- **Combos + finishers:** all 21 COMBO ATTACKS got set pieces (#2872; a spell pass now includes combos). FINISHERS
  "show it, don't say it" (#2873-#2878): captions off (only the Sedan's NO WITNESSES stays), slanted letterbox bars with
  the name bottom-left.
- **Spell polish passes:** five threads gave ~150 spells their own looks, props and Meshy cast clips (#2745-#2757,
  #2901-#2904; clip library `MAL9_Sniper.glb`). Water spells look like water (#2854); earth spikes are real rocks (#2846).
- **New units** (all playable unless noted): Demiurge (two forms, cataclysms), Monster Truck, Nutcracker, Leopard Girl,
  Draconian, Flower Girl, Leprechaun, Medic, Martian Girl, Sedan Bot (car <-> robot), Origami Girl, Snowman, Occulus,
  Actor/Actress, Harpy, Moth Queen, Succubus remake, Mermaid v2, Octopus Girl + Kraken, Voidweaver, jellyfish units,
  deep sea fish, Janus (Stalker), Saturn (boss), Cherub + Seraph, The Interface, Sophia + Archon, Ouroboros, Venus +
  Emperor, Artist + Tarotdactyl, the Wizard split (Wizard, Witch + Warlock, Sorcerer + Sorceress), Pit Hydra (boss),
  Barbarian + Amazon, Hyperbolea's beasts, Golem + Skeleton rebuilt in parts.
- **The shape-shifters (12-02/03):** Tangram (#2879), Black Goo (#2888), Claymation Kid + Girl (#2889, #2899), Hourglass
  three forms + sand inside her (#2885, #2890, #2894, #2897), Topiary (#2884, #2898), Stained Glass Saint (#2882,
  #2900), Neon Sign Girl (#2886, #2891, #2896), Clown's Balloon Dog summon (#2881); polish #2895.
- **Party builder:** every spell hover plays as in battle, forms and held looks included (#2892); loadout layout
  (#2753); team room camera fixes.
- **World:** Disaster City THE SPREAD (districts apart, Highway through the city, #2703), the Harbour joined into the
  city's room (#2709), traffic lights, manholes into the Sewers, bus rides, subway stairs, THE CLEAR WALK
  (`find-cramped.js`), doors off the steps (`find-step-doors.js`); Hyperbolea (sword-and-sorcery land, now on the
  surface south of Came A Lot's Forest, #2818-#2835); North Hole + South Hole down to Hollow Earth (#2839-#2841); the
  Black Cube / DMT realm on Saturn (#2697, #2702); Katana + Volcano Island one room (#2815); THE KRAKEN WATER (no unseen
  walls in the seas, #2811-#2814); Haunted House rebuilt walk-in (#2807); New Haven Hospital + interiors (#2859-#2866);
  THE VISTAS far mountains from real elevation data (#2762-#2765); foliage passes (grass, rock line, far clumps).
- **Pack props placed across the game:** medieval hut, PSX western interior + desert, melee, Florida beach, military
  vehicles, storage + construction, PSX home interior, Japanese school, PSX candles (the ring of candles is GONE, never
  bring it back). Bake tools for each are listed in CLAUDE.md TOOLING.
- **Perf + memory:** GPU-compressed texture copies + the main-menu leak (#2871); D.U.M.B. WebGPU crash (#2869); Bayside
  2 FPS loop (#2847); no light breathes on a timer (#2763); every new GLB gets its optimized copy (RULE #1f,
  `find-unoptimized.js`, #2759).

### Still waiting on mondo's look (do not rework these unless he says what to change)
The shape-shifters (Goo, Claymation, Hourglass, Topiary, Saint, Neon), party-builder hover (#2892), quest log (#2883),
finisher batches 1/3/4, the combo set pieces, Hyperbolea, North/South Hole, New Haven interiors + hospital, Haunted
House rebuild, Janus's room, the Resurrection statue, Sophia/Archon/Ouroboros/Venus/Emperor, the cube landscapes, the
vistas, the CT garage. Older waits are in `docs/project-memory/INDEX.md` ("Open / waits his look") and
`PROJECT_HANDOFF.md` §7. The FREEZE PLAN for every zone (`freeze-plan-20261123.md`) still waits his OK: do not start it.

### Rules added or sharpened since 11-25 (the rest are in PROJECT_HANDOFF.md §2 + owner-rules.md, still binding)
- **Finishers: show it, don't say it.** No caption text (only the Sedan's NO WITNESSES). And **no code-made 3D models**
  in finishers ("not trying to replace text slop with 3d slop"): particles, light, camera, or R2 pack props only.
- **No road to nowhere (11-30):** roads only where they lead to a zone or a gate; no dead-end trails.
- **Combos are part of every spell pass** (the 21 COMBO ATTACKS, `playtest_combos.js`).
- **Every new model gets its optimized copy** in the same PR (RULE #1f in CLAUDE.md).
- **Reuse pack props, never code-built stand-ins** (real pack TVs, clocks, mirrors replaced code boxes, #2867).
- **Female units attractive (fan service)**; no weapons in outfits; each new unit has its own combat style.
- **Project storage is nearly full** (~9.7 of 10 GB on the owner's side). On your side keep big files on R2, not in
  project files.

### The hard rules, one more time (most-broken ones)
Never delete content he didn't name (fix a broken setting, don't remove it). Never invent rules, characters or lore:
search the notes, then ask. Fix a thing everywhere it shows (creator, board, HQ, team room, party builder, editor).
Reuse R2 assets and existing props (search `MODEL_LIST.md` first); never rebake or repaint his textures. Never Chrome
for him (Mac M1, Firefox, WebGPU). Bloom off, fog ON. Every door opens; no crevices or drops with no way back; highways
follow the raised Badlands standard. Stable 60 FPS, no whole-scene scans in anything that repeats, dispose what you
create. UI: text cut-off is top priority, back red / confirm green, PS1 black panels with a white outline. Story source
of truth = Relationship Web + Story planner. Any UI/HUD/VFX/camera/map DESIGN = plan + mock-up first, build only after
his explicit OK.

### BLENDER IN THE CLOUD (how this project uses it; you have never needed it yet)
There is no Blender app anywhere and nothing runs on mondo's computer. Blender runs **headless inside your own cloud
container** as the Python module `bpy`, driven by the repo's `bake-*.py` scripts (about 30 of them, e.g.
`bake-pack-pieces.py`, `bake-wing-cut.py`, `bake-rig-fix.py`, `bake-shapes.py`, `bake-meshy.py`). You never open a window.

1. **Install (once per container, ~1-2 min):** `pip install bpy==5.2.3` (add what a script's header lists, often
   `pillow numpy scipy`). bpy needs **Python 3.13** (the cloud image has it: `python3 --version`). Check:
   `python3 -c "import bpy; print(bpy.app.version_string)"`. The container is wiped when the session ends, so expect to
   reinstall in a new chat.
2. **Run a script:** `python3 -I bake-<tool>.py <args>`. Each script's header comment says its arguments and which
   notes section explains it (the CLAUDE.md TOOLING list has one line each). Old headers that say
   `blender -b -P <script> -- <args>` work the same as `python3 -I <script> <args>`.
3. **Inputs + outputs:** download the source GLB / .blend from R2 (`curl` from cdn.entropywars.net;
   uploaded packs sit under R2 bucket `dirtymondo`), write the result to a scratch folder, then upload with `node sync-zip.js --put <file> <R2 key>` and make its
   optimized copy (`node find-unoptimized.js --fix --keys <key>`, RULE #1f). Keep big working files out of the repo.
4. **Checking the result:** (a) read the GLB's JSON chunk with a short node script (node names, bones, skin present,
   triangle counts) as PLAYTEST_NOTES.md "Rigged 3D unit models" shows; (b) render a still: bpy can render the scene
   to a PNG headless (set `scene.render.engine = 'BLENDER_WORKBENCH'` or EEVEE, `bpy.ops.render.render(write_still=True)`),
   then look at the PNG yourself; (c) for anything visual, the final proof is the game itself through `probe-fast.js`
   (RULE #1c), never only the Blender render.

**Typical jobs here and the tool that already does each (reuse, don't write a new script if one fits):**
- **Cut a door into a pack building** (mondo: "just cutting out a rectangle of the building where the door is"):
  `bake-pack-pieces.py` `holes` -> `<model>_open.glb`, wired as data.js HQ_PACK_BUILDINGS `open`. Notes:
  areas-complexes.md "THE CUT DOORS" + "THE DOOR FINDER".
- **Fix a Meshy model's edges or rig:** shoulders/joints `bake-rig-fix.py`; spring bones (capes, hair, tails, wings)
  `bake-sway.py`, `bake-tail.py`, `bake-wings.py`, `bake-writhe.py`; cutting wings or parts off a whole Meshy model
  `bake-wing-cut.py`, `bake-winged.py`; shape keys `bake-shapes.py`. When a Meshy source is fused or jagged in a way an
  edge fix can't clean, mondo's rule is to **regenerate it in Meshy**, not hack the mesh. Notes: models-assets.md
  (search the tool's name).
- **Turn an asset pack (.blend / .fbx) into game GLBs:** the `bake-*-pack.py` family, art unchanged. Never rebake or
  repaint his textures.
- **Characters (MPFB2 bodies, clothes, faces):** `bake-mpfb.py`, `bake-outfit.py`, `bake-face.py`, `bake-clothes.py`;
  read docs/notes/character-models-plan.md first.

### Delivery (unchanged, restated because it is the step most often missed)
Every change: commit on your branch, `git fetch origin main && git merge origin/main` (conflicts: keep BOTH sides),
PR, merge to main, then `node sync-zip.js --upload` and bump the `?v=` token in index.html whenever an R2 file changed
(RULE #1 / #1b). If the upload is refused, the fallback is the CUMULATIVE SYNC ZIP: every R2 file that differs from
origin/main, all inside ONE top folder named like the zip (`ENTROPY_WARS_SYNC_<UTC yyyymmdd-hhmm>/`), never `zip -j`;
list each file with sha256[:8] and say "upload only the newest sync zip". A docs-only change needs no upload.

---

## ALREADY RUNNING ON THE OTHER ACCOUNT (no prompt needed: carry on in the same chat)

| Work | Where it stands | Waiting on |
|---|---|---|
| The Estate | Built, look pass merged and seen in the browser. | mondo's look. |
| The Beach (`site_prebuilt_bermuda_beach`, plan 4) | First delivery merged; the Flying Dutchman moored at the Long Pier. | mondo's look. |
| The Mountains + the Hollywood Hills + the city's north beach | Plan 2 built: Hills room, Shasta / Olympus swap, north beach. | mondo's look. |
| The Desert's insides | Hangar 18, the White Rooms and the inside of the Great Pyramid built. Row is `free` again. | mondo's look; his answer on the King's Chamber > Turning Tomb door. |
| Disaster City frame rate | 36.9 FPS at 3,264 meshes after THE SPLIT STACK (#1508); THE KEPT LIGHT LIST merged. | mondo's F3 numbers. |

## DONE SINCE THE FIRST LIST (nothing to hand over)

- The Woods trees: approved and live (PR #1501, #1503, #1507). The cabin has no game role yet (mondo's answer).
- Camelot castle redesign 2: built (one palace on a two-step hill). Not seen on screen yet.
- University Tomb plaque: live (PR #1493); only the look check is left (prompt 5).

---

## PROMPTS STILL OPEN

### 1. First quest cutscenes: the three open shots
```
Task: finish what is left of the first quest's cutscenes (quest ORIENTATION, six scenes A-F).
Read: docs/notes/story-party-progression.md "THE QUESTS", "THE CUTSCENES" and every later cutscene section down to
the newest (the 15 Nov notes, the shaft ride, the foyer), "THE CUTSCENE EDITOR";
docs/project-memory/first-quest-cutscenes-20261112.md, cutscene-camera-rules.md, cutscene-editor-20261115.md,
quest-system-20261112.md; docs/plans/cutscenes/ (plan_15nov_ride.jpg, plan_15nov_foyer.jpg, the storyboards).
State: everything shipped in PR #1518: all 15 of mondo's editor notes, the shaft ride (open cage, glimpses of The
Sewers, The D.U.M.B., The Cavern, Atlantis, Leylines) and the bigger foyer (7 m atrium, the DOOR logo wall). Three
things are NOT proven: (1) the lift-door opening shot: the doors may not open on screen; (2) walking into the foyer
from the hall after the atrium change; (3) Agent Locke's walk-off.
Do: check those three in the code, fix what is wrong, and tell me exactly what to look at on my screen for each.
Rules: the lines in data.js STORY_CUTSCENES are mondo's words, never rewrite or invent dialogue; bake his Cutscene
Editor exports with node bake-cutscenes.js; the player never speaks; no NPC walks into a scene; faces sit above the
subtitle bar; follow cutscene-camera-rules.md. Code: director EWScene (three-camera.js), host map.js _questHqScene.
PLAY in the cutscene editor must work from anywhere.
```

### 2. Camelot Kingdom: Keep floors, Undercroft, Sky Castle, house kinds
```
Task: continue Camelot Kingdom (room site_prebuilt_camelot_kingdom, built by bake-camelot.js from
docs/areas/camelot/layout.json).
Read: docs/notes/areas-complexes.md "CAMELOT CASTLE, REDESIGN 2", "CAMELOT KINGDOM, PLAN 3" and the two
"CAMELOT KINGDOM ON PLOTS" sections; docs/project-memory/camelot-kingdom-plots-20261115.md; docs/plans/camelot/
(camelot_castle2_next_plan.png + draw-castle2-next.py are the plan for this task).
State: plan 3 and castle redesign 2 are built and live (one symmetrical palace on a two-step hill in the centre, the
village inside the town wall, the moat, the woods ring). Redesign 2 has not been seen on screen. The plan for the
next four pieces (the Keep's upper floors, the Undercroft, the Sky Castle, the village house kinds) is posted as
camelot_castle2_next_plan.png and WAITS mondo's OK.
Do: ask me whether that plan is approved and for mondo's notes on the built castle. Build only after the OK, through
bake-camelot.js. Known trap: sloped rooms make hqCastleTower arc decks NaN.
```

### 3. Disaster City, Civic Center as Washington DC
```
Task: continue the Civic Center district of Disaster City (district file docs/disaster-city/districts/C.js; the city
room site_prebuilt_downtown_streets is written by bake-disaster-city.js).
Read: docs/notes/areas-complexes.md "DISASTER CITY, CIVIC CENTER", "DISASTER CITY, THE DISTRICT MOVE", "THE ROADS
JOIN AGAIN"; docs/project-memory/disaster-city-civic-20261113.md, disaster-city-civic-interiors-20261115.md,
dc-civic-interiors-pass2-20261115.md, disaster-city-real-cities-20261115.md; docs/disaster-city/pack-claims.md;
docs/plans/disaster-city/civic-dc/; the notes at the bottom of docs/notes/claims.md addressed to the Disaster City
holder (the Beach door and the north beach).
State: exteriors and two interior passes are live. The Washington DC restyle is in progress. Two concepts wait
mondo's OK: the seated statue and the blossom tree (pictures in civic-dc/). They are Meshy pieces, so they need his
approval before they are made.
Do: ask me whether the two concepts are approved; continue the DC restyle. A plot id is a NAME, not a place: district
files write in their home squares and docs/disaster-city/move.js places them. When you bake the city, point its
`harbour` door at { room: 'site_prebuilt_bermuda_beach', at: 'quay' } (see the board's notes).
```

### 4. Disaster City, Financial district (design + interiors second pass)
```
Task: continue the Financial district of Disaster City (docs/disaster-city/districts/F.js, F-detail.js, F-inside.js,
F-london.js, F-atmos.js).
Read: docs/notes/areas-complexes.md "DISASTER CITY, THE FINANCIAL DISTRICT'S ARCHITECTURE" and "FINANCIAL'S BOX LETTERS";
docs/project-memory/dc-financial-district-20261113.md, dc-financial-interiors-pass2-20261114.md.
State: London look and interiors pass 2 are live. Both the design work and the interiors work stopped on a question
to mondo (see the "open" lines at the end of those two memory files).
Do: tell me the open questions from those files in one short list, get mondo's answers through me, then build.
```

### 5. Disaster City, University: check the Tomb plaque
```
Task: small follow-up in the University district of Disaster City (docs/disaster-city/districts/U.js).
Read: docs/notes/areas-complexes.md "DISASTER CITY, THE UNIVERSITY DISTRICT";
docs/project-memory/dc-university-buildings-20261113.md, dc-university-interiors-pass2-20261113.md.
State: the Tomb plaque is live (PR #1493). Nobody has checked that it faces OUT from the wall and sits centred over
the doors. The University interiors atmosphere work also stopped on a question to mondo.
Do: check the plaque's facing and position from the numbers in U.js (which way the wall's outside is, where the
doors are) and fix it if wrong; tell me what to look at on screen. List the open interior question for me.
```

### 6. Disaster City, plot heights after the district move
```
Task: the plot heights of Disaster City after the district move.
Read: docs/notes/areas-complexes.md "DISASTER CITY, THE DISTRICT MOVE" and "THE ROADS JOIN AGAIN";
docs/disaster-city/move.js, levels.js; docs/plans/disaster-city/ (city_built_map.jpg, city_relayout_plan.jpg,
city_roads_joined.jpg, levels-proposed.json); docs/project-memory/disaster-city-relayout-20261115.md,
disaster-city-vertical-20261113.md.
State: the district move is built and live (PR #1482): coast = Entertainment, Bayside, Industrial from north to
south; Southside in the south; the roads join again. The heights still need their own pass, and there is an open
highway-column question in the relayout memory file. Two optional calls mondo has not made: delete the Boxing gym,
turn the tanker (do neither unasked).
Do: post a heights plan picture first and wait for mondo's OK. The ocean stays by Bayside and the Beach; the north
beach strip (B.js beach(), EDGES.n.cap) belongs to the Mountains holder.
```

### 7. DOOR HQ elevator redesign
```
Task: the DOOR HQ elevator redesign.
Read: docs/plans/door-hq/elevator_redesign_mockup.jpg; docs/notes/hq-building-rooms.md (search "elevator" / "LIFT");
the newest cutscene sections of docs/notes/story-party-progression.md (the foyer's front lift and the shaft ride were
rebuilt on 11-15 and must keep working).
State: the fix for the elevator (bigger car, exit fix) is live. The redesign is a MOCK-UP that waits mondo's OK.
DOOR HQ is the one handmade area: it is never plot-built.
Do: ask me whether the redesign mock-up is approved, then build it as drawn.
```

### 8. DOOR HQ Main Hall freeze / crash
```
Task: the DOOR HQ Main Hall crash on mondo's machine (Firefox, M1 Mac, WebGPU, no console error).
Read: docs/notes/rendering-loading-perf.md "THE CRASH TRAIL", "THE HOLDERS", "THE UNDRAWN MAPS", "THE WALK DROPS UNIT
MODELS TOO", "THE SMALL PROPS", "THE CITY AT 5.5 GB", "THE BUILD IN ONE GO";
docs/project-memory/hall-crash-trail-20261115.md.
State: memory fixes are live (PR #1438 to #1458, then #1479). The crash was never reproduced in a cloud browser, so
the fix is unconfirmed. Every load prints a [CRASH TRAIL] block in the console.
Do: wait for mondo's report. If it still crashes, ask me for the [CRASH TRAIL] block and the F3 MEM line from his
machine and work from those. Do not guess a cause without them.
```

### 9. The next zone of the world plan
```
Task: plot-build the next zone of the world plan. Built so far: Disaster City, The Woods, Camelot Kingdom, The
Desert, The Mountains, The Estate, The Beach. Not built: The Sewers, The D.U.M.B., The Cavern, Leylines, Heaven +
Hell + Vatican, Outer Space, The Deep (with Atlantis), Antarctica, the Astral Realm. Ask me which one mondo wants.
Read: docs/plans/world-zones/zone-layout-proposals.md and that zone's <zone>-layout.json + <zone>_plot_plan.png
(layout 3 is the approved world layout); docs/plans/world-areas/world-areas-proposal.md (revision 2 holds mondo's
answers); docs/project-memory/world-zones-plan-20261115.md; how the finished ones were made: bake-estate.js and
bake-beach.js (the newest) and their sections in docs/notes/areas-complexes.md.
Rules: every area is plot-built like Disaster City (12x12 squares of 3.5 m per plot, districts). Post a plot plan
picture and WAIT for mondo's explicit OK before building. When the new area ships, retire its old rooms in the same
PR (data.js DOOR_HQ.retired) and point saves, map and doors at the new room; leave a note on the board for the holder
of any neighbour whose door must change. Units' homes follow data.js DOOR_TEXT.POINT_OF_ENTRY. Never invent names,
characters or rules.
```
