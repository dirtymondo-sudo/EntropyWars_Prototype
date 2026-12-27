# Entropy Wars — Playtest Engineering Notes

Reverse-engineered notes so any future session can drive the game without
rediscovering it. The game is a browser Tactical-JRPG PvP; the server is just
matchmaking/relay — all gameplay logic is client-side.

## ✨ THE POLISH PROBE — the offline HQ probe with the post ON (2026-09-21, LATEST) — three-renderer.js, three-post.js, data.js, map.js, premium-polish.test.js

The premium polish (PREMIUM_POLISH_PLAN §9) was photographed with a SCRATCH variant of `playtest_hq_offline.js` that
does NOT set `EW_HQ_NO_POST` (the bloom / vignette / retro passes and THE AUTO EXPOSURE run) and prints
`ThreeRenderer.hq.polish()` + `ThreePost.getAutoExposure()` + `hq.seats()` / `hq.kicks()` after the shots; a SIT test
(`hq.sit(seats[0].id)`) and a KICK test (teleport 2 m south of a bin, `hq.dev.press('w', true)` — HOLD IT SIX
SECONDS: the headless swiftshader frame rate is ~4 fps and the walker's dt is capped at 0.05 s, so a 1.3 s hold moves
the walker 0.6 m, not 3). Findings: the cafeteria's tables / bins / door frames cast onto the floor and the walls; the
corner AO reads at the dado; the dust is visible; a bin kicked from the south rolled 1.7 m and kept rolling; a seat
sat the walker (the target read SEATED · STAND); the basilica's candles cast long shadows; THE BEAM'S PRISM did not draw
until `uW` was widened (`HQ_SHAFT_UW` 2.6 — the ray shader discards the box's own faces at r ≥ 1; the battle's
shafts have the same arithmetic and have only ever drawn their pools + motes); after it, the basilica's nave shows the
three window beams and their pools (`shots/polish/site_prebuilt_vatican_basilica_nave2.png`). Probes fight the test suite for CPU: a probe run beside `npm test` misses its 9 s
room build and reads an empty scene — run them apart. `THREE.Scene is not a constructor` at index.html:1611 is a
PRE-EXISTING page error of the offline harness (the module script), not the polish.

## 🌲 THE WOODS FIXES — the offline pass on the forest (2026-09-16, LATEST) — three-renderer.js, data.js, hq-woods.test.js, playtest_hq_offline.js

`node playtest_hq_offline.js site_prebuilt_fairy_forest_clearing '[{"name":"spawn","x":-0.9,"z":14,"face":0,"pitch":-0.08,"fp":true}]'`
(and `_stair`, `_deadmans`). What it found: NOT ONE TREE in any woods room — `_hqBuildCave` gave `_nrTree` a
bare `{ ts, rng }`, the stand-in threw on `K.cyl`, the catch swallowed it. Fixed with a real `_nrKit` + THE
TREELINE (`shell.forest`, rings past the grid; `[HQ] treeline: N trees past the grid` under EW_HQ_DEBUG — 314 on
the clearing, 191 on the stair room). The shots show the trunk-and-sphere STAND-INS (the foliage OBJs 404 here);
the real look is unseen. The staircase is the board's barrier_passage flight (`stair:` on a slope legend row);
Dead Man's Cave is an enclosed brick culvert (shoot it `fp: true` — a 5 m corridor). Harness note: the eaten-ESC
rule (C-28) reads the headless pointer-lock loss as ESC and opened THE PAUSE MENU over the first shot of a long
build — the harness now calls `_hqPauseDrop()` / `_hqResume()` before each teleport and hides `#hqPause` before
the shot.

## 🪑 THE VISUAL PASS — the offline HQ probe (2026-09-16, LATEST) — playtest_hq_offline.js, three-renderer.js, data.js

The CDN is BLOCKED from the sandbox now (`CONNECT cdn.entropywars.net` → 403), so
`playtest_hq.js`'s Node-side asset cache cannot fill. `node playtest_hq_offline.js
<room> '<views json>' [--nogltf]` photographs a room anyway: repo scripts from disk,
three r128 / React / socket.io from node_modules (`npm i --no-save three@0.128.0
react@18 react-dom@18`), stand-in textures coloured by file name, every GLB a 404
(procedural props only — the serving line, the desks, the shelves, the procs;
`--nogltf` also removes `THREE.GLTFLoader` so the kit helpers build their
STAND-INS, which is how the vehicle scale in a site room was measured: traverse
`ThreeRenderer.hq.dev.hqScene()` for `_ew_vehicle` groups and read their Box3 ÷ 73).
A view = `{ name, x, z, face, pitch, fp, dist }` (the `hq.dev.teleport` record; a
third-person view inside a small room clips the boom into the wall — use `fp:
true`). `EW_HQ_DEBUG` is set, so the TABLETOP SEAT prints every raised prop with
nothing under it (`[HQ] tabletop <key> in <room> has nothing under it at y`) —
with GLBs 404ing that list includes everything on a GLB desk; read it in a room
whose furniture is procedural, or ignore the GLB rows. Findings that matter:
- The placer assumes every GLB's front is +Z. It never was measured for the
  chairs, the couches or the round cubicle — `front: 'back' | 'open'` measures it
  now (three-renderer.js `_hqAutoFrontYaw`; synthetic check in
  hq-visual-pass.test.js). A new seat / booth GLB = set `front`, never `rot`.
- A hand-typed `y` is the author's intent, the mesh is the truth: `_hqSeatTabletops`
  seats a raised small prop on the surface under it (±0.3 m). Type the surface
  you mean; the number no longer has to be exact.
- The kit helpers (`_hzMiscKit` / `_hzDoorKitGLB` / `_hzVehicle`) size in tiles
  and read `_hzKitTile()` — a site room's setting runs at 127.75 units a tile,
  the battle at CONFIG.tileSize. Never read `CONFIG.tileSize` in a helper a room
  can call.

## 📋 THE TUTORIAL — ORIENTATION, DAY 1 (2026-09-13, LATEST) — data.js, ui.js, battle.js, state.js, hud.js, map.js, index.html, styles-base.css, styles-cinematic.css, tutorial.test.js, check-tutorial-drift.js
Token → `20260913-tutorial-01-cors`. Main menu → TUTORIAL → the shelf: the
ORIENTATION TAPE (ui.js `doorTapePlay`, `#doorTape`), three core lessons and
six optional ones (data.js `TUTORIAL_LESSONS`), each a scripted VS-CPU match on
`prebuilt_training` driven by ui.js "THE TUTORIAL RUNTIME" (`window.Tutorial`).
See CLAUDE.md "THE TUTORIAL" for the architecture and THE DRIFT REGISTER rule.

### Driving it from a harness
- `window._goToTutorial()` → the shelf; `window.doorTapePlay()` → the tape
  (returns a Promise; `doorTapeSkip()` ends it); `Tutorial.start('first_steps')`
  → boots the lesson directly (no tape); `Tutorial.state()` → `{ lesson, step,
  idx, finished, events }`; `Tutorial.skipStep()` → advances the live step
  (ack steps too); `Tutorial.leave(true)` → tears the lesson down quietly.
- The boot poll waits for `state.phase === 'battle' && state.round >= 1 &&
  state._blitzActiveUnitId` (the loading screen + the classic VS card run
  first; the intro cinematic is forced off for the lesson).
- Unit ids are `1-0`, `1-1`, `2-0`, `2-1` (lesson keys `p1-0`…). A lesson
  step's goal reads `_tut.events` (the engine's `_tutEvent` reports) + live
  state; a refused verb (`_tutActionAllowed`) nudges the coach and plays the
  error sfx — a harness that clicks a greyed blade gets nothing, by design.
- The coach is `#tutCoach` in `#game-viewport`; `[data-tut="continue"]` is the
  CONTINUE button; `.tut-glow` marks the pointed-at HUD element;
  `.hrlg-blade.tut` the taught verb.
- Nothing is recorded (no finalizeMatch); `checkWin` is blind while
  `window._tutActive`. A forfeit from the pause menu just leaves the lesson.

### To eyeball (no playtest run — RULE #1c)
The coach card's placement (top-right, 340 px), the tape's beat timings and
the drawn slides, the dummies' pacing, SMITE reading WEAK on the zombie, the
marksman's reach from the spawn row, the `visible` goal under fog, the RANGE
console round-trip (tape → lesson → back at the console).

## 🧠 AI GEN-305 CHAMPION ADOPTED + HEADLESS LAB RUNNER + SIM CLOCK (2026-09-06, LATEST) — battle.js, ai.js, map.js, state.js, three-renderer.js, index.html, train_headless.js, ai-weights.test.js, asset_cache.js
Token → `20260906e-cors`. The user's gen-305 export (17,832 matches, 18 passes,
`ewaiweightsgen305.json`) is now the shipped default weight set, the trainer
grew 11 knobs, every lab records HOW matches end, and the sims run ~5× faster
per tab (and N tabs at once via a repo-tooling runner).

### Weights (schema 13 stays — new keys need no bump, loadAIWeights defaults them)
- `AI_WEIGHT_DEFAULTS` values = gen-305; every entry keeps the value it
  replaced in **`prev`** (gen-105). Six `_v4` defaults are mirrored into ai.js
  `AI_TUNE` (killBase 116.6, supportKillPremium 128.1, mpValuePerPoint 0.529,
  pressActionValue 181.6, focusCommitBonus 117.5, threatCostFactor 0.082) and
  the `wght()` fallback literals follow. `ai-weights.test.js` enforces
  table↔AI_TUNE parity, no dead keys, no `AI_TUNE.<trainable>` bypass reads,
  ranges sane, probes handled (`npm test` runs it).
- Shape of gen-305 vs gen-105: MORE kill-hungry (killBase +66%, killBonus
  99, comboKill 25, press refund 113 / floor 182, focus fire 117) and MUCH
  less cautious (threatCostFactor pinned at the range FLOOR 0.25→0.082;
  mpValue barely moved), while objective seeking came back UP (nexus 19→39,
  HG seek 4→19, scanner 12→34 near its ceiling). Tower weights never moved in
  200 gens. Ranges were widened on the saturated side (killBonus max 160,
  pressRefund max 180, scanner max 50, killBase max 160, threatCost min 0.02).
- **CAVEAT — self-play degeneracy**: mirror self-play rewards whichever side
  closes first (the timid mirror loses on composite points), so
  threatCostFactor→floor is expected in self-play and NOT proof it's better
  vs humans. Gauntlet it (below) and playtest it before trusting the
  recklessness. `deathRiskFactor_v4` is now trainable as the other safety
  valve.
- **11 NEW trainable knobs** (all live every match, routed via `tuneW()`):
  killOutputTurns, woundedPileOn, reviveBase, ccOutputFactor,
  statusSetupFactor, buffStageFactor, deathRiskFactor, jointSearchDiscount,
  healSafetyDiscount (noMult fractions), towerLowHpPush (probe `tower`),
  moveHighGroundMelee (probe `height` = board has any elevated tile).
  towerBase/towerDefend now carry probe `tower` too. 28 keys total.
- **Strength test baseline toggle**: dashboard buttons / console
  `_ewSetStrengthBaseline('prev'|'default')` (persisted). `prev` = gauntlet
  the shipped champion against the gen-105 values it replaced — the ONLY way
  to verify an adoption after the defaults have moved (with `default` the two
  sides are identical → the panel warns). Export carries `baselineSource` +
  the baseline weight table. **The gen-305 adoption has NOT been gauntleted
  yet** — run Strength Test with Baseline: previous champion (or
  `node train_headless.js --lab strength --baseline prev`).

### Win-condition telemetry ("which win condition carries the game?")
- Training, Strength and Balance stats all tally `state._winCondition` +
  rounds per match: `stats.winConds[cond] = {n, rounds}`; the three
  dashboards render a **How Matches End** bar group; the training export has
  `_meta.winConditions` and each experiment carries `winConds.{high,low}`
  (did HIGH win by racing the Cube while LOW wiped?); strength splits
  champion-wins-by vs baseline-wins-by; Balance `matchLog` rows gain `wc`.
- First data (headless, arena, map rotation, gen-305 mirror teams, 149 + 11
  matches): **arena_composite 93 %, sudden_death 5 %, wipeout 3 %, Cube 0 %,
  Keys 0 %, Nexus dominance 0 %**, avg 16 rounds = the 15-round limit. In
  AI-vs-AI arena the game is decided by the clock composite (kills ×15,
  tower-dmg %, Keys ×35, nexus rounds ×6), essentially never by an objective
  finish. Consequences: (1) the tower/HG/nexus weights are being graded by
  their composite POINTS, not by closing games — fine if that is the arena
  you want, but "balanced win conditions" needs the objectives to be
  reachable in 15 rounds for an AI (Cube HP / Key spawn timing / nexus hold
  requirements) or a longer limit; (2) TDM/clash/gauntlet training never
  exercises them at all. Re-run Balance Lab per mode and read the new group
  before touching numbers.

### Faster sims: the SIM CLOCK + no-render + parallel headless runner
- Measured here (4-core sandbox, swiftshader): real clock 7.3 matches/min per
  tab (≈ the user's 7–8/min from the gen-305 timestamps) → **virtual clock
  37 matches/min per tab (~5×)**, 2 tabs = 74/min, 0 AI-watchdog fires, 0
  page errors. Where the time went: not the AI — ~300 nested `setTimeout`
  links per match, each ≥4 ms (Chrome's nested-timer clamp) even at ×64.
- **battle.js SIM CLOCK** (search `SIM CLOCK`): while `window.EW_SIM_VIRTUAL_CLOCK`
  and a turbo auto-sim are on, `window.setTimeout/clearTimeout` route into a
  due-time-ordered queue drained back-to-back via MessageChannel (8 ms
  slices, `EW_SIM_CLOCK_BUDGET_MS`). Relative order is preserved exactly;
  only idle gaps vanish. `setInterval`/rAF stay real. Raw timers stay at
  `window._ewRawSetTimeout`; `_ewSimClockStats()` for inspection. map.js
  auto-enables it on entering the three labs (`_ewLabSimClockDefault`) and
  hands the flag back on leaving; set `EW_SIM_VIRTUAL_CLOCK = false` in the
  console before launching to keep real time (watchable board).
  `state._aiSafetyFires` counts 3 s watchdog rescues — non-zero under the
  virtual clock would mean a real-time gap in the action chain (none seen).
- **No render**: `window.EW_SIM_NO_RENDER = true` → three-renderer.js
  renderFrame skips every GPU pass (1 fps bookkeeping tick so tweens retire)
  and state.js renderIfDirty coalesces battle-phase DOM renders to one per
  500 ms (`EW_SIM_DOM_RENDER_MS`). Gameplay never needed frames — the AI
  reads state. Opt-in; the runner sets it.
- **`node train_headless.js`** (repo tooling; `--lab train|strength|balance
  --workers N --minutes M --mode --map --weights file.json --baseline prev`):
  starts the server if needed, N Chromium contexts (own localStorage each),
  serves the REPO copies of the R2 scripts (asset_cache `LOCAL_ASSETS`, so
  local edits are what runs; `LOCAL_ASSETS=none` for the live build), shards
  the 28 weights across workers (`window.EW_TRAIN_KEYS`), polls
  `_ewTrainSnapshot()`/`_ewStrengthSnapshot()`, writes
  `shots/train/<stamp>/worker-N.json` + **`merged-weights.json`** (Export
  format — Import it in the Training panel or `--weights` it into the next
  run). Sharded coordinate descent: every worker tests its keys against the
  same starting champion, merged at the end. Hooks added for it:
  map.js `_ewSimSetup(mode,map)`, battle.js `_ewTrainImportWeights`,
  `_applyImportedWeights` (shared with the Import button).
- asset_cache.js gained an **npm mirror** fallback (three r128 build +
  examples, socket.io client, React UMD, THREE.MeshLine from node_modules)
  used when a CDN fetch fails or `ASSET_CACHE_NPM_MIRROR=1`; install with
  `npm install --no-save three@0.128.0 react@18.3.1 react-dom@18.3.1
  three.meshline`. (This sandbox's egress blocks every CDN, which is how it
  got tested.)

### Next
1. Gauntlet gen-305: `node train_headless.js --lab strength --baseline prev
   --workers 4 --minutes 30` (or the in-browser Strength Test with Baseline:
   previous champion). Ship only if Wilson-95 low > 50 %.
2. Read How-Matches-End per mode in Balance Lab before any balance change.
3. Long headless training pass on the 28 keys from gen-305 (`--weights`).

## 🚪 THE CROSSING — the opening cinematic arrives through a door (2026-09-06, LATEST) — three-renderer.js, battle.js, index.html
The 2026-08 intro marched both teams up a "grand staircase out of the void"
built from one level BELOW the spawn-zone lip, 0.5–1.6 tiles out, with a
causeway floating 1.6–5.2 tiles out. MAP SETTINGS (same day) put a plateau
apron flush with the tile tops exactly there, so the flight and the causeway
were inside the apron and the units walked up through solid ground (and
through the moat on Camelot/Hell/Atlantis/Technoticlan/Agartha). Not
playtested (RULE #1c) — eyeball on a real GPU first.

### What shipped
- **three-renderer.js** — the intro block (search `THE CROSSING`) replaces
  `_introBuildStairs` with `_introBuildDoor`: a freestanding threshold per
  marching team on the apron in the spawn lane, `doorOut = edgeDist + moatGap
  + 0.85` tiles from the zone centre (Camelot: it stands in the gatehouse
  opening between the piers, past the drawbridge). Frame = DOOR HQ teal trim
  + hallway stone (`_hqMat`), a threshold slab (a floating slab when the
  board has no setting: `_nrLastKit == null`), the DOOR seal on a black plate
  above the lintel, a `CROSSING EW-nnnn` plate (`doorCaseNo(modeId)`, the same
  number the match-select dossier prints), the leaf = the map's
  `DOOR_HQ.thresholds` catalogue GLB via `_miscModelInstance` + `_hqModelUrl`
  (procedural oxblood panel until it lands; materials cloned per instance so
  the dissolve never touches the HQ's shared Lambert conversions). Motion by
  catalogue: `swing` (vault/bulkhead/closet/motel…), `slide` + fade
  (holographic), `lift` + fade (portcullis), `spin` (revolving), `none` for
  the bare frames (`leaf_frame_only`, `leaf_hell_arch` — the GLB frame
  replaces the procedural jambs when it lands). Light: additive veil in the
  opening + halo + a wedge onto the apron + a floor pool, all driven by the
  open amount; crack/under-door leaks pulse before it opens and after it
  shuts. `_introUpdateDoors` runs from `_updateAnimations` on `_animNow()`.
  SFX: `playDoorSfx('doorBuzz')` at open (`paChime` for a bare frame),
  `playDoorSfx('stamp')` when the leaf shuts.
- **Paths**: other side (door + 0.6, hidden — walk tween `_holdHidden`) →
  threshold → the lane's landing on the rim (edge + 0.15) → the unit's own
  column just inside the rim → home; resampled into 0.5-tile legs
  (`_introResample`) so the end-to-end eased tween moves at ONE pace
  (`msPerTile` 680), farthest walker first (`staggerMs` 280) so the line
  settles together. Walk clip timescale = orig × 0.55 × 1357 / msPerTile.
  Door schedule: buzz at delay + 150 ms (650 ms swing), first walker at
  +550 ms, close 950 ms after the last walker starts, fade at 5.9 s
  (`introCineFadeDoors`, the old `introCineFadeStairs` name is an alias).
- **`_nrLastKit`** — `_nrKit` records `{B, fy, W, G, apronTop, moat}`,
  `_nrApron` corrects `apronTop` (drop), `_nrMoat` records the moat key;
  reset at the top of every `_buildHorizonScenery` rebuild. `introCineStart`
  calls `_updateEnvironment()` first so the setting exists before the door.
- **battle.js** — beats 1–2 are anchored on the door: pivot at the walkers'
  chests on the apron (`doorLift`: `zB*ts + unitH*0.75 - ground`), the eye
  beside + INSIDE the door (`_yawFor(ax - ox*0.85, …)`), tilt 79, boom 3.3
  tiles, focal gliding from the door plane to 45% of the way in. Teams that
  didn't file (scatter spawns / custom maps) keep the old feet shot verbatim.
  `introCineStart` opts are now `{walkTeams, walkDelayMs, msPerTile,
  staggerMs, mapId}`. Loading screen: `ThreeRenderer.introCineWarm(modeId)`
  joins the warmers (7 s cap inside, never rejects). Title card sub-line:
  `CROSSING EW-nnnn · <MODE>`.
- **Far roster** — `_hzLoneDoor` (frame, leaf ajar, light through the gap,
  5 palettes, 1-in-5 bare frame, 1-in-6 upside down) placed 3–5× per outdoor
  theme by a door pass after the guaranteed rings in `_buildHorizonScenery`;
  also a monument key `door` for map data.

### To eyeball (no playtest run)
- Beat 1/2 framing: does the door top (seal plate ≈ 2.2 tiles) fit at boom
  3.3 / tilt 79? Tune `doorLift` and the two zoom numbers in battle.js first.
- Fence posts in the lane (Nuketown d 1.2, Skinwalker d 1.4): posts stand at
  ring stops even in the gate lane; the door at 0.85 tiles out should sit
  just inside them — check nobody walks through a post.
- Raised spawn rows (zone lip ≠ apron level): the file steps up over the
  last 0.35 tiles at the rim (no stair prop any more).
- The leaf GLB's front: `lg.rotation.y = Math.PI` faces the HQ-authored
  front at the board; `EW_HQ_FLIP_LEAVES` inverts it here too.
- Cold cache: the procedural panel shows until the GLB lands; a visit to the
  building or the loading-screen warmer makes it hot.

## 🪐 THE PLANETS — Mars / the Moon / Saturn as places (2026-09-16, LATEST) — three-renderer.js, data.js, sprites.js
The user's visual pass: no planet feel, upside-down craters, Saturn not
Saturn, the 8×8 board a different sheet from its landscape, stretched
mountain textures, the directional street sheet. See CLAUDE.md "THE
PLANETS + THE ONE TINT + THE STREET" for the contract.
- **Verified offline** (`CLEAN=1 POSES=wide,far,horizon,vfar STABS=1 node
  playtest_world.js prebuilt_mars prebuilt_moon prebuilt_saturn`, stand-in
  textures): the Moon's horizon curves off against black space; the
  craters are shaded bowls near and far; Mars is one continuous regolith
  with the mesas and the peak rim standing on the curve; Saturn is a
  banded cloud deck with the hexagon's dark band + six storm walls and the
  ring arc low across the sky.
- **The ring that was not there**: a ring plane through the board centre
  tilted 34° puts its whole far half at ~34° elevation — above the frame
  at every game pitch (the old Saturn ring was never in shot either). The
  way to find such a thing: `PROBE_EVAL` that monkey-patches
  `ThreeRenderer.hq.dev.renderer().render` to grab the PERSPECTIVE camera
  (the last render call is the post pass's ortho camera), then
  `localToWorld(...).project(cam)`; or an `EXPERIMENTS` entry that paints
  the mesh solid red. Tilt 0.2 rad lands the arc just over the horizon.
- **The double tint**: `K.mat(tex, colour)` multiplied the Δ's
  `state.terrainTints[tex]` on top of a colour that already WAS that
  tint. Builders pass the tint's hex as their colour everywhere, so every
  near piece was 0.61× the board. Now an explicit colour is the whole
  tint. Expect every setting to read a notch lighter / less saturated —
  the same notch the board always was.
- **Unseen live (RULE #1c)**: the real `moon` / `moon_2` sheets inside the
  bowls (the stand-in is flat noise), the concrete sheet as asphalt on
  Cyberpunk / the Strip / Downtown / Nuketown (`TERRAIN_BASE_TINT`
  `urban_street` = #4e4e56 is the one knob), the ring's brightness against
  the real butterscotch sky, the storm walls' `storm` sheet.

## 🌍 THE WORLD — the landscape to the horizon, and entropy taking it apart (2026-09-13, LATEST) — three-renderer.js, data.js, state.js, map.js, ui.js, index.html
The user's three asks in one pass: (1) the flat square landscape hanging
in the sky at far zoom, (2) a "realistic" version of each map (endless
desert / sea / cave walls up to the sky), (3) the normal map breaking into
the floating island as the ENTROPY gauge fills, and back after the strike.
- **What shipped**: `env.world` on every EW_MAP_META row + the renderer's
  THE WORLD block (see CLAUDE.md "THE WORLD" for the contract). The ground
  disc (56 tiles) wears the apron's own sheet; moat maps get the lake to a
  circular shore with a bank; sea maps run the liquid to the horizon; a
  rim of silhouettes 14–40 tiles out; a cavern wall on Hollow Earth /
  Agartha / Hell; a root cone under the island once it's adrift. The
  dissolve is one number driven by the fuller team's gauge (synced, so
  online both seats agree — nothing relayed). Settings → World: Entropy /
  Grounded / Floating. Wheel zoom floor 0.25 → 0.3.
- **The hour lost**: the world group was invisible while every probe said
  it was drawn. Cause: `g.renderOrder = -45` on the GROUP. three r128's
  `projectObject` buckets children by the nearest Group's renderOrder
  FIRST, so the world drew before the sky dome (renderOrder −1000 inside
  group order 0, `depthTest: false`) and the dome painted over it. The
  near-scenery group has renderOrder 0, which is why the apron showed.
  Never put a renderOrder on a group that holds opaque world geometry.
- **The second trap**: rim peaks with radius ≈ height carpeted the
  ground from 18 to 42 tiles — "the ground is pale" was 30 overlapping
  cones. A peak's radius is now ≤ 0.3 × its ring radius and ≈ half its
  height.
- **`playtest_world.js`** (repo tooling): the Δ probe re-pointed at the
  world. Every CDN 403s in this sandbox, so it serves the repo scripts +
  CSS, `node_modules` copies of three r128 (+ examples), React,
  socket.io client and MeshLine (`npm install --no-save three@0.128.0
  react@18.3.1 react-dom@18.3.1 three.meshline` — ONE command; a later
  `npm install --no-save x` prunes the earlier ones), and a GENERATED
  64×64 noise PNG per texture request coloured by file name (grass →
  green, water → blue, mountain → grey, …) so surfaces are not black;
  GLBs / audio / fonts 404. `CLEAN=1` writes `ew_retro = {enabled:false,
  fogEnabled:false}` before load (the default Dreamy preset + its
  FogExp2 turn everything past ~20 tiles violet — fine for the user,
  useless for judging colour) → `shots/world-clean/`; else
  `shots/world/`. `POSES=vfar,horizon,rim` (vfar zoom 0.16 — the camera
  ends ~78 tiles out at fov 45, the frame ~65 tiles wide; horizon tilt
  74; rim tilt 62), `STABS=1,0.5,0` (sets `window.EW_WORLD_STAB`, which
  PINS the stability — the eased value never converges at ~2 fps),
  `EXPERIMENTS='["<js>", …]'` (each evaluated, camera re-snapped, shot
  as `<map>_x<i>.png`), `PROBE_EVAL`. The blitz camera re-frames on the
  active unit between shots — every shot re-snaps + engages
  `state.userZoomScale`. `ThreeRenderer.hq.dev.renderer()` was added for
  `renderer.info.programs[].diagnostics` (shader errors never reach the
  console filter otherwise).
- **Unseen**: the real terrain sheets, the real day/night grade, the
  retro look — eyeball Shasta (lake + pines + range), Area 51 (desert,
  houses, mesas), Hollow Earth (the cavern wall), the Dutchman (sea),
  Cyberpunk (the skyline) and the dissolve at ~50 % gauge live first.

## 🚢 MOVING MAPS — three sites whose world streams past the board (2026-09-12) — data.js, three-renderer.js, audio.js, server.js, index.html
User asked for maps "where the background is moving kinda fast to make it
intense" — a pirate ship on the ocean, a half-broken spaceship through
space, a chessboard through a void of shapes — faster with the rounds,
maybe orbiting the sun or the moon, without tanking the frame rate.
NOT playtested (RULE #1c); every number below is a first guess to eyeball.

### What shipped
- **Three sites** (the 7.10 checklist each): `prebuilt_revenge` (Room 1717
  · QUEEN ANNE'S REVENGE, Hollow; leaf_shabby_wood), `prebuilt_derelict`
  (Room 426 · THE DERELICT, Celestial; leaf_bulkhead), `prebuilt_lookingglass`
  (Room E4 · THE LOOKING-GLASS, Diplomatic; leaf_frame_only). Full 16×16
  maps + hand-authored Δ boards (delta-maps.test.js passes: symmetry,
  reachability, no choke, cover ≥ 4) with their OWN beds (`cfg.strata` on
  `_mfDeltaNew`: deep water + wood / void + gunmetal / void + marble —
  the user's "instead of the lava and cave dirt bed layers"). SITE_FILES,
  thresholds, bays, walkable rooms (the Revenge is a MOAT room — the deck
  on a quay over deep water), natives (pirate → the Revenge; cosmic wraith
  + symbiote → the Derelict; dreameater + occulus → the Looking-Glass),
  server MAP_POOL rows. Bay 6 (Quarantined) is SEALED until a story chapter
  (map.js refuses a sealed threshold), so the Looking-Glass went to
  Diplomatic instead of the plan's Quarantined — "immunity claimed".
- **MOTION** (three-renderer.js, before `_buildHorizonScenery`): the board
  stands still; the world streams along `env.motion.axis` (all three: +X
  = across the screen from the default camera). Speed = `speed` tiles/s ×
  min(`max`, 1 + `ramp`·(round−1)), eased ~2 s per round; state.round
  syncs online (no relay). Streams: the far roster is laid along a ±1.3·discR
  band (lateral keep-out 0.30·discR near board level, 0.06 above/below,
  0.26 for on-water bodies) and wraps; the moat sheet slides one tile and
  wraps; the caustic web flows (`uFluidFlow`); wake textures scroll; 40
  motes (18 low-perf) streak past, stretched by the speed. Sky:
  `uSkyFlow` streams the nebula / storm clouds; a sea map's storm builds
  between `storm.from` and `storm.to` rounds (a floor under the weather
  uniform; thunder bed joins at 50%); `orbit` swells the sun (`uSunNear`:
  disc 0.05 → 0.47 rad, corona, a gold wash, stars drown) or the moon
  (`uMoonNear` + the 3D moon mesh ×8) on a cosine over `period` tiles
  travelled — so the pass comes round sooner as the speed climbs.
- **Settings**: the galleon (hull block = the apron with a wood skirt, bow
  bulwarks + planked cap + bowsprit, sterncastle with lit windows / lanterns
  / the name plate, two masts with yards, bellied sails, nests, ☠ pennants,
  rigging lines; rails with the gangway open; cannon, barrels, coils; three
  scrolling wakes + bow spray); the wreck (torn plates — whole in the spawn
  lanes so the crossing doors stand on something — ribs arching overhead,
  girders with sparking ends, a bulkhead with a porthole + strobe, the
  reactor bell astern, debris drifting alongside; no apron — the Δ's void
  bed shows where the plating is gone); the board (a 0.6-tile marble rim +
  an inverted keel, house-sized chess pieces on the rim, card soldiers,
  teacups, violet lamps, shapes tumbling alongside). Rosters: `sea`
  (islands on the water, sea stacks, a lighthouse whose lamp turns, a ghost
  ship, lenticulars), `wreckage` (asteroids, hull chunks, girder knots,
  planets, the star, craft), `wonder` (platonic solids / wireframes, giant
  chess pieces, teacups, playing cards, clocks, stairways, mushrooms).
- **Perf**: no allocation in the tick; ~60 streaming bodies + 40 motes +
  1–3 sheets get one position write each per frame; everything else is a
  uniform. The settings are in the same weight class as Camelot / Cyberpunk.
  Kill: `window.EW_NO_MAP_MOTION` (still map); `EW_NO_FACILITY_SCENERY`
  (no setting). Readout: `ThreeRenderer.motion()` → { tilesPerSec, mult,
  dist, storm, sunNear, moonNear, streams, motes }.

### To eyeball (no playtest run)
- Round-1 speed (1.0–1.2 tiles/s) and the cap (4–4.5×): too fast reads as
  a treadmill, too slow as a still. Tune `speed` / `ramp` / `max` on the
  meta row; nothing in the renderer.
- The sea's level under the hull (`_NR_SEA_DEPTH` 2.4 ↔ `seaDepth`): the
  wake planes sit 0.6 units above it; islands sit ON it (their base cone is
  under the water — the sheet is opaque, so nothing shows below).
- The sun at perigee (`orbit.near` 1.0): if the gold wash flattens the
  board, lower `near` or the `uSunNear*0.55` mix in `_envDomeFS`.
- The crossing doors: the Derelict's gangway plates (CX ± 2.3 tiles) must
  hold the door at `doorOut` (edge + 0.85); the Revenge's rails leave the
  lane open (`_nrShipRail` gates at ±1.75 tiles).
- Occlusion: the galleon's sterncastle / masts / sails are in `occ` wall
  groups (they fade between the camera and the board); the wreck and the
  board are not (nothing tall stands between).
- The HQ rooms: the settings run inside at 1:1 (rigging / wake / plating /
  keel / debris are skipped under `K.hq` — their bounds would block the
  quay); the Revenge's masts stand on the quay as blockers.

## 🏞 MAP SETTINGS — every Δ board gets a place around it (2026-09-06) — three-renderer.js, data.js, playtest_maps.js, index.html
User asked for the Training Room treatment ("a moat and set pieces and a
setting, making it feel more real") on the other maps — Cyberpunk City "looks
nothing like a cyberpunk city". Playtesting was explicitly allowed for this
(visual screenshots of every board, before + after).

### What shipped
- **`near` on every EW_MAP_META row** (data.js) names a three-renderer NEAR
  builder; `_mfRegisterAll` folds it into the Δ preset's env only
  (`dEnv = {...meta.env, near}` → `state.mapEnv.near`). The full launch maps
  keep their hand-built environments (move `near` into `env` to try one).
  `env.scenery` (the far floating roster) is unchanged and still draws
  beyond the setting; indoor maps with `scenery:'none'` (D.U.M.B., CERN,
  Backrooms) are near-only like the Training Room.
- **three-renderer.js "MAP SETTINGS"** block (right after `_hzHoloApron`,
  before `_HZ_NEAR_BUILDERS`): a kit + 29 builders in `_NR_BUILDERS`, merged
  into `_HZ_NEAR_BUILDERS`. `_buildHorizonScenery` picks
  `_HZ_NEAR_BUILDERS[_hzNear] || _HZ_NEAR_BUILDERS[_hzTheme]`; `_hzNear`
  is read from `state.mapEnv.near` in `_updateEnvironment` and is part of the
  horizon cache key. Kill-switch is the facility one: `window.EW_NO_FACILITY_SCENERY`.
- **Kit vocabulary** (board space, always outside the footprint; `K = _nrKit(group, ctx, {w, gap, occ})`):
  `_nrApron` (the ground ring; `deep:true` = a plateau from the bed's floor
  up, hiding the strata; `gap` leaves a moat), `_nrMoat` (a liquid sheet
  using the board's own `_buildFluidTopMat` — water/deep_water/lava — one
  texture per tile so board-edge lakes run straight into it; `depth:1` = the
  board's water level), `_nrWallRing` (curtain walls, gates in the spawn
  lanes, crenels, corner towers with cone roofs + lamps), `_nrRoom` (the
  Training-Room wall recipe: dado + panel + trims + light strips, per-side
  occlusion groups), `_nrBlocks` (city towers with a canvas lit-window plate
  on the board-facing face, roof tanks/antennae, text neon via `_hzTextTex`,
  the spawn lanes left open so the street runs to the horizon), `_nrTrees`
  (the board's OWN foliage OBJs — `_loadFoliageModel` — swapped in as they
  arrive via `_nrPending`, polled in `_animateFloaters`; a procedural trunk +
  canopy stands in meanwhile), `_nrRectRing` (walk the rectangle at distance
  d, `skipLanes` keeps the two spawn approaches clear), `_nrMounds`,
  `_nrRocks`, `_nrFence` (rails / pickets / chain-link + barbed wire),
  `_nrLamps` (the misc street-lamp OBJ), `_nrProp` (any `_hz*` prop),
  `_nrSign`, `_nrHouse` (gable roof from two slabs + ShapeGeometry gables),
  `_nrColonnade` (greekcol GLB or fluted cylinders + entablature),
  `_nrTiers` (bleachers / ziggurat terraces), `_nrPool`, `_nrTower`
  (floodlights), `_nrPeaks` (snow-capped cones), `_nrSpires` (stalagmites),
  `_nrRoadLines`, `_nrFloorText`, `_nrRibbons` (aurora).
  `K.mat(texKey, color)` = `_hzLit` + `_evTintMat`, so the apron wears the
  same per-map `terrainTints` as the board (Agartha's jade, Skinwalker's dry
  grass). `K.box/cyl/plane` tile UVs at ONE texture per tile (the board's
  density; `_hzBox` is 1-per-2-tiles for far scenery).
- **Occlusion**: `occ:true` opts a setting into the Training Room's
  line-of-sight fade (`group._ew_occNear`, per-side `K.addW(side, mesh)`
  groups with `_ew_occWall` + `_ew_occFadeTarget 0.05`). Used by every
  enclosure (Camelot, Cyberpunk, Stadium, the three indoor maps, Nuketown,
  Babel, Olympus, Vatican, Technoticlan, Agartha, Hollow Earth, North Pole,
  Skinwalker, Area 51). Open nature maps (Shasta, Giza, Fairy Forest, Moon…)
  don't — nothing there rises between the camera and the grid.
- **The 29 settings** (Δ ids minus `prebuilt_`): shasta pines + granite +
  snow peaks + lake · stonehenge the outer sarsen circle + ditch + trilithons
  · giza dunes + 3 pyramids + obelisks + digs · nuketown street + 2 ranch
  houses + picket fence + lamps + buses + the test mast · heaven cloud banks
  + Gates both ends + columns + light pillars · hell LAVA MOAT + basalt
  causeways + obsidian spikes + braziers · cyberpunk asphalt + curbs + road
  lines + 5–13-tile towers with lit windows + text neon + holoboards + cold
  lamps + steam + dumpsters · camelot WATER MOAT + plank drawbridges with
  chains + crenellated curtain wall + 4 cone-roof towers + gatehouse piers +
  banners + braziers + Excalibur · stadium yard lines + 4-tier bleachers with
  team-colour seats + goalposts + jumbotron + 4 floodlight towers · atlantis
  WATER MOAT + causeways + drowned colonnade + ruins + crystal spire + kelp +
  bubbles · babel brick terraces (3 sides) + cranes + tablets + torches +
  a far ziggurat · olympus cloud sea + two temple wings (columns +
  pediment) + golden stairs + light pillars · mars mesas + crater rims +
  rover + biodome · area51 tarmac + runway numbers + chain-link/barbed fence
  + 4 floodlight towers + 2 hangars + saucer + signs · antarctica DEEP-SEA
  moat + icebergs + drifts + igloo + whalefall + aurora · skinwalker rail
  fence + red barn + windpump + dead trees + far mesas + the red light in the
  sky · hollow_earth stalagmite walls (2 rings) + glowing mushrooms + crystal
  + inner sun + pool · fairy_forest 2 tree rings with leaves_2..5 + toadstools
  + fairy rings + fireflies + spring · moon craters + lander + flag + rover +
  tracks + monolith · technoticlan CANAL MOAT + causeways + terraces + neon
  strips + torches + holo pyramid + far ziggurat · agartha RIVER MOAT + rock
  spires + crystal + fungus + geodes + sun-shaft · vatican double colonnade
  arms + basilica facade + dome + fountains with jets + censers + obelisk ·
  bohemian_grove redwood ring + the Owl (eyes lit) + altar braziers + effigy
  + lantern trail + creek · gobekli two ring walls + T-pillars + digs with
  tents + hills · dumb ROOM: concrete + red strips + blast doors both ends +
  server banks + pipes + cameras + signs · cern ROOM: aluminium + beamline
  segments both flanks + terminals + cable trays + blue lamps + signs ·
  backrooms ROOM: wallpaper + partitions + fluorescents + exit signs + a
  ceiling only over the far ends · northpole workshop + snowy pines + candy
  poles + sleigh + presents + aurora + the Pole + pond · flatlands a 14-tile
  empty apron, one dead tree far off, a faint circle.

### `playtest_maps.js` (repo tooling)
`NODE_USE_ENV_PROXY=1 node playtest_maps.js prebuilt_cyberpunk prebuilt_camelot`
(or `--all`; `POSES=wide,low`) → `shots/maps/<map>_<default|wide|low|top>.png`.
Starts a VS-CPU TDM on each Δ with the LOCAL sprites/data/three-renderer/map/
state.js (same Node-side CDN cache trick as playtest_hq.js), freezes both
controllers to 'local', clicks through the loading gate + VS splash, then
snaps the camera (`camera.snap({_force:true, x,y,zoom,tilt,yaw})` + the
`_smooth*` twins). ~100 s per map on swiftshader. GOTCHA: `page.reload()`
between maps served Chromium's memory-cached copy of the fulfilled local
scripts — the local route now answers with `Cache-Control: no-store`.
`[scenery]` console lines are echoed (a near builder that throws logs
`[scenery] near builder failed`).

### Findings (after-shots reviewed for ~20 boards; see shots/maps/*.png)
- **Readable places now**: Cyberpunk (towers with lit windows on every side,
  lamps, dumpsters, asphalt), Nuketown (houses, picket fence, mast), Area 51
  (chain-link + floodlights + hangar + saucer), Stadium (bleachers, goalposts,
  jumbotron), Skinwalker (rail fence, barn, windpump, mesas), Mars (craters,
  mesas, rover), Giza (dunes, obelisks, pyramids), Antarctica (icebergs,
  whalefall, igloo), Heaven (Gates + colonnade), Olympus, Hollow Earth,
  Shasta (pines + peaks), Stonehenge (sarsen ring), Hell (spikes + braziers).
- **Fixed during the pass**: Shasta's peaks were the size of the board and
  crowded the apron (foot now clamped to `d − 1.5` tiles, camera side
  skipped); Stonehenge's `rocks_1` sarsens read as coal (→ `rock_wall_1`,
  shorter); light pillars were screen-crossing beams (scale 0.5 → ~0.27);
  Lambert vertical faces went black on dusk maps (K.mat carries a 22%
  emissive lift with `emissiveMap`); a lava moat is dim without the tiles'
  point lights (steady `emissiveIntensity 0.85`); per-picket fence boxes were
  ~300 occluders (one alpha-textured plane per segment now); additive
  `MeshBasicMaterial + map` neon text planes never showed on screen even
  though the probe found them placed and textured → normal alpha blending;
  the three indoor maps rendered NO room at first — `_buildHorizonScenery`
  returned early for `scenery:'none'` before picking a near builder (the
  early return now sits after the near-only branch).
- **Re-shot and confirmed**: the neon text shows with normal blending, the
  towers wear lit windows on their side faces too, Stonehenge's sarsens are
  pale, Shasta's peaks sit back, the lava moat glows, the picket fence is one
  plane per segment, the Backrooms room builds.
- **Swiftshader caveat**: three browsers at once timed out the 25 s
  screenshot cap on the heavy boards (Camelot, Fairy Forest, Bohemian Grove);
  use `SHOT_TIMEOUT=60000` and one run at a time. Foliage-OBJ tree rings are the
  heaviest pieces on software GL (counts now capped: `max` per ring).
- **Eyeball on a real GPU first**: the moat water seams where a board-edge
  lake meets the sheet (Shasta, Atlantis, Technoticlan, Agartha, Bohemian);
  the day/night grade on the emissive lift (may look flat at noon — lower
  `lift` in K.mat); occlusion fade on the Camelot wall groups when orbiting
  low; the neon text after the blending change.

## 🎭 THE CAST IN THE HEADQUARTERS (2026-09-06, LATEST) — sprites.js, data.js, three-renderer.js, map.js, doorhq.test.js, index.html

The story's named characters (the user's cast sheet — canon, `DOOR_STORY.md`
§2, DOOR_MASTER A16) now stand in the walkable HQ, and **you walk as the
Player model** instead of your most-played vessel. Full build log:
DOOR_HQ_BUILD_PLAN §9 2026-09-06 + DOOR_MASTER Part D.
- **Models**: sprites.js `DOOR_CAST_MODELS` — 15 rigged Meshy GLBs in R2
  `Assets/Sprites/Races/maincharacters/` (`Meshy_AI_<Name>_biped_Character_
  output.glb`; `Agent_Glass` and `Janitor` have NO `_biped`; `kit` is
  lowercase). Built by `_mkCast(prefix, {heightRatio, female, file, lib})`
  on top of `_mk3d` → the shared animation library retargets them like any
  roster unit. `_CAST_POSES` adds ten building-pose slots (hqSit
  Sitting_Idle_Loop, hqTalk Idle_Talking_Loop, hqPhone
  Idle_TalkingPhone_Loop, hqArms Idle_FoldArms_Loop, hqFix Fixing_Kneeling,
  hqPush Push_Loop, hqReach PickUp_Table, hqCrouch Crouch_Idle_Loop,
  hqSitTalk, hqNo). Rig check recipe for the folder: fetch the first ~1.2 MB
  with `curl -r 0-1200000`, read the GLB JSON chunk (length at byte 12) and
  look at `skins` / `animations` / accessor min-max — all 15 are 1 skin, 24
  joints, 1.70 m tall, so heightRatio is the only size lever.
- **Placement**: data.js `DOOR_CAST` — per member `spots[]` (room + polar
  deg/r/level, box x/z or bay-local deg/r; `face`, `pose`, `reach` = talk
  radius, `rad` = blocker radius, `p` = weight, `doing` = the panel's stage
  direction) and `lines[]` (USER-authored only). `hqCastInRoom(roomId,
  profile, {salt, clearance})` draws one spot per member per SESSION
  (`hqHash(id|salt)`), so the building is stable until reload; weights
  under 1 = sometimes absent (Elle 0.5). `hqCastLine(id)`.
- **Renderer**: `_hqSpawnCast` (after agents, before roster vessels);
  `_hqSpawnCharacter` takes `spec.def` (cast) else the roster lookup;
  `_hqTickChars` plays `ch.pose` once `e.actions[pose]` exists (the library
  bake is async); the interaction picker uses `ch.reach` (Rhonda 3.4 m —
  talk across the counter). map.js `_hqAvatar` → `{cast:'player'}` when
  `getCastModel('player')` exists; `_hqNpcPanelHtml` handles `kind
  'cast'` (name/title, own line if any, `doing` underneath).
- **Console**: `EW_HQ_AVATAR = 'vessel'` (old avatar rule) · `EW_DISABLE_CAST
  = true` (no cast, no Player avatar) · `EW_DISABLE_3D_UNITS` still covers
  everything.
- **Seating rule**: a seated member's spot IS the chair's spot, facing the
  chair's heading (polar chair: deg + 180 + rot); the sitting clip lowers
  the hips in-clip — no y offset.
- **Tests**: doorhq.test.js has the UAL1/UAL2/MAL1/MAL2 clip inventories as
  constants and checks every pose against them; registry parity is a
  SOURCE scan of sprites.js (it does not evaluate headlessly alone — it
  does after data.js in the same sandbox, if a future test needs values).
- **PLAYTESTED 2026-09-06 (rev 2)** — the user's feedback pass. Findings that
  matter for anyone placing characters again:
  - The UAL `Sitting_Idle_Loop` slides the pelvis ~0.5 m behind the root.
    Retargeted raw, a seated member sits half a metre BEHIND the chair spot.
    Fix = the `pinXZ` lib-clip flag (bake keeps vertical hips travel, pins
    ground-plane travel) — on every in-place building pose. Measure with
    `ThreeRenderer.hq.dev.bone(id, 'Hips')` (dx/dz ≈ 0, dy ≈ 0.55 seated).
  - `Crouch_Idle_Loop` retargets as a hover on the petite Kit rig — avoid;
    she sits on a folding chair instead.
  - Held props: `spots[].hold = {key, bone: 'RightHand', upright: true,
    pos, rot}`; with `upright` the pos/rot are WORLD-space and the prop
    hangs plumb from the hand every frame. The mop GLB stands on its HEAD
    (base = bristles), so pos [0, −(hand height), 0] puts the head on the
    floor. `Idle_Rail_Loop` (hands ~1.1 m forward) + the mop = leaning on it.
  - Room `agents[]` accept `pose`/`gender`/`label`/`reach`/`y`; a posed
    agent gets the cast poses merged into the MIB def (bake key now includes
    the slot count).
  - **`playtest_hq.js`** (repo root): `node playtest_hq.js central_egress
    '{"belle":1,"otto":0}' tag` → `shots/hq/*.png` + a chars/bones dump.
    Chromium CANNOT reach the CDN through this sandbox's proxy (resets;
    `--disable-quic` does not help) but Node fetch can, so the script
    fetches every CDN asset Node-side (`NODE_USE_ENV_PROXY=1`) into
    `.asset-cache/` and fulfills it; the browser runs `--proxy-server=
    direct://`. First run ≈ 4 min (≈150 MB of GLBs), later runs ≈ 40 s.
    `ThreeRenderer` is a script-scope const: check it with a bare
    identifier inside `page.evaluate`, never `window.ThreeRenderer`. Static
    models (the Honda Civic) have 0 actions, so the "everyone baked" wait
    times out at 4 min for the bay — harmless.
- Not done: story gating (`minClearance` wired, unused), cutscenes, walking
  NPCs, cast portraits (`portrait.png` per member would give the panels a
  face), the office-door squeak (DOOR_MASTER C-18). NOT playtested (RULE
  #1c) — first thing to eyeball: the seated poses on the reception chair /
  teal chair / folding chair (hip height vs seat), the Push_Loop read as
  "mopping", and Sedaniel's parked yaw in Bay 1.

## ✨ ACTION TILE GLOW (2026-09-02, LATEST) — three-renderer.js, three-vfx-effects.js, battle.js, state.js, online.js, index.html

The ground lights up under every action: the ACTOR tile (white) plus every
tile the effect lands on (YELLOW for damage/debuff footprints → white-hot on
the impact frame; soft WHITE for heals/buffs/terrain shaping). Three beats,
timed by the SAME clock the staging layer / attack scheduler use:
- ARM (cast commit): actor snaps on (~180ms), footprint rises (~260ms) then
  breathes and slowly crescendos toward the impact frame. Beams/dashes draw
  tile-by-tile outward (`glowStagger` 45/70ms per tile).
- BURST (impact): footprint flashes to 1.0 in 50ms, settles to ~0.62 over
  340ms; hostile ground goes incandescent (colour lerps to `_GLOW_COL.hot`).
  The actor tile releases (drops ~45%) unless it stands inside its own nova.
- END (finish beat, +520ms after burst): everything eases out over 420ms.
Plumbing:
- Renderer primitive: `ThreeRenderer.actionGlowStart(key, spec)` /
  `actionGlowBurst(key, opts)` / `actionGlowEnd(key, fadeMs)` /
  `actionGlowKillAll()` (three-renderer.js, ACTION TILE GLOW block after
  `flashTelegraph`). Draped highlight quads (`_makeHlTile`, frac 0.96, lift
  0.75, renderOrder 3) with PRIVATE additive `_makeHlMaterial`s (never in
  `_hlMatCache`, never `_ew_dimmable`); `_updateActionGlow()` runs in
  `renderFrame` next to `_updatePreviewOverlayPulse()`. Fog: tiles outside
  `_fogVisibleSet` are dropped at start (no position leaks). Safety
  auto-end (holdMs + 6s, marks holdMs + 240ms) so a glow can never stick.
  `clearAllOverlays()` (match reset) kills all glows.
- Spells: `_spellGlowTiles(unit, spell, tx, ty)` (battle.js, just above
  `_stageSpellCast`) computes the footprint with the ENGINE helpers
  (`getSpellAoeArea` / `getCrossArea` / beam walk / `getLinePoints` /
  `_barrageTargets` / ally lists…) and returns `{tiles, hostile, stagger}`.
  `_stageSpellCast` puts `tiles`, `glowKey` ('u'+unit.id), `glowHostile`,
  `glowStagger` on the relayed WINDUP beat and `glowKey` on BURST/FINISH;
  three-vfx-effects.js `_stageGlow` (called first thing in `_fireStage`,
  BEFORE the `_stageOK`/tier gates) maps the beats onto the renderer API.
  Delayed marks (`params.mark`) arm and auto-release — no burst.
- Attacks / bane throws / delayed detonations: `ThreeVFXEffects.tileGlow(sx,
  sy, tx, ty, {impactMs, lingerMs, radius, hostile, noCaster, key})` — a
  primitives-only sibling registered in online.js `_VFXX_ANCHORS`
  (`tileGlow: [[0,1],[2,3]]`) so the guest replays it; each side schedules
  its own burst/end timers. Call sites: `doAttack` (right after
  `totalDelay`), the bane item branch (after `_baneImpactMs`), and
  state.js `processDelayedSpellDetonations` (after `_impactDelay`,
  `noCaster: true`).
- online.js vfx3d relay whitelist gained `glowKey`, `glowHostile`,
  `glowStagger`, `mark` (the last was documented as relayed but never was).
- Kill-switch: `window.EW_DISABLE_TILE_GLOW = true`. Tunables: `_GLOW_COL`,
  `_GLOW_MAX_TILES` (64), the envelope numbers inside `_updateActionGlow`.
- NOT covered (single-tile fallback or nothing): counter-attacks / echo-band
  follow-ups nested inside the attack impact callback, combo attacks
  (`_comboPlayPresentation`), ricochet hops beyond the first target, bomb
  detonations (`detonateBomb`), turret fire.

## 🗺 DELTA FORGE — the 8×8 Δ boards are HAND-AUTHORED now (2026-09-01, LATEST) — data.js, map.js, battle.js, match-select.js, sprites.js, three-renderer.js, three-vfx-effects.js, server.js, index.html
User asked for a redesign of every Δ map: 8×8, FLAT, a nexus zone dead centre
(Arena), a few obstacles / walls / trees that break line of sight and shape
lanes — Custom Robo Arena "Basic Arena" energy on a chess board — plus a shared
layered bed under every board, marble → marble_light everywhere, grass_2 for
all grass. Göbekli Tepe was the reference.

### What changed
- **`_mfDelta` (the blind 8×8 crop) is no longer used for any launch map.**
  `data.js` "DELTA FORGE" (right before the EW_MAP_META roster) holds
  `_mfDeltaNew(cfg)` — a thin kit over `_mfNew` — and `_MF_DELTA_BUILDERS`,
  ONE builder per launch map (29). `_mfRegisterAll` registers
  `<id>_delta` from the builder (crop fallback only if a builder is missing).
- **The hidden 12×12 `_delta_arena` crop is GONE.** Arena plays the same 8×8
  Δ as every other mode (map.js `_msConfirm` no longer swaps ids,
  match-select.js no longer relabels, battle.js `_rerollMapForNextMatch` has
  no arena-delta class, `isDeltaArena` no longer exists on EW_MAP_META).
- **Kit vocabulary** (heights relative to the baseline surface z = 5):
  `M.step` +1 ledge (climbable cover — a 1-high bump hides two flat units),
  `M.block` +2 (a wall for jump-1 units, jump-2 races hop on; a step beside
  it is a staircase onto it), `M.block(..,3)` +3 (wall for all),
  `M.wall(x,y,side,{h:2,tex,see,cap})` THIN edge walls (h2 = blocks walking +
  sight without eating a floor tile; `see:true` = chain-link/picket that
  blocks walking only), `M.treeL` trees (block both), `M.pillarSym(kind,x,y,
  maxH)` = 1×1 monument + its 180° twin — **ONLY collision kinds** (tpillar,
  greekcol, mushroom, mushroom2, obelisk3d, monolith, greytube; dumpster is
  2×1 so place both ends by hand). `finishDelta` forces `solid:false` on any
  cosmetic kind, so nothing that looks like cover lies. `M.lake(x,y,tex,depth)`
  = 1-deep pond (walkable, escapable); depth 2 also floods the dirt_4 stratum
  via the new per-tile `M.under(x,y,z,key)` override so the cut edge of the
  board shows a real lake sunk into the bed.
- **Shared bed**: `MF_DELTA_STRATA = lava, cave_floor, cave_wall, dirt_4,
  dirt_3` (z0..z4), surface at z5 (`MF_DELTA_BASE_H`). New `_mfNew` option
  `fillAbove:'surface'` makes raised voxels wear the tile's own surface
  texture all the way down (a rock_wall_1 block is rock, not dirt with a
  stone cap). Both are opt-in — the full launch maps are byte-identical.
- **Protected tiles** (`finishDelta`): spawn rows y0/y7 × x2..5, the egress
  rows y1/y6 × x2..5, and the nexus 2×2 (x3..4, y3..4) are flattened to the
  baseline, scrubbed of objects/walls/water, and the centre nexus is placed as
  ONE `nexus` object at (3,3) AFTER symmetry (map.js `_initNexusFromObjects`
  stamps the 2×2 nexus terrain in Arena; TDM/Simul/Gauntlet strip the object
  and the centre stays plain floor). Author rows 0..3 only, then
  `M.symAll()` (sym180 + middle-line wall twins), THEN monuments.
- **Spawn apron gotcha**: `finishSpawns` clamps any |Δh|>1 tile within one
  step of a spawn tile, and map.js `_clearSpawnZoneTiles` BFS-lowers such
  neighbours again at runtime — so (1,0) (1,1) (6,0) (6,1) can hold trees /
  walls / monuments / +1 ledges but never a +2 block. `finishDelta` warns.
- **Textures**: sprites.js `marble` and `marble_2` now point at
  `marble_light.png` (custom/community maps + spell props included); all
  MapForge builders / meta / tints / MD dungeon palettes use `marble_light`
  directly; the three direct `.png` refs in three-renderer.js (totem
  feathers) and three-vfx-effects.js (spear-prison shaft/tip) were swapped.
  `grass_3`/`grass_4` in the builders became `grass_2` (Fairy Forest / Flat
  Lands bases too); `grass_rocky` (Skinwalker) and `grass_dark_fantasy` were
  left alone — they are distinct looks, not plain grass.
- **server.js MAP_POOL** rows say 8×8 now (they said 10×10; only `team` is
  ever read). index.html token → `20260902a-cors`.

### The validator — `delta-maps.test.js` (runs in `npm test`)
Loads data.js headlessly and asserts, for every `*_delta`: 8×8 + spawn rows
+ the 5-layer bed; protected tiles flat/dry/clear/unwalled; one nexus object
at (3,3); nothing tall on the spawn apron; strict 180° symmetry of terrain,
heights, voxel stacks, objects, edge walls AND monument collision stamps;
solid monuments are collision kinds; a jump-1 ground unit (climb 1, cardinal
steps, h2 walls block, trees block, stamps honoured) reaches every nexus tile
and every walkable tile from each spawn row; **no single tile is a choke
point** (= ≥2 node-disjoint routes spawn→nexus); minimum cover. Stadium's
team-coloured end zones (carpet vs carpet_2, identical rules) are the one
allowed asymmetry. `node delta-maps.test.js --ascii` prints every board:
`S` spawn, `:` egress, `N/n` nexus, `#` +2, `^` +1, `v/~/≈` dip/water/lava,
`T` tree, `P/p` solid monument (2+ / 1 high), `|`/`‾` walls, `¦`/`·` see-through.

### Board roster (what each Δ is)
Shasta pines+boulder+terrace over a lake · Stonehenge sarsen diamond (monoliths)
+ ruin ledges · Giza sand causeway, mastaba steps stairing onto a tomb block,
obelisks · Nuketown street, crates, dumpsters, picket fence · Heaven gold
processional between marble daises + columns · Hell lava pools, obsidian
blocks, basalt step, spike · Cyberpunk concrete blocks, dumpsters, chain-link ·
Camelot crenellated curtain wall, towers, plank drawbridge · Stadium chalk
lines, team end zones, bleacher steps, crates · Atlantis edge canal, columns,
low wall · Babel brick terraces + obelisks · Olympus stylobates, columns,
screen wall · Mars mesas, crater rims, dust bowl · Area 51 airstrip, chain-link
compound, crate, specimen tank · Antarctica open-sea corner, iceberg blocks
(igloo tex), ice_1 floe · Skinwalker ranch fence, hay bales, mesa, dead trees ·
Hollow Earth stalagmite walls, mushrooms, crystal ledge, pool · Fairy Forest
trees, mushroom, toadstool platform, spring · Moon boulders, crater+rim,
monolith · Technoticlan canal, ziggurat steps, block · Agartha cave-rock blocks,
mushrooms, crystal ledge, glowing river · Vatican colonnade, basilica steps,
obelisk, fountain · Bohemian Grove redwoods, creek, log, altar stone · Göbekli
+1 ring wall with gates, T-pillars, trench · D.U.M.B. walled holding cell with
its specimen, server banks, bulkhead · CERN beamline, tunnel arcs, terminals,
screen · Backrooms wallpaper partitions, pillars, flooded corridor, monolith ·
North Pole present depots, pines, frozen pond · Flat Lands faint circle, one
dead tree, dips, mounds.

### Not done / to watch
- No browser playtest was run (RULE #1c). Visual things to eyeball first:
  the 5-layer cut edge, `fillAbove` block sides, depth-2 lakes at the board
  edge, igloo/ice_1 on Antarctica, tinted grass_2 on Fairy Forest / Bohemian
  Grove / Flat Lands / Skinwalker.
- Arena towers auto-place at (4,1)/(4,6) (row inward from each spawn zone,
  centre column) — those tiles are protected egress tiles, so always free.

## 📏 STAT REWORK LANDED (2026-08-29, LATEST) — data/battle/state/map/ai/ui/hud/party-builder/three-renderer/styles-base

STAT_REWORK.md phases 1–3 are implemented (see its STATUS header for the
full inventory). What a future session must know to not fight it:
- **The six core stats (ATK/M ATK/DEF/M DEF/SPD/AWR) live on ONE 0–100
  ruler**; letter = `ceil(stat/20)` (F·C·B·A·S), `statGrade()`/
  `statGradeChipHtml()` in data.js, `.stat-grade` CSS chips. HP/MP keep
  bespoke bands. `npm run grades` prints the roster sheet.
- **MOV is DERIVED from SPD** (`moveFromSpd`: 1 tile per 20 SPD, cap 5,
  floor 1). `RACE_BASE_STATS` has NO `move` field. Flat tile bonuses
  (jetpack) live on `unit._equipMoveBonus`; `unit.move` is a display
  baseline recomputed after SPD-changing steps (unit factory, sec-job).
  The SECOND move of a turn covers `ceil(move/2)` tiles —
  `getMoveRangeThisTurn` (used by getMoveTiles/findMovePath); never apply
  the halving inside `getEffectiveMove` (EVA/fog/AI read the full stat).
- **Stat stages: ±20 = one letter, NO count cap.** Magnitudes live on the
  `unit.statStageMods` ledger (`[{stat, n, left}]`, per-application
  timers). `getStatStageDelta` is the ONE chokepoint that ruler-clamps
  (100 ceiling, floor 0 / 1-for-SPD, widened for bases past 100 like the
  104-ATK orb). statUp/statDown are DERIVED badges — remove them via
  `clearStatus` and the ledger entries of that sign drop with them.
  `unit.statStages` is dead; three-renderer/hud/ai all read through
  `getStatStageCount`/`getStatStageDelta`.
- **Compensators, do not "simplify" them away**: armor folds ÷1.2/÷1.6
  (DEF_ARMOR_FOLD/MDEF_ARMOR_FOLD in state.js + spaceArmor + ai fallback),
  crit ×(0.02/14), opp-attack ×(0.03/10)/×(0.02/14), RT cooldown ×0.9,
  RT accuracy ×(0.008/14), keen-sense gate AWR≥84, inspect tiles ÷14, MD
  alert radius ÷14, sandstorm −70 AWR, terrain/sleep AWR mods ±14,
  fog_dense −14. LEVEL_TOTAL_STAT_GAINS def 62 / mdef 69 ride the scale.
- **Jump**: gate is SPD≥90, and the old spd-9+ crowd keeps jump 2 via
  `RACE_NIMBLE_JUMP` (battle.js, next to RACE_JUMP_OVERRIDE).
- **Accepted changes** (by design, don't "fix"): global initiative — tiles
  outrank raw speed (marksman/mothman/robinhood act later; knight/kaiju
  earlier); SPD job-natures (±20) now shift a tile; double-move totals
  dropped (2nd move halved); stage strength grew (ATK/INT ~1.5×,
  DEF/MDEF ~2.2×); ~37 race abilities grant 2 stages and are now stronger
  — re-cost in the separate tuning pass, not by reverting the step.

## 🧪 BALANCE LAB v4 + SIM-MODE REBASE (2026-08-15, LATEST) — battle.js, ai.js, map.js, styles-hud.css

Owner asks: stats17 analysis, track/export spell-tree shapes, fix the
unreadable Builds tab, audit AI Training against the v4 brain, make every
sim mode reflect the current game. Landed:
- **Balance stats v4** (`ew-balance-stats-v4`, v3/v2/v1 migrate forward):
  new `treeShapes` bucket — every tree-class unit's loadout reduced to
  Tree-of-Life pillar depths (`R2·P3·S1`; R/P/S = race/primary/secondary,
  4 = capstone) via `_balUnitTreeShape` (buildUnitSpellTree + equipped-id
  intersection; validated 3844/3844 units mapped on the stats17 matchLog).
  matchLog team entries + build loadout rows carry the sig. Export JSON
  gains `analysis.treeShapes` (byShape / byArchetype / byCapstonePillar,
  all Wilson-CI'd), a `spellTrees` definitions dump, `_meta.aiVersion`
  (from `window.EW_AI_VERSION`, stamped in ai.js — reset stats after AI
  changes, stats17 mixed brains), and `_meta.modeSetting`; CSV gains
  `treeShape` rows; new **Export Trees** button dumps just the tree defs.
- **Dashboard overhaul**: Balance Lab panel is wide (540px) + CSS-resizable
  (`.training-panel.balance-wide`; training/strength renders remove the
  class), tab bar wraps (new **Tree** tab with archetype/capstone roll-up
  lines), filter box (focus survives the per-match re-render via
  `_balanceFilterFocused`), Δ50%/WR/Games sort toggle, win rates show
  ±Wilson half-width, and the **Builds tab rows are `<details>` — full
  name wraps, expanding lists that build's actual spell loadouts**
  (`_balanceOpenBuilds` keeps rows open across re-renders). Per-20-match
  auto-download is now opt-in (`window.EW_BAL_AUTO_EXPORT = true`).
- **AI weight schema 13**: pruned the 4 keys v4 orphaned (healPotionHpPct,
  statusEffectBonus, safeEnemyDistWeight, healAllyThreshold — audit:
  zero call sites), added 6 trainable AI_TUNE knobs (`*_v4`: mpValuePerPoint,
  threatCostFactor, killBase, supportKillPremium, pressActionValue,
  focusCommitBonus) read in ai.js via `tuneW(g, key)` → getAIWeight, so
  training/strength-baseline/campaign-mult all route through them. v12
  weights migrate (unknown keys dropped, values clamped). Defaults MUST
  mirror AI_TUNE.
- **Strength test honesty**: ainew.js overlay references purged — both
  sides run the same v4 brain; champion = trained weights, baseline =
  schema defaults via getAIWeight. Dashboard warns when every weight is
  still default (champion ≡ baseline → the run measures noise).
- **Sim modes**: settings Mode dropdown now offers Arena / TDM / Clash /
  Gauntlet / Simul (experimental) / "Rotate modes" (Balance Lab cycles
  arena→tdm→clash→gauntlet per match; training/strength coerce rotate→
  arena — mirror A/B needs one mode). `_simApplyModeAndMap()` (map.js,
  also on window for battle.js's between-match restart) centralizes the
  mode/map fixups _msConfirm does for humans: clash forces its fixed 4v4
  stage, gauntlet forces roster 8 / deploy 4 spawns and rotates only
  full-size maps. NOTE: clash/gauntlet/simul under turbo auto-sim are
  newly enabled and NOT playtested (RULE #1c) — if one wedges, the
  auto-sim self-heal re-rolls and gives up loudly after 8 failures.
- stats17 findings: BALANCE_ANALYSIS_stats17.md (Sniper 62.3% CI-clear,
  race capstones 56%, 91% of arenas end on time, healing never pays —
  but see its provenance caveat before nerfing anything).

## 🎥 SPELL-CAM: SIDE-SHOT DELETED, POINT-BLANK OTS PAIR FRAME, ELEVATION FITS (2026-08-15) — battle.js

Owner calls, two rounds. Round 1: "the ≤2.6-tile closeup never looked how I
wanted / railgun & robo punch park a unit dead-centre / elevation shots are
buggy." Round 2 (correcting an over-rotation): "I didn't ask for EVERY spell
to get the OTS view — keep the doc's grammar — and OTS→hard-cut-on-target is
a jump cut." Final state:
- **Standard grammar UNCHANGED** for normal ranges: SPELL_CINEMATICS.md's
  "cast close-up on caster → reverse cut on victim" two-beat, with the
  'lowHero'/'sky' beat-1 variants exactly as before. Do NOT make beat 1
  behind-the-shoulder globally — that was tried and rejected (it also turns
  beat 2 into a jump cut, since the target is already on screen).
- **Point-blank side-profile close-up DELETED** (`CINE_SIDE_SHOT_MAX_TILES`/
  `CINE_SIDE_TILT` gone — do NOT reintroduce a "Skyrim execution cam").
  The behind-the-shoulder PAIR frame fires in exactly TWO cases (round 3
  owner call: "2.6 is not point blank, 1 is" + "OTS for any and all
  gun/bullet spells"):
  (a) TRUE point-blank — `CINE_OTS_MAX_TILES` **1.45** = the adjacent ring
  incl. the √2 diagonal, NOT a 2.6 radius; (b) **gun/bullet spells at ANY
  range** — `CINE_GUN_SPELLS` in battle.js (doubleShot, precisionShot,
  headshot, deadEye, kneecapShot, requiem, ricochet1, railgun,
  raceQuickDraw, raceFanTheHammer, raceHighNoon, raceSuppressiveFire,
  raceClassifiedWeapon, raceStunRay — the VFX layer's gun tables
  cross-checked against data.js; its `_bolt_bullet`/`_SIG_GUN_FOR` maps
  still carry CUT ids: shoot, shootout, mark1, plasmaGun, raceHeadshot).
  `_playCineActionShot` learns the spell via `shotOpts.spellId` (threaded
  from `playOffensiveActionCamera`, relayed → guest parity free).
  The frame: camera behind the caster, yaw = line ± `CINE_OTS_SWING` (26°,
  side nearest the viewer's current yaw — viewer-local, fine online),
  slope-following pitch (`90 + slope − CINE_SHOULDER_ANGLE`), zoom =
  min(hero boom, `_tpsZoomFitTiles(vGap+3.0, len+2.6)`), focal lead
  `min(1.3, len*0.38)`. Caster foreground off to one side, victim visible
  across frame ("Pokémon battle" / aim-cam frame). Its hit beat is a
  **DRIFT onto the victim (never a hard cut)** — both actors are already in
  frame, so a cut there reads as a jump cut; EXCEPT gun spells with a
  bespoke sequence (railgun, headshot/Take Aim, raceHighNoon…) skip even
  the drift — their bullet-cam/sequence owns the flight and a competing
  glide would yank the ride. lowHero = same frame, +12 tilt, chest focal.
- **Beat-2 reverse cut is elevation-aware**: pair fit is `2.6+vGap` tall and
  the focal leans 0.22×gap toward the caster's height (a ledge caster used
  to resolve above the frame). Same fix in `_playSupportCineShot`'s heal cut.
- **`cineBulletCam` is off-axis now** (Railgun/Take Aim/Hail Mary): ±14° yaw
  swing + 0.5-tile lateral focal push (TPS shoulder maths) so the shooter no
  longer fills screen-centre; default boom 1.6→2.2 (railgun's bespoke 1.4→2.4);
  focal height glides muzzle-ground → target-ground.
- **Elevation fixes elsewhere**: `cineSideDolly` fits/rides both endpoint
  heights (hold fits `3.2+vGap`, travel glides px0→px1); `cineEndCapReverse`
  cranes with the line slope looking back at an elevated shooter.
- Self/support beat 1 still faces the caster on purpose (no target to show).

## 🎯 RANGE FALLOFF REWORK + BULLET DROP REMOVED (2026-08-15) — battle.js / ai.js / data.js

Owner call: the range profile is now a simple falloff — **full damage at close
range (dist 1), −10%/tile beyond, floored at −20% (×0.8 from 3+ tiles)**. There
is no range BONUS anywhere anymore (old curve peaked ×1.2 point-blank around a
3-tile sweet spot), and the **Sniper "Bullet Drop" passive is GONE** (the
0.6→1.2 inverted curve AND its data.js JOB_PASSIVES entry — Sniper now has NO
job passive; nothing consumed JOB_PASSIVES outside data.js so no UI fallout).
- battle.js: `RANGE_DAMAGE_STEP=0.10`, `RANGE_MULT_MIN=0.8`,
  `RANGE_MULT_MAX=1.0`; `RANGE_SWEET_SPOT` + all `SNIPER_RANGE_*` consts
  deleted; `calcRangeMult(dist, {step,min,max})` signature slimmed. Callouts:
  only `↘ LONG SHOT ×N` remains (`⚔ CLOSE RANGE` / `🎯 BULLET DROP` deleted —
  mult can never exceed 1). Field-manual tips updated (sniper tip deleted).
- ai.js `_rangeMult` mirror updated to the same curve (its `u` param is now
  unused but kept for signature compat).
- ui.js forecast previews needed NO edit — they call `getRangeDamageMult`.
- damage.test.js updated (constants list, curve tests, sniper test deleted).
- Balance watch: Sniper was already the top job (58.4% WR in stats15) and this
  REMOVES its point-blank weakness while capping everyone's poke damage at ×1
  — expect Sniper to strengthen; revisit after the next balance-lab run.

## 🧊 BALANCE LAB FREEZE — ACTUAL ROOT CAUSE (2026-08-14 second pass) — battle.js

User: "still freezing" after the watchdog pass below. Reproduced headlessly on
current code: match #1 booted (RNG seeded, spawn zones logged, units placed)
then sat 24s+ with `_blitzActiveUnitId=null` and combat log stuck at 1 entry —
`_afterVSSplash` (buildBlitzTurnOrder → beginBlitzRound → round banner →
maybeAdvanceTurn) had never run. The **real mechanism, all in battle.js**:

- `startMatch` sets `phase='battle'` immediately, but round 1 only boots after
  `showBattleLoadingScreen`'s ASSET-WARMING GATE settles. That gate re-runs
  EVERY sim match, and Balance Lab randomizes races every match ⇒ cold GLB
  fetches forever. THREE's loaders have **no network timeout**, so one stalled
  GLB request holds `preloadUnitModels` un-settled and the boot waits the full
  `LS_MAX_WAIT_MS` (45s) — with **nothing on screen** in the `_skipVisuals()`
  path (sims force anims off). That IS the "freezes on a new match" report.
- Since the watchdog pass, it got worse, not better: at 15s the no-active-unit
  watchdog force-ran `maybeAdvanceTurn` on the HALF-BOOTED match (no
  buildBlitzTurnOrder — round 1 skipped straight to round 2), then the gate's
  late completion re-entered `beginBlitzRound` MID-PLAY — two turn drivers on
  one match, the loop-corruption generator behind the "new freeze every week"
  pattern.
- Also: both loading-gate promise chains had **no .catch** — any throw inside
  them dropped `finish()` silently (frozen board, unhandled rejection only).

Fixes (battle.js only):
1. `showBattleLoadingScreen`: `if (state.devAutoSim) { Promise.resolve().then(finish); return; }`
   right after the warmers are created — sims NEVER gate the boot on asset
   warming (warmers still fire, caches heat in the background, renderer swaps
   models in as they land via invalidateUnits). Identical to the existing
   hot-cache instant path; devAutoSim is never true online so no barrier skip.
2. `.catch(... finish())` on the skip-visuals chain, `.catch(... dismiss())`
   on the visible-overlay chain — a boot-gate error can no longer strand a
   match un-booted.
3. `_matchBootPendingSince` (set at startMatch's intro launch, cleared first
   thing in `_afterVSSplash`): the no-active-unit watchdog treats a pending
   boot as activity (resets stall timer) instead of force-starting a
   half-booted match; 60s catastrophe valve keeps the old behavior as backstop.

**Root cause #2 — the DROPPED AI KICK (found by the same headless trace, and
it is the freeze no watchdog could see).** With boot instant, the harness still
caught a match booting into `blitz='1-2', aiThinking=false, logN frozen` for
90s+, ZERO watchdog fires. Mechanism: `_continueBlitzWithUnit_impl`'s AI branch
arms the one setTimeout that starts the AI (`maybeTriggerComputerTurn`) behind
a `_blitzTurnGen` guard — and `maybeAdvanceTurn`'s end-of-round path bumps that
gen. At turbo, EOR/end-of-match callbacks from the PREVIOUS match routinely
land inside the new activation's kick window ⇒ kick silently dropped ⇒ active
unit forever, aiThinking false, no timer pending, shot clock STOPPED (the AI
branch stops it at activation), and the no-active-unit watchdog BAILS because
a unit IS active. Same class exists one level down: `_runComputerTurnTimer`'s
gen-bail set `aiThinking=false` and returned. Fixes (battle.js):
4. Both gen-guarded timers now STATE-CHECK instead of blindly dropping: if the
   armed unit is still the live active unit (same id, no aiThinking, no
   `_actionExecuting`, no winner, phase battle) the kick proceeds even on a gen
   mismatch — `maybeTriggerComputerTurn` no-ops when a real newer activation
   owns the board.
5. No-active-unit watchdog grew an ACTIVE-unit branch: an AI-owned active unit
   that is truly cold (no aiThinking, no `_runComputerTurnTimer`, no
   `_aiSafetyTimer`, no `_actionExecuting`) gets re-kicked via
   `maybeTriggerComputerTurn` after 5s in sims / 15s in normal play. Human
   turns can never trip it (aiOwned gate).
Verified headless (verify-fix2 harness, local file routing): match #1 boots in
~6s wall (was 24s+ dead + watchdog kick), 5 forced back-to-back match cycles
all complete — the cold-activation park still occurs on some boots (the match
boot has multiple concurrent turn drivers; gen bumps in the first-activation
window remain possible) but the watchdog now recovers every one, so the sim
NEVER permanently freezes. Normal (non-sim) matches keep the loading
screen/gate exactly as before. If a future session wants the park gone
entirely (not just self-healed), instrument who bumps `_blitzTurnGen` between
the first activation and its kick timer at turbo — that's the remaining race.

## 🔬 AUTO-SIM FREEZE FIX + SIM VISUAL DEFAULTS (2026-08-14, earlier same day) — battle.js, map.js, online.js

User report: "Balance Lab auto sim crashes after a few matches — freezes on a
new match", plus having to manually turn off camera follow + animations every
sim run. Root cause class: the between-match chain (finalizeMatch →
POST_MATCH → restartDevSimFromBuilder → randomize → applyPartyBuild →
startMatch → VS-splash/intro-cinematic → beginBlitzRound) is a long
event-driven chain with NO watchdog outside a live battle — the 15s
no-active-unit watchdog bails when `state.winner` is set or `phase !==
'battle'`, and the restart chain's catch blocks logged the error and gave up.
Worst link: with sim animations ON, every auto-sim match played the FULL
opening cinematic (`showVSSplash` → `playOpeningCinematic`) at x64 turbo; any
dropped completion callback = new match never boots = frozen fresh board.
Also: `applyPartyBuild(false)`/`startMatch` fail SILENTLY (no throw) when
`validateBuilderLoadouts` rejects a randomized loadout. Fixes (battle.js):

- **`_applySimVisualDefaults()` / `_restoreSimVisualDefaults()`**: every sim
  entry (the three Settings→Developer launchers in map.js `_selectMode`, and
  `setDevAutoSim(true)`) forces `cameraDisabled=true`,
  `animationsDisabled=true`, `_devSimShowAnims=false` and unchecks the
  settings checkboxes; pre-sim prefs are saved in `state._preSimVisualPrefs`
  (added to online.js `_serializeState` skip list, as is `_devSimShowAnims`)
  and restored by `setDevAutoSim(false)`, `resetGame`, and `_selectMode` of
  any non-sim mode. Checkboxes can still re-enable visuals mid-sim.
- **`showVSSplash` skips entirely when `state.devAutoSim`** — sims never play
  the intro cinematic/VS card even with anims re-enabled.
- **finalizeMatch sim telemetry wrapped in try/catch** — a
  record*/renderDashboard throw used to leave `_finalizing` latched true,
  making every later finalizeMatch a no-op (sim parks forever).
- **`_devSimRetryRestart()`**: every catch in `restartDevSimFromBuilder`, and
  the silent `applyPartyBuild === false` case, now re-roll + retry with
  backoff (gives up loudly after 8 consecutive failures via setDevAutoSim(false)).
- **AUTO-SIM LIMBO WATCHDOG** (setInterval 3s, next to the no-active-unit
  watchdog): devAutoSim on + NOT in a live winnerless battle + no
  devSimTimer + state signature frozen 12s ⇒ clears `_finalizing`, forces
  `restartDevSimFromBuilder(50)`. Catch-all for any dropped between-match
  callback, incl. cinematic wedges when the user re-enables anims.

Verified headless (Playwright + local file routing): Balance Lab with new
defaults launches with cam off/anims off and runs matches back-to-back.
Playwright-through-proxy note: chromium can't do the agent-proxy TLS; route
`cdn.entropywars.net/*` to local repo files + curl-cache other CDNs (see
session scratchpad repro-balance.js pattern).

## ⚔ MELEE STRIKE-APPROACH: run/jump in, swing, hop back (2026-08-12) — three-renderer.js, battle.js, online.js

The "little lunge" is obsolete for rigged models: contact strikes now RUN to
the target (JUMPING up/down when elevations differ), swing the real clip at
arm's reach (~0.62 tiles short of the target center), and back-hop home still
facing the victim. Sprite slabs keep the classic ghost-arc leap; the sprite
lunge tween also survives as their fallback only.

- **Renderer core (three-renderer.js)**: `_strikePlanFor(unit,tx,ty,kind,opts)`
  builds a deterministic plan from board state — phases run(≤520ms @150ms/tile)
  → jump(330–500ms, armed when |ΔsurfaceY| ≥ 0.75 elevation steps; arc clears
  max end + 0.35–0.5 tile) → strike (real chain-clip duration clamped
  420–900ms, impact lands at 45% ≤380ms in) → back-hop (240–380ms). Exposed as
  `ThreeAnim.planStrike` (null ⇒ caller uses the legacy 260/70/220 clock) and
  `ThreeAnim.hasStrikeApproach(uid)`. `startStrikeLeapTween` branches on
  **opts.kind**: kind present + rigged model + not airborne-flyer + dist ≥0.75
  ⇒ approach tween (`tw.model=true` in `_strikeTweens`); else legacy leap.
  `_updateStrikeApproach` drives position/phases; `tw._want` (run/jump/idle)
  feeds the model state machine; the swing itself is a one-shot via the shared
  `_animChainForKind(kind,isCast)` table (REFACTOR: `_syncCombatAnims`'s two
  inline chain ternaries now call it too). Facing: `_updateUnitFacing` squares
  approach tweens on the target (covers chop/smash where the engine never set
  facing). Multi-hit (opts.hits/hitGapMs): tween re-triggers the swing every
  hitGap at the hold — `_applyMultiHitDamage` skips its per-hit re-leaps when
  `hasStrikeApproach` (re-leaping would teleport the body home mid-flurry).
- **Guards**: `_syncCombatAnims` attack AND cast branches `continue` when a
  model strike tween is live (no in-place double-swing from
  attackAnimIds/castAnimIds); tween start clears a just-released `cast*`
  one-shot; `_deathTweens` drops the approach instantly; stalled frames still
  fire onImpact at completion.
- **battle.js**: `_basicAttackAnimKind` (extracted from triggerAttackAnim),
  `_CONTACT_ATTACK_KINDS` = melee/punch/claw/kick/chop/slam,
  `_meleeApproachPlan` (skipVisuals→null, non-contact→null — casters still
  zap adjacent enemies IN PLACE), `_playObjectStrikeVisual` (towers, mirrors,
  turrets, deployables, seeds). Wired: doAttack melee branch (impactDelay =
  projectileDelay + actionMs(plan.impactMs) instead of flat 260; totalDelay
  extended past plan.totalMs; Clash gap-closer coerces non-contact kinds to
  'melee'), TRAVEL_HANDLERS.strikeLeap (spells; hits from spell.hitDamages),
  tree chop (kind 'chop'), terrain smash (kind 'slam' → Charged_Ground_Slam!),
  overwatch melee, counter riposte + follow-up pincer + Echo Band (all now
  dash in; their damage is DELAYED to plan.impactMs so numbers land
  mid-swing; echo waits totalMs−impactMs+140 so it never re-leaps mid-return),
  `_fireAoeVfx` useStrikeLeap (kind only, keeps its own impact clock — swing
  lands within ~200ms of the burst). Dig-tool ops intentionally stay in-place
  (rapid-fire build flow). Damage-before-visual sites (mirror/turret/seed/
  chop/smash) still resolve state instantly — same as the old leap.
- **Online (RULE #2)**: the `strike-leap` relay now carries
  {kind, hits, hitGapMs}; the guest re-plans the identical motion from its own
  board state (fog gate unchanged: either endpoint visible). Host stops
  calling triggerAttackAnim for approach strikes, so no attackAnimIds echo.
- **Tuning knobs** (three-renderer.js): STRIKE_GAP_TILES 0.62,
  STRIKE_RUN_MS_PER_TILE 150, STRIKE_JUMP_SPAN_TILES 1.05; plan clamps in
  `_strikePlanFor`. Representative timings: adjacent flat impact ~483ms/total
  ~1080ms; adjacent 1-up jump impact ~623ms; clash d=6 impact ~813ms/total
  ~1550ms (fits the basic-attack camera window ≈1520ms after sourceHold plus
  the extended totalDelay).
- Offline validation only (RULE #1c): plan-math invariants scripted
  (scratchpad plan_math_check.js — phase sums, impact inside first swing,
  multi-hit cadence alignment vs battle.js idx*hitGap), node --check + npm
  test green. NOT visually verified in-browser yet.
- **MAL2 round (same day)**: user uploaded 6 new Meshy sniper exports to R2
  Assets/Models (generic `Meshy_AI_Animation_<Name>_withSkin.glb` stems, 8MB
  each): Back_Jump, Basic_Jump (= the jump/lunge ATTACK per user),
  Charged_Spell_Cast (dupe of MAL1's — ignore), Punch_Combo, Punch_Combo_1,
  Punch_Combo_5. Wired AHEAD of consolidation (all fallback-safe while
  `MAL2_Sniper.glb` is absent): EW_ANIM_LIB_URLS[3] = MAL2_Sniper.glb; new
  UAL_SLOTS `jumpStrike` (Basic_Jump — one-shot spanning the approach's
  jump+strike phases, replaces jump-then-swing), `jumpBack` (Back_Jump —
  the back-hop; _playUnitModelAnim falls back jumpBack→jump→walk→idle),
  `castPunchCombo` (Punch_Combo — multi-hit punch strikes play ONE combo,
  flurry restarts skipped via tw.comboUsed), `castMeleeCombo`
  (UAL2 Sword_Regular_Combo @2.2 — same for multi-hit sword; claw/kick keep
  restarts). ts values for the 3 MAL2 slots are PROVISIONAL (targets: leap
  ≈1.0s, hop ≈0.4s, combo ≈1.4s) — finalize against real durations when
  MAL2 is built. _wireSlot one-shot list grew jumpStrike/jumpBack.
- **MAL2_Sniper.glb BUILT (871KB, repo root — upload to R2
  `Assets/Models/MAL2_Sniper.glb`)**: user committed the 6 withSkin exports
  to the repo (this sandbox's egress firewall 403s cdn.entropywars.net, so
  git was the transfer path); built with repo-root `build_mal2.js`
  (`npm install --no-save @gltf-transform/core && node build_mal2.js
  <dir-of-withSkin-glbs> MAL2_Sniper.glb MAL1_Sniper.glb`). NOTE: core's
  `Document.merge` is functions-gated in current @gltf-transform — the
  builder hand-copies each clip (new accessors/samplers/channels retargeted
  onto the base skeleton by NODE NAME). Verified: 26 joints all present in
  MAL1's rig, 0 meshes/skins/textures, 1 scene, 5 clips × 72 live channels.
  Clip durations + root travel (hips rest ≈96u): Basic_Jump 5.93s (Y range
  179, net +138 FORWARD → pinHips), Back_Jump 0.97s (net −252 BACKWARD →
  pinHips), Punch_Combo 2.50 / _1 2.27 / _5 3.87 (all in-place, no pin).
  Charged_Spell_Cast upload was an exact dupe of MAL1's (2.70s) — excluded.
  Final ts: jumpStrike 4.5 (→1.32s; source clip is LONG — if it reads
  rushed in-game drop toward 3.5), jumpBack 2.6 (→0.37s), castPunchCombo
  1.8 (→1.39s). The 6 source GLBs live on repo main (48MB — consider
  pruning once MAL2 is confirmed good in-game).

## Horologe PS1 material pass + VESSEL DATA (2026-08-12) — hud.js only

Visual/UX pass on the action menu, all in hud.js (component + embedded CSS):

- **"ENTITY DATA" → "VESSEL DATA"** (`.hrlg-side::before`), header strip got
  its own gradient plate.
- **Unit TYPE badge(s)** now render inside the Vessel Data column: new
  `unitTypes` prop on `HorologeMenu` (fed `unit.types.slice(0,2)` from
  `ActionMenu`), rendered as canonical `TypeChip`s in a `.hrlg-typerow`
  under the Lv·race·job sub-line.
- **OPAQUE menu material everywhere** (the "vibecoded transparency" fix):
  `.hrlg-side`, `.hrlg-body` (all blades incl. sub/quick menus), `.hrlg-push`,
  `.hrlg-thead`, `.hrlg-mode`, `.hrlg-backchip`, `.hrlg-item-slot`, tags/chips
  and `typeBadgeStyle` all sit on solid vertical gradients now — plus PS1-era
  detailing: 1px bright rim + dark inner seam double frame, inset top bevel
  highlight / bottom shade, HARD 2px un-blurred drop shadows, faint scanline
  dither on the big plates. Dimmed parent panels raised 0.45 → 0.58 opacity.
  NOTE: several state animations (hrlgActive/hrlgPendPulse/hrlgConfirmPulse/
  hrlgPushPulse) declare full `box-shadow` frames — the bevel+drop shadow is
  APPENDED inside every keyframe, so editing those means keeping the
  `0 2px 0 rgba(0,0,0,0.5)` tail or rows go flat while animating.
- **⚛ ENTROPY row is now a Limit-Break prompt** (`.hrlg-push.entropy`,
  keyed off pusher id `entropyStrike`): 46px tall, violet gradient, throbbing
  glow, spinning glyph, sheen sweep, gold blinking READY chip (`hint:'READY'`).
- **⬡ CHANNEL row is Arena-only**: the permanent pusher now gates on
  `getActiveMultiplayerMode().hasNexus` — TDM/Clash/Simul/Gauntlet/MD have no
  nexus tiles, so the forever-grey "Not on a nexus" row there was noise.

## 👁 AWR REDESIGN: perception stat, NOT sight range (2026-08-12, LATEST) — battle.js, map.js, data.js, party-builder.js, hud.js

Vision was ALREADY pure line of sight (`LOS_ONLY_VISION = true`, map.js since
2026-07) but half the codebase still pretended AWR was a sight radius. This
pass makes the design coherent: **sight = LOS only, AWR = perception** (crit,
stealth detection, opportunity attacks, RT-mode accuracy, campaign aggro
alertness — never how FAR a unit sees).

- **Legacy awr-radius vision paths purged**: `_isUnitVisibleToViewer`
  (battle.js) now reads the fog renderer's own `computeVisibleTilesCached`
  set (screen-true; wards/towers/reveals/smoke included) instead of a flat
  awr-Manhattan scan; its redundant inline smoke block dropped
  (`isUnitConcealedFrom` covers it). `_isTileVisibleToViewer`'s no-cache
  fallback and `isUnitSeenByTeam`'s fog-off branch are LOS-only (distance
  never gates sight). `getUnitVisionRange` (map.js) no longer reads
  AWR/binoculars — it survives ONLY as the telescope's fixed earth→sky reach
  (5 + section vision buff).
- **CRT = AWR alone**: `critChanceFromStats(awr)` = 8% +2%/AWR (cap +18%),
  max 30%. The +0.4%/INT rider is gone — M.ATK boosting basic-attack crit
  made no sense when spells can't crit. Callers updated (battle.js
  `getCritChance`, party-builder `_withCritEva`).
- **Stealth/smoke detection (AWR 6+ senses from 2 tiles)** now uses
  `getEffectiveAwr` — jammed/blinded units lose the edge.
- **Accessory descriptions tell the truth** (data.js EQUIP_DEFS): binoculars/
  telescope no longer claim "+vision range"; walkie = shares LOS with other
  carriers, ward = deploy within 3, flare = one-use reveal, telescope =
  sky-spotting range 5. All keep their `stat: awr` bonus.
- **Ward menu range bug fixed** (hud.js): the quick-menu gated Ward placement
  on `getEffectiveAwr` while `doWard` (ui.js) enforces a fixed 3 — menu and
  action now agree on 3.
- **AWR is visible**: party builder STAT_KEYS/BAR_KEYS/STAT_MAP/STAT_MAX_PB
  (max 8) + roster sort; in-battle quick-menu stat grid gained an AWR cell;
  `STAT_HELP.awr` (data.js) is the hover text everywhere.

## 🎬 SPELL CINEMATICS v1.1 fix pass (2026-08-15) — battle.js, three-vfx-effects.js, online.js

Six user-reported issues, root causes worth remembering:
- **Whirlpool never fired**: `_spell3DGeometry` was keyed `raceWhirlpool` but
  the spell id is `raceRiptide` (name "Whirlpool", data.js). Lesson: geometry
  map keys are SPELL IDS, not names — verify with data.js before wiring.
  The effect itself was rebuilt from three flat tori into a real vortex
  (inverted funnel shells w/ differential shear + foam ring + spray).
- **Descent-spell bespoke timing**: `timings.travelMs` is the GENERIC travel
  (260–600ms); a descent spell really lands at `shotOpts.impactMs`
  (sourceHold + telegraph + descent, ~1.5s later). Meteor/Nuke god-shot &
  whiteout fired early and read as a bug. Any future descent sequence must
  key off `ctx.shotOpts.impactMs`. Also never schedule a camera move at
  ~100ms — it fights the still-swooping beat-1 cast shot; ride
  `_cineCutMs()` instead.
- **"Gun appears at the target"**: playProjectile's fog clamp moved EVERY
  enemy shot origin to 1.5 tiles off the victim, even when the shooter was
  plainly visible — and the spectral gun/bow/cannon rigs anchor at the
  (clamped) from-coords. Clamp now only applies when the shooter tile is
  screen-hidden (`_isTileVisibleToViewer` + concealment), and a clamped
  origin passes `hideGunRig` through the bolt params so no rig materializes
  next to the victim.
- **Place Bomb contact vs field**: contact placement (onto a grounded enemy)
  now plays the full attack presentation — offensive action cam + overhand
  toss (`proj-bomb` 3D prop) + detonation on arrival (damage delayed to
  impact, still inside the press-collector window since finishAction runs at
  completionDelay). Field placement stays quiet: focus dip, short lob onto
  the tile, "💣 Armed" tag.
- **Jet flew backwards / warhead upside-down**: the Meshy F-22 and missile
  exports come in nose-BACKWARD like every Meshy gun — baked `ry: Math.PI`
  tweaks in `_WPN_MODELS` (same fix as the firearms).
- **Lump of Coal**: now a real 3D rock via `_BOULDER_SPELL_IDS` +
  `_spawnBoulderProjectile3D` coal styling (near-black tint, inner ember
  glow, soot/ember trail). `spawnBoulderProjectile3D` takes `(…, opts)` with
  `{spellId}` now, and it + `spawnIceSpearProjectile3D` are relayed online
  via `_VFXX_ANCHORS` (they were host-only before — guests only saw the
  particle stream).

## 🎬 SPELL CINEMATICS v1 (2026-08-10) — battle.js, three-renderer.js, online.js, state.js, styles-cinematic.css, index.html

Implements `SPELL_CINEMATICS.md`. The generic two-beat action shot is still
the base for every cast; on top of it there are now three layers, all resolved
from ONE piece of relayed data (the spell id):

1. **Primitives** (battle.js, in the cine-camera block right after
   `_cineRetargetShot`) — `cineSlowMo` (folded into `actionMs()` via
   `_cineTimeScaleNow`, so EVERY delay scheduled during a ramp stretches
   together), `cineFreezeFrame` (→ `ThreeAnim.hitstop`), `cineGrade`
   (`.cine-grade` DOM overlay, 14 recipes), `cineInsert` (insert cards:
   To Be Continued arrow, Executive Order document, clock, red eyes),
   `cineUnitFade` (caster dissolve), `cineDollyZoom` (ThreeCamera.setFOV vs
   boom), and the named shot library `CINE_SHOTS`: faceCam, glam, reverseOts,
   **sideDolly** (the beam fix), bulletCam, witness, crane, godShot, pushIn,
   plus `cineEndCapReverse`.
2. **VOID STAGE** — `VoidStage.enter({palette, actors, ms, caption})`. 3D half
   is `ThreeRenderer.cineVoidEnter/cineVoidExit` (hides every scene child except
   unitGroup + lights, hides non-actor unit groups, swaps `scene.background`,
   drops contact-shadow discs, optional cold top-light); DOM half is
   `#game-viewport.void-stage` + `.void-layer.vl-<layer>` (16 palettes in
   `VOID_PALETTES`). Budget: ONE per round, signature casts only, 0.6–2.4s,
   actors must pass the fog gate — otherwise the beat falls back to the normal
   shot. Reduced-motion holds the animated layers still (flash safety).
3. **Sequences + families** — `CINE_SEQUENCES[spellId]` (77 bespoke entries:
   Boo, Blue Screen, High Noon, No Mercy, Absolute Zero, Railgun, the beam
   reel, the whole void gallery…) and, when a spell has none,
   `CINE_FAMILY_BY_KIND[kind]` → `_cineApplyFamily` (strike / groundAoe /
   selfNova / beam / drain / dash / leap / sky / blink / terrain / zone /
   delayed / support / buff / partyCry / debuff / displace / multiHit /
   weather / recon). Sequences return `false` to decline (e.g. No Mercy above
   30% HP) and fall through to their family.

Wiring (don't re-learn):
- `_cineNoteCast(unit, spell)` fires at the universal cast-commit point in
  doSpell (next to `_stageSpellCast`), so all ~20 `playOffensiveActionCamera`
  call sites inherit the spell id without threading it. The camera fn resolves
  it at the TOP (before the fog branch re-binds `opts`) and writes it back onto
  `opts.spellId` so online.js's wrapper can relay it.
- **Online (RULE #2):** `camEvt.spellId` rides the existing `camera-events`
  relay → the guest replays `playOffensiveActionCamera` and re-resolves the
  SAME sequence locally. Beats that fire OUTSIDE a cast (To Be Continued's
  delayed hit in state.js `_detonateDelayedSpell`, Indomitable Will's save,
  Take Aim's payoff) go through `window.CineFX.play(name, payload)`, wrapped in
  online.js into a `cine-fx` relay with a guest handler.
- Every beat is scheduled via `_cineAt(ms, sequenceId, fn)` → `_cineBeatOk`
  (shot still owns the camera, match live, visuals on). Enemy-framing beats
  gate on `_cineActorVisible` (concealment + the fog renderer's visible set).
- `_cineReleaseAllFx()` runs from `camera.restore()` / `reset()` — safety net
  so a shot cut short can never strand a void stage, a grade or a 0.3× clock.
- Repeat camera calls in one cast dedupe through `_cineClaimCast` (the guest
  adopts the id it was relayed).
- Kill-switches (console): `EW_DISABLE_CINE_FX`, `EW_DISABLE_CINE_FAMILIES`,
  `EW_DISABLE_VOID_STAGE`. The FX layer honours `state.cinematicActionCam`
  (NOT `cinematicMode` — that flag owns the separate duel cinematic).

Not yet built from the doc: per-spell props (plank, scale, scroll, frog model,
desk), new animation clips (howl, castCharge, quick-draw), the reversed-clip
playback for Time Rewind, and the terrain-staggered Great Flood. Those need
art/animation, not camera work.

## 🌳 SPELL TREE ("Tree of Life" selector) PHASE A (2026-08-07, LATEST) — data.js, party-builder.js, battle.js, state.js, map.js, online.js, styles-base.css, three-vfx-effects.js, index.html

Spec: `SPELL_TREE_REDESIGN(2).md` (status header there lists what shipped vs
Phase B). The party-builder flat pool is now a 13-node tree for every job
EXCEPT Freelancer (kept flat until its wildcard-socket pass): root = Basic
Attack, middle pillar = race (4), right = primary job, left = secondary job.
Key wiring (don't re-learn):
- data.js: `CLASS_TREE` is DERIVED from `CLASS_SPELL_LEARN_ORDER` first-4
  (learn order IS ring order now — edit the learn order, the tree follows).
  `RACE_TREE` = curated final-4 for 79 races; other races fall back to
  `getRaceTreeSpells` (first 4 existing abilities minus job-tree ids).
  Legality/repair/random: `isTreeLoadoutLegal`, `treeLegalSubset`,
  `buildTreeLegalLoadout` (all on window + load-data exports; schema tests
  in content-schema.test.js exercise them).
- ENFORCEMENT lives in createUnit (map.js — both customSpells trim sites) —
  that's also the online host-authority chokepoint — plus receipt-time
  sanitize in online.js party-config, builder self-heal, and every random/
  optimize/auto-fill loadout roller (state.js applyRandomSpellsAndSecJob,
  battle.js randomSpellLoadoutForClass / optimizeCurrentTeams / _doAutoFill).
- Ring = tier (I,I,II,III): retagged rampart/revive1/dragonSlash/leechSeed→III,
  lifeDrain→II, lullaby/camouflage→I; voidRush & overclock →III (race-only
  capstones now — cut from Psychic/Engineer learn orders).
- Clash: banned movement nodes render 🔒 "sealed" — can't equip, DO count
  as connected (pass-through), both in UI and legality fn.
- Renames with legacy aliases (SPELL_BY_ID alias table, data.js ~7900):
  raceChassisSlan→raceChassisSlam (three-vfx-effects.js keys renamed too),
  raceSuppressingFire→raceSuppressiveFire, raceLavaLamp→racePlasmaWhip
  (lavaLamp deleted). sharedHexOfToil lost its Poison rider (§2.1);
  curse/steal/naughty are −2 ATK single-stat now; haymaker pays off vs
  Rooted (Iron Grip combo), not Stagger.
- UI: `SpellTreePanel` in party-builder.js (~line 985): % positions in
  TREE_NODE_POS, SVG line layer, reachable nodes pulse (keyframes in
  styles-base.css: ewTreeReachPulse/ewTreeCapstoneGlow/ewTreeShake),
  clicking a far node auto-equips the BFS path, unequip blocks if it would
  sever (shake + error sfx). Tooltips reuse showSpellTip.

## 🎥 CAMERA "RANDOM ZOOM-IN" PURGE (2026-08-03) — battle.js, ai.js, online.js, index.html
Token → `20260803b-cors`. Root-caused the long-standing "camera zooms in on a
unit then back out for no reason" complaints (after press-refund casts, after
kills, during AI turns, EOR beats). It was never ONE bug — seven independent
writers were fighting over zoom. All fixed; keep these invariants:
1. **ai.js runComputerTurn pan had `zoom: 1.35, persist: false, holdMs: 3000`**
   — zoomed IN on every AI activation and then auto-fired a full
   `camera.reset()` 3s later (the reset also wiped `_preCineView` mid-turn).
   Now: zoom OMITTED (inherited) + `persist: true`. Never give an AI follow
   pan its own zoom or a self-expiring reset timer.
2. **`_armLevelSettle` (the post-action pull-back) now CONSUMES
   `camera._preCineView`** and lands on that remembered pre-shot framing
   (tilt+yaw+zoom) in ONE motion. Before, it pulled out to the generic
   default zoom and LEFT `_preCineView` pending, so the next camera touch
   (target-select pan / activation) "restored" the pre-shot zoom on top —
   the exact in-then-out bounce after every press-refund / support cast.
   No-pre fallback: local active unit settles to TURN framing (×1.5), not
   the wide default.
3. **Pending settles are cancelled by any newer `moveTo()`/`snap()`** — the
   debounced "come home" can no longer fire on top of a pan the player (or
   the next beat) already started.
4. **Zoom must be computed for the DESTINATION tilt, never the live tilt.**
   A craned action shot (tilt 74–76) makes live-tilt framing resolve ~2×
   too tight (cos-floor 0.35 vs ~0.77 at rest). Fixed in `getEorFocusZoom`,
   the EOR overview, `setTool` tile-aim fit, `setActionMode` move-fit (all
   now use `getDefaultZoomAtTilt`/`_zoomForVisibleTilesAtTilt`).
5. **`focusOnTiles` silently DROPS `zoom` without `_applyZoom: true`.** Every
   activation pan that consumes `_preCineView` (selectUnit auto branch,
   `_continueBlitzWithUnit_impl` AI + REMOTE branches, simul
   `beginTurnPlanning`) now passes `_applyZoom`/`_bypassCap` when a cine
   shot's framing was live, so turns can't open stuck at beat-2 close-up
   magnification. If you add a new activation pan, do the same.
6. **`_unitElevZ` now derives the shot focal from `unitElevationZ`** (roof
   walkers, interior floors, flyer visual hover) instead of bare
   `getHeightAt` — action shots on a unit standing on a building framed the
   structure's base ("zoomed in on the character's feet").
7. **2D-fallback action shot** (WebGL off/lost) zoom is now capped by
   `_cineZoomForTiles(4.5, tilt)` — the fixed 2.5× base was an extreme
   ground close-up on small viewports.
Also: online replay auto-cam honours an engaged user zoom now.

## 🧠 AI GEN-105 CHAMPION WEIGHTS ADOPTED (2026-07-29) — battle.js, index.html
Token → `20260729j-cors`. The schema-12 `AI_WEIGHT_DEFAULTS` values in battle.js
are now the gen-105 training champion (6144 matches, 8 passes). Unlike gen-100
(WR 49% = noise) this one is a real gain: the 60-match strength-test gauntlet
against the previous defaults returned **40W-20L = 66.7%**, Wilson-95
[54.1%, 77.3%], ~**+120 Elo**, significant at 95%.

Changed (old → new), 11 of 15 keys moved:
`healPotionHpPct` 0.45→0.325 · `killBonusScore` 28.75→**97.188** ·
`comboKillBonus` 27.688→13.688 · `pressRefundValue` 51.032→**96.379** ·
`engageAdvantage` -0.5→-0.45 · `safeEnemyDistWeight` 7.875→5.438 ·
`towerBaseBonus` 18.223→**39.112** · `towerDefendBonus` 40.798→47.899 ·
`hgSeekPriority` 8→4 · `scannerPriority` 19.063→12.032 ·
`nexusCapBonus` 28.938→19.469 · `healAllyThreshold` 0.757→0.8 (pinned at max).
Unchanged: `comboSynergyBonus` 23.953, `statusEffectBonus` 29.85,
`antiOscillationPen` -1.663 — all three went inconclusive in every experiment
across 8 passes and are prune candidates for schema 13.

Shape of the champion: kill-hungry and objective-hungry at once — kill bonus
tripled and press-refund nearly doubled (finish + chain), tower base bonus
doubled, while the *approach* weights all shrank (nexus/scanner/hourglass
seeking down, retreat distance down, heal potion later). It commits.

Notes for the next training run:
- **SCHEMA VERSION STAYS 12** — the key set is identical, so bumping would
  orphan `ai-weights-v12` for no reason. Anyone with locally trained weights
  keeps overriding these defaults; a fresh browser gets gen-105.
- `healAllyThreshold` is pinned at its 0.8 max (adopted "high" 3× and never
  went low) — widen the range or freeze it into ai.js `AI_TUNE`.
- Defaults ARE the baseline side of the strength-test gauntlet, so the next
  run's goalpost is now gen-105, not gen-100. A future 50% result means
  "no gain over a genuinely stronger bot", not "training broken".

## 🌌 COSMIC MISC MODELS: planets/clocks/craft in the void + REAL 3D MOON (2026-07-27) — three-renderer.js, three-vfx-effects.js, index.html
Token → `20260727o`. New Meshy `*_texture.glb` props uploaded flat into R2
`/Assets/misc/` (moon, earth, jupiter, saturn, alien planet, star, solar
system, triangle UFO, spaceship, analog + grandfather clock) are wired in:
- **Catalog**: `_MISC_GLB` map in three-renderer.js (one place to fix a
  filename if an upload is renamed). All render unlit via `_hzMiscGLB`
  (MeshBasicMaterial keeping the GLB's embedded texture, fog:false, NOT
  day/night graded — same deliberate choice as the R2 pyramid).
- **New horizon builders**: `_hzModelPlanet` (earth/jupiter/saturn/alien +
  tinted aura), `_hzModelStar` (glow-core corona), `_hzModelSolarSystem`
  (rare wide orrery), `_hzModelCraft` (UFO w/ green underglow, or
  spaceship), `_hzModelClock` (analog/grandfather, gold aura — Dali beat).
  Added to the default cosmic roster (~25% of slots) and theme rosters:
  space/orbs/crystals get planets+craft, divine/dark get clocks.
- **REAL 3D MOON**: the dome shader's painted moon disc now yields to the
  actual moon GLB (`_initSkyMoon`/`_updateSkyMoon`), camera-anchored 12.5k
  units along the dome's exact moon direction (incl. its slow z wobble) so
  it sits inside the shader's kept glow halo. Day dims it, blood moon
  swells (+58%) and reddens it, lunar eclipse reddens it — matching the old
  disc beats via `uMoonMesh` uniform (0 → shader disc returns, so a failed
  GLB load degrades gracefully). Kill-switch:
  `window.EW_DISABLE_SKY_MOON_3D = true`.
- **Meteor spell**: `_spawnMeteorSphere3D` uses a clone of the cached moon
  GLB as the falling body (the sky moon warms that cache every battle);
  procedural icosahedron stays as the fallback. New exported hook
  `ThreeRenderer.getMiscModelClone(key, targetHeight, align)` returns
  null-until-cached (and warms the cache) for any effect wanting a misc
  prop. `_cleanup3D` in three-vfx-effects.js now traverses groups and
  skips `_ew_shared` geometry so cached GLB geometry survives disposal.
- Guest parity: all of this is renderer-local cosmetics driven by already-
  synced state (mapEnv/skyEvent), so online needs no relays.

## 🕊 FLIGHT & VERTICAL MOVEMENT OVERHAUL (2026-07-27) — map.js, battle.js, data.js, ai.js, hud.js, three-renderer.js
Token → `20260727i`. Five coordinated rule changes — flyers track terrain, climbing
costs move, roofed rooms ban hovering, altitude cap 8→4, tile cap 1-ground+1-air:
- **Flyers hold CLEARANCE, not absolute z** (the "flyer stuck 8 tiles up over
  the lowlands after leaving a plateau" bug). `getFlightZChoices(x,y,prefZ,span,
  limit,prefClr)` (map.js) now ranks candidates by |clearance − prefClr| (floor-
  relative, per air pocket), tie-broken toward the current absolute z (a flyer
  above a bridge stays above it), then LOWER z. `FLY_STEP_ALT_SPAN = 2` is now a
  per-step CLEARANCE-change band — swooping down a cliff at constant hover
  height is a clearance change of 0 and happens in one step. All airborne
  callers (getMoveTiles, findMovePath incl. destZ derivation, finishMoveAt
  fallback, per-column overlay dedupe) pass the flyer's current clearance.
  When nothing fits the band the function falls back to nearest-legal
  clearance so an over-cap flyer settles down instead of getting stranded.
- **Climbing costs movement — 3D Chebyshev step cost** in getMoveTiles +
  findMovePath (+ ai.js findWaypoint parity): `max(terrainCost, levelsRisen)`.
  1-level slopes cost exactly what they did before; a stair flight to the next
  storey pays its full rise (no more ground-floor→roof in one cheap move), and
  a flyer with move 5 can crest a 5-tall tower while a 6-tall one is a real
  barrier (matches combatDist's max(dxy,vz) philosophy). Descents free (walkers
  still eat fall damage). Jump stat stays the per-step STEEPNESS gate; stairs
  still waive the gate but no longer the cost. AI inherits via getMoveTiles.
- **No hovering in roofed rooms**: getFlightZChoices rejects airborne z in a
  pocket whose ceiling is a thin `roof` slab AND is room-height
  (ceil−floor ≤ minClearance+2). Tall slab-roofed halls (atriums) and tight
  pockets under SOLID ceilings (bridge decks) still admit flight. Grounded
  flyers walk/stair through buildings like anyone. `_pocketCeilingIsRoof`
  helper. Also fixed: `airBodyFreeAt` now treats roofWalkable 2×2 OBJECT
  prisms as solid (they have no voxels — `oSpr._gameHeight` only), so flyers
  can no longer hover INSIDE a building_N's solid volume.
- **`maxAltitudeAboveGround` 8 → 4** (data.js) — readability + any range-4
  attack reaches a max-altitude flyer (3D range is Chebyshev).
- **TILE CAP: one grounded + ONE airborne unit per tile, per AIR POCKET**
  (`airborneOccupantInPocket(x,y,z,exclude)` in map.js, boss-footprint aware).
  Multi-floor columns still hold a pair per storey pocket; under-bridge +
  over-deck coexist (different pockets). Enforced in getMoveTiles/findMovePath
  (routing through allied airborne still allowed, stopping isn't),
  `_resolveTakeoffZ` (takeoff denied under a hovering unit — move out first),
  and finishMoveAt's `_fmLegal` fast path. enforceUnitSeparation's exact-z
  sweep stays as last-resort defense in depth.
- **Airborne vertical lanes**: altitude gain checks `columnLaneClear` above the
  TAKEOFF column, altitude shed checks the LANDING column (walker jump-rule
  shape) — no rising through a deck overhead, no dropping into covered pockets;
  cliff faces taller than the body still climbable (rise happens over open air).
- **Pocket-floor consistency fixes**: `forceGroundUnit` lands on
  `getFloorBelowZ` (a flyer slammed under a bridge no longer teleports UP onto
  the deck); battle.js `unitElevationZ` + three-renderer `_flyVisualY` callers
  (unitSurfaceY, walk-tween interp/terminal) use new `_flyGroundZ` → hover sink
  correct under cover; hud.js LAND/TAKE OFF row keys on `isUnitAirborne`.
- **Preserved intact**: high-ground damage/range bonuses, fall damage,
  skydrop/skyThrow/skySlam (2D-Manhattan, no LOS), land-to-channel, grounded-
  only terrain effects, forced grounding (wounded <25%, groundsFlyers spells,
  super gravity), MD/Clash flight bans, Enter Building lift, takeoff fan-out
  preview. Online untouched: all changes are host-side engine state; guest
  mirrors `unit.z` via state-sync and walk-anim relays carry path z verbatim.

## 🔁 REMATCH / MATCH CARRYOVER FIX (2026-07-27) — battle.js, map.js, index.html
Token → `20260727d-rematch`. "Find Next Match" was unplayable without a refresh:
- **Root cause of the "units level to 100 + re-pick secondary job" spam**: unit
  ASSEMBLY (`setUnitLevel` → `applyLevelUpRewards` 2..100, and the
  `applySecondaryJob`/`aiPickSecondaryJob` calls in map.js
  `makeUnitsFromBuilds`) keyed its banners/logs/sfx and
  `_pendingSecondaryJobPick` on `state.phase === 'battle'`. From a menu boot
  the phase is 'setup' (silent); from the result overlay the previous match's
  phase is STILL 'battle', so every rebuild replayed 99 level-ups per unit and
  re-armed the Lv.15 secondary-job picker. Fix: `unit._buildLeveling` flag —
  set by `setUnitLevel` (save/restore) and around makeUnitsFromBuilds'
  leveling block (deleted after) — makes `_inBattle` false in
  `applyLevelUpRewards`/`applySecondaryJob`. Also `_pendingSecondaryJobPick`
  now only arms when the unit has NO `_secondaryJob` yet (real progression
  level-ups keep prompting).
- **continueToNextMatch now resets everything startMatch does**: startTime,
  flags/roamingNexus (re-placed after the new board, same as startMatch),
  skyEvent/activeWeather/announcementQueue, zodiac reroll, matchClock
  (roundLimit carried over, timestamps fresh) + `_startMatchClockInterval()`
  (finalizeMatch had stopped it — the round-limit clock was DEAD in every
  rematch), shotClock, `clearUndoStack()`.
- **Map reroll on rematch** (`_rerollMapForNextMatch`, battle.js above
  continueToNextMatch): simulates re-queuing — random different map from
  `EW_MAP_META` within the current class (full↔full, Δ↔Δ, Arena-Δ↔Arena-Δ).
  Gated OFF for online, campaign/MD, aitrain/balance/strength, devAutoSim,
  Clash, `_custom_editor`/`_custom_community`/`prebuilt_custommap`, legacy
  size modes. Snapshots party arrays + CONFIG.teamSize/gauntletDeploy around
  `applyGameMode` (which resizes them to the map's default) and re-pads
  SPAWNS like `_msConfirm`. Logs "🗺️ Matchmaking found a new arena: X!"
  AFTER prepareBattleState (which wipes the log).
- **Map editor residue**: `_meEnterDioramaEditor` now wipes battle-only state
  (units, hourglasses, hiddenItems, bombs/traps/wards/turrets/mirrors/
  warpRunes/pixieDust/seeds/trees/_deployedObjects/_delayedSpells, weather,
  skyEvent, flags, winner, selection) — a finished match's units/pickups no
  longer render on the authored board or ride into Play Test.

## 🎱 COLLISION PHYSICS: wall bounce + bowling-pin knockback (2026-07-26) — battle.js, data.js, hud.js, online.js, three-renderer.js, index.html
Token → `20260726z`. Every push/pull/hurl now funnels through ONE walker,
`resolveForcedSlide(target, dx, dy, dist, opts)` (battle.js, right after
`_tryCrashThrough`; exported on `GAME`). Per step, in order: thin edge wall on
the CROSSING (`wallBlocksStep` — this kills the MD "shoved through masonry then
'slipped back inside the ruins'" bug; `_mdRescueStranded` is now a last-resort
net) → unit = 🎳 bowling pin → hole terrain (chasm/void/…) = stop, no slam →
airborne fly-over → impassable terrain / voxel lip > MAX_CLIMB_HEIGHT /
turret/tower = wall face. Walls try `_tryCrashThrough` first (weight vs
hardness, unchanged; NEW `_tryBreachThinWall` snaps a breakable edge-wall
panel off, bumping `state._wallVersion`); unbreakable = SLAM: damage
`COLLISION_CONFIG` (data.js: 16+7/tile of unspent momentum), then the body
REBOUNDS with momentum conserved, axis-aware reflection (diagonals bank like
an 8-ball; `maxBounces: 2`). Unit hits crash BOTH bodies (12+6/tile) and
transfer the unspent momentum weight-scaled (`getUnitPushDistance`) to the
pin, which slides on recursively (`maxChain: 3`); a colossal pin is a cushion
(striker rebounds). Mystery Dungeon floors NEVER breach — always bounce.
- Converted sites: `kind==='displacement'` (kineticHurl & co — arcThrow only
  arcs on a CLEAN flight now, any impact uses the ground path so the bump
  reads; also honors `pushDistance` fallback, fixing Body Check/Horn Toss),
  cross push + linePush (`_applyAoeDamage`/`_applyLineDamage`), `kind==='pull'`
  (+grapple — both now weight/Clash-gated via getUnitPushDistance; reel-in
  stops cleanly at the caster via `opts.stopBefore`). Single-tile shoves
  (magnet mine, erupt, dash push-aside, siren) intentionally untouched.
- Slam waypoints include fractional "bump" overshoot steps (`{bump:1}`);
  `animateDisplacementPath` passes the full path to the 3D tween
  (`ThreeAnim.displace` `opts.path` → polyline, constant speed) and the 2D
  ghost already walks waypoints. Impact beat = `playCollisionImpactFx(x,y,
  'wall'|'unit')` (shake + sfx + hit02 spark + tile text), scheduled at the
  step-accurate `delayMs`.
- ONLINE (RULE #2): displacement anims were NEVER relayed (guests saw
  teleports). New relays: `displace-anim` (host wraps animateDisplacementPath
  + animateDisplacement; guest replays with the walk-anim save/restore dance,
  fog-gated "any point visible") and `collision-fx` (guest replays muted:
  sfx + floating text already ride their own relays). Also `_deserializeInto`
  now replaces `edgeWalls`/`burningTiles` WHOLESALE — the key-merge never
  deleted host-deleted entries, so guests kept phantom walls/fires.
- Previews: battle.js `_predictSpellApproachShove` + hud.js
  `_predictTargetShove` now call `resolveForcedSlide({simulate:true})` (pure,
  no mutation — validated) so the hologram sits on the TRUE post-bounce tile
  and finally respects weight. ui.js `_renderDisplacementArrows` still draws
  the naive pre-bounce lane (known cosmetic gap).
- Sim harness (13 scenarios, 34 asserts, all green): immediate-slam rebound,
  mid-path slam, diagonal bank, 1-wide pocket termination, pin transfer,
  colossal cushion, pull stop-before, simulate purity, chasm no-slam, thin
  wall block, cliff lip, chain cap, feather +1 transfer.

## PSYCHEDELIC / COSMIC SPELL DROP (2026-07-26) — data.js, battle.js, three-vfx-effects.js, index.html
Token → `20260726y-psy`. Nine new spells with bespoke PS1-JRPG set-pieces, all
composed from the existing signature kit (orb/charge-spiral/dash-wave/snow/
kaleidoscope/wireframe/grade). Catalogue lives in three-vfx-effects.js above
`_sigEgoDeath3D`; every composer is exported on `ThreeVFXEffects` (`sigEgoDeath3D`
etc.) for the Spell Lab.

### The spells (data.js)
- **Ego Death** (`sharedEgoDeath`, mind ULTIMATE — shaman + machine elves):
  200 dmg single-target + Stun, 2 AP, CD 2. The trip grade at FULL tilt
  (trip 1.0, hueRate 0.9), extra-long imploding-orb telegraph (1.08s), then
  white shell + spectrum burst + kaleidoscope. Bolt = `_bolt_egodeath`
  (boltGeometry).
- **Time Rewind** (`raceTimeRewind`, glitch, anomaly): NEW MECHANIC
  `echoLastDealt: true` — damage equals the target's last landed hit
  (tracked as `unit._lastHitDealt` in applyDamageToUnit, DoT excluded,
  capped 500, falls back to base 80 if they haven't hit anything). VFX: clock
  circle spinning BACKWARD (negative spin), reverse-emitter streaks seeking
  in with negative spiralDeg, scrub-stutter spellGradeKicks, hueRate -0.3.
- **Merkaba** (`raceMerkaba`, seraphim, divine ULTIMATE): 3×3 AOE 160. Two
  wireframe tetrahedra (one flipped = star tetrahedron) counter-rotate over
  the target with THREE orbit rings of motes (engine `orbit` physics), then
  collapse → orb burst + light pillar. Fires from the aoe intent.
- **Absolute Zero** (ice queen — EXISTING id `raceAbsoluteZero`, upgraded):
  now element ice, Freezes 2 turns (was Stun), CD 2. Show: whiteout + swirling
  snow vortex + ice cage whose spin DECAYS TO A DEAD STOP (time freezes at
  0 K) before shattering. Old `_BOLT_WIRING` entry removed → `_bolt_abszero`
  with boltGeometry.
- **Sonic Boomerang** (`raceSonicBoomerang`, siren, line): NEW MECHANIC
  `boomerang: true` on line kind — battle.js runs `_applyLineDamage` a second
  time ~560ms after the first (everyone in the line hit TWICE). VFX rides the
  beam intent: `beamBoomerang` def flag → `_sigSonicBoomerang3D` (dash-waves
  out AND back, rings popping per tile both directions, no laser cylinder).
- **Black Hole** (`sharedBlackHole`, cosmic wraith + voidweaver): 5×5 aoePull
  120 + Slow, grounds flyers, CD 2. True BLACK sphere (non-additive
  MeshBasicMaterial — the one thing on the board emitting nothing) + photon
  torus + two counter-tilted accretion RingGeometry discs + spaghettified
  infall streaks (seek spiralDeg 340 + stretchVel), then collapse → one
  escaping flash. Heavy warp grade.
- **Nebula** (`sharedNebula`, cosmic wraith + superhero, ULTIMATE): 5×5 aoe
  160 + Burn, 2 AP, CD 2 — a SUPERNOVA. `_sigSupernova3D`: star ignites and
  swells (charge spirals feed it), collapses for one held breath, then
  detonates — blinding shell, stacked shock rings, light pillar, starfire
  across the blast, and the violet/blue/pink remnant dust that hangs after
  IS the nebula. (Reworked same-day from a concealment zone — owner wanted
  the star explosion, not a smoke screen.)
- **Lava Lamp** (`raceLavaLamp`, barbarella, zone): 3×3, 3 rounds, Poison +
  Slow. The lit blood-glob pool RECOLOURED (`globColor` neon palette),
  negative gravity risers + delayed sinker wave + tinted haze. Far out.
- **Calcify** (`raceCalcify`, gargoyle, debuff): INT -3 stages, nothing else —
  THE intelligence debuff, pure (owner explicitly wanted one debuff, not a
  pile). Grey shell implosion + stone dust + granite grade. VFX fired from a
  battle.js debuff-branch hook (`sigCalcify3D`), same pattern as the
  spiral-beam debuffs.

### Mechanics plumbing (battle.js)
- `applyDamageToUnit`: records `sourceUnit._lastHitDealt` per enemy hit
  (non-DoT) — Time Rewind fuel, syncs to guests via unit serialization.
- `_applyDamageSpellHit`: `spell.echoLastDealt` swaps in the echo damage when
  it beats the base roll (log line announces the replay).
- line kind: `spell.boomerang` schedules the second pass + extends
  completionDelay; return log only when someone is still standing.
- debuff branch: raceCalcify hook next to the spiral-beam hook.

### Online parity (RULE #2)
Zero new plumbing: everything rides bolt/impact/aoe/aura/beam intents through
`VFX3D.fire` (already relayed host→guest), and the two mechanics run
host-side with results carried by state-sync.

### Verification
`node --check` on data.js / battle.js / three-vfx-effects.js. NOT playtested
in-browser (RULE #1c). Staging weights via SPELL_STAGE_MAP (3 new ultimates:
Ego Death, Merkaba, Absolute Zero, Black Hole ride the world-drop spotlight).

## SPELL LIBRARY DEV TOOL + SPELL LAB (2026-07-26) — data.js, ui.js, battle.js, map.js, three-vfx-effects.js, styles-hud.css, index.html
Token `20260726h-pb3d` → `20260726i-slb`. Owner request: a Codex-style dev tool
(Settings → Developer → **Open Spell Library**) to browse/edit/add/delete/rename
every spell + ability, reassign job learnsets & race movepools, preview the full
cast animation in a sandbox, and **export the edits as JSON for Claude to make
permanent in data.js**. Everything is menu-side/local — no online surface.

### 1. EWSpellMods — the diff/patch layer (data.js, very end of file)
`window.EWSpellMods` (after the `Object.assign(window,…)` export block). Edits
live in localStorage **`ew_spell_mods_v1`** as a sparse diff doc and are applied
at the END of data.js — after `_applySimTurnDefaults` / `_applyManaCostFormula` /
`_applyBaselineCooldowns` and before any other script reads the tables — so a
stored edit behaves exactly as if authored in data.js. Doc shape:
```js
{ version:1, enabled:true,
  modified:{ id:{field:value,…} },     // value null = DELETE the field
  added:{ id:{…def, _home:{lib:true}|{race:'ghost'}} },
  deleted:[id,…],
  learnsets:{ job:[ids] },             // full replacement arrays
  raceAbilities:{ race:[ids] },        // full replacement arrays
  notes:'' }
```
Parity rules per touched spell (mirrors the real load passes): explicit `cost`
edit ⇒ editor also writes `manaCostOverride` (pins it); power-field edit without
cost ⇒ `cost = computeSpellManaCost()` re-derives; `kind` edit ⇒ sim* fields
restamped from `SIM_DEFAULTS`. `apply()` is **idempotent** (pristine-restore →
re-apply) so the editor re-applies live after every save; `enabled:false`
restores vanilla tables without losing the doc. Key internals: `capturePristine`
stashes live object REFS for exact array restore + `defClones` (deep copies) for
value diffs — **pristineDef(id) returns the clone; never diff against live
objects, they mutate**. Field mods apply to EVERY ref carrying that id (the two
duplicate-id literals `raceAbsolution`/`raceBoulderHurl` both get patched;
`SHARED_*` abilities are one shared object — one edit hits every race, correct).
API: `doc/load/save/apply/reset/counts/summary/export/import/pristineDef/
pristineState`. Boot is try/caught — a corrupt doc logs and runs vanilla.

### 2. The screen (ui.js, after `_shopBack`; markup `#spellLibraryPage` in index.html)
Same innerHTML-screen pattern as the codex. Nav: `map.js _goToSpellLibrary()` /
`_spellLibraryBack()` (back returns to Settings). Launcher button + pending-edit
badge: map.js `_renderMainMenuSettings()` Developer group. All handlers are
`window._slb*` globals; CSS `.slb-*` appended to styles-hud.css (codex full-bleed
rules extended to `#spellLibraryPage`).
- **SPELLS tab**: search + filters (source/type/kind/spellType/element/job/race)
  + sort; list rail with modified ●/NEW/DEL flags; editor pane = assignments
  (job/race chips with +/✕ → writes learnsets/raceAbilities), typed field grid
  (number/bool/enum/JSON/long-text inputs; modified fields show ● + original
  value with per-field revert), "+ add field…" picker fed by `_SLB_FIELD_HELP`
  (~110 fields with hover help), and a RAW JSON editor (diffs vs pristine on
  Apply — the true "edit everything" path). Actions: ▶ LAB, ⧉ DUPLICATE (new id
  — **id rename is deliberately not offered**; ids are load-bearing in saves/
  VFX/online — rename the `name` field freely instead, it warns on collisions
  since casts resolve by name), ↺ REVERT, ✕ DELETE (tombstoned, restorable).
- **MOVEPOOLS tab**: jobs (learn ORDER = unlock level via
  `getSpellUnlockLevel`) and races; ↑/↓/✕ per row + datalist add; per-key REVERT.
  Writing the pristine order back auto-drops the override.
- **QoL pass 2026-07-26**: every job/race list (filters, assign rows, movepool
  rail, Lab caster/dummy) is ALPHABETICAL (`_slbJobs`/`_slbRaces` sort); assign
  rows + Lab caster/dummy are datalist SEARCH inputs (case-insensitive resolve,
  unknowns rejected with a toast). `dmg`/`heal`/`healAmt` rows carry tier preset
  buttons (house scale: WEAK 80 · MEDIUM 120 · HEAVY 160 · SEVERE 210, heals
  60/100/150); `statusEffects`/`allyStatusEffects`/`teamStatusEffects` render a
  chip editor (status picker from STATUS_DEFS + duration + bonusDamage rider +
  ✕) instead of raw JSON — all writes still round-trip `_slbSetField` as JSON so
  diff/revert/reprice work. `dmg`, `statusEffects` and `selfDamagePct` rows are
  ALWAYS visible (blank when unset). RECOIL: `selfDamagePct`/`recoilPct` are now
  a real engine mechanic (battle.js doSpell completion: caster pays that
  fraction of max HP after cast, clamped never-lethal at 1 HP; runs after the
  press collector so self-damage can't feed a press turn) with 10/20/33% preset
  buttons; both fields also discount the mana formula.
- **Footer**: EDITS APPLIED/OFF master toggle, ⇩ EXPORT (downloads
  `entropy-wars-spell-mods-<date>.json` + clipboard), ⧉ COPY SUMMARY (human
  changelog lines), ⇪ IMPORT (file), ⟲ DISCARD ALL, ▶ OPEN SPELL LAB.

### 3. How Claude applies an export (the whole point)
The JSON's `instructions`/`summary`/`baseline` fields are self-describing:
- `summary` = human lines (`MODIFY fire1: dmg 120 → 200, …`) — read this first.
- `modified` → edit those fields on the matching entries in data.js
  (`SPELL_LIBRARY` ~3801-5538 / `RACE_ABILITIES` ~5867-7954). `null` = remove
  the field. If `manaCostOverride` is present, author BOTH `cost` and
  `manaCostOverride` (that's how the game pins formula-derived costs).
- `added` → new entries: `_home.lib` ⇒ append to SPELL_LIBRARY (needs
  school/classRestriction/tier/equipCost for full parity); `_home.race` ⇒
  append to that race's RACE_ABILITIES array (no school/tier needed). Strip
  `_home` itself.
- `deleted` → remove the def + every learnset/movepool occurrence.
- `learnsets`/`raceAbilities` → replace those arrays wholesale
  (`CLASS_SPELL_LEARN_ORDER` ~12481; race arrays by id → def, order preserved).
- `baseline` holds pre-edit values — if data.js has drifted since the export,
  flag conflicts instead of blind-applying. After shipping the changes, tell
  the owner to **⟲ DISCARD ALL EDITS** (or toggle OFF) so localStorage doesn't
  double-apply on top of the now-authored values.
- **2026-07-26 export is BAKED** (8 modifies — Take Aim / Shadow Crush /
  Water Pulse / Web Shoot / Raise Frequency / Great Flood / Heat Death→15MP
  aoe nuke / Synthetic Punch; 28 deletions incl. warpRune, snareTrap,
  frostMine, mark1, sharedMaelstrom, sharedCallLightning; 11 movepool
  rewires). Cross-race borrows (Riptide/Flood on all water races, king kong's
  Boulder Hurl + groundSlam, vampire's Bite, etc.) live in the
  `Baked movepool shares` block right after the RACE_ABILITY_BY_ID loop in
  data.js — add future by-id shares there, not by duplicating literals.

### 4. SPELL LAB — real-engine sandbox (ui.js `_slbLab*`, battle.js hooks)
Boots an actual match: private `GAME_MODES.spelllab` + `MAP_LAYOUT_PRESETS.
spelllab` (8×8 flat grass, 1v1, registered at runtime from ui.js),
`activeMultiplayerMode='tdm'`, BOTH controllers `CTRL.LOCAL` (AI can never run),
fog off, `EW_DISABLE_INTRO_CINE` on, sticky flags cleared (squadLeaderMode,
isRankedMatch, isCampaign). Caster = P1 (`partyMeta customSpells:[spellId]`),
Dummy = P2 flagged **`_mdNpc`** (the MD hub-scenery flag — permanently filtered
out of `buildBlitzTurnOrder`, renders normally, never acts) + `maxHp ×100`
while IMMORTAL is on. Engine hooks (battle.js):
- `maybeAdvanceTurn` intercept right after `_mdLockIntercept`: while
  `state._spellLabMode`, calls `window._spellLabTick()` and returns — rounds
  NEVER end, end-of-round upkeep never runs (statuses on the dummy don't tick —
  use ♻ CLEANSE).
- `checkWin`/`checkWinConditionOnly` return early — nothing can end the match.
- `_spellLabTick` (ui.js, also on a 1.2s interval): refills caster AP
  (`UNIT_MAX_AP`+bonus)/MP/HP, clears `_spellCooldowns` + `_spellsUsedThisTurn`,
  keeps `_blitzActiveUnitId` on the caster, re-stamps dummy `_mdNpc`, tops up
  dummy HP.
- ✦ CAST re-clones the CURRENT (post-edit) def from `SPELL_BY_ID` into
  `caster.spells`, auto-walks the caster into range (teleport-step vs
  `GAME.getSpellRangeTiles`, the same gate doSpell uses), sets
  `state.selectedTool = name` (doSpell resolves BY NAME) and calls
  `GAME.doSpell(caster, tx, ty, tz)` — full real pipeline: cast anim slot,
  windup/burst/finish staging, travel VFX, impact geometry, action camera,
  damage numbers. The normal battle HUD also works — the panel is additive.
- Panel (`.slb-lab`, fixed top-right): spell/caster-race★3D/caster-job/dummy-race
  /distance selects (caster/dummy/distance need ⟳ RESTART STAGE), ✦ CAST,
  ⟳ AUTO repeat, TARGET DUMMY/GROUND, IMMORTAL, ♻ CLEANSE, ACTION CAM/CAMERA/
  STAGING/GRADE/HUD toggles, and LIVE VFX FIELDS (element/projectile/archetype/
  weight/travel/dmg) that write into the SAME mod doc → they export with
  everything else. `vfxArchetype`/`vfxWeight` were already read by the staging
  system (`stageInfo`) but set by zero spells — they're now the primary VFX
  tuning surface; `three-vfx-effects.js clearStageInfoCache(id)` (new export)
  is called after edits so the memoized staging resolution refreshes.
  `_animOverride:{travel}` overrides `resolveTravel`; `projectileOverride`
  swaps the projectile sprite; `element` re-themes colors.
- EXIT (✕) → `backToMainMenu()` → returns to the Spell Library screen.

### 5. Gotchas for future sessions
- `unit.spells` are DETACHED CLONES made at unit creation — editing tables
  mid-match doesn't touch spawned units (the Lab re-clones per cast on purpose;
  normal matches pick up edits on the next match start).
- The mana formula OVERWRITES authored `cost` at load unless `manaCostOverride`
  exists — never hand-edit cost in data.js without deciding pin vs derive.
- `state.selectedTool` cast resolution is BY NAME → duplicate names collide
  (the editor toasts a warning).
- Sim-mode fields (`simTargeting/simPhase/simFallback`) + `_race`/
  `_isRaceAbility` are load-stamped — exports may carry them inside `added`
  defs harmlessly, but don't author them into data.js.
- Node smoke harnesses for the layer live in the session scratchpad
  (test_mods.js / test_slb_ui.js) — pattern: load data.js in a `vm` sandbox
  with fake window/localStorage, bridge `const` tables via
  `window.__T = {SPELL_BY_ID,…}` (top-level consts are NOT window props).

## 3D CHARACTER VIEWER + PARTY FORGE (2026-07-26) — three-renderer.js, party-builder.js, ui.js, map.js, index.html, styles-hud.css, styles-base.css
Token `20260726f-blackui` → `20260726g-pb3d`. Owner request: live 3D models in
the Codex + Party Builder (character-creator orbit/zoom), battle-parity spell
blades, visual-weight hierarchy pass, and a standalone Pokémon-Showdown-style
team builder. All menu-side/local — no online relay surface touched.

### 1. window.EWCharViewer — shared interactive character viewer (three-renderer.js)
Inside the ThreeRenderer IIFE (also exported as `ThreeRenderer.charViewer`).
ONE lazy WebGL context (singleton), remounted between hosts:
- `supports(race, gender)` → bool (reads RACE_MODELS_3D directly, so werewolf
  always shows the BEAST, not the day form).
- `mount(hostEl, race, gender, {accent})` — appends the canvas into hostEl
  (must be position:relative), loads the def's GLB through the SAME
  `_unitGlbCache` as the board (codex browsing pre-warms match preload),
  clones via SkeletonUtils, scales to `def.heightRatio` (TRUE relative scale:
  fairy small, giant looms), bakes the retargeted library idle via
  `_animLibBakeForModel` (per-character Meshy idle clip = fallback), and spins
  a rAF loop that self-sleeps when the host leaves the DOM.
- Interactions: drag = model yaw + camera pitch (polar clamp 0.08–1.25),
  wheel = zoom 0.55–2.8 (listener passive:false), double-click = reset view.
  NO auto-spin (owner call 2026-07-26b: yaw belongs to the player's drag
  alone — do not reintroduce a turntable). The floor sigil's slow ambient
  rotation stays; only the MODEL is still.
- Scenery: hemi+key+violet-rim lights, soft shadow blob, additive esoteric
  summoning-circle floor decal (canvas texture; `opts.accent` tints it — the
  faction color is passed in).
- Host classes (exactly ONE via `_cvHostState`): `.ew-cv-loading` while the
  GLB downloads — the 2D sprite is HIDDEN and a gold summoning ring +
  pulsing 'MANIFESTING' label spin instead (owner 2026-07-26b: the
  sprite→model pop felt clunky; the sprite now only ever shows on
  `.ew-cv-fail` or for sprite-only vessels). `.ew-cv-ready` when the model
  is live (canvas crossfades in — generic rules in styles-hud.css
  `canvas[data-ew-charviewer]` + the ring/label CSS right below them).
  Cached GLBs resolve synchronously, so the ring never flashes on
  re-visits. `unmount()` stops the loop — called on codex/shop/teambuilder
  back-navigation and React unmounts. Wrap→inner nesting preserves
  `def.yawOffset` under the drag yaw. NEVER dispose the clone's
  materials/geometry (shared with the cached base GLB).

### 2. Codex + Shop dossiers stage the live model (ui.js, styles-hud.css)
`_codexHeroHtml` emits `.cdx-hero-viewer[data-cv-race/gender/accent]` (data
carrier) when the race is 3D-ready and not locked; `_ewMountDossierViewer()`
(rAF) mounts the viewer on the PARENT `.cdx-hero-stage` — called after every
codex/shop innerHTML pass (`_renderCodex`, `_codexSelect`, `_renderShop`,
`_shopSelect`, confirm/cancel/buy re-renders). Locked files keep the blacked
sprite. `.cdx-hero` grew to clamp(240px,40vh,430px) (the subject IS the page).
Gender = male model when both exist, else whichever gender has one.

### 3. Party Builder hero = HeroViewer3D (party-builder.js)
React component (`.pb-hero3d` host, `.pb-hero3d-fallback` sprite under it,
hover hint chip). Mounts/moves the singleton on race/gender change; cleanup on
unmount. The big 2D hero sprite is gone wherever a model exists.

### 4. Battle-parity spell blades (party-builder.js `.pbx-blade`)
The old skewed clip-path blades (retired in battle with the drum) are REPLACED
with the current Horologe command-row look: straight rows, category tint edge
to edge (`--bc-hi/--bc-lo` gradient wash over near-black), 3px colored left
edge, glowing category glyph, Cormorant SC 16px names, PS1 outline type badge
(IBM Plex Mono, matches hud.js `typeBadgeStyle`), PW/MP chips, GOLD DIAMOND
slot-cost pips (`.pbx-cpip`, the battle's AP pip language), yellow ▶ bob
cursor on hover, spectrum shimmer hairline on equipped pool rows, armed-green
equipped rack rows (the battle's ✓-pend look). PB_CAT synced to hud.js
_HRLG_CAT (#ff5f5f/#58d858/#5cb2ff/#a06bff/#f0d060) — KEEP THESE IN SYNC.
Two-line layout: row1 name+type badge (+gold RACE chip for race abilities),
row2 desc+chips. Rack SLOT_H is 44 now.

### 5. Visual-weight pass (party-builder.js)
Primary: 3D hero + name (clamp 24–40px Cinzel) and the ONE big green CTA
(SEAL YOUR FATE / START MATCH / SAVE TEAM — fontSize 18, padding 12/34).
Secondary: party rail, roster, abilities, ★SAVE/↑LOAD (LOAD shows saved-team
count). Tertiary: dice tools shrunk + dimmed ('🎲 ONE'/'🎲 ALL'/'RESET' with
tooltips), CONFIRM now says which numeral it locks. Tabs renamed ASSESSMENT /
DOSSIER.

### 6. Standalone Party Forge (main menu → Party Builder)
- index.html: `.mm-btn-teambuilder` main-menu button (after Play) →
  `window._goToTeamBuilder()` (map.js) → `#teamBuilderPage` title-page with
  `#teamBuilderBody`; hover color in styles-base.css.
- party-builder.js: `_pbStandaloneMode` module flag; `_mountReactTeamBuilder`
  /`_unmountReactTeamBuilder` render the SAME PartyBuilder component into the
  page. Standalone opens on the TEAM ARCHIVE locker (opaque layer, zIndex 60):
  saved-team cards (portrait minis, mode/date, ⚒ FORGE / COPY / DEL) + big
  NEW TEAM card. Forging: footer becomes ← TEAMS · team-name input · 💾 SAVE
  TEAM (no CONFIRM/SEAL/online locks). `saveTeamAs(existingId, name)` updates
  a preset IN PLACE (id/createdAt kept) or pushes new; `captureTeamSlots()`
  is the shared snapshot; `loadTeamPreset` reads CONFIG.teamSize FRESH
  (standalone sets it to the preset's slot count, 1–8, before loading; NEW
  TEAM = 4 + `defaultAllTeams()` — battle.js top-level global). Teams live in
  profile `teamPresets` (MAX_TEAM_PRESETS 20) — the SAME list the pre-match
  ↑ LOAD serves, so archived squads flow into every normal match. Queueing is
  NOT gated on presets (owner deferred that decision).

## ABILITY TARGET DRUM = QUICK-MENU MIRROR: MOVE→CAST rows (2026-07-25) — battle.js, hud.js
Token `20260725o` → `20260725p`. Recurring desync, root-caused: the spell
target drum was built ONLY from `_getSpellValidTargets` (castable from where
the caster STANDS), while the enemy/ally quick menus and board clicks offer
MOVE→CAST via `findSpellApproachTile`. So the ability row lit up (its probe
`spellHasReachableTarget` IS move-then-cast aware) but the drum you landed in
said "No targets in range". Any future targeting change must feed BOTH paths
or this regresses again. Fix:
- **battle.js `_getSpellApproachTargets(unit, spell, haveSet)`** (right after
  `_getSpellValidTargets`): units NOT castable now but reachable via the
  engine's own `findSpellApproachTile` (walk/jump/takeoff/land/raise). Mirrors
  the drum's filters (team, tileTargeted team, `spellTargetUsableOn`, fog
  vision, dead-target revive/raiseDead rules, taunt collapse incl. a
  castable-now challenger via `haveSet`) and the quick menu's affordability
  gate (silence/tier/`canAffordSpell`/MP, and `ap - approach.moveCost >=
  spellApCost`). Returns `{x,y,dist,unit,_approach}`.
- **battle.js `setTool`**: both the unit-target branch and the free-aim
  ('spells') branch concat approach targets into `_spellCycleTargets`, so
  cycling + the pre-armed first pick match the drum. (The lone-self auto-cast
  check now sees the combined list, so it won't insta-fire when approach
  targets exist.)
- **battle.js `selectTargetFromMenu`** (spell confirm): if the confirmed tile
  is NOT in `getSpellRangeTiles` right now, recompute
  `findSpellApproachTile` FRESH (never trust stale menu data) and run
  `_moveThenCast`; else direct `doSpell` as before. Beams/direction casts fall
  through safely (both probes are getSpellRangeTiles-based → null → doSpell).
- **hud.js `_hrlgTargetBlades`** (spell mode): concat
  `_getSpellApproachTargets` after the valid list; approach rows carry
  `note: 'MOVE→CAST'` (same amber chip as ability rows / quick menus) and keep
  portraits + damage/heal forecasts.
- **hud.js `_listUnits` gate** (free-aim spells view): opens the unit list
  when ONLY approach targets exist (was: bare "click the board" aim panel).
Online-parity: pure UI + reuse of the existing `_moveThenCast` executor (the
same one board clicks / quick menus already run), so no new relay surface.

## MYSTERY DUNGEON VERTICAL SLICE: PMD-ification pass (2026-07-25) — battle.js, state.js, hud.js, ui.js, map.js, index.html
Token `20260725n` → `20260725o`. Owner request: make MD floors play like Pokémon
Mystery Dungeon. Everything below is gated on `_mdLockstepActive()` (or
`_isDungeonMode()` + floor) — hub, PvP, dev sims untouched.

### 1. END-OF-ROUND SEQUENCE IS GONE from floors — per-step upkeep (battle.js)
`_mdEndTick` no longer hands off to `maybeAdvanceTurn` every 4 beats. Instead
EVERY beat runs `_mdBeatUpkeep()` inline: `state.round++` (so ONE BEAT = ONE
ROUND — cooldowns, status durations, zone lifetimes and delayed-spell fuses
all pace per STEP now), then each unit's DoT `onRoundEnd` (burn/poison/
drowning/regen) fires with full floating text but ZERO camera work, then
`_tickAllStatusDurations()`. Zones/seeds/totems + turret volleys + the stock
HP/MP regen trickle (every `MD_REGEN_EVERY_STEPS`=4 beats to keep the old
healing pace) run under `state._mdQuietUpkeep = true`, which `_skipVisuals()`
now reads → all those processors take their synchronous no-camera fast paths.
Delayed spells detonate per step WITH visuals; their camera dive alone is
muted (gate in state.js `processDelayedSpellDetonations`). `_mdRunRoundUpkeep`
deleted; `_mdEorPending` is a permanently-false relic. NOTE: statuses now
expire per step (a 2-round burn = 2 steps, total damage unchanged); buffs are
correspondingly snappy — flag if it feels too short in playtest.

### 2. Ambience is PER FLOOR, frozen (battle.js `_mdRollFloorAmbience`, map.js)
Zodiac: already re-rolled by every floor's startMatch, and nothing rotates it
mid-floor anymore. Day/night: `getCurrentCyclePhase` (map.js) now returns
floor parity on MD floors (odd = day, even = night; hub always day) — it used
to strobe with round parity. Weather/celestial: `_mdRollFloorAmbience` (600ms
after floor load) gives each floor one 35% weather roll (non-instant,
non-homing systems only, `remaining: 999` — startMatch clears it next floor)
and one 18% sky-event roll, each announced with a single combat banner, no
EOR announcer. Runs 900ms after floor load. `spawnWeather`/`checkNewSkyEvent`
were unusable here (round-gated for PvP pacing).

### 3. No AP / no press-turn on floors (battle.js, hud.js)
`applyPressTurn` returns the neutral result immediately under the lockstep —
no refunds, no miss/resist penalties, no "+2 AP!"/"WASTED!" feedback, no press
entropy. HUD: the whole `hrlg-ap` pip row is hidden, and `HorologeBlade`
skips AP cost pips on every blade. AP still exists ENGINE-side (the beat
armer/disarmer uses it) — it's just gone from the player's vocabulary.

### 4. One action per beat, honestly (battle.js, hud.js)
All move-then-act planning is dead on floors: `_spellMoveBudget`,
`_attackMoveBudget` return 0 and `spellHasReachableTarget` returns false
under the lockstep, so Attack/ability blades grey out unless a target is in
range RIGHT NOW (no more "MOVE→ATK"/"MOVE→CAST" notes); the enemy quick
menu's `findMoveIntoRange` (hud.js) returns null likewise.

### 5. Move blade removed (hud.js ActionMenu)
Floors show Attack › Abilities › Combo › Items › Guard (same shape as Clash).
Walking is WASD/arrows or click-to-travel; Guard reads "Hold & brace" (it's
the PMD "pass a turn in place" verb).

### 6. DIAGONAL MOVEMENT on floors (battle.js, ui.js)
`getMoveTiles` + `findMovePath` expand 8 directions when `_mdDiagonalsOn()`
(dungeon floor only) with the PMD no-corner-cut rule: `_mdDiagStepOk` demands
BOTH flanking cardinal tiles be walkable within MAX_CLIMB of the mover's z
(units on flanking tiles do NOT block, matching PMD). `wallStepInfo` already
handles diagonal deltas (L-path check), and `combatDist` already counts all 8
neighbours as range 1, so diagonal melee Just Works. Keyboard: ui.js tracks
physically-held movement keys (`_mdHeldMoveKeys`, capture-phase listeners) —
hold W, tap/hold D → NE steps; opposite keys cancel. Click-travel paths
diagonal automatically via findMovePath.

### 7. Recruitment is an ACCEPT/DECLINE choice (battle.js)
`_mdMaybeOfferRecruit`'s roll now opens `_mdOfferRecruitDialog` — a generic
'confirm' uiDialog ("X wants to join!") with Welcome them / Turn them away.
Accept → `_mdRecruitNow` (party join or, when full, hub-roster send — the
dialog says which before you click). Decline → nothing, not even the roster
unlock. If another dialog is up it retries 4×900ms then lets the moment pass.

## WEAPON GLB BATCH 2: candles/bones/tarot/cross/sleigh/fist/ordnance + hex & sanctuary dedup (2026-07-25) — three-vfx-effects.js, three-renderer.js, battle.js, data.js, index.html
Token `20260725m` → `20260725n-weapons2`. Sixteen new Meshy GLBs the owner
uploaded to R2 `Assets/weapons/` are wired as real spell props. All bboxes
were measured from the actual GLB scene graphs before wiring (CDN was
reachable this session), so the baked orientations are informed, not guessed
— but a live look is still worth it; fix any flipped model from the console
via `window.EW_WPN_TWEAK = { sleigh: { ry: Math.PI } }` etc.
- **_WPN_MODELS additions** (three-vfx-effects.js): bullet, missile, shotgun,
  sniper (both muzzle-backward like every Meshy gun → baked `ry` flip), fist,
  sleigh, femur, ulna, skull, candle, candleLine, candleRing, tarot, tarot2,
  tarotDeck, cross. Pre-warm now loads combat models in one burst and DRIPS
  the big cinematic props one per 700ms from ~8s so boot bandwidth survives.
- **Guns finished**: shotgun + sniper GLBs joined `GLB_GUN_LEN` — the whole
  spectral arsenal (Double Pump, Headshot, Precision/Kneecap Shot…) is real
  models now. `_PROJ_MODELS['proj-bullet']` (three-renderer.js) flies the
  bullet GLB with a 22 rad/s rifling roll on every gun tracer.
- **Ordnance**: Mortar Salvo's box barrage flies missile GLBs on the same
  ballistic arcs (nose glued to velocity, exhaust glow, sprite fallback);
  nuke / sharedNuke / raceArtilleryStrike descents drop the REAL warhead
  nose-first (`_sigMissileDrop3D`), with the def's missile sprite layers
  filtered out per-cast so it never doubles.
- **Candle occultism** (`_sigCandleProp3D`): Family Curse = ritual circle +
  ancestral skull (violet); merged Hex = candleLine + death's-head (green);
  Death Pact = single blood-red taper + laughing skull; Raise the Dead = the
  full graveside rite (candle ring + `_sigBoneBurst3D` REAL bones erupting +
  flesh mound); Sanctuary = warm candlelit vigil ring on top of its rings/
  pillar. Bone Barrage now hails GLB femur/ulna/skulls (`_wpnBonePiece`).
- **Tarot**: Tarot Draw = deck + 3-card fan in augury colors that rockets
  skyward; Star Crossed = one card descending and FLIPPING REVERSED (new
  `impact` mapping); Remote View = scrying card + burning eye over the far
  tile (new fireGeometry call in battle.js).
- **Crosses**: Wrath of the Watchers plants the wooden cross amid its cross
  of light; Fallen Grace drops it INVERTED and BURNING. Judgment / Divine
  Judgment deliberately KEEP their gold-sword descents (bespoke > generic).
- **Sleigh Dash**: the sleigh GLB skims the whole dash line (frost wake, gold
  runner streaks, brake flare) — `fireGeometry` grew an `extra` 5th param and
  battle.js passes `{fromX, fromY}` on the `:dash` key; the landing burst
  waits for the runners to arrive.
- **A Really Good Punch / Haymaker**: `_sigGlbFist3D` — 2026-08-15: now a
  SIDEWAYS punch (was a sky-drop): the Meshy fist cocks back over the
  caster's shoulder at torso height and drives horizontally through the
  target; haymaker adds a hook arc (`arc: 1`). Aim comes from
  `params.fromX/fromY`, which `fire('impact', …)` call sites in battle.js
  now pass (strikeLeap handler, multiHit, playProjectile) and which
  `fire()` forwards to `_spell3DGeometry` fns as a 4th arg — no caster
  known → random horizontal direction. The stone-golem streaming fallback
  (`_sigStandFist3D`) got the same horizontal treatment.
- **Grave props** (three-renderer.js): enemy remains = scattered femur/ulna
  GLBs + skull GLB (`_boneGlbClone` over the misc-model cache, materials
  flagged _ew_shared so deployable rebuilds don't dispose them); the unholy
  wastes' colossal grinning skull hazard is the giant GLB skull sunk to the
  cheekbones over a pulsing hellglow pool. Procedural builds remain as
  cold-cache fallbacks — a later rebuild upgrades the prop.
- **DATA DEDUP (data.js)**: "Hex of Toil" + demon princess "Hex of Agony"
  merged into ONE shared hex — id kept `sharedHexOfToil`, name "Hex of
  Agony", hexed(3) + poison(3), cost 30. `raceHexOfAgony` id is GONE.
  Sanctuary: angel zoneHeal / priest warCry (which COLLIDED on the id
  raceSanctuary) / fallen-angel "Corrupted Sanctuary" are now one
  `SHARED_SANCTUARY` (zoneHeal 48/turn); `raceCorruptedSanctuary` id is
  GONE. Saved parties holding the dead ids just drop those slots.

## MYSTERY DUNGEON: LOCKSTEP CLOCK + WALL TORCHES + VECTOR SCANNER (2026-07-25) — battle.js, data.js, three-renderer.js, hud.js, ui.js, online.js, index.html
Token `20260725e` → `20260725f`.

### 1. The floor runs a LOCKSTEP CLOCK, not the blitz turn order (battle.js)
"THE WORLD MOVES WHEN YOU DO". You drive ONE character (the leader = lowest
living party slot); every step, swing or cast is one **beat**, and on that beat
every other creature on the floor — companions AND monsters — takes its own
action in the SAME frame, so all the walks/swings overlap instead of queueing.
Block: `LOCKSTEP CLOCK — the Mystery Dungeon turn model` in the MD runtime.
- `_mdLockstepActive()` — dungeon + `_mdPhase==='floor'` + a human in seat 1 +
  not devAutoSim. Exposed as `window._mdLockstepActive` (ui.js/hud.js read it).
  The hub, every PvP mode and the dev sims keep the untouched blitz engine.
- **Hooks (4, all one-liners):** `endUnitIfDone` top → `_mdOnActionDone` (the
  BEAT hook: the leader's completion starts the beat, everyone else's is
  swallowed); `maybeAdvanceTurn` after the simul intercept → `_mdLockIntercept`
  (swallows every advance, boots the clock at match start, and is the safety
  net for verbs that end the turn their own way — doGuard, triggerEndTurn);
  `_continueBlitzWithUnit` top → `_mdLockBoot`; `maybeTriggerComputerTurn` →
  early return (the stock AI never activates anybody on a floor).
- **AP model:** the leader is re-armed with a FULL bar every beat (`_mdArm`) and
  whatever is left is zeroed the instant it acts → one beat = one action,
  whether it cost 1 AP or 3. Expensive spells stay castable; a cheap attack
  never buys a second action.
- **Actors** (`_mdActorBeat`): unalerted monsters amble one tile inside their
  home room (`_mdRoamBeat`); alerted ones and companions run the STOCK
  strategic scorer (`window._aiPlanCandidates`, the same one SimulEngine uses)
  and execute its top candidate — attack / spell / guard — or **one tile** of
  its move candidate (`_mdStepToward`, which walks `findMovePath`'s first node).
  The scorer only runs within `MD_PLANNER_RANGE` (8 tiles) — a whole floor of
  units scoring on every player step is the perf trap here. Idle companions
  walk with the leader instead of hunting off on their own.
- **Rounds still exist:** every `MD_TICKS_PER_ROUND` (4) beats the clock lets
  exactly ONE advance through (`state._mdEorPending`) so the stock end-of-round
  sequence runs (statuses, hazards, regen, round++); it ends in
  `_continueBlitzWithUnit` → `_mdLockBoot`. `showRoundBanner` and
  `showEndOfRoundOverview` early-out under the lockstep — a ROUND N card and an
  establishing crane every few steps is not a dungeon crawl. **This constant is
  the balance knob**: everything measured in rounds (status durations,
  cooldowns, regen, passive XP) is paced by it.
- **Click-to-move = TRAVEL** (`state._mdTravel`): the leader walks the clicked
  route one tile per beat, and breaks off when a new monster comes into view,
  something bites, a monster gets within 2, or a dialog opens. WASD/arrows step
  one tile per press (`window._mdLockstepStep`, wired in ui.js ahead of the
  provisional WASD roam). SPACE (END TURN ×2) = wait one beat.
- **Camera:** `_mdCamMuted()` mutes `animateBoardCameraPath` and
  `completeMoveAlongPath`'s re-centre while a beat resolves — the view belongs
  to the player's unit, not to whichever of six monsters moved last. The beat
  ends with a short re-focus on the leader.
- **Companions are always AI** under the clock (`_mdUnitAuto` returns true for
  every non-leader), the tactic chips cycle AUTO↔STAY CLOSE only, and the
  leader's chip refuses to cycle at all.
- **Safety:** `state._mdTickBusy` seals the beat (and sets `_actionExecuting`,
  so input is blocked mid-beat); a 3s watchdog resumes a beat that stalls >9s
  and hands the floor back if the leader sits spent for >5s (e.g. the delver
  you were driving fell and the crown passed).
- Dungeon is VS-CPU/local only, so no relay work (RULE #2 by exclusion); the
  clock's bookkeeping fields (`_mdTickBusy`/`_mdTickTs`/`_mdTravel`/
  `_mdInnerMove`/`_mdEorPending`) are still added to `_serializeState`'s skip
  list in online.js so they can never ride a snapshot.

### 2. Wall torches (data.js `generateMdFloor` step 6b, three-renderer.js)
Random scattered floor torches are gone. Every contiguous run of facade now
carries a sconce every 3 tiles, hung off the masonry:
`M.obj(x,y,'torch',{leaf:'wall',rot})` (rot 0/90/180/270 = N/E/S/W = the side
the wall is on). ~25 per floor, capped at 30. Validated headless over 120
floors: every torch sits on an interior tile, faces bedrock, and has a real
`edgeWalls` record behind it.
- `_buildTorch3D` now reads `getEdgeWall()` for the mount height (the thin
  facade has no raised neighbour tile to measure, which is why wall torches
  used to sit at ankle height in the dungeon) and lifts the cap to 1.15 tiles
  on edge walls only — other maps' 1-block ledges are untouched.
- **Dungeon torch light pool** (`_mdTorchPoolSync`): 30 sconces are far past
  the point-light budget and "the first 20 built get a light" lit whatever
  corner the object pass walked first. Floors instead park a FIXED pool of 10
  PointLights in the scene and, 5×/s, move them onto the torches nearest the
  camera's focal point. Constant light count = the lit shaders compile once.
  Torches built while the pool is up skip their own light.

### 3. The vector SCANNER minimap (three-renderer.js, hud.js)
The old hidden `#battleMinimap` is reused: on a dungeon floor it flips into
`_drawMdScanner` — an Asteroids-style phosphor vector display (no terrain
fills, no textures, NO rotation) that charts only what the party has seen.
- Reveal: walking into a chamber lights the whole chamber (rooms come from
  `_mdRooms`), corridors light tile-by-tile off the fog renderer's own
  `_fogVisibleSet`. Discovery is a Set keyed to dungeon+floor and wiped when
  either changes; the traced layout is cached to an offscreen canvas and only
  repainted when something new is learned.
- Structure comes from `entry._mdCells` — the generator now stamps its interior
  mask ('0' bedrock / '1' hall / '2' room) onto the floor entry, because room
  slabs and outside accents share terrain keys and can't be told apart from
  `boardTerrain`. Walls are drawn as one stroke per discovered-floor↔rock edge,
  so doorways and hall mouths read as gaps.
- Blips: party = filled vector ships (leader brighter), monsters = hollow rock
  polygons drawn ONLY when fog says they're genuinely visible, loot = small
  diamonds, the stairs = a ⌄ glyph once discovered.
- CSS: `#battleMinimap:not(.md-scanner){display:none!important}` in hud.js —
  the minimap stays off everywhere else.

## MYSTERY DUNGEON vertical slice: floors are BUILT, walls are absolute (2026-07-25) — data.js, map.js, battle.js, online.js, index.html
Token `20260725d` → `20260725e`.

**Floors are architecture now, not a carved rock block.** `generateMdFloor`
(data.js) used to fill the board with height-6 `cave_wall` voxel cubes and
chisel rooms + 1-wide corridors out of it. It now BUILDS the floor the way the
map editor's one-click building placer builds a building — thin **edge walls**
(`M.wall` → `entry.edgeWalls` → `state.edgeWalls`, the same records the editor's
`_meBldPlan`/stamp writes), flat ground, no cubes anywhere:
- **Interior mask** (`cell[][]`: 0 bedrock / 1 hall / 2 room) is the single
  source of truth. Walls are DERIVED from it — masonry on every edge where the
  built floor meets bedrock — so the shell is watertight by construction and an
  interior↔interior edge gets no wall at all: **that gap is the doorway**.
- **Rooms** are laid out on a coarse partition of the board (2×2 / 3×2 / 3×3
  cells, a 2-tile bedrock gutter between cells, random size+offset inside each
  cell, 35% chance a cell annexes its neighbour for a big hall). Rejection
  sampling was tried first and starved — 2 rooms out of a target of 6. Counts:
  F1–3 → 3 rooms, F4–8 → 5–6, F9 → 7, boss floor → throne hall + 2
  antechambers. Each room picks its own floor slab + facade texture from
  `MD_DUNGEONS[x].roomFloors` / `wallTex` (plus `bedrockTerrain`, `hallTerrain`,
  `hallWallTex`, `wallTexIn`), so no two chambers look alike.
- **Halls are 2 tiles wide** (`HALL_W`), L-shaped, each leg drawn one tile past
  its end so the elbow stays a full 2×2. They start inside a room centre, which
  is what punches the 2-wide doorway through that room's facade. Chain + one
  loop, then a flood-fill guarantee digs a hall to anything missed.
- **Boards grew**: `W = min(16+floor, 23)`, `H = min(12+floor*0.7, 18)`.
- Floors stay perfectly FLAT (`FLOOR_Z = 3`). Don't add a step at a doorway:
  wall openings are body-span checks, and a 1-cell rise makes a 2-cell doorway
  fail to fit.
- Nothing that blocks a tile is placed in a hall or in a doorway mouth (a
  2-wide hall with a boulder in it is a 1-wide hall). Stairs are set against a
  chamber's back wall, never on a hall mouth.
- The sealed bedrock OUTSIDE the shell is ordinary flat rock, dressed with
  accent terrain + rocks. No springs/crystal veins out there — an unreachable
  recovery tile is only a tease.

**Jumping/flying over dungeon walls is off** — `_ewAbsolute()` (map.js, in the
edge-wall block): in dungeon mode masonry runs floor-to-ceiling. It short-
circuits `_ewStepEdgeBlocked` (blocks the step at ANY body height — that is what
stops flyers), `_ewEdgeVaultTop` (no vaulting at any jump stat),
`jumpArcApex` (a leap that crosses a wall has no legal apex) and the sight
checks (`_ewSightEdgeBlocked` / `_ewCornerSightBlocked` — no seeing over it).
Every other mode keeps the exact z-span rules. On top of that `_mdNoFlight()`
(battle.js) blocks TAKEOFF on a dungeon floor (`_resolveTakeoffZ` returns null,
`canChangeAltitude('ascend')` refuses) — with absolute walls an airborne unit
could only hover in the room it left the ground in, and an AI monster that took
off would sit there for the rest of the run.

**Stranded-body guard** — `_mdRescueStranded()` / `_mdInsideTiles()` (battle.js,
called from `_mdCheckWin`): the engine's displacement paths (linePush, pull,
displacement, throws) test the destination TILE, not the wall edge they cross,
so a shove can still put a body in the sealed bedrock — where absolute masonry
means it can never walk back. The interior is flood-filled once per floor
(cached on `state._mdInside`, keyed floor+seed+exit; skipped in online.js
`_serializeState`) and anyone outside it is set back on the nearest interior
tile. If a future pass fixes displacement to respect wall edges, this becomes
belt-and-braces rather than the only guard.

## Action-menu polish: crown retired, JRPG panel overlap, bottom subtitles (2026-07-24) — hud.js, battle.js, styles-hud.css, index.html
Token `20260724f` → `20260724h`.
- **END TURN crown bar DELETED** (hud.js HorologeMenu render + all `.hrlg-crown*`
  CSS): redundant with the root panel's END TURN blade + SPACE/pad B. The pad
  crown() hook still maps B → back/end-turn. Simul-mode's "COMMIT ORDER" label
  moved onto the root `end` blade (`_endLabel`).
- **BACK chip left-aligned + above the mode blade**: base `.hrlg-backchip` is
  now left-aligned (`align-self:flex-start`, `.lone` too), and in the panel render the
  chip moved BEFORE the `.hrlg-mode` label so it sits above "MOVING — CLICK A
  TILE" in every state (the `.lone` move/jump case already was flex-end).
- **Inline CONFIRM crop fix**: `.hrlg-confirm-inline` margin-right −4px → +2px;
  the row body's clip-path corner cut + skew were slicing the green seal at
  blade ends.
- **JRPG cascade overlap**: `.hrlg-panels` gap 10px → 0; the active panel now
  covers the RIGHT HALF of its dimmed parent (`.hrlg-panel.bg + .hrlg-panel
  { margin-left:-158px }`, `-112px` off the 224px root). Parent's visible left
  half is still the click-to-back target.
- **Subtitles back at the BOTTOM**: the hud.js battle override that pinned
  `.battle-subtitle-bar` under the scoreboard now anchors it
  `bottom: calc(20px + 66px * --ew-ui-scale)` — just above the spell
  description bar (styles-hud.css base matches).
- **Pokemon-text-box freshness gate** (battle.js `_renderDialogueBox`): new
  local `_dlgSeenLogLen`; a combat-log line may claim the bar ONLY at the
  moment it's appended (index >= seen length), one 2.6s beat, self-clearing
  timer even with no prompt waiting. Stale lines that merely re-surface (prompt
  vanished during a move, fog flip revealed an old entry) can never re-claim
  the bar — that was the "enemy charged to a tile during my movement" bug.
  Viewer-local logic only — nothing new to relay/serialize for online.

## Quick-menu one-blade header + CRT/EVA are official stats (2026-07-24) — hud.js, ui.js, battle.js, data.js, party-builder.js, index.html
Token `20260724c` → `20260724d`.
- **One cohesive header blade**: the enemy/ally quick menu's name tab, HP/MP
  bars and a NEW plain-number stat readout now render inside a single
  `.hrlg-thead` parallelogram (HorologeMenu wraps `.hrlg-view-tab` +
  `_hrlgQuickVitals` + `_hrlgQuickStats`; the tab/vitals lost their own blade
  material/skew — `.hrlg-thead > *` un-skews). Enemy/ally left-edge color
  (`.hrlg-thead.enemy/.ally`) moved up from `.hrlg-qvitals`.
- **`_hrlgQuickStats(panelKey)`** (hud.js, next to `_hrlgQuickVitals`): 2-col
  grid, no bars — ATK/DEF/MDEF/INT/MOV/RNG live-effective (same math as the
  ui.js ins-card) + CRT/EVA %, green/red tint vs base. Viewer-local read of
  synced state → no online relay needed.
- **ⓘ tab INFO button REMOVED** (`_hrlgTabInfoBtn` deleted, both quick menus);
  the clock-side INFO button for the ACTIVE unit still exists.
- **CRT/EVA are official stats now**: canonical formula lives ONCE in data.js —
  `critChanceFromStats(awr)` = 8% +2%/AWR (cap +18%), max 30% (2026-08-12: the
  old +0.4%/INT rider is GONE — magic attack no longer raises basic-attack
  crit); `evasionChanceFromStats(move)` = 6% +1.8%/MOV (cap +10%), max 25%.
  battle.js `getCritChance`/`getEvasionChance` delegate (keeping the effective-
  stat feed + hard-CC → EVA 0 gate). Crit mult ×1.8 (Gunslinger ×2.0); back-arc
  can't dodge; blind attacker auto-misses; spells never crit/dodge.
  `window.STAT_HELP.crt/.eva` holds the player-facing formula text (tooltips in
  quick menu, ins-card, party builder).
- **Party builder / codex**: STAT_KEYS += CRT, EVA (STAT_MAP crt/eva,
  STAT_MAX_PB 30/25, STAT_PCT % render); computeStats/computeFullStats append
  crt/eva via `_withCritEva` so gear/sub-job AWR/INT/MOV shifts show a ±%
  delta, and the roster sort dropdown gained CRT/EVA automatically.

## MYSTERY DUNGEON round 5: recruitment, drop items, bigger bags, stairs block, XP/level-up UI (2026-07-23) — battle.js, hud.js, index.html
Token `20260723g` → `20260723h`.
- **Enemies can't stand on stairs**: `_mdEnemyStairsBlocked(unit,x,y)` (battle.js,
  MD runtime block) — player-2 units on MD floors get the stairs tile filtered
  out of BOTH `getMoveTiles` and `getJumpTiles` final returns. An enemy parked
  on the stairs used to make descent impossible (unitAt blocks the tile).
  Spawns already excluded it (generateMdFloor `roomTiles(r, [stairs])`).
- **PMD recruitment**: `_mdMaybeOfferRecruit(victim,killer)` — called in the
  `target.hp <= 0` death block (before `defeatUnit`), MD floors only, non-boss,
  22% (`MD_RECRUIT_CHANCE`). 1.2s later (death anim, with floor/run re-checks)
  `_mdRecruitNow` creates a player-1 unit at the victim's tile (or a free
  neighbour): id `'1-'+slot` where slot = partyBuilds[1].length (must be < 4),
  race's default job, `optimizeLoadoutForClass` kit, run level via
  `_campaignLevel` meta (createUnit's campaign pipeline gates on
  `state._mdRun` too), 70% HP, ap=0 (fights from NEXT round —
  buildBlitzTurnOrder rebuilds per round), tactic AUTO. Extends
  partyBuilds/Names/loadouts/partyMeta[1] so floor carry + tactics work. The
  race also joins `sv.unlockedRaces` (hub roster) even when the party is full.
- **Bigger dungeon bags**: `getUnitItemSlots()` — 8 total slots in dungeon mode
  (`MD_ITEM_SLOTS`) vs CONFIG.unitItemSlots (3) elsewhere; `unitItemsFull` uses
  it, and `getItemCapForClass` doubles per-item caps (+1 scanner) in MD. NOTE:
  battle.js's declarations override state.js's same-named ones (load order),
  so ui.js/map.js callers get the MD-aware caps for free.
- **Drop items**: `window._mdDropItem(unitId,itemKey)` (battle.js) pushes
  {x,y,type} onto `state._mdItems` at the unit's tile (walk over later to
  re-scoop). hud.js `_hrlgItemBlades` adds a gold ⤵ DROP chip per row on MD
  floors (own onClick + stopPropagation, rendered in HorologeBlade via
  `b.drop`); unusable rows get `forceLive` so DROP still works, and the Items
  root verb stays available with a non-empty bag on MD floors.
- **Auto-companion turns show no menu**: ActionMenu (hud.js) returns null when
  `_mdUnitAuto(unit)` — the command drum rendering during AUTO/GUARD ally
  turns read as "waiting for input". ControlHints' myTurn also gates on
  `_mdAutoTurnActive()`. (Input was already frozen via clickTile; this fixes
  the visual.)
- **XP/level-up UI (progression modes)**: gold XP bar under HP/MP on the
  Horologe (`xp` prop, `getXPProgressPct`, only when `xpProgressionActive()`);
  `+N XP` gold float on kills/assists for the viewer's units (grantXP);
  level-ups now show ONE consolidated JRPG stat card (name — LEVEL N!, HP/MP/
  ATK/DEF/MDEF/INT gains measured before→after, + spells learned) via
  showBattleDialogue; `unit._lvlDlgSuppress` keeps applyLevelUpRewards'
  per-level popup quiet during the batch (milestones still addLog).
- Spell damage does NOT need per-level scaling: numbers are flat (EW_SCALE=1)
  but ride ATK/INT stat growth (`levelStatGains`) + tier unlocks, so spells
  scale with level automatically.

## YETI REWORK: FROZEN + BLIND STATUSES, ICE SLIDING, STATUS LIBRARY (2026-07-23) — data.js, battle.js, state.js, ui.js, hud.js, three-renderer.js, ainew.js, three-vfx-effects.js, sprites.js
Token `20260723d` → `20260723e`.
- **DELETED spells**: Avalanche Slam, Avalanche Dive, Whiteout (yeti inlines),
  and `SHARED_GLACIAL_TOMB` everywhere (yeti + dreameater + mothman + ice
  queen pools, const, VFX registry entries + `_spawnGlacialTombShard3D`).
  Flash Freeze removed from YETI only (const + other races keep it).
  `raceAvalancheDive_impact` VFX geometry renamed → `raceAvalancheStrike_impact`.
- **New yeti pool** (data.js 'yeti'): racePermafrost (terrainCreate,
  squareFlood 3×3 → ice, dmg 40 magic, `witherTrees:true`, freezes enemies),
  raceAvalancheStrike (leapStrike phys 110 +20/level, staggers),
  raceIceSlide (dash 90/path 50, `leaveTerrain:'ice'`), raceFrozenPunch
  (melee 90 phys, `bonusVsStatus:{status:'frozen',mult:2}` — pre-existing
  engine support), + SHARED_SUMMON_BLIZZARD kept.
- **FROZEN status** (STATUS_DEFS): blockMove + NEW `blockAction:true` — gates
  added in doAttack/doSpell, and getNextBlitzUnit (state.js) skips frozen
  units' whole activation (`_skippedTurn`). Thaw-outs: on/adjacent lava or
  drought weather (`_checkFrozenThaws`, round tick), any fire-element hit
  (combo layer in applyDamageToUnit), ward placed adjacent
  (`_thawFrozenAdjacentTo` in doWard, ui.js). Resist base 0.84.
- **BLIND status**: attacker whiffs 50% of basic attacks (doAttack, works
  even from back arc). Blizzard weather now `blinds:2` — applied in the
  homing-strike loop (state.js applyStrikes) to whoever it batters; blizzard
  `homingDamage` deals ~double to frozen victims. Both statuses in
  `_STATUS_EFFECT_IDS`, `_HRLG_SB_COLORS`, `_TP_SB_COLORS`, ainew HARD_CC.
- **⛸ ICE SLIDING** (`_resolveIceSlide`, battle.js, called from doMove after
  resolveMovePath): landing a walk on ice slides the unit in its facing
  direction tile-by-tile until it exits the ice / hits a blocker / would go
  uphill or off a >1 drop; lands with `_applyKnockbackHazard`. Deterministic
  → online guests replay doMove in sync. Units with `terrainPreference:
  'ice'` (yeti) never slide.
- **🌋 Lava melts ice**: `meltIceNearLava()` round tick — any ice tile with
  an 8-neighbor lava tile → water.
- **Yeti terrain preference** now 'ice' (was mountain): +8 atk +5 armor
  +1 move on ice (state.js getTerrainPreferenceModifier).
- **witherTrees** (terrainCreate handler): living tree objects → dead
  variants (tree→tree_5, tree_2→tree_5, tree_3→tree_6, tree_4→tree_6) and
  plantedSeeds/traps/bombs/wards on footprint tiles destroyed.
- **Dash leaveTerrain**: dash handler now paints `spell.leaveTerrain` over
  the dash path (skips the landing tile so the caster doesn't insta-slide).
- **📖 Status Effect Library**: new "Statuses" pause-menu tab (ui.js
  `_buildPauseStatusLibrary`) rendering STATUS_DEFS + new
  `STATUS_LIBRARY_DESCS` map (data.js, after STATUS_META) — add a desc there
  whenever a new status ships or it won't show in the library.

## PASSIVE REGISTRY + JUMP-1 REWORK + SPELL DEDUP (2026-07-23) — data.js, battle.js, map.js, ai.js, ainew.js, party-builder.js
Token `20260723b` → `20260723c`.
- **UNIT PASSIVE REGISTRY** (data.js, right after RACE_PROFILES):
  `PASSIVE_DEFS` (id → {icon,name,desc,+hook flags}), `RACE_PASSIVES`
  (race → up to 2 ids), `MAX_UNIT_PASSIVES = 2`. Helpers on window:
  `getUnitPassives(unit)` (Flying auto-inserted FIRST for canFly units, list
  hard-capped at 2), `unitHasPassive(u,id)`, `unitPassiveValue(u,key)`,
  `unitPassiveBlocksStatus(u,statusId)`. Hook flags the engine reads:
  `healedByElement:'fire'` (applyDamageToUnit converts the hit to healing),
  `immuneStatus:[...]` (applyStatusPayload bounces with an IMMUNE float),
  `phasing:true` (map.js unitIsPhasing → getMoveTiles/findMovePath),
  `basicAttackLifesteal:0.25` (doAttack drains % of HP actually removed).
  Wired: kaiju thermalRegen, ghost spectralPassage, knight manAtArms
  (stagger-immune), telepath unquietMind + machine elves fractalMind +
  nordic sereneMind (charm+sirenSong-immune), vampire hemophage. Ghost/
  vampire/telepath fly, so their slots are full (flying + 1). Adding the
  next passive = one PASSIVE_DEFS entry + one RACE_PASSIVES id. party-
  builder RACE_TRAITS now OVERLAYS the registry at load (same-name rows
  replaced, missing rows prepended) so the hero-sheet display can't drift.
- **Thermal Regen ⇄ lava**: lava is fire-element end to end — lava terrain
  endTurn heals a fire-drinker +40/turn (and zeroes _lavaBurnStacks),
  knockback-into-lava splash, dragged-through-lava and _burnUnitOnTile all
  pass `element:'fire'`, and the burn DoT tick itself is element:'fire'.
  `classifySpellElement` is now exported on window for the AI.
- **JUMP REWORK** (battle.js:~78-190): `JUMP_HEIGHT` 2→1; spd-derived jump
  stat is 1 for spd≤8, 2 for 9+ (RACE_JUMP_OVERRIDE unchanged: kaiju-class
  3, cyclops/yeti/mech-class 2). `getUnitJumpClimb` = the stat (no more
  flat-2 floor) → 2-high walls now actually wall out jump-1 units (Move
  climb legs, edge-wall vaults AND the Jump verb all obey it). NEW
  `getUnitJumpReach` = max(2, stat) is the Jump action's horizontal ring —
  every ground unit still clears a 1-wide gap. Jump already cost 1 AP
  (AP_COST_ACTION in doJump) — unchanged. wallBlocksJump legacy default
  jumpClimb 2→1 (map.js). ai.js heuristic A*/corridor now uses
  g.getUnitJumpClimb(unit) (falls back to JUMP_HEIGHT) and skips
  objectBlocksEdge for phasing units.
- **FLYING while airborne** (already engine-enforced, kept): skips terrain
  endTurn ticks, traps, seeds, laser tiles, can't channel nexus. NEW:
  applyTerrainDeform no longer snaps an AIRBORNE flyer's z to the reshaped
  surface (only pushes up if the new ground would swallow it).
- **AI**: ainew.js estDamage returns 0 and ai.js scoreSpell returns -999
  for damage/ricochet/multiHit/dash spells whose classifySpellElement
  matches the target's healedByElement (no more Dragonfire healing kaiju).
- **SPELL DEDUP** (data.js, consts just above RACE_ABILITIES): blink
  archetypes `_BLINK_ARCHETYPES` {short: 3-tile LoS 15MP, shadow: 4-tile
  noLoS 20MP cd2, long: 5-tile 25MP} via `_mkBlink` — VoidStep/ShadowStep
  =shadow, MirrorBlink/PhaseWalk/GravityBoots=short (were 4 tiles, now 3),
  InstantTransmission=long. `_JAM_BOLT`/`_DISCORD_BOLT` + `_mkBolt` —
  Possession/CanopicCurse/Deneuralizer, Brainwash/BlackPhillipsGaze/
  CharmBeam. `_mkCharge` base (120 phys, r3, 25MP, chargeToTarget) — all 16
  race charges (dash/stagger/poison/dmg-tier via overrides). Per-race
  ids/names/descs KEPT (three-vfx-effects.js keys VFX on ids: raceMirror-
  Blink 1617, racePossession 1799/12857, raceCanopicCurse 1806,
  raceDeneuralizer 1817). Note the load-time [ManaEconomy] pass re-derives
  final MP costs anyway. warpRune (own kind, 6-file wiring) and Grave
  Passage (deployPair) deliberately untouched.
- Online parity: no new banners/cameras/state fields; all new effects are
  host-engine HP/status/log changes that ride the existing state-sync
  (state.logEntries is synced), and move/jump previews are shared code.

## DIVINE HOST BATCH: valkraye/angel/ghost/nephilim 3D + VFX + unlock (2026-07-22) — sprites.js, data.js, server.js, three-vfx-effects.js
Token `20260722h` → `20260722i`. User uploaded four rigged Character_output
GLBs (paths given verbatim; CDN egress is blocked in the remote-session
environment, so NOT HEAD-verified — if a model 404s, check the file stem
first): `Races/valkraye/` (hot_girl_valkraye_ — doubled underscore →
trailing-`_` prefix), `Races/angel/female/` (beautiful_angel_girl_, same),
`Races/ghost/female/` (ghost_realistic_hot), `Races/nephilim/male/`
(nephilim_realistic).
- **RACE_MODELS_3D**: valkraye female 0.98 (Sword_Idle + Sword_Regular_Combo
  castMelee, like swordfighter); angel female 1.0 magic; ghost female 0.97
  magic; nephilim male 1.5 punch + Idle_10 brawler sway (2.8m per data.js
  sizes). All library-animated (_mkUAL), no per-character clips.
- **Unlocked**: all four appended to ACCT_STARTER_UNITS in BOTH data.js and
  server.js (login unions into existing accounts). They were already in
  server AVAILABLE_RACES; the 3D-only gate now passes.
- **Spell VFX**: every spell in the 4 kits already had particle mappings
  EXCEPT raceWrathOfTheWatchers (cross, radius 2) — new `aoe` mapping
  (shape:'cross', reuses raceDivineSmite_impact per arm tile). New
  `_spell3DGeometry` signatures (PS1-summon tier, all hook intents that
  already fire → vfx3d relay/online parity free): raceSanctuary (armillary +
  pillar + circle), raceDivineSmite (sky rings + judgment column),
  raceWingsOfMercy (spotlight + rising sparkles), raceColdSpot (grave-mist
  gas cloud + witch ring), racePossession (spectral skull + rune sphere),
  raceWrathOfTheWatchers (sky rings + pillars marching down each cross arm),
  raceDivineSwoop (speed burst + crescent + shock ring), raceChooserOfSlain
  (whiteout + armillary + pale pillar), raceShieldMaiden (shield ring).
  Already wired before: raceValkyrieSpear spear prison, raceNordicWarcry
  power aura, raceHolyBulwark dome, raceSmite blazing cross,
  raceSpectralPassage portal teleport.
- No portraits uploaded for the new four (valkraye already had a
  RACE_PORTRAITS entry pointing at character_portraits/female/valkraye.png).

## SKY-THROW GRAB HOLD + DEST GHOST + UFO CARRY (2026-07-22) — battle.js, three-renderer.js, three-vfx-effects.js, online.js
The skyThrow family (Rocket Toss / Infernal Hurl / Dragon Toss / Abduction
Beam) now reads as an actual carry instead of a ground-bound aim step:
- **Grab phase lifts for real**: `ThreeRenderer.startCarryHoldTween`
  (`ThreeAnim.carryHold`) hauls the victim up to the spell's carry height and
  HOLDS them flailing in the air while the thrower aims. No explicit release
  wiring on cancel paths — a per-frame watchdog auto-drops the body when no
  living unit still has `_skyThrowGrab` pointing at it (420ms grace so the
  grab→throw handoff and online sync ordering never flicker). Fog-gated like
  throw tweens. `startThrowArcTween` steals an active hold and credits the
  lift time, so the fling starts from the air with no re-lift/pop.
- **Phase-2 hover preview** (`_drawSkyThrowDestPreview`, battle.js): hovering
  a valid drop tile shows the victim's ghost (model-aware `showGhostUnit`,
  tag `skyThrowDest`) on the destination + an arrow from the airborne body
  down to the ground. Keyed by `state._skyThrowDestKey` (UI-only → serializer
  skip list + `_guestUIKeys`).
- **Abduction Beam is a true abduction**: new persistent saucer
  `ThreeVFXEffects.sigUFOHold3D(tx,ty,opts)` → returns `{release(o)}`; parks
  overhead with the tractor beam on for the whole aim phase (victim dangles in
  the beam), then `release({delayMs,path,pathMs,holdMs})` glides it to the
  drop tile. The victim's fling uses the new `carry: true` throwArc mode:
  level glide at carry height (62% of flingMs, easeInOut — the UFO paces it
  exactly), then a straight accelerating drop on the destination tile.
- **Online parity**: grab + throw visuals routed through new globals
  `window.playSkyGrabFx` / `window.playSkyThrowFx` (argument-pure), wrapped in
  online.js → host relays `sky-grab-fx` / `sky-throw-fx` (spell display params
  ride in the payload); guest replays fog-gated with cosmetic-only impact.
  Guest's hold auto-drops off synced `_skyThrowGrab` state on cancels.

## CAMELOT on THIN Walls & Roofs + prebuilt pipeline support (2026-07-22) — data.js, map.js
Token `20260722e` → `20260722f`. User: the rebuild below used full voxel
cubes, not the editor's new thin walls/roofs. Root cause: the MapForge
prebuilt pipeline had ZERO thin-wall support — no forge helpers, no export,
and map.js's prebuilt loader never installed `edgeWalls` and dropped roof
(`rf`) flags. All fixed; ANY prebuilt map can now use the tech:
- **New forge helpers** (data.js `_mfNew`): `M.wall(x,y,side,opts)` — thin
  edge wall, runtime `state.edgeWalls` record shape ({z0,h,tex,texIn,cap,
  see,low,flip}), side N/S/E/W (S/E normalize to neighbour N/W keys);
  `M.roof(x,y,z,key)` — THIN walkable slab (editor `rf` flag), hugs top of
  cell z, sets hollow. `sym180()` mirrors both (N edge (x,y)→N (W-1-x,H-y);
  W edge (x,y)→W (W-x,H-1-y)); `finish()` exports `entry.edgeWalls` + rf
  voxels; `_mfDelta` crops + re-mirrors walls (roof voxels ride the column
  copy). Loader (map.js prebuilt branch): deep-copies `_pb.edgeWalls` into
  `state.edgeWalls` (+_wallVersion bump), maps `_b.rf` → `.roof`.
- **Camelot rework**: feast hall/chapel are now rooms of THIN bricks_2
  walls (z0 4, h3, flush under the roof) with DOOR GAPS as doorways
  (corridor door y8 edge, south door x7/x16, breach = 3rd entry); thin
  wood_planks roof slabs at z6 (walkable deck, real interior beneath);
  crenel `low` parapets on the rampart/gate outer lips (z0 7 on h6, z0 6 on
  h5). Curtain walls stay walkable COLUMNS on purpose (the wall-walk stands
  on them); gate/water-gate arches stay lintels. Halls widened to include
  the old door-pillar tiles (feast x6-10, chapel x13-17, y7-8).
- **Gotcha found by BFS**: the old row-9 wall cubes doubled as the z6
  walkway; removing them severed the battlement loop. Fix: floating roof
  slabs at (6,9)/(17,9) z6 = balconies bridging wall-walk → hall roofs
  (courtyard below stays walkable underneath).
- Node-validated: 52 walls/40+4 roofs on the full map, 180° wall symmetry
  exact, door gaps open both halves, wall-aware BFS reaches all 19 key
  points, z≥5 battlement loop CONNECTED both halves; Δ (deltaX/Y 7) carries
  14 walls/24 roofs, Δ-arena 24/36. NOT playtested (RULE #1c). Live checks:
  thin walls render + crenels; enter halls through each door gap; parapet
  blocks rampart-edge step but not sight; roof cutaway inside halls; vault
  into a roofed hall stays blocked; online guest parity.

## CAMELOT REBUILT as the first hollow-voxel castle map (2026-07-22) — data.js
Token `20260722d` → `20260722e`. `prebuilt_camelot` (24×24 8v8) rebuilt
XCOM-2-style on the walls/roofs tech — the FIRST launch map to use
`M.lintel()` (hollowVoxels) and the new `M.stair()` forge helper.
- **Layout**: river (z2 water) runs W–E through rows 11-12, under two
  water-gate arches in the curtain walls; gold round-table dais (z4, with
  excalibur) is an isle mid-river. Castle x5-18/y6-17: feast hall (wood
  planks) + chapel (checkerboard) per half, REAL roofed rooms — h6 walls,
  z6 timber lintel roofs, arched doorways (floor z3 + lintel z6). A
  gate-to-gate corridor (x11-12) splits them. Quay stairs (z4) → z5
  wall-walk → z6 hall roofs/curtain tops → the arch OVER each gate → down
  the far stairs: a complete battlement LOOP at z5-z7, verified connected
  without descending. Wall breaches (rubble z3) give each hall a 3rd
  entrance; every room/space has 2+ ways in/out. Outside: hedgerows
  (leaves h5), knight colossi, forework stubs, graveyard woods + mausoleum
  mound (z4), orchard + rocky rise (z4), NW/SE lake with deep_water
  hearts, 2-tile bridges at x2/x21. 180°-rotation symmetric.
- **New forge helper `M.stair(x, y, sd, z)`** (data.js `_mfNew`): paints
  `barrier_passage`, sets height, records the stair; `finish()` stamps
  `sd` on the SURFACE voxel (before lintels ride above), `sym180()`
  mirrors stairs with flipped sd. sd = LOW-side direction
  (three-renderer `_isStairTile`: highDir = opposite). Loader maps
  `_b.sd` → stairDir (map.js prebuilt path) — same 1×1×1 engine stairs
  the Mystery Dungeon exit uses. Any future map can now use it.
- **Roof/headroom recipe** (prebuilt maps have NO thin-roof flag — lintels
  are full blocks needing 2 clear voxels): floor z3 → lintel z6 minimum.
  h6 walls sit flush with z6 roofs (no slit); h5 curtain segments meet the
  z6 arch tops as a +1 step. Water gates: water z2 + lintel z6 = wade
  under / walk over.
- Validated in node (scratchpad harness evals the forge slice of data.js):
  grid/height/voxel 180° symmetry exact; BFS over walkable surfaces
  (|dz|≤1) from spawn reaches halls, dais, roofs, tower tops (z7), wades,
  bridges, both gates; z6-only BFS proves the battlement loop; spawns
  8+8 safe. NOT playtested (RULE #1c). Live checks: (1) walk into a hall
  through each arch — roof opens (cutaway) over you; (2) stair → wall-walk
  → roof → gate-arch battlement circuit on foot; (3) wade under a water
  gate while an enemy stands on its arch; (4) guest parity of all of the
  above online; (5) Δ crops (deltaX/Y 7) still open/scrubbed sanely.

## MULTI-FLOOR WYSIWYG PASS 5: finishMoveAt landed walks on the WRONG FLOOR (2026-07-21) — battle.js
Token `20260721m` → `20260721n`. User retest: "it still drops me inside the
building instead of leaving me on the roof". THE core engine bug of the
whole saga, hiding one level below everything fixed so far:
- **`finishMoveAt` discarded the path's destination surface**: it re-derived
  the landing as `unit.z = nearestWalkableZ(x, y, unit.z)` — nearest surface
  to the unit's PRE-move z. findMovePath is a full 3D A* whose nodes carry
  the exact surface z of every step, and doMove validates the clicked
  surface... then finishMoveAt (the ONLY place a walk actually commits
  unit.x/y/z) snapped the z to whichever floor of the destination column was
  closest to where the unit STARTED. Walk from ground level (z 0) legally up
  onto a hollow building's roof (surfaces [0=interior, 2=roof]): |0-0| <
  |2-0| → unit deposited at z 0, INSIDE the building. Harmless on
  single-surface columns (only one answer), which is why it survived every
  earlier pass; catastrophic on multi-floor columns, in BOTH directions
  (walking in through the door from a wall-top start snapped you ONTO the
  roof). Click resolution, highlights, traversal legality were all already
  correct — the final commit step undid them.
- FIX: thread the validated surface through the whole completion chain:
  `doMove` passes its validated `z` → `resolveMovePath(..., destZ)` →
  `completeMoveAlongPath(..., stopZ)` → `finishMoveAt` new `opts.z`.
  Mid-path stops (laser death, pickup events) pass their step node's
  `step.z`. finishMoveAt trusts opts.z if it's still a real surface at the
  tile (getWalkableSurfaces guard vs mid-move terrain deform), else
  nearest-to-INTENDED (not nearest-to-old). Airborne branch (clearance
  clamp) unchanged and takes precedence; z-less callers keep the old
  nearest-to-old-z fallback (2D maps: single surface, identical result).
- doJump was already exact (`unit.z = z`); AI + online replay call the same
  doMove → same fix applies everywhere, no relay change (unit.z serialized).
- NOT playtested (RULE #1c). Live checks: (1) walk-click an intact roof you
  can legally reach (stairs/adjacent wall-top) → unit ENDS ON THE ROOF;
  (2) walk in through the door → ends INSIDE at floor z (never pops onto
  the roof); (3) trap/pickup interrupting a climb mid-path → unit stands at
  that step's real floor; (4) flyers unaffected.

## MULTI-FLOOR WYSIWYG PASS 4: roof clicks can no longer reroute INTO the building (2026-07-21) — battle.js
Token `20260721l` → `20260721m`. User retest after PASS 3: "clicking onto a
roof STILL puts me inside the building". PASS 2/3 made the CLICK RESOLUTION
exact-surface, but both of its fall-through paths were still z-blind, so a
click on an intact roof top (not a legal landing) rerouted to the interior
floor of the SAME column whenever that floor was door-reachable in 1 move:
- **`findMoveTowardsTile` picked the clicked column at ANY z**: the interior
  floor at (tx,ty) is Manhattan distance 0 — it beat every honest approach
  tile, so "Move Towards" walked the unit in through the door (fast tween =
  reads as clipping through the wall). FIX: new 4th param `tz` (the pointed
  surface z); when known, a candidate ON the destination column only counts
  at exactly that z. Approach tiles on other columns unaffected. Wired from
  `_tryMoveTowards` (passes `state._clickedZ`) and the hover move-towards
  preview (passes `_hovZ` — ghost and click now agree; `_hovZ` was already
  in the preview's dedup cache key, so the ghost refreshes per surface).
- **clickTile's final `doMove(x, y, _clickedZ)` fallback hit doMove's
  nearest-z tolerance** (battle.js ~32011, kept for AI/online-replay
  callers): with the unit standing ADJACENT to the wall, move-towards finds
  no closer tile → returns false → doMove snapped clickedZ (roof) to the
  interior floor and executed the walk-in. FIX: strict-miss guard before
  that call — z known + some move tile exists at (x,y) at a DIFFERENT z ⇒
  `addLog('No route onto that surface this turn.')` + error sfx, return
  false. doMove itself untouched (AI/online replay keep tolerance; they
  always pass engine-computed z).
- `doJump` audited: already strict (exact z required when given) — no change.
- Engine/relay untouched → online parity automatic.
- NOT playtested (RULE #1c). Live checks: click an intact roof (a) from 2+
  tiles away → unit walks TOWARD the building and stops OUTSIDE (ghost
  previews exactly that); (b) standing adjacent to the wall → error log "No
  route onto that surface this turn", unit does NOT enter; (c) roof top
  genuinely jump-reachable → still jumps ON TOP; (d) clicking the interior
  floor THROUGH the door sightline (visible highlight) still walks in via
  the door.

## MULTI-FLOOR WYSIWYG PASS 3: cutaway only when UNDER the roof, camera anchors at the interior floor (2026-07-21) — three-renderer.js, battle.js
Token `20260721k` → `20260721l`. User bug batch: "I'm OUTSIDE a building and
the roof is cut open — how can I see inside?", "move highlights float on the
roof; clicking them clips me through the wall into the building", "cast a
spell inside a building → camera framed me as if I stood on the roof".
ROOT CAUSE (all three are ONE bug + one camera bug):
- **Canopy cutaway opened for units merely NEAR a roof** (`_updateCanopyCutaway`,
  three-renderer.js): the wanted-set test was radius-only (2.9 tiles) +
  "bottom above the unit's z" — no check that the unit is actually UNDERNEATH
  anything. Standing outside beside a building satisfied both → the roof vanished
  for a couple tiles (x-ray into the interior). Cascade: the hidden roof stops
  writing depth AND stops raycasting, so (a) depth-tested interior floor
  highlights showed through the hole, (b) a legit roof-top jump highlight
  floated at roof level over the hole, and (c) a click aimed at "the roof"
  sailed through the hole, resolved to the INTERIOR floor (door-reachable, so
  engine-legal) and the unit walked in — read as "clipped through the wall".
  Engine traversal was never wrong (PASS 2 harness still holds).
  FIX — covered gate: a subject only punches a hole when some canopy mesh
  hangs over its OWN tile (`_ew_cTileX/_ew_cTileY === sub.x/sub.y` with
  `_ew_canopyBottomZ >= subZ+1`). Applies to the active-unit hole (r 2.9) and
  the per-unit holes (r 1.45). Also NEW fog gate on the active-subject hole:
  an enemy subject (AI blitz / enemy cine shot) not in `_fogVisibleSet` opens
  nothing — a roof hole over an unseen unit leaked "someone is in there".
- **`window._camGroundPx` returned the COLUMN TOP** (battle.js ~6505): the
  cine/TPS pivot (`ThreeCamera._groundYWorld` → subj tile) and the beat-cut
  `elevZ` anchors all sat at ROOF height when the subject stood on an interior
  floor. FIX: if a grounded unit at (tx,ty) stands BELOW the column top
  (`u.z < boardHeights` — same rule as `unitElevationZ`), return px of ITS
  floor; airborne flyers and empty tiles keep the column top (flyer lift is
  layered on separately via `_tpsShoulderLift`, unchanged).
- Nothing engine/relay-side changed → online parity automatic (render-local).
- NOT playtested (RULE #1c). First live checks: (1) stand OUTSIDE next to a
  roofed building → roof stays intact, no interior highlights, clicking the
  roof either jumps ON TOP (if jump-legal) or walks toward the building —
  never inside; (2) walk in through the door → roof opens over you, interior
  reads normally; (3) cast a spell while inside → action cam frames you at
  FLOOR level under the open roof, not at roof height; (4) enemy AI unit
  hiding in a roofed building under fog → roof stays shut on your screen.

## MULTI-FLOOR WYSIWYG PASS 2: no x-ray highlights, no cross-floor click reroute, real jump arcs (2026-07-21) — three-renderer.js, battle.js, map.js
Token `20260721i` → `20260721j`. User bug batch: "on a roof, every tile inside
the building shows clickable", "can't pick between two floors of a column —
the game reads the column, not the mouse", "jumps clip through walls/roofs",
"jump arrow should be an arch". KEY FINDING (headless-verified, see below):
the ENGINE'S traversal legality is CORRECT — columnLaneClear/wallStepInfo/
jumpArcClear block every direct through-roof drop, through-wall vault and
up-through-slab jump; interiors are only ever reachable via genuine door
routes. Every reported "wall clip" was UI: x-ray sub-floor highlights, the
click resolver silently rerouting to a hidden floor, and straight-line jump
visuals. Fixes (all viewer-local; nothing engine/relay-side changed → online
parity automatic):
- **Sub-top-floor highlights + hover cursor are now DEPTH-TESTED**
  (`_makeHlTile` sub branch, `updateHoverHighlight`): a floor's highlight
  shows exactly when the floor itself is visible — through a doorway, from a
  low angle under a bridge/platform, or through the canopy-cutaway hole
  (hidden roofs don't write depth). Standing on a roof no longer shows the
  door-reachable interior glowing through it. The old XCOM x-ray (2026-07-11)
  is gone deliberately.
- **`_surfaceZFromHitY(tx,ty,hitY,faceNY)` (three-renderer ~22665) is
  physical-first**: a TOP-face hit resolves to the surface the ray actually
  struck (nearest `surfaceYAt` to hitY) and is NEVER snapped to a different
  highlighted floor — that snap is what teleported roof-clicks into
  buildings. Side-face grazes (|faceNY|<0.5 — wall faces) keep the
  legal-surface snap. Both callers pass `hit.faceNY` now.
- **clickTile move/jump matches + `_updateMoveHoverPreview._pickByZ` are
  exact-surface**: when `_clickedZ`/`_hoverZ` is known and that surface isn't
  a legal landing, there is NO nearest-z reroute — the click/hover falls
  through to jump matching → move-towards ("honest response"). Nearest-z
  survives only for airborne/`_takeoff` tiles (flight z is never a walkable
  surface) and z-less clicks (2D maps, unit-sprite hits). doMove/doJump keep
  their own internal tolerance (AI + online replay callers).
- **`jumpArcApex(x0,y0,z0,x1,y1,z1,climb)` (map.js, window-exported)**: the
  old jumpArcClear body, returning the lowest LEGAL apex H (or null);
  jumpArcClear is now a `!== null` wrapper. Probed: flat hop→0, mount z2
  ledge→2, vault h2 wall→2, leap over 2-high column→2.
- **Jump visuals use that apex**: `startJumpTween` raises `arcPeak` to clear
  `jumpArcApex(...,99)` (99 = "move already validated, just give me the
  apex"), so doJump/auto-jump tweens never drag the sprite through the wall
  being mounted. `drawArrow3D` gained `opts.apexY` and renders arcs as an
  8-sample parabola (the old 3-point CatmullRom hump could dip into
  geometry); the standalone-jump hover arrow passes the apex. Walk-route
  previews (`drawPathArrow3D` callers) splice an apex waypoint into every
  jump/vault leg via `_legApexWp`/`_pushPathWps` (battle.js hover preview) —
  new exported `ThreeRenderer.elevY(z)` converts apex z → world Y.
  (`startWalkTween` already arced its legs — untouched.)
- `_showDest` dest/via markers now carry `z` so a sub-roof landing marker
  draws on its floor, not on the roof.
- **Headless legality harness** (scratchpad `harness.js`, pattern worth
  recreating): brace-extracts the REAL getMoveTiles/getJumpTiles/findMovePath
  + map.js step rules into a vm sandbox with a stubbed `state`, builds voxel
  buildings (block walls + roof slabs, edge-wall + roof, solid non-flag
  ceilings, two-storey slabs, door gaps), asserts direct entries blocked and
  door routes open. ALL PASS pre- and post-refactor. Legit-but-surprising
  results to remember: interiors ARE reachable from a roof within move
  budget (hop off above the door, walk back in — correct, and now the
  highlight only shows where visible); diagonal entry THROUGH an open door
  edge is legal (corner-post rule); with jump 3 you can mount a 3-high wall
  top or roof from outside — by design.
- NOT playtested (RULE #1c). First live checks: (1) stand on a roof in move
  mode — interior tiles must NOT glow through the roof; the same tiles show
  when viewed through the door at a low angle; (2) two lit floors in one
  column — pointing at the top face picks the top, pointing at the visible
  lower floor picks it, ghost matches on both; (3) click an intact roof
  whose only reachable floor is inside → unit walks TOWARD the building
  (never teleports in); (4) jump onto a wall/roof — arrow is an arch peaking
  above the wall, sprite tween clears it; (5) flyers: takeoff (teal) tiles
  still click-through (nearest-z kept for flight z).

## TWO-ACTION TURNS — AP model rework (2026-07-19) — battle.js, ui.js, hud.js, three-renderer.js

- `UNIT_MAX_AP` 3 → **2**, `AP_COST_SPELL` 2 → **1**: EVERY action costs 1 AP,
  so ANY two actions exhaust the turn (move+move, move+cast, buff+attack…).
  `getSpellApCost` clamps legacy per-spell `apCost: 2` data entries to 1 (it is
  now window-exported; hud fallbacks updated 2→1). Damaging attack/cast still
  `spendAllAP`; second move still `spendAllAP` (moving twice = whole turn).
- **One spell/ability per turn** (any spell, not just repeats): gate lives in
  `getSpellBlockReason` ('1 spell/turn'), counted via
  `Object.keys(unit._spellsUsedThisTurn)` — no new turn flag needed. Exemption:
  a press refund (`unit._pressGainedThisTurn > 0`) allows ONE more cast.
  doSpell surfaces a proper log line for this reject.
- **Move = 1-AP ring only, then back to the ROOT action menu** (finishMoveAt no
  longer chains move→move/jump modes). Removed everywhere: ring-2/ring-3
  `move-2ap`/`move-3ap` highlights (ui.js), the AP pip dots on move tiles
  (three-renderer.js `HL_DOT_COUNT` now empty), the one-click 2-AP walk+walk
  executor + its hover preview (battle.js clickTile), WASD ring-2 roam
  (`_initWasdState` fences to ring 1; `_commitWasdMove` always 1 move).
- **Move-then-act finders are capped at ONE move**: `_spellMoveBudget`,
  `_attackMoveBudget`, `_moveTowardsBudget` all `Math.min(..., 1)` and their
  ring-2 probe loops are deleted (battle.js `spellHasReachableTarget`,
  `findSpellApproachTile`, `attackHasReachableTarget`, `findAttackApproachTile`,
  `findMoveTowardsTile`; hud.js `findMoveIntoRange`). Rationale: the engine's
  second move drains all AP, so a move+move+act plan could never act.
- `threerenderer.js` (no dash) and `styles-base.css .move-2ap` are stale legacy
  copies/selectors — not loaded / never applied; left untouched.

## SIMUL MODE — simultaneous WeGo turns, EXPERIMENTAL (2026-07-17h, LATEST) — state.js, battle.js, ui.js, hud.js, ai.js, map.js, match-select.js, playtest.js, index.html

New game mode `simul` ("Simul", ♟️, EXPERIMENTAL tag): chess × Pokémon.
TDM ruleset (most kills in 12 rounds, wipeout, respawns, sudden death), but
the TURN SYSTEM is replaced: each turn BOTH sides secretly commit one order
(ANY living unit + up to 2 AP of steps), then the orders resolve together.
**VS-CPU / local only** — `_isSimulMode()` (state.js, next to `_isStrikeRT`)
returns false when any controller is `'remote'`, so online silently falls
back to standard blitz (the Strike Mode precedent). RULE #2 satisfied by
exclusion; no new relay/serialize plumbing.

### The ruleset
- A ROUND = `max(aliveP1, aliveP2)` turns (recomputed each round), then the
  UNTOUCHED blitz end-of-round sequence runs (statuses, hazards, regen,
  respawns, round++, win checks). Rounds/cooldowns/zodiac all tick normally.
- Any unit may be ordered every turn (2 AP per activation, damaging action
  still ends the activation) — sneak one assassin all round, or spread out.
- Resolution order: **priority → SPD → initiative token**. Priority: Guard 3,
  stationary non-damaging spell/item 2, everything else 0; a plan's priority
  is its LOWEST step (adding a move forfeits priority — "priority applies
  only to stationary defensive orders"). Initiative alternates every turn
  (`(round + turn) % 2`), shown in the log, breaks exact ties.
- **Retarget-or-whiff**: at resolution every step re-validates from the
  unit's REAL position. Dead/displaced targets re-acquire via
  `_getAttackValidTargets` / `_getSpellValidTargets` (nearest, tie → lowest
  HP, taunt/fog/LOS-aware); tile-targeted spells shift to the nearest
  in-range tile; blocked moves adapt to the closest reachable tile toward
  the intent (only if strictly closer than standing still); line beams
  re-aim via ai.js `_reaimLineSpell`. Nothing valid → 💨 WHIFF (AP + MP
  burned — commitment has teeth). Acting unit dead before its slot → whole
  plan cancelled ("falls before their order resolves").
- **Press turns are disabled**: `applyPressTurn` caps the refund at 0 in
  simul, so every WEAK/CRIT vents through the existing entropy-overflow
  branch (`ENTROPY_PTS.pressOverflowAP`). Weakness-hitting still pays — in
  gauge. Entropy Strike is plannable (queued, resolves in speed order).
- Guard+Overwatch is the star interaction: Guard resolves FIRST (priority),
  so the overwatch shot can interrupt the enemy's move mid-resolution.

### Implementation map (battle.js `SimulEngine`, right above maybeAdvanceTurn)
- **Integration contract**: units sit at 0 AP between activations (AP granted
  per-plan by `_armActivation`), so `getNextBlitzUnit()` → null and the stock
  EOR path fires whenever SimulEngine lets `maybeAdvanceTurn` fall through
  (`_simulPhase === null`). Three hooks: (1) `maybeAdvanceTurn` top —
  `SimulEngine.interceptAdvance()` swallows every stray advance while a
  plan/resolve is in flight; (2) `_continueBlitzWithUnit` — match-start boot
  AND every post-EOR restart redirect to `SimulEngine.beginRound()`;
  (3) `maybeTriggerComputerTurn` — early-returns in simul (aiTakeTurn never
  fires). `startMatch` + the find-next-match reset block clear the `_simul*`
  state fields (a stale phase would deadlock the next boot).
- **Planning = ghost projection**: plan-phase interceptors at the head of
  doMove/doJump/doAttack/doSpell/doItem/doBuildAction/doEntropyStrike route
  into `SimulEngine.queueStep`. A queued move/jump ACTUALLY sets unit.x/y/z
  (no doMove → no traps/overwatch/hex procs) so every existing range oracle,
  highlight and menu is truthful from the planned position; commit snaps the
  unit back to `plan.origin` and the real verbs replay during resolution
  (triggers fire then, for both sides equally). `selectUnit` (battle.js) has
  a plan-phase branch: clicking ANY own living unit makes it the planning
  unit (previous plan rolled back + "Order redrawn"); enemies stay
  inspect-only. queueStep clears `state._actionExecuting` (the click path's
  8s watchdog latch would otherwise freeze the planning UI).
- **2026-07-17h: projection is now logic-only — the MESH stays home.** The
  renderer draws the planning unit on its ORIGIN tile (`_simulPlanDrawOrigin`
  in three-renderer.js: coord-swap around `_buildUnitEntry`+`_createPlate` in
  `rebuildUnits`, and in `_unitRestPos`), and a cyan hologram
  (`showGhostUnit` tag `'simulPlan'`, shown by `_showPlanGhost` after every
  queued move/jump) marks the planned tile. So the unit no longer teleports
  out and snaps back around commit — the only real motion is the resolution
  walk. Fog: `computeVisibleTiles` (map.js) substitutes `plan.origin` for the
  planning unit in every unit-vision source, so a ghost move can NO LONGER
  scout fog (the old "peek then redraw" leak is closed; the cached key in
  state.js still keys off live x/y — same result, just a recompute).
- **2026-07-17h: plan-turn camera**: `beginTurnPlanning` settles the camera
  on the last-ordered (else first) living P1 unit every plan turn — same
  focusBoardCameraOnTiles recipe as the blitz activation pan.
- **2026-07-17h: anti-stall hardening**: (1) SimulEngine watchdog (3s
  interval, armed by beginRound) force-closes a sealed/resolving turn that
  makes no progress for 20s (`_noteProgress` breadcrumbs across commit →
  resolve → each step → finish); (2) `_commitAndResolve` try/catches into
  `_finishSimulTurn` so a planner/resolver exception can't strand
  `_simulResolving=true` (which intercepts ALL advances = hard soft-lock);
  (3) `_continueBlitzWithUnit` checks simul BEFORE its `!nextUnit` early
  return (a null next unit after the EOR used to skip beginRound entirely —
  match dead); (4) `beginRound` ignores duplicate boots while a plan/resolve
  is in flight (stray post-EOR advances could re-boot mid-plan and orphan the
  ghost projection); (5) `_scheduleAutoCommit` is bound to the plan it was
  armed for + re-checks AP (redrawing the order within the 500ms window used
  to commit the NEW unit's empty plan — turn thrown away); (6)
  `beginTurnPlanning` rolls back any orphaned `_simulPlan` before starting.
- **Commit**: ui.js `triggerEndTurn` = COMMIT ORDER (hud.js crown relabels;
  empty plan = legal pass); auto-commits 500ms after AP hits 0 (damaging
  action / 2 moves / guard). `doSkipTurn` also commits. Blocked in plan
  phase (with "(yet)" messages): combo, trade, inspect, detonate, recall,
  ward, flair, skyThrow + teleport kinds (two-phase click flows don't queue).
- **CPU planner**: ai.js exports `window._aiPlanCandidates(unit)` (resets the
  per-turn module state, runs buildVision+gatherCandidates, sorts by score —
  executes NOTHING) + `window._aiReaimLineSpell`. `_buildAiPlanFor(player)`
  arms each unit temporarily, takes the top candidate (move → ghosts the
  move and plans a follow-up at ×0.9), picks the best unit (0.85 repeat
  penalty + small jitter), returns `{unitId, steps}`. Self-play: if seat 1
  isn't a local human (devAutoSim), it's planned the same way — AI-vs-AI
  simul works out of the box.
- **Resolution**: `_resolvePlans` reveals both orders in the log ("ORDERS
  REVEALED", then "X acts first (priority/speed/initiative)"), then executes
  plan A fully (showTurnBanner beat, steps chained on returned delays,
  `_waitForAnimationsThen` between plans), then plan B with re-validation.
  `_finishSimulTurn` → next turn or phase=null + maybeAdvanceTurn (=EOR).
- **HUD**: `#simulPhasePill` (fixed top-center DOM pill w/ janitor interval)
  shows PLAN turn x/n / RESOLVING; scoreboard turn chips rank by SPD in
  simul (= resolution order) instead of blitz finished-dimming
  (`_scoreboardTurnData` branch).
- Registry: state.js MULTIPLAYER_MODES.simul (`isSimul: true`), map.js
  MS_GAME_MODES row, match-select.js ModeCard now renders `tag` badges
  (BETA/NEW/EXPERIMENTAL — previously legacy-menu-only), playtest.js
  MODE_LABELS.simul.

### Known v1 limits / deliberate scope cuts
- ~~Fog scouting leak~~ FIXED 2026-07-17h (vision comes from plan.origin, see
  above). The 2D DOM fallback board still draws the planning unit at the
  projected tile (only the 3D renderer got the draw-at-origin treatment).
- The orders-revealed log + turn banner show the CPU's unit even if fogged
  (the Pokémon reveal moment — design choice).
- Item plans are shallow-validated at queue time (menus already gate
  usability); deep validation happens at resolution (failure just logs).
- WASD 2-tile move funnels through clickTile→doMove → queues fine, but the
  pre-commit WASD preview visuals weren't tuned for plan phase.
- No per-spell `priority` field yet (data.js) — priority is kind-derived
  (guard/support). Adding `spell.priority` later: fold into `_stepPriority`.
- Online simul needs: plan submission relay (both clients → host), host
  resolution, guest mirror of the reveal/pill — the SimulEngine state is
  already id/coords-only plain data, so it serializes when that day comes.

## Spell shapes / new statuses / gravity fields / fall-damage fix (2026-07-17b) — data.js, state.js, battle.js, ui.js, hud.js, ai.js, three-renderer.js

- **New AoE shapes** (params on existing kinds — NO new kind, so
  SPELL_KIND_META/spellTileTeam/online needed nothing):
  - `kind:'cross'` + `diagonal:true` = X-shape (4 diagonal arms out to
    `crossRadius`). `diamond:true` still = Manhattan diamond. Footprint math
    now centralized in battle.js `getCrossArea(spell,cx,cy)`; MIRRORS (keep in
    sync): ui.js `getSpellAoeFootprint` cross branch, ai.js `scoreSpell` cross
    + `findSpellTarget` `_crossFootprint`, battle.js `previewSpellRange` (arm
    hints + range-0 footprint).
  - `kind:'aoe'` + `aoeShape:'round'` = Chebyshev square minus the 4 extreme
    corners (r2 → 5×5-minus-corners, 21 tiles); `'diamond'` also accepted.
    Dispatcher battle.js `getSpellAoeArea(spell,cx,cy)` (+ `getRoundArea`);
    mirrors in ui.js footprint + ai.js `getSpellAoeAreaAI`.
  - Reshaped: **Meteor** (round r2, dmg 192→180, cost 70→80), **Judgment**
    (cardinal cross r3 + stun), **Blade Waltz** (diamond r2 self, 126→118),
    **Arcane Blast → "Arcane Sigil"** (wizard, X r3 ranged), **Diamond Dust**
    (diamond r2). ui.js `showSelfCastAoePreview` now draws TRUE footprints for
    self aoe/cross kinds via getSpellAoeFootprint (old Manhattan wash lied).
- **New class spells**: `crossfire` (Gunslinger, X r2 self, replaces Pistol
  Whip's slot), `provoke` (Warrior/Tank, taunt 2 turns), `fermata` (Harbinger,
  warCry kind + NEW `teamStatusEffects` option → statLock allies r4).
  **pistolWhip moved Gunslinger→Agent** (classRestriction, learn order, both
  bot `preferred` tables in battle.js ~16525/16666).
- **New shared race spells** (SHARED_* consts in data.js ~5500):
  `sharedShrinkRay` (mad scientist+martian, minimize), `sharedHexOfToil`
  (shaman+fortune teller+scarecrow, hexed), `sharedGravityCrush`
  (annunaki+grey, super-gravity zone), `sharedLowGravity` (martian+grey,
  weak-gravity zone).
- **New statuses** (STATUS_DEFS end of registry; added to `_STATUS_EFFECT_IDS`
  state.js:9, resist table `getStatusApplyChance`, color maps hud.js
  `_HRLG_SB_COLORS` + three-renderer `_TP_SB_COLORS`):
  - `taunt` — victim may aim SINGLE-TARGET attacks/spells only at the taunter
    while reachable. Caster stamped as `_tauntCasterId` (applyStatusPayload).
    Gates: doAttack (before tower branch), doSpell (before setUnitFacing,
    offensive+!tileTargeted+!directional kinds only), target drums
    `_getAttackValidTargets`/`_getSpellValidTargets` collapse to the taunter.
    AI: `getTargetPriority` ±200/−150 via `getTauntTargeter` (window export).
    AoEs/lines/tiles stay free BY DESIGN ("binds the blade").
  - `minimize` — stageMod {atk:-2} (auto-feeds damage math) + the unit's 3D
    model/sprite eases to 0.55 scale: three-renderer `_updateUnitModels`
    scales `entry.group` (NOT entry.model/sprite — squash anims reset those
    to 1,1,1), `entry._ew_minimize` eased per-frame.
  - `statLock` — Fermata's ward: `applyStatStageBoost` early-returns on a
    locked target, and `applyStatusPayload` rejects any status whose def
    carries `stageMod` (Discord/Overclock/Guarding/Minimize…). Locks BOTH
    directions (own buffs too) — cast after buffing, that's the skill.
  - `hexed` — `_procHexedOnAction(unit, verb)` (battle.js, near
    getTauntTargeter): 36 armor-ignoring dot damage, credited to
    `_hexCasterId`. Hooks: finishMoveAt (after updateSmokeZoneCloak),
    `_doPostJump`, doSpell tail (scheduled just before finishAction — only
    successful casts reach it).
- **Gravity fields** — zones in `state._activeZones` with `gravityField:
  'super'|'weak'` (zoneDebuff handler carries it; EOR tick has a gravity
  branch that re-grounds flyers and skips the status-afflict spam).
  `getGravityFieldAt(x,y)` (battle.js, window-exported; 'super' wins overlap).
  Hooks: getJumpTiles (super=no jump, weak=+2 reach/climb; landing in super
  caps climb), findMovePath + getMoveTiles hop gates via `_climbCeilingAt`,
  `_skySwoopTakeoff` + `canChangeAltitude` ascend blocked in super,
  finishMoveAt grounds airborne flyers entering super, applyFallDamage /
  predictFallDamage (state.js): weak→0 ("FEATHER FALL"), super→×3. Zone
  colors: ui.js ZONE_OUTLINE_COLORS_BY_NAME + three-renderer
  _ZONE_OVERLAY_NAMES ('Gravity Crush' purple / 'Low Gravity' cyan).
  Fields are INDISCRIMINATE (both teams) by design.
- **FALL DAMAGE FIX (user-reported: Anchor on a flyer dealt 0)**: TWO
  compounding causes — `forceGroundUnit` never called applyFallDamage, and
  applyFallDamage's `canFly` early-return zeroed any such call anyway. Now
  `applyFallDamage(..., {forced:true})` bypasses flyer immunity and uses
  threshold 1 (every level counts — flyers hover at ground+2, below the
  normal threshold 3). Forced-grounding callers: forceGroundUnit (Anchor/
  Stasis Beam/Lasso/Earthen Grasp/Iron Grip + new gravity paths),
  `_applyAoeDamage` groundAirborne (Gravity Well), pull-handler sky-yank
  (which previously called applyFallDamage BEFORE grounding → always 0).
  Wounded-crash (<25% HP) grounding stays free (pre-fix behavior).
- **AI**: scoreStatusEffect entries (taunt 55+ on hitters, minimize 50+ on
  physical, hexed 30+12/turn), warCry branch scores Fermata by live buff
  stages to lock, zoneDebuff score/target branches special-case gravityField
  ('weak' → ally clusters, 'super' → +flyer bonus).
- **ONLINE (RULE #2)**: zero new relay plumbing needed — spells relay
  generically by tool name (host re-runs doSpell), `_activeZones` + unit
  status/`_tauntCasterId`/`_hexCasterId` ride the state sync (skip list
  untouched), floats relay via the wrapped showFloatingTextAtTile, fall
  camera via the followUnitFall relay; taunt gates run host-side for guest
  actions, guest drums filter locally on synced state.

## Horologe refactor: INFO button, More menu retired (2026-07-17) — hud.js, battle.js, ui.js, online.js

- **"Inspect" name collision resolved**: the free stat-card look is now
  **INFO** — a little round ⓘ button (`.hrlg-infobtn`) beside the unit name
  under the clock, and beside the target's name on the enemy/ally quick-menu
  view tabs (`_hrlgTabInfoBtn`). The old ⓘ root blade + `einfo`/`ainfo`
  quick-menu rows are gone. "Inspect" now exclusively means the 1-AP
  hourglass tile scan (tile quick menu row, `doInspect`). The `I` hotkey
  still toggles the card. Toggle rules: closed→open on that unit; open on
  that unit→close; open elsewhere→retarget without closing.
- **More menu is GONE** (`_hrlgMoreBlades`/`_hrlgMoreBlade` deleted, no
  `menuView === 'more'`). Its verbs relocated: Guard → root blade (2 AP);
  Switch → root blade in gauntlet modes (opens the switch panel); Skip →
  root blade while the unit still has full AP; Recall → tile quick menu on
  the unit's OWN tile (click your own unit); Inspect/Ward/Ping/Build/Enter
  Building were already on the tile quick menu; Land/Take Off, Channel,
  Detonate, Entropy already ride the identity-column tool rows. battle.js
  post-action returns that set `actionMenuView = 'more'` now set `'root'`.
- **Clock portrait fixes**: the face disc now falls back to the unit's map
  sprite when the race has no RACE_PORTRAITS art (that was the "portrait
  sometimes disappears" bug — `xMidYMid meet` for sprites so they aren't
  cropped), and clicking the disc re-centers the camera on the unit via
  `selectUnit(unit.id)` — same pan as clicking a scoreboard chip.
- **Online parity**: added guest→host engine relays for `doSkipTurn`,
  `doInspect`, `doWard`, `doDetonate` (wrappers next to `doGuard`'s in
  online.js + cases in the `'engine'` relay dispatcher). These used to run
  guest-locally and roll back on the next state-sync.

## AI SCHEMA 12: weight prune + intent layer + CPU difficulty (2026-07-16) — ai.js, ainew.js, battle.js, ui.js, map.js, index.html

Audit of the gen-100 training export (5652 matches, champion WR 49% = no
measurable gain) found most of the 45-weight table untrainable, so the AI got
restructured rather than re-tuned:

- **Weight table pruned 45 → 15** (`AI_WEIGHT_DEFAULTS`, schema 12). Deleted
  outright: the 7 `jump*` weights + `enemySpawnZonePenalty` — referenced by NO
  code anywhere (phantoms from a removed jump-action system). Frozen as
  constants in ai.js `AI_TUNE` (hand-tunable design knobs, trained values):
  everything pinned at a range edge or flat across every experiment
  (mpPotionPriority, towerLow/Mid/Clear push, marked/hourglass target bonuses,
  whiffRiskPenalty, reshape*/move-height/fly* family, recall, earlyExplore,
  safeAllyProximity, hgCarrierFleeAdv, level mods). Trainable keys that remain
  all have a live code path and room to move; `engageAdvantage` range widened
  to [-1.0, 0.3] (gen-100 slammed the old floor twice), `comboSynergyBonus`
  max 25→40 (kept leaning on the ceiling), `hgSeekPriority` default 0→8.
- **Dead code fixed**: `nearLevelUpBonus`/`levelAggressionMod` gated on
  `unit.level`/`g.xpForLevel` which never existed — never fired once. Now use
  `getUnitLevel`/`getXPProgressPct`/`xpProgressionActive` (exported), apply in
  progression modes only. Also `c.type === 'tower_attack'` in the final
  chooser (real type `attack_tower`) — the "winning → press tower" bonus
  never fired; fixed.
- **pickMoveGoal is now an intent layer** (the XCOM shape): every applicable
  goal (ctf/hotspot/domination/nexus/hg/tower/defend/retreat/engage/explore)
  is pushed as a scored candidate and argmax wins — previously a first-match-
  wins if/return ladder where branch ORDER decided and several weights were
  unreachable. Two deliberate behavior changes: Domination zones stay a
  candidate mid-fight (−15 when enemies visible) instead of being abandoned
  the moment a fight starts; TDM hunt scores 16 (below retreat 20) at combat
  disadvantage so outnumbered units stop feeding kills. Chosen intent is
  stamped on `unit._aiLastIntent` for debugging.
- **CPU difficulty** (`window._ewSetAiDifficulty('easy'|'normal'|'hard')`,
  persisted `ew-ai-difficulty-v1`, UI in pause-menu Controls tab + main-menu
  Settings): capability ladder, zero stat cheats. Easy = stock ai.js only
  (ainew focus-fire/press/CC overlay bypassed), no combos, no press-refund
  scoring, softmax-samples among top-3 candidates. Normal = unchanged trained
  AI. Hard = objective persona — `_OBJECTIVE_INTENTS` movement goals ×1.3 so
  it presses towers/zones/hourglasses/flags instead of kill-trading (the
  gen-100 self-play optimum is kill-trading; Hard deliberately overrides it
  for pressure). AI-vs-AI harnesses (devAutoSim) always run at normal so
  training/strength-test numbers stay comparable.
- **Trainer statistics fixed**: the 55%-WR "lean" adoption tier is gone (at
  n=60 that's inside one sigma of a coin flip — it random-walked the champion;
  healPotionHpPct went SPRT-high gen 4 and SPRT-low gen 96). Only SPRT calls
  or ≥60% full-batch adopt now. Persistence bug fixed: `_finalizeExperiment`
  saved the finished experiment as `current`, so every reload replayed and
  re-adopted it (the gen 60-64 "Mana Potion ×5" ghost generations); saves now
  happen after the next experiment is staged + progress persists per match.
  Campaign `_challengeAiMult` no longer scales `noMult` threshold weights
  (heal %/engage advantage — scaling those is non-monotonic in difficulty).
- Old `ai-weights-v11` localStorage is orphaned by the schema bump (defaults
  ARE the gen-100 champion, so nothing is lost). Weight import skips unknown
  keys, so old export JSONs still load partially.

## FLYER MOVEMENT WYSIWYG: takeoff folded into doMove + grounded-flyer jumps (2026-07-16) — battle.js, hud.js, ui.js, online.js, index.html
Token `20260716h`. User bug: flyer move preview showed a destination, the click
took off (burning 1 AP) and then the move failed / landed somewhere else.
Root causes + fixes (all four had to land together):
- **getMoveTiles takeoff fan-out was a hand-rolled scan** (flat cost 1/tile, no
  `objectBlocksEdge`, no diagonal corner-cut check, altitude = raw
  `getMinFlyingZ` ignoring the collision-climb doAltitudeChange does). Now it
  resolves the REAL takeoff altitude via shared `_resolveTakeoffZ(unit)`
  (battle.js, above canChangeAltitude — also used by doAltitudeChange), parks
  the unit there and RECURSES into getMoveTiles' own airborne scan, so teal
  tiles are by construction exactly what the post-takeoff move can reach.
  Columns already walk-reachable are skipped (1 AP beats 2).
- **Takeoff now happens INSIDE doMove**: a `_takeoff` matched tile triggers
  doAltitudeChange('ascend') + re-entry (battle.js doMove, right after the
  z-matching block). clickTile / hud "Take Off + Move" card simplified to plain
  doMove calls; the old two-step in clickTile ran doAltitudeChange guest-locally
  ONLINE and desynced (doAltitudeChange was never relayed!). online.js now also
  wraps doAltitudeChange (engine-wrapper pattern) + dispatcher case for the
  standalone Take Off / Land menu verbs.
- **Grounded flyers can JUMP now** (user request): getJumpTiles/doJump only
  reject AIRBORNE flyers. Main-scan climb legs are `_jump` for everyone —
  previously a grounded flyer's climb tiles were mislabeled `_takeoff`, and the
  executor's real takeoff (min clearance 2) could never land on the previewed
  ground surface.
- **findMovePath empty-path teleports**: an airborne dest z is route-derived
  (clearance clamps), so caller z vs search z could disagree → `[]` → the unit
  SLID/teleported instead of flying. findMovePath now falls back to the
  cheapest reached node at the dest column for airborne movers.
- Visuals: doAltitudeChange tweens the rise/descent via ThreeAnim.walkPath
  (1-node path) instead of teleporting to altitude; takeoff+move prepends the
  vertical rise to the glide via `state._takeoffRiseFromZ` (set by doMove,
  consumed once by animateWalkPath, 3D renderer only, added to online.js
  serialize skip-list). Hover preview for teal tiles draws rise+glide at
  flight height from the same `_resolveTakeoffZ` sim, ghost at the real
  airborne z.
- Also fixed: 2-AP walk+walk executor (and its hover/ring-2 previews) took
  ring-2 `_jump`/`_takeoff` tiles on faith — could slide a flyer to altitude
  without paying/animating the takeoff. All three now filter to plain walks.
- Gotcha for future sessions: ANY divergence between a preview scan and the
  executor's re-scan = player betrayal. Prefer "simulate by mutating unit.z +
  reuse the same function" over duplicating Dijkstra loops.

## DAMAGE FORMULA REWORK: capped multiplier product + range profile + passives audit (2026-07-16) — battle.js, ui.js, index.html
Token `20260716a`. The damage pipeline is now explicitly two halves:
- **Caster side — `computeSpellBase(spell, spellPower, {baseDmg, floor, variance})`**
  (battle.js, right above `_applyDamageSpellHit`): replaces every hand-rolled
  `max(32, dmg + spellPower + randInt(40)−16)`. Variance is now SYMMETRIC
  `±SPELL_DMG_VARIANCE` (=8, was −16…+23 ≈ ±13% swing) — flavor only, per the
  no-big-RNG design goal. Basic attacks (doAttack, RT arena, tower/turret
  swings) use the same ±8. Floors preserved per site (16/24/32).
- **Defender side — `applyDamageToUnit` rework**: all offensive multipliers
  (STAB×matchup, high-ground, RANGE PROFILE, `bonusVsStatus` combo, elemental
  combo/zodiac resonance) now ACCUMULATE into one product `_offMult`, capped
  at `MAX_OFFENSIVE_MULT = 3.0`, applied ONCE **before** armor. Previously the
  elemental layer multiplied the post-armor number (defense evaporated on the
  biggest hits) and the stack could compound past ×5 → guaranteed one-shots.
  Penalty products (<×1) are deliberately uncapped. Marked is now a flat rider
  added AFTER the product (card value = hit value). Defender height advantage
  (−5/step) moved to the armor stage so it stays truly flat.
- **🎯 RANGE PROFILE (new, deterministic — damage, NOT accuracy)**
  *(SUPERSEDED 2026-08-15 — see the top entry: now a pure falloff, max at
  dist 1, and the Sniper inversion/Bullet Drop passive is deleted)*:
  `getRangeDamageMult(source, target)` (battle.js, next to the HIGH_GROUND
  consts; exported on GAME). Applies to basic attacks AND spells; skipped for
  `damageType 'dot'` and `opts.noRangeMult` (turret shots, traps/mines,
  bombs/explosion objects, terrain conduction/oil/crystal reactions, laser
  beams/lattice, censer lashback, block-erupt — anywhere caster distance is
  meaningless). Callout over the attacker.
- **Passives audit** (data.js JOB_PASSIVES text vs code) — wired the missing:
  Bulwark (Warrior −8 flat, armor stage), Brute Force (Raider basic ×1.2, TB
  + RT), Arcane Surge (`getJobPassiveSpellBonus` +8 into both spellPower
  assemblies), Grace +2 heal/revive range + Crescendo Lullaby +1 (both in
  `getEffectiveSpellRange`), Crescendo ally-buff +1 turn (applyStatusPayload,
  next to Third Eye), Tinker turret +1 range (TB + RT deploy) & Repair ×1.2.
  Already coded before: Deadeye (+1 SPD via JOB_MODIFIERS), Grace +24 heal
  (map.js healBonus), Field Operative, Third Eye, Green Thumb, Riposte,
  werewolf Nocturnal (sleep affinity → getEffectiveAttackBonus).
- **Forecast parity**: ui.js `_estimateBasicAttackDamage` /
  `_estimateSpellDamage` mirror the new pipeline (capped product, range mult,
  Brute Force, Bulwark, Arcane Surge, known bonusVsStatus) so the confirm-step
  preview stays "the contract if it lands".
- **Online**: all engine-side (host-authoritative); feedback rides the same
  relayed primitives as the existing HIGH GROUND callouts. No new state keys.

## GUARD+OVERWATCH & CONFIRM DAMAGE FORECAST (2026-07-15) — battle.js, ui.js, hud.js, online.js, three-renderer.js, styles-animations.css
Two tactical-JRPG staples, kept deliberately simple (token `20260715j`):
- **Guard now includes Overwatch** (the XCOM reaction shot, folded into the
  existing 2 AP Guard stance instead of a new verb). `doGuard` (ui.js) sets
  `unit._overwatchArmed = true` next to `_guardCounterBonus`; new
  `checkOverwatchTriggers(mover)` + `_fireOverwatchShot` (battle.js, right
  above doMove) fire ONE reaction shot at the first ENEMY that *finishes* a
  move or jump inside the guardian's attack range. Hooks: doMove (next to
  checkTrapTrigger) and `_doPostJump`. Gates mirror a real attack: combatDist
  ≤ getEffectiveRange, `isRangeBlockedByTerrain` LOS, `isInVision` fog, and
  camouflaged (`invisible` w/o `marked`) movers slip past. Damage =
  `getCounterDamage` (same reduced formula as melee counters: no crit, no
  dodge), XP_COUNTER, physical, via applyDamageToUnit. Disarmed by firing,
  by the 'guarding' status ending, and at the same three round-reset sites
  that zero `_guardCounterBonus` (search `_overwatchArmed = false`).
  - **Deliberate scope**: triggers on move END only (not mid-path pass-bys) —
    predictable, readable, no walk-anim interrupts. Forced displacement
    (push/pull), teleports and flight altitude changes do NOT trigger it.
  - **Online**: engine-side ⇒ host-authoritative like traps; speaks through
    relayed primitives (showFloatingTextForUnit→floating-text, playSfx→sfx,
    HP via state-sync). The projectile/attack anim is host-local — same
    parity level as melee counters. ALSO: `doGuard` was never wrapped in
    online.js (guest Guard ran locally and rolled back on the next sync — a
    real desync bug); it now has the standard guest-emit wrapper + a
    `doGuard` case in the game-action dispatcher.
  - AI: ai.js already calls `g.doGuard` — AI guards auto-arm overwatch. The
    AI does NOT yet path around enemy overwatch (future: feed into threat map).
- **Confirm-step damage forecast** ("the contract if it lands"): while a
  target is armed for confirm (`state.pendingTarget`, both hover-arm and
  click-arm), the slice of HP the action would remove **blinks white** on
  (a) the target's 3D nameplate HP bar and (b) the target-drum row's HP bar,
  plus a red `≈−34` chip on the armed blade. Deliberately does NOT reveal
  dodge/counter/crit — risk stays (author's design call).
  - ui.js: `_estimateBasicAttackDamage` (new, mirrors doAttack's roll at the
    randInt midpoint +4) + `predictDamageToUnit(attacker, target, spell?)`
    (wraps `_estimateSpellDamage`/the new attack estimator, then status
    damage-taken mults + shield soak + clamp to hp; 0 for invulnerable) +
    `getPendingDamagePreview()` (resolves pendingTarget → {unitId, dmg,
    lethal}, memoized; on `window`). Spells use `pt.tool || selectedTool`;
    non-damaging spells/allies → null.
  - three-renderer.js: `_updateDmgPreviewPlates()` runs EVERY frame (right
    after `_updateSanctuaryWallPulse()`) because pendingTarget doesn't bump
    the unit serial — `_patchPlateStats` alone can't drive it. Injects/
    removes a `.tp-dmg-preview` div in the plate's HP bar (inserted before
    `.tp-bar-num` so the number stays readable).
  - hud.js: `_hrlgTargetBlades` computes `previewDmg` for the pending blade;
    `HorologeBlade` renders `.hrlg-thp-preview` inside `.hrlg-thp`.
  - CSS: `.tp-dmg-preview`/`.hrlg-thp-preview` + `dmgPreviewBlink` keyframes
    in styles-animations.css (global sheet — reaches plate DOM and drum).
    Lethal forecast tints kill-red (`.dmg-preview-lethal`).
  - Viewer-local by construction: pendingTarget is in the serialize skip
    list AND `_guestUIKeys`, so the preview never syncs (RULE #2 safe).
  - Known v1 limits: single armed target only (no AoE splash preview), no
    preview on item/bane throws, Chivalry `_guardedBy` redirect not shown.

## AP ECONOMY REWORK: 2 AP turns + damaging actions end turn + one +2 press + once-per-turn abilities (2026-07-15) — battle.js, hud.js, data.js
The turn economy changed from "3 AP, everything costs 1-2" to:
- **`UNIT_MAX_AP = 2`** (battle.js). Moves still cost 1 AP each (max 2 moves/turn).
- **Any attack or DAMAGING spell cast ENDS the turn**: new `spendAllAP(unit)`
  (next to `spendAP`) zeroes the pool. Converted sites: doAttack ALL branches
  (unit, tower, mirror, turret, deployed obj, seed, tree chop, terrain smash),
  doSpell `finishAction` (gated on `spellDealsDamage`), the early
  spell-vs-turret/deployed paths (~line 1570), doComboAttack (initiator;
  partner still pays 1 from its own pool), doEntropyStrike.
- **NON-damaging spells/abilities do NOT end the turn** — they spend their
  normal apCost, so heal-then-move and buff-then-attack work.
  `spellDealsDamage(spell)` (battle.js, next to spendAllAP) = any of
  dmg/hitDamages/dotDamage/dashDamage set, OR kind ∈ `_PRESS_SPELL_KINDS`.
  Items, banes, scanner, ping, inspect, detonate, build/reshape, altitude,
  WASD 2-tile move, nexus channel also remain fixed-cost (1), non-ending.
- **Every spell/ability is once per turn** (implicit 1-turn cooldown, basic
  attacks exempt): `unit._spellsUsedThisTurn` map, set by
  `_markSpellUsedThisTurn` in finishAction + the early cast paths, enforced
  as `'Used this turn'` in `getSpellBlockReason` (so every menu greys it and
  doSpell/canAffordSpell/AI/repeat-queue all reject it — you can't recast
  the nuke a press just refunded, or double-heal). Cleared wherever the
  other turn flags reset (blitz turn start ×2, gauntlet reset, round reset);
  syncs to the guest automatically (unit fields serialize wholesale).
- **Press = one +2 AP burst, then entropy**: `PRESS_REFUND_AP = 2`,
  `PRESS_MAX_BONUS_AP = 2` → the turn's FIRST weak/crit press refills the
  whole bar (+2 at once); every later press overflows through the existing
  `pressOverflowAP` vent into the Entropy Gauge (applyPressTurn's cap math
  handles this unchanged). Max 2 attacks per unit per turn, by construction.
  WEAK_CRIT still "wants" 4 → the extra 2 vents to entropy on the first press.
  Feedback popups are now dynamic (`+2 AP!` / `⚛ ENTROPY!`) and ride the
  existing `floating-text` relay → guest parity free.
- **ON FIRE kill reward** no longer refunds +1 AP (it would be wiped by the
  turn-ending spend); it always vents `onFireOverflowAP` entropy instead.
- No ability costs >2 AP anywhere (data.js max apCost is 2; apCost-2 spells
  now require a full bar — you can't move first). hud.js pip `baseAP` and the
  `getUnitMaxAP` fallbacks (battle/hud) updated 3→2. `AP_BONUS_LEVELS` was
  already empty so max AP is exactly 2.

## MENU NAV: no uninvited / all-grey submenus (2026-07-15) — battle.js, ui.js, hud.js
User report: quick-casting a bane off the enemy menu (click werewolf → bane row)
dumped them into the ITEMS submenu afterwards — a menu they never opened, with
every remaining item greyed out (heal potion at full HP) — forcing back-out
clicks. Root cause: `doItem`'s two tails (bane branch + shared potion/scanner
tail) set `state.actionMenuView = 'items'` UNCONDITIONALLY when the unit could
still act, unlike doAttack/doSpell which restore the PREVIOUS view. Fixes:
- **battle.js `doItem` (both tails) + ui.js `useStimItem`**: return to 'items'
  only when the item was armed FROM the items submenu (`actionMenuView ===
  'items'` at resolve time — quick-cast and clock-slot fires leave it 'root')
  AND `anyUsableItemNow(unit)` — else land on the root verbs. Side benefit:
  a guest-initiated remote doItem no longer forces the HOST's menu to 'items'.
  **SUPERSEDED 2026-10-18 (mondo: "after i use an item it should take me back
  to the beginning of the action menu, not stay in the items menu")**: every
  item use (doItem's scanner / capture-door / bane / shared tails, useStimItem,
  usePanacea) now lands on 'root' unconditionally; online.js's guest doItem
  wrapper calls `_guestMenuToRoot()` after its emit. Don't bring the stay-in-
  Items rule back.
- **New probes `anyUsableItemNow` / `anyCastableSpellNow`** (battle.js, next to
  `canUseItemNow`): "would this submenu have ≥1 live row?" The spell probe is
  cooldown/guard-aware (canAffordSpell + getSpellMpCostFor) and covers race
  abilities + move-then-cast reach, mirroring `_hrlgSpellBlades` availability.
- **NEVER open an all-grey submenu**: `chooseActionMenu` (ui.js) now refuses
  'spells'/'items' with an error blip + log line when the probe fails. The root
  ITEMS blade greys with 'Nothing usable' (not just 'Empty'); the ABILITIES
  blade lost its `forceLive` (was: grey-but-clickable to read reasons — user
  explicitly wants it unopenable instead; the one-word sub reason stays). The
  hud.js abilities-button probe now folds in `canAffordSpell` and uses
  `anyCastableSpellNow` so button state always agrees with the gate.
- **Post-action returns gated the same way**: doSpell's finishAction falls back
  to the spellbook only if `anyCastableSpellNow`; doAttack re-arms
  'attackTargets' only if `attackHasReachableTarget` and returns to 'spells'
  only if something is castable — otherwise root. (Staying ARMED on the same
  still-affordable spell is unchanged.)
No new state fields, no new relayed moments — menu state is viewer-local (in
the `_serializeState` skip list), so no online.js changes needed.

## ONLINE PVP PARITY PASS (2026-07-14) — online.js, battle.js, CLAUDE.md, index.html
User report: P2 (guest) never sees the "Your Turn"/"Opponent's Turn" sweep, guest
camera followed P1's units (position leak under fog), and basic attacks played the
full cinematic action cam on the guest. Root causes + fixes (see CLAUDE.md RULE #2):
- **Turn sweep missing on guest**: `showPlayerTurnAnnounce` fires only inside the
  host-side blitz engine (`_continueBlitzWithUnit_impl`) and was never relayed
  (unlike showTurnBanner/showRoundBanner). Now wrapped in online.js → host emits
  `relay {type:'player-turn-announce', player, unitId}`; guest handler replays it
  (label recomputed from the guest's own viewpoint). NOTE: the persistent
  `turnBannerOverlay` card is CSS-hidden (hud.js `.turn-banner-overlay.visible
  {display:none}`) — the SWEEP (`playerTurnAnnounce`) is the visible banner.
- **Camera leak**: the guest state-sync handler snapped the camera (+selection) to
  the host's newly-active blitz unit gated only by `_shouldCameraFollowUnit`, whose
  fog check was `_isUnitVisibleToViewer` = FLAT awr-Manhattan radius that sees
  THROUGH walls — while the real fog renderer uses LOS `computeVisibleTiles`. Both
  `_isTileVisibleToViewer` and `_shouldCameraFollowUnit` (battle.js) now gate on
  `computeVisibleTilesCached(viewer)` — the exact set the renderer draws — and the
  offensive-cam hidden-actor gate uses the same screen-true check. Guest match-start
  focus now frames the guest's OWN unit, never the host's opener. Hidden enemy turns
  leave the guest camera alone (walk/attack relays are already fog-trimmed).
- **Basic-attack cinematic on guest**: the host→guest `camera-events` relay dropped
  `noActionCam`/`_noCinematic` (set by basic attacks, battle.js ~30426), so the guest
  replayed EVERY attack as a cinematic. Flags now relayed + applied. Fallback actors
  in the guest handler also carry the real `srcPlayer`/`tgtPlayer` (was hardcoded
  player:2 = "friendly", which defeated the fog gate when unitFromId missed).
- Architecture reminder: HOST runs the whole engine; GUEST = state-sync mirror +
  explicit relay events. Any new player-facing moment MUST be relayed or the guest
  never sees it — that's CLAUDE.md RULE #2 now.

## LIQUID PASS: tinted-water bogs/ooze + Minecraft flow + oil detonation (2026-07-14) — data.js, sprites.js, map.js, state.js, battle.js, three-renderer.js, ai.js, index.html
Token `20260714a-status-fixes` → `20260714b-liquids`.
- **Tinted water rendering**: `poison`/`poison_bog`/`purple_bog` render as
  PURPLE water, `swamp`/`oil` as BLACK water — same animated fluid pipeline
  as water/deep_water (waves, caustics, glints, shoreline inset). No new art:
  they ride the water textures with a material tint. Registry:
  three-renderer.js `_LIQUID_STYLES` (base texture + tint + per-liquid
  caustic/glint GLSL colors) + entries in `_FLUID_TERRAIN_SET` /
  `_FLUID_DRIFT_3D`; `_buildFluidTopMat` also tints the scrolling wave layers
  (`uWaveTint`) so ripples don't wash the tint back toward blue.
- **New terrain rules (data.js)**: `swamp` ("Black Ooze", was RULE-LESS —
  the Ooze Trail spell created it but it fell back to grass rules/no sprite)
  and `oil` ("Oil Slick"), both moveCost 2. Both are in the map-editor
  Ground palette and appended (append-only!) to the saved-map grid-id list.
- **Minecraft-style liquid spread** (map.js `getLiquidFlowAt(x,y)`, beside
  getHeightAt): DOWNHILL ONLY — a liquid tile spreads runoff onto ground
  STRICTLY BELOW its own level; a pool level with its surroundings is
  contained (existing flat lakes / lava rivers grow NOTHING). Once dropped a
  level the runoff fans across the lower ground but never climbs back up.
  Range from source: water/poison/oil 3 tiles, LAVA 2 (Minecraft's shorter-
  lava ratio; per-family in `_LIQUID_SPREADS`). Lava flow
  BURNS: end-of-turn it ticks the full lava rule (map.js
  applyTerrainTurnEffects swaps the rule; adaptation/flying exempt) and
  knock-ins ignite via battle.js `_isLavaTile` in `_applyKnockbackHazard`.
  DERIVED state — recomputed lazily off `_terrainVersion`/
  `_heightVersion`, never written to boardTerrain, so online clients derive
  identical flow. Renderer: thin fluid slabs (~1/3 step at d=1, thinning to
  ~1/7 at d=3) built at the end of `rebuildTerrain` into `_liquidFlowGroup`
  (removed+rebuilt each pass — rebuilds are incremental), raycast-disabled.
- **Gameplay hooks (battle.js)**: `_isWetTile` (water OR water-family flow)
  now drives soaking (tickWetUnits/_unitIsSoaked), lightning conduction
  flood, knock-in dousing, and `_tileSmothersFire`; frost still only freezes
  REAL water. `_isOilTile` (swamp/oil terrain OR oil flow): fire OR lightning
  → `_reactFireOil` — the whole connected slick (flood cap 40) DETONATES:
  0.9× spell dmg (min 70) to grounded units in it (caster + origin tile
  spared, mirrors conduction), burn 2, oil terrain → scorched + burning
  tiles for 2 rounds. `_elementalTileCastInfo` lets fire/lightning target
  the slick tile directly ("detonates the oil slick").
- **Fall-break (state.js applyFallDamage)**: landing on ANY liquid — source
  or flow, lava included — negates fall damage entirely (`💦 SPLASH!`);
  lava/deep-water hazards still bite via their own effects.
- AI: shove-into scoring counts purple_bog/swamp/oil like poison (+12).
- 2D fallback renderer draws swamp/oil with the plain water sprite
  (untinted) — known cosmetic limitation; flow slabs are 3D-only.

## WEAPON GLB SPELL PROPS + sword/idol cinematics (2026-07-13) — three-vfx-effects.js, three-renderer.js, index.html
Token `20260713a-lvl100` → `20260713b-weapons3d`. Nine Meshy prop GLBs the
owner uploaded to R2 **`Assets/weapons/`** are now real spell props.
- **Loader** (three-vfx-effects.js, above `_sigBuildSword`): `_WPN_MODELS`
  registry + `_wpnLoad/_wpnReady/_wpnInstance(key, targetLen, opts)`. Loads
  once via `THREE.GLTFLoader`, caches, clones per cast; clone geometry is
  SHARED (`geometry._ew_shared = true` — `_sigRun`'s disposer and the
  renderer's projectile teardown skip it), materials cloned per instance so
  `setFade(f)` works. Models are normalized by bounding box: axis `'z'` = long
  axis swung onto +Z (guns/jet/arrow/football), `'y'` = kept upright, scaled
  by height (sword/cauldron/crystal ball). The scene is LIT (three-post sun/
  hemi/ambient) so GLTF PBR materials render as-is, like unit models.
  Cache pre-warms 3.5s after boot. NOT covered by the `?v=` token — to change
  a weapon GLB in place, rename the file (auto cache-bust).
  - Kill-switch: `window.EW_DISABLE_WEAPON_GLB = true` (both files).
  - Orientation fix-ups WITHOUT a code edit (Meshy exports vary; I could not
    open the GLBs from this sandbox — cdn is proxy-blocked — so long-axis
    detection is a heuristic): `window.EW_WPN_TWEAK = { sword: { rx: Math.PI,
    ry: 0, rz: 0, s: 1.2 } }` per key, or bake a `tweak:{}` into _WPN_MODELS.
    Verify in-game: jet nose forward? sword tip down during the plunge?
    arrow head forward? If a model flies backwards set `ry: Math.PI`.
- **Swapped to GLB (procedural/sprite kept as loading fallback)**:
  - Jet flyover (`_fireDescent` `fo.sprite==='f22'` → GLB flyby with bank
    roll + twin afterburner glows): nuke / sharedNuke / raceArtilleryStrike.
  - Crystal ball (`_sigCrystalBall3D` — GLB orb, procedural stand+glass only
    as fallback; vision fog/spark layers unchanged).
  - Guns (`_sigBuildGun`): revolver + NEW kinds `pistol`/`plasma` are GLBs;
    **sniper & shotgun stay procedural** (owner call). New `_SIG_GUN_FOR`:
    mark1 + raceSuppressingFire → pistol; raceClassifiedWeapon (MIB) +
    raceStunRay (barbarella, got a new `_bolt_elec` wiring) → plasma.
  - Football: three-renderer.js `startProjectileTween` supports `_PROJ_MODELS`
    GLB projectiles ('proj-football': spiral spin around the flight axis, nose
    follows the lob arc). First throw of a session may still be the PNG (GLB
    warms on boot + first use). All QB spells ride this via the existing
    `projectileOverride`/UNIT_ANIM_OVERRIDES — no data.js change.
- **New signature cinematics** (`_spell3DGeometry` + SPELL_MAP wiring block
  next to the raceCannonball arsenal wiring):
  - **King Arthur**: raceExcaliburStrike → `_sigExcalibur3D` (master-sword GLB
    rises blade-down from lady-of-the-lake circles, hangs, slams: gold pillar,
    crescents, shock ring; fallback = gold `_sigStandSword3D`). raceRoyalDecree
    → `_sigCrown3D` gold crown + sacred rings.
  - **Robin Hood**: racePrecisionShot/raceSplittingArrow (bolt hook
    `_SIG_BOW_FOR` in `_fireBoltMapped`) → `_sigBowShot3D` spectral longbow
    draws + looses the REAL arrow GLB; raceArrowRain → `_sigArrowRain3D`
    GLB-arrow volley raining into the diamond.
  - **Shaman/Witch**: raceHerbalRemedy + raceAyahuascaRetreat →
    `_sigCauldron3D` cauldron GLB bubbles then boils over into a gas cloud
    (green herbal / violet ayahuasca palettes).
  - **Swordmaster class** (was 100% generic): crossSlash X-combo, swordBeam →
    `_sigSwordWave3D` traveling crescent (hooked inside `_fireBeamMapped`,
    new `swordBeam_beam` def), lungingStrike burst, bladeWaltz →
    `_sigBladeWaltz3D` 3 orbiting hologram greatswords, parryStance →
    shield ring + `_sigParryBlade3D`, zantetsuken → `_sigIaiCut3D` master-sword
    iai draw-cut with the DELAYED cut (flash/shock fires after the sheathe).
  - **Swordfighter race**: REWORKED 2026-07-13 (see the "SANTA + SWORDFIGHTER
    REWORK" section below) — the old raceCrescentCut/raceIdolEncore/
    raceSpotlight kit and its wiring are gone.
- **Future 3D models that would slot right in** (wishlist for the owner):
  longbow (replace the procedural spectral bow), shotgun + sniper rifle
  (finish the firearm set), witch broom, cannon (replace procedural pirate
  carronade), shield/heater shield (knight kits), spear/trident (valkyrie,
  mermaid, poseidon beats), scythe (necromancer/reaper), boomerang, katana +
  saya (zantetsuken deserves its own blade + sheathe), guitar (bard/idol),
  syringe (mad scientist), UFO saucer (replace procedural `_sigBuildUFO`),
  tomahawk missile (artillery descents), treasure chest (pirate plunder),
  hourglass (machine elves), voodoo doll (curse kits).

## SANTA + SWORDFIGHTER REWORK (2026-07-13) — data.js, battle.js, state.js, three-vfx-effects.js, index.html
Token `20260713k-arthur-necro` → `20260713l-santa-sword`.
- **Santa Clause** (RACE_ABILITIES, data.js): DELETED raceGiftOfHealing +
  raceChristmasSpirit (no more support kit). raceSleighDash is now a DAMAGE
  spell — `kind:'dash'` (existing charge mechanic: 70 path damage, 120 on the
  landing tile, destination occupant knocked aside), range 4, cost 25.
  raceLumpOfCoal + raceNaughtyList + raceBlizzardPresent mechanics unchanged.
- **Swordfighter** (RACE_ABILITIES): DELETED raceIdolEncore, raceFlashStep,
  raceSpotlight, raceCrescentCut. New kit: raceSadBackstory (self buff, +2 ATK
  stages), racePlotArmor (self buff, +2 DEF stages), raceBlessedBlade (holy
  3×3 melee aoe, replaces Crescent Cut), raceToBeContinued (range-3 unit mark,
  190 dmg, rides the Headshot `delayedMark` pipeline with
  `requireVision:false` + `markDelayRounds:1` → strike auto-lands at
  end-of-round detonation phase, tracks the target wherever they move).
- **Generic delayed-mark flavor hooks** (battle.js `_castLaserMark`): new
  optional spell fields `markFloatText` (floating text over the target),
  `markLogText` ('{target}' placeholder), `impactSfx` (state.js
  `_detonateDelayedSpell` plays it instead of the hardcoded 'gun').
  `_castLaserMark` also fires `_spell3DGeometry['<id>:mark']` at cast, and the
  dash kind fires `_spell3DGeometry['<id>:dash']` at the landing tile — both
  via `ThreeVFXEffects.fireGeometry`, no-ops when unregistered.
- **New signature VFX** (three-vfx-effects.js):
  - `_sigNaughtyList3D` — parchment scroll (REAL `terrain/parchment.png`
    texture) on wooden rollers unfurls over the victim, ink lines, blazing
    red ✗ stamp + ember spray. Fires on raceNaughtyList impact intent (new
    `raceCurseOfDecay_impact` mapping on top of its `_bolt_unholy` bolt).
  - `_sigPresent3D` — 3D wrapped gift (box + gold ribbon + lid + bow knot)
    drops, squash-bounces, rattles, blows its lid; blizzard shards erupt
    620ms later (raceBlizzardPresent aoe geometry).
  - `_sigFlashbackTint` — full-screen B&W/sepia memory grade: animates a CSS
    `filter` on `#threeCanvas` (fade→hold with old-film flicker→fade) + DOM
    vignette. One at a time (`_sigFlashbackActive`); no-op in 2D renderer /
    devAutoSim. Used by raceSadBackstory (spotlight + rising motes) and both
    To Be Continued beats.
  - `_sigToBeContinuedBanner` — the manga end-card "⬅ To Be Continued" DOM
    banner slides in bottom-left on mark cast. Detonation beat = flashback +
    `_sigIaiCut3D`, impact mapping `dragonSlash_impact`, sfx
    'physicalAbility'. Sleigh Dash landing: speed burst + ice shock ring +
    ice-shard/sparkle spray + pale screen flash (`raceSleighDash:dash`).
- AI needed NO changes: 'dash' and 'buff' kinds already scored, and
  delayedMark rides `kind:'damage'` exactly like Assassinate.

## JOB/RACE REWORK: Swordmaster + Tank/Assassin renames + 3D batch (2026-07-13) — data.js, battle.js, ai.js, ui.js, map.js, sprites.js, index.html
Token `20260712m` → `20260713a`.
- **Display renames, NOT id renames**: job 'Warrior' displays "Tank" and
  'Agent' displays "Assassin" via `JOB_DISPLAY_NAMES` (data.js) — same
  mechanism that shows Raider as "Bruiser". Internal ids unchanged everywhere
  (saves, online protocol, `unit.cls` checks, AI tables) — never rename the
  ids themselves. 'men in black' `labelFemale` = "Intel Spy" (was "Glowie";
  R2 portrait file is still glowie.png — path only).
- **New job `Swordmaster`** (melee duelist, move 4 / spd +2 / range 1): wired
  in JOB_ARCHETYPES/JOB_MODIFIERS/CLASS_TEMPLATES/JOB_PASSIVES/
  CLASS_SPELL_LEARN_ORDER (data.js), frontline flag (ai.js), '⚔' icon
  (ui.js), _CCC_JOB_NAMES 'Blade' (map.js), JOB_FOLDER_MAP → knight art
  (sprites.js), accessory/spell prefs in BOTH optimizeLoadout blocks
  (battle.js). Passive **Riposte** (35% counter, counters at 60% ATK) is live
  in battle.js getCounterChance/getCounterDamage. Kit (new spells, school
  'Swordmaster'): crossSlash I, swordBeam I (line), parryStance II
  (shield+DEF), bladeWaltz II (self-AoE), lungingStrike II (chargeToTarget),
  zantetsuken III (ignoreArmor).
- **Swordmaster races**: new race `swordfighter` (human, female-only pop-idol
  duelist; full table wiring + 4 racials incl. Idol Encore warCry and
  Spotlight mark), plus pirate, king arthur, skeleton, valkraye.
- **Tech spells left the Assassin pool**: empBurst + magnetMine are Engineer
  school/classRestriction now (appended to Engineer learn order); machine
  races robot/android/droid got a shared `SHARED_EMP_PULSE` racial instead
  (cyborg already had EMP Grenade). Assassin kit backfilled with new
  poisonDart II + assassinate III (sneakBonus finisher).
- **Other job moves**: cyclops + juggernaut → Tank (juggernaut RACE_CLASS →
  'tank'), super sentai → Freelancer.
- **3D batch (RACE_MODELS_3D female entries)**: zombie (Zombie_Idle/Walk lib-1
  gait + Zombie_Scratch, claw basics), swordfighter (Sword_Idle +
  Sword_Regular_Combo), fallen angel (magic basics). All three races added to
  ACCT_STARTER_UNITS (3D-only gate unlocks them).

## 50→1000 HP level curve (2026-07-23) — data.js/battle.js/state.js/ui.js
Token `20260723h` → `20260723i`. Owner request: ~50 HP at level 1, ~1000 at
level 100 (Mystery Dungeon units were starting with full classic base HP,
~450–660 at level 1). The dormant `levelScale()` chokepoint plumbing (kept
guarded everywhere since the ×24 rollback) now does the work, as a
DOWN-scaler:
- **`levelScale(L)` = `EW_SCALE × (EW_L1_FRAC + (1−EW_L1_FRAC)×((L−1)/99)^1.35)`**
  — 0.05 at level 1, exactly 1 at level 100. PvP (level-normalized to cap)
  resolves byte-identical to before.
- **Max HP** = `(baseHp + 360) × levelScale(L)` (`levelStatGains(level, baseHp)`
  — the HP "gain" is a NEGATIVE delta at low levels; `_recomputeStatsForLevel`
  passes `_baseStats.maxHp` and still preserves flat equip/sec-job bonuses).
  L1 ≈ 40–51 HP, L5 ≈ 50–64, L100 ≈ 805–1020 (unchanged). MP/atk/def/mdef/int
  keep the classic additive growth (MP costs are flat, so MP pools must NOT
  compress; atk/def stay base-magnitude — resolution scaling handles it).
- **Damage/heal/shield chokepoints re-armed**: the `_srcLvl > 1` guards in
  `applyDamageToUnit`/`applyHealingToUnit` became `>= 1` (levelScale(1) is
  0.05 now, level-1 casters MUST scale). Same-level combat deals the same %
  of HP at every level.
- **MP restores un-scaled** (supercharge +25, shrine mpAmount) — pools aren't
  compressed. Potions already percent-based (untouched engine-side).
- **Flat floors brought into level band**: burn/poison/drowning ticks got
  `scaleByTargetLevel: true` (data.js STATUS_DEFS); seed/tree-aura minimums
  (10–16) and building-collapse minimums (40) scale via `_lvlScaledMin`/
  inline levelScale. Fall damage was already pure percent.
- **Previews now truthful at low level**: `getPreviewEffect`,
  `_estimateSpellDamage/Heal`, `_estimateBasicAttackDamage` (ui.js) mirror
  the engine's caster-level damage / target-level mitigation scaling; potion
  previews fixed from stale flat 96/40 to the real percent amounts.
- ai.js `_aiKillHp` / ainew.js already divide by attacker levelScale —
  direction-agnostic, no change needed. Towers via `_towerLevelScale`
  (MD/campaign = party level) also inherit the compression automatically.

## Level 100 REBALANCE — classic magnitude restored (2026-07-12) — data.js/battle.js
Token `20260712l` → `20260712m`. Owner rollback of the ×24 magnitude: MP was
effectively free in PvP (pools ×24, spell costs flat) and spell cards showed
base numbers while dealing thousands. New model (WYSIWYG):
- **`EW_SCALE = 1`** (data.js) ⇒ `levelScale() ≡ 1` — every resolution-time
  damage/heal/shield/DoT/tower/AI multiplier (all still guarded in
  battle.js/ai.js/ainew.js/state.js/map.js) is now an exact no-op. Spell card
  number == damage dealt, at every level. Towers back to flat 2500 HP
  (scoring is percent-of-tower so unaffected).
- **Stat growth is additive again**: `LEVEL_TOTAL_STAT_GAINS`
  (hp 360 / mp 108 / atk 58 / def 52 / mdef 43 / int 43 = column sums of the
  retired Lv2–10 `LEVEL_UP_GAINS` table) × `((L-1)/99)^1.35`, applied by
  `levelStatGains()` (data.js) via a rewritten delta-based
  `_recomputeStatsForLevel` (battle.js) that preserves equipment/sec-job
  bonuses sitting on live stats. Level 100 == the old level 10 statline
  (~850–1000 HP, base+108 MP), so flat spell damage AND flat MP costs stay
  balanced at every level — the classic game's own property. atk/def/mdef/int
  now grow with level again (they didn't in the ×24 model).
- **AP fixed at 3**: `AP_BONUS_LEVELS = []` (was [40,80]; battle.js fallback
  also emptied). No unit ever exceeds `UNIT_MAX_AP` (3).
- Potions stay percent-of-max (30% HP / 35% MP) — scale-proof either way.
- Drops 1–2 below are kept for history; their "×24 scaled space" descriptions
  no longer apply at runtime (the code paths remain, multiplying by 1).

## Level 100 system — Drop 2 (2026-07-12) — data.js/battle.js/map.js/state.js/ui.js/hud.js
Token `20260712k` → `20260712l`. World objects + the XP economy join the
level-100 magnitude space (Drop 1 below covers the core model).
- **Towers**: `TOWER_MAX_HP`/`TOWER_DEF` stay level-1 bases (2500/15) in map.js;
  every instantiation now uses `_towerHp()`/`_towerDef()` = base ×
  `levelScale(matchLevel)` (`_towerLevelScale`: PvP = LEVEL_CAP, campaign/MD =
  max `partyMeta[1]._campaignLevel`). The doAttack tower block scales the
  attack roll by the ATTACKER's level to match → tower TTK unchanged. Arena/
  domination tower-damage points are now **percent-of-tower** (full tower =
  250 pts × `towerDmgPer10`) in battle.js ×2, ui.js ×2, hud.js ×2 — invariant
  to the scaled HP. Turrets deliberately stay in BASE space (hp AND damage
  taken are base-magnitude; their shots scale by the deploying caster's level
  at `applyDamageToUnit`, with a new `scaleByTargetLevel` fallback for
  orphaned turrets).
- **Weather**: natural storms have no caster, so every weather damage/heal
  site now passes `scaleByTargetLevel: true` (state.js
  `applyWeatherTurnEffects`, homing strikes, battle.js
  `processPendingEarthquake`); bloodRain/tesseract MP gains scale by
  `levelScale(target)`. Caster-summoned weather still scales by the caster
  (sourceUnit wins over the fallback). Flat `statMod`s (-10 DEF etc.) are
  intentionally unscaled — offense/defense stats live in base space.
- **Fall damage** (state.js `applyFallDamage`): flat 8/level → **percent**:
  `maxHp × 0.05 × levels-beyond-grace × massMult` (same 5% knob as building
  collapse). Blowback impact/crush damage scales by target level.
- **XP economy (Pokémon/SMT-style)**:
  - `grantXP` is **fully inert outside progression modes** (`xpProgressionActive`
    = `state.isCampaign || state._mdRun ||
    isProgressionMode(activeMode)`) — PvP XP isn't just capped, it never flows.
  - Kill XP = `computeKillXP(killer, victim)` (battle.js, next to the XP
    consts): per-race base yield `getRaceXpYield(race)` (data.js — derived
    from `CAMPAIGN_RACE_PRICES`, ≈45 fodder → ≈180 apex, hand-tune via
    `RACE_XP_YIELD_OVERRIDES`) × victim level / 14, × Gen-5 level-gap damper
    `((2v+10)/(v+k+10))^4`, +1, ×1.5 for `_isBoss`. Self-corrects toward the
    enemy curve (over-leveled grinding pays ~nothing, punching up pays a
    premium). Simulated vs the challenge curve: player L10@b10, L28@b25,
    L60@b50, L93@b75, caps ≈ b90. Assists = 35% of the assister's own
    computeKillXP.
  - Non-kill trickle awards (damage/heal/buff/round/etc.) scale ×`(1+(L-1)/10)`
    so they fade relative to kills at depth, like Pokémon.
- **Progression pacing**: `generateChallengeLevel` enemy levels stretched to
  the full curve (battle n ≈ level n: [1,2]→[5,11]@10→[18,32]@28→[44,66]@60→
  caps [96,100]); MD floor levels honour optional `MD_DUNGEONS[x].levelPerFloor`
  (default 1 → 10-floor Agartha spans L1–10) and cap at LEVEL_CAP, boss = +1.
- Still open: damage-number `k`-formatting + hit-stop/crit VFX percent
  thresholds; old-save XP migration; party-builder preview shows level-1 stats;
  dormant `BOSS_DEFS` (hellspawn/angel — `handleBossKill` is an empty stub)
  left at base magnitude on purpose.

## Level 100 system — Drop 1 (2026-07-12, latest) — data.js/battle.js/map.js/ui.js/ai.js/ainew.js
Token `?v=20260712j` → `20260712k-lvl100`. Max level 10 → **100** (see
LEVEL100_PLAN.md). Core model (single source of truth in **data.js**):
`LEVEL_CAP=100`, `EW_SCALE=24`, `levelScale(L)` = `1+(EW_SCALE-1)·((L-1)/99)^1.35`
(L1→×1, L50→×9.9, L100→×24).
- **Only max HP/MP scale in-place** (`_recomputeStatsForLevel` in battle.js,
  from a level-1 `unit._baseStats` snapshot taken in map.js `createUnit`).
  Equip/secondary-job max HP/MP go into `_bonusMaxHp/_bonusMaxMp` so a re-scale
  keeps them. atk/def/mdef/int are **left at base** on purpose.
- **All damage/heal/shield/DoT scale at the resolution chokepoints**, not in the
  stat: `applyDamageToUnit` and `applyHealingToUnit` multiply by
  `levelScale(sourceLevel)` (armor/hourglass reduction scale by target level).
  This is why there's no double-scaling and why the AI (which reads raw
  atk/dmg) still reasons in today's magnitude space. Opt-outs: `opts.preScaled`
  (already-percent-of-maxHp callers: collapse/crush, selfHealPct, potions) and
  `opts.scaleByTargetLevel` (source-less DoT tick).
- **Same-level combat at ANY level == today's proportions.** L100 unit HP
  ≈ base×24 ≈ **10.7k–15.8k**. Low-level MD/Challenge is balanced for free.
- **PvP normalized to L100**: map.js `createUnit` PvP branch calls
  `setUnitLevel(unit, MODE_LEVEL_RULES.pvpNormalizedLevel)` (=100). Progression
  modes (`state.isCampaign || state._mdRun`) use `min(campaignLevel, 100)`.
  `MODE_LEVEL_RULES.progressionModes` includes `'endless'` as the future hook.
- **Milestones remapped** (data.js consts): spell shop L10, secondary job L15,
  +1 AP at L40 & L80. Spells unlock via `getSpellUnlockLevel(cls, idx)` (default
  spread `[1,1,5,15,30,45,60,75,90]` onto `CLASS_SPELL_LEARN_ORDER`) — swap in a
  `CLASS_SPELL_UNLOCKS` table later without touching the engine.
- **XP curve**: `XP_THRESHOLDS` regenerated to 100 entries,
  `round(12·(L-1)^1.9)` (L100 ≈ 74k). `getUnitLevel` memoizes on `_xp`.
- **Potions → percent**: `ITEM_RULES.healPotion.healPct=0.30`,
  `manaPotion.mpPct=0.35`.
- **AI**: `estDamage` (ainew.js) now returns level-scaled damage; ai.js lethality
  checks (`target.hp <= dmg`) compare against `_aiKillHp()` (HP de-scaled to base
  space). Team-damage-log comparisons were already in scaled space — left alone.
- **NOT yet done (later drops):** tower/turret/boss HP + objective scoring
  (domination/arena/ctf still use unscaled `TOWER_MAX_HP=2500` → towers die fast);
  damage-number `k`-formatting + hit-stop/crit VFX thresholds (maxed at scale);
  AI weight HP-normalization refinement; old-save XP migration; party-builder
  preview shows base (level-1) stats not the L100 values.

## Horologe → cascading JRPG command panels (2026-07-12) — hud.js only
Token `20260712g` → `20260712h`. The rotating blade DRUM is GONE (focus
window, faded overflow rows, click-to-rotate, `_hrlgSlot` math, bezel-angle
pushers). Full presentation rewrite; ALL game logic / state machine / blade
item model / builders (`_hrlgSpellBlades` etc.) unchanged.
- **Layout**: `.hrlg-rig` is now ONE flex row — `.hrlg-side` identity column
  (206px: crown END TURN/BACK bar → 126px clock → name → Lv·race·job line →
  HP/MP bars → big AP pips → 3 item slots 48px → MAT strip → `.hrlg-push`
  tool rows) + `.hrlg-panels` to its right. NOTHING absolutely positioned
  against magic offsets anymore → the old Build/Channel overlap is impossible.
- **Cascading panels**: ActionMenu builds a `panels` ARRAY (stack), e.g.
  root → spells → targets. Parent panels stay mounted, dimmed (`.hrlg-panel.bg`,
  click = back one level); the LAST panel is active and owns cursor/keyboard/
  wheel/desc-bar. Panel keys are stable (`'root'`, `'spells'`,
  `'aim|spell|<tool>'`…) so going BACK never remounts/re-animates the parent —
  that plus 0.15s row animations (was 0.4s + 40ms stagger) is the responsiveness
  fix. Move/jump aiming shows NO panels (modeLabel + crown only), same as before.
- **Rows**: every row is one-click live; hover = selection (cursor follows
  mouse). Category-tinted spell rows wear their color EDGE TO EDGE
  (`--bc-hi/--bc-lo` gradient over `#0d0d0b`, no fade-to-dark tail) and
  hover/sel GROWS + GLOWS in that color (never washes out). Danger rows
  (END TURN/CANCEL) get red via `--bc*` on `.hrlg-body.danger`.
- **Badges**: ability rows carry ONLY the spell TYPE badge inline
  (`_hrlgSpellBadges` now type-only). Target chip (⟳ SELF/♥ ALLY/⬚ TILE/
  ◎ ENEMY) + PHYSICAL/MAGIC/UTILITY + ⚔ MELEE/⤢ RANGED chips moved into the
  bottom description bar (`_renderSpellDescBar`).
- **Two-line spell rows** (2026-07-13, user request — names were getting cut
  off): any blade with `badges` renders TWO lines (`.hrlg-blade.two`, 56px):
  line 1 = name + TYPE badge (never clipped), line 2 (`.hrlg-brow2`) = the
  `right` chips (damage, MP, AP pips, MOVE→CAST note, grey-out reason).
  Do NOT restore the old single-line `maxWidth:170` layout.
- **Super effective = green !-circle** (2026-07-13): `.hrlg-supereff` chip on
  quick-menu + target-picker rows (blade prop `superEff`), and an inline-styled
  circle in the map intent badge (`_getTypeEffLabel`, ui.js). ▲ is gone; ▼ stays
  for weak. STAB badges/floating text removed EVERYWHERE (mechanic unchanged —
  notes/labels back the STAB factor out and only speak about the matchup).
  `_multCallout` (battle.js applyDamage) dedupes identical callouts per unit
  within 1.5s so AOE/multi-target/barrage casts don't spam "⛰ HIGH GROUND!" ×3.
  Poison badge/icon is PURPLE now (#9b59b6) — ui.js plate colors, three-renderer
  nameplate `_SB_COLORS`, data.js `iconSrc`.
- **BUILD + pushers** (CHANNEL/DETONATE/ENTROPY/ENTER): full-width
  `.hrlg-push` rows at the bottom of the identity column (root view only) —
  the old `.hrlg-buildbtn` / `.hrlg-pusher` bezel studs are gone.
- Long lists scroll INSIDE `.hrlg-list` (max-height 400px, wheel moves the
  cursor + `scrollIntoView`); `hrlg-more-ind`/`hrlg-scroll-hint` are gone.
- Contracts KEPT: `window._hrlgPad` {view, blades, cycle, fire, crown},
  `_setSpellDescBase`, `window._hrlgNoteAction`, blade item fields, the
  quick-menu tab `title.node` (still uses `.hrlg-view-tab-*` + `.hrlg-tport`).

## STRIKE MODE polish pass (2026-07-12, later) — battle.js, three-renderer.js, three-camera.js, three-post.js, ui.js, index.html
Token `20260712e` → `20260712f`. Fixes from first hands-on feedback:
- **Street-lamp FPS drop (three-post.js)**: `rebuildStreetLampLights` was
  creating a real PointLight per lantern (up to 6, distance 420) — every extra
  scene light multiplies per-fragment shading across the WHOLE frame. Now
  stride-picks at most **`LAMP_LIGHT_MAX = 3`** lights (distance 300); the
  other lanterns keep their free self-lit glass + additive halo so they still
  read as lit. Override/kill switch: `window.EW_LAMP_LIGHT_MAX` (0 = none).
- **Sliding instead of walking (ROOT CAUSE)**: `_freeRoamTick`/`_rtTick`
  overwrote `actions.walk.timeScale` with `def.moveTimeScale || 1` every
  frame — but library rigs wire walk at `UAL_SLOTS.walk.ts = 2.05`, so the
  Walking clip played at HALF pace (pure foot-skate) while `run` (1.3,
  untouched) looked right — exactly "they only run when I hold shift".
  `_wireSlot` now stamps **`act._ew_ts0`** (the wired baseline) on every
  action and all runtime boosts (free-roam ×1.75 sprint, RT driver, dash
  sprint ×1.15, restore paths) scale RELATIVE to `_ew_ts0`.
- **Jump (SPACE)**: `_rtJump` no longer gated on ShooterControls' local
  `roamOn` flag (went stale across dash restarts/respawn frames and ate the
  press) — `hubFreeRoam.setJump` already no-ops safely when no walker runs.
- **Spell VFX restored in RT (battle.js StrikeEngine)**: every VFX helper now
  checks the spell's authored SPELL_MAP intent FIRST (same three-vfx-effects
  pipeline as turn-based) and only falls back to the themed generic:
  `_projVfx` → `fire('bolt')` (signature cannon/gun rigs live here);
  `_launchGround` → `fire('descent')` sky cinematics with damage landing at
  telegraph+descent ms, and line/linePush/cross fire a volumetric
  `ThreeVFXEffects.beam`; `_aoeVfx` → `fire('aoe')` then `fireGeometry`
  (signature 3D apparitions) then themed; heals/buffs/cleanse →
  `_supportVfx` (`fire('aura')` > fireHeal/fireMana/fireBuff); pure debuffs →
  fireDebuff; dashes → `fire('teleport')` / fireTeleportLegacy (blinks) /
  fireDash. `_castSlots` picks castTrap for deployables and castPlant for
  seed kinds so cast anims match the spell family.
- **FIRST PERSON default + third-person option**:
  - `ew_strikeOpts.viewMode` (`'first'` default | `'third'`), new **V** bind
    (`view`, rebindable) toggles live; button in Settings → Controls → Strike
    Mode; RT hint mentions it.
  - three-camera.js: **`cam._fpEye`** — eye AT the TPS pivot (head), aims
    along the view dir, no boom/collision/shoulder, tight 0.028 smoothing.
  - ShooterControls `_frame`: FP drops the shoulder offset (reticle
    dead-centre), `_tpsHeadLift ×1.13` (eye at the crown), ADS narrows FOV
    (×0.68) instead of pulling the boom; `_zoom()`'s ADS boom shrink is
    third-person-only. Death → corpse cam falls back to third person.
  - Own model+plate hidden via **`window._ewFpHideUid`** (consumed each frame
    in `_updateUnitModels`, self-restoring). `ThreeCamera.screenToUnit` now
    skips units under an invisible ancestor so the hidden body can't tint the
    reticle or eat picks.
- Syntax-checked only (RULE #1c). Watch list: FP eye clipping inside tall
  wall tiles when backing into them; descent-timed damage vs pause shifts;
  bespoke bolt mappings with fractional (mid-walk) caster coords.

## STRIKE MODE round 3 — FULLY REAL-TIME SHOOTER (2026-07-12) — state.js, map.js, battle.js, three-renderer.js, ui.js, styles-hud.css, index.html
Token `20260712d` → `20260712e`. Strike Mode is no longer a control scheme over
blitz turns — it is a REAL-TIME third-person shooter TDM (Halo/MW2-style).
Turn-based game untouched: every RT branch gates on **`_isStrikeRT()`**
(state.js, next to `_isShooterMode`; false for online matches — RT has no
netcode sync, VS-CPU/hotseat only, online strike falls back to the old
turn-based scheme).

- **Mode entry** (`MULTIPLAYER_MODES.shooter`, state.js): `isRealtime:true`,
  `roundLimit:0` (no matchClock rounds), `timeLimitSec:480`, `scoreLimit:25`,
  winConditions `['most_kills']` only (wipeout removed — respawns are seconds
  away; checkWin/checkWinConditionOnly's wipeout branch is gated off in RT).
- **Turn engine bypass**: `maybeAdvanceTurn` early-returns in RT (and boots
  `StrikeEngine.ensureStarted()` — the round-banner boot path lands there
  once); `maybeTriggerComputerTurn` early-returns. `state._blitzActiveUnitId`
  is pinned to the player's unit for the whole match (legacy HUD readers).
- **StrikeEngine** (battle.js, right after ShooterControls;
  `window.StrikeEngine`): the real-time match loop (own RAF).
  - **Spell auto-converter** `_desc(spell)`: classifies `spell.kind` into RT
    categories (bolt/ground/heal/healAll/manaAll/buff/debuff/dash/turret/
    revive/cleanse/encore/selfUtility) and derives a cooldown from AP+MP+power:
    `1.2 + apCost*2.2 + cost*0.05 + power*0.016` s (clamped 1.6–28;
    `spell.cooldownRounds`×10s wins; optional `spell.strikeCooldownSec`
    overrides). NEW SPELLS ADDED TO data.js CONVERT AUTOMATICALLY.
  - **Combat**: all hits route through the stock `applyDamageToUnit` (type
    chart, zodiac, armor, shields, kill credit, streaks/bounties all live).
    Basic attack: cooldown `1600 - spd*9`ms, melee vs ranged by
    `getEffectiveRange`, crit via `rollCrit`. Projectiles resolve at fire time
    and damage lands on arrival (`pendingFx`), visuals via
    `ThreeVFXEffects.projectile` / `ThreeAnim.projectile`. Ground casts AoE at
    the reticle tile clamped to range; terrainCreate/summonWeather/seeds →
    damage ZONES (12s, ticking); placeTrap/bomb/warpRune → armed TRAPS;
    deployTurret → real `state.turrets` entry, fired by the engine every 3.5s.
    Revive = dead allies' respawn timers cut to 1.2s. Encore = rewind 40% of
    own cooldowns. GCD 450ms.
  - **Aiming**: reticle pick (`pickAtScreen`) + soft-lock aim assist
    (`worldToScreen`, 56px) + camera-forward for ground/dash direction.
    RMB = ADS (boom 4.2→2.6 tiles, sens ×adsSensMult). Held LMB auto-fires
    every 140ms. Hitmarker = reticle pulse (`.strike-hitmark`).
  - **Bots**: every non-player unit on BOTH teams (think ~400ms, steer every
    frame via new renderer `strikeRT` driver): target scoring (near + low-HP +
    LoS), range-band kiting + strafe flips, ally separation, retreat <25% HP,
    healer duty (ally <55% in range of a ready heal), best-ready-ability
    picking, basic-attack accuracy ~72%+awr.
  - **Respawns**: on `RenderBus 'unit:died'` → 6s + 1.5s/death (cap 14s), at
    spawn-zone tiles (`state.spawnZones` → SPAWNS fallback), spawnGuard on.
    Player gets a death overlay countdown + `ShooterControls.reenter()`.
  - **Rounds → clocks**: 30s "ambience pulse" = one round of
    `checkZodiacRotation`/`tickSkyEvent`/`checkNewSkyEvent`/`tickWeather`/
    `spawnWeather` (zodiac change ≈150s) with combat banners; status DoTs tick
    every 3s (½ per-round dot), durations decay every 8s
    (`_tickAllStatusDurations`); MP regen 1.4%/s always, HP regen 4%/s after
    8s unhit. Match: first to 25 kills or best at 8:00; tie → sudden death
    (stock `processKillStreak` sudden-death branch ends it). Pause overlay
    freezes the sim and shifts the clock.
  - **HUD** (styles-hud.css, z 3600): `.strike-top` scores+clock,
    `.strike-vitals` HP/shield/MP, `.strike-killfeed`, `.strike-respawn`,
    `.strike-scoreboard` (hold TAB / pad X). Hotbar reused (#shooterBar) with
    RT cooldown sweeps (conic-gradient) + seconds countdown.
- **ShooterControls RT fork** (`_rt()` inside the IIFE): `_localUnit` = the
  player's unit always; `_owns()` = whole match incl. death cam; walker runs
  unfenced (`_startRoamRT` — no rings, no `_initWasdState`, no AP commits,
  crossings write unit.x/y); `_fire` → `StrikeEngine.playerFire(selSlot)`;
  digits/wheel switch slots (pure selection, nothing arms); SPACE jump; no
  Enter end-turn; TAB scoreboard; mouse binds via **`ew_strikeBinds`**
  (e.code + 'MouseN'), opts via **`ew_strikeOpts`** {sens, adsSensMult,
  invertY, fov} — exposed as `window.StrikeControlsConfig`, FOV applied on
  ownership (restored after). Pad: RT=fire LT=ADS B=jump X=scoreboard.
- **Renderer RT driver** (three-renderer.js `ThreeRenderer.strikeRT`):
  `setMode(on)`, `drive(uid,fx,fy,want,run)`, `release(uid)`,
  `playAnim(uid,slots)` (= `_maybeStartModelAnim`). `_rtTick` applies float
  positions each frame after `_freeRoamTick`; `_updateUnitModels` takes
  `want` from `_rtUnits`; run lean. In `_rtMode` the STRUCTURAL SERIAL
  IGNORES x/y/z (bots crossing tiles must not churn rebuilds — deaths/spawns
  still rebuild via alive-set membership) and the `_freeRoam` rebuild-defer is
  waived (positions reapply next frame, snap invisible).
- **Settings UI** (ui.js `_buildControlsSettingsHTML`): new "🎯 Strike Mode"
  group — sensitivity/ADS/FOV sliders, invert-Y, reset buttons, full
  click-to-rebind grid (`window._ewStrikeRebind` captures next key/mouse,
  ESC cancels). Works in the pause menu Controls tab + main-menu Settings.
- **defeatUnit (map.js)**: RT skips global slow-mo and logs "is down!"
  (StrikeEngine owns respawn countdowns).
- Syntax-checked only (RULE #1c), NOT playtested. Watch list: plates during
  fast bot movement (positions patch via `_patchPlateStats` every frame in
  RT), `ThreeVFXEffects.projectile` with fractional tile coords, bot pathing
  around chasm maps (greedy steering, no A*), pause during in-flight
  projectiles (pendingFx timestamps don't shift), first spawn tile if
  spawnZones missing on a map.

## CINEMATIC CAMERA: FOLLOW / MULTI-TARGET / SUPPORT SHOTS + ×N HOLD (2026-07-12) — battle.js, index.html
Token `20260712b` → `20260712c`. New camera vocabulary (all in battle.js, next
to `_playCineActionShot`):
- **`_cineRetargetShot(point, unit, opts)`** — mid-shot RETARGET: glides the
  live action shot to a new subject without ending it (re-anchors the TPS
  pivot + occlusion-fade target). Returns false when no shot owns the camera
  (callers keep their tactical fallback). Used by: ricochet bounce (camera
  rides to the second victim), `displacement` kind (Kinetic Hurl & co — camera
  follows the flung body to its landing tile), `skyThrow` fling (now also gets
  a full `playOffensiveActionCamera` shot at cast; sourceHold 420).
- **Multi-target beat 2** — `playOffensiveActionCamera(unit, tgt, { frameTiles:
  [{x,y}…] })` → `_playCineActionShot` beat 2 becomes a WIDE reverse cut
  framing the bbox of all tiles (zoom via `_cineZoomForTiles(span+4.5)`,
  tilt `CINE_HIT_TILT-8`) instead of a one-victim close-up. Wired for `aoe`
  (`_setupAoeCameraAndTiming` passes centre + every enemy hit) and `barrage`
  novae (Requiem/Shootout — all enemies in range).
- **`_playSupportCineShot(unit, target, {spellName})`** — ally-targeted
  support two-beat: beat 1 faces the caster casting/throwing, beat 2 GLIDES
  (no hard cut) to the recipient as the gift arrives; light chrome. Returns
  `{sequenceId, sourceHold, travelMs, targetHold, totalMs}` or null (2D/self →
  caller falls back to `_spellFocusCamera`). Wired into
  `_executeAllySpellAnimation` (heal/shield/buff/cleanse — projectile launches
  at sourceHold, aura + heal HP land at arrival via the returned `applyAt`)
  and doItem heal/mana potions (caster THROWS the bottle → recipient plays the
  consume clip on the catch; effect + log land on arrival; shot restores
  itself at totalMs since the item path has no finishAction).
- **×2/×3 repeat attacks no longer reset the camera between swings**: the
  end-of-action `_softResetCameraToUnit` in doAttack's totalDelay timer and
  doSpell's finishAction is SKIPPED while `state._repeatQueue` for that unit
  still has `queued > 0` (or `state._actionExecuting` — covers the stale-timer
  race where swing N's timer fires during the final swing). An aborted chain
  restores via `_rqDrop`; the inter-repeat gap in endUnitIfDone is 500→340ms.

## COMBAT PACING + INTRO POLISH (2026-07-12) — battle.js, three-renderer.js, index.html
Token `20260712a` → `20260712b`. "Everything's a little too fast / camera
leaves the caster too soon / combos are bare lunges" pass:
- **Cast camera dwell**: executeSpellAnimation default cameraOpts 900/900 →
  **1250/1000** (battle.js ~3484); every other plain `sourceHold: 900` call
  site (line-sweep, grapple, etc.) bumped to **1100** via global replace.
  Special VFX-tuned holds intentionally NOT touched: UFO descent 700
  (telegraphMs sync), hook pull 600, dashes. Sniper laser-mark 500/700 →
  750/850. All these paths schedule projectiles off `cam.sourceHold`, so
  launch + cut shift together automatically.
- **Projectile travel window** (getOffensiveCameraTimings ~10519):
  `max(220,min(520,140+d*54))` → `max(260,min(600,170+d*58))`.
- **Combos play real rig clips** (doComboAttack): `_comboStrike(u)` uses the
  same `_unitAttacksWithClip ? triggerAttackAnim : animateStrikeLeap` branch
  as basic attacks; partner swings +180ms after initiator (one-two read).
  Camera sourceHold 750 → 1100. multiHit: gap 300 → **420ms** (must stay
  >350ms — that's triggerAttackAnim's clear window, or the rig clip can't
  re-trigger between hits); follow-up hits alternate initiator/partner, each
  playing their strike clip + firing a 280ms projectile timed to ARRIVE at
  the damage tick (was: projectile launched ON the tick from the initiator
  only, rig frozen).
- **Walk speed** (three-renderer.js startWalkTween ~12093): perTile
  `max(135,190-segs*12)` → `max(155,215-segs*10)` (~15% slower).
- **Intro cinematic** (_runBeats): enemy close-up was ~900ms vs your team's
  2.3s. Enemy tag now at 7800, slow creep-in beat added at 7850 (2.1s), BEAT
  5 sky cut 8800 → 10000, title 9150 → 10350, BEAT 6 11200 → 12400, FIGHT
  12950 → 14150, finish 13650 → 14850, safety net 17000 → 18500.
- **Intro team tags say who's playing**: `_teamLabel` no longer reads
  `state.partyNames[p]` (that's an ARRAY of unit names — it rendered a
  comma-joined list); now viewer → profile username, online opponent →
  `window._NET.opponentName`, else "PLAYER N". Fallback flat VS splash
  `buildPanel` labels updated the same way.

## MYSTERY DUNGEON round 4: companions + tactics + stairs UX + oasis tiles (2026-07-11) — battle.js, ui.js, hud.js, map.js, data.js, styles-hud.css, styles-base.css, index.html, probe_md.js
Token `20260711k` → `20260711m`. Full PMD-ification pass:
- **Stairs are now an explicit CHOICE with real buttons.** Landing the LEADER
  on the stairs (walk OR jump — `doJump._doPostJump` now calls
  `_mdCheckStairs`, previously only `completeMoveAlongPath` did) opens
  uiDialog `mdStairs` (ui.js, pickup-btn styling → hover/press feedback).
  Declining leaves a persistent pulsing **⬇ DESCEND** button in the HUD floor
  badge (`.md-descend-btn`, hud.js Scoreboard MD branch) while the leader
  stands on the tile — that's the re-trigger path since re-prompting needs a
  fresh move onto the tile. A companion landing there just logs a hint;
  descent is leader-gated (`_mdLeaderId` = lowest living slot).
  `window._mdConfirmDescend()` validates leader-on-stairs then
  `_mdAdvanceFloor()`.
- **Pre-run party/loadout select.** Stepping on the hub cave gate no longer
  starts the run instantly: `_mdOpenPartySelect()` (battle.js) stops
  free-roam, exits pointer lock and opens uiDialog `mdParty` — leader locked
  (job editable), roster companions toggleable up to 4 total, per-member JOB
  dropdown (`CLASS_TEMPLATES` keys; `optimizeLoadoutForClass` auto-kit,
  accessories stripped). Confirm → `_mdStartRun(partyCfg)` (snapshots
  `_mdHomeParty` BEFORE applying cfg, so the hub restore stays solo). Cancel
  → free-roam restarts; walk off + back on the gate re-opens it. ESC routes
  through `handleUiDialogSecondary` (state.js:~5981) → cancel handlers.
- **First-companion picker (map.js char select).** On a FRESH save (roster
  of 1) the char-select page grows a second grid: pick ONE companion (3D-ready
  races via `isRace3DReady`, or the "Go Alone" card). The pick is written to
  `ew-md-save-v1.unlockedRaces` on start, so the companion loiters in the hub
  and is default-selected at the gate. `_mdCharSel.comp`: undefined = default
  to first option, null = deliberately solo.
- **Per-companion tactics (auto-battle).** `partyMeta[1][slot]._mdTactic` ∈
  `'manual' | 'auto' | 'guard'` (survives floor rebuilds via
  `run.partyState.meta`); default = manual for the leader, AUTO for
  companions. `_mdUnitAuto(u)` (floors only) routes those units through the
  stock AI: gates added in `_continueBlitzWithUnit_impl` (AI branch),
  `maybeTriggerComputerTurn._shouldAIRun`, `runComputerTurn` (controller
  check), the AI-stall safety timer, `clickTile` (input freeze during their
  turns, mirrors the autoPlayers gate) and `selectUnit` (click = focus panel
  only, like the squadLeader gate). `'guard'` = `_mdGuardRegroup`: >3 tiles
  from the leader with no enemy within 4 → walks the reachable tile nearest
  the leader (same doMove→finishComputerAction contract as ai.js 'move'),
  else falls through to `aiTakeTurn`. **Tactic chips** live under the floor
  badge (hud.js, `.md-tactic-chip`): 👑 leader marker, click cycles
  Manual→Auto→Stay Close (`window._mdCycleTactic`; flipping the ACTIVE unit
  to auto hands its turn to the AI immediately). Leader dies → leadership
  (and manual-by-default) passes to the next living slot.
- **Oasis tiles guaranteed.** `generateMdFloor` step 7 (data.js, placed AFTER
  spawns/stairs so nothing overwrites them): every floor gets ≥1
  `healing_spring` (15% HP/turn, terrain rule already existed) and ≥1–2
  `crystal` tiles (15% MP/turn) in room corners, with a free-room-tile
  fallback for cramped floors. Validated headless: 240 seed/floor/party
  combos — 0 unreachable stairs/enemies, 0 floors missing spring or crystal
  (scratchpad test_mdgen.js; grid stores MF_TID codes — crystal=15,
  healing_spring=18, floors are heightMap===3).
- **probe_md.js updated** for the new flow: confirms the `mdParty` dialog at
  the gate and clicks through `mdStairs` after the stairs move.
- GOTCHA: uiDialogCard handlers — `card.onclick` is reassigned per dialog
  type but `card.onchange` (used only by mdParty's job dropdowns) is reset at
  the top of `renderUiDialog` so it can't leak across dialog types.
- NOT done (candidates next): items/chests on floors, hunger/food, thrown
  items, multiple dungeons (registry supports it), mid-run save/resume,
  companion recruit-on-floor encounters.

## CAMERA PASS: isometric default + sky-gaze lift + kill-cam pull-back + EOR glide (2026-07-11) — three-camera.js, battle.js, state.js, index.html
Token `20260711i` → `20260711j`.
- **New default tactical framing**: `DEFAULT_BOARD_TILT` 50 → **40** (more
  overhead, whole map reads strategically) and `DEFAULT_BOARD_YAW` 0 → **45**
  (isometric). All camera-object seeds (`tilt/yaw`, `_tt/_tyaw`, `_smooth*`,
  `_rest*`), `prepareBattleStateFromCurrentBuilds`, and the view presets
  follow it (STANDARD = DEFAULT_BOARD_TILT, CLOSE 55, FAR 30). Everything
  that returns to `_restTilt/_restYaw` (resets, EOR tour, turn pans) lands on
  the new angle automatically.
- **SKY-GAZE LIFT (three-camera.js `sync`)**: in board/tactical modes (not
  TPS, not keep-subject) the eye's hard floor RISES smoothly as the gaze
  pitches past the horizon — smoothstep ramp starting at dirY −0.35 (~tilt
  70°) up to ground+9 tiles when looking well into the sky. Fixes "terrain in
  the way when looking up at zodiac/sun/eclipse" and the intro's map-name sky
  shot: the camera now hovers ABOVE the battlefield for sky tableaux instead
  of shooting from ankle height. Board sky gazes also aim along the view dir
  FROM THE LIFTED EYE (was: from the ground pivot, which pointed the raised
  camera back down at dirt).
- **Sky cinematic centres first (state.js `playSkyCinematic`)**: the crane-up
  folds a pan to board centre into the same move (upMs 1050→1250, downMs
  900→1050), so the tableau is always shot from over the middle of the map.
- **Kill cam un-sticks (battle.js)**: on an AUTO/AI side, `softResetToUnit`
  kept beat 2's close-up parked on the victim and only levelled pitch — after
  a kill that meant a lingering zoomed-in shot of the gravestone/bones. The
  auto branch now detects the shot victim died (`_cineShotTarget` id →
  dead/_dying) and arms `_armLevelSettle(…, {pullBack:true, x,y})`, a new
  mode that ALSO restores tactical zoom and re-centres on the surviving
  actor. (Player-side press-turn hold already fell through via
  `_shotVictimGone`.)
- **EOR tour glide**: `showEndOfRoundOverview` 520→800ms,
  `eorFocusCamera` default 420→640ms, status-tick dives 400→620ms (tick
  defer 430→650ms), earthquake dive 420→620ms — the resolve sequence reads
  as one slow tour instead of reset-yank-reset.

## AI LAB OVERHAUL: TURBO SIMS + SPRT TRAINING + STRENGTH TEST + SPELL TELEMETRY + AI v3 (2026-07-11) — battle.js, ainew.js, map.js, ui.js, three-renderer.js, index.html
Token `20260711h` → `20260711i`. Big pass on the AI-training / balance-lab
pipeline ("make the CPU a chess engine, get data faster"):

**Animations-off actually off (the reported bug).** The pause "Animation"
toggle never reached the GLB rigs: `_updateUnitModels` ran `mixer.update(dt)`
unconditionally (three-renderer ~8060) and `_syncCombatAnims` kept firing
attack/cast clips. New `_ewAnimsOff()` (mirrors battle.js `_skipVisuals`)
freezes mixers/one-shots/lean, `_maybeStartModelAnim`/`_maybeStartSpriteAnim`
return true (claim, play nothing), lunge/dodge tween creation gated. The
toggle is now PERSISTED (`ew_animationsDisabled` in localStorage, ui.js) —
it used to silently reset every reload.

**Turbo sims (~5-20× more games/hour).** During `devAutoSim` with anims off:
renderFrame drops to ~5fps (`EW_TURBO_FRAME_MS`, default 200, 0=off);
`_waitForAnimationsThen` takes a fast path (only `_walkAnimActive` +
`_dying`, 16ms poll, MAX_WAIT 2s); AI action floors 12→2ms; speed tiers now
[1,2,4,8,16] (new x16 button in the battle dev bar; labs launch at 16 →
effective ×64). CAVEAT: keep the tab FOREGROUND — background tabs clamp
setTimeout to 1s and murder throughput.

**Weight table audit (schema 10→11, key `ai-weights-v11`).** ainew.js's
getAIWeight wrapper used to FLOOR height/CC/kill weights — some floors above
the key's own max (killBonusScore floor 60 > max 50, statusEffectBonus 40 >
max 20, moveHighGroundMelee 2.5 > max 2), so A/B experiments on those keys
tested values the game never saw. Floors are now the real defaults with
widened ranges; wrapper deleted. Weights with board-dependent code paths
carry `probe: 'hourglass'|'nexus'` and `_weightRelevantNow()` skips their
experiments when the training board can't exercise them.

**SPRT early stopping (how fishtest gates Stockfish patches).** Experiments
stop as soon as H1 "side wins 65%" beats H0 coin-flip at α=β=0.05
(bound ±2.944; e.g. 14-2 stops at 16 games). Cap raised 40→60 (only truly
even weights run long). `recordTrainingMatch` → `_finalizeExperiment` with
`exp.sprtEarly`; exports carry the full experiment audit trail.

**NEW: AI Strength Test** (Settings→Developer→"Launch AI Strength Test",
`_selectMode('aistrength')`, `_strengthTestMode`). Mirror teams; champion
(trained weights + ainew overlay) vs BASELINE (default weights via
getAIWeight, stock ai.js via `window._ewStrengthBaseline()` delegation in
ainew). Baseline side flips every 2 matches (de-correlated from the
1-match starting-player flip). Dashboard: WR, Wilson 95% CI, Elo delta,
verdict; export `ew-strength-test.json`. This is the proof arm: run after
training/AI changes; if champion CI doesn't clear 50%, the change was noise.

**Balance Lab data v3 (`ew-balance-stats-v3`).** New `spellUse` bucket =
per-CAST telemetry: `_balSpellCollector` armed in doSpell next to the press
collector, damage/kills attributed in applyDamageToUnit, flushed in
finishAction (cleared in doAttack + finishComputerAction against stale
attribution). Dashboard gains "Casts" tab (dmg/cast, dmg/MP, kills/100MP,
whiff rate). JSON export now has an `analysis` section computed at export:
Wilson CIs on every job/race WR, race WR decomposed into job expectation +
race residual (the BALANCE_NOTES 07-09b method, automatic now), spell
efficiency league, avg rounds/comeback/FK→win. CSV: +wilsonLow/High,
+residualVsJob, +spellUse section. Auto-batch-download every 20 matches is
now Balance-Lab-only (training runs were spamming downloads at turbo speed).

**ainew.js v3 ("chess engine" pass).** pickEngageMove now values each tile
by the BEST REAL SHOT from it (estDamage evaluated from the tile: downhill,
back-arc, armor, +1 range at h≥2) = 1-ply move×action search; threat maps
(`makeThreatFn`) use real per-matchup damage instead of atk×0.65 (lethal
tiles get an explicit death penalty); pickTeamFocus prefers enemies the
TEAM's summed real burst can confirm-kill this round; kills are taken with
the cheapest sufficient action (−MP tiebreak) and chip damage pays an MP
economy tax. Strength-test baseline delegation lives at the top of
aiTakeTurn.

**Known follow-ups**: stock ai.js damage estimate is still `atk*0.65` on its
delegate paths (supports); the balance matchLog could carry per-team kill
totals; dashboard races tab doesn't show the residual (exports do).

## HOTFIX: SUBMERSION CRASH FROZE CAMERA ON SMALL CUSTOM MAPS (2026-07-11) — three-renderer.js
Token `20260711g` → `20260711h`. User repro: playtest a 6x6 custom editor map
→ "Fight!" then the camera never moves and the intro never plays. Cause: the
intro-cinematic march arms walk tweens whose path nodes start OFF-BOARD and
FRACTIONAL (`introCineStart`: `un.x + zi.ox * ~2.8` causeway nodes), and
`_getSubmersionForTile` (added in the water rework) guarded only the ROW:
`boardTerrain[ty][tx]` with a valid row + out-of-range/fractional tx →
`undefined.replace()` → uncaught throw in `_updateWalkTweens` →
`renderFrame` died EVERY frame (camera, intro, everything frozen). Fixed by
guarding the cell (`(terrain || '').replace`) in `_getSubmersionForTile` +
`_getSubmersionDepth`. Lesson for future renderer helpers: any per-frame
board lookup must tolerate off-board coords — intro marches, knockback
arcs, and projectiles all leave the grid; one throw in renderFrame bricks
the whole game loop.

## MULTI-FLOOR PASS: WRONG-FLOOR MOVES + COLUMN REPAINT + CAMERA (2026-07-11) — battle.js, map.js, hud.js, three-renderer.js
Token `20260711f` → `20260711g`. User bug batch from a vertical editor map
(surface + underground floors). KEY ARCHITECTURE FACT for future sessions: the
engine is ALREADY voxel-3D — `state.boardColumns[y][x]` = [{z,terrain}],
`getWalkableSurfaces(x,y)` (map.js ~1860) lists every standable floor of a
column, and getMoveTiles/findMovePath/doMove are a proper Dijkstra over
(x,y,z) surface nodes (the right algorithm for this — do NOT rebuild as A*).
Every "column" bug lives in the LEGACY 2D lookups layered on top:
`state.boardHeights`/`getHeightAt` = column TOP, `getTerrainAt` = top terrain,
z-agnostic `find(t => t.x===x && t.y===y)` picks an arbitrary floor. Fixed:
- **Ghost-says-surface-but-walks-underground**: hover preview (battle.js
  `_updateMoveHoverPreview`) picked the dest floor by closest-to-unit-z and
  drew ghost/arrow at `tileTopY` (column top) — the arrow LOOKED like a
  surface route while the click resolved elsewhere. Now: renderer publishes
  the hovered surface in `state._hoverZ` (three-renderer `_resolveHoverAt`,
  from `_surfaceZFromHitY`), preview+click+doMove all resolve with ONE rule —
  exact clicked/hovered z, else reachable floor CLOSEST to it — and ghost +
  path waypoints draw at the real per-node z via new exported
  `ThreeRenderer.surfaceYAt(x,y,z)` (multi-floor twin of tileTopY).
- **2-move (walk+walk) click could teleport to an unreached floor**: clickTile
  ring-2 branch took `destZ = _clickedZ` on faith even when the ring-2 tile
  was a different surface (and findMovePath could return [] → half-walk with
  final position set anyway). Now bestInterm search records the ACTUAL
  reachable r2 tile (exact clicked floor preferred over cost) and uses its z;
  hover preview mirrors the same selection.
- **Tile quick menu**: `state._tileActionTarget` now carries `z` (all 6
  assignment sites in clickTile); `_computeTileActions(unit,tx,ty,tz)` ranges
  against the clicked FLOOR (was `getHeightAt` = roof) and "Move here"/"Jump
  here" pick the clicked floor's tile (was first-match).
- **Terrain spells repainted whole column**: map.js `setTerrainAt(x,y,t)`
  looped every block in boardColumns/boardVoxels (all callers inherited it —
  fire residue, leaveTerrain, state.js decay). Now paints ONE block: new
  optional `z` arg, default topmost non-void; legacy boardTerrain mirror
  always reflects the top block. battle.js terrainCreate `_paintSpellTile`
  anchors each tile's painted floor to the CAST's surface (`_anchorZ` = spell
  z arg or caster-nearest surface; `_paintZAt` per tile) so casting fire in a
  cave paints the cave floor, not the roof; interior paints skip the water
  runoff model (top-height based = roof from down there). Water/flood on the
  open surface unchanged.
- **Camera stayed at surface over underground units (tiny unit)**: every
  focal-height path used `getHeightAt` (column top) for grounded units —
  unit.z only honored when airborne. New shared `_camFocalZAt(x,y,u)`
  (battle.js, next to `_camFocalUnitAt`): flyer z / grounded unit's own z
  when BELOW column top / else terrain. Wired into `_apply` (integer +
  fractional branches), `_naturalElevAt`, `focusOnTiles` (a below-top unit
  WINS the multi-point max), and `unitElevationZ`. Framing distance is
  unchanged (boom = baseDist/zoom), so underground turns get the same
  tactical view as surface turns. NOTE: canopy cutaway already existed and
  works on editor/community maps (`_updateCanopyCutaway`, three-renderer
  ~11128; blocks need `_ew_canopy` tags which need void gaps — only preserved
  when `_authoredVoxelGapsArePreserved()`); the "camera didn't descend" was
  purely the focal bug.
- **Enemy quick-menu vs engine (out-of-range after move / missing spells)**,
  hud.js `_computeEnemyActions`: dash menu gate was cardinal-axis-only but
  engine dash (doSpell ~32149) is plain 2D Manhattan + passable — diagonal
  dashes were hidden; `findMoveIntoRange` measured `combatDist` while the
  engine barrage path uses `combatReach(longRange)` (gravity drop) — hid
  legal barrage approaches, now takes a longRange flag; leap-strike menu
  compared roof-boosted `getUnitStandingHeight(target)` but engine compares
  the target's RAW z — aligned; fog: primary attack/spell checks now apply
  `isInVision` parity (`_fogSees`) like doAttack/doSpell.
- KNOWN FOLLOW-UPS (not done): TPS/cinematic shots for underground units
  (boom-collision rig assumes open air — pivot uses `_camGroundPx` = column
  top); building-interior cutaway (house roofs are separate object meshes,
  never `_ew_canopy`); beam menu ray is 2D (ignores elevation); 3D-aware
  flood/runoff across interior floors; terrain-spell ghost preview
  (`predictTerrainSpellChanges`) still previews at the surface even when the
  paint will anchor to an interior floor.
- NOT playtested (RULE #1c) — syntax-checked + isolated node test of the new
  setTerrainAt only. First live checks: on a multi-floor editor map (1) hover
  a multi-surface column in move mode — ghost/arrow must sit on the floor the
  cursor points at, click must land exactly there; (2) cast a fire/ice
  terrain spell on the surface, then dig down — buried blocks keep their
  terrain; (3) start a turn with a unit in a cave — camera descends to it;
  (4) quick-menu a diagonal enemy with a dash unit — dash row present.

## AI BALANCE PASS: LINE-BEAM WHIFFS + JOB TENDENCIES (2026-07-10) — ai.js, ainew.js, battle.js
Token `20260710u` → `20260710x`. **DESIGN RULE (from the user): towers/Cubes
are damageable by BASIC ATTACKS ONLY. Spells must NEVER damage towers — the
spell-vs-tower code paths were never supposed to exist.** Removed this pass
(battle.js): `_resolveOffensiveTarget` tower branch (damage/ricochet),
`_resolveMultiHitTower` damage body (both now reject with "The Cube shrugs
off <spell>" at no MP/AP cost), the AoE-tile Cube chip in `_applyAoeDamage`,
and the tower clause in the spell-usability check. ai.js: `scoreSpellsOnTower`
+ the `spell_tower` executor case deleted outright. Basic-attack tower
targeting (`_getAttackValidTargets`, attack_tower AI path) is untouched. Driven by balance-lab export (168 matches) +
20-match batch export. Headline: the 3 weakest races (ki fighter 31.6%,
martian 32.7%, atlantean 39.6% WR) and worst spells (Instant Transmission
15.4%, Ki Wave 24.1%, Heat Ray 25%) were AI bugs, not stat problems.
- **Line/beam whiff bug (user-visible: "AI beams hit no one")**: 33/108 line
  casts in the batch hit 0 targets (Ki Wave 46%, Hellmouth 50%, Railgun 44%).
  THREE causes, all fixed: (1) ainew.js findFocusAction scored line spells
  over `getSpellRangeTiles` (a Manhattan blob) but the engine fires beams in
  `sign(target-caster)` direction along the 8 rays only — misaligned targets
  are unhittable. Now walks the real rays. (2) queueComputerAction's ~370ms
  telegraph lets the target move between decision and cast → stale tile →
  misaligned beam. Both AIs now re-aim at cast time via shared
  `window._aiReaimLineSpell` (ai.js) and abort if every ray whiffs. (3)
  ai.js scoreSpellsOnTower let line spells shoot the Cube with a 200-pt score
  floor, but the beam path has no tower-hit code (towers are basic-attack-only
  by design) → guaranteed no-op AP/MP burn every turn near a tower. Fixed by
  deleting scoreSpellsOnTower (spells never target towers, period).
  Also scoreSpell's line branch scored `Math.max(hits,1)` — a guaranteed whiff
  scored as a full hit (+ kill bonus). Now real hits only, 0 = don't cast.
- **Teleport was double-dead**: scoreTeleport returned 0 for any non-Psychic,
  AND findSpellTarget returned an ENEMY unit whose occupied tile doSpell
  always rejected. Instant Transmission (ki fighter) was a dead spell slot →
  15.4% WR. Now: all classes, picks an EMPTY tile, escape (<35% HP + melee
  adjacent) or blink-to-engage scenarios.
- **Anti-focus-fire skew (early code)**: per-activation repeat penalties were
  spell ×0.15 after ONE cast (crippled one-spell kits: Ki Wave, Fireball) and
  target ×0.6/×0.3 on re-target (spread damage instead of finishing kills).
  Now: damage spells decay ×0.65/use (hard cap at 3), re-target penalty only
  applies when the target is above 45% HP.
- **Control undervalued**: scoreStatusEffect scored stun at ~20, and
  root/sleep/freeze/charm fell through to the default 4(!); the `debuff`
  scorer ignored statusEffects entirely (Discordance/Stasis Beam ~never cast).
  Hard CC now scores 40-90 vs full-AP targets; debuff kind sums its riders.
- **Job tendencies layer (ai.js JOB_TENDENCIES)**: small multipliers so units
  play their role — White Mage heals first (damage ×0.45 while an ally <60%
  HP and a heal is affordable) and stays backline; Black Mage backline,
  spell-damage ×1.35, basic attack ×0.6 when a damage spell is affordable;
  Psychic/Harbinger value control/support; backline jobs prefer standoff
  tiles (penalty for walking into melee, higher threat aversion). Buffs are
  now stat-aware: INT buffs (Harmonize) go to casters, ATK buffs to hitters,
  not lowest-HP. Harbinger added to ainew.js PURE_SUPPORT so the bard kit
  runs the stock support path (Harbinger was 40.3% WR played as a bruiser).
- **Still watch after next lab run**: structure spells (5G Tower 21%,
  Watchtower 23%, Federation Beacon 24%, War of the Worlds 22% WR) — maybe
  genuinely weak, re-measure post-AI-fix before buffing. Atlantean's low
  output (0.68 kills/game) may persist. catgirl 68.5% / werewolf 61.9% /
  halfdemon 61.4% are the over-performers to check next.
- NOT playtested (RULE #1c) — syntax-checked + node-stub test of
  `_aiReaimLineSpell` only. First live check: a ki fighter VS-CPU match —
  Ki Wave should visibly hit, teleport should fire, White Mage should heal
  before attacking.

## UNIVERSAL BUILD ACTION (2026-07-10) — data.js, battle.js, hud.js, ui.js, online.js, ai.js, party-builder.js
Token `20260710s` → `20260710t`. Minecraft-style place/dig became a first-class
VERB every grounded unit has (goal: creativity + a guaranteed way out of any
pit — you can always quarry a wall and stack your way out). NOT playtested
this session (RULE #1c) — syntax-checked only; first live run should check:
enter/exit build mode (root ⚒ blade / B key / More row), a place, a dig, the
hotbar swap, and one AI build.
- **Retired**: `timberBlock`/`stoneBlock`/`steelBlock` spell defs + their
  Harvester/Engineer class-list entries (data.js) — one-block placement is no
  longer a spell. The `placeBlock` kind plumbing (SPELL_KIND_META, handler,
  preview) stays for compat. The More-menu 🔺Raise/🔻Lower reshape rows are
  gone too (superseded); `doReshape`/`canReshapeTile` still exist for the
  move-then-cast height-approach probe. Bigfoot's Rampart et al. KEPT — those
  are multi-tile damage walls, not "simply place 1 block".
- **Engine (battle.js, after doReshape)**: `BUILD_ACTION_CONFIG` (data.js:
  1 AP, reach 1 chebyshev incl. own tile, vReach 3, eruptDamage 22) +
  `BUILD_MATERIALS` (wood→wood_planks 🪵, stone→cobblestone 🪨, metal→metal ⚙️).
  `doBuildAction(unit,x,y,tool)` tool∈dig|wood|stone|metal; validity via
  `_buildProblem` (single source for handler/highlights/ghost/AI; place path
  reuses `_placeBlockProblem` so erupt-shove/water-stepping-stone/occupant
  rules match the old spell, dig blocks walls/objectives/buildings/objects/
  liquids/bedrock). Dig salvages `digSalvageMaterial(t)` = family or STONE
  fallback (plain earth pays — that's the anti-softlock loop) + entropy;
  tree tile = fell (`_fellTreeAt`, +1 🪵); water settles into fresh pits;
  occupants drop/ride (`unit.z` fixups). Place under enemy erupts (flat 22 +
  1-tile shove + `_applyKnockbackHazard`/trap trigger). SINGLE-CLICK (no
  confirm) and the mode STAYS armed while AP lasts (human turns only).
  `predictBuildChanges` + `_updateBuildHoverPreview` drive the hover ghost
  (`showTerrainGhost`). Exported on GAME: doBuildAction/_buildProblem/
  _buildActionProblem/predictBuildChanges/unitBuildOpsPerAP/digSalvageMaterial/
  defaultBuildTool/BUILD_ACTION_CONFIG/BUILD_MATERIALS.
- **UI (hud.js/ui.js)**: root Horologe blade ⚒ Build (toggles like Move;
  greyed with reason from `_buildActionProblem`), ⚒ Build row in More, B key
  toggles (ui.js battle keydown), right-click/ESC/crown backs out
  (`cancelActionSelection` clears the ghost). Build aim view = hotbar blades
  `_hrlgBuildBlades` (⛏ Dig + per-material with ×count, `state._buildTool`
  arms). Reach highlights in the ui.js `_hlCache` chain: 'placeable' blue for
  place, 'combo-target' orange for dig; `_hlKeyParts` gained
  `_buildTool`+matBank so tool swaps repaint. Tile quick menu gained one-tap
  "⛏ Dig Block"/"🧱 Place Block" rows (`_computeTileActions`). NEW `.hrlg-mats`
  strip (team 🪵🪨⚙️ bank, always visible under the item slots; 🧤+N shows a
  banked free op) — mats/buildCharge props on HorologeMenu; CSS next to
  .hrlg-pip block.
- **Mason's Gauntlets accessory** (`masons_gauntlets`, EQUIP_DEFS + ACC_ICONS
  🧤): 2 build ops per AP via `unit._buildCharges` (spend AP → bank 1 free op;
  reset at the 4 `_reshapeThisTurn` turn-reset sites). KNOWN EDGE: a charge
  banked by the unit's LAST AP is lost (blitz ends the turn at ap 0 —
  deliberately not made charge-aware, too many unitFinished/canUnitAct gates).
  AI equip prefs: Harvester/Engineer prefer it (optimizeCurrentTeams).
- **Online (online.js)**: doBuildAction engine-relay wrapper + host dispatcher
  case; guest clickTile relays `_ctx.buildTool` (restored in
  _executeRemoteAction, host UI snapshot keeps its own); guest build clicks
  are single-click/stay-in-mode (new branch before the pendingTarget arm);
  `_buildTool` added to the state-sync SKIP list (per-client UI).
- **AI (ai.js)**: `scoreBuild` replaced scoreReshape in gatherCandidates
  (flyers still route to scoreAltitude): (a) pillar-under-self high ground
  (reshape-raise weights, now costs a block), (b) dig own tile vs elevated
  ranged threats, (c) erupt-shove adjacent enemy (hazard/own-trap landing
  bonus), (d) SOFTLOCK ESCAPE score 40/38 — no moves + no targets → stack
  underfoot or quarry an adjacent wall. `executeAction case 'build'` gauges
  success on AP OR `_buildCharges` drop (never the reshape-style AP check
  alone — gauntlet ops are AP-free).
- **Materials economy**: `MAT_START_STOCK` 2/2/1 → 3/3/1. Dig now the
  universal faucet (earth→stone). Spend: build action + structure spells.

## WATER REWORK (2026-07-10) — battle.js, map.js, data.js, three-renderer.js
Token `20260710n` → `20260710o`. Water made liquid-like (the Meteor→Flood→
lightning "electrocute the crater" combo now works):
- **Flood (`raceFlood`, `elevationFlood`) basin fill**: was "spread through
  connected tiles at/below the TARGET's floor" — cast on a meteor-crater
  center (center −2, ring −1) it wet only that 1 tile. Now
  `computeElevationFloodTiles(x,y,cap)` (battle.js, next to
  `settleWaterAround`) raises the waterline level by level (max head
  `FLOOD_MAX_POUR = 3`) and keeps the highest line whose connected
  below-line region fits in `tileCount` — craters/trenches fill to the rim
  (waterline−floor ≥ 2 ⇒ deep_water, chasm ⇒ deep). Open ground = old capped
  floor-level spread. Shared with the ghost preview (`spell.kind ===
  'terrainCreate'` preview branch) so the hologram matches.
- **Minecraft runoff**: all terrainCreate WATER paints (squareFlood/
  orientable/BFS branches) route through `_paintSpellTile` → `_waterRunoffDest`
  — water conjured on a slope/ledge slides downhill (steepest cardinal drop)
  to a local low or merges into standing water; fell ≥ 2 ⇒ deep_water. No
  more lone elevated water cubes. Runoff destinations are added to
  `affectedTiles` (damage follows the wave); dedupe via `_pushAffected`.
- **Water interactions**: conjured water on `lava` ⇒ `obsidian`; snuffs
  burning tiles it covers (`extinguishTile`); units caught by fresh water get
  `_applyKnockbackHazard` (deep = instant drowning bite, as Flood already did).
- **Burn cure**: standing in / entering `water`/`deep_water`/`healing_spring`
  clears `burn` + `lava_burn` (in `updateTerrainStay`, map.js — runs on every
  move and each round tick); `_applyKnockbackHazard` also douses on knock-ins.
- **Visual**: water/deep_water tile tops render `WATER_TOP_INSET = 0.18` of an
  elevStep below the block line (three-renderer.js — shortened box in the flat
  path + top run of voxel columns) so shorelines show a ridge. Lava exempt.
  Units already sink 0.22/0.45 (SUBMERSION_DEPTH) so they still read submerged.

## NORDIC SPELL/VFX REWORK (2026-07-10) — data.js, battle.js, ui.js, ai.js, party-builder.js, three-vfx-effects.js
Token `20260710j` → `20260710k`. The Nordic alien kit got the dramatic
PS1-era-JRPG treatment plus mechanical reworks:
- **Aurora Ray**: `kind: 'line'` → ranged **3×3 AoE** (`kind:'aoe'`, range 5,
  aoeRadius 1, dmg 160, still applies glare). VFX is a full descent cinematic
  (`raceAuroraRay_descent`): blue telegraph rings → a **3D aurora curtain**
  (`sigAuroraCurtain3D`) dances over the area while light-shafts + glitter-rain
  pour down; per-tile prismatic bursts on impact.
- **Resonance Pulse**: cross → **full diamond** (`diamond: true`,
  crossRadius 2 = 12 tiles + center). New `getDiamondArea()` (battle.js, next
  to getSquareArea) + `diamond` support in the cross handler, range preview,
  ui.js footprint/highlight, ai.js scoring/targeting, party-builder label, and
  a `'diamond'` shape in three-vfx-effects `_buildTileOffsets`. VFX =
  `resonancePulse_aoe` (diamond-staggered stun-ring ripples) + sonic-boom rings
  + a spinning magic circle under the caster. The mana formula prices diamond
  crosses at E 3.4 (data.js `_mfEffectiveTargets`).
- **Stasis Beam**: bespoke **spiraling beam** — `sigSpiralBeam3D` (core lance +
  2 counter-rotating helix tubes + energy rings racing along it), fired from
  battle.js's debuff branch (`_spiralBeamSpells` map, which also gives **Glare**
  a violet spiral), capped by a frozen-light `sigLightPillar3D` stasis column
  on the victim.
- **Federation Beacon**: aura radius 2 → **4**, and regen now pulses at the
  **start of each ally's turn** (`healOnTurnStart: true` on the spell → flag on
  the deployed object → hook in `_continueBlitzWithUnit_impl`, battle.js
  ~19845). End-of-round totem healing skips `healOnTurnStart` objects so it
  can't double-dip. Pulse VFX = `sigRegenPulse3D` at the pylon + heal burst on
  the unit.

### New reusable VFX primitives (three-vfx-effects.js, exported on ThreeVFXEffects)
Compose future spells from these the same way the sig toolkit is used:
- `sigAuroraCurtain3D(tx, ty, {radiusPx, height, baseY, ms, curtains, opacity,
  hues[]})` — waving vertical aurora ribbons with per-column sine dance and
  green→cyan→violet HSL drift. Used by: Aurora Ray (strike curtain), Nordic
  Accord (gentle team shimmer via `_spell3DGeometry.raceNordicAccord`).
- `sigSpiralBeam3D(fromTx, fromTy, toTx, toTy, {color, coreColor, ms,
  helixRadius, turns, strands, rings, spinSpeed})` — helix-wrapped lance
  between two units. Used by: Stasis Beam, Glare. Good fit for any channeled
  single-target ray.
- `sigRegenPulse3D(tx, ty, {color, radiusPx, ms, pillar})` — soft healing wave:
  ground ring + shimmer pillar + rising heal-cross motes. Used by: Federation
  Beacon turn-start pulse AND all end-of-round healing totems (the old
  invisible totem tick is now visible).
- `_buildTileOffsets(shape, r)` now accepts `'diamond'` — any EFFECTS def with
  `shape: 'diamond'` gets Manhattan-diamond tile bursts (staggered outward).

## TACTICAL-ONLY BETWEEN ACTIONS + EDGE-PAN CLAMP + FLYER FOCAL (2026-07-10) — battle.js, state.js
Token `20260710d` → `20260710e`. User feedback fixes:
- **Between-action TPS retired**: new `TPS_BETWEEN_ACTIONS = false` master
  switch (battle.js, contextual-shots block ~10290). The camera now stays in
  the TACTICAL board view for the whole game; over-the-shoulder only engages
  for the spell/ability ACTION shots (`_playCineActionShot` / dash / descent).
  Gated: `_tpsUnitShot` (returns false → every caller's tactical fallback:
  turn activation, soft-reset), `_tpsTargetShot` (target select/cycle now does
  a tactical pan framing caster+target midpoint via focusBoardCameraOnTiles,
  zoom/tilt untouched), `window._tpsTurnShot` (back-to-menu → tactical
  soft-reset), `getTurnStartCamYaw` (turns open at the RESTING yaw, no
  per-unit board spin). Flip the const to true to restore the old contextual
  TPS everywhere.
- **Basic attacks never action-cam**: `performAttack`'s
  playOffensiveActionCamera call passes `noActionCam: true`; the new gate in
  `_cineEligible` routes it to the tactical midpoint pan. Spells/abilities
  keep their action shots.
- **Edge pan clamped to the board** (state.js `_edgePanTick`): focal x/y capped
  to [0, bw()-1]/[0, bh()-1] before `camera.snap`, so riding the screen edge
  can no longer scroll the map off screen. Right-drag hand pan intentionally
  NOT clamped.
- **Flyer focal height** ("camera not in the air until the flyer moved"): the
  camera's natural focal tracking only honored airborne altitude when the
  camera sat at EXACT integer tile coords; any fractional focal (mid-tween
  settle, TPS shoulder offset, post-pan) fell into the bilinear branch which
  interpolates TERRAIN heights only → focal at ground under a hovering unit.
  Also `unitAt()` prefers the GROUND unit of a stack, burying a flyer with
  someone beneath it. Fixes: new `_camFocalUnitAt(x,y)` (airborne unit wins
  when it's the active/selected unit or nothing is under it) used by
  `camera._apply` (both branches — the fractional branch now lifts to the
  flyer's altitude at the rounded tile), `_naturalElevAt`, and
  `focusOnTiles`.
NOT playtested (RULE #1c). Watch: target-cycling now pans the board midpoint
instead of swinging a TPS shot — verify it reads OK with far targets; flyer
focal pop when the camera crosses the 0.5-tile rounding boundary (cosmetic).

## PREDATOR DROP AIRBORNE + HOROLOGE UX OVERHAUL (2026-07-10) — battle.js, hud.js, ui.js
Token `20260709z` → `20260710a`. All four files must ship together.
- **Predator Drop from the air (battle.js doSpell)**: sky grabs (skyDrop /
  skySlam / skyThrow grab phase) now bypass the generic 3D combatReach range
  gate and the LOS gate — `_isSkyGrabCast` uses `_rawDxy` (2D Manhattan),
  matching getSpellRangeTiles/_getSpellValidTargets. The 3D gate was counting
  an AIRBORNE caster's own altitude against the range-1 grab ("out of range"
  after the move-into-position walk); it only ever worked from the ground.
- **UNIVERSAL castability guard (battle.js)**: `getSpellBlockReason(unit,
  spell)` (window-exported) = the ONE place for hard cast locks — silence,
  tier, cooldown, **Berserker's Brand/Archon's Focus choice lock**
  (`unit._brandLockSpellId`), AP, materials, mirror prisms, MP (MP checked
  LAST — canAffordSpell treats a bare 'No MP' as passable since its callers
  gate MP themselves). canAffordSpell delegates to it, so the ability drum,
  quick menus, canCastAnySpellWithTargets and both AIs all inherit any new
  rule added there. hud.js `_hrlgSpellBlades` shows the returned reason
  string (e.g. "🔒 Brand-locked") on the greyed blade.
- **`spellTargetUsableOn(unit, spell, u)` (battle.js, window-exported)**:
  per-unit target validity — heal needs a DAMAGED ally, cleanse an ally with
  an actual `kind:'debuff'` status, revive a revivable corpse. Enforced in
  `_getSpellValidTargets` (drum lists), `hasSpellTargetInRange` (heal/cleanse
  split out of buff/shield → blade greys with 'No target'), and doSpell's
  cleanse executor (map clicks can't waste MP on a clean ally).
- **No menu blink while target-picking (hud.js + battle.js)**:
  `GAME.boardBusy(opts)` takes `{ignoreCamera:true}`; `_hudBoardBusy` passes
  it while `st.pendingTarget && !st._actionExecuting`. The caster→target
  TPS preview glide no longer hides the whole Horologe on every first click
  (that blink was why the two-click confirm read as broken).
- **Big green CONFIRM button (hud.js)**: `.hrlg-confirm` banner above the
  view tab whenever a ✓ pick is pending in any targeting view (attack/spell/
  item target drums AND free-aim); fires the same selectTargetFromMenu
  confirm. The pending row also gets `.pend` (green edge, pulse) + a
  "✓ TARGET" chip instead of the old tiny checkmark.
- **Caster-POV camera on MAP clicks (battle.js clickTile)**: first click on a
  unit while attack/spell/item is armed now calls `_tpsTargetShot` (menu
  picks already did); selectTargetFromMenu's camera condition switched from
  actionMenuView-list to actionMode-based so it also fires for free-aim
  spell target lists.
- **View tab names the armed tool (hud.js)**: aim views show the SPELL/ITEM
  name (was "Abilities"/"Items"); aim viewKey includes the tool so the drum
  resets per spell.
- **Target drum for tile-aim spells (hud.js)**: aim|spell view now renders
  `_hrlgTargetBlades` + CANCEL whenever `_getSpellValidTargets` has units
  (kinds in `_tileOnlyKinds` — placements/deploys/teleport/dash/seeds —
  keep the lone CANCEL). Both paths (list pick / board click) always exist.
- **Back = exactly one level (ui.js handleBackAction)**: armed spell aim →
  ABILITIES list (was cancelActionSelection → root); armed item → ITEMS;
  target lists clear pending AND step out in one press (the pending-only
  step made back feel dead). hud.js: right-click ANYWHERE on the rig =
  crown back (never END TURN) — the board's right-click handler never fired
  over the HUD, which is why back "randomly didn't work".
- **Drum wheel rework (hud.js)**: WINDOW-capture wheel listener while the
  menu is mounted — any wheel inside the rig's bounding box cycles the drum
  (delta ACCUMULATION, one row per ~80px, deltaMode-aware) instead of
  leaking to board zoom the moment the pointer drifts off a blade. Skips
  events inside `.pause-card/.ew-dialog/.modal`.
- **Scrolled-out ≠ disabled (hud.js)**: `_hrlgSlot` shows TWO peek rows
  (op 0.62/0.3, full color); disabled rows are now categorically different —
  flat, desaturated, DASHED left edge, red reason tag. Overflow arrows moved
  past the second peek row (`_arrowTy` +2.55).

## CAMERA OVERHAUL round 4 — boom crane-over + orbit continuity (2026-07-09, same session)
Token `20260709x` → `20260709y`. three-camera.js, battle.js, state.js.
- **Boom collision CRANES OVER obstacles** (three-camera.js): when terrain
  blocks the pivot→eye boom of a TPS/keep-subject shot, the eye now keeps
  the full boom length and RAISES just enough to clear the height field
  (exact LOS: needY = max over samples of pivY + (g+clear−pivY)/t), falling
  back to the old dolly-in only past a crane cap (pivY + dist×1.15). The old
  dolly-only response jammed the lens to 0.14×boom whenever a unit stood
  against a cliff — the "turn shot is a zoomed-in wall, my unit isn't even
  on screen" bug and the "action cam way too zoomed in" bug.
- **Roof-aware ground**: new `window._camGroundPx(tx,ty)` (battle.js, =
  tileElevationZ: terrain + walkable-roof px). ThreeCamera `_groundYWorld`
  prefers it, and `_cineTpsAnchor`'s subject lift now uses
  `unitElevationZ(unit) − _camGroundPx(tile)` (covers airborne AND standing
  on structures).
- **Orbit keeps the TPS rig**: middle-drag / right-stick / 3-finger orbits
  set `state._userOrbiting`; `camera._apply` drops `_tpsHold` only on a real
  PAN (`_userPanning && !_userOrbiting`). Middle-clicking during the turn
  shot used to release the rig instantly (pivot+aim swap = perceived random
  zoom-out); now you orbit around your character, and only RMB-pan / edge
  pan detaches.
- **Tilt cap 135° → 170°** everywhere (MMB drag, 3-finger touch, right
  stick): can look nearly straight up at the zenith.
- **Edge pan yields to turn activations**: `_deferredTurnPanUnitId` set →
  edge pan stops and delivers the pan, so a mouse parked at the screen edge
  can never leave the camera on the previous action's framing when a new
  unit's turn starts.
NOT playtested (RULE #1c). Watch: crane cap feel on tall walls (falls back
to dolly ≥5-ish levels), shoulder offset side flip when orbiting 180° under
a hold (cosmetic).

## CAMERA OVERHAUL round 3 — elevation + edge pan (2026-07-09, same session)
Token `20260709w` → `20260709x`. battle.js, state.js. User feedback fixes:
- **Airborne TPS pivot** (`_cineTpsAnchor`): the rig anchors its pivot at the
  GROUND under the subject, so every shot for/at a FLYER framed the empty
  ground beneath it. The shoulder lift now adds `_getElevationPx(unit.z) −
  groundH×ts` for airborne subjects. Fixes flyer turn shots, flyer action
  shots (attacking up AND down), dash cams with a flying caster.
- **Airborne target resolution** (`selectTargetFromMenu`): `unitAt(x,y)`
  prefers the GROUND unit of a stack, so picking an airborne target from the
  menu aimed the TPS shot at whoever stood beneath it — never looked up. Now
  resolves `unitAt(x,y,z)` first (menu passes the target's z).
- **Vertical gap in the boom**: `_tpsTargetShot` and `_playCineActionShot`
  size the boom from `hypot(horizontalTiles, elevGapTiles)` so steep up/down
  shots get the same breathing room as long flat ones.
- **Tactical distance**: `MAX_AUTO_ZOOM_OUT_TILES` 12 → 20 (the 12-row clamp
  was why tactical hugged the board); close preset 1.45 → 1.35; Move/spell
  tile-aim zoom = the WIDER of range-fit and `getDefaultZoom()`. TPS shots
  keep their fixed world boom, so third-person stays closer than tactical.
- **Edge pan (League-style)** in state.js next to the drag handlers: cursor
  within 20 px of the viewport edge pans that way (1000 px/sec screen-space,
  converted via `ThreeCamera.screenDeltaToWorldXZ`, CSS-fallback math too).
  Gated: battle/editor phase, cursor over the battlefield (canvas /
  #boardStage / #board / .map-center), no pointer lock, no hand drag, no
  dialog, camera not busy / no cine shot / no tween. Sets `_userPanning`
  while active (height latch + TPS-hold release like a real drag), and
  delivers a deferred turn pan on stop.
NOT playtested (RULE #1c). Watch: edge pan speed feel; `_edgeOverBoard`
selector coverage if the battlefield wrapper classes change.

## CAMERA OVERHAUL round 2 (2026-07-09, later session)
Token `20260709v` → `20260709w`. three-camera.js, battle.js, ui.js.
- **Unified collision rig (three-camera.js `sync`)**: the three aim branches
  (TPS / cine keep-subject / free-look) collapsed into ONE rig. Every mode now
  ray-marches the pivot→eye boom against the height field and floors the eye
  above the ground — the camera can NEVER go below the map. Board free-look
  craned past 90° aims ALONG the view dir from just above the ground (sky
  visible, unit rides the lower frame); level/down and `_cineKeepSubject`
  keep the classic look-at-focal orbit. The zodiac/celestial sky cinematic
  (state.js `playSkyCinematic`) no longer dives under the board.
- **Move/jump = one CANONICAL tactical view** (`setActionMode`): always
  moveTo(tilt = active preset's tactical tilt, zoom fit to the unit's move
  range `computeZoomForVisibleTiles(2*mv+4)`, centred on the unit). No more
  "relative nudge only if >8° off". Spell tile-aim uses the same
  `getTacticalTilt()`.
- **Turn TPS shot is over-the-shoulder**: `_tpsUnitShot` pushes the focal
  0.55 tiles screen-right (`TPS_SHOULDER_TILES`, same as Strike Mode's
  `SHOULDER_TILES`) so the character rides left-of-centre, not dead-centre.
- **View presets (C key / pad camera button)**: `CAMERA_PRESETS`
  standard(50°, 1.0×, FOV45) / close(58°, 1.45×, FOV50) / far(38°, 0.72×,
  FOV42), persisted in `ew_cameraPreset`. Preset tilt drives `_restTilt` +
  `getTacticalTilt()`; preset zoomMult scales `getDefaultZoom()` (so it
  sticks); FOV via new `ThreeCamera.setFOV/getFOV` (applied lazily in
  `getCameraMode`). `cycleCameraMode` → `cycleCameraPreset`.
  `_setCameraMode_RETIRED` + CAMERA_MODE_LABELS/ICONS deleted.
- **Hidden-info leaks fixed**: `_shouldCameraFollowUnit` +
  `playOffensiveActionCamera` + `playCinematicAttack` now also refuse to
  follow CONCEALED (invisible/smoke) actors with fog OFF; floating combat
  text (`_realShowFloatingTextAtTile_impl`) drops pops on units/tiles the
  viewer can't see (fog + concealment; `_fogRevealTiles` window still shows).
- **Attack target cycling**: Tab cycles basic-attack targets too
  (`cycleAttackTarget`, `state._attackCycleTargets`), swinging the TPS shot
  per target. Item target picks also fire `_tpsTargetShot` now.
NOT playtested (RULE #1c). Watch: preset far zoom vs `clampAutoZoom` floor
(12-tile cap can re-clamp wide framings on non-bypass moves), the tilt-90°
aim handoff during the sky cinematic tween (damped, should be invisible).

## CONTEXTUAL CAMERA — modes retired (2026-07-09, same session)
Token `20260709u` → `20260709v`. battle.js, ui.js, hud.js. The Tactical/
Follow/Cinematic camera-mode buttons are GONE; the camera is contextual:
- **Your unit's turn starts** → TPS behind the unit (`_tpsUnitShot`, tilt 78,
  boom via `_tpsBoomZoom`, yaw = behind facing).
- **Move/jump or a tile-targeted/orientable spell armed** → automatic
  tactical overhead (rest tilt clamped ≤ REST_TILT_MAX; spells add the
  range-fitting zoom). Drops the hold.
- **Enemy target select/cycle** (attack arm, unit-target spell arm,
  `cycleSpellTarget`, `selectTargetFromMenu`) → `_tpsTargetShot(caster, tgt)`
  — caster-anchored TPS looking at THAT enemy, same slope-tilt/off-axis-yaw
  math as the action shot so the preview == the cast framing.
- **Back to root menu** (cancelActionSelection, ui.js) → `window._tpsTurnShot()`.
- **End of round** → tactical overview (hold dropped, tilt clamped).
- **Action execution** → the TPS action shots (previous entry).
Mechanism: `camera._tpsHold` keeps `_cineTps` engaged with no shot id; it
drops in `camera._apply` on hand-pan / phase change / winner / full-map
overview, and explicitly at move-arm, tile-spell-arm, AI turn activation and
EOR. `softResetToUnit` lands post-action returns back on the TPS turn shot
while the hold is live (except `focusTarget` pans); `_armLevelSettle` settles
to TPS_TURN_TILT (not the overhead) under the hold.
Retirement details: `getCameraMode()` pinned to 'tactical' AND force-sets
`state.cinematicActionCam = true`; `isFollowCamMode()` → false (this keeps
the state.js pan-detach toast + follow branches dormant); `setCameraMode` is
an inert stub (old body kept as `_setCameraMode_RETIRED`); `cycleCameraMode`
just toasts "CAMERA IS AUTOMATIC" ('C' key / pad button). ui.js boot no
longer reads `ew_cameraMode`; the pause-menu Camera Mode selector row was
replaced with an explanatory note; hud.js hints-bar cam buttons removed.
NOT playtested (RULE #1c). Watch: hotseat second-seat framing (non-viewer
local turns fall back to tactical), _tpsHold leaking TPS pitch into a pan.

## ACTION CAMERA = the Strike Mode TPS rig (2026-07-09, same session)
Token `20260709t` → `20260709u`. battle.js + three-camera.js. The main game's
cinematic action shots now run on the Strike Mode third-person rig.

- **Mechanism**: new `camera._cineTps` flag. `ThreeCamera.sync` takes the TPS
  branch when `_tpsCollide || _cineTps`. The flag AUTO-RELEASES in
  `camera._apply()` whenever `_cineShotId == null` — so all ~12 existing
  restore/reset/interrupt paths work untouched, none of them know the rig
  exists. (`_tpsSubject` is preserved if Strike Mode owns it via _tpsCollide.)
- **Helpers (battle.js, above _playCineActionShot)**: `_tpsBoomZoom(len)`
  (fixed world boom: 4.6 tiles + 0.22/tile of gap, cap 7 — encodes as zoom =
  baseDist/(ts·dist)), `_tpsShoulderLift(unit)` (0.8 × getUnitVisualHeight),
  `_cineTpsAnchor(pos, unit)` (sets _cineTps/_tpsSubject/_tpsHeadLift;
  returns false when 3D inactive → callers keep the LEGACY zoom maths as the
  2D fallback — don't delete those branches).
- **_playCineActionShot / animateDashActionCamera**: anchored on the caster /
  launch spot; slope-following tilt + off-axis yaw kept; vertical-fit zoom
  maths only used in the 2D fallback (the aim-ray handles elevation).
- **_playDescentCam (meteor/nuke/saucer)** beat tilts are now rig-dependent:
  establish 78 / SKY **122** / ground 64 when TPS (60/84/54 legacy). 122° is a
  REAL past-horizon crane — the old rig froze at eye level so 84 was its max.
  Beat 3 re-anchors `_cineTpsAnchor(target, target-if-unit)` so the landing
  frames the victim at its own shoulder height ("caster looks up at the
  meteor, then the target takes the hit").
- Engage order matters: `_cineShotId` must be set before/synchronously with
  `_cineTpsAnchor` (the auto-release keys off it); all three shots do this in
  one JS tick, no _apply can interleave.
- Not playtested (RULE #1c) — syntax-checked only. Watch: mid-shot manual pan
  keeps _cineTps until something clears _cineShotId (pre-existing interrupt
  paths do); smoothing eats the ~120ms eye jump when the rig engages.

## STRIKE MODE round 2 — camera rebuilt + Minecraft hotbar (2026-07-09, later session)
Token `20260709s` → `20260709t`. battle.js (ShooterControls + setTool guard),
three-camera.js (TPS rig), three-renderer.js (walker facing + APIs). Fixes for:
flipped/clamped vertical look, can't look up past eye level, inconsistent
camera height per character, units walking BACKWARDS, space=end-turn.

- **WALKING BACKWARDS root cause**: `_freeRoamTick` rotated `entry.group`
  toward the heading, but the GLB sits inside a wrapper (`_ew_facingSprite`)
  whose rotation.y the per-frame gameplay-facing pass (`_updateUnitFacing`)
  overwrites from `unit.facing` — the two yaws COMPOSED (stale facing ≈ π →
  moonwalk). Fix: the walker now writes `unit.facing = {dx:mx, dy:my}` and
  keeps the outer group at 0. One writer only. (Applies to hub roam too.)
- **Camera rig (three-camera.js `_tpsCollide` branch)**:
  1. Pivot is anchored to the SUBJECT's ground tile (`cam._tpsSubject`, walker
     float pos) + `cam._tpsHeadLift` = 0.8 × the model's real rendered height
     (`ThreeRenderer.getUnitVisualHeight(uid)` = ts·RATIO·heightRatio) — short
     and tall characters now get the identical over-the-shoulder frame. The
     old focal-height machinery added a unit-lift only when a unit stood on
     the ROUNDED focal (the shoulder offset often lands on a neighbour tile)
     → shot height wandered.
  2. Gaze aims ALONG the view direction (`look = pivot + dir·2.5ts`), not
     `lookAt(pivot)` — lookAt capped the gaze at eye level once the eye
     floored on the ground (THE "can't look up" bug). Colinear when
     unobstructed, so nothing changes in the normal case; craning past 90°
     now genuinely shows sky with the character riding the lower frame.
- **Pitch, one convention**: ShooterControls stores `pitch` (deg vs horizon,
  −62…+55, default −14); engine tilt derived once as `90 + pitch`. Mouse
  up = look up (standard); `window.EW_INVERT_LOOK_Y = true` flips.
- **Fixed boom length**: camera distance is a constant 4.2 tiles of world
  (`zoom = baseDist·zoomMult / (ts·4.2)`) instead of getDefaultZoom()-derived
  (which scaled with board size). Zoom = Ctrl+wheel or pad triggers,
  zoomMult 0.6–1.9. Shoulder offset = 0.55 tiles screen-right (fwd push
  removed — the aim-ray framing makes it redundant).
- **SPACE = JUMP** (cosmetic hop; walker `noJump` removed, new
  `hubFreeRoam.setJump(on)` channel since battle roam runs `noKeys`). SPACE
  swallowed in capture so ui.js's end-turn binding can't fire; **ENTER = end
  turn** (same double-press confirm via `_ewRequestEndTurn`).
- **Minecraft hotbar**: slot 0 = ⚔ basic attack, 1..n = abilities. WHEEL
  scrolls the cursor (pad L/R too), selected slot lifts + preview strip above
  the bar (name/AP/MP/range + why-dead reason). A slot is GREYED when
  unaffordable (AP/MP/cooldown) OR nothing is in range **from the tile the
  player is standing on** (`_castableFromHere`: selfCast → ok; tileTargeted →
  getSpellRangeTiles>0; else _getSpellValidTargets>0 — provisional unit.x/y so
  it live-updates as you walk; barKey includes x/y). Selecting a dead slot
  never arms and drops any aim; hotkey on a dead slot beeps + toast. LMB with
  a spell-slot held re-arms it (movement drops aim) and casts in the same
  click if no walk was pending.
- `state.thirdPersonCamera` (a read-only gate in state.js's right-drag pan /
  middle-drag orbit handlers that was never set anywhere) is now set while
  ShooterControls owns the camera — legacy drags stand down.
- setTool's range-framing `focusBoardCameraOnTiles` / `_softResetCameraToUnit`
  now skip when `_shooterCamOwns()` (they fought the per-frame snap).
- ShooterControls `_battleActive()` additionally requires
  `ThreeRenderer.isActive()` — no TPS ownership over the 2D fallback.
- Syntax-checked only (RULE #1c), not playtested.

## STRIKE MODE — third-person shooter controls (2026-07-09, EXPERIMENTAL)

New mode card "Strike Mode" 🎯 (BETA) in the PvP picker. Rules = a straight TDM
clone (`MULTIPLAYER_MODES.shooter`, state.js, `scoringType:'kills'`,
`isShooter:true` is the control-scheme flag; `window._isShooterMode()`).
Intent: prove out modern third-person controls, then graduate them to the whole
game. Nothing about turns/AP/spells changed — only how the player drives them.

Architecture (all inside `ShooterControls`, battle.js, right after the
camera-mode block; `window.ShooterControls`, `window._shooterCamOwns()`):
- **Camera**: per-frame `camera.snap({x,y,tilt,yaw,zoom})` following the
  walker's float position while a LOCAL unit is active (releases during AI
  turns so stock framing shows the enemy acting). OVER-THE-SHOULDER framing:
  the orbit focal is `_shoulderFocal()` — pushed ~0.95 tiles toward
  screen-right + 0.35 ahead (scaled by 1/zoomMult), so the character rides
  lower-LEFT of centre and the reticle (50%, 46%) has a clear line. Mouse look
  via Pointer Lock — click the board to grab, ESC releases; right stick on a
  pad. Tilt clamped 32–106°, wheel/triggers zoom. Every competing camera
  writer either checks `window._shooterCamOwns()` (ui.js WASD focus pans,
  EWPad `_cameraFrame`, `_mdFreeRoamCam`) or is cancelled by the per-frame
  snap. NOTE `_hubActive()` in ShooterControls means the GUILD HUB roam
  specifically (dungeon mode + `_mdPhase==='hub'`) — the battle roam also runs
  through `hubFreeRoam`, so the gate must distinguish them.
- **Movement**: CONTINUOUS free-roam, exactly like the Guild Hub — the
  renderer's `_freeRoam` walker (generalized with opts: `noKeys`, `noJump`,
  `parkAtUnit`, `tileAllowed`, `onTile`) drives the model in float coords with
  real walk/run clips, camera-relative to the live 3D camera. Turn economy is
  preserved by FENCING: `_startRoam` runs ui.js `_initWasdState(u)` (exposed as
  `window._initWasdState` + `window._wasdRingSets`) and passes ring1∪ring2∪
  origin as `tileAllowed`; every tile crossing is a PROVISIONAL move (unit.x/y
  mutated, same contract as the old tile-stepper), and the stock
  `_commitWasdMove` bills 1 or 2 AP for wherever the player stands when they
  cast / attack / end turn / step on a trap (onTile force-commits on enemy
  bombs + warp runes). After each action resolves the walker restarts with
  fresh rings (`_roamFrame`) — that's the seamless move→cast→move loop.
  ShooterControls owns the keyboard (capture-phase WASD/Shift → held set →
  `hubFreeRoam.setPadInput` vector each frame); pad left stick feeds the same
  channel as an analog vector. Movement input while aiming drops the aim
  (throttled `handleBackAction`), and the walk resumes next frame.
  `parkAtUnit` matters: a battle-roam stop must never write `unit.x/y` (the
  commit/rollback machinery owns it) — it only parks the model on the unit's
  logical tile.
- **Aiming**: fixed reticle at (50%, 40%) of the canvas. Per frame it runs
  `ThreeRenderer.hoverAtScreen(aim)` (real hover pipeline → range/AoE previews
  track the reticle; it also sets the renderer's `_lastMouseClientX/Y` so the
  camera-move hover refresh follows the reticle). LMB = `clickAtScreen(aim)`
  (the real click pipeline: unit-sprite z, stacked units, towers). 1-9 arm
  spells (`setTool('spell', name)` — ui.js wrapper auto-commits a provisional
  walk), same digit or RMB/Q cancels, LMB with nothing armed = basic attack
  (arms 'attack' mode; if no walk was pending it fires the same click).
- **HUD**: DIY DOM strip (`#shooterBar`, bottom 17%) listing abilities with
  hotkey/AP/MP, `#shooterReticle` (tints red/green over enemy/ally),
  `#shooterHint` "click to take control". Underfoot cyan decal via new
  `ThreeRenderer.setUnderfootTile(x,y)` (excluded from rebuildHighlights sweep).
- **Gamepad**: `window._shooterPadFrame(...)` — EWPad's `_frame` hands the whole
  pad frame over while the layer owns the camera (gate in state.js). Left stick
  walk, right stick look, A fire, B cancel, X(bound endTurn) end turn, L/R
  cycle spells, triggers zoom, start pause, respects EWPad bindings/opts.
- **Renderer API added** (three-renderer.js): `pickAtScreen`, `hoverAtScreen`,
  `clickAtScreen` (extracted `_screenClick`), `setUnderfootTile`, `getCanvas`,
  `hubFreeRoam.setPadInput(ix,iy,run)` + `hubFreeRoam.pos()`.

**Guild-Hub camera-follow FIX**: `_mdFreeRoamCam` (battle.js) previously wrote
`camera.x/y` bare, which left `_computedElevZ` (only refreshed inside
`camera._apply()`) and the smoothing rig frozen at hub entry → the eye never
followed the walker. It now calls `camera.snap({x,y})` per tick (and defers
entirely to ShooterControls when that owns the camera — the hub free-roam now
has the same pointer-lock mouse-look TPS camera; hub movement was already
camera-relative so mouse-look steers naturally). Pads walk the hub through
`hubFreeRoam.setPadInput`.

Playtest watch-list for this mode: pointer-lock grab/release timing, reticle
pick landing short (tilt too low → ray hits near the unit; crank tilt up to aim
far), hotbar overlapping the Horologe drum, first-click-swallow when grabbing
lock, WASD cadence vs `_wasdAnimating` (steps dropped while a hop tween runs),
`_userPanning` leaks freezing the focal height.

## MYSTERY DUNGEON round 3 fixes (2026-07-08, same session) — feedback pass

- **Own roster, start ALONE:** MD progression is separate from account unlocks —
  `ew-md-save-v1.unlockedRaces`, starts `['homosapien']` (`MD_STARTER_RACES`,
  state.js). Char select lists only that roster; hub NPCs come only from it
  (fresh save = empty plaza). Each dungeon CLEAR recruits one random 3D-ready
  race (`_mdEndRun`, shown on the result overlay + log).
- **Stairs = the engine's existing 3D staircase**, not custom geometry: the
  floor exit tile is `barrier_passage` with an explicit `sd` (stairDir) on its
  top voxel (stamped post-`M.finish()` in `generateMdFloor`; ascends toward a
  wall neighbour). `_isStairTile`/`_buildStairMesh` render it like any map;
  objects are auto-skipped on barrier_passage tiles. My custom
  `_buildDescentStairs3D` prop is REMOVED.
- **Cave = existing 'geode' monument** (open rock shell + glowing crystals, no
  `_MON_COLLISION` profile → walkable) at the hub gate; gate tiles are plain
  `cave_floor`. GOTCHA discovered: the `cave_entrance` TERRAIN carries sprite
  art via TERRAIN_SPRITES (that was "the cave sprites"), and the object key is
  in `_CROSS_BILLBOARD_KEYS` — avoid both for 3D-looking props. My custom
  `_buildCaveEntrance3D` rock-blob prop is REMOVED (looked bad).
- **No surprise accessories:** the delver's auto-kit strips accessory1/2
  (class default equipment applies); spells/items still auto-filled.

## MYSTERY DUNGEON MODE + BIG-MAP PERF PASS (2026-07-08) — data.js, state.js, map.js, battle.js, three-renderer.js, three-camera.js, index.html, styles-base.css

New PvE mode: PMD-style dungeon crawl. Entry = **main-menu "Mystery Dungeon" button**
(`window._goToMysteryDungeon`, map.js) → party builder → **Guild Hub** (8×8, id
`md_hub`) where the player's UNLOCKED roster loiters as NPCs → step on the east-edge
cave entrance → 10 procedurally generated maze floors (id `md_floor`) → stairs on
floor 10 = clear. Gold banked via `ProfileSystem.creditLocalGold`.

> **2026-09-05 — the Guild Hub board is OUT of the flow.** The D.O.O.R. HQ is the
> hub. Entry = the CONDEMNED CROSSING door (Training Facility) or the classic
> main-menu button → `mdCharPage` (hero + job, first-companion pick on a fresh
> save, roster companions with a job each — the old cave-gate `mdParty` menu) →
> ENTER = `window._mdLaunchRun(cfg)` (battle.js) → Floor 1 directly. Run end =
> "Return to Headquarters" (`_mdReturnToHub` → `_mdExitToMenu` → `backToMainMenu`
> → `_hqReturnOrMenu`). `md_hub`, `hubFreeRoam`, `_mdOpenPartySelect` still exist,
> unused. Harness note: a playtest of MD no longer needs the hub walk — the party
> page's ENTER starts the floor.

- **Data layer (data.js, after `_mfRegisterAll`):** `MD_DUNGEONS` registry (one
  dungeon: `agartha_depths`, themed on prebuilt_agartha), `_mdBuildHub()` (registers
  `PREBUILT_MAPS.md_hub` + layout preset; hub entry carries `_mdEntrance` +
  `_mdNpcSpots`), `generateMdFloor(dungeonId, floor, seed, partySize)` (rooms +
  L-corridors + loop + dead-end stubs; walls = height-6 `cave_wall` columns on a
  height-3 floor → blocks ground move (MAX_CLIMB 1) AND LOS, zero engine special-
  casing; emits a full PREBUILT_MAPS-shaped entry + `_mdStairs` + `_mdEnemySpec`),
  `_mdRegisterFloor(entry)` (rewrites `PREBUILT_MAPS/MAP_LAYOUT_PRESETS/GAME_MODES
  ['md_floor']` per floor). Floors are non-square (12×9 → 20×15), floor 10 = boss
  arena. Generator validated headless: rooms/spawns/stairs all BFS-reachable across
  50 seed/floor combos (scratchpad test_mdgen.js pattern).
- **Ruleset:** `MULTIPLAYER_MODES.dungeon` (state.js) — `respawns:false`,
  `roundLimit:0`, `isDungeon:true`, `winConditions:['md_run']` (a sentinel: NO stock
  checkWin branch fires). `compatibleMaps` = [] (never in the PvP picker). `md_hub`
  GAME_MODES entry is hand-registered in state.js (kept OUT of EW_MAP_META so no Δ
  variants/picker cards get generated).
- **Runtime (battle.js, "MYSTERY DUNGEON — RUNTIME" block after
  startCampaignBattle):** state model `state._mdPhase` ('hub'|'floor'),
  `state._mdRun` {dungeonId, floor, seed, partyState}, guards `_mdEnded`/
  `_mdTransitioning`. Hooks: (1) startMatch calls `_mdOnBattlePrepared()` after
  `prepareBattleStateFromCurrentBuilds()` — hub: strips P2 units + spawns roster
  NPCs (`_mdNpc:true`, ap 0, player 1 so they're untargetable; filtered out of
  `buildBlitzTurnOrder` in state.js); floor: re-applies carried HP/MP, crowns the
  `2-0` unit as boss (+60% HP, `_isBoss`) on floor 10. (2) `_mdCheckStairs(unit)`
  in `completeMoveAlongPath` next to `checkFlagPickup` — entrance tile starts the
  run, stairs tile → `_mdAdvanceFloor()` (survivors' build/loadout/meta/HP/MP →
  `run.partyState`, party arrays compacted, board regenerated via
  `applyGameMode('md_floor')` + `startMatch()`, campaign-style, no reload).
  (3) `checkWin`/`checkWinConditionOnly` short-circuit for dungeon → `_mdCheckWin`
  (P1 wipe = `_mdEndRun(false)`; enemy wipe ends NOTHING — floors stay explorable).
  (4) stalemate no-contest voider + shot clock disabled for dungeon. Enemies are
  generated per floor like campaign (partyMeta `_campaignEnemyLevel`; the createUnit
  campaign-level gate in map.js now also accepts `state._mdRun`). Run end →
  `_mdShowResultOverlay` (vic* DOM) → `_mdReturnToHub()` (restores the pre-run
  party snapshot `state._mdHomeParty`, reloads hub). VS splash is skipped for all
  dungeon boards. Persistent progress: `ew-md-save-v1` (bestFloor/clears/runs) via
  `loadMdSave/saveMdSave` (state.js).
- **NOT done yet (v2 candidates):** fog-of-war exploration (works but disables the
  terrain/grass merge — see below), items/chests on floors, multiple dungeons
  (registry supports it), hub interactions (talk to NPCs), mid-run save/resume
  across reloads, XP/leveling for the player party during a run.

**Big-map perf pass (why >8×8 tanked weak GPUs; Minecraft comparison):** Minecraft
merges chunks into few big meshes; we drew almost everything per-tile ×3 (main +
shadow depth + raycast). Fixed in three-renderer.js/three-camera.js:
1. **Grass tufts now bake into ONE merged mesh** per board (was: 1 mesh/draw call
   per tuft, ~59% of grass tiles) — world-space verts, shared material. Under
   fog-of-war it falls back to per-tile tufts (fog reveals decos per tile), same
   policy as the terrain batcher.
2. **All terrain decorations (grass/rocks/crystals) no longer cast/receive shadows
   and are excluded from raycasting** (`raycast = noop`, `_ew_shadowFlagged` set
   preemptively) — they were tripling the per-tile cost via the sun depth pass and
   every hover/pan pick.
3. **Grass density scales down past 12×12** (`coverage × 144/area`, floor 0.28) so
   total blade count stays ~constant on huge boards.
4. **`_updateLavaEmissive` no longer walks every tile mesh every frame** — lava
   list cached per terrain rebuild (`_lavaMeshCache`, nulled in rebuildTerrain).
5. **`_computeObjectSerial` (full-board hash, polled every frame) is TTL-cached
   200ms** — object rebuilds can lag placement by ≤200ms, imperceptible.
6. **Rock cluster materials quantized+cached** (`_rockMatCache`, was a fresh
   material per rock) and **one shared Raycaster** in three-camera.js picking.
   Remaining known big-map costs (untouched): terrain merge still off under
   fog-of-war/editor; ~7-pass post stack has no low-spec off switch.

## FIRE/WATER/LIGHTNING VFX PASS (2026-07-08) — three-vfx-effects.js, three-renderer.js, battle.js

- **Burning tiles are ray-marched volumetric fire.** `_syncTileFlames()` in
  three-vfx-effects.js reconciles `state.burningTiles` every frame into per-tile
  meshes: a unit BoxGeometry (BackSide, base lifted +2px off the tile to avoid
  z-fighting) whose fragment shader marches 18 jittered steps through a 3D flame
  density field — 4 offset noise-eroded tapering columns, 3-octave 3D value-noise
  fbm advected downward + a fine detail octave — accumulating emission through a
  black→red→orange→white heat ramp. `uCamLocal` (camera in unit-box space) is
  updated in `onBeforeRender` via `worldToLocal`. `uVig` dims/squashes dying fires
  (t rounds left) and drives a grow-in on ignite. Crossed-plane v1 (looked flat/
  cartoonish) and the older gradient sprites are gone; `_tickBurningTiles` only
  spawns embers/smoke/ground glow now. Scene comes from `ThreeVFX._getScene()`;
  meshes rebuilt if the scene ref changes; disposed in `clear()`. The flame shape/
  colors were tuned with an offline Node raymarcher (scratchpad fire_raymarch.js
  pattern) — port changes back there if retuning.
- **Fire spells spawn volumetric flame bursts.** `_spawnEffect` checks each
  effect def once (`_flameVolumeInfo`, cached on the def) for floor-anchored
  `flame`/`flame-hot` sprite layers; if found it spawns `spawnFlameBurst3D(tx,ty,
  {lifeMs,hScale,rScale})` — the same ray-marched volume as burning tiles with a
  grow-in/rage/fade envelope — and SKIPS those flat sprite layers (torso-anchored
  flame layers on burning units keep their sprites). Life/size derive from the
  skipped layers' ml/h1. Re-triggering a tile mid-burst (wall-of-fire re-ignition)
  extends the burn instead of stacking meshes; concurrent bursts capped at 24.
  Covers impacts, per-tile AoE bursts and walls — they all funnel through
  `_spawnEffect`. Exported as `ThreeVFXEffects.spawnFlameBurst3D` for bespoke use.
- **Water tops use the iterative turbulence caustic.** In `_buildFluidTopMat`
  (three-renderer.js) the old sin-interference caustics + fat glints (the "blobs on
  the water") were replaced by the classic 4-iteration sin/cos filament caustic in
  world space (`mod(ewP*PI, TAU) - 250` — the -250 offset is load-bearing, keeps the
  1/length terms bounded). Glint threshold tightened to pixel-fine sparkles.
- **Electrified water/metal draws real lightning, no ⚡ emoji.**
  `_conductionArcVfx(ox, oy, tiles, victimTiles)` in battle.js BFS-walks the
  connected pool/sheet from the strike tile and draws `ThreeLightning.boltVfx`
  surface arcs hop-by-hop (55ms per BFS ring, capped at ~48 arcs); victim tiles get
  an upward bolt through the unit + spark-elec burst. `_reactLightningWater` /
  `_reactLightningMetal` collect victims first, then call it; the ⚡ floating text
  only shows when 3D is inactive (2D fallback). The elemental tile-cast (⚡ at a
  lake) uses `ThreeLightning.strikeFromSky` instead of the emoji, same fallback.

## 3D GEOMETRY/TEXTURE PASS (2026-07-08) — three-renderer.js, three-vfx-effects.js, sprites.js, data.js, battle.js
Token `20260708h` → `20260708j`. Syntax-checked only (RULE #1c), not playtested.
1. **Textures.** R2 terrain folder holds exactly THREE marbles: `marble.png`,
   `marble_2.png`, `marble_light.png` (the last was unregistered — now a
   texture-only `TERRAIN_SPRITES.marble_light` entry, NOT a placeable terrain).
   Prop builders that wore muddy `marble` (throne, seraph, basilica, candy cane,
   mannequin) now wear `marble_light`; Zeus-bolt slab wears `marble_2`. Probed
   the CDN for other variants (marble_3+, bone, skull, granite, stone…): 404.
2. **Traffic light** (`_buildTrafficLight3D`): the yellow signal-head assembly
   (housing+lamps+visors+glows) now lives in a `headG` pivot rotated 90° at the
   mast-arm end so lamps face traffic passing UNDER the arm, not down the arm.
3. **Moon flag** (`_hzFlag`): canvas-painted stars-and-stripes
   (`_hzGetFlagTexture`, cached) on a 16-segment plane with a frozen sine
   ripple + top crossbar rod — replaces the 7 flat-color stripe boxes.
4. **Saucer unification** (`_hzSaucer`): Area-51/sky saucer rebuilt on the SAME
   7-point LatheGeometry hull profile + metal.png cladding as the hero spell
   UFO (`_sigBuildUFO`, three-vfx-effects.js) — glow dome, torus rim, 10 rim
   lights; struts + tractor beam kept.
5. **Deployables now have real 3D props** — `_DEPLOY_3D_BUILDERS` map (next to
   the old Tesla special-case in `rebuildDeployables`): Bone Wall (femur
   palisade + skull), Pillar of Atlantis (fluted marble_light column, glowing
   orichalcum band), Totem Drop (3 carved faces + thunderbird wings), Federation
   Beacon (aluminium pylon + floating crystal), Lucid Trap (dreamcatcher),
   Flashbang Mine (brass disc mine). Builders share `_deployMat`/`_deployGlowMat`
   /`_deployFinish` helpers (Tesla-coil style: `_getTeslaTex` + MeshBasic).
6. **Gate pairs finally render.** `state._gatePairs` (Grave Passage / Tunnel
   Network) had NO visual at all. Both endpoints now draw a prop in
   rebuildDeployables (`_buildGraveGate3D` sandstone tomb door w/ purple void,
   `_buildTunnelMound3D` dirt mound w/ shaft hole), and gate pairs are hashed
   into `_computeDeployableSerial` (tag 9, incl. usesLeft).
7. **New monuments** registered in `_monBuilders` + horizon theme rosters:
   `woodcross` (_hzWoodCross → ruins/dark), `skull` (_hzGrinSkull, laughing-or-
   screaming half-buried skull → infernal/dark), `fleshmound` (_hzFleshMound,
   eyes+fangs meat heap → infernal), `tome` (_hzTome, floating open
   bible/grimoire → divine). Usable as on-board `state.monuments` kinds too.
8a. **R2 terrain folder is BIGGER than the code registry** (user screenshots,
   2026-07-08). Now ALL registered in `TERRAIN_SPRITES` (texture-only keys):
   leather(_2), enamel_2, mars(_2), fur(_2,_3), tigerfur(_2), skin, rubber(_2),
   damask(1-4), floral(_2), diamond, brokenglass, gunmetal(_2), copper,
   concrete_floor, checkerboard_2/3, drywall_5, dirt_slope,
   grass/rocks_dark_fantasy, ice_1, igloo, latticegarden, noise, tilefloor(_2).
   Applied: **enamel = bone** everywhere (bone arch, dragon skull, whalebones,
   cattle skull, grin skull, Bone Wall deployable, spectral skull VFX);
   leather = tome/book covers; mars = Cydonia face; rubber = weather balloon;
   skin = Backrooms mannequin + flesh-mound lobes. `tilefloor`/`tilefloor_2`
   are REAL terrains (data.js TERRAIN_RULES + stone salvage family in
   battle.js getTerrainMaterial): D.U.M.B. floor/spawns/deltaPad → tilefloor,
   CERN → tilefloor_2. Still unused, ready to theme: diamond, fur/tigerfur,
   floral, latticegarden, dark_fantasy variants, noise, dirt_slope.
8b. **Damask / igloo / stained glass** (token → `20260708k`): _hzThrone got a
   damask seat cushion + back panel + dais runner. `_hzIgloo` (igloo.png dome,
   vaulted entrance tunnel, hearth-lit doorway) — monument kind `igloo`, 3
   placed on the North Pole map (data.js monSym/mon). `_hzRoseWindow` (ruined
   cathedral wall, stone tracery ring, 6 brokenglass jewel petals + glowing
   heart) — kind `rosewindow`, added to divine + ruins sky rosters.
   `_hzBasilicaDome` drum now has 5 stained-glass windows (brokenglass tinted
   jewel colors + inner pulse glow) between its columns.
8. **New signature spell VFX** (three-vfx-effects.js, `_spell3DGeometry`):
   `_sigSacredRings3D` armillary = the seraphim's signature (raceAbsolution,
   raceRapture, and around the raceDivineJudgment blade drop — the "football"
   treatment); `_sigSkull3D` (laugh: chattering jaw / else looming scream —
   raceSoulDrain, raceCurseOfDecay, raceDeathPact, raceHexOfAgony);
   `_sigFleshMound3D` (racePlaguefield, raceDarkResurrection, raceShamblingHorde);
   `_sigCrystalBall3D` (raceCrystalBall, raceProphecyOfDisaster); `_sigTome3D`
   (raceDivineLight, exorcism holy variant); `_sigWoodCross3D` (exorcism,
   raceSmite). ⚠ Geometry only fires for intents that reach the registry:
   impact/aoe/aura/wall/descent — NOT bolt. Glow planes tip toward the diorama
   camera with `rotation.x = -0.6` (there is no ThreeRenderer.camera export).

## TERRAFORMING OVERHAUL (2026-07-07) — battle.js, data.js, ui.js, hud.js, ai.js, state.js, sprites.js, three-renderer.js
Token `20260708d` → `20260708e`. Design doc: `TERRAIN_SPELLS_PLAN.md` (repo
root). Six systems, all building on existing plumbing. NOT playtested this
session (per RULE #1c) — syntax-checked only; first live run should sanity-check
the ghost preview + a placeBlock/structure cast + a trap trigger.

1. **Terrain-spell ghost preview.** `ThreeRenderer.showTerrainGhost(changes)` /
   `clearTerrainGhost()` (three-renderer, after flashTelegraph): per-level
   translucent voxel boxes + solid edge lines (raise = cyan stack, lower = red
   carve volume, paint = flat family-colored decal), gentle fill-only pulse via
   `_updateTerrainGhostPulse` in renderFrame. Footprints come from
   `predictTerrainSpellChanges(unit, spell, tx, ty)` (battle.js, right after
   applyTerrainDeform; exported on GAME) — a PURE mirror of the
   terrainCreate/placeBlock/buildStructure handlers. ⚠ KEEP IN SYNC when
   editing those handlers. ui.js `updateAoePreview` drives it: terrain kinds
   skip the loud red AoE tiles (red only if spell.dmg) and get the ghost +
   quiet family-colored wash; `leaveTerrain` damage spells (Dragonfire lava
   etc.) keep red but add paint decals. Cleared in `clearAoePreview`
   (`_terrainGhost3dActive` flag) — every preview clear site funnels there.
2. **Calmer highlights (readability pass).** `_hlFragmentShader`: fill
   0.55→0.34, wash-toward-white cap 0.75→0.45, pulse 0.88±0.12→0.94±0.06.
   `_updatePreviewOverlayPulse`: 0.4..1.0 @5Hz → 0.7..1.0 @2.6Hz. Colors now
   stay saturated (color IS the semantics).
3. **Salvage economy.** `state.matBank = {player: {wood,stone,metal}}` (lazy
   `_matFor`, seeded `MAT_START_STOCK` {2,2,1}; reset via `state.matBank=null`
   at the 4 match-init sites alongside state.lumber). Gains: chop tree +1 wood
   (in `_fellTreeAt` credit branch, on top of Harvester lumber), smash column
   +1 of `getTerrainMaterial(terrain)` (wood/stone/metal families over EXISTING
   terrain keys — nothing for plain earth), destroyBuilding +2 stone +1 metal,
   turret kill +2 metal. Spending: `spell.materialCost = {stone:1}` gated in
   `canAffordSpell` (HUD/AI/doSpell inherit), spent via `spendMaterials` inside
   the placeBlock/buildStructure handlers. HUD spell rows show "Need 1 🪨"
   (hud.js reason chain); doSpell logs a salvage hint. GAME: getMaterials /
   gainMaterial / spendMaterials / canAffordMaterials / materialCostLabel /
   getTerrainMaterial.
4. **New element reactions** (extend triggerTerrainSpellReaction):
   ⚡+metal-family terrain (`metal*`, `aluminium` — incl. placed Steel Blocks) =
   `_reactLightningMetal` conducts across the connected sheet (50% tick, units
   standing on it); 🔥/⚡+crystal = `_reactCrystalShatter` (vein cap 12 →
   rubble_2 + 55 dmg to units on it; kills the MP-regen perk).
5. **placeBlock kind** (Minecraft building): stacks ONE voxel (+1 h, cap
   maxHeight 12) of spell.terrainType on the target column, lifting any
   grounded occupant (raise-a-sniper-pillar is intended); on water it REPLACES
   the surface = stepping stone. Guards: wall/objective/solid-object/building.
   Spells: `timberBlock` (Harvester+Engineer, 1 wood, wood_planks),
   `stoneBlock` (Engineer, 1 stone, cobblestone), `steelBlock` (Engineer,
   1 metal, metal → conducts).
6. **Crash-through.** `_tryCrashThrough(unit, nx, ny, {byUnit})`: pushed units
   now BREAK weak barriers instead of stopping — trees felled (pusher's team
   banks the wood), 1-high lips of wood-family/ice/crystal shattered
   (CRASH_THROUGH_DMG 12, push continues). Weight-gated: feather can't break
   anything, heavy/colossal also punch through stone-family. Wired into the
   cross-push (_applyAoeDamage), linePush, and displacement fling loops.
7. **Water settles.** `settleWaterAround(tiles)`: when ground is LOWERED beside
   standing water, water floods connected floor strictly below the pool's
   surface level (BFS, cap 16, deep_water at 2+ below; hazards bite via
   _applyKnockbackHazard). Called from applyTerrainDeform (lowered tiles →
   meteor craters flood), smashTerrainAt, doReshape lower, crash-through, and
   the tremor trap. Chasm/void/lava/walls/objectives never flood.
8. **buildStructure kind + STRUCTURE_TEMPLATES** (data.js, before the SHARED
   spells): local frame +x = away from caster, rotated by caster→target
   cardinal; `_structurePlanFor` (battle.js) computes the world plan (shared
   with the ghost preview). `bridgeSpan` = up-to-4-tile wood deck at caster's
   standing z over water/chasm until the far shore (floating block, gap stays
   open under it); `watchtower` = +2 tower (top `mountain_top` → +1 range) with
   +1 step on the caster side; `stairway` = +1/+2 rising away; `fortRing` =
   ring-8 of +2 castle_wall (unit-occupied tiles left open). Spells:
   `fieldBridge`/`watchtower`/`bulwarkRing` (Engineer), `timberSteps`
   (Harvester+Engineer), `SHARED_BULWARK_RING` race ability on giant/golem/
   minotaur.
9. **Trap arsenal — placeTrap kind + state.traps** (records {x,y,owner,
   casterUnitId,trapType,dmg,spellId,spellName}; reset with bombs). Placement
   mirrors bombs but needs an EMPTY passable un-rigged tile. Trigger:
   `checkTrapTrigger(unit)` — enemy-only, airborne immune — called at both move
   executors, the AI move path, `getPathPickupEvent` (walking THROUGH stops on
   it), and inside `_applyKnockbackHazard` (pushed/pulled INTO a trap springs
   it — magnet-into-snare chains work). Effects in `_springTrap`: `spike`
   (snareTrap, Agent/Harvester) dmg+root 2; `frost` (frostMine, Black Mage)
   dmg+stun+3×3 ice glaze (water/grass*/dirt*); `tremor` (tremorCharge,
   Engineer) dmg + ground −2 + fall dmg + water settle; `magnet` (magnetMine,
   Agent/Engineer) dmg + drags all units in r2 one step in (colossal immune) +
   lightning terrain reaction at the mine. Rendering: owner-only SVG sigils
   (`TRAP_TILE_SPRITES` in sprites.js, warp-rune pattern) in rebuildDeployables
   + hashed into `_computeDeployableSerial` (tag 8).
10. **RACE_PHYSIQUE** (data.js after RACE_BASE_STATS): official height/weight
   for all 95 races (honda civic 1300 kg, kaiju 20 t, fairy 1.5 kg…). Classes
   (battle.js getUnitWeightClass): feather &lt;30 ≤ light &lt;80 ≤ medium &lt;250 ≤
   heavy &lt;1000 ≤ colossal. Effects: `getUnitPushDistance` (feather +1, heavy
   −1 min 1, colossal 0 — used by cross-push/linePush/displacement AND the
   shove preview `_predictSpellApproachShove`); pull + blowback colossal
   immunity ("⚖️ IMMOVABLE"); fall damage ×0.5/0.75/1/1.25/1.5
   (state.js applyFallDamage — flyers still exempt); crash-through gating.
   Codex dossier §2 shows HEIGHT/WEIGHT/CLASS + what the class means.
11. **AI**: scoreSpell + tile pickers for placeTrap (empty tile nearest most
   enemies), placeBlock (pillar under an allied Sniper/Gunslinger/Black Mage),
   buildStructure (fortRing → box best enemy in range; bridge → nearest
   water/chasm tile; tower/steps → free tile toward enemy). All three in
   nonRepeatableKinds. Kinds also added to hud.js tileTargetKinds and
   hasSpellTargetInRange's always-castable list.

### TERRAFORMING POLISH PASS (2026-07-07, second pass) — targeting/UX fixes
Token `20260708f` → `20260708g`. Fixes from the user's first live session.

1. **ROOT CAUSE of "Tremor Charge wants an enemy" / "Steel Block needs an enemy
   target" / "can only build under enemies":** the three new kinds were MISSING
   from `SPELL_KIND_META` (battle.js), so `_kindMeta` fell back to
   `{minRange:1, offensive:true}` — setTool routed them into the enemy-unit
   picker (`spellTargets` view) and tile clicks died in clickTile's Gate A.
   Fixed: `placeBlock`/`buildStructure`/`placeTrap` registered as
   `{minRange:0, offensive:false, tileTargeted:true, noStrikeLeap:true}` → they
   now free-aim like terrainCreate. ⚠ EVERY new spell kind MUST get a
   SPELL_KIND_META entry or it becomes an "attack" by default. Follow-ups in the
   same pass: per-kind prompt lines (`_spellTargetPromptText`), ui.js minRange-0
   highlight list + neutral `spell-range` paint (not enemy-red), hud.js
   `spellKindLabel` parts + `spellTargetMode` 'Tile Target', data.js
   SIM_DEFAULTS rows, placeTrap added to hud.js `nonEnemyTargetKinds` (enemy
   quick menu never offers it — traps need an empty tile).
2. **placeBlock redesign — no more free high ground for enemies.** Placing on
   an enemy-occupied column now ERUPTS: ~45 (+spellPower/2) physical crash
   damage + a 1-tile shove away from the caster (priority: straight away, then
   laterals; `animateDisplacement` + `_applyKnockbackHazard` + trap trigger, so
   block-shove-into-snare/pit/water chains work). Colossal or nowhere-to-shove
   → cast invalid BEFORE materials spend. Allies (and self — self-elevator at
   minRange 0) still ride the block up. AI scores/picks the shove play (hazard
   or own-trap landing = big bonus) via exported `g._placeBlockProblem`.
3. **Placement validity helpers** `_placeBlockProblem(unit,spell,x,y,out)` /
   `_placeTrapProblem(x,y)` (battle.js, above predictTerrainSpellChanges;
   exported on GAME with `_structurePlanFor`): single source of truth for the
   doSpell handlers, `hasSpellTargetInRange` (REAL scans now — a placement
   spell greys "No target" when no tile in range accepts it), the tile
   quick-menu per-tile reasons ("Needs an empty tile", "Max height", "No room
   to shove them"…), the ghost preview (invalid tile = NO ghost) and the AI.
4. **Grey-don't-fail:** hud.js tile quick menu + enemy quick menu + movement
   spell rows now run `canAffordSpell` (adds COOLDOWN + MATERIALS to the AP/MP/
   silence gate) with full reason chain (⏳ CD n / Need 1 🪨 / placement
   reason). placeBlock/buildStructure rows on an enemy are dropped when the
   plan/eruption is impossible there.
5. **"Terrain blocks the spell path" after move-then-cast:** hud.js
   `findMoveIntoRange` LOS probes now pass the LANDING tile z
   (`isRangeBlockedByTerrain(t.x,t.y,tx,ty,t.z)`) — omitting sourceZ made
   map.js infer z from the still-empty column, which could disagree with the
   post-move unit z and approve blocked approaches.
6. **Stale previews during cast animations:** new global
   `clearAllTargetingVisuals()` (battle.js, after clearAttackRangePreview) —
   sweeps aoe overlay + terrain ghost + intent/approach/plan arrows +
   spellRange/attackRange/actionPlan*/spellApproach*/moveHover overlays +
   `_ewHlCache`, and arms `state._suppressHoverPreviewUntil` (~1.4s). Called
   from doSpell (post-validation, pre-`pushUndoSnapshot`), doAttack (after fog
   gate) and hud `_fireEnemyAction`. three-renderer
   `_refreshHoverOnCameraMove` now no-ops while `_actionExecuting` /
   `_walkAnimActive` / suppress window — camera glides can no longer re-paint
   the preview mid-animation (that was the "arrows stay during the animation"
   bug).
7. **Target-mode chips:** hud.js `spellTargetChip(sp)` → ⟳ SELF / ♥ ALLY /
   ⬚ TILE / ◎ ENEMY chip on every ability blade (uses the global
   isSpellSelfCast/isSpellTileTargeted). placeTrap ghost: amber decal on a
   valid empty tile via predictTerrainSpellChanges (+ ui.js `_terrainKinds`);
   placeBlock ghost shows the shove landing tile in orange.

## Gamepad support + camera modes + controls editor (2026-07-07) — state.js, battle.js, hud.js, ui.js, map.js
Token bumped `20260708b` → `20260708c`. Probe-verified in-browser (scratchpad
probe_gamepad.js — fake standard-mapping pad injected over navigator.getGamepads;
**36/36 ×3 runs**: connect/vendor/glyphs/rebind-swap-reset, mode cycling +
persistence, drum hook, stick orbit + _userPanning latch, ZR zoom, stick-walk +
A-commit, X-X end turn (turn handed to P2), + pause / dpad focus / B close,
hints bar, zero page errors). Probe gotcha: hold pad buttons ≥400ms — under
SwiftShader jank the poll loop can run at a few fps and a 150ms release falls
between frames (no edge). Sandbox browser stops crashing on the match-start
transition once `window.EW_DISABLE_3D_UNITS = true` is set in addInitScript.
- **Input layer (state.js, appended at EOF)**: `window.EWInput` tracks the LAST
  device touched (`'kbm' | 'pad'`; trusted-event listeners only — the pad layer
  itself dispatches SYNTHETIC key events, filtered via `e.isTrusted`). Fires
  `ew-input-device` + stamps `body[data-input-device]`. `window.EWPad` = the
  whole controller stack: rAF poll loop (idles at 500ms checks until a pad ever
  connects), per-vendor default bindings (Nintendo confirm=A(idx1)/cancel=B(idx0);
  generic/Xbox/PS confirm=idx0), 15 rebindable actions persisted in
  `ew_padBindings` (rebind = capture-next-button; duplicate bindings swap),
  stick opts in `ew_padOpts` (invertY/invertX/sensitivity/deadzone/vibration),
  radial deadzone + ^1.5 expo curve, `rumble()` (dual-rumble → hapticActuators
  fallback), `glyphForAction/ForButton` (vendor-correct labels: Switch B/A/Y/X,
  PS shapes, Xbox letters), `debugContext()` for harness assertions.
- **Pad → gameplay routing reuses existing paths, never duplicates them**:
  contexts are `menu` (Horologe drum owns stick+dpad → `window._hrlgPad` hook),
  `aim` (move/jump/spell targeting → SYNTHETIC W/A/S/D + ENTER keydowns feed
  the ui.js WASD-walk + kb-cursor pipeline; A with a `pendingTarget` and no
  cursor = clickTile two-click confirm), `free` (not our turn: left stick pans),
  `dialog` (A/B = handleUiDialogPrimary/Secondary), `title`, `domnav` (pause
  menu/settings/menus: focus-order navigation over visible buttons, A clicks,
  left/right adjusts range/select), `rebind`. Global battle buttons: + pause,
  − overview, Y camera mode, X end turn, R3 recenter, ZL/ZR analog zoom
  (writes state.userZoomScale like the wheel), L/R cycle spell targets
  (cycleSpellTarget) else drum rows. Right stick orbits via the SAME
  `camera.snap({_force,tilt,yaw})` contract as middle-drag (sets
  `state._userPanning` while held + consumes `_deferredTurnPanUnitId` on
  release, mirroring mouseup).
- **END TURN is two-press** (`window._ewRequestEndTurn`, shared by pad X and
  the NEW SPACE key): first press arms a 1.6s window + toast "PRESS AGAIN TO
  END TURN". Also NEW: `C` cycles camera mode. Both live in the ui.js battle
  keydown (same guards as WASD). `window._ewToast(msg, ms)` = the little
  DotGothic announcement chip (also used for camera-mode switches + pad
  connect/disconnect).
- **Camera modes (battle.js)**: `state.cameraMode` ∈ tactical | follow |
  cinematic (persisted `ew_cameraMode`; legacy `ew_cinematicActionCam` '1'
  migrates → cinematic in the ui.js load block; `state.cinematicActionCam` is
  now DERIVED from the mode). `setCameraMode/cycleCameraMode/getCameraMode/
  isFollowCamMode` + `getFollowCamTilt/Zoom/Yaw` on window. Follow = the
  camera opens every turn parked BEHIND the active unit's facing
  (`getTurnStartCamYaw` now triggers for follow too) at `FOLLOW_CAM_TILT` 68°
  and `getDefaultZoom()×2.0`; the remembered rest pitch may ride to
  `FOLLOW_REST_TILT_MAX` 85 (snap()'s clamp is mode-aware; tactical stays
  REST_TILT_MAX 62). Cinematic = follow (72°, ×2.2) + auto action shots.
  A free PAN (mouse right-drag or pad left-stick) in follow/cinematic
  DETACHES to tactical silently + toast — orbit/zoom do NOT detach. The
  setActionMode move/jump "force tactical pitch" clamp is skipped in follow.
  Mode switch re-frames the active unit immediately (non-silent).
- **HUD (hud.js)**: `useInputDevice()` hook + `_hintKey(action, kbLabel)`
  helper swap every hint by device: crown label/title (◀ BACK B / ■ END TURN
  X chip), CANCEL/END TURN blade hints. NEW `ControlHints` bar (`.ew-hints-bar`,
  under the scoreboard, hidden <1150px) lists exactly the live inputs per
  context + device with `.ew-padbtn` (round Switch-style caps) / `.ew-keycap`
  chips; its camera chip is CLICKABLE (cycles mode). `window._hrlgPad`
  hook exposed from HorologeMenu ({view, blades, cycle, fire, crown}) — fire
  is nulled while aiming (same rule as ENTER). CSS in the injected
  `_injectHudHideStyles` block, incl. a gold focus ring for pad DOM-nav
  (`body[data-input-device="pad"] .pause-card :focus`).
- **Controls editor (ui.js `window._buildControlsSettingsHTML`)**: shared by
  the pause-menu Controls tab (still has Game Speed) AND main-menu Settings
  (map.js injects it between Display and Developer). Camera-mode 3-button
  selector, gamepad status line (id + non-standard-mapping warning), full
  rebind grid (click a `.pm-bind-btn` → `window._ewPadRebind` → press a
  button; ESC cancels; 8s timeout), Invert-Y / Rumble / Reset Bindings,
  sensitivity slider, and an ACCURATE kb/mouse reference (the old grid
  advertised SPACE/right-click binds that didn't exist; SPACE is real now).
  `window._ewControlsRerender` refreshes whichever host is open (pad
  connect/disconnect/rebind call it).
- **kb-cursor upgrade (ui.js)**: the arrow-key board cursor now calls
  `updateHoveredTarget(nx, ny)` per step, so move-path/AoE previews track it
  (keyboard AND pad aiming).
- GOTCHA: `handleBackAction()` at the ROOT menu deselects the unit (existing
  ESC behavior) — after which bare `setActionMode`/`triggerEndTurn`/WASD all
  no-op on `getSelectedUnit()`. Probes must `selectUnit(_blitzActiveUnitId)`
  before driving verbs directly. Pad B at root goes through `hook.crown()`
  (= END TURN ritual), NOT handleBackAction, so pad players don't hit this.
- HARNESS: fake pad = override `navigator.getGamepads` in addInitScript +
  dispatch a hand-built `gamepadconnected` Event with `.gamepad` attached;
  `EWPad.debugContext()` tells you which router context the pad layer sees.
  Sandbox chromium crash-flaky ("Target page/browser closed") on the
  match-start transition — retry, and `--disable-dev-shm-usage` helps.

## Character balance pass + flyer grounding + Balance Lab v2 (2026-07-07) — data.js, battle.js, three-vfx-effects.js, three-renderer.js, sprites.js, party-builder.js
Token bumped `20260707c` → `20260707d`. Verified: node data-integrity script
(40+ checks) + in-browser LOCAL_ASSETS probe (scratchpad probe_balance.js,
17/18 — the 1 "fail" was the probe testing MP gain on a full-MP unit).
- **Flyer grounding (battle.js)**: `FLYING_ALTITUDE_CONFIG.woundedGroundPct`
  (0.25, data.js). Below 25% max HP a flyer CRASHES to the ground the moment
  damage lands (applyDamageToUnit hook → `forceGroundUnit`) and cannot
  ascend/swoop-takeoff (`canChangeAltitude`/`_skySwoopTakeoff`/requiresFlight
  gates) until healed back over the line. Helpers `isFlightCrippled` +
  `forceGroundUnit` exported on GAME. Spells flagged `groundsFlyers: true`
  (Anchor, Iron Grip, Stasis Beam, Lasso, Earthen Grasp, Gravity Well) slam
  airborne targets down via the debuff-kind hook; pull/aoePull already did.
- **New `root` status (data.js STATUS_DEFS)**: blockMove only — rooted units
  can still act, can't move/dodge/take off. Used by Iron Grip (2t), Anchor
  (2t), Kneecap Shot (2t).
- **Job spell pools**: Neuralyzer DELETED. Engineer lost Nuke (politician/
  general race kits keep SHARED_NUKE) + Tin Foil Hat (→ conspiracy theorist
  race kit) and gained `repair` (tech heal, Tinker-boosted). War Cry moved
  Harbinger → Warrior. Suppressing Fire is Agent-only (marksman race kit got
  its own copy). Headshot renamed **Assassinate** (id `headshot` unchanged).
  Bruiser rework: Haymaker = deterministic 2-tile knockback (displacement),
  Ground Slam = guaranteed slow + crater, Skull Crack = unholy anti-caster
  (silence+drowsy), Iron Grip = root+ground, Rampage path dmg 56→64. Sniper
  job range 4→3; Precision Shot/Spotter trimmed. Harvester int +5→+12,
  Life Drain 160, Healing Spring 1 AP.
- **Race kits**: nordic FULLY reworked to Nordic-alien lore (Aurora Ray /
  Resonance Pulse / Stasis Beam / Federation Beacon / Pleiadian Shield /
  Nordic Accord — ids raceAuroraRay etc.). Werewolf Savage Rend → **Bite**
  (melee lifedrain 30%). Ki Blast → **Ki Volley** (3×45 multiHit; Ki Wave
  stays the beam). Demon Void Contract → **Devour Soul** (150). Martian
  Tractor Beam DELETED (merged into grey's Abduction Beam) → new **Black
  Smoke** (poison line, WotW). Machine elves + **Bad Trip** (dmg + glare/
  drowsy/slow) + buffs. Bigfoot Reality Shift → **Blurry Photo**; Tremor
  Stomp 120 + stagger. Telepath Mind Crush → **Migraine** (drowsy). Atlantean
  Orichalcum Barrier → **Pillar of Atlantis**. Fairy Pixie Dust Trail spell
  REMOVED → passive. Overperformer trims: MIB (atk 54, Classified Weapon
  132), vampire (Lifetap 40% drain, Thrall 30, Predator Drop 20/level), QB
  (hp 538 + all spells trimmed), catgirl (Ninefold 5×28), cowboy (High Noon
  180), annunaki (Star Decree 160, no Nuke), giant (Boulder 110). Buffs:
  nordic stats (atk 50/def 38/int 40), homosapien (545hp/52atk + Adrenaline
  40%), shaman (Spirit Walk 4, Totem 45/turn, Remedy 140), grey (Probe 1
  AP/120, Abduction 75), martian (Heat Ray 135, WotW turret 95/100hp),
  pirate (Yo Ho 130, Plank execute 25%), atlantean (Riptide 120, Tide
  65/turn), ki fighter (Dragon Fist 170).
- **Pixie Dust Trail passive (battle.js + three-renderer.js)**: fairies shed
  a dust mote on the tile they leave each move (`state.pixieDust`, max 4/
  fairy, expires 3 rounds). Allies stepping on a mote collect +40 HP +10 MP
  (`checkPixieDustPickup`, called from finishMoveAt + doJump); enemies stamp
  it out. Rendered as additive canvas-glow sprites in rebuildDeployables
  (hashed into _computeDeployableSerial, seed 7).
- **Weather naming unified**: all summonWeather spells are "Summon X" —
  Call Lightning → **Summon Storm**, job Thunderstorm → **Summon
  Thunderstorm**.
- **`element` tags (organizational)**: optional `element:` field on ~178
  spells (fire/ice/lightning/water/earth/wind/poison/nature/shadow/light/
  psychic/sonic/arcane/blood/metal — doc comment above SPELL_LIBRARY). NOT a
  combat type. battle.js `classifySpellElement` already preferred it;
  three-vfx-effects `_resolveTheme` now checks it first via `_spellDefFor`
  (SPELL_BY_ID/RACE_ABILITY_BY_ID) + `_ELEMENT_THEME` map.
- **VFX wiring (three-vfx-effects.js)**: all reworked/new spells mapped
  (see the "2026-07-07 BALANCE PASS" SPELL_MAP block) + previously-generic
  roster spells (haymaker/groundSlam/ironGrip/pistolWhip/anchor(Toss)/
  plandemic/plank/meow/yoho/glare/lullaby/discordance/spotter/freeEnergy…).
  New bespoke EFFECTS: `skullCrack_impact` (clang + stun-ring + seeing
  stars). Nordic new ids inherit orphaned bespokes (Thunderclap descent →
  Resonance Pulse, Runic Ward aura → Pleiadian Shield).
- **Gun rig fix (`_sigGunRig3D`)**: stand-weapon guns were scale 2.2 and
  pushed 0.45 tiles toward the target — sniper muzzle (1.25 ts) reached
  ~3.2 tiles, pressing the barrel into the target's face. Now: base scale
  1.3 (sky rigs 2.0), anchored 0.18 ts off the CASTER at shoulder height
  (0.95 ts), and scale is distance-capped so the muzzle tip stays within
  ~55% of the caster→target gap (floor 0.55). Summon glyph scales along.
  NOT screenshot-verified — SwiftShader jank kept the intro cinematic up
  past every wait in the sandbox; eyeball live after upload.
- **Castle Fortress texture**: new `castle_wall` terrain (TERRAIN_RULES
  clone of mountain, TERRAIN_SPRITES → bricks_2.png, EW_TERRAIN_COLORS
  entry, three-renderer _CUBE_TERRAIN_SET so it renders as clean masonry
  cubes). raceShieldWall now creates castle_wall.
- **Balance Lab v2 (battle.js)**: BALANCE_STATS_VERSION 2 (auto-migrates the
  v1 localStorage blob). New: `builds` map keyed `race | job (+ sec)` with
  nested `loadouts` (exact sorted spell list → games/wins); `matchLog`
  (capped 400) raw per-match records {mode, rounds, winner, comeback,
  firstKill, firstDeath, teams: both sides' race/job/sec/spells} — opponent
  composition + build-vs-build analyzable offline; aggregates roundsTotal /
  comebackWins (winner trailed ≥2 kills) / firstKillWins. Mid-match tracker
  `_balTrackKill` hooks the applyDamageToUnit kill block; `state._balMatch`
  reset with warpRunes/pixieDust at the 4 new-match sites. Dashboard: new
  Builds tab + Avg Len / Comebacks / FK→Win / Log cards; CSV export gained
  the build category.
- GOTCHA: mana costs are FORMULA-DERIVED at load (`_applyManaCostFormula`
  overwrites `spell.cost` unless `manaCostOverride`) — tune dmg/effects,
  never cost. Slot costs derive from the computed mana.
- Data that drove the pass (117-match arena export ewbalancestats12): Agent
  61%/MIB 65% over; nordic 29%/homosapien 33%/shaman 36% under; Sniper 6
  deaths in 84 games; Suppressing Fire fielded in 106/117 matches. Re-run
  the lab (`balancesim` mode) to validate.

## Character portraits everywhere (2026-07-07) — sprites.js, data.js, battle.js, hud.js, three-renderer.js, party-builder.js
Token bumped `20260707b` → `20260707c`. Probe: scratchpad probe_portraits.js.
- **Portrait folder**: `Assets/Sprites/character_portraits/<male|female>/<name>.png`
  (128×128). NO bucket listing — the inventory was found by HEAD-probing
  candidate names. Files use slang/gendered names: `glowie` (female men in
  black), `cowgirl`, `witch`, `devil` (male demon), `psychic` (telepath F),
  `sniper` (marksman M+F), `harvester` (shaman M+F), `freelancer`
  (homosapien F), `madscientist` (M+F), `meninblack` (M), `kifighter` (F),
  `fortuneteller` (F), plus plain race names: pirate (M+F), knight (F),
  priest (M), nordic, djinn, quarterback, bigfoot, grey, giant, werewolf,
  reptilian, anubis, mantid, antperson (M) and zombie, catgirl, succubus,
  fairy, halfdemon, valkraye (F). **Missing (fall back to map sprite): male
  fortune teller** (kept his old `Races/Homosapien/Male/harbinger/portrait.png`),
  male homosapien/knight/telepath/wizard, female priest(ess), martian,
  machine elves, annunaki, atlantean, vampire, nordic F.
- **sprites.js RACE_PORTRAITS** maps every verified file; `getUnitPortraitUrl`
  unchanged (exact gender match, null → callers fall back to the map sprite).
- **Gendered race labels**: data.js `men in black` got labelMale 'Man in Black'
  + labelFemale 'Glowie'; priest labelFemale 'Nun'→'Priestess'. battle.js
  `unitDisplayName`/`getNametagText` and the three-renderer plate labels
  ('race' nametag mode — the default) now route through
  `getRaceLabel(race, gender)` — plates read "Glowie"/"Priestess"/
  "Mad Scientist", never a lowercase race key.
- **Horologe (hud.js)**: the clock face's inner disc (old etched flat-earth
  map) now wears the ACTIVE unit's portrait (SVG `<image>` inside the
  `hrlgMapClip` circle + radial vignette; no portrait → the map stays). It
  only renders on the local player's turn (ActionMenu gates on canControl),
  so it can never be mistaken for the enemy's turn. New `.hrlg-core-sub`
  line under the unit name: `LvN · RACE · JOB` (race skipped when it equals
  the shown name).
- **Top-left ActiveUnitPanel REMOVED** (hud.js ReactHUD) — redundant with the
  clock (portrait, name, sub-line, AP pips, HP/MP vitals). HudBar is now
  unused but left in place.
- **Target drums = JRPG target lists**: `_hrlgTargetBlades` (attack + spell,
  incl. heals/revives — KO'd revive targets render grayscale) and NEW
  `_hrlgItemTargetBlades` (heal/mana potions → living allies anywhere, banes
  → living enemies within getEffectiveRange+2 chebyshev, mirroring doItem)
  attach a `portrait` payload to each unit blade → HorologeBlade renders a
  face chip (blue ally / red enemy ring) + name over a live HP bar (+shield
  notch; +MP bar on mana-potion targets). Classes: `.hrlg-blade.trow`,
  `.hrlg-tport`, `.hrlg-tcol`, `.hrlg-thp*`. Non-unit targets (towers,
  turrets, buildings) keep the old text meta. The enemy quick-menu view tab
  shows the clicked enemy's face too. battle.js `selectTargetFromMenu`
  gained the `actionMode==='item'` confirm branch (releases
  `_actionExecuting` before doItem — items never owned that latch). Warp
  stone keeps free board aim.
- **Far-zoom portrait nameplates (three-renderer.js)**: every plate carries a
  hidden `.tp-portrait` (portrait, else map sprite) + a `.tp-main` wrapper.
  `_scalePlates` toggles `.tp-far` per frame with hysteresis on projected
  tile width (enter <68px, exit >86px — i.e. when the plate is wider than
  the tile it labels): the plate becomes face card + name + one chunky HP
  bar; types/MP/status/eye/zodiac badges hide. The toggle sits BEFORE the
  `_lastScale` early-return (scale pins at MIN when far and stops changing).
  Decoy clone plates share the structure + toggle so they don't stand out.
- **Party builder rail**: `PortraitSprite` (party-builder.js) — rail slot
  cards show the portrait full-bleed (cover), Sprite fallback otherwise.
- GOTCHA: `RACE_PORTRAITS` URLs are NOT `?v=`-tagged (same as every in-JS
  asset URL) — replacing a portrait image in place needs a file rename.

## Buildings AOE-only + face-your-attacker + press-turn drains + Move Towards metric (2026-07-07) — battle.js, hud.js
Token bumped `20260706n` → `20260707a`. Probe-verified in-browser (scratchpad
probe_fixes2.js, LOCAL_ASSETS harness, 10/10 checks).
- **Buildings are AOE-only now**: basic attacks and single-target spells can no
  longer hit or even target buildings — removed the doAttack siege branch, the
  `kind:'building'` entries in the attack-target list, the doSpell single-target
  chip block, and the hud.js tile-menu "Attack Building" row. Only area damage
  touches structures: AOE blasts / bombs / beams / earthquakes chip exactly **1
  hit per cast** (`buildingHitsForSpell` → 1; was 2 for AOE), cataclysm-class
  spells (`demolishesBuildings`: meteor / both nukes, or terrainDeform+aoe+dmg≥150)
  still level them outright. `BUILDING_MAX_HITS` 6 → **4** (4 area casts to
  level; 6 was tuned for 1-per-swing basic attacks). Enter Building lift,
  collapse rules, right-click demolish (trees/terrain only) all unchanged.
- **Face your attacker (battle.js applyDamageToUnit)**: any direct damage from
  an enemy spins the victim to face its attacker (inside the `finalDamage > 0`
  + `sourceUnit` block; skips DoT ticks, dead targets, self-tile sources). So a
  backstab lands once — repeat swings from the same tile hit the front arc, and
  non-damaging spells (debuffs/seeds) never spin the target since they don't
  route through applyDamageToUnit.
- **Press turn — protected + countered waste AP**: (a) basic attack into a
  Protected (STATUS_DEFS invulnerable) target forces `PRESS_OUTCOME.MISS`
  (extra `PRESS_MISS_PENALTY_AP` drain, no refund chance) — checked
  synchronously in doAttack before resolvePressOutcome; (b) spell damage
  blocked by Protect pushes `{evaded:true}` into `_pressDamageCollector`
  (a MISS vetoes/penalizes the whole cast — same rule as a dodge); (c) getting
  COUNTERED applies an extra `applyPressTurn(unit, MISS)` drain at the counter
  roll site in doAttack (WASTED! float at counter impact). Reminder: back-arc
  attacks can't be dodged OR countered, so a successful backstab never eats
  the counter drain.
- **"Move Towards" 1-tile-shuffle root cause (hud.js)**: the approach scorers
  (`towardTile` scan in _computeEnemyActions + `_bestTowardStep` chase chain)
  ranked candidate tiles by **3D combatDist**, which folds the ELEVATION gap to
  the target into the score — on bumpy maps a tile 2 steps closer on the board
  but up/down a slope scored "no closer", so the pick degenerated to a 1-tile
  shuffle (probe-observed: spawn at z8, candidates at z5-z12 vs target across
  the map). Both now rank by **flat 2D Manhattan** progress (ties prefer the
  smaller z-gap; boss 2×2 footprint handled); jump tiles still win when they
  land strictly closer. Range/LOS gating everywhere else stays 3D — this is
  approach heuristics only.
- HARNESS gotcha: the horologe quick-menu blades (`.hrlg-blade`) don't mount in
  the headless probe by just setting `_enemyActionTargetId`/calling clickTile —
  verify quick-menu logic by calling the module-scope functions directly
  (they're top-level script scope, so globally reachable in evaluate).

## Killstreaks/Bounties + Entropy Gauge/ENTROPY STRIKE (2026-07-06) — battle.js, ai.js, hud.js, online.js, three-renderer.js, data.js, styles-hud.css, styles-cinematic.css
Token bumped `20260706l` → `20260706m`. ALL game modes. Partially probe-verified
(scratchpad probe_entropy.js — globals/gauge/HUD-meter/full-glow all PASS; user
opted to verify the combat flows live in-game).
- **Heat states (battle.js STREAK_LABELS + helpers)**: 2 kills without dying =
  ♨️ HEATING UP, 3+ = 🔥 ON FIRE (labels renamed; 4=RAMPAGE, 5=GODLIKE kept).
  Existing +8 ATK/streak-step bonus unchanged; death still resets via
  resetKillStreak. Helpers on window + GAME: `isUnitHeatingUp/isUnitOnFire/
  getUnitBountyGold`. While ON FIRE every kill refunds **+1 AP** (full tank →
  the surplus vents into the Entropy Gauge instead).
- **Bounties**: ON FIRE units carry `BOUNTY_GOLD_BASE 15 + 5/extra-kill, cap 35`
  (GOLD_PER_KILL is 10). `processBountyClaim(killer, victim)` runs in the
  applyDamageToUnit kill block BEFORE processKillStreak/defeatUnit (victim
  streak still intact). Arena: +`ARENA_PTS.bounty` (10, data.js) per claim via
  `state._arenaBountyPts` — added to ALL THREE composite calcs (hud.js
  _arenaScore/_fullArenaScore, battle.js _vicArenaScore + _arenaComposite).
  Announcements: "💰 BOUNTY POSTED" on ignition, "💰 BOUNTY CLAIMED" on cash-in.
  Nameplate badges (three-renderer.js statusHtml block): `🔥 ON FIRE` (pulsing)
  + `💰Ng`, `♨️ HOT` at 2. ON FIRE units also get a live torch-flame billboard
  over their head (built in _buildUnitEntry, registered with _torchFlames —
  auto-pruned on rebuild/death).
- **Entropy Gauge (battle.js `ENTROPY_PTS` = single balance table)**: per-team
  0..100 (`state.entropyGauge`, reset in both startMatch + find-next-match
  blocks). Charges: press-turn OVERFLOW (a WEAK/CRIT refund clipped by the
  per-turn cap or full AP — "the 6th AP") **8/AP** (the marquee source, wired
  inside applyPressTurn), banked press refunds 1, kill 4, multikill +3/extra,
  bounty claim 8, ON-FIRE overflow 4, overkill 2, hourglass 2, turret destroyed
  3, building destroyed 4, seed/ward 1, tree 1 (in _fellTreeAt credit branch),
  smashed block 1, tower hit 1 (all 3 Cube-damage sites). `addEntropy(player,
  amt, reason, srcUnit)` floats "⚛ +N ENTROPY" (gains ≥3), pins at 100, logs/
  announces FULL, pokes `window._updateEntropyGaugeHUD` (hud.js — dispatches
  'ew-state-change').
- **HUD (hud.js)**: `EntropyMeter` ×2 in the Scoreboard centre (P1 fills →, P2
  fills ←, ⚛ glyph between; violet full-state pulse classes in styles-hud.css).
  ⚛ ENTROPY pusher on the Horologe bezel when `canUseEntropyStrike(unit)` —
  fires `window.doEntropyStrike` (bare global → hits the online wrapper).
- **ENTROPY STRIKE (battle.js)**: full gauge → any allied unit, 1 AP, hits
  EVERY visible enemy (fog: computeVisibleTilesCached; fog off: all) for
  `150 + 0.55 × Σ(living allies' atk)` ±15 anomaly magic damage, drains gauge
  to 0 (refillable). Kills go through the normal kill/streak/bounty pipeline.
  Cinematic (~1.7s charge + 0.34s/enemy + 1.5s resolve, all actionMs-wrapped):
  `ews-*` letterbox banner overlay (styles-cinematic.css, VS-splash pattern) +
  nukeAlarm, per-ally sigMagicCircle3D + light pillars, bloom swell
  (ThreePost.setBloomStrength tween), camera dive → focusOnTiles crane, giant
  sky sigil, staggered per-enemy strikes rotating 3 flavors (ThreeLightning.
  strikeFromSky+sigStormStrike3D / sigStandSword3D+shockring / sigLightPillar3D
  +torus ring) with screen flashes + hard shakes, final whiteout + board-wide
  shockring, camera.restore. VFX wrapped in `_ewsSafe` so a visual error can
  never wedge `_actionExecuting`; `_skipVisuals()` path resolves instantly.
  Returns total-ms (AI waits on it) or false.
- **AI (ai.js)**: `scoreEntropyStrike` in gatherCandidates (score 200 + 40/
  target — fires nearly always when full) + `entropyStrike` case in
  executeAction. Uses GAME.canUseEntropyStrike/doEntropyStrike.
- **Online (online.js)**: doEntropyStrike wrapped like channelNexus (host runs+
  syncs, guest emits `{type:'engine', fn:'doEntropyStrike'}`) + host relay
  case. server.js untouched.
- Unit panel status chips (battle.js getStatusEntries) now read "♨️ HEATING UP
  / 🔥 ON FIRE (+X ATK, kills refund +1 AP)" + "💰 BOUNTY — worth +Ng".
- GOTCHA: gauge stays PINNED at max until spent (addEntropy no-ops at 100).
  `state._entropyStrikeCount` tracks uses per player.
- **Round 2 feedback pass (same day, token → `20260706n`)**: gauges moved to a
  BIG full-width strip along the scoreboard's BOTTOM edge (11px, quarter
  ticks, shimmer sweep, pulsing READY label; root gets paddingBottom:15;
  meters have ids `ewEntropyMeterP1/2`). **2026-07-22 (`20260722b`): SUPERSEDED
  — scoreboard rebuilt as ONE THIN ROW** (hud.js Scoreboard/ScoreSideColumn:
  name block BESIDE the turn flank, compact 3-line centre: mode / score /
  caption·time·round). Entropy gauges are now blade-shaped **WINGS flanking
  the strip** (hud.js `EntropyWing`, same `ewEntropyMeterP1/2` ids so orb
  flight still works; CSS in styles-hud.css "ENTROPY WINGS" block — plasma
  flow layers on `.ew-entropy-fill::before/::after`, `.ew-entropy-tip` flare,
  wing-level drop-shadow bloom at ≥70% + full). Turn clock: dead units stay
  in the flank as greyed ☠ chips (replaces the "3/4 ALIVE" text row, removed
  from `_getModeInfo` for tdm/ffa/gauntlet) and the globally next-to-act unit
  gets a NEXT tag under its chip (nextId computed in Scoreboard from
  `_scoreboardTurnData`). "⚛ +N ENTROPY" floating text REMOVED —
  replaced by `window._entropyOrbsFly(player, amt, srcUnit)` (hud.js): 1-8
  glowing motes pop at the earning unit's screen position (THREE.Vector3
  .project via bare `ThreeCamera.getCamera()` + `CONFIG.tileSize`; falls back
  to screen centre) and arc into the meter, each arrival kicking a
  brightness flash (`.ew-entropy-hit`).

## Running the game + harness
```bash
npm install                       # express + socket.io
npm start                         # serves the client on http://localhost:3000
# one-time, for automated playtesting:
npm install playwright
npx playwright install chromium --with-deps
node playtest.js tdm              # arena | tdm | ffa | domination | hotspot | ctf
```
Artifacts land in `shots/`: per-round PNGs, `<mode>-result.png`,
`<mode>-combat-log.txt`, `<mode>-flags.json` (flagged bugs).

## Asset loading (important fragility)
`index.html` loads ~35 external scripts from a Cloudflare R2 bucket
(`pub-c56e84829c9b4c98afb6a62ff33b2981.r2.dev`) + CDNs (three.js r128, socket.io).
ALL game logic lives there (`battle.js` ~20k lines, `ai.js`, `data.js`, sprites…).
- If those hosts are blocked/down, the game silently renders every menu stacked
  and unstyled — no error, no spinner. Single point of failure.
- Behind TLS inspection the browser throws `ERR_CERT_AUTHORITY_INVALID`; the
  harness sets Playwright `ignoreHTTPSErrors: true` to load anyway.
- Headless needs `--use-gl=swiftshader` for WebGL.

## Movement/sky-spells/UFO/minimap fixes (2026-07-06) — battle.js, hud.js, ui.js, three-renderer.js, three-vfx-effects.js
Token bumped `20260706h` → `20260706i`. Verified in-browser (scratchpad
probe_fixes.js, LOCAL_ASSETS harness, 11/11 checks).
- **Jump re-arms move mode (battle.js doJump `_doPostJump`)**: after a jump the
  unit stays in `actionMode='move'` when `canUnitMove` (same cascade as
  finishMoveAt) instead of dumping to the root menu. Combined with the existing
  move→jump re-arms + ui.js folding jump tiles into the move overlay, walking
  and jumping now feel like ONE movement verb.
- **"Move Towards" chains the whole approach (hud.js)**: new `_chainMoveTowards`
  + `_bestTowardStep` — the quick-menu button keeps stepping (walks AND the
  jump) until the unit is adjacent, out of movement, or nothing gets closer.
  `_executeAction`'s moveTowards branch calls the chain after the first step.
- **Sky grabs (skyDrop/skyThrow/skySlam) fixed**: (a) range is now 2D-Manhattan
  + no terrain LOS in `getSpellRangeTiles`, `_getSpellValidTargets` AND the
  ui.js highlight `_rangeD` — matching doSpell's own validation (the old 3D
  combatReach counted the flyer's altitude → "no longer in range" on adjacent
  targets). (b) skyThrow phase 2 is view-INDEPENDENT in clickTile +
  updateHoveredTarget (`_hasSkyGrab` gate) — drop-tile clicks no longer fall
  into the generic validators when the menu re-armed to 'spells'; invalid
  phase-2 clicks just nag (never cancel the paid grab / reselect). (c) grab
  completion locks `actionMode/actionMenuView/selectedTool` for phase 2.
  (d) NEW `_skySwoopTakeoff(unit)` (battle.js, above doJump): a grounded flyer
  auto-takes-off as part of any requiresFlight sky cast (free — the swoop IS
  the spell), so Predator Drop no longer needs a manual Take Off or an odd
  approach move; drop damage uses the real airborne height.
- **One true UFO**: every saucer is now the crop-circle `_sigBuildUFO` craft.
  `_spawnProbeDescent3D` (three-vfx-effects.js) rebuilt on `_sigBuildUFO`
  (probe needle + ~700ms pierce timing preserved); the flat ufo.png DOM
  sprites in battle.js (debuff flyover for raceImplant, raceTractorBeam tow)
  are DELETED, replaced with `ThreeVFXEffects.sigUFO3D` calls. `_sigUFO3D`
  gained `path`/`pathMs` opts (glides along tile waypoints during hover, beam
  tracks; exit starts from the last waypoint) for the tractor tow.
- **Minimap (three-renderer.js)**: `_miniUnitVisible` now also requires the
  enemy's tile in `_fogVisibleSet` (the same set that hides 3D models) — no
  more permanent enemy dots through fog. Wrapper restyled to match the HUD
  panels: `rgba(8,10,18,0.82)` bg, faint `rgba(120,140,180,0.16)` edge, 8px
  chamfer clip-path (no border-radius), small DotGothic "TACTICAL" label.

## Party Builder redesign round 2 (2026-07-06, same session) — party-builder.js only
Token bumped `20260706c` → `20260706d`. Six feedback fixes:
- Header BACK removed; footer is now ONE command row: red `← BACK`
  (pb-btn-danger) · RANDOM/RANDOM ALL/DEFAULTS · SAVE/LOAD · slot indicator ·
  CONFIRM · SEAL YOUR FATE.
- Roster search/sort/filters left-aligned (spacer removed).
- SUBCLASS promoted: blade-styled `.pbx-subbar` in the ABILITIES panel between
  the loadout and the pool ("adds its spells to the pool below · shifts stats",
  ▾ CHANGE). Opens the picker modal (`equipPicker === 'subjob'`): every job with
  "+N SPELLS TO POOL" + green/red stat shifts from computeSecJobBonuses. Pool
  header now reads "SPELL POOL <MAIN> + <SUB>". Identity row keeps a small
  read-only "◈ SUB: <job>" echo.
- Combat assessment: stat bars shortened to ~54% width; the combined
  reach diamond split into TWO diamonds via `RangeDiamond` — blue MOVE
  footprint + red RANGE footprint, each labeled with its value.
- NEW `RACE_TRAITS` registry (window-exposed, party-builder.js): passives &
  terrain rules per race, rendered as `.pbx-trait` rows under the stats.
  Entries commented CODED (live engine rules: adaptation fns in map.js,
  SKY_RACES flight, sleepPreference day/night ±8 ATK/5 armor/5 INT/1 AWR,
  werewolf day-human/night-beast model swap, deep-water/lava move+drown) vs
  DESIGN (authored playstyle passives, NOT yet implemented in battle.js —
  implement these next; the menu already advertises them). Only the 26
  default-unlocked/3D-ready races have entries.
- RACIAL chip on spell blades removed (race abilities read as normal spells).

## Party Builder redesign (2026-07-06) — party-builder.js only
Token bumped `20260706b` → `20260706c`. Full champ-select-style relayout of the
React builder (mount contract `_mountReactPartyBuilder`/`builderOverlay` unchanged;
all handlers/data flow kept — presentation only).
- Grid is now `112px rail | center | clamp(340px,28vw,470px) abilities`. Center
  splits vertically: HERO SHOWCASE (54%) over the roster grid.
- HERO SHOWCASE: big sprite (fills the stage), flanked by RPG-style slot squares —
  2 GEAR + 3 ITEM (`EquipSlotBox`, class `.pbx-eqslot`). Clicking a slot opens a
  centered picker modal (state `equipPicker`: `'item' | 'accessory1' | 'accessory2'`);
  hover ✕ on a filled slot removes. Item counts are expanded to per-slot units
  (`itemUnits`). Identity sheet right of the stage: big Cinzel name, TypeChips
  (canonical cut-corner badges, size 11), faction demoted to a tiny text line with
  its FACTION_BONUSES value, NAME/ZODIAC/SUB row, then tabs `heroTab`:
  COMBAT ASSESSMENT (stat bars + range profile) / CODEX DOSSIER (lore).
- ABILITIES panel: equipped loadout + spell pool render as `SpellBlade` —
  battle-parity blades mirroring hud.js Horologe rows (skewX(-6deg), clip-path,
  category glyph/left edge from PB_CAT ≡ _HRLG_CAT, Cinzel name, type badge,
  ◆ slot-cost pips, colored PWR chip, MP chip) with an ALWAYS-VISIBLE one-line
  desc (`RNG/AOE — desc`). Pool rows have a checkbox + lit state; rows that
  can't fit the slot budget render at 0.45 opacity but stay clickable (error
  sfx). Rich hover tooltip retained. `.pbx-name` never shrinks; chips clip
  right; ≤1500px viewport hides the RACIAL chip (media query).
- Removed per user feedback: ALL color-coded dots (party rail, vessel cards,
  faction chips, spell rows), FactionChip component, footer slot thumbnails
  (duplicate of the rail), items/gear side panels, codex dossier panel (now a tab).
  Roster cards shrunk (minmax 72px) to name+job only.
- HARNESS: builder screenshots via `.pb-tarot`; blades are `.pbx-blade`
  (`.pool`/`.on`/`.empty`), tabs `.pbx-tab`, slot squares `.pbx-eqslot`,
  pickers `.pbx-pick-row`. "SEAL YOUR FATE" flow (`.pb-btn-primary`) unchanged —
  playtest.js works as-is (verified: menus → builder → interactions at 1600×900
  and 1280×720 with `USE_ASSET_CACHE=1 LOCAL_ASSETS=party-builder.js`).

## Battle loading screen + asset preload gate (2026-07-05/06) — battle.js, three-renderer.js, audio.js, online.js, styles-cinematic.css
Token bumped `20260705g` → `20260705h`. ROADMAP §3.1 + §3.2 shipped.
- `showBattleLoadingScreen(onDone)` (battle.js, just above `showVSSplash`; also on
  `window`) now runs between team lock-in and the VS splash. NGE-title-card look:
  YEAR 2058 / mode / map / BATTLE:n in Cinzel, random `Assets/Sprites/ls1–ls5.png`
  pixel art, entropy motes, rotating FIELD MANUAL / INTEL FRAGMENT hints (mined from
  the ui.js codex dossiers — `LS_HINTS`), real progress strip. CSS = `.ls-*` block at
  the END of styles-cinematic.css.
- It is a REAL gate: `ThreeRenderer.preloadUnitModels(units, (done,total)=>{})` (new
  public API; settles per-URL on success OR failure via `doneCbs` next to the
  success-only `cbs` in `_unitGlbCache`) + `warmBattleTrack(key)` (audio.js,
  `canplaythrough`/10s) + `new Image()` warms of unit sprite URLs. Gate =
  `Promise.race([all, 12s cap])` AND ≥2.6s min display; tap-to-dismiss once ready;
  auto-dismiss 900ms after ready. Constants `LS_MIN_SHOW_MS`/`LS_MAX_WAIT_MS`.
- Kills the 2D→3D pop-in: after the gate, `renderBoard` finds every GLB cached and
  builds real models on the first pass (verified: `preloadUnitModels` re-run after
  battle start reports total 0 outstanding on a normal run).
- `_skipVisuals()` (dev-sim / animations off) skips the screen but still FIRES the
  warmers — auto-sim harnesses are unaffected.
- Online guests get the same screen via online.js phase-flip hook (wraps the guest
  VS-splash call in `window.showBattleLoadingScreen`). §3.3 (both-clients-ready
  handshake) still open.
- HARNESS IMPACT: manual playtests now see loading screen (up to ~12s cold, ~2.6s
  warm) + VS splash before round 1 — bump waits accordingly. In this container
  SwiftShader jank stretches the page's own timers well past the 12s cap (observed
  ~26s); that's environment jank, not the gate. Playwright route interception also
  keeps `<audio>` at readyState ≤1 — the music warm can't be verified in-harness,
  only live.
- Map title on the card: `_lsMapTitle()` = "THE " + GAME_MODES label uppercased;
  generic size labels (Small…Huge) → "THE PROVING GROUNDS".

## Combat-UI batch 2 (2026-07-05, later session) — battle.js, hud.js, state.js, ui.js
Token bumped `20260705c` → `20260705d`. Verified by driving a full VS-CPU arena
match with the harness + `USE_ASSET_CACHE=1 LOCAL_ASSETS=battle.js,hud.js,state.js,ui.js`
(serves the repo-local edits instead of the deployed R2 copies — use this to
test edits pre-upload; needs `PW_CHROMIUM=/opt/pw-browsers/chromium` in this sandbox).
- **Items face the target (battle.js doItem)**: heal/mana potions and bane
  throws now `setUnitFacing(unit, x-ux, y-uy)` after validation, same contract
  as doAttack/doSpell (self-use = zero vector = no-op).
- **Move/jump pick forces tactical pitch (battle.js setActionMode)**: entering
  'move'/'jump' tweens tilt to `min(_restTilt, REST_TILT_MAX)` + centres on the
  unit when live tilt deviates >8° (sky-gaze/straight-down free look no longer
  leaves the reachable overlay unreadable). Yaw deliberately untouched.
- **No CANCEL blade while picking move/jump (hud.js)**: aim view for
  'move'/'jump' has `blades = []` (label + crown ◀ BACK only); other tile modes
  keep the lone CANCEL blade. Empty blade list is safe in HorologeMenu.
- **Repeat queue (battle.js)**: `state._repeatQueue` armed at the confirm
  click; extra clicks on the SAME target while `_actionExecuting` queue more
  repetitions (`_tryQueueRepeat`, "⟳ ×N QUEUED" float, AP-bounded); the chain
  fires in `endUnitIfDone` (500ms beat, re-validates AP/target/cooldown each
  rep). Cleared by handleBackAction, turn end, or any failed validation.
- **Spell stays armed after cast (battle.js doSpell finishAction)**: with AP
  left and the same spell still affordable + off cooldown, the menu re-arms
  `actionMode='spell'` + `selectedTool=spell.name` → next click is already a
  target pick. Falls back to the open spellbook, then root.
- **Active unit rotates with manual camera orbit (battle.js camera.snap)**:
  middle-drag orbit (`state._userPanning` + opts.yaw) sets the active local
  unit's facing to the camera view dir `(-sin yaw, -cos yaw)`. Gameplay facing
  (attack arcs) — intentional, FFT-style end-facing control.
- **Move-to counts jump/take-off/raise as movement (hud.js)**: quick-menu
  "Move Towards" now also scans `getJumpTiles` (picks whichever lands closer,
  1 AP, `moveTile._jump`), and when NOTHING improves offers "Take Off" (grounded
  flyer) or "Raise Ground" (wall ≥2 higher toward target) via `_heightApproach`.
  `findMoveIntoRange` (attack/bane/self-aoe range approach) tries jump tiles
  between the 1-step and 2-step walk rings. Tile quick menu offers "Jump here"
  when the clicked tile is jump- but not walk-reachable. Spell cards already
  used the engine's jump/height-aware `findSpellApproachTile`.
- **Attack button = real targets only (state.js getActionPanelCache +
  battle.js)**: trees and smashable terrain no longer set `hasAttack`;
  `_getAttackValidTargets(unit, {combatOnly:true})` /
  `attackHasReachableTarget(unit, {combatOnly:true})` skip them for button
  lighting (hud root blade passes it too). They REMAIN in the attack target
  menu and right-click chop — only the verb's lit state changed.

## Action-menu + camera/input fixes (2026-07-05) — hud.js, battle.js, state.js, three-camera.js
All four files must go to R2 together. NOT in-browser verified (user chose to
verify visually after upload) — syntax-checked only.
- **Horologe drum focus window (hud.js)**: sliding 4-row window
  (`HRLG_FOCUS_WIN`) — all 4 rows fully lit (`center` class) and fire on ONE
  click; the keyboard/wheel cursor row adds `.sel` (1.12 scale, strongest
  glow). One faded row peeks past each window edge; clicking it rotates it in.
  Clickable pulsing ▲/▼ "N MORE" arrows (`hrlg-more-ind`) step the list.
  `_hrlgSlot` signature is now `(off, rowH, focused, sel)`; rows are laid out
  relative to the WINDOW (its middle rides the clock equator). END TURN stays
  hidden behind the ▼ arrow until scrolled to (or via the crown).
- **Move/jump hide the menu (hud.js)**: 'move'/'jump' joined `tileTargetModes`
  → picking a destination collapses the drum to the aim view (lone CANCEL +
  "MOVING — CLICK A TILE"). WASD-walking keeps the ladder (keyboard IS the picker).
- **Clock item slots (hud.js)**: 3 one-click item slots (`.hrlg-items`) under
  the HP/MP vitals (bottom:12 of the rig); fire `chooseItemAction` — instant
  items (scanner/panacea/warpStone) use immediately, others arm the target
  picker. The Items submenu still lists everything.
- **Right-click (battle.js + state.js)**: demolish-hold drag tolerance 6→14px
  (`DEMOLISH_DRAG_CANCEL_PX`) and the "OUT OF RANGE"/"NO AP" nag no longer
  fires on mousedown — it's deferred 400ms (`DEMOLISH_NAG_DELAY_MS`,
  `_demolishNag`) and any pointer movement (a pan) cancels it silently. A
  clean stationary right-CLICK (<450ms, no drag — handled in state.js pan
  mouseup) calls `handleBackAction()`: backs out of submenus / target-aim
  modes, NEVER ends the turn, and no-ops at the root menu.
- **Camera under the floor (three-camera.js)**: the free-look floor clamp in
  `sync()` is REMOVED — pure orbit, so tilting past 90° lets the eye ride
  below the board while the focal unit stays dead-centred (the old clamp slid
  the camera away from the character when looking up). The cinematic
  `_cineKeepSubject` branch is unchanged.
- **DoT ticks wait for the camera (battle.js)**: `processEndOfRoundStatuses`
  now applies each burn/poison/drowning tick via a deferred `_applyTick`
  (430ms) AFTER its `eorFocusCamera` dive lands, so the floating damage /
  wiggle / sfx play on-screen instead of mid-pan.

## 3D batch wave + basic-attack animations (2026-07-11d)
- **User uploaded 19 new Character_output models** to the races' R2 sprite
  folders. NO bucket listing exists, so prefixes were HEAD-probe swept
  (~380k URLs across 7 sweeps). FOUND + WIRED (+ starter-unlocked in
  data.js/server.js ACCT_STARTER_UNITS):
  - scarecrow M → `scarecrow/male` → `scarecrow` (claw basic attacks, zombie sway idle, hr 1.12)
  - santa clause M → `santaclause` (no gender dir) → `Santa_Clause` (throw basic attacks — present toss, Idle_10 sway, hr 1.08)
  - mermaid F → `mermaid/female` → `hot_mermaid_girl` (magic basic attacks, Swim_Idle_Loop, hr 0.95)
  - The other 16 file names came from the user's R2 dashboard (the Meshy
    PROMPT is the file name — e.g. "Anubis Egyptian dog" — so they can't be
    guessed from race names; the CDN has no folder listing, only the
    dashboard can enumerate). ALL 19 now wired + HEAD-verified (folder →
    prefix; trailing `_` = real, prompt truncation doubles the underscore
    before `_biped_`):
    marksman F → Homosapien/Female/sniper → `female_sniper_beauti` ·
    anubis → anubis/male → `Anubis_Egyptian_dog_` ·
    robinhood → robinhood → `archer_robin_hood_r` (castRanged=Archery_Shot_1, bak arrow) ·
    antperson → antperson/male → `giant_ant_realistic` (claw) ·
    necromancer F → necromancer/female → `hot_girl_necromancer` (magic) ·
    succubus F → succubus/female → `hot_seductive_pink_su` (magic) ·
    barbarella F → barbarella → `hot_space_agent_girl_` (ranged, pistol idle) ·
    king arthur → king → `king_arthur_king_of_` (Sword_Idle + Sword_Regular_Combo) ·
    mantid → mantid/male → `mantid_realistic` (claw) ·
    mech → mech/male → `mecha_mech_battle_m` (ranged, hr 1.5) ·
    minotaur → minotaur → `minotaur_realistic` (punch, Idle_10) ·
    mothman → mothman/male → `mothman_cryptid_gian` (magic) ·
    reptilian → reptilian/male → `reptilian_in_a_busine` (claw) ·
    priest/nun F → Homosapien/Female/whitemage → `sexy_nun_girl_realis` (magic) ·
    robot → robot/male → `futuristic_robot_rea` (punch) ·
    cyborg F → cyborg/female → `hot_girl_futuristic_` (punch).
    All 19 races starter-unlocked (data.js + server.js; priest/marksman were
    already listed — their new models flip the 3D-only gate). GLB rig
    spot-checks (scarecrow/santa/mermaid/mech/nun): 24-joint skins, Hips ✓.
- **LUNGE RETIRED for rigged-model basic attacks** (three-renderer.js
  _syncCombatAnims): the attack-clip chain now plays INSTEAD of the lunge
  tween — the lunge (+ attack sheet) only fires when no model clip started
  (sprite units / load failures). Sprite units keep the old look.
- **Per-character basic-attack flavor**: new def opt `basicAttackKind`
  ('magic'|'arrow'|'punch'|'claw'|'throw'|'ranged'|'melee') read by
  battle.js triggerAttackAnim (kindOverride 'chop' still wins; reach>1 →
  'ranged' / else 'melee' stays the default). Renderer chains: magic→
  [castMagic,cast] · arrow→[castArrow,castRanged,cast] · punch→[castPunch,
  castMelee,cast] · claw→[castClaw,castMelee,cast] · throw→[castThrow,
  castRanged,cast]. Tagged: casters zap (fortune teller M+F, telepath M+F,
  wizard, shaman, fairy, grey, machine elves, atlantean, mermaid), demon/
  vampire/scarecrow claw, quarterback/santa throw.
- **New UAL_SLOTS**: castPunch = UAL1 Punch_Cross @1.2 (punch/jab/uppercut/
  fist spells — Robo Punch, Hydraulic Punch, Dragon Fist…), castClaw = UAL2
  Zombie_Scratch @1.5 (claw/scratch/bite/fang/talon/maul/pounce — Demonic
  Claw, Venom Fang, Ninefold Scratch, Pounce…). classifySpellAnimKind kinds
  'punch' + 'claw' (checked after 'kick', before the damaging split; 'hook'
  deliberately excluded — Harvest Hook is a pull). 'stomp' added to the
  'slam' kind (Tremor/Cataclysm Stomp → Charged_Ground_Slam).
- Offline validation: sprites.js loaded in a node vm — classify cases pass,
  new defs carry basicAttackKind/lib slots, isRace3DReady true for all 3;
  all edited files node --check clean. No in-browser run (RULE #1c).
- No portraits on R2 yet for scarecrow/santaclause/mermaid (HEAD 404) —
  map-sprite fallback shows in HUD panels until 128×128 portrait.png ships.

## MAL library — Meshy clips as a shared library + male sniper (2026-07-11)
- **`Assets/Models/MAL1_Sniper.glb` (lib index 2)**: the user uploaded 20
  Meshy animations exported from ONE character (the male sniper,
  `Meshy_AI_sniper_biped_Animation_<Name>_withSkin.glb`, ~7.9MB EACH — they
  carry the full mesh+texture). Claude consolidated them offline into one
  1.4MB animation-only GLB: skeleton nodes kept, meshes/skins/textures
  stripped, each file's single clip copied in and RENAMED to its file stem
  (`Armature|Idle_5|baselayer` → `Idle_5`). Builder: scratchpad
  `build_mal.js` (@gltf-transform/core; npm sharp 403s behind the proxy, so
  never install @gltf-transform/functions). Clip inventory (dur s): Idle_5
  1.9 / Idle_10 3.7 (brawler) / Idle_11 1.93 (female) / Walking 1.07 /
  Walking_Woman 1.0 / Running 0.67 / Regular_Jump 1.93 / Dead 3.0 / Block3
  1.53 / Hit_Reaction_1 1.27 / Face_Punch_Reaction 2.87 / Fall3 1.33 /
  Cowboy_Quick_Draw_Shooting 7.33 / Spartan_Kick 1.47 / Archery_Shot_1 1.07 /
  mage_soell_cast 2.3 / mage_soell_cast_3 3.37 / mage_soell_cast_7 2.73 /
  Charged_Spell_Cast 2.7 / Charged_Ground_Slam 3.03. All rigs identical;
  walk/run/idle loops have ZERO net hip drift (in-place, no root motion).
- **Renderer**: `_libEnsureSrc` (three-renderer.js) now auto-detects the
  source rig naming — no 'pelvis' node but a 'Hips' node ⇒ Meshy-named
  source; bones/rest are keyed by the CANONICAL UAL name either way, so
  calibration/bake code is untouched. Meshy→Meshy retarget still goes
  through the same keep-own-pose pipeline (sniper's A-pose rest ≈ targets',
  so arm calibration is near-identity).
- **Offline validation** (scratchpad validate_bake.js — 1:1 port of the bake
  math over gltf-transform): MAL1×{fortune teller, werewolf}×7 clips + UAL1
  regression ×3 clips — no NaNs, feet grounded on locomotion, Dead lies at
  floor level, segment lengths preserved to 0.00%. NOT in-browser verified
  (RULE #1c) — visual check on real hardware still pending.
- **UAL_SLOTS remap (sprites.js)**: Meshy clips are the new body-language
  defaults — idle Idle_5 / walk Walking 2.05 / run Running / jump
  Regular_Jump / dodge Block3 / hit Hit_Reaction_1 / death Dead / castMagic
  mage_soell_cast_3 / castSupport mage_soell_cast_7. Weapon actions stay
  UAL (castRanged Pistol_Shoot, castMelee Sword_Attack, castThrow, castPlant).
  NEW slots + classifySpellAnimKind kinds (chains in _syncCombatAnims):
  castHeal mage_soell_cast ('heal': heals/revives, checked before 'aoe') ·
  castAOE Charged_Spell_Cast ('aoe': watchtower/walls/raise) · castSlam
  Charged_Ground_Slam ('slam': /rampart|slam\b/ incl. raceChassisSlan typo) ·
  castArrow Archery_Shot_1 ('arrow') · castKick Spartan_Kick ('kick') ·
  castConsume = UAL2 Consume ('consume': potions/elixir/stim). battle.js
  hooks added: both potion uses fire `triggerCastAnim(unit, {id:'consume…'})`;
  counterattacks fire `triggerAttackAnim` on the countering unit (riposte).
- **Gendered defaults**: `_FEM_SLOT_DEFAULTS` (idle Idle_11, walk
  Walking_Woman) applied to every `female:` def post-build via
  `_applyFemaleSlotDefaults()`; a def's own `opts.lib` slots win
  (`_libOverridden` recorded in _mk3d). Flavor added: cowboy M+F castRanged
  = Cowboy_Quick_Draw_Shooting @5.0 (lib 2), catgirl + ki fighter jump =
  NinjaJump_Start (UAL2), bigfoot/giant/quarterback idle = Idle_10.
- **Male sniper WIRED + UNLOCKED**: race 'marksman' (job Sniper) —
  RACE_MODELS_3D entry whose `model` IS his Idle_5 `_withSkin` export in
  Assets/Models (no Character_output on R2; any withSkin export is a valid
  rigged model). Was already in ACCT_STARTER_UNITS behind the 3D-only gate,
  so wiring the model auto-unlocked him. heightRatio 1.02. No portrait yet
  (map sprite fallback) — optional 128×128 portrait.png later.
- **Round 2 (2026-07-11b — block / chop / deploy wired)**:
  - `block` slot (UAL2 Shield_OneShot @1.6 → 0.52s): the zero-damage
    "blocks the hit" branch of applyDamageToUnit now fires
    `flashUnit(target.id,'block')`; the renderer plays chain
    ['block','hit'], tints the flash a subtle steel-blue and SKIPS the
    impact shake (nothing landed). `_wireSlot` one-shot rule extended to
    'block'.
  - `castChop` (UAL2 TreeChopping_Loop @1.2 → 0.81s): triggerAttackAnim
    grew an optional `kindOverride` arg; the doAttack tree-chop branch and
    BOTH dig-tool ops (tree fell + block dig) pass 'chop' → renderer chain
    ['castChop','castMelee','cast'].
  - `castTrap` (UAL1 Fixing_Kneeling 5.2s @4.0 → 1.3s kneel-and-rig): new
    classifySpellAnimKind kind 'deploy' (/trap|snare|\bmine\b|contraption|
    deploy|sentry/) → chain ['castTrap','castPlant','castSupport','cast'].
    Catches snareTrap, frostMine, magnetMine, raceTeslaTrap, raceLucidTrap,
    raceWebSnare, raceFlashbangMine, raceTinkersContraption, deployTurret;
    warpRune intentionally does NOT match (runes keep magic-cast flavor).
- **Round 3 (2026-07-11c — heavy hits + falls wired)**:
  - `hitHeavy` slot (MAL Face_Punch_Reaction @3.3 → 0.87s reel): the damage
    branch of applyDamageToUnit tags the flash 'hitHeavy' when
    finalDamage ≥ 60 (the SAME threshold that golds the number / picks the
    hit11 spark), opts.isCrit, or the type note says super effective. DoT
    ticks keep their own flashColor kinds. Renderer chain
    ['hitHeavy','hit']; unknown flash kinds already tint white, so the
    heavy flash looks like a hit flash (+ shake).
  - `fall` slot (MAL Fall3 @1.2 → 1.1s flail, **pinHips: true**): new
    battle.js `triggerFallAnim(unit)` (state.fallAnimIds, mirrors dodge) +
    renderer sync block (runs AFTER hit-flash so the fall owns the moment).
    Fires from: forceGroundUnit (wounded crash + spell groundings) and
    state.js applyFallDamage when the caller passes `{byEnemy:true}` —
    tagged at: crash-push spells (2 sites), tremor-trap pit, displacement
    spell, pull spell, state.js applyBlowback. Voluntary drops (doMove
    ledge drops line ~12766, doJump) are deliberately untagged.
  - **pinHips bake flag** (libClips value `{clip, lib, pinHips:true}`,
    plumbed through UAL_SLOTS/_mk3d): _libBakeClips writes the character's
    own REST hips translation for every sample instead of the retargeted
    pelvis travel — Fall3 bakes a fall-from-height plunge (hips 2.79→0.21×
    rest height, verified) that would fight the board tween's actual drop.
    Bake cache key gets a ':pin' suffix so pinned/unpinned bakes of the
    same clip can coexist.
  - Offline bake validation re-run (validate_bake.js): Fall3 /
    Face_Punch_Reaction / Block3 / Spartan_Kick / Archery_Shot_1 (MAL) +
    Fixing_Kneeling (UAL1, kneels to 0.43× hips) × fortune teller +
    werewolf — no NaNs, segErr 0.00%.
- **NOT wired (clips ready, no engine hook)**: none left from the 20 MAL
  clips + requested UAL set. Counter plays hit-flinch → castMelee riposte,
  not block→attack (sequencing two clips would need renderer work).
- **MANDATORY upload for this to work**: `MAL1_Sniper.glb` → R2
  `Assets/Models/MAL1_Sniper.glb`. Without it the bake skips every lib-2
  slot → characters stand in rest pose (UAL casts still play). The 20
  individual withSkin files on R2 stay (the sniper's model URL points at
  Idle_5's), but are no longer fetched as clips by anyone.

## 3D batch 2026-07-19 (yeti/wizard/skeleton/kaiju/superhero/demonprincess/halfdemon/voidweaver/hondacivic)
- All wired in sprites.js RACE_MODELS_3D, library-animated except the two
  special cases below. GLBs parsed offline: every biped is a standard 24-joint
  Meshy rig (library retargets fine). Halfdemon female REMODELED to
  `hot_fancy_rich_girl_w` (old hot_attractive_rich_f files still on R2 but
  unwired — its per-character clips bake the old rig, HARD RULE). Priest
  female (sexy_nun_girl_realis) was already wired 07-11e — no change.
  ⚠ kaiju GLB is 71MB (biggest unit asset by far) — consider re-export.
- **VOIDWEAVER = QUADRUPED**: spider rig has its own bone names (tail/backleg/
  headend, 27 joints) — biped libraries CANNOT retarget onto it, so the def
  has no animLib and explicit URLs (its files use `_quadruped_Character_output`
  / `_quadruped_model_Animation_Walking_withSkin` stems, not the `_biped_`
  convention `_mk3d` assumes). Only clip: custom Walking (1.0s, clip name
  "Armature|Unreal Take|baselayer" — irrelevant, renderer takes clips[0]).
  Idle = static rest pose; casts/hits fall back to lunge/glow tweens.
- **HONDA CIVIC = TWO MODELS (`overrideForms`)**: base def is the BONELESS
  sedan texture-GLB (static mesh — renderer's no-rig path renders it fine;
  long axis is X in the export → yawOffset -π/2; flip sign if it drives
  tail-first). def.overrideForms maps unit._spriteOverride URLs → alternate
  3D form defs: combat sprite → rigged transformer biped (library-animated,
  punches), moving sprite → the car itself. Rides the existing 2D
  UNIT_ANIM_OVERRIDES state machine in battle.js + the structural serial
  (which already hashes _spriteOverride), so the robot swaps in exactly for
  cast/attack frames and reverts after. three-renderer changes: override
  resolution no longer bails to sprites when a form matches,
  preloadUnitModels warms overrideForms models too, and a def-gated
  `transformFx` ground ring pops at each morph (local on host+guest — the
  swap is driven by the synced _spriteOverride). Any race WITHOUT
  overrideForms keeps the old behavior (override → 2D sprite path).
- **leapStrike landing VFX (battle.js `_lsApplyLanding`)**: now fires the
  spell's mapped 'aoe' (with spell.aoeRadius) or 'impact' ThreeVFXEffects
  entry on landing — raceSeismicLeap (1-radius earth crater) and
  raceAvalancheDive (ice burst) got mappings; raceSpellsteal got an arcane
  mind-rip impact. Those were the ONLY race abilities of this batch missing
  VFX (verified by parsing _EFX_DATA.S) — everything else was already mapped.
  fire() is the online-wrapped entry point → guests replay it, fog-gated.
- **UNLOCKS**: all batch races added to ACCT_STARTER_UNITS in BOTH data.js
  and server.js (server unions the list into existing accounts on login;
  local profiles union on load). Also fixed two pre-existing holes: 'priest'
  was never actually in either list (stale comment claimed it was), and
  server.js was missing the whole 2026-07-13 batch (swordfighter/zombie/
  fallen angel — client-only until now). Both lists are 55 entries, in sync.

## Rigged 3D unit models (2026-07-05 — 17 characters + animation categories)
- **SHARED ANIMATION LIBRARY (2026-07-10 — supersedes per-character clips)**:
  the Quaternius Universal Animation Library (CC0, 43 clips, UE5-style rig,
  `Assets/Models/UAL1_Standard.glb` on R2 — the NON-root-motion export) now
  animates every RACE_MODELS_3D character. three-renderer.js `_libBakeClips`
  RETARGETS clips onto each Meshy rig at load: (1) direction-calibrate the
  Meshy rest pose onto the UAL T-pose top-down per `_ANIMLIB_MAP` (22 bone
  pairs, UE names → Mixamo-ish Meshy names; note Meshy's spine order is
  Spine02→Spine01→Spine bottom-up), (2) constant per-bone world offset
  R = inv(srcRestWq)·tgtCalWq, (3) 30Hz mixer sampling → local quat keys +
  scaled Hips position keys. Bake ≈ 100–170ms/character, cached on the model's
  _unitGlbCache entry (`_libBaked`). Slot map + timescales: sprites.js
  `UAL_SLOTS` (idle/walk/run/jump/dodge/hit/death/cast·Magic·Support·Ranged·
  Melee·Throw). NEW slots: `run` (Sprint_Loop — multi-tile dashes via
  `_ew_sprinting`, hub free-roam run) and `dodge` (Roll — dodge tweens).
  - New character = upload `..._Character_output.glb` + one
    `_mkUAL(folder, prefix, {heightRatio})` line in sprites.js. No animation
    exports needed.
  - Old per-character Meshy clip GLBs stay wired as AUTOMATIC fallback (lib
    404 / bake exception / `window.EW_DISABLE_ANIM_LIB = true` /
    per-character `noAnimLib: true`). The preload gate fetches ONE lib GLB
    instead of every clip GLB when the lib is active (big bandwidth win).
  - Trade-off: calibration forces the source's upright T-pose skeleton shape,
    so hunched/bestial rigs (werewolf, bigfoot) get "humanized" posture on
    library clips — verified OK-looking on werewolf stick-figure bakes, but
    if a character loses too much personality, set `noAnimLib: true` on it.
  - Sampling actions must be LoopOnce+clampWhenFinished during the bake:
    setTime(duration) on LoopRepeat wraps to frame 0 (deaths stood back up).
  - Math validated offline 2026-07-10 (scratchpad stick-figure renders of
    fortune-teller + werewolf bakes vs UAL source; no NaNs, feet grounded,
    T-vs-A rest difference cancelled by the calibration pass).
  - **Round 2 (2026-07-10, same day)**: TWO library files now —
    `Assets/Models/UAL1_Standard.glb` + `UAL2_Standard.glb` (both non-RM).
    `def.animLib` is an ARRAY; `libClips` values are `{clip, lib}` (lib =
    file index). UAL2 adds OverhandThrow (castThrow — real throw at last),
    Farm_PlantSeed (NEW castPlant slot; classifySpellAnimKind returns
    'plant' for /seed|sapling|sprout|plant/ spells, chain castPlant →
    castSupport → cast), Melee_Hook, Zombie_Idle/Walk/Scratch, Sword_Idle/
    Sword_Regular_Combo/Sword_Heavy_Combo, Pistol_Idle_Loop,
    Idle_FoldArms_Loop, shield/slide/ninja/farm sets.
  - **Keep-own-pose retargeting (round 2 — the "everyone looks the same"
    fix)**: calibration now pulls only the ARM bones onto the library's rest
    directions (Meshy arm bind angles are rig noise); spine/head/legs keep
    the character's OWN rest orientation and the animation applies as a
    rotation delta on top — so the hunched werewolf stays hunched (verified:
    rest spine z-lean 0.43 preserved + amplified by the zombie idle) while
    humans stay upright. `_ANIMLIB_MAP` carries the per-bone calibration
    weight. Opt back into the old fully-standardized pose per character with
    `libPose: 'standard'` or globally with
    `window.EW_ANIM_LIB_STANDARD_POSE = true` (console A/B).
  - **Per-character flavor overrides**: `_mk3d`/`_mkUAL` opts.lib =
    `{slot: {clip, lib, ts}}` merges over UAL_SLOTS. Wired: knight
    (Sword_Idle + Sword_Regular_Combo), all gun users incl. catgirl/annunaki
    (Pistol_Idle_Loop), werewolf (Zombie idle/walk/scratch), vampire
    (FoldArms idle + scratch), demon (Sword_Heavy_Combo), giant
    (Punch_Cross), bigfoot/catgirl/kifighter/halfdemon (Melee_Hook),
    atlantean (Swim_Idle_Loop).
  - UAL1 clip inventory (dur s): Idle_Loop 2.5, Walk_Loop 1.33, Jog_Fwd_Loop
    0.93, Sprint_Loop 0.67, Jump_Start 1.33/Jump_Loop 2.5/Jump_Land 1.27,
    Roll 1.47, Hit_Chest 0.33, Hit_Head 0.43, Death01 2.4, Punch_Jab 0.87,
    Punch_Cross 1.0, Sword_Attack 1.53, Sword_Idle 1.67, Spell_Simple_
    Enter/Shoot/Exit/Idle_Loop 0.53/0.5/0.43/2.1, Pistol_Shoot 0.63 (+aim/
    reload/idle), Crouch/Swim/Sitting/Dance/Driving/Push/Interact/PickUp/
    Fixing etc. — full list via animviewer at quaternius.com.
- **Per-unit rig cache (2026-07-06 — post-animation hitch fix)**: rebuildUnits()
  used to SkeletonUtils.clone every model on every structural rebuild (every
  move/kill/selection — deferred until tweens end, so it hitched exactly when
  each walk/spell animation finished). Now `_unitModelRigs` (three-renderer.js,
  unit id → {inner group, mixer, actions, materials}) re-parents the existing
  clone into the fresh wrapper; the mixer never stops, so clips carry through
  rebuilds seamlessly. Rig materials are flagged `_ew_shared` so `_disposeR`
  skips them; rigs are disposed on unit death (evicted in rebuildUnits), on
  `resetForNewMatch`, and on renderer dispose. Measured warm structural
  rebuild: ~3ms (probe: scratchpad probe kept the same mixer object across
  rebuilds over a 2-min live match, 0 re-clones, 0 page errors).
- **3D hologram x-ray (2026-07-06)**: model units now have the sprite-style
  occlusion silhouette — each model mesh gets a ghost twin (same geometry +
  same skeleton via `sil.bind(n.skeleton, n.bindMatrix)`) with a GreaterDepth
  ShaderMaterial (`_makeModelSilhouetteMaterial`, screen-space scanlines,
  blue own / red enemy, recolored on perspective swap in
  _updateEnemyConcealment via `entry.modelSilMats`). r128 `material.skinning`
  flag + stock skinning shader chunks.
- **Camera orbit no longer steers facing (2026-07-06)**: removed the
  battle.js snap() block that setUnitFacing'd the active unit to the camera
  yaw while orbiting — facing changes only on move/attack/cast now.
- Loading screen `LS_MAX_WAIT_MS` raised 12s → 45s (battle.js) — slow
  connections used to hit the cap and drop the screen while GLBs were still
  streaming (stutter + 2D placeholders in the opening seconds).
- Playtest harness note: in this sandbox `playtest.js` can hang on
  `waitUntil:'load'`; probes that work use `domcontentloaded` +
  `--proxy-server=direct:// --proxy-bypass-list=*` + executablePath
  `/opt/pw-browsers/chromium-1194/chrome-linux/chrome` (see probe_3d_wiring.js).
Races registered in `RACE_MODELS_3D` (sprites.js) render on the battle board as
skinned GLB models instead of extruded sprite slabs. Entries are built by
`_mk3d(folder, prefix, {slot: MeshyClipName}, opts)` — URLs are
`Races/<folder>/Meshy_AI_<prefix>_biped_Animation_<Clip>_withSkin.glb` (+
`..._biped_Character_output.glb` as the base model).
- ⚠ NO shared clip library (tried and reverted 2026-07): Meshy auto-rigs each
  character with a UNIQUE rest pose and clips bake absolute bone transforms —
  a clip only fits the character it was exported from; anything else =
  mangled mesh. Every race folder carries its OWN clip set next to its
  `..._Character_output.glb` (the rigged model; `_generate`/`_texture` GLBs
  are boneless — never wire them; the renderer renders rigless models static
  with a console warn).
- **Animation slots + spell categories (2026-07-05)**: clip slots are
  `idle / walk / jump / hit / death / cast / castMagic / castSupport /
  castRanged / castMelee / castThrow` (role guide comment above
  RACE_MODELS_3D in sprites.js). `classifySpellAnimKind(spell)` (sprites.js)
  buckets any spell → magic | support | ranged | melee | throw; battle.js
  triggerCastAnim stores it in `state._castAnimKind[unitId]`, and
  triggerAttackAnim stores melee/ranged (reach > 1 tile) in
  `state._attackAnimKind[unitId]`; the renderer's `_syncCombatAnims` resolves
  fallback chains (throw → castThrow → castRanged → cast; support →
  castSupport → castMagic → cast; everything ends at `cast`, then the old
  lunge/glow tween). Hit flashes also fire the `hit` flinch clip; jump tweens
  play `jump` (falls back walk → idle). One-shot slots = death, hit, cast*.
  Per-def time scales: moveTimeScale (walk), jumpTimeScale, hitTimeScale,
  castTimeScale (all cast*), deathTimeScale, idleTimeScale.
- **Meshy library clip durations (constant across characters)**: Walking
  1.07s, Running 0.67s, Regular_Jump 1.93s, Hit_Reaction(_1) 1.67s, Dead 3.0s
  (stays down — preferred death), Knock_Down 2.53s, Charged_Spell_Cast 2.7s,
  mage_soell_cast 2.3s (staff wave — castSupport),
  Cowboy_Quick_Draw_Shooting 7.33s (needs castTimeScale 5.0), Idle_N ~5–8s.
- **Wired characters (folder → Meshy prefix)** — every registry URL
  HEAD-verified live on R2 2026-07-05 (149/149 across 18 races):
  - fortune teller M → Homosapien/Male/harbinger → `male_fortune_teller` (NEW model; old `Fortune_teller_with_r` files were deleted from R2)
  - fortune teller F → Homosapien/Female/harbinger → `hot_attractive_fortun`
  - men in black F → Homosapien/Female/agent → `beautiful_attractive_` (trailing _ is real)
  - men in black M → Homosapien/Male/agent → `men_in_black_male_ag` (NEW model; no hit clip)
  - wizard/witch F → Homosapien/Female/blackmage → `young_female_witch`
  - mad scientist F → Homosapien/Female/engineer → `female_hot_asian_scie`
  - mad scientist M → Homosapien/Male/engineer → `mad_scientist`
  - cowboy F → Homosapien/Female/gunslinger → `hot_attractive_cowgir`
  - cowboy M → Homosapien/Male/gunslinger → `gunslinger_cowboy`
  - knight F → Homosapien/Female/knight → `hot_attractive_female` (castMelee=Thrust_Slash, cast=Triple_Combo_Attack; spare Idle_8)
  - pirate F → Homosapien/Female/pirate (duplicated in …/raider) → `hot_female_pirate` (Idle_6)
  - pirate M → Homosapien/Male/pirate (duplicated in …/raider) → `dashingly_handsome_sw` (hit=Face_Punch_Reaction, flintlock quick-draw)
  - homosapien/freelancer M → Homosapien/Male/freelancer → `normal_man` (no cast/hit clips; also the future werewolf DAY-form model)
  - telepath F → Homosapien/Female/psychic → `psychic_female_with_d` model + GENERIC `Meshy_AI_Animation_*` clip names (predates prefixed convention): Idle_4 / Running (2026-07-05) / Hit_Reaction (2026-07-05) / Charged_Spell_Cast / Knock_Down; spare Thoughtful_Walk
  - fairy F → Fairy/female → `young_fairy` (richest set; spare emotes Mirror_Viewing, Wave_for_Help_1)
  - bigfoot M → bigfoot/male → `bigfoot` (heightRatio 1.15)
  - grey M → grey/male → `grey_alien` (spare Idle_15)
  - quarterback → quarterback/ (no gender dir) → `football_quarterback` (Right_Hand_Sword_Slash = his THROW motion for castThrow/cast; Face_Punch_Reaction = hit; still NO death export → fade fallback)
  - atlantean F → atlantean/female → `hot_attractive_atlant` (idle = Swim_Idle)
  - werewolf M → Werewolf/male → `werewolf` (hit=Face_Punch_Reaction, castMelee=Right_Hand_Sword_Slash; spare Idle_11, Knock_Down)
  - catgirl F → catgirl/female → `young_female_catgirl` (jump=Backflip_Jump, castRanged=quick-draw @5.0, castMelee=Left_Hook_from_Guard @2.0 via castTimeScales; spare Right_Hand_Sword_Slash, Hit_Reaction)
  - ki fighter F → kifighter/female → `attractive_beautiful_` (trailing _; jump=Backflip_Jump, cast=Punch_Combo_5, castMelee=Kung_Fu_Punch, castMagic/castSupport=mage_soell_cast_3 — note the _3; spare Punch_Forward_…)
  - vampire F → vampire/female → `beautiful_attractive_` (same prompt as MIB F, different rig; castSupport=mage_soell_cast_1 — note the _1; bat-swarm form still particle-based, renderer skips models for it)
- **2026-07-06 additions (all URLs HEAD-verified + in-browser probed)**:
  - machine elves M → machineelves/male → `DMT_clockwork_elf` (cast/castMagic=Charged_Spell_Cast, castRanged=quick-draw @5.0 via castTimeScales, hit=Face_Punch_Reaction; heightRatio 0.72)
  - nordic M → Nordic/Male → `nordic_alien_male` (ONLY action export is quick-draw → wired to castRanged only so melee keeps the lunge tween; heightRatio 1.08)
  - annunaki M → annunaki/male → `annunaki` (cast/castRanged=quick-draw @5.0, castMagic=Charged @2.0, castSupport=mage_soell_cast_3 @2.0; no hit clip; heightRatio 1.35)
  - demon M → Demon/Male → `red_demon` (cast/castMagic=Charged; heightRatio 1.18). NO female demon model on R2 (probed) — the 3D-only gender rule hides her.
  - All four also have Walking + Knock_Down spares on R2. Prefix discovery: user provided the R2 dashboard listing for machineelves; the other three were found by HEAD-probe sweeps.
- **3D-ONLY ROSTER RULE (2026-07-06)**: matches are always 3D vs 3D.
  - sprites.js: `race3DGenders(race)` / `isRace3DReady(race)` helpers; `getAvailableGendersForRace()` now filters to genders that have a 3D model when the race has any (male wizard, female demon, female homosapien etc. are no longer offered anywhere — party builder, random picks, campaign gender rolls).
  - data.js `isUnitUnlocked()`: races with NO 3D model return false for everyone (before the account check, after `_DEV_UNLOCK_ALL`). Sprite-only races stay in ACCT_STARTER_UNITS ('marksman', 'priest') so they auto-unlock when models ship.
  - state.js: new `cpu3DRaceForJobSlot(job)` — CPU default-party slots swap non-3D archetype races (angel, seraphim, android, ai, orb of light…) for a 3D-ready same-job race; `randomizeIdentity()` pool pre-filtered to 3D-ready for BOTH players.
  - ui.js shop: non-3D vessels show "🔒 3D MODEL SOON", are excluded from the featured shelf, and `_shopBuy`/`_shopAskConfirm` refuse them (no wasted gold).
  - Campaign rosters are intentionally NOT race-gated (level-designed enemy pools), only gender-filtered.
- **Default unlocks (2026-07-06)**: ACCT_STARTER_UNITS (data.js + server.js copy — server copy also re-synced, it had drifted: was missing shaman/giant/halfdemon) now adds martian, machine elves, nordic, annunaki, demon. Martian is no longer intentionally locked.
- **Verification probe**: scratchpad probe_new_3d.js run 2026-07-06 — 36/37 (unlocks, gender filters, both default rosters + CPU randomize all 3D-ready, all 5 models attached with expected action sets, cast-kind triggers; the single fail was the probe's own hit-flash timing, wiring identical to passing races).
- **NOT wired (no model on R2 yet)**: male telepath, female demon.
- **Per-slot cast speeds**: `castTimeScales: {slot: scale}` on a registry
  entry overrides `castTimeScale` for individual cast slots (catgirl mixes a
  7.33s quick-draw @5.0 with a short hook @2.0).
- **R2 discovery technique**: the bucket (`ewmusicsfx`, public endpoint
  `pub-c56e…r2.dev`) has NO object listing (r2.dev 404s on '/'; Cloudflare
  MCP only does bucket-level ops; account has no workers). But HEAD per
  object works, and Meshy names are `Meshy_AI_<prompt trunc ≤21 chars>_biped_
  <stage>.glb` — so probe candidate prefixes against
  `_biped_Character_output.glb`, then sweep the clip-name list. That is how
  all 17 prefixes above were found.
- **Verification probe**: `node probe_3d_wiring.js` (repo; LOCAL_ASSETS
  harness) — starts a VS-CPU TDM, reassigns 8 live units to the new races,
  waits for GLBs, asserts attached models + expected action sets, fires
  cast-kind/hit triggers, checks classifySpellAnimKind + default unlocks.
  28/28 on 2026-07-05.
- **Default unlocks**: ACCT_STARTER_UNITS (data.js + the server.js copy) now
  also includes telepath, quarterback, ki fighter, cowboy, atlantean, pirate.
  Starters act as a FLOOR: server getOrBackfillEconomy unions new starters
  into existing accounts on read; profile.js backfillProfile does the same
  for offline/local profiles.
- Two slots may share one clip GLB (agent idle=walk): _attachUnitModel clones
  the clip so the actions get independent loop/timeScale settings.
- Gotcha: `Box3.setFromObject` LIES about skinned GLB size (Meshy geometry is
  authored at 1/100 with bones scaling ×100) — `_skinnedBBox` measures via
  boneTransform(); naive h=0.017 vs real h=1.70.
- Verifying a GLB from the shell (rigged? clips? same-rig?): parse the JSON
  chunk — `buf.readUInt32LE(12)` = JSON length at offset 20; check `skins`
  (must be ≥1), `animations[0]` name/duration, and compare `nodes[].translation`
  between a clip GLB and the character's Character_output (must be ~0 diff).
- Loader/mixer/state machine live in three-renderer.js (`_loadUnitGLB`,
  `_attachUnitModel`, `_updateUnitModels`). State priority: death (Knock_Down,
  clamped + fade, 1600ms) > cast one-shot (also plays for basic attacks) >
  locomotion (walk clip at `moveTimeScale` while any walk/displace/jump/strike
  tween is live) > idle. Idle time persists across rebuilds (`_modelAnimState`).
- The 2D sprite slab still builds FIRST as a loading placeholder and is swapped
  out when the GLB arrives (synchronous once cached); it remains the fallback
  (and the ghost-preview art). `window.EW_DISABLE_3D_UNITS = true` forces
  sprites for A/B.
- Model is normalized to tile height (`heightRatio` 1.0 = same size as the
  128px sprite units), wrapped in an `_ew_facingSprite` group so the gameplay
  facing pass yaws it, with an invisible pick pillar for reliable clicks
  (skinned raycasts hit the bind pose). Materials rebuilt as Lambert +
  emissiveMap self-glow → hit flashes / AP-grey / night glow / cloak all work.
- `THREE.SkeletonUtils` (new index.html script tag) clones the rig per unit.
- HUD portraits: `RACE_PORTRAITS`/`getUnitPortraitUrl` (sprites.js) → hud.js
  `UnitSprite` prefers the 128×128 `portrait.png` (cover/center) everywhere
  (active-unit panel, turn-clock flanks, lists).
- Verified locally via `USE_ASSET_CACHE=1 LOCAL_ASSETS=sprites.js,three-renderer.js,hud.js`
  (asset_cache.js serves repo-local copies): SkinnedMesh replaces the sprite
  billboards in-scene, idle bones animate, walk move accepted, HUD portrait
  renders, zero page errors. NOTE for tests: `state.castAnimIds` & co are
  Sets, not arrays (`.add`, not `.push`).

## Menu flow to start a VS-CPU match (no auto-sim — drive the real UI)
0. (2026-09-03) The main menu's **Play** button now enters the D.O.O.R. HQ
   (a walkable 3D hub, `map.js _hqEnter`) instead of the play hub page; the
   harness bypasses it by calling `_goToVsCpu()` directly (below), and
   `?nohq` in the URL restores the classic hub for manual runs. Post-match
   "Main Menu" returns to the building when the match was launched from it.
1. `window._goToVsCpu()` → opens Mode Select (sets controllers {1:'local', 2:'ai'},
   parties auto-filled 4v4). Does NOT start a match.
2. Click the `.ms-mode-card` whose text matches the mode → then `.ms-btn-primary`
   (CONFIRM) → goes to Party Builder.
3. Click `.pb-btn-primary` ("SEAL YOUR FATE"). NOTE: two-stage — it LOCKS the team
   first, then STARTS on a second press (`doStart` only calls `startMatch()` once
   `state.teamLockedIn` is true). Harness clicks up to 2x, else forces
   `applyPartyBuild(false); state.teamLockedIn = true; startMatch()`.
4. After battle begins, re-assert `state.controllers = {1:'local', 2:'ai'}`.

## The live state + API (everything you need to play)
`window.GAME` exposes a live game object. `window.GAME.state` is the full state.
- Turn model = **blitz**: one unit acts at a time, id in `state._blitzActiveUnitId`.
  The engine auto-advances after each unit and **auto-plays AI (P2) units**; when a
  P1 (`controllers[1]==='local'`) unit is active it WAITS for input — that's our cue.
- Read state: `state.phase` ('setup'|'battle'), `state.winner` (1/2/0/null),
  `state.round`, `state.units` (each: id, player, name, cls, hp, maxHp, x, y, z, ap,
  mp, dead, spells[]), `state.matchKills` (TDM/FFA score — NOT `matchScores`, which
  stays 0 in TDM), `state.logEntries` / `state._fullLogEntries` (combat log).
- Act on the active unit (all on `GAME`):
  - `getMoveTiles(unit)` → [{x,y,z,cost}] reachable tiles (the orange highlight).
  - `doMove(unit,x,y,z)` → returns false / logs "Invalid move." if tile not in a
    freshly computed getMoveTiles.
  - `getAttackTiles(unit)` → [{x,y}] in basic-attack range. `unitAt(x,y,z)` → unit there.
  - `doAttack(unit,x,y,z)`.
  - Spells: set `state.selectedTool = spell.name` then `doSpell(unit,x,y,z)`.
    `getSpellRangeTiles(unit,spell)` = castable tiles; `canAffordSpell(unit,spell)`
    checks AP+tier; also require `unit.mp >= spell.cost`. Damage kinds: damage,
    ricochet, multiHit, aoe, barrage, lifeDrain, line, linePush, cross, aoePull,
    splitBeam, displacement, pull, dash, sky*, leapStrike. Heal kinds: heal/healAll/selfHeal.
- End a unit's turn: set `unit.ap = 0` then `window.endUnitIfDone(unit)`
  (engine then advances; AI units auto-play, next P1 unit waits).
- Useful globals: `window.maybeTriggerComputerTurn()`, `maybeAdvanceTurn()`,
  `getActiveMultiplayerMode()` (has `.id`, `.roundLimit`), `_goToVsCpu`,
  `applyPartyBuild`, `startMatch`.
- `setDevAutoSim(true)` / `toggleDevAutoSim()` = AI-vs-AI auto-play. Do NOT use for
  playtesting — the user wants Claude to actually play P1.

## Board / map selection (IMPORTANT — board size is a CHOICE, not forced)
The mode-select screen has **map cards** `.ms-map-card`, separate from the mode
cards. Each card's text is like `Outpost 8×8 PRESET 4 SPAWNS`. Click one to set the
board. Sizes: 4×4 (Apartment), **8×8** (Outpost/Suburb/Bunker), 10×10, 12×12 (the
default if you don't pick), 16×16. For fast, decisive 4v4 pick an **8×8 4-SPAWNS**
card. Flow: `_goToVsCpu()` → click `.ms-map-card` (8×8) → click `.ms-mode-card`
(mode) → CONFIRM → seal → start. (CONFIG.boardSize overrides do NOT work — must click.)

## Type chart / damage (job-independent)
Effectiveness = **spell type vs target's `unit.types[]`**, NOT class/job. Spell types:
human, divine, alien, unholy, anomaly, tech, earth (`spell.spellType`). The engine
exposes **`window.getTypeDamageMultiplier(source, target, spellType)`** → call it
directly to score moves. Multiplier = effectMult × stabMult: strong **×1.30**, neutral
×1.0, weak **×0.75**; STAB **×1.25** if `source.types` includes the spellType. So
super-effective is only +30% — **focus fire matters far more than type-chasing.**

## Arena mode mechanics (multi-objective, scores via a COMPOSITE) — REWORKED 2026-07-06
Instant wins: enemy tower destroyed, wipeout, all hourglasses carried, or **NEXUS
DOMINANCE — own all 3 nexus zones simultaneously** (checkWin, only on maps with ≥3
zones). Otherwise **composite score** at the round limit (15). Weights live in ONE
place now: **`window.ARENA_PTS`** (data.js, next to the NEXUS_ constants) — kill 15,
tower dmg 1/10HP **capped at 150 pts**, hourglass 35, nexus-control round 6. Nexus
control accrual **doubles in the last 5 rounds** ("⬡ NEXUS SURGE", tickMatchClock) —
the comeback lever. Tower poking can no longer outscore objective play.
- **Nexus zones — ARENA (since 2026-07-21): spawn zones ARE nexuses.** Every Arena
  map has exactly 3 zones: ONE placed nexus dead-center (`earth`) + `spawn1`/`spawn2`
  — the spawn zones themselves, registered as nexuses by `_initArenaSpawnNexuses`
  (map.js, called at the end of `autoGenerateSpawnZones`). Each side STARTS with its
  own spawn nexus captured (owner preset, progress ±threshold); stealing the enemy's
  means standing in their spawn eating the 35%-maxHP/round scorch while the bar flips.
  Spawn nexus entries carry `tiles: [{x,y}...]` (spawn zones are strips, not squares),
  `zoneSize: 1`, `zoneX/zoneY` = middle tile, `isSpawn: true`. Containment MUST go
  through `nexusZoneContains(nex,x,y)` (ui.js, tiles-aware; AI mirror `_aiNexContains`)
  — never raw zoneX/zoneSize rect math. Spawn walls recolor to the current nexus owner
  (three-renderer `rebuildSanctuaryWalls`); no gold nexus box is drawn over spawns.
  **Domination is unchanged** — diagonal line: `earth` dead-center, `nw` + `se` only on
  16×16+ maps. Keys are generic — NEVER hardcode earth/above/below; iterate
  `Object.keys(state.nexusPoints)`; display names in `window.NEXUS_LABELS`.
- **Capture = presence** (processNexusIncome, round end): only-your-team standing in
  a zone ticks progress +1 (2+ units: +2) toward you; standing in an enemy zone
  neutralizes it first. Both teams in zone = CONTESTED (frozen, no gold). Empty
  unclaimed zone decays 1/round toward 0. **`channelNexus(unit)` (1 AP)** still adds
  +1 tick — the active accelerant. Threshold ±6. Shared capture bookkeeping (banners,
  scoring, dominance threat/win, sudden-death win) = `_nexusCaptureBookkeeping` (ui.js).
- Scoreboard shows per-zone ownership pips (⬢/⬡) + a pulsing "P# NEEDS 1 NEXUS!"
  alert at 2-of-3. Capture banner + "⬡ NEXUS THREAT!" at 2/3.
- **Sudden death** (tied composite): next kill, hourglass pickup, or nexus capture wins.
- **Hourglasses restock ONCE at round 10** (was every 10th round — round 20 in sudden
  death used to re-fire the "⏳ materialized" toast).
- **AI**: arena now has first-class nexus goals in pickMoveGoal (`arena_nexus`, and
  `arena_nexus_deny` score-75 sprint when the enemy holds all-but-one) + a +25 arena
  channel bonus (+45 for the winning zone, +30 to break enemy 2/3) in scoreNexusChannel.
- **GOTCHA:** Arena `state.matchScores` stays 0-0 — the real result is the composite,
  logged at end as `P1: NNN pts — K kills (..), tower dmg (..), nexus rounds (..)`.

## Gravestones + revive (2026-07-06)
- Dead units leave tile props (three-renderer.js, built in rebuildDeployables, keyed
  `grave_<unitId>`, hashed into `_computeDeployableSerial` → auto appear/vanish on
  death/revive/respawn): **enemy dead = bone pile** (enamel.png-textured bones+skull),
  **your dead = rock.png headstone with flower.png/flower_2-4.png cross billboards**.
  Friend/enemy = relative to `getViewerPlayer()`. Kill-switch:
  `window.EW_DISABLE_GRAVESTONES = true`.
- **Loot**: ending a move on an ENEMY corpse auto-loots its items (finishMoveAt);
  ally corpses keep gear for revive (scan-loot still works on both).
- **Revive fixed**: `hasSpellTargetInRange` now checks range + `reviveLocked` (used to
  light up if ANY dead ally existed anywhere); `_getSpellValidTargets` now includes
  dead allies for revive-kind spells so fallen allies highlight as targets.

## Smart playtest agents (USE THESE — don't replay "hit closest enemy")
- `playtest_smart.js` — TDM on 8×8 with real tactics: **focus-fires the lowest-HP
  reachable enemy, SECURES KILLS, prioritizes enemy healers, type-aware via
  getTypeDamageMultiplier, White Mage revives/heals.** Result: 5–0 wipeout in 3 rounds.
- `playtest_arena.js` — Arena variant: same core + dedicates the closest unit to
  channel the Nexus + pressures the enemy tower. Result: composite **324–69**.
- `playtest_custom.js` — fills all 8 spell slots but plays the dumb base tactics
  (kept for comparison; it 0–0 stalemated). Lesson: **the dumb "weakest-in-range"
  loop spreads chip damage and never kills — always focus-fire + secure kills.**
- All build full 8-slot loadouts via `getEligibleSpellsForClass(cls)` (native ≈5) +
  a random secondary job + damage fillers, applied as a post-start `unit.spells`
  override (pre-seal `state.loadouts` mutation can wedge `startMatch` — don't).

## Environment gotchas (cost a lot of time once)
- **R2 throttling:** each chromium cold-start re-downloads ~35 scripts; after ~15+
  launches the page load slows to minutes. Minimize browser launches; do all probing
  in as few runs as possible. "Stuck at Game loaded" is usually just slow loading.
- **Heavy-DOM evaluates HANG:** `document.body.innerHTML`, `innerText`, and
  `querySelectorAll('*')` force reflow on the 3D board and never return. Use
  `textContent` on bounded selectors, or read JS globals, or one element's `outerHTML`.
- **Screenshots** time out on the software-WebGL renderer; use `timeout` +
  `animations:'disabled'` and treat failures as non-fatal.
- Render bugs seen mid-combat: `hpBar is not defined`, `Cannot read properties of
  null (reading 'accMs')` — animation/render path, worth chasing.
- **Chromium can't reach localhost:3000 in the remote-agent sandbox** (proxy
  autodetect eats it): launch with `--proxy-server=direct:// --proxy-bypass-list=*`
  (external R2/CDN still load — TLS interception is transparent; keep
  `ignoreHTTPSErrors:true`). Playwright's bundled browser may be absent; pass
  `executablePath` from `ls /opt/pw-browsers/` (e.g. `chromium-1194/chrome-linux/chrome`).
- **Testing LOCAL script edits** (game loads everything from R2): intercept in
  Playwright — `page.route('**/three-renderer.js*', r => r.fulfill({ contentType:
  'application/javascript', body: fs.readFileSync('three-renderer.js','utf8') }))`
  before `page.goto`. Works for any of the ~35 R2 scripts.
- **Top-level `const` globals (`ThreeRenderer`, `ThreeCamera`, `camera`, `CONFIG`)
  are NOT on `window`** — in `page.evaluate` use the bare identifier (guard with
  `typeof X !== 'undefined'`), not `window.X`.
- **Camera close-ups for screenshots:** `camera.x/y` are TILE coords of the focal
  point (sync() multiplies by tileSize). Set `x/y/zoom/tilt/yaw` AND their `_t*` +
  `_smooth*` twins, wait ~1s, then screenshot.

## Real-time unit rotation + facing-free follow-up (2026-07-05) — battle.js, three-renderer.js
- **Units now visibly rotate** instead of snapping: `_updateUnitFacing` in
  three-renderer.js rate-limits the slab/wedge yaw to `UNIT_TURN_RATE`
  (4π rad/s ≈ 180° in 0.25s, shortest arc, real-time — independent of game
  speed). New/rebuilt entries (spawn, attack-sprite swap) snap via
  `g._ew_facingYaw == null` so units never pirouette on spawn. The pivot
  always finishes inside the pre-attack camera hold, so strike anims start
  on a squared-up unit.
- **Action cam turn start faces with the unit**: `getTurnStartCamYaw(unit,
  fallback)` (battle.js, next to `getUnitFacing`) returns
  `atan2(-f.dx, -f.dy)` degrees when `state.cinematicActionCam` is on; all
  four activation pans (AI + REMOTE in `_continueBlitzWithUnit_impl`, auto +
  human branches in `selectUnit`) route their `_retYaw` through it. With the
  toggle off, behavior is unchanged (resting/pre-cine yaw).
- **Follow-up is now purely positional** (user request: facing must NOT
  matter). Ally on the exact mirror tile of a melee attack → always a free
  strike: trigger no longer requires the initial swing to land (`!evaded`
  removed — the target is still pinned), the flanker's strike can't be
  dodged, and the facing-arc damage mult is gone (flat `atk*0.4 + rand`).
  The flanker turns first, then leaps on an `actionMs(280)` beat.

## Buff/debuff rebalance — DEF/MDEF + ATK/INT axis split (2026-07-05) — data.js, battle.js, state.js, ui.js, ai.js, three-renderer.js
Spells predating the DEF/MDEF split were rebalanced so every stat axis has a
roughly equal buff/debuff roster (Pokemon/SMT-style). Key engine facts:
- **Stat stages now include `mdef`** (`STAT_STAGE_STEP = {atk:14, def:9, mdef:9,
  spd:3, int:12}`, cap ±5, 3-turn `statUp`/`statDown` carriers). Spells apply
  them via `statStageBoost: {mdef: -2}` etc. — works on kinds `buff`, `debuff`,
  `healAll` (whole team), `warCry` (aura).
- **Axis split**: status `armorDelta` + DEF stages soak PHYSICAL damage only;
  status `mdefDelta` + MDEF stages soak MAGIC only (`getEffectiveArmor`).
  `atkDelta` + ATK stages boost physical damage only; `intDelta` + INT stages
  boost magic damage only (`getEffectiveAttackBonus(unit, 'magic'|'physical')`,
  applied in `applyDamageToUnit` by damageType). Env/faction/streak bonuses and
  gear armor stay universal. `guarding` now carries both armorDelta+mdefDelta.
- **Repurposed spells (same ids, new behavior)**: `shieldBash`→**Phalanx**
  (Warrior team-wide +1 DEF, kind healAll heal:0), `radiantBolt`→**Veil of
  Light** (White Mage team-wide +1 MDEF), `taser`→**Neuralyzer** (Agent, -2 INT),
  `psychosis`→ pure -2 MDEF debuff (Psychic), `sonicCharge`→**Harmonize**
  (Harbinger ally +2 INT), `mark1`→**Suppressing Fire** (Agent/Sniper -2 ATK).
  New spells: `tinFoilHat` (Engineer ally +2 MDEF), `darkPact` (Black Mage self
  +2 INT). `lullaby` also applies new `drowsy` status (stageMod {int:-1});
  `fiveGTower` aura is now MDEF-only (-8, magic branch of getEffectiveArmor).
- **healAll with heal:0** logs "bolstering N allies"; AI scores team stat buffs
  in ai.js healAll branch (skips recast while caster has statUp). Nameplates
  (three-renderer.js) now show INT±/MDEF± badges next to ATK/DEF/MOV.
- Verified in-browser via LOCAL_ASSETS harness: stage deltas hit the right axis
  only (+18 magic / 0 phys etc.), Phalanx bolsters whole team, Psychosis lands
  -2 MDEF through the real doSpell path, no page errors during AI soak.
- NOTE: spell `cost` fields are auto-normalized at load (a balance pass over
  SPELL_LIBRARY recomputes MP costs from a power formula ~data.js:7065), so the
  authored `cost:` is a suggestion, not the live number.

## Online-experience pass (2026-07-03) — online.js, battle.js, ui.js, index.html, server.js
Four upgrades verified end-to-end with a two-browser probe (29/29) + a two-socket
server test (21/21). Client files → R2: **online.js, battle.js, ui.js**;
**index.html + server.js are served by the Node server** → redeploy those there.
- **Reconnect banner (non-blocking):** `_showReconnectOverlay` in online.js is now a
  top-center pill (pointer-events:none) instead of the old full-screen blackout —
  the board stays visible during the 90s window. Showing it calls
  `window._pauseShotClock()`, hiding calls `_resumeShotClock()` (battle.js —
  resume shifts `startedAt` by the paused span). Exposed:
  `window._ewHideReconnectBanner`.
- **Shot clock actually works now (online-only):** `_shotClockExpired` compared
  `ctrl !== CTRL.HUMAN` but CTRL has no HUMAN key → it NEVER fired. Now gated
  `ctrl === CTRL.LOCAL && isOnlineMatch()` (single-player unaffected), and expiry
  routes through `triggerEndTurn()` so a guest EMITS the end-turn instead of
  desyncing its local copy. New self-contained countdown pill
  (`_renderShotClockPill`, battle.js, `#shotClockPill`) appears under the top bar
  when ≤15s remain, red ≤5s, ⏸ while paused. `state.shotClock.pausedAt` is the
  pause flag; the 1s `_matchClockInterval` tick drives everything.
- **Guest latency-hiding feedback:** `_guestActionFeedback(kind, unit, x, y)`
  (online.js) fires instant LOCAL cosmetics on every guest emit — attack/combo:
  `triggerAttackAnim` + basicAttack sfx; spell: `triggerCastAnim` + spellDamage
  (or buff for support kinds); move/jump: moveStep sfx + a team-tinted
  `ThreeRenderer.showGhostUnit(..., {tag:'netPending'})` hologram at the
  destination (cleared in `_applyRemoteState` when the authoritative sync lands);
  item: itemThrow. Wired into all guest engine-wrapper emits AND the clickTile
  confirm/move branches (move ghost only for tiles `getMoveTiles` accepts).
  Damage numbers still arrive only with the host relay — feedback ≠ prediction.
  GOTCHA: `window.GAME.doAttack` etc. are STALE pre-wrap snapshots; the real UI
  (and any probe) must call the bare globals (`window.doAttack`) to hit the
  online wrappers.
- **Post-match Main Menu:** new `#mainMenuBtn` on the result overlay (index.html
  + `_restoreResultOverlayButtons` in battle.js), wired late-bound in ui.js →
  `backToMainMenu()` (battle.js): backToPartyBuilder-style cleanup, then
  `transitionTo(GS.MAIN_MENU)` + `_showTitlePage('mainMenuPage')`. online.js
  wraps it: socket.disconnect + NET/controller reset + sessionStorage rejoin
  cleanup, so ONLINE_RULES.active goes false before the menu rebuilds. The
  server closes the room as a **post-match departure** (`postMatch:true` on
  player-disconnected) and the remaining client keeps its result screen (no
  forced reload); a late match-forfeit is ignored when `state.winner` is set.
- **server.js relay hardening + replays** (deploy server-side, no R2):
  direction enforcement (game-action must come from the room's GUEST socket,
  state-sync from the HOST — spoofed side dropped + `[GUARD]` logged);
  turn-ownership gating (server tracks `activePlayer` from host syncs; mutating
  guest actions — clickTile/engine/triggerEndTurn/useRosterItem/recall — are
  dropped while it isn't P2's turn; selectUnit/setTool/forfeit always pass);
  per-socket token-bucket rate limits (game-action 12/s burst 30, state-sync
  30/60, relay 60/120); JSONL replay per started match in `./replays/`
  (header + party-configs + full guest action stream + battle-start baseline
  snapshot + 60s periodic + final state + end record; ~20k-event cap). Rematch
  (winner→null sync) re-arms forfeit + `_resultProcessed` (fixes rematch ELO
  never processing) and starts a new replay segment. Scratchpad probes:
  `server_test.js` (socket.io-client) + `probe_online_ux.js` (2-browser).

## 3D unit sprites — extruded slab shells (2026-07-02, three-renderer.js)
Unit billboards are now REAL 3D and lit. `_buildUnitEntry` keeps the flat plane as
the FRONT cap (material switched MeshBasic→MeshLambert so sun/hemi/point lights
shade units) and `_attachSpriteShell` parents a generated shell to it: back cap at
z=−depth + side walls traced from the sprite's alpha silhouette (merged per straight
run, UVs sample the boundary pixel → rim carries edge colours). Depth =
`UNIT_SPRITE_DEPTH_PX` (8 native px since the 2026-07-02 facing update — was 10,
briefly 5; const at top; 0 reverts to flat). Geometry
cached per URL in `_spriteShellGeoCache`; built async via canvas `getImageData`
(tainted canvas → silently stays flat). The shell SHARES the plane's material, so
hit flashes / AP grey / cloak opacity / texture swaps all apply for free; it's
`_ew_shadowFlagged` (no cast/receive — the sun-facing shadow proxy still does unit
shadows, and receiving would self-shadow). Sheet anims (`_maybeStartSpriteAnim`)
hide the shell (idle-baked silhouette would clip extended limbs) and restore it in
`_endSpriteAnim`. Verified in-game: 8/8 units shelled (~400–2k tris), no console
errors; edge-on debug (kill `_ew_billboard`, yaw the sprite) shows the slab rim.

## Terrain × spell reactions (2026-06-30) — natural map interactions
New system in `battle.js`, all keyed off the **terrain a spell strikes** (NOT a full
elemental type chart). A spell's "element" is detected by a lightweight name/id
keyword classifier — `classifySpellElement(spell)` → `'lightning'|'fire'|'cold'|null`
(keyword tables `_ELEMENT_KEYWORDS` at the top of the block, ~battle.js:1600). A spell
can also set `element:'lightning'|'fire'|'cold'` to opt in explicitly. The `\b…`
word-boundary regex avoids false positives (e.g. *Sacrifice*/*Justice* don't read as
ice; *Sunburn* doesn't read as fire). Four reactions:
- **⚡ Lightning + water → conduction** (`_reactLightningWater`): flood-fills the
  connected `water`/`deep_water` body from the struck tile (cap 80) and deals a
  conduction tick (~50% of `spell.dmg`, min 40) to EVERY unit standing in it —
  friend or foe — except the caster and the already-hit origin-tile unit. Airborne
  units are spared. This is the "AOE for the whole body of water" the design asked for.
- **❄️ Frost + water → flash-freeze** (`_reactColdWater`): converts the connected
  water body to `ice` terrain (slippery; clears `drowning`; stops conducting
  lightning — natural counterplay) and `stun`s (1 turn) units caught in it.
- **🔥 Fire + forest → wildfire** (`_reactFireForest`): flood-fills connected forest
  (`tree`/`forest` terrain or `tree*` objects, cap 40), burns it down to `scorched`
  terrain (removes tree cover → changes LOS/pathing, so it calls `_invalidateBoardGrid`),
  and applies `burn` (2) to units in the blaze.
- **🔥💧 Fire + ice → melt** (`_reactFireIce`): a fire spell on `ice` thaws the
  connected ice sheet back to shallow `water` (cap 80) — the natural reverse of the
  frost freeze, and it re-arms the pool for lightning conduction. Completes the cycle:
  frost(water→ice) → fire(ice→water) → lightning(conduct water).
- **🌋 Knockback into hazards** (`_applyKnockbackHazard`, element-agnostic): when a
  push/pull/grab/fling lands a unit on `lava` (→ `lava_burn` + 60 sizzle) or
  `deep_water` (→ `drowning` + 36), the hazard bites IMMEDIATELY instead of waiting
  for end of round. Flyers / lava- or water-adapted units are immune.

Wiring: the damage reactions fire from the shared damage resolvers — `_applyDamageSpellHit`
(single + chain), `_applyAoeDamage` (aoe/cross/aoePull), `_applyLineDamage` (line/linePush),
`_applyMultiHitDamage` — each calls `triggerTerrainSpellReaction(unit, spell, tiles)` with
the tiles it struck (deduped per connected body). The knockback hazard is called at the
displacement sites (`_applyKnockbackHazard(target)`) right after the logical move — NOT in
`animateDisplacement`, which early-returns when visuals are skipped (AI/auto-sim) and would
miss the gameplay effect. **All edits are in `battle.js` only** (no data.js/terrain changes
needed — `ice`/`scorched` terrain, `burn`/`stun`/`lava_burn`/`drowning` statuses already
exist). To live, `battle.js` must be re-uploaded to the R2 bucket. To add more lightning/
fire/cold spells, no code change is needed — name them with a matching keyword, or set
`element:`.

## Buildings 2.0 — visibility fix, HP/siege, Enter-Building lift (2026-07-02)
Touches `map.js`, `battle.js`, `state.js`, `three-renderer.js`, `hud.js`, `data.js`,
`ai.js` (all must go to R2 together).

**Fog visibility fix** (the "building invisible while I stand in front of it" bug):
a 2×2 building renders as ONE prism keyed to its NW anchor tile, and vision to that
tile was blocked by the building's own body → whole prism hidden from most angles.
Fixes: (a) `map.js` LOS (`_isRayBlocked3D` + 2D fallback) — a building never occludes
*itself*: body-blocks belonging to the same footprint as the ray's target tile are
skipped (`buildingAnchorAt`/`sameBuildingTile`/`buildingFootprintTiles` helpers near
`getObjectRule`); (b) `three-renderer.js` — prisms are tagged `_ew_isBuilding` and
shown when ANY footprint tile or a tile in the 1-ring around it is visible
(`_bldgVisibleInFog`), with their own fade records (`_updateBuildingFogReveal`)
decoupled from the anchor tile's fade. Footprint `_fp` shadow-stamping now also runs
for custom-editor maps (`_stampBuildingFootprints`).

**Structure HP (like siege turrets, in HITS)**: every roofWalkable 2×2 building gets
`state.buildings` record `{id:'bldg_x_y', x, y, key, hp:6, maxHp:6}` (lazy
`ensureBuildingsInit()`; map.js nulls `state.buildings` on board build). Basic attack
= 1 hit (also listed in `_getAttackValidTargets` kind:'building' + tile-menu "Attack
Building" + lights the Attack button via `getActionPanelCache`), single-target spell
= 1, AOE spell = 2 (deduped per cast), meteor/nuke-class = instant demolish
(`demolishesBuildings:true` on meteor/nuke/SHARED_NUKE in data.js, plus heuristic
`terrainDeform && dmg>=150`; delayed nukes handled in state.js
`_detonateDelayedSpell`). Collapse (`destroyBuilding`): all 4 object cells cleared,
terrain → random `rubble_1..4`, `ruins` object on the anchor; roof units fall
(`max(12, drop*8)` ignoreArmor), a unit INSIDE takes 12+36 crush; prism darkens as hp
drops (rebuildObjects tint). Constants at top of battle.js: `BUILDING_MAX_HITS=6`,
`BUILDING_COLLAPSE_MIN_DMG=12`, `BUILDING_CRUSH_BONUS_DMG=36`.

**Roofs are lift-only now**: the old "anyone can step/jump onto a 2-high roof"
bypass is removed from `getMoveTiles`, the path executor, and `getJumpTiles`
(ai.js pathing mirrored). Rising onto a roofWalkable roof is only possible when the
rise ≤ `MAX_CLIMB_HEIGHT` (1) — i.e. from equal-height terrain. Otherwise use
**🛗 Enter Building**: offered in the More menu and the building tile's action menu
when a ground unit stands adjacent (Chebyshev 1) to a living building with an empty
lift (capacity 1). Entering costs the rest of the turn; while inside the unit is
hidden + untargetable (`unitAt`/`unitAt3D`/`unitsAtColumn` skip
`_insideBuildingId`, renderer hides sprite+plate) but takes the crush if the
building is destroyed. At its next turn start (`_continueBlitzWithUnit_impl` →
`processBuildingEmerge`) it emerges on a free roof tile and acts normally; if the
roof is packed it waits inside (turn skipped). Flyers still land on roofs from the air.

**GAME API**: `getBuildingAt(x,y)`, `buildingDisplayName(b)`, `damageBuildingAt(x,y,
hits,unit)`, `destroyBuilding(b,unit)`, `getEnterableBuilding(unit)` →
`{building, doorTile}`, `doEnterBuilding(unit)`, `ensureBuildingsInit()`. Verified
20/20 scripted checks on Compound (VS-CPU, local-file route interception): fog
anchor/footprint visibility, no walk/jump onto roofs, enter→hidden→emerge-on-roof,
5 hits →1hp → 6th collapses → rubble + ruins, roof fall 24 vs inside crush 48,
meteor/nuke demolish; AI auto-sim advanced rounds with 0 page errors.

## Move-highlight UX rework: colors, AP accuracy, hover previews (2026-07-04) — battle.js, ui.js, three-renderer.js
User asks: simpler/intuitive move colors (kill the striped orange "exposed"
border), accurate AP pips (2-dot tiles showed with only 1 AP after a spell;
some 1-AP jump/move tiles refused the click), enemy range on hover instead,
and a hover path-arrow + destination hologram. **All 3 files → R2 together.**
- **Color system now (three-renderer HL_COLORS + _getSharedHlMat):** blue
  `0x4da6ff` = walkable (pips = AP: 1 or 2; plain 2-AP tiles recede at 0.34
  opacity vs 0.5), teal = jump/takeoff, gold ' strike', crimson ' hazard',
  green ' benefit'. The ' slow' (steel) tint and the whole hatched ' exposed'
  shader path (uExposed uniform + stripe GLSL) were REMOVED — ui.js no longer
  computes the enemy threat field per move tile.
- **AP-accuracy bugs (the real causes):** (1) ring-2 "2-pip" highlighting and
  the 2-AP walk+walk executor were gated ONLY on movesThisTurn — never on
  having 2 AP — and `spendAP` clamps at 0, so with 1 AP the game showed AND
  executed double moves. Gated now in ui.js `_canMove2`, ui.js WASD
  `_initWasdState`, battle.js clickTile (`ap >= AP_COST_ACTION*2`). (2) In
  clickTile move-mode the 2-AP walk+walk search ran BEFORE the standalone
  1-AP jump check, so a 1-pip jump tile could be consumed as a 2-AP double
  walk; and the jump branch passed the raw clicked z to doJump, whose exact-z
  legality check rejects a different surface of the same column ("Invalid
  jump target"). Jump now resolves before the 2-AP fallback with z picked
  from getJumpTiles (nearest to clicked z). (3) STUCK-INPUT TRAP: doMove /
  doJump returning false did NOT reset `state._actionExecuting` on the early
  clickTile returns → one failed click silently locked ALL input (no
  watchdog on that path). Move-mode returns are wrapped in `_execMove` now.
  The 2-AP intermediate scan also skips `_jump/_takeoff` legs (matches the
  ring-2 highlight, which always did).
- **Unit attack range on hover (battle.js `updateEnemyRangePreview`):**
  reworked 2026-07-19 (the 07-11 full threat-range version was removed as
  noise). Hovering ANY living unit paints an 'enemyRange' overlay of its
  getAttackTiles (real LOS + elevation) from where it stands — red 0.5 for
  enemies, blue for the viewer's own units. SUPPRESSED whenever a targeting
  mode is armed (`state.actionMode` truthy, or actionMenuView attackTargets/
  spellTargets) so it never blends into the red damage/target highlights.
  Click-pinning no longer paints — hover only. Driven by
  `_syncEnemyRangePreview` in three-renderer's renderFrame — a per-frame
  SIGNATURE check (hovered id + pinned id + actionMode + actionMenuView +
  target x,y,z,hp), so arming/leaving a mode mid-hover clears/restores it;
  it also drops a stale move-hover arrow if actionMode changed under it.
  Fog: preview refuses enemies outside computeVisibleTiles(viewer) (screen-
  true `_isTileVisibleToViewer` + `isUnitConcealedFrom`) — probes must set
  `state.fogOfWar=false` (or pick a visible enemy) before asserting.
  Viewer-local UI on both host and guest; nothing relayed.
- **Move/Jump hover preview (battle.js `_updateMoveHoverPreview`):** wired in
  updateHoveredTarget (move/jump modes return early with a preview instead of
  confirm-target logic). Reachable tile → `drawPathArrow3D` through the REAL
  `findMovePath` waypoints (gold walk / teal jump legs) + `showGhostUnit`
  caster hologram + 'moveHoverDest' tile mark; standalone jump tile → arced
  teal `drawArrow3D`; 2-AP tile → combined path1+path2 arrow through the
  cheapest intermediate (mirrors the executor). Dedups on
  `state._moveHoverKey`; cleared in clearHoveredTarget, setActionMode,
  and the renderFrame sync above.
- **Verified** via scratchpad `verify_move_ux.js` (LOCAL_ASSETS=battle.js,
  ui.js,three-renderer.js): 17/17 — ring2 hidden at 1 AP / shown at 3 AP, no
  exposed/slow tokens, 2-AP click refused at 1 AP without sticking input,
  jump-only click lands as a 1-AP jump (movesThisTurn untouched), hover
  preview draws + clears (incl. stale-mode leak guard), enemy range paints on
  API call AND on real synthesized mousemove, 0 page/shader errors. Probe
  gotchas: page has FIVE canvases — dispatch synthetic mousemove to all of
  them; the blitz/AI heartbeat resets `state.actionMode` between separate
  page.evaluate calls, so assert selection+mode INSIDE the same evaluate.

## 3D collision + airborne targeting fixes (2026-07-03) — battle.js, hud.js, ai.js, three-renderer.js, three-camera.js
User bugs: (1) units ending up on the SAME tile + SAME elevation; (2) targeting an
airborne unit always hit the unit standing beneath it. Root causes + fixes (all 5
files must go to R2 together):
- **Air targeting, the big one:** `_resolveOffensiveTarget` (battle.js ~1470) — the
  shared resolver for ALL offensive spells — ignored its `z` arg and used
  `unitAt(x,y)`, whose column fallback PREFERS THE GROUND UNIT (map.js ~2117). Now
  exact-z first: `unitAt(x,y,z) || unitAt(x,y)`. (Basic attack already honored z;
  every other single-target kind already used the `||` pattern — this one was missed.)
- **Target submenu:** `selectTargetFromMenu(x,y)` executed with the STALE
  `state._clickedZ` of the last board click → picking a flyer's row hit the ground
  unit. Now takes an optional `z` (hud.js rows pass `t.unit.z`), stores it in
  `pendingTarget.z`, and passes it to doAttack/doSpell. Missing z acts as a wildcard
  in the confirm-compare so the hover→row-click flow still confirms in one click.
- **Pixel-accurate picking:** unit sprite quads are mostly transparent padding and
  raycast as solid rectangles, so one unit's invisible corner could eat a click
  aimed at the unit above/behind. `screenToUnit` (three-camera.js) now skips hits
  whose sampled texel is transparent via `_ew_alphaPickTest` closures attached in
  three-renderer (`_makeAlphaPickTest`, per-URL ImageData cache `_spritePickAlphaCache`;
  tainted canvas or sheet-anim map swap → falls back to solid quad). Attached to the
  sprite plane, the x-ray silhouette, and the shell (walls sample opaque texels).
- **Stacking:** `getMoveTiles` airborne branch had `_blocked = _isAirborne ? false :
  !!_occupant` — a FRIENDLY flyer at the destination's exact z didn't block, so two
  same-team flyers at equal clearance could stack. Now any occupant at the exact z
  blocks (pass-through unchanged). The inline two-step move in `clickTile`
  (~battle.js 17890) committed `actingUnit.x/y/z = destZ` with NO final occupancy
  check (ring-2 tile match is z-agnostic, airborne destZ re-derived) — now guarded.
- **`enforceUnitSeparation(context)`** (battle.js, next to resolveDescentCollision):
  defense-in-depth sweep run in `endUnitIfDone` + at round start. Any exact x,y,z
  overlap: airborne mover climbs to the next free altitude in the column, otherwise
  `pushUnitToNearestOpen`; keeps the active blitz unit in place; logs
  `[enforceUnitSeparation] unstacked …` to console (trace remaining sources there)
  + a "jostled" combat-log line. 90s auto-sim soak: 0 sweep events, 0 stacks, 0 errors.
- Also: ai.js passes `action.target.z` to doAttack/doSpell (AI can hit flyers over
  stacks) and warp-stone now sets `unit.z`; renderer hover panel prefers the sprite
  under the cursor over the tile lookup (which showed the ground unit's panel).
- **Verified** via scratchpad `probe_fixes.js` (LOCAL_ASSETS route interception):
  9/9 — doAttack@z / doSpell@z / menu-row@z hit ONLY the flyer stacked over a ground
  enemy (stale `_clickedZ` set on purpose), getMoveTiles offers 0 occupied-z tiles for
  a flyer beside another flyer at equal clearance, forced overlap unstacked, and a
  real `page.mouse.click` on the flyer's projected sprite resolved `_clickedUnitId`
  and the quick-menu target to the FLYER. Probe gotcha: doAttack/doSpell return a
  DELAY and land damage on a timer — assert HP after ~2.5s, never synchronously.

## Items/trade/combo were still z-blind (2026-07-14) — battle.js, online.js, hud.js, ui.js, ai.js
User bug: a flyer hovering over an ally used a potion "on itself" and it healed the
ally underneath. Same root cause as the 2026-07-03 spell fixes (`unitAt(x,y)` column
fallback prefers the GROUND unit) — the sweep just never covered the non-spell actions:
- `doItem(unit,x,y,→z)`, `doTrade(→z)`, `doComboAttack(→targetZ)` now resolve
  `unitAt(x,y,z) || unitAt(x,y)`. Fixes potions/banes, trade partner, combo target
  landing on the wrong unit of a stack.
- Team gates `_itemTargetTeamOk`/`_spellTargetTeamOk` take z too (click path passes
  `state._clickedZ`, hover path `state._hoverZ`) — before, hover/click over the
  column gated on the ground unit's team, blocking or mis-arming confirms.
- `clickTile` confirm: `pendingTarget` now stores `z` and the sameTarget compare
  includes it (null z = wildcard, same convention as selectTargetFromMenu) — two
  clicks on different FLOORS of one column no longer read as click-then-confirm.
- Combo partner pick in clickTile reuses the outer sprite-aware `clickedUnit`
  instead of a shadowing `unitAt(x,y)` (flying partner resolved to ground unit).
- Online parity: doItem/doComboAttack wrappers + relay dispatcher pass z through.
- Callers updated: hud quick-menu (`tz`, `t.u.z`), ui scanner self-use (`unit.z`),
  ai item/item_targeted/combo (`unit.z` / `action.target.z` / `ct.z`).

## Quick-action menu now offers target-focused UTILITY moves (2026-07-03, hud.js)
`_computeEnemyActions` (hud.js ~2340) used to whitelist only damage/debuff kinds
(`offensiveKinds`), so poison seeds, terrain walls/floods, summoned weather,
swaps, artillery marks etc. never appeared when clicking an enemy. Now INVERTED:
everything is offered except a `nonEnemyTargetKinds` exclusion set (ally/self
support kinds incl. utility-typed healers like `seedHeal`; caster repositioning
`teleport`/`escape`; global `trickRoom`; placements that reject occupied tiles:
`warpRune`, `buildBridge`, `plantTree`, `deployObject/Pair/Turret`, `remoteView`).
Extra gates: `requiresFlight` spells skipped for grounded casters; seed kinds
skipped when the target stands on mountain/lava (engine rejects the plant).
Utility casts flow through the SAME range + `findSpellApproachTile`
move-then-cast logic and are cast AT the enemy's tile (engine accepts e.g.
`seedPoison`/`terrainCreate` on occupied tiles — verified via doSpell).
Sort: available first → expected damage desc → NEW `_actionSortClass` tiebreak
(damage 0 / debuff 1 / utility 2) → attack/spell/item order, so damaging moves
stay on top and pure-utility rows sit below. hud.js is on R2 → re-upload.
Verified via Playwright probe (LOCAL_ASSETS=hud.js): menu listed Poison Seed /
terrainCreate / swap / delayed-artillery rows (with working move-then-cast
tiles), excluded heal/teleport/turret, and kept damage rows on top.

## Action-plan arrow / hologram system (2026-07-01 overhaul)
This preview shows up in THREE places, all now upgraded to the same look
(curved arrows + team-tinted holograms + target displacement holograms):
1. **Quick-action menu** (hover an enemy, no spell selected) — `hud.js
   _showMoveArrowPreview` (~2568).
2. **Main spell menu, in range** (select a spell, hover a reachable tile) —
   `ui.js updateIntentPreview` → `_renderDisplacementArrows` (~7881): intent
   badges PLUS arced displacement arrows + a hologram of every unit at the tile
   it will be pushed/pulled/dashed/teleported/swapped to.
3. **Main spell menu, out of range** (select a spell, hover a far enemy →
   move-then-cast) — `battle.js _drawSpellApproachPreview` (~10769).
All three drive shared THREE primitives in `three-renderer.js`. **All four files
are on R2 → re-upload `three-renderer.js`, `hud.js`, `ui.js`, `battle.js`.**
- **`three-renderer.js` arrow builder** — `drawArrow3D(...,opts)` and the new
  **`drawPathArrow3D(waypoints, color, opts)`** both funnel through
  `_buildArrowFromPoints(pts, color, opts)`: a glowing **TubeGeometry** shaft
  that follows an arbitrary 3D curve (CatmullRom for 3+ pts, Line for 2), a
  cone head aimed along the curve's final tangent, an additive glow tube+halo,
  and 2–6 **flow dots** that stream toward the target (animated in
  `_updateActionPlanPulse`, `_arrowFlowDots`). `opts.arc>0` lobs the arrow
  through the air (curved trajectory); `drawPathArrow3D` hugs the ground and
  **bends smoothly through every walk waypoint** as one continuous arrow.
  `drawArrow3D` keeps its old 8-arg signature (opts is the 9th) so the ui.js /
  battle.js callers are unaffected — they just render nicer now.
- **Holographic ghosts** — `showGhostUnit(unit,x,y,surfY,opts)` now takes
  `{tag,color,opacity}`, tints the sprite toward the team colour (additive,
  blended to white so it stays legible), stands it on a pulsing footprint
  **ring**, and supports **multiple simultaneous ghosts** keyed by `tag`
  (`_ghostGroups[]`). `clearGhostUnit(tag)` clears one; `clearGhostUnit()`
  clears all. Billboarding + pulse iterate the list.
- **What the spell will DO** — a shove predictor replays the engine's
  displacement loop (push = away from the cast tile by `displaceDistance`/
  `pushDistance`; pull = toward it by `pullDistance`; stops at edge/obstacle/
  occupied) and drops a **second hologram of the ENEMY at its projected landing
  tile** (magenta push / cyan pull) with a bent arrow tracing the knockback — so
  the player sees the actual outcome, not just the aim point. Lives as
  `_predictTargetShove` (hud.js), `_predictSpellApproachShove` +
  `_drawSpellApproachShove` (battle.js), and inline in `_renderDisplacementArrows`
  (ui.js, which already computed shove tiles — now adds `_showDisplaceGhost` +
  arcs). Overlays: `actionPlanShove` / `spellApproachShove` (ui.js reuses the
  intent-preview clear, which now also calls `clearGhostUnit()`).
- Colours: walk route gold (jump-approach teal), strike arrow = attack red /
  spell type colour (`_actionPlanArrowColor`), caster ghost = team colour,
  shove ghost/arrow = magenta(push)/cyan(pull).

## Sniper rework — Headshot delayed laser mark + move nerf (2026-07-01)
Headshot was too strong as an instant 180 armour-piercing nuke. It is now a
**delayed, vision-gated shot** instead of firing immediately:
- Cast paints the enemy — see `_castLaserMark()` in battle.js. No damage lands
  on cast. **2026-07-02: the LZR status badge was REPLACED by an actual red
  laser BEAM** drawn caster→target (`_updateLaserSightBeams` in
  three-renderer.js, called every frame from the render loop): additive red
  cylinder + glow tube + pulsing dot at the target's chest; endpoints track
  both units' live mesh positions (walk tweens / flying bob included). The beam
  uses the SAME `_isUnitVisibleToViewer(mark, sourcePlayer)` gate as the shot —
  lose sight and the beam disappears (returns if sight is regained before EOR);
  it also hides when either endpoint is fog-concealed from the LOCAL viewer
  (checks `unitEntries.get(id).group.visible`). `applyStatusEffects('lasered')`
  is no longer called (status def kept in data.js; the `clearStatus` in
  `_detonateDelayedSpell` stays as harmless cleanup). The red single-tile board
  overlay that follows the unit is unchanged. Beams are cleaned up in
  `dispose()` + `resetForNewMatch()`.
- A pending shot is queued in `state._delayedSpells` with `markedUnitId`,
  `requireVision:true`, `roundsLeft:1`. It resolves at END OF ROUND via
  `_detonateDelayedSpell()` in state.js (the unit-tracking branch at the top).
- The 180 dmg only lands if the caster's team STILL sees the target at detonation
  (`_isUnitVisibleToViewer(mark, sourcePlayer)`, battle.js — awareness-range +
  wards, minus smoke/concealment). Break LOS / move out of awr and the shot is
  wasted (logs "slipped out of sight"). `selfStun` was removed (the delay is the
  drawback now). Data: `headshot` gains `delayedMark/markDelayRounds/requireVision`.
- Precision Shot is unchanged (still the instant one).
- Sniper MOVE nerfed: `JOB_MODIFIERS.Sniper.move` 0 → **-1** (most sniper races go
  2 → 1 move) so they must commit to a firing position.
- New status id `lasered` is registered in `_STATUS_EFFECT_IDS` (state.js) and
  `STATUS_DEFS` (data.js, `kind:'marker'` so it is NOT resistable), red badge colour
  in three-renderer `_SB_COLORS`. Board overlays (ui.js ×2, three-renderer) resolve
  `markedUnitId` → live unit tile so the dot tracks the target.
- NOTE: files load from R2, so this can only be tested after the user uploads the
  edited files. Smoke-tested locally 2026-07-02 via LOCAL_ASSETS (probe: cast →
  `_delayedSpells` queued, no `lasered` status, beam mesh in scene at the exact
  caster↔target midpoint, beam removed when `_isUnitVisibleToViewer` → false and
  restored when it returns).

## Tree chopping is now TARGETABLE like any attack (2026-07-02)
"Can't cut down trees — Attack greyed out, no chop option on click" was because
the chop EXECUTION existed (doAttack's 🪓 branch → `_fellTreeAt`) but no
TARGETING surface ever offered a tree. Fixed in four places (all must be
uploaded together: battle.js, state.js, hud.js):
- `_getAttackValidTargets` (battle.js) now appends in-range, LOS-clear,
  unoccupied tree tiles (`_tileHasTree`) as `kind:'tree'` targets — this drives
  the attack-target submenu, click validation in attack mode, AND
  move-then-attack (`findAttackApproachTile`/`attackHasReachableTarget` reuse
  it, so clicking a far tree walks you into range and chops). Trees sort AFTER
  real targets so auto-target still prefers enemies.
- `getActionPanelCache` (state.js) scans the range diamond for choppable trees
  so the Attack button lights up; cache key includes `state._treeTick`, bumped
  in `_fellTreeAt` + Wildwood planting (battle.js) alongside
  `invalidateActionPanelCache()`.
- hud.js: attack-target rows label trees "🪓 Chop Tree"; the tile quick-action
  menu (`_computeTileActions`) gets an `attack:tree` "Chop Tree" entry when the
  clicked tile has a tree and no unit on it.
- Verified locally via probe: tree listed in targets, hasAttack=true, Chop Tree
  quick action available, doAttack fells it ("🪓 … chops down a tree", object
  cleared, +1 lumber).

## Known findings (from playtests)
- **Mouse-hover / highlighted-tile mismatch (FIXED in three-renderer.js):** the
  hover pick (`_onMouseMove` → `_editorResolveTile` raycast) only ran on real
  `mousemove` events, but the engine moves the camera on its own constantly
  (blitz activation pans, attack cinematics, end-of-round overview + restore,
  wheel zoom). With a stationary mouse the world slides under the cursor and the
  hover highlight / pendingTarget stayed where the ray hit BEFORE the pan —
  measured 268px away from the cursor after one 3-tile pan. Fix: `_onMouseMove`
  stores the last client coords; `renderFrame` calls
  `_refreshHoverOnCameraMove(cam)` which re-runs `_resolveHoverAt(...)` whenever
  the camera's world/projection matrix changes (signature compare, no-op when
  the pose is stable). Verified with a probe (scratchpad `probe_verify.js`
  pattern): after 4 engine-style pans/zooms, hover tile == fresh pick every time,
  and clears when the cursor ends over void. Probe technique: intercept
  `three-renderer.js` via `page.route`, add a `__probe` object to the module
  return exposing `_editorResolveTile`/hoverMesh tile/canvas rect.
- **Terrain occlusion picks are correct but surprising:** with 1-height = 1 full
  tile elevation, tall columns hide many tiles behind them; the ray rightly picks
  the front (visible) column. ~half the 8×8 hilly board can be unpickable from a
  low camera tilt — not a bug, but explains "I can't click that tile" reports.
- **Stale highlights (the "won't move to the orange tile" / "terrain blocks the
  spell" bugs):** highlight (`getMoveTiles`/`getSpellRangeTiles`) and execution
  (`doMove`/`doSpell` via `isRangeBlockedByTerrain`) use the SAME logic with the
  SAME caster Z, so fresh recompute never disagrees (harness logged 0 disagreements
  over a full match). The real cause is the highlight not being recomputed/cleared
  after state changes (ally moves into LOS, AP/moves spent, terrain deform, fog).
  Repro idea: select unit → capture highlight → change state → click stale tile.
- **Lethality is fine WITH focus fire (earlier "no kills" was bad play):** units have
  ~750–1050 HP; a focused target dies in 2–3 hits (Meteor/Dead Eye hit 250–550). The
  0-kill stalemate came from the dumb harness SPREADING damage. Concentrate fire +
  secure kills and TDM ends in a 3-round wipeout. End-of-round regen (~5%) + 1-round
  respawns only matter if you fail to focus.
- **Homing storms (tornado, hurricane, thunderstorm, blizzard, sandstorm):** these are
  now single-tile vortices that, at END OF ROUND (just before end-of-round healing, via
  `processHomingWeather` in `state.js`), CHASE the nearest unit, moving up to
  `homingSpeed` tiles (tornado 3, others 2) toward it. Damage only lands on units the
  vortex **physically touches** — i.e. units standing on a tile it lands on or sweeps
  through that round. Stay farther than its move range and you're safe; let it catch you
  and you're hit. Tornado & hurricane also displace (blow back) anyone they catch.
  Blizzard freezes every tile it sweeps. They no longer drift randomly or damage whoever
  stands inside at start of round. Naturally-spawned storms chase both teams; spell-cast
  storms (`_casterUnitId` set) only chase the caster's enemies. Other weather (blood
  rain, drought, solar flare, tesseract storm, earthquake) is unchanged.
- **Mode resolution:** TDM has a 12-round limit (resolves cleanly + shows a result
  screen); Arena had a 15-round limit but dragged with respawns. "No-contest" voids
  after 20–30 idle rounds — a sign matches stall.
- **matchScores vs matchKills:** TDM/FFA kills live in `state.matchKills`; reading
  `state.matchScores` shows 0-0 and is misleading.
- **Traversal is centralized in `unitCanTraverse` (map.js) — and its 3D branch
  used to skip objects (fixed 2026-06-10):** all movement paths (battle.js BFS,
  ai.js pathing, ui.js highlights, the final move check at `doMove`) funnel through
  `unitCanTraverse(unit, x, y, z)`. Current maps always run in 3D mode
  (`state.boardColumns` populated), and the 3D branch only checked block terrain —
  it returned true without consulting `OBJECT_RULES.passable`, so trees
  (`passable:false`) were walkable. Deployed turrets live in `state.turrets` (NOT
  `boardObjects`/`_deployedObjects`) and were never checked by traversal at all.
  Both now block in `unitCanTraverse`; flyers can still pass above (z above object
  top / turret z+1). `canOccupy` previously blocked only `siegeTurret` and
  `canOccupy3D` ignored turrets — both now block any live turret, so teleports/
  knockbacks can't land on one. If a "walk through obstacle" bug reappears, check
  whether the code path passes `z` (3D branch) and whether the blocker is in
  `state.turrets`, `state._deployedObjects`, or `boardObjects` — each is checked
  separately.

## Camera system (battle.js `camera` object, ~line 5160) — 2026-06 overhaul
The logical camera is `camera` in battle.js (x/y tile focus, zoom, tilt, yaw,
camZ, elevZ); it drives BOTH the CSS diorama transform and `ThreeCamera.sync`.
Debug access: **`window.GAME._camera`** (added). Tilt/yaw readouts:
`state.dioramaTiltDeg` / `state.dioramaYawDeg`; focus via `window._lastCamFocalX/Y`.
- **`moveTo` semantics:** `zoom` is IGNORED unless `_allowZoomChange:true`
  (+`_bypassCap` to skip the auto-zoom floor). Since 2026-06, axes not specified
  keep the previous tween TARGET (not the live interpolated value) — interrupting
  a tilt restore with a pan no longer freezes the tilt halfway.
- **Action camera flow:** every offensive action funnels through
  `playOffensiveActionCamera(src, tgt, opts)` → returns timings
  ({sourceHold, travelMs, targetHold, totalMs}) that VFX scheduling relies on.
  It `camera.save()`s (now saves tween TARGETS + tilt/yaw), then either the
  default midpoint framing or the cinematic shot. Restores go through
  `camera.softResetToUnit` — which now SKIPS the restore when the acting side
  is auto-controlled (AI/auto/remote), killing the old per-action
  pan-back-to-unit bounce; ai.js also only re-centers a unit on its FIRST
  action of an activation (`unit._aiLoopCount === 1`).
- **Cinematic action cam** (`state.cinematicActionCam`, persisted in
  localStorage `ew_cinematicActionCam`; toggles: pause menu Video → "Action
  Cam", dev bar "3P"): `_playCineActionShot` (base tilt const 72) swoops
  behind the caster, yaw = atan2(-dx,-dy) **+16° off-axis** so the caster
  reads bottom-corner foreground (Pokémon OTS, not dead-centered). **2026-06
  AAA pass** (pull-back + headroom + steeper look-down): focal now sits
  **0.5–0.72** of the way toward the TARGET (was 0.32–0.62 toward the caster)
  so the target frames with headroom and its nameplate stays on-screen; zoom
  RELATIVE to `getDefaultZoom()` (≈ whole-board view) pulled back to
  `default × (2.7 − 0.18·dist)` clamped **1.35–2.8** (was 4.4−0.3·dist /
  ≤4.0, which cropped the caster and pushed the target off the top) — do NOT
  use `computeZoomForVisibleTiles`, its flat-view model badly underestimates
  what a tilted perspective shows. The shot dollies down-range at fire time
  (easeOut, arrives with the hit) + `shakeBoard('normal')` impact kick.
  Ownership token `camera._cineShotId`/`_cineShotUnitId` guards the dolly and
  the deferred `selectUnit` activation pan from fighting each other.
  `camera._preCineView` remembers the player's overhead tilt/yaw/zoom;
  restored by softResetToUnit/reset/selectUnit for MANUAL local units, while
  auto/AI units keep streaming from the cinematic framing.
  - **Cine-RETURN consistency pass (2026-06-29):** the return-to-gameplay was
    "wonky / inconsistent — zooms out, stays tilted at the spell-cast angle." It
    was split across `restore`/`reset`/`softResetToUnit`(×2)/`focusOnTiles` that
    each handled the return DIFFERENTLY: `reset` returned to the recomputed
    DEFAULT zoom while `restore`/soft-reset returned to the exact `pre.zoom`, and
    the no-saved soft-reset + the focus-cam pan (`_spellFocusCamera`→`focusOnTiles`)
    left `tilt` as `undefined` → frozen at the cinematic angle while x/y/zoom
    moved. Fixes: (1) every cine-return now restores tilt+yaw+ZOOM **together** to
    `_preCineView` in ONE move (reset uses `pre.zoom`, not the default); (2) a
    `cineWasActive` safety net un-tilts to the canonical board angle
    (`DEFAULT_BOARD_TILT=50`/`YAW=0`) if the remembered framing is ever missing —
    the camera can NEVER be stranded tilted; (3) `focusOnTiles` folds the
    un-tilt+zoom-restore into its pan when a `_preCineView` is pending for a
    MANUAL side (auto/AI still stream); (4) `_preCineView` is only captured from a
    true gameplay state (`_cineShotId == null`) so a shot can't record a cinematic
    tilt as the "overhead" to return to. All in battle.js `camera` object.
  - **"Zooms out SUPER far for no reason" — the deeper one (2026-06-29):** the
    auto-zoom framing math was coupled to the LIVE tilt.
    `computeZoomForVisibleTiles` = `parentH · tiltFactor / (tiles · tileSize)`
    with `tiltFactor = max(0.35, cos(dioramaTiltDeg))`. A cinematic shot pitches
    the camera to ~76–86° where cos floors at **0.35** (vs ~0.64 at the resting
    50°), so any `getDefaultZoom()` / `getTurnFramingZoom()` / `clampAutoZoom`
    floor computed WHILE still at the cine angle resolves ~half as tight → the
    board snaps way out. Intermittent because it depended on whether the tilt had
    settled when the zoom was recomputed. Fix: `_zoomRefTilt()` — while a shot
    owns the camera (`_preCineView` pending) the zoom frames for the player's
    remembered pre-cine tilt, not the transient cinematic one. A sustained manual
    tilt (no shot) still drives the auto-zoom. This is the real "zoom is all over
    the place" root cause; the return-path consistency fixes above are the rest.
  Bane-vial item
  throws (`doItem` baneType branch) route through `playOffensiveActionCamera`
  like attacks (throw anim/projectile delayed by `cam.sourceHold`). The shot
  is elevation-aware: focal height lerps caster→target elevation + a headroom
  term, and **tilt pitches harder with the slope (coeff 1.15, clamped 40–80):
  ~40–52 firing DOWN from height/flight for a real 3rd-person look at the
  ground (was clamped ≥55, "didn't tilt toward the ground enough"), 72 flat,
  ≤80 looking up at airborne/high targets — capped below the horizon so
  nameplates keep headroom instead of climbing off the top edge.**
- **Sky-strike descent cam** (`_playDescentCam`, meteor/nuke/cosmic slam via
  `opts.descentCam`): **2026-06 reworked into 3 beats** — (1) SWOOP to an
  over-the-shoulder 3rd-person view behind the caster (yaw = atan2(-dx,-dy)
  +16°, tilt 64, focal 0.62 toward impact) while the telegraph ring forms;
  (2) CRANE UP to the sky (tilt 86, focal back on the impact tile at ground
  elevZ) as the body spawns overhead so it falls into frame from above; (3)
  tilt back DOWN (tilt 58, zoom in) following the body onto the impact,
  `shakeBoard('hard')` on the hit. Beat timing keys off `sourceHold` /
  `descentCam.telegraphMs` / `descentMs` (mirrors `ThreeVFXEffects._fireDescent`).
  Self-cast / zero-range meteors keep the player's heading (no spin).
- **End-of-round camera sequence (2026-06):** when a round ends
  (`maybeAdvanceTurn`, blitz, `!nextUnit`), `showEndOfRoundOverview()` pulls
  back to a near-top-down **tactical overhead of the whole battlefield**
  (board center, tilt 32, `getFullMapZoom()`). The EOR phases then drop in
  from it: `processEndOfRoundStatuses` holds the overhead ~460ms, then **pans
  to each unit taking poison/burn/drown DoT** (tilt 34, `getDefaultZoom()×1.25`)
  and restores to overhead between units; `processHomingWeather` (state.js)
  **focuses and follows each weather vortex along its path** (reaches the
  battle camera via `window.GAME._camera` since it's in another script's
  closure — pans to the storm's start tile over 320ms then glides to its
  landing tile over `SLIDE_MS`, tilt 52, `getDefaultZoom()×1.35`; strike
  resolution waits `followLeadMs + SLIDE_MS`); `processEndOfRoundRegen`
  re-frames to the overhead so every `+HP/+MP` float reads at once.
- **Camera jank pass (2026-07-02)** — three user-reported issues, all fixed:
  - **Right-drag pan bobbed with the terrain.** Root: `camera._apply()`
    (battle.js) re-derives the focal HEIGHT from the terrain under the camera
    every frame (bilinear `getHeightAt` interp → `_computedElevZ`) and applies
    it RAW in the CSS transform (`translate3d(..., -elevZ)`); the old latch
    lived only in `ThreeCamera.sync` and only DURING the drag, so the DOM layer
    still bobbed and every release caused a vertical settle. Fix at the source:
    `camera._panElevLatch` freezes `_computedElevZ` when `state._userPanning`
    starts and STAYS frozen after release; it's released by the next
    programmatic move (`moveTo` — which tweens height from the latched value —,
    a non-pan `snap` that sets x/y/elevZ, or `setBoardCameraFocusPoint`).
    Zoom-only snaps (wheel) and tilt-drag snaps keep the latch. `ThreeCamera.sync`
    now trusts any finite `_computedElevZ >= 0` (0 is a valid latched height —
    the old `> 0` guard fell back to raw `getHeightAt` and re-introduced the bob).
  - **EOR zoomed out to the whole map ("watching from 3 miles away") and
    STAYED out.** `showEndOfRoundOverview()` used `getFullMapZoom()` with
    `_bypassCap`; worse, `processEndOfRoundStatuses` captured its restore zoom
    from `camera._tz` AFTER the overview had already retargeted it → the
    "restore" restored the far-out zoom. Now the overview clamps to
    `max(getFullMapZoom()·0.92, getMaxAutoZoomOut())` and the restore re-derives
    the gameplay zoom (`userZoom > 1.05 ? userZoom : getDefaultZoom()`) at fire
    time.
  - **Wheel zoom-in during the EOR sequence bounced right back out.** Every EOR
    camera call passed an explicit zoom ignoring `state.userZoomScale`. All EOR
    moves (overview, per-unit DoT pan, restore) now honor an engaged user zoom
    (`> 1.05`) — the tour becomes plain pans at the player's zoom.
  - `MAX_AUTO_ZOOM_OUT_TILES` 14 → **12**: hard floor for EVERY automatic zoom,
    map-size independent (this is the "one size fits all" knob — auto moves can
    never show more than ~12 tile-rows no matter how big the map is).
- **Camera overhaul v3 (2026-07-03)** — five user complaints ("spell zoomed out
  ridiculously far", "tilt up + cast = stuck looking up", "random far zoom-outs",
  "unnecessary panning", "tired of scrolling to re-zoom"), all root-caused.
  Files: **battle.js** (all logic) + **state.js/ui.js/online.js** (zoom-gate
  sweep) — the four must go to R2 together.
  - **Action-cam elevation zoom blow-out (the screenshot bug, zoom 0.68 during
    Knife Throw at a rooftop target):** `_playCineActionShot`/`animateDashActionCamera`
    fit an above-caster target with `_cineZoomForTiles`, whose `cos(tilt)` factor
    floors at 0.35 at the shot's ~76–90° tilt → the fit resolved ~3× wider than
    the elevation gap needs (1-level ledge → 0.67 zoom). Fixes: the fit factor is
    now `sin(tilt)` (a world-VERTICAL span projects ∝ sin, not cos), and both
    call sites floor the result at `CINE_MIN_ZOOM` (1.5) — the action cam's zoom
    now always stays in its signature [1.5, 2.5] band. Verified live: 3-level
    gap cast held min zoom exactly 1.50.
  - **"Tilt up then cast → camera stuck looking up":** the middle-drag tilt snap
    records the dragged pitch as `_restTilt` (up to 135° = staring at sky), and
    a cast captured it into `_preCineView` — every return then "restored" the
    sky-gaze, and the auto-settle guard (`tilt <= _restTilt+3`) could never fire.
    Fixes: **`REST_TILT_MAX = 62`** — `snap()` clamps `_restTilt`, and the (now
    shared) `_captureCineReturnView()` clamps the captured pre-cine pitch. Live
    tilt still cranes freely to 135; only the REMEMBERED resting/return pitch is
    capped. Also: the player-side press-turn HOLD (unit still has AP after an
    action) now arms **`camera._armLevelSettle(900ms)`** — the same debounced
    pitch/yaw-only settle the auto side uses — so holding the action framing can
    never strand the camera craned at the spell angle.
  - **"Zoomed out so far / scrolling to re-zoom" (the big one):**
    `computeZoomForVisibleTiles` MULTIPLIED by cos(tilt) where it must DIVIDE
    (rows foreshorten on a tilted board: one row ≈ ts·zoom·cos px), so every
    "12-row" auto framing (default zoom, auto floor, EOR overview, turn framing)
    undershot by cos² ≈ 2.4× — default zoom resolved 0.28 on an 8×8 map. Now
    `parentH / (rows·ts·cos)`; measured live via `ThreeRenderer.worldToScreen`:
    default ≈0.91, ~5.8 center-rows ≈ whole 8×8 board + margin in frame
    (screenshots `shots/camfix-default-framing.png`, `camsoak-r2.png`).
  - **User zoom now actually sticks:** every auto-move gate was the absolute
    `userZoomScale > 1.05`, which assumed default ≈1.0×; with real defaults
    ≈0.4–0.9 ANY wheel zoom-in below 1.05 was discarded by the next reset/turn
    pan/EOR beat. New **`isUserZoomEngaged()`** (battle.js, global) =
    `userZoomScale > getDefaultZoom()·1.05`, swapped into ~35 call sites across
    battle/state/ui/online. Engaged user zoom also now BEATS the remembered
    `_preCineView.zoom` on every cine return (restore/reset/softReset/focusOnTiles)
    — a wheel zoom dialed mid-shot survives the shot's return. The zoom toggle
    button (`cycleUserZoom`) was dead on big maps (toggled 1.0 ↔ default, both
    "not engaged"); it now toggles default ↔ `getTurnFramingZoom()`.
  - **Verification harness:** scratchpad `verify_camera.js` (10 checks — cine
    fit math, elevated-cast zoom floor ≥1.45, rest-tilt clamp, HOLD settle,
    engaged-zoom persistence incl. mid-shot) + `soak_camera.js` (real TDM vs
    CPU, action cam on, in-page 400ms camera monitor flagging zoom-below-floor
    and tilt-stuck-high>6s). Result: 10/10 + 0 anomaly flags + 0 page errors.
    Both need `USE_ASSET_CACHE=1 LOCAL_ASSETS=battle.js,state.js,ui.js,online.js`.
- **EOR combat-log de-bloat (2026-06):** the global regen log is a single
  summary line; spawn-zone friendly regen (`processEndOfRoundZonesAndSeeds`)
  no longer logs one `Spawn zone heals NAME (+HP, +MP)` line PER unit — it
  accumulates `_szRegenUnits`/`_szCleanseUnits` and logs one
  `🏠 Spawn zones restore N units…` line (per-unit `+HP/+MP` floats + subtitle
  dialogue still show on the board). The round-start subtitle/log is now
  `⚡ Round N — Fight!` (was "Blitz!"); the bottom subtitle bar mirrors the
  latest combat-log line (`_renderDialogueBox`), so that one string drives both.
- **Subtitle-bar player prompts (2026-07):** the bottom subtitle bar is now a
  Pokemon-style prompt box. `_computePlayerPrompt()` (battle.js, above
  `_renderDialogueBox`) returns a gold `▶ …` line whenever the LOCAL player has
  a pending choice — root action menu ("X is up — select an action"), move/jump
  tile picks, attack/spell/item/trade two-click confirms (shows the pending
  target's name), every spell kind via `_spellTargetPromptText` (skyThrow's
  grab→throw phase-2 included, keyed off `unit._skyThrowGrab`), the
  `spellOrientation` H/V pick, combo partner→target, WASD-walk (ENTER confirm),
  and ward/flair/inspect/trade/warpStone/ping. Priority in `_renderDialogueBox`:
  `battleDialogueQueue` > fresh combat-log line (2.6s beat, `DLG_LOG_HOLD_MS`,
  then a timer hands the bar to the prompt) > prompt > stale-log mirror (AI
  turns unchanged). A prompt that changes while the log stays put (= direct
  menu input) takes the bar immediately. Gating mirrors the HUD action menu:
  blitz-active unit is ours + local (`getViewerPlayer`), `canUnitAct`, no
  `_actionExecuting`/`_dying`/`uiDialog`/winner/autoPlayers. `renderIfDirty`
  (state.js) now calls `_renderDialogueBox` every battle render since
  action-mode changes don't dirty the log. Prompt CSS = `.dlg-prompt*` in
  styles-hud.css. Verified: scratchpad `probe_prompt.js` (10/10 UI checks:
  root/move/back/attack-confirm/abilities/spell-target/items/log-beat-then-
  prompt/AI-turn-mirror) + 280s TDM playtest soak, 0 page errors — both need
  `USE_ASSET_CACHE=1 LOCAL_ASSETS=battle.js,state.js,styles-hud.css`.
- **camera._busy lifecycle (STALL TRAP):** `_waitForAnimationsThen` polls
  `camera.isBusy()` (8s max per wait). `boardCameraResetTimer` is a SHARED
  slot that any pan/reset/focus cancels — never park a busy-release there or
  `_busy` strands true and every AI action stalls ~8s ("game stalls after a
  spell"). Busy releases must live on `camera._busyTimer` (every setter of
  `_busy=true` installs its own release; ownership transfers re-install).
  Verified with an injected `camera.reset()` race mid-spell.
- **User-held camera + turn change:** while the user holds a camera drag,
  `state._userPanning` must be true so `selectUnit` defers its activation pan
  into `state._deferredTurnPanUnitId`; each drag-release handler consumes it
  (pans to the new active unit). The right-button pan and touch paths always
  did this; the middle-button tilt/yaw drag didn't (fixed 2026-06 in state.js
  — it left the camera wherever the drag ended when a turn started mid-drag).
- **`state.thirdPersonCamera` is DEAD** (never assigned; leftover guards remain
  in state.js input handlers only — battle.js's guard was removed). The 2D
  overlay "Cin" toggle (`state.cinematicMode`, `playCinematicAttack`) is a
  separate, still-live feature.
- **Harness:** `node playtest_camera.js` (needs server on :3000) plays a TDM,
  records tilt/yaw around attacks in 3 phases (cinematic P1, cinematic CPU,
  default) and screenshots to `shots/cam-*`. It serves the LOCAL
  battle.js/ai.js/ui.js via `LOCAL_ASSETS` so repo edits are testable before
  the R2 upload. NOTE: setting `controllers={1:'ai',2:'ai'}` mid-match STALLS
  (no attacks, `_blitzActiveUnitId` null) — use a local side or dev-sim to
  drive soaks.

## Elevation / heights — ONE WORLD SPACE (2026-06-13 unification)
The 3D world (three-renderer.js) draws **1 height level = 1 full tile**
(`ELEV_STEP_RATIO = 1.0`, cube voxels). Historically the rest of the code still
used the legacy half-tile ratio, so spell VFX landed HALF-height (inside cliffs,
a full tile under flyers) and the camera focused below airborne units. Now:
- **`window._getElevationPx(h)` (ui.js) is THE converter** (h × tileSize × 1.0)
  and matches the renderer + three-camera.js. All VFX (three-vfx-effects.js,
  three-lightning.js, three-vfx.js rain), camera elevZ math (battle.js), and
  DOM overlays go through it. NEVER hand-roll `h * ts * 0.5` again (stragglers
  fixed in hud.js move-arrow preview + three-vfx.js `_rainTileTopY`).
- **Game LOGIC heights stay half-tile-based**: building `_gameHeight` is
  `floor(roofPx/(ts*0.5))` (LOS/roof-standing unchanged). Both prism builders
  (ui.js `_buildBuildingPrism` + three-renderer's) now write IDENTICAL
  quantized `_gameHeight`/`_roofZPx` (they used to disagree — whichever ran
  last won, randomly shifting roof-standing VFX/units).
- Because `_roofZPx = _gameHeight × ts × 1.0`, level-based math
  (`_getElevationPx(getHeightAt(x,y))`) ≡ px-based (`tileElevationZ`,
  `ThreeRenderer.tileTopY/unitSurfaceY`). `playtest_heights.js` asserts this.
- **Aim height**: `ThreeVFXEffects.unitZBoost()` is now a FIXED torso anchor
  (ts × 0.45; same in three-lightning chainBolt). It used to scale with the
  camera tilt (diorama hack) so projectiles aimed at feet from overhead.
- Flying = `canFly(unit) && isUnitAirborne(unit)` (map.js; SKY_RACES, psychic,
  jetpack accessory; airborne = unit.z > getHeightAt). Renderer/VFX/camera all
  use `unit.z` levels for airborne, terrain+roof otherwise. Parties roll
  jetpacks/sky races often — airborne units appear in normal matches.

## Line of sight — eye-height + corner-graze fix (2026-07-02, map.js)
LoS is `isRangeBlockedByTerrain` → `_isRayBlocked3D` (map.js ~4505), a 3D voxel
DDA. Chebyshev d ≤ 1 is always exempt; `wallVision` units bypass entirely.
Two bugs fixed this session:
- **Sight ray started at the WAIST, not the eyes.** Ray endpoints were
  `z + 1.5` = center of the lower body voxel (feet at world z+1, 1-tile-tall
  sprite head at z+2). Result: a unit atop a staircase could NOT see down it —
  on 1:1 stairs every step ≥2 tiles away was "blocked" (ray grazed the first
  step's corner), and on 1-in-2 stairs EVERYTHING downhill was blocked (ray
  clipped the floor of the shooter's own step level). Now `EYE = 1.8` at both
  endpoints (eye-to-eye keeps LoS mutual).
- **DDA tie-break falsely hit corner-grazed voxels + made LoS asymmetric.**
  Endpoints sit at *.5 with integer heights, so rays cross voxel edges/corners
  EXACTLY all the time. The old walk stepped one axis at a time on ties,
  detouring through a voxel the ray only touches at an edge → downhill blocked
  while uphill was clear (9.5% of random pairs were one-way sight!). Now all
  tied axes step together (grazing an edge ≠ a hit). Symmetry fuzz over 60
  random heightmaps: 0 asymmetric pairs.
- Preserved on purpose: 1-high bump still hides two flat-ground units (sprite
  is 1 tile tall, head exactly at bump top); 2-high walls block; standing 1
  block up sees over a 1-high bump (used to be blocked).
- **Testing gotcha:** `_inferStandingZ` prefers a live unit's `u.z` over the
  column top. If you sculpt terrain under a unit with `setBlockAt` its stale
  `u.z` corrupts LoS queries for that tile — evacuate units (or reset
  `u.z = nearestWalkableZ(x,y)`) before asserting. Cost 20 min of phantom
  in-game "failures" that the offline harness didn't have.

## Jump mechanic — Phase 1 redesign (2026-06-29)
Jump was reworked from a 1-AP, 4-cardinal, single-tile shuffle into a deliberate
traversal verb. All logic in `battle.js`.
- **`getUnitJumpStat(unit)`** = horizontal reach in tiles. Resolution order:
  explicit `unit.jump` → `RACE_JUMP_OVERRIDE[race]` → agility (`spd<=5 →1`,
  `spd<=8 →2`, else `3`). `RACE_JUMP_OVERRIDE` gives HUGE races size-based reach
  regardless of low spd: colossal (kaiju/giant/king kong/kraken/dragon/loch ness/
  juggernaut/titan) = 3; large bruisers (cyclops/bigfoot/yeti/dinosaur/minotaur/
  nephilim/golem/mech/goatman/symbiote) = 2. Exported on `GAME`.
  **`getUnitJumpClimb(unit)`** = `max(2, jump)` (baseline 2 so existing roofs stay
  reachable; jump-3 units climb 3). Drops unlimited (fall damage applies).
- **`getJumpTiles`** now: flyers return `[]` (they fly, never jump);
  `unit._jumpedThisTurn` returns `[]` (ONE leap per turn, reset alongside
  `_altitudeChangesThisTurn` at every turn boundary). Reach uses the engine's own
  "8-then-diamond" metric (Chebyshev first ring, Manhattan beyond) — same shape as
  `combatDist`. **Only the LANDING tile is validated** (traversable, unoccupied,
  within climb) — intermediate tiles are NOT path-checked, so a jump ARCS OVER
  gaps/chasms/low obstacles to land on solid ground beyond (gap width gated by the
  stat: reach 2 clears a 1-wide gap, reach 3 a 2-wide chasm).
- **`doJump`** sets `unit._jumpedThisTurn = true`; still 1 AP; does NOT increment
  `movesThisTurn` (so jump + up-to-2 moves all-deliberate is still possible). Keeps
  the `animateJumpArc` (cubic ease + parabola + squash/stretch).
- **Removed the one-click walk+jump combos** (`move+jump`, `move+move+jump`,
  `jump+move+move`) in the click handler + their Ring2/Ring3 highlights in `ui.js`.
  Those fired `doJump()` synchronously while `animateWalkPath` was mid-flight →
  the abrupt "snap to a 3-AP jump tile". Jump is deliberate now: walk first, then
  pick a jump (jump tiles show in the move overlay AND the dedicated jump-mode
  highlight at ui.js ~2759). Each leg animates cleanly on its own.
## Jump mechanic — Phase 2: jump-to-enable above-target spells (2026-06-29)
The EXISTING elevation-gated spells (kind `leapStrike` — "leap from high ground onto
an enemy below", requires `casterStandingHeight > targetStandingHeight`; ~9 spells like
Feral Dive) can now be used by JUMPING UP FIRST so the target ends up below you, then
casting — a jump-then-cast combo. NO new spell property was invented; this works off
the existing leapStrike gate. `spellRequiresAboveTarget(spell)` = `kind==='leapStrike'
|| spell.requiresAboveTarget` is the generalized hook.
- **Gating (so a level/below target routes to the jump-approach instead of a failing
  cast):** `getSpellRangeTiles` and `_getSpellValidTargets` now skip target tiles that
  aren't below the caster's current standing height for above-target spells. (`doSpell`
  + `hasSpellTargetInRange` already had the leapStrike gate; now all four agree.)
- **Jump-aware reachability:** `_spellJumpApproachTiles(unit,spell)` returns
  `getJumpTiles` candidates if `ap >= 1 + spellApCost`. `spellHasReachableTarget`
  (keeps the spell selectable in the ability menu) and `findSpellApproachTile` (drives
  the hover move-arrow + click-enemy auto-approach) both try these jump tiles; from a
  jump landing the gate re-evaluates at the post-jump height, so a leap-up that clears
  the target qualifies. `findSpellApproachTile` returns `{_jump:true, moveCost:1}`.
- **Execution:** `_moveThenCast` (engine) and the HUD quick-action executor both got a
  jump branch: `doJump(...)` then wait ~680ms for the arc to land, then cast. HUD
  `isLeap` now also gates inSpellRange on `casterStandH > targetStandH` and uses
  `findSpellApproachTile` (not the walk-only `findMoveIntoRange`) for the approach.
- **Net effect:** on flat ground at even elevation, a leap is correctly unavailable
  (no higher tile to jump to). With any higher tile within jump reach, hovering/clicking
  the enemy jumps you up onto it and leaps. Needs `1 + leapApCost` AP (usually 3).
- **Not done / possible Phase 3:** spells gated on the caster being AIRBORNE (flying),
  and jump-aware approach for non-leap spells (currently only above-target spells get
  the jump fallback; walk approach still covers the rest).

## Action camera framing — REVERTED 2026-06-13 (DO NOT REDO)
The two "framing fixes" below were REVERTED: in practice they ruined the good
closeup over-the-shoulder action cam and made matches start zoomed way out.
The camera now matches the 2026-06-10 (good) behavior. Keep it that way:
- **`ThreeCamera.setBaseDist` stays init-ONLY** (three-renderer.js line ~6045,
  `sqrt(w*w+h*h)*1.2`). The "refresh baseDist on every canvas resize" tweak in
  renderFrame was REMOVED — re-applying baseDist with the full-screen canvas
  dims yanked the steady-state view far out, so every match opened zoomed out.
- **`_playCineActionShot` uses the simple framing**: `f = min(0.62, 0.32 +
  0.8/(dist+1))`, `zoom = min(4.0, getDefaultZoom()*max(1.8, 4.4-0.3*dist))`,
  dolly `f2 = min(0.8, f+0.18)` at `zoom*1.08`. The analytic NDC-budget
  pull-back/zoom-out (caster-in-frame model, budget 0.65/0.78, getBaseDist)
  was REMOVED — it pulled the focal off the caster and pushed zoom out, killing
  the tight closeup third-person shot. (`ThreeCamera.getBaseDist` still exists
  but is no longer used by the cine shot.)
The height/projectile-aim work from the same batch (ELEV_STEP_RATIO=1.0 in
ui.js/three-camera.js/renderer, unitZBoost torso anchor, rain/hud elev px) was
KEPT — only the camera framing was reverted.
- **`node playtest_heights.js`** (server on :3000; uses asset cache +
  LOCAL_ASSETS to serve repo-local edits): asserts renderer-Y ==
  `_getElevationPx` for all units incl. forced-airborne, cine focal elevation
  between the two unit anchors, caster in frame during the held shot (real
  projection through ThreeCamera), and VFX z-args converting to renderer
  space. Quirks: in-page `sleep(100)` samples stretch under swiftshader (use
  the REAL `performance.now` timestamps; nominal labels lie); the target must
  survive the hit or the kill-cam restore ends the shot early; only samples
  with `camera._cineShotId != null` count as "held shot".
- `playtest.js` now honors `USE_ASSET_CACHE=1` (+`LOCAL_ASSETS=...`) too.

## Online / multiplayer (two-browser harness: `playtest_online.js`)
`server.js` is the relay (room codes + ranked queue + D1 ELO); the client glue is
`online.js` (on R2). Authority model: **HOST = Player 1 = authoritative engine;
GUEST = Player 2 = thin client** — guest sends semantic `game-action` intents
(`clickTile`/`selectUnit`/`setActionMode`/`triggerEndTurn`, each with a `_ctx`),
host replays them via `_executeRemoteAction` then `_broadcastState()` (full
serialized state, Set-aware, throttled 50ms). Guest applies host state via
`_applyRemoteState` (preserves local UI keys).
- Entry points (no menu nav needed; they self-connect): `lobbyCreateRoom()` →
  `window._NET.roomCode`; `lobbyJoinRoom()` reads `#lobbyJoinInput`;
  `lobbyJoinQueue()` (uses `_queueTeamSize`/`_queueMode`). `window._NET` =
  {socket, role, myPlayer, roomCode, online, connected, _lockState}.
- Start handshake: guest `applyPartyBuild(false)` (locks + sends party-config →
  sets host `_lockState.guestPartyReceived`), host `applyPartyBuild(false)`, host
  `startMatch()` (gate: `_lockState.host && guestPartyReceived`).
- `node playtest_online.js [friendly|ranked]` drives two real browsers through
  this, plays host=P1 locally + guest=P2 via the real emitters, and **diffs
  host-vs-guest state each step (desync detector)**. Writes `shots/online-*`.
- **CONFIRMED relay layer works:** connect, room-full, party-config relay,
  disconnect detection (`connected=false` + 90s window), and rejoin (new socket
  id) all functioned in testing.
- **BUG FOUND (blocks online match start on procedural maps):** `startMatch` →
  `prepareBattleStateFromCurrentBuilds` (battle.js:9612) → `initMap` (map.js:3139)
  throws **`ReferenceError: sanctuaries is not defined`**. Line 3139 uses bare
  `[sanctuaries[1], sanctuaries[2]]` but everywhere else it's `state.sanctuaries`
  (map.js 2826/2913/2966/3064). **Fix: add `state.` prefix.** Solo vs-CPU misses
  it (uses 8×8 presets); online friendly defaults to map `'medium'` (12×12
  procedural) which hits this branch. NOTE: map.js is on R2 — fix must be applied
  there (or uploaded + re-served) to take effect. Until then the in-match desync
  test can't run (match never starts); the "desyncs" the harness logs pre-start
  are just each client's independent party roll, not a confirmed sync bug.

## Online — 2026-06 session update (match now STARTS; new findings)
- **`sanctuaries` blocker is GONE.** Online friendly on `'medium'` (12×12 procedural)
  now starts cleanly — `startMatch` → battle, no `sanctuaries is not defined`. Either
  the R2 `map.js` was patched or the path changed. The in-match sync test runs now.
- **Relay + state sync CONFIRMED working end-to-end** (via `probe_online.js`): party-
  config relay, P1-turn state-sync (guest correctly mirrors `_blitzActiveUnitId`),
  guest playing P2 through the real emitters, host `_executeRemoteAction`, and turn
  handoff back to P1. In clean probe runs the guest played several unit-turns and
  control returned to P1 — both P1-first and P2-first initiative.
- **`_blitzActiveUnitId` is host-authored ONLY for the host's own (P1) turns.** During
  the REMOTE player's (P2/guest) turn the host often leaves it null; the guest's
  `_applyRemoteState` auto-selects the first available P2 unit into `selectedUnitId`
  (online.js ~2255). So **a guest must be driven off `state.selectedUnitId`, not
  `_blitzActiveUnitId`** (that field being undefined for the remote turn is NOT a
  desync). Fixed in `playtest_online.js` GUEST_TURN + the desync digest (it now only
  compares `active` on the host's turn). This was the cause of the old instant
  "stall + 60 DESYNC" — a HARNESS bug, not a game bug.
- **SUSPECTED real bug — battle-start handoff can be lost with no resend.** The host
  broadcasts each turn-handoff once; `_broadcastState` dedups on `NET.lastSyncJson`,
  so if the guest ever MISSES that single packet there is no retransmit and the match
  deadlocks (`activePlayer host=2 guest=1`, seen intermittently when P2 wins
  initiative). The harness now detects a persistent activePlayer disagreement, forces
  a host re-broadcast (clears the dedup), and logs whether it RECOVERS — confirming
  "missed broadcast + dedup-prevents-resend." Real-fix would live in online.js (e.g.
  periodic full-state heartbeat, or guest-side "I'm behind, resend" request). Couldn't
  repro deterministically in the clean probe (race), but it stalled the full harness.
- **`rejoin-failed` flag** is the disconnect/rejoin probe, a separate area (socket
  reconnect path) — not investigated this session.

## Online play bug-fix pass (2026-07-03) — 5 user-reported bugs, root causes
Files touched (ALL must go to R2 together): **battle.js, online.js, ui.js,
party-builder.js**. Key discoveries (don't re-learn these):
- **All game scripts are TOP-LEVEL classic scripts (no IIFE)** — function
  declarations are shared globals, and online.js's wrapper pattern
  (`const _orig = fn; fn = function(...)`) intercepts battle.js-INTERNAL calls
  too. This is the backbone of the online layer and of this session's fixes.
- **"Guest attacks do nothing / unlimited actions / Press Turn AP refunds"**:
  the HUD quick-action menu, target submenu, tile actions (chop/smash), More
  menu (Channel/Enter Building), and drag-moves call `doAttack/doSpell/doMove/
  doJump/doItem/doComboAttack/channelNexus/doEnterBuilding` DIRECTLY (hud.js
  ~2900-3600, ui.js 3094/4504) — these bypassed the online clickTile relay, so
  the GUEST ran them on its non-authoritative local engine (press popups
  included) and the next sync rolled everything back. Fix: online.js wraps ALL
  engine mutators — guest emits `game-action {type:'engine', fn, unitId, x, y,
  z, tool, partnerId}`, host replays in `_executeRemoteAction` (new 'engine'
  case). Host-side direct calls run locally + `_broadcastState()`.
- **"Opponent HP never goes down" (staleness)**: damage/AP land on impact
  timers ~1-2s AFTER the click-time broadcast; nothing rebroadcast afterward
  during the HOST's own turn. Fixes: `endUnitIfDone` wrapper broadcasts at
  every action completion, and the handoff heartbeat now runs during BOTH
  turns (forced dedup-bypass only while waiting on the guest).
- **Reverse-angle action cam for the P2 viewer**: `_playCineActionShot` /
  `animateDashActionCamera` / `_playDescentCam` added `yaw += 180` when
  `body.is-p2-viewer` — that flip dates from the 2D CSS board (rotated 180 for
  P2); the 3D canvas (in `.map-center`, NOT inside `#board`) is never rotated,
  so the flip put the camera behind the TARGET looking back at the caster.
  Removed (yaw is absolute world-space). Same dead assumption inverted WASD
  for the guest (ui.js ~8711) — also removed. NOTE: in 3D the P2 viewer sees
  the SAME board orientation as P1 (resting yaw 0 for both).
- **Fog camera leaks (online + offline vs CPU)**: new gate
  `_fogCamTilesVisible(...points)` (battle.js, next to _isTileVisibleToViewer)
  = free on own turn / fog off, else requires ≥1 traced point visible. Applied
  to: charge/dash cams (2 sites), displacement follows (fling/pull/swap/
  escape/grab/self-grapple), `_spellFocusCamera`, teleport-dash pan, clickTile
  combined-path walk pan, doJump pan. `doMove`/`doJump` now treat
  `state._remoteAction` like AI (fog-aware partial-path anim branch). Guest
  side (online.js): walk-anim relay trims enemy walks to the VISIBLE segment
  (mirrors the offline doMove logic) and pans only to visible tiles; jump-anim
  pans only to a visible endpoint; floating-text + vfx3d relays are gated on
  tile visibility.
- **Top-left panel desync**: the ActiveUnitPanel (hud.js) is driven by
  `_blitzActiveUnitId → selectedUnitId`; selection keys are viewer-LOCAL (in
  the `_serializeState` skip list). The host kept its stale pre-turn selection
  during the guest's turn. Fixes: `_continueBlitzWithUnit_impl` REMOTE branch
  sets selectedUnitId/focusedUnitId = acting unit; `_executeRemoteAction`
  mirrors the guest's selection while activePlayer === remoteP.
- **"Seal Your Fate" never showed a waiting state**: party-builder.js read
  `window.ONLINE_RULES` / `window._myPlayer` which were NEVER exported (both
  are top-level-const/closure values) → `isOnline` was always undefined. Now
  exported (ui.js + online.js). Button is role-aware: ranked → WAITING ON
  OPPONENT/MATCH STARTING; friendly guest → WAITING FOR HOST TO START;
  friendly host → WAITING ON OPPONENT then an enabled ⚔ START MATCH (host
  also now emits `host-locked` relay in friendly, not just ranked). Also
  fixed doStart's locked-vessel check to use the LOCAL player (was hardcoded
  team 1 — the guest was validated against the host's roster).
- Verification harness: scratchpad `verify_online_fixes.js` (two browsers,
  LOCAL_ASSETS=battle.js,online.js,ui.js,party-builder.js,hud.js) — asserts
  builder button states, panel mirroring, guest direct-doAttack relays to
  host (HP/AP), guest sees damage ≤3s, fog gate truth table, 0 page errors.

## R2 throttling + the on-disk asset cache (`asset_cache.js`)
The game pulls ~35 scripts/styles (~1.3MB; `battle.js` alone ~975KB) from the **public
`*.r2.dev` dev bucket** (rate-limited, NOT CDN-cached) + a few CDNs. Each Playwright
cold-start re-downloads all of them; after ~15 launches the endpoint throttles and
`page.goto` times out (minutes). **Fix shipped:** `asset_cache.js` exports
`installAssetCache(context[, dir])` — a Playwright `context.route` interceptor that
serves those hosts from a local on-disk cache (`.asset-cache/`, gitignored), fetching
each file at most once ever (content-encoding/length headers dropped to avoid double-
decode). Wired into `playtest_online.js` and `probe_online.js` via `mk()`. First run
warms the cache (~124MB incl. sprites); subsequent cold-starts load without hitting R2,
so no more goto timeouts. Page-load in the harnesses now uses `waitUntil:'commit'` +
poll-for-globals (don't wait on `'load'`). **Real-player fix** (out of repo): serve
assets from a real Cloudflare custom domain / CDN instead of the throttled `*.r2.dev`.

## Adding a new prebuilt map (5 touch-points — miss one and it won't load/show)
A "prebuilt" map (fixed grid, the `prebuilt_*` modeIds) is wired across FIVE files.
All of them are on R2, so edits must be re-uploaded to take effect:
1. **`data.js` → `PREBUILT_MAPS[modeId]`** — the actual layout:
   `{ name, w, h, grid[h][w], heightMap[h][w], objects[h][w] (arrays of {oid,...}),
   monuments? [{kind,x,y,foot,maxH,seed,solid?}], spawns{1:[{x,y}],2:[...]} }`.
   `grid` values are 1-based indices into `ME_TERRAIN_IDS` (map.js ~5656); `oid` →
   `ME_OBJECT_IDS`. `forest`/`forest_2`/`tree` terrain auto-converts to grass + a 3D
   tree object (map.js ~4096). **Walls = a height step > `MAX_CLIMB_HEIGHT` (=1,
   battle.js:69):** a column ≥2 taller than its neighbour blocks ground units (flyers
   pass over). Validate every authored map with a height-aware BFS from each spawn so
   no tile is an un-exitable pit and both teams are connected.
2. **`data.js` → `MAP_LAYOUT_PRESETS[modeId]`** — `{sections:{earth:{startRow:0,
   endRow:h-1,baseTerrain}}, barrierRows:[], barrierOpeningsX:[], hasFloors:false}`.
   Missing ⇒ falls back to `large` (wrong size/floors).
3. **`state.js` → `GAME_MODES[modeId]`** — `{id,label,desc, boardSize/Width/Height,
   teamSize, winHourglasses, hiddenItemSpawns, blitzMode:true, hasTowers:false,
   isPrebuilt:true, terrainPatches, spawns, defaultBuilds}`. Spawns MUST match #1.
4. **`state.js` → every `MULTIPLAYER_MODES[*].compatibleMaps`** — a HARD allowlist
   (map.js:1130, match-select.js:539). Add the modeId to each mode you want it
   playable in, or it never appears in the map picker.
5. **`map.js` → `MS_MAP_LIST`** — the menu card `{modeId,name,size,team,w,h,
   isPrebuilt:true}`. The card's minimap thumbnail is rendered from `PREBUILT_MAPS.grid`.

New terrain types need: a sprite URL in `sprites.js` `TERRAIN_SPRITES`, a rule in
`data.js` `TERRAIN_RULES`, and an entry appended to `map.js` `ME_TERRAIN_IDS` (the
index is its grid id). Custom 3D landmarks are `state.monuments` entries whose `kind`
maps to an `_hz*` builder in three-renderer.js `_monBuilders()`; kinds absent from
`_MON_COLLISION` (map.js ~1879) are purely decorative (no tile blocking).
The June-2026 map set (Moon/Heaven/Backrooms) + the `flag/rover/goldgate/lightpillar/
fluorescent` monument builders + the `moon/carpet/gold/metal/leaves` terrains are the
worked example. Tree tops/canopies are textured from `leaves.png` (three-renderer
`_getTreeForestTex` + `_FOLIAGE_LEAF_TEX_FOR_KEY`).

### 2026-06 map set #2 — Stonehenge / Pyramids of Giza / Atlantis (worked example #2)
Added three Tier-1/2 maps via the 5 touch-points above (modeIds `prebuilt_stonehenge`
16×16 6v6, `prebuilt_giza` 20×20 6v6, `prebuilt_atlantis` 24×24 8v8). Authored with a
deterministic generator + height-aware BFS validator (kept in scratchpad as
`genmaps.js`/`inject.js`; regenerate + re-inject rather than hand-editing the big
arrays). Key lessons from this batch:
- **Monument kinds first exercised in-game this batch: `pyramid`, `colossus`, `rings`**
  (previously only `monolith/flag/rover/crystal/obelisk/lightpillar/goldgate/greek/
  exitsign` were used by real maps). All builders are safe: `_hzColossus`/`_hzSacredRings`
  are pure procedural THREE geometry; `_hzModelPyramid` (kind `pyramid`) streams the
  shipped `Pyramid/Pyramid.glb` from R2 (`_buildMonumentObj` try/catches a bad builder →
  monument silently absent, never a crash).
- **Climbable landmarks:** `pyramid`, `ziggurat`, `obelisk`, `stairway`, `colossus` are
  the ONLY kinds in `_MON_COLLISION` (map.js ~1882) — they stamp `grass`-terrain voxels
  (hidden under the model) so units can climb them. `pyramid`/`ziggurat` use
  `rr-max(|dx|,|dy|)` (rr=floor(foot/2)) ⇒ a stepped, climbable mound capped at `maxH`;
  Giza's great pyramid (foot 7 ⇒ climb 3 levels) is a sniper perch. Everything else
  (`monolith/crystal/greek/rings/...`) is **decorative** — for stone cover you must raise
  the heightMap yourself (Stonehenge's sarsens = 1-tile pillars at height 3/4 with a
  `monolith` visual on top; the 4 cardinal gaps are the sanctum entrances).
- **`rings` (`_hzSacredRings`) is NOT a ground stone circle** — it's a floating obsidian
  armillary with a glowing crystal core. Used it as Stonehenge's arcane ley-line
  centerpiece (on-brand for the supernatural/conspiracy tone), not as the henge itself.
- **Water as a soft barrier:** `deep_water` is passable (1-step climb onto a height-1
  marble plaza) but inflicts stacking `drowning` (3 turns) unless flying/deep-water-
  adapted (`TERRAIN_RULES.deep_water`). Atlantis uses a deep-water moat around the
  central crystal-spire plaza + 4 cardinal `bridge` runs as the safe chokepoints — a
  soft objective gate the AI won't get permanently stuck on. `bricks_1/2`=marble,
  `gold`=plaza core, `crystal`=spire base (raised to height 2 for verticality).
- All three validated: spawns mutually reachable, ≥95% tiles reachable, terrain/object
  ids in range, grid/heightMap/objects dims == w×h, all files `node --check` clean.

## HD-2D visual upgrade — V1 lighting/shadows/filmic + V2 tilt-shift DoF (2026-07-01)
Team-Asano-style (Triangle Strategy / Adventures of Elliot) render upgrade. Files:
**three-post.js, three-renderer.js, three-camera.js, ui.js** (all on R2 → re-upload).
- **Lighting flip (three-post.js `LIGHT_DAY/NIGHT`)**: was ambient 1.0 + sun 0.3 (flat);
  now warm sun 1.0 (`0xfff0d6`) + hemisphere fill 0.45 (sky `0x9db8e0` / ground
  `0x8a7458`) + cool ambient 0.38. Night = cool moonlight key 0.55. Day/night lerp
  system unchanged.
- **Sun shadows**: `renderer.shadowMap` PCFSoft, enabled in `ThreePost.init`. The sun's
  ortho shadow camera is fitted to the board by **`ThreePost.setShadowFrame(cx,cz,r)`**
  (called at the end of `rebuildTerrain`); `_applyCurrent` parks the sun at
  `center + dir·max(r·1.8, 900)` with a target at board centre. Meshes opt in via
  **`_applyShadowFlags(group)`** (three-renderer): traverses terrainGroup after
  `rebuildTerrain` and objectGroup whenever `_objDirty` in `renderFrame`; opaque
  Lambert/Standard/Phong cast+receive, opaque Basic cast-only, alpha-cutout casters get
  a cached `MeshDepthMaterial` (`_getCutoutDepthMat`, keyed per texture — do NOT create
  per-mesh, rebuilds run constantly). Skips `_ew_billboard/_ew_silhouette/ShaderMaterial`.
- **Unit sprite shadows**: billboards would cast slivers when viewed edge-on from the
  light, so each unit gets an invisible **shadow-proxy plane** (`_ew_shadowProxy`,
  colorWrite:false + depthWrite:false, `raycast` no-op so it can't block unit picking)
  that faces the sun (`ThreePost.getSunAzimuth()`, re-aimed in `_updateBillboards`) and
  casts via the cutout depth material. Built next to the sprite in `rebuildUnits`.
- **Filmic tone**: ACESFilmicToneMapping by default (`ew_filmicTone`), Linear when off.
  Exposure is multiplied by `FILMIC_EXPOSURE_COMP` (1.22) when on. Toggling recompiles
  all scene materials (`_recompileSceneMaterials`) — tone mapping + shadow defines are
  baked into programs. NOTE r128 applies tone mapping inside the composer's RenderPass
  (that's why the Brightness slider already worked), so ACES works through the chain.
- **Tilt-shift DoF (V2)**: two `_TiltShiftShader` ShaderPasses (H+V separable gaussian)
  between bloom and FXAA. Sharp band (±0.13 uv, feather 0.30) tracks the camera focal:
  **`ThreeCamera.getFocalWorld()`** (new; returns the smoothed look-at) is projected in
  `ThreePost._updateDofFocus(cam)` each frame and damped (0.12/frame), clamped 0.22–0.82.
  Strength slider = `setDofStrength(0..1)` → blur px = 5·s (`ew_dofStrength`, default
  0.45, 0 disables the passes).
- **Pause menu (ui.js `_buildPauseVideo` Graphics group)**: Filmic Tone toggle,
  Shadows Off/Low/High seg (`setShadowQuality`, 1024/2048 map, `ew_shadows`),
  Tilt-Shift slider. All persisted; verified rendering in-game.
- **Verified** via LOCAL_ASSETS harness (scratchpad visual_smoke*.js pattern: pin the
  camera by setting `GAME._camera` x/y/zoom/tilt on an interval — `camera.moveTo` opts
  zoom is ignored mid-battle): shadows on/off diff visible, DoF max/off diff visible,
  pause Video tab renders, 0 page errors. Shots: `shots/v1v2-*.png`. Swiftshader is too
  slow for the day↔night lerp to finish in a screenshot window — night values eyeballed.
- **Gotchas for future edits**: any NEW mesh type added to terrainGroup/objectGroup gets
  shadows automatically on next rebuild (traversal is idempotent via `_ew_shadowFlagged`).
  A new always-on ShaderPass must update `uResolution` in `resize()`. If units ever stop
  casting, check the proxy wasn't dropped when sprite creation branched (bat swarms skip
  proxies intentionally).

## Sun/moon god rays V2 (2026-07-02)
- `three-renderer.js` `_buildLightRays`/`_updateLightRays` rebuilt. The V1 shafts were
  effectively invisible: the fragment shader's radial falloff ran on RAW local px
  (`length(position.xz)*2` vs a smoothstep to 1.0 → lit only a ~1px core), and the
  vertical profile used `vLocal.y+0.5` on a ±1100px range. V2 normalizes via
  `uW`/`uH` uniforms.
- 8 shafts (2 wide "heroes"), stratified across the board, each anchored to a ground
  landing point (`tileTopY`) with an additive elliptical **light pool** + ~14–26
  drifting **dust motes** (Points, local space so they ride the lean). Beams lean
  along ThreePost's key-light dirs (LIGHT_DAY `(-0.55,1.05,-0.42)` / LIGHT_NIGHT
  `(0.4,1.1,0.3)`) blended by the smoothed night factor, so they rake opposite the
  cast shadows and swing to the moon side at night; gold ↔ silver-blue color lerp,
  blood-moon tint, eclipse kill. Pools stay anchored while tops sway.
- **Light Rays slider** in pause Video tab (between Ambient FX and Bloom):
  `ThreeRenderer.setLightRayStrength(0..1.5)` (`ew_lightRays`, default 1.0, 0 hides
  the group). Verified in-game via LOCAL_ASSETS harness: 16 group children render,
  day gold + night silver visible, slider row present and drives the API, strength 0
  → `group.visible=false`, 0 page errors.

## Ambient atmosphere — dust motes (day) + fireflies (night) (2026-07-02)
V3 slice, in **three-vfx.js** (+ an "Ambient FX" slider in ui.js Graphics). Two
GPU-animated `THREE.Points` clouds (flagged `_ew_ambient`), fully shader-driven
(layered sin/cos wander + per-particle firefly blink off `uTime` — no per-frame CPU
position writes; 2 draw calls total). Wiring:
- `_ambientTick(dt)` runs from `ThreeVFX.tick` (alongside `_rainTick`); builds lazily
  in battle when `bw()×bh()×tileSize` changes (key `_ambKey`), placing particles above
  per-tile terrain via `_rainTileTopY`. Motes ≈ area·1.1+30 (cap 420) at 0.25–2.3 ts
  above ground; fireflies ≈ area·0.45+12 (cap 180) hugging 0.2–0.95 ts.
- Day/night crossfade: own dt-lerped `_ambNight` off `body.dataset.cycle` (NOTE: the
  three-post light presets lerp per-FRAME at fixed 0.016 — under swiftshader they crawl,
  while this one uses real dt but is still bound by the renderer's 0.05s dt clamp).
  Motes opacity 0.5 → 0.125 at night; fireflies 0 by day → 0.95 at night.
- **Slider**: `ThreeVFX.setAmbientDensity(0..1)` (`ew_ambientFx`, default 0.6, 0=off).
  Density gates per-fragment via each particle's `aRand` → thins smoothly, no rebuild.
- Verified in-match: clouds build (8×8 → 100 motes + 41 flies), density 0 hides both,
  fireflies visible as glow specks when forced all-on (`uBlink=0` via scene traversal —
  a handy debug trick since blink keeps most dark in any single frame). 0 page errors.
- Gotcha: firefly colour reads cyan-green over blue stone (additive) — tune `colorA/B`
  in `_ambientTick`'s build opts if a warmer look is wanted.

## Unit facing + back/flank attacks + follow-ups (2026-07-02)
New tactical layer in **battle.js + three-renderer.js** (both on R2 → re-upload).
- **Facing model**: `unit.facing = {dx, dy}` normalized board-space vector (continuous
  360°; grid moves naturally quantize to 8 directions). Lazy default = toward nearest
  enemy (`getUnitFacing`). Setters: `doMove` (last path step), `doJump` (leap dir),
  `doAttack`/`doSpell`/`doComboAttack` (square up on target; self-casts keep facing).
  Exported on `GAME`: `getUnitFacing/setUnitFacing/getAttackArc/getFacingDamageMult`,
  `FACING_BACK_DMG_MULT` (1.25) / `FACING_SIDE_DMG_MULT` (1.10).
- **Arc rule** (`getAttackArc(attacker, defender)`, dot of attack travel dir vs
  DEFENDER facing): ≥0.70 → `'back'` (+25% dmg, **cannot be dodged or countered** —
  `doAttack` skips `rollEvasion` and the `rollCounter` gate); ≤−0.70 → `'front'`
  (no bonus); else `'side'` (+10%). Diagonal-behind counts as back (FFT-style).
  Applies to BASIC attacks (any range — arrows to the back get it too); spells/combos
  unaffected. Logs `🗡️ BACKSTAB!`/flank lines + floating text at impact.
- **Follow-Up Attack**: melee hit (d===1) that LANDS (not dodged, target survives)
  while an ally stands on the target's exact opposite tile (`target + (target−attacker)`,
  |Δz|≤1, not invisible/move-blocked) → that ally strikes free ~650ms later
  (counter-formula dmg ×facing mult, no AP, `XP_FOLLOWUP` 4, `_matchFollowUps`).
  Follow-up is itself facing-aware AND dodgeable from front/side — a pinned target
  facing its attacker eats an undodgeable backstab follow-up; one facing the ally can
  dodge it. Lives in `doAttack`'s impact callback right after the counter block.
- **Renderer (three-renderer.js)**: unit sprites **no longer billboard the camera** —
  `_updateUnitFacing()` (every frame, after `_updateBillboards` in renderFrame) yaws
  the sprite slab + a team-colored **wedge on the selection ring**
  (`_ew_facingIndicator` wrapper group; wedge tip = facing) to
  `yaw = atan2(f.dx, f.dy)`; while a walk tween runs the unit faces its current path
  segment. Sprites keep `_ew_billboard` (opacity/shadow sweeps) plus new
  `_ew_facingSprite` flag — the camera-billboard pass skips those. Bat swarms,
  ghosts, deployables still camera-billboard. `UNIT_SPRITE_DEPTH_PX` 10 → 8. The
  ring wedge is the ONLY facing cue (an earlier "BACK" text tag on the rear cap was
  dropped as too noisy).
- **X-ray silhouette self-paint fix (IMPORTANT — non-billboard side effect)**: the
  blue/red hologram shown when a unit hides behind terrain (`_ew_silhouette`,
  `depthFunc GreaterDepth`, "paint only where occluded") is NOT gated by an
  occluded flag — it relies purely on the depth test to hide itself. Once sprites
  stopped billboarding, a unit facing AWAY put its own extruded back cap in FRONT
  of the coincident silhouette plane, so GreaterDepth self-triggered and painted
  the hologram onto the unit's own back. Fix: the silhouette is now a child of the
  GROUP (not the yawing sprite) and `_updateUnitFacing` keeps it **camera-facing and
  nudged camera-ward of the slab** each frame (offset `UNIT_SPRITE_DEPTH_PX·(ts/128)
  + ts·0.02`), so the unit's own slab never occludes it — only real terrain
  occluders do. A fixed local-z offset can't fix this (the slab is symmetric around
  the plane, so one facing always self-occludes); the offset MUST be camera-relative
  (world), hence the reparent. Loses sprite bob/flip/shake inheritance on the ghost
  (cosmetic, acceptable). Don't reparent it back under the sprite.
- **Verified** (scratchpad facing-verify*.js / back-verify.js via LOCAL_ASSETS): arc
  table incl. diagonals + ranged; doMove sets facing; forced-RNG backstab = +25%, no
  dodge, no counter; front attack still dodgeable; follow-up fires (front-facing
  target dodges it, back-facing target can't); 8/8 sprites yawed, 8 wedges; after the
  polish pass — 0 BACK labels, silhouette reparented to group (8/8, offset in front),
  a unit staged back-to-camera shows clean art (no tint/text), 0 page errors.
  Screenshot recipe: `deviceScaleFactor: 2.5` context + clip around
  `ThreeRenderer.worldToScreen(x,y,40)` beats fighting the auto-zoom clamp.
- **NOT done / follow-ups**: AI (ainew.js/ai.js) is facing-blind — it neither seeks
  backstabs nor protects its rear (human players get a free edge; a scoring term for
  attack arc + end-of-turn facing choice would fix it). No UI to choose end-of-turn
  facing (FFT-style). Counters don't turn the defender around. `_spriteFlipX` travel
  flip still applies on top of facing yaw (only race move-sprites use it).

## Per-unit light sources restored (2026-07-03)
- `three-post.js` `rebuildUnitLights`/`_updateUnitLights` (+ constants `UNIT_LIGHT_*`):
  every alive unit carries a warm PointLight (0xffe0a0, dist 320, decay 1.6, 64 above
  the sprite's surface). Was night-only + static; users perceived it as "removed"
  because day rounds showed nothing and the night glow was subtle. Now: always built
  (day 0.45 / night 1.7 intensity, chosen per-frame off `body.dataset.cycle` so a
  mid-match day↔night flip needs NO structural rebuild), flickers, and re-anchors to
  the unit's current tile every frame (stored `unit` ref + `unitSurfaceY` fn), so the
  glow follows moves instead of waiting for the next `rebuildUnits()`.
- Wiring: `three-renderer.js` `rebuildUnits()` (~line 5071) calls
  `ThreePost.rebuildUnitLights(state.units, unitSurfaceY, tileSize)`; per-frame update
  runs inside `ThreePost.render()`. Cycle = `getCurrentCyclePhase()` (map.js): odd
  round day, even round night; the HUD render stamps it onto `body.dataset.cycle`.
- Probe trick used to verify: fast-forward to round 2 by zeroing each active P1
  unit's AP + `endUnitIfDone`, then keep pumping `maybeAdvanceTurn`/
  `maybeTriggerComputerTurn` — the HUD only stamps `dataset.cycle` while renders flow.
  `ThreeRenderer._scene` getter is exported for scene-graph inspection.

## Turret rework: laser-mark model + first-placement texture fix (2026-07-03)
Files touched: `three-renderer.js`, `three-vfx.js`, `three-vfx-effects.js`,
`battle.js`, `state.js`, `data.js`.
- **First-placement texture bug (turrets + 5G towers) FIXED**: three r128's
  `Texture.clone()` copies the `image` ref at clone time, so `_turretMetalTex`
  clones made while metal/aluminium.png was still downloading stayed blank forever
  (a SECOND placement forced a rebuild that cloned the now-loaded base — hence
  "placing another one fixes it"). Fix: `getTexture` now queues `onLoad` callbacks
  on in-flight textures (`_ew_pendingLoads`), and `_turretMetalTex` registers a
  callback that zeroes `_lastTurretSerial` → `rebuildTurrets()` re-clones once the
  pixels land. Same trap exists anywhere else that clones a maybe-unloaded texture.
- **Turret model/behavior now mirrors the Headshot laser mark**:
  - Renderer `_updateTurretAim()` (every frame, before `_updateLaserSightBeams`):
    each non-5G turret arm smoothly yaws toward the closest living enemy in
    Manhattan range (ties → lower HP, matching the shot's pick), using unit VISUAL
    positions so it rides walk tweens; fog-hidden meshes are never tracked. Locked
    targets get a red targeting laser from the muzzle — `_updateLaserSightBeams`
    was refactored to endpoint-based entries (`'tur:'+id` keys) shared with the
    sniper beams. `facingAngle` was REMOVED from `_computeTurretSerial` (renderer
    owns aim; serial rebuilds would fight the per-frame rotation); arm yaw is
    carried across hp-change rebuilds. World yaw convention: `atan2(dxWorld,
    dzWorld)` points local +Z; tile-space `facingAngle` converts via
    `atan2(cos θ, sin θ)` — the old `-facingAngle` mapping was simply wrong,
    which is why arms never pointed at targets.
  - New arm build: metal-clad housing + twin barrels with muzzle collars + red
    emitter lens. Barrels/lens live in a nested PITCH group (`g._ew_pitch`, the
    trunnion at `g._ew_pivotUp` above the group origin) that tilts up/down at the
    target's chest (`rotation.x`, NEGATED — positive x-rotation tips +Z down in
    three.js; clamped ±1.45 rad so near-vertical shots at close flyers still
    align). The laser origin is computed ON the pitched barrel axis
    (`_ew_muzzleFwd` along yaw+pitch), so beam and barrels are collinear — dot
    product of (pivot→lens) vs (pivot→laser-dot) measures 1.0000 on ground
    targets, 0.9994 vs a bobbing flyer.
  - Battle: turret damage MOVED from turn-start (`processTurnStartTowerDamage`,
    now a no-op passthrough) to the end-of-round sequence — `processTurretVolleys`
    runs right after `processDelayedSpellDetonations` in `maybeAdvanceTurn` (one
    extra `});` in that closer stack). Camera to the sight line → `_turretBlast`
    beam (now `laser-red` sprite, added to three-vfx.js tints+gradients; impact
    swapped to laser-red slashes + embers) → damage. Old `processPlayerTurrets`
    (dead code — never called) was deleted. `_turretBlast` S-map now also has an
    `impact` mapping.
  - Headshot detonation (`_detonateDelayedSpell`, state.js) now plays a hit: a
    themed beam down the sight line + `fire('impact','headshot')` (muzzle flash /
    steel sparks / blood — the mapping existed but was never fired on the delayed
    path) + `playSfx('gun')`.
- Drive-by fog fix: turret visibility checked `turret.player` (undefined — turrets
  store `owner`), so your own turrets could vanish under fog.
- **Verified** (scratchpad verify_turrets.js via LOCAL_ASSETS, 12/12 checks): metal
  sprite delayed 4s via a route registered AFTER installAssetCache (last route wins;
  `route.fallback()` chains to the cache) → first turret self-heals its texture;
  arm yaw correct for 3 enemy positions; turret + sniper lasers coexist (probe
  `scene.children` name `laserSights`); round-end volley fires + damages; headshot
  lands with impact; barrel/laser collinearity + pitch-up vs an elevated flyer
  (test hack: `SKY_RACES.push(mark.race)` then `mark.z = getHeightAt(x,y)+3` —
  plain `unit.z` is IGNORED by `unitSurfaceY` unless `isUnitAirborne`, i.e. the
  race canFly); 0 page errors. Gotchas: freeze BOTH controllers to 'local' or
  live AI moves units mid-assert; teleporting units OFF-BOARD kills the render loop
  (`_getSubmersionDepth` throws on undefined terrain and `setAnimationLoop` dies —
  symptom: frozen arms, no lasers, one 'replace' pageerror); swiftshader runs ~3fps
  so lerp-settle waits need ~2.5s; zoom via `state.userZoomScale = 2.4` +
  `camera.snap({x,y,zoom})` (plain `camera.moveTo` zoom gets clamped/reset).

## Competitive balance pass #1 (2026-07-03)
Full audit of SPELL_LIBRARY (73), RACE_ABILITIES (~370), the mana formula, and the
combat engine. Key structural facts discovered (don't rediscover these):
- **All spell `cost:` fields are dead** — `computeSpellManaCost` (data.js ~6995)
  overwrites every cost at load. Balance mana costs by fixing the FORMULA or the
  raw fields, never the `cost:` numbers. `manaCostOverride` exists but is unused.
- **There are no cooldowns anywhere.** MP+AP are the only limiters. Only
  `oneRevivePerUnitPerMatch` and `maxActivePerCaster` (deployables) restrict reuse.
- **The 200-pt spell budget is dead code**: `getEffectiveEquipCost`/`getLoadoutPoints`
  are stubbed to 0 (battle.js ~8916); `maxCrossClassSpells:6` is never enforced on
  hand-built loadouts; Freelancer can natively equip anything (map.js ~5903).
- **Stun only blocks movement** (blockMove) — stunned units still attack/cast/item.
  `blockAction` is referenced by reshape/altitude code but no status defines it.
- **guaranteedCrit is flavor-only** — spell path never applies a crit multiplier
  (only the AI estimators assume 1.5x). Spells never crit or get dodged at all.
- Statuses NOT in `getStatusApplyChance`'s table applied at 100% (now expanded).

Changes applied this pass (data.js + battle.js + state.js):
- Hard-CC durations capped: empBurst silence/jam 2→1, mindShatter silence 2→1,
  pirate Anchor stun 3→1, succubus Charm 2→1, anubis Canopic jam 3→2, mermaid
  Siren Song 2→1. Rule going forward: hard CC (stun/charm/sleep/freeze/silence)
  never exceeds 1 round from a single cast.
- freeEnergy: 40→20 MP/ally and the caster is now EXCLUDED (battle.js) — it was a
  net-positive team mana printer (cast 35, team gained ~160).
- Mana formula blind spots fixed: cross/line/barrage kinds now priced as AoE;
  executePct, teleportAnyUnit, unholyBonus/actedTargetBonus/repeatDmg/lumberCap/
  sneakBonus now priced; per-status `chance` discounts; hard-CC duration scaling
  steepened (0.55→0.9/turn); protect 14→20, invisible 9→12, stealSpell 10→18 pts.
  Result: Divine Judgment 35→65 MP, Requiem 30→50, Atomic Breath →55, hostile
  Teleport 15→25, Walk the Plank →65 (execute also 30%→20%).
- Damage outliers: deadEye 256→200, sneakSlash 224→176, timberStrike lumber cap
  +300→+120. Shadow Lunge reworked into the Agent's tactical engage: 128/48 dash
  → 80/24, now applies marked(+40):2 + slow:1, spellType unholy→tech.
- Race revives (necromancer/valkraye) now `oneRevivePerUnitPerMatch`.
- Smoke Screen ally invisibility 2→1 (zone already re-applies each round inside).
- Basic-attack double-count bug fixed: `getEffectiveAttackBonus` was added in the
  attack roll (battle.js ~19698) AND again in `applyDamageToUnit` (~8218) — every
  chaos/killstreak/terrain ATK bonus counted twice for basic attacks.
- Status resist table expanded (state.js): charm/sleep/freeze/sirenSong/stagger/
  slow/glare/discord are now resistible (were guaranteed).
- Stats: chosen one trimmed (mp 238→225, mdef 52→48, int 76→72, spd 11→9);
  homosapien Adrenaline Rush buffed (30% heal, cleanse 2, +1 SPD); faction
  bonuses rebalanced (chaos atk 16→12, space armor 5→8, time heal 24→32).

Open (bigger) recommendations — see the balance-pass chat report: real cooldown
system, enforce the spell-point budget + cross-class cap, make stun block actions
(or rename it Pin/Snare in UI), terrain self-pillar counterplay (reshape needs
LoS-reachable cap or erosion), invisible units shouldn't contest objectives,
race-kit size normalization (kits run 1→8 abilities), spawn protection round.

## Competitive balance pass #2 (2026-07-03) — budget, cooldowns, smash terrain,
## stealth-vs-objectives, spawn guard, AI facing
Files touched (ALL must go to R2 together): **data.js, battle.js, state.js,
map.js, hud.js, ui.js, ai.js, party-builder.js**. Verified via scratchpad
probe (LOCAL_ASSETS route interception): 16/16 checks + 150s auto-sim soak,
0 page errors. User's design answers: stun stays move-only (stun+silence+
stagger together ≈ full stun by design); race-kit normalization deferred.

1. **Slot-based loadout budget (LIVE — replaces the dead 200-pt budget).**
   Every spell occupies **1–3 of the 8 spell slots** (`SPELL_SLOT_MAX`).
   - `getSpellSlotCost(spell, cls?, secJob?)` in **data.js** (exported on
     window): derived from the computed mana cost — `>=60 MP → 3 slots`
     (only the ~16 apex spells: Nuke/Meteor/EMP Burst/Judgment/Overgrowth/
     Dragonfire/…), `>=35 → 2`, else 1. Game-warping utility (grants
     protect/invisible, revives, encore, stealSpell) floors at 2. Explicit
     `spell.slotCost` overrides. Cross-class picks (not native to main job,
     secondary job, or race; Freelancer counts all native) cost **+1 slot**,
     capped at 3. Distribution: 250×1 / 179×2 / 16×3.
   - Enforced at: party-builder `toggleSpell`/default/randomize fills (shows
     ◆ pips per row + used/8 header, red OVER BUDGET row), map.js
     `createUnit` (graceful `trimSpellIdsToSlotBudget` — earlier picks kept,
     non-fitting later picks skipped, old saved parties never brick),
     battle.js `randomSpellLoadoutForClass` + both preferred-fill paths +
     `_doAutoFill` + `learnSpellForUnit` (level-ups), state.js
     `applyRandomSpellsAndSecJob`. `getEffectiveEquipCost`/`getLoadoutPoints`
     un-stubbed (now slot-based).
2. **Sparse cooldowns.** `spell.cooldownRounds` (data.js baseline pass, ~35
   spells): protect/invisible granters 2, stealSpell 3, encore 2, nukes with
   cost ≥80 MP 2. Cast stamps `unit._spellCooldowns[spell.id] = state.round +
   cooldownRounds` (round-stamp, nothing ticks). Gate lives in
   **`canAffordSpell`** (battle.js) so HUD graying, both AIs and doSpell all
   inherit it; doSpell also logs "⏳ X is on cooldown for N more rounds";
   hud.js shows `⏳ CD N` as the row reason. `getSpellCooldownRemaining` on
   GAME. This kills perma-protect/perma-invis without touching power.
3. **Smash terrain.** `_tileIsSmashable(x,y)` (battle.js, exported): raised
   column (h>0) with an exposed face (a cardinal neighbor lower) and no
   unit/tree/building. Basic attack knocks it down 1 level (`smashTerrainAt`,
   removeBlockAt + grid/chunk/panel invalidation + occupant z-fixup).
   Range is measured to the column FACE at the attacker's height
   (min(colH, unit.z), mirrors the building-wall rule in doAttack) so melee
   can smash tall pillars beside them. Still listed in `_getAttackValidTargets`
   (kind:'terrain', sorts after units like trees — the AI and move-then-attack
   depend on it), but 2026-07: HIDDEN from the player-facing menus. The player
   path is now **right-click-hold** (see "Right-click-hold demolition" below);
   hud.js filters kind:'terrain' out of the attackTargets submenu and the tile
   quick-menu no longer offers "Smash Terrain".
4. **Stealth vs objectives.** `channelNexus` (ui.js) clears `invisible`
   (contesting breaks camouflage); CTF flag pickup clears it (battle.js
   checkFlagPickup); `applyStatusPayload` refuses to apply `invisible` to a
   flag carrier; `processNexusIncome`'s enemyInZone ignores cloaked units
   (can't dispute ground while hidden).
5. **Spawn Guard.** New STATUS_DEFS entry `spawnGuard` (`damageTakenMult:
   0.5`) + general `getStatusDamageTakenMultiplier` applied in
   applyDamageToUnit (all damage types, after armor, before shield). All 3
   respawn branches in map.js `processRespawns` grant `{spawnGuard:1}` —
   respawn happens AFTER the round's status tick, so it lasts exactly one
   full round. Kill credit: `_lastDamageSourceRound` stamped on damage; the
   killer fallback ignores `_lastDamageSource` older than 2 rounds (ancient
   chip damage no longer earns environmental kills).
6. **AI facing.** ai.js `scoreAttacks` + `scoreMoveToAttack` multiply by
   `getFacingDamageMult(getAttackArc(...))` (+30 flat for a back arc since
   backstabs are undodgeable/uncounterable); `scoreMoveToAttack` passes the
   HYPOTHETICAL tile `{x,y}` as attacker (getAttackArc only reads x/y). All
   three explicit turn-end sites in `aiTakeTurn` call `_faceNearestEnemy`
   (setUnitFacing toward nearest visible enemy) so the AI stops leaving its
   back open. ainew.js untouched (it delegates scoring to ai.js).

## Zodiac sky system (2026-07 session)
The zodiac/celestial layer got a full visual pass across three-renderer.js,
state.js and hud.js:
1. **Nameplate badges.** `_createPlate`/`_buildClonePlate` embed two always-
   present spans in `.tp-name`: `[data-zbadge]` (unit's zodiac glyph, ignites
   gold via `.tp-zodiac-on` while `getZodiacBonus(u).active`) and
   `[data-evbadge]` (sky-event icon, pulses via `.tp-skyev-on` while
   `getSkyEventBonus(u).active`). `_updatePlateSkyBadges()` (render loop,
   keyed on `activeZodiac|skyEvent.type`) live-toggles them. HUD MatchMeta
   zodiac chip glows (`.ew-zodiac-blessed`) when any living unit matches.
2. **Constellation wheel.** The dome shader's old node-dots/random cluster
   were replaced by real geometry (`_initZodiacWheel` in three-renderer.js):
   12 authored constellations (`_ZW_CONST`) on a camera-anchored ring at 26°
   elevation, faint rim + hub dots + glyph seals; the ACTIVE sign burns gold
   with its star-lines drawn. On a sign change the whole wheel ROTATES the
   new sign into the prime slot (azimuth 0 = yaw-0 camera) — API:
   `ThreeRenderer.getSkyShot(kind)`, `playZodiacReveal({rotMs,drawMs})`,
   `playSkyEventReveal(type)`. A 9s auto-fallback fires the reveal if the
   cinematic never does (auto-sim / banners skipped). New sky events are
   HELD out of the dome (`_envReadState`) until revealed, same 9s fallback.
3. **Sky cinematic.** `showAnnouncementBanner` (state.js) routes kinds
   'zodiac'/'sky' through `playSkyCinematic`: pauses the shot clock, flags
   `camera._busy`, `camera.moveTo` cranes tilt past 90° (getSkyShot ≈122°),
   fires the reveal, flashes the banner mid-tableau, then eases back to
   `camera._restTilt/_restYaw` and calls onDone (hard 9.5s safety net).
   Falls back to the plain banner when animations/camera/renderer are off.
4. **Testing trick.** `USE_ASSET_CACHE=1 LOCAL_ASSETS=three-renderer.js,
   state.js,hud.js node playtest.js …` serves repo-local copies of R2-hosted
   scripts (asset_cache.js) — the ONLY way local edits run in the harness.
   Screenshots stall seconds under swiftshader: time assertions IN-PAGE
   (e.g. waitForFunction on `#announcementBanner.visible`), never by sleep
   +screenshot cadence. Force a zodiac shift in-page:
   `state.zodiacOffset++; checkZodiacRotation(); showNextAnnouncement(()=>{})`.

## Right-click-hold demolition + side-face picking + wall-mounted wards/torches (2026-07-03)
1. **Side-face picking fixed.** `ThreeCamera.screenToTile` (three-camera.js)
   used a bare `floor(hit.point)`, so a click on the EAST/SOUTH wall of a
   raised cube landed exactly on the tile boundary and resolved to the
   NEIGHBOUR. Now the hit point is pushed a hair INTO the surface along the
   face normal before flooring — every face resolves to the struck cube. The
   result also carries `faceNX/faceNY/faceNZ`, `isTerrainHit` (closest hit was
   terrain, not a prop — prop meshes get tagged `_ew_objHit`), and, when a
   horizontal-normal hit straddles a tile boundary, `isSideFace` +
   `sideTileX/sideTileY` = the open tile IN FRONT of the struck wall.
   three-renderer stashes every resolved pick on **`window._ewLastPick`**
   (`_stashPick`) for the consumers below.
2. **Right-click-hold demolition (replaces menu smash).** battle.js:
   `beginTileDemolishHold(x,y,clientX,clientY)` / `cancelTileDemolishHold`,
   `TILE_DEMOLISH_HOLD_MS = 2000` (all on GAME). Right-mousedown on the board
   canvas (three-renderer `_onMouseDown`) starts it in battle phase. Holding
   right-click ~2s on a smashable column OR choppable tree fills a translucent
   conic-gradient dial (`#demolishHoldDial`, fixed at the cursor, 🔨 center)
   then fires plain `doAttack(unit, x, y)` → the existing smash/chop branch
   (1 AP, range/LOS enforced via `_getAttackValidTargets`). Cancels on: mouse
   up, >6px pointer move (that's the right-drag camera pan — both coexist),
   window blur, or any mid-hold validity change (re-validated every rAF).
   Out-of-range / no-AP right-clicks on a destroyable tile show floating text;
   other tiles stay silent (pan gesture). Menus: hud.js attackTargets filters
   `kind:'terrain'` rows and the tile quick-menu "Smash Terrain" entry is gone
   (Chop Tree kept — single row, and trees also work via the hold).
3. **Wards hang on cube walls (Minecraft style).** `doWard` (ui.js): when the
   click that targeted the ward hit a cube SIDE face (`window._ewLastPick`
   matches the target tile, `isSideFace && isTerrainHit`, cube taller than the
   front tile, human player only), the ward is REDIRECTED to the open tile in
   front of the wall and stores `wallD4` (0=N 1=E 2=S 3=W = which neighbour it
   hangs on). `_buildWardTorch(w)` (three-renderer, now takes the ward object)
   applies the same wall transform as editor wall torches; `wallD4` is in the
   deployable serial so rebuilds notice.
4. **Editor torches auto-wall-mount.** `_mePaintCell` (map.js): stamping a
   torch while the click hit a cube side face places the entry on the tile in
   front of that face with `leaf:'wall'` and rot aimed back at the wall —
   no manual Mount+Rotate dance. Top-face clicks keep the palette mount.
5. **Verified** via scratchpad Playwright harness (LOCAL_ASSETS trick): pick
   sweep invariant (side picks always resolve to the taller cube), API + REAL
   right-mousedown hold→smash (height −1, AP −1), move-cancel, menu filtering,
   ward redirect + wallD4, editor wall-stamp, AI smoke run. NOTE for tests:
   freeze the game first (`controllers={1:'local',2:'local'}`, clear
   autoPlayers, force `_blitzActiveUnitId`) and allow ≥3.5s for the 2s hold —
   rAF ticks are slow under swiftshader.

## End-of-round camera director + turn-handoff angle reset (2026-07-04)
User ask: turn-switch pans must always settle at a normal tactical view; the
end-of-round sequence must be one clean, fixed-order camera tour (pan to DoT
victims, turrets get their own action beat, follow the storm vortex, keep the
zodiac/celestial sky crane, frame everything relevant).

**Architecture (battle.js, near `showEndOfRoundOverview`):**
- `eorFocusCamera(x, y, {zoom, duration})` — THE one move every EOR beat uses:
  pan to the point at `camera._restTilt/_restYaw` (the player's resting 2.5D
  angle) and one shared tour zoom. Never re-angles.
- `getEorFocusZoom()` = `getDefaultZoom() * 1.3` (EOR_FOCUS_ZOOM_MULT), user
  wheel-zoom always wins.
- `_eorPhaseLabel(text)` / `_eorPhaseLabelHide()` — small top-center chip
  (`#eorPhaseChip`, inline-styled, lazily created) naming the current beat
  ("End of Round — Status Effects / Turret Fire / Storms / …"; buffered
  round-start groups show their own labels). Hidden by `showRoundBanner` and
  at the end of `playBufferedRoundEvents`.
- All four are exported on `window` — state.js beats (detonations, storms,
  buffered events, weather announcement) call them via `typeof` guards.

**Canonical EOR order** (documented in `maybeAdvanceTurn`, fixed every round):
overview → status ticks (dive per unit, back to overview) → field effects
(zones/seeds/spawn-zones; 1 unit → dive, several → overview) → delayed
detonations (dive each) → turret volleys (per shot: camera on the TURRET
760ms like a unit activation, then glide to the sight-line midpoint as the
beam fires) → homing storms (focus vortex → glide with it → strikes land) →
regen overview → Round banner → buffered round-start groups (terrain
lava/drowning, weather ticks, respawns — each gets a labelled dive via
`_reGroupFocal`, fog-gated) → announcements (weather spawns pan to the
stashed `state._lastWeatherSpawnTiles`; zodiac/sky events keep the
`playSkyCinematic` crane-up — untouched) → pending earthquake (frame
epicentre 440ms BEFORE the shake) → first unit's activation pan.

**Turn-handoff fix:** `_continueBlitzWithUnit_impl`'s AI and REMOTE branches
now pass `tilt/yaw` (pre-cine view if pending, else rest) into the activation
`focusBoardCameraOnTiles` and consume `_preCineView` — previously only human
`selectUnit` did this, so enemy streak → next AI unit could inherit a craned
cinematic pitch. This does NOT touch the in-action cine cam (see the
"REVERTED — DO NOT REDO" section above; the action shot itself is untouched).

**Testing local camera edits** (R2 serves the live scripts, repo edits don't
load by default): `USE_ASSET_CACHE=1 LOCAL_ASSETS=battle.js,state.js` with the
asset cache route hook. Smoke recipe that exercises EOR with ANIMATIONS ON:
start a VS-CPU match, then `st.controllers={1:'ai',2:'ai'};
st.autoPlayers={1:true,2:true}; st.devSimSpeed=4;` (devSimSpeed scales
`actionMs` WITHOUT devAutoSim's visual skipping) and kick
`maybeTriggerComputerTurn()`. Playwright here needs
`executablePath: '/opt/pw-browsers/chromium'` (registry download blocked).
With animations on, one 4v4 round on 12×12 takes >150s — use an 8×8 map card.

## Map-editor Play Test overhaul (2026-07-04) — gaps, action menu, pause, 45° rot, SFX
User reports: playtest fills empty blocks with lava (z0 lava spread into every
authored gap), playtest "breaks" with no action menu, wanted pause/song-change in
the editor, 45°-snapped rotation, and editor SFX. All fixed; files touched:
**map.js, ui.js, profile.js** (all on R2 — re-upload together).

1. **Gap fill (map.js).** `fillVoxelsDown` + `buildColumnsFromVoxels` filled
   missing z-levels with `col[0].terrain` outside the editor phase → lava floor
   solidified every bridge/overhang column at match time. New
   `_authoredVoxelGapsArePreserved()` (phase 'editor' OR activeGameMode
   `_custom_editor`/`_custom_community`) makes both passes fill with `'void'`
   (renderer already skips void bands; solid-mode rendering unchanged).
2. **Walk-under (map.js `getWalkableSurfaces`).** Now filters out `void` blocks
   before computing surfaces → a grass floor under a z3 bridge yields surfaces
   `[0,3]`: units can walk under AND stand on top. canOccupy3D still blocks
   standing on impassable block tops (lava etc.) via the unfiltered getBlockAt.
3. **Action menu / "playtest breaks" (map.js `_mePlayTest`, profile.js community
   loader).** `state.controllers[1] = CTRL.HUMAN` — **CTRL has no HUMAN key**
   (LOCAL/AI/REMOTE only) → P1 controller was `undefined`, engine never treated
   P1 as human, React ActionMenu never rendered. Fixed to `CTRL.LOCAL`. (Same
   bug class as the shot-clock note above — grep for CTRL.HUMAN when touching
   controllers.) NOTE for probes: the React action menu renders **divs, not
   <button>s** — assert on `reactHudRoot.textContent` containing 'END TURN'.
4. **Unpainted tiles were invisible holes in playtest** — `_mePlayTest` exported
   empty voxel columns; the renderer draws nothing for an empty column while
   boardTerrain said 'grass'. Now exports the same `[{z:0, terrain}]` "for show"
   base `_meSyncToState` uses, so playtest matches the editor view.
5. **`_custom_community` maps** never entered the custom-board branch in
   `applyGameMode` (checked `_custom_editor` only) → heights/voxels/objects/
   monuments were dropped. Branch now accepts both ids.
6. **Pause menu in editor (ui.js + map.js).** Esc (and a new ⚙ header button)
   toggles the pause menu while `state.phase === 'editor'`; Match tab hidden
   there (defaults to Audio), subtitle "🗺 Map Editor". New **Song Select**
   jukebox in the Audio tab (`_buildPauseTrackList` + `window._pausePlayTrack`)
   lists every music track; battle keys picked there also seed the shuffle bag.
   `skipBattleTrack` now also works in the editor phase; `_meEnterDioramaEditor`
   sets `audioUnlocked` + `syncMusicToState()`.
7. **45° rotation snap (map.js `_meSetRotValue`).** All rotation inputs funnel
   through it — dial drag, slider (now step 45), nudge buttons (now ±45/±90),
   R/Shift+R (now ±45) — and it rounds to the nearest 45°.
8. **Editor SFX (map.js `_meSfx`).** Palette picks `uiCursorFocus`, tools
   `uiButtonConfirm`, tabs/undo/redo/dial `uiCursorMove`, paint/raise `moveStep`,
   object/monument place `itemThrow`, erase `block`, spawns `uiButtonConfirm`,
   Play Test `uiConfirm`. playSfx's built-in cooldowns stop drag-paint spam.
- **Verified** via scratchpad `verify_editor.js` (LOCAL_ASSETS=map.js,ui.js,
  hud.js,battle.js,state.js,audio.js,three-renderer.js,profile.js): 13/13 —
  rot snap 137→135 / 10→0, pause+jukebox in editor (31 tracks, track switch),
  battle starts with controllers {1:'local',2:'ai'}, bridge column gap = void,
  surfaces [0,3], unpainted tile has z0 grass, action menu renders for P1,
  0 page errors. Screenshot: bridge floats with lava glow visible beneath.

## Horologe action-menu carousel redesign (2026-07-04) — hud.js, battle.js, state.js
User asks: cohesive Persona-style menu, selected button centered+bigger with
neighbours fading out, scroll-wheel cycling, no gap to the clock, instant hide
during walk/spell/camera animations, camera zoom disabled over the menu, crown
"stopwatch" BACK button, submenus matching the main style, bonus AP in green.
All shipped; files touched: **hud.js, battle.js, state.js** (re-upload together).

1. **Carousel drum (hud.js `HorologeMenu`/`HorologeBlade`).** Root blades no
   longer fan at fixed HRLG_ANG angles; `_hrlgSlot(offset)` maps the wrap-around
   offset from the selected index to angle/opacity/scale: center = 3° o1 s1.13,
   one faded blade above (-17°), two below (21°/36°), everything else parks at
   o0. Selection tracked by blade ID (`selId`) so cost/AP re-renders don't jump
   the drum; resets per `unitKey` (unit id). Blade slide-out starts at
   margin-left 88px, UNDER the clock bezel (hub z-index 8 > fan z 2) — no gap.
2. **Wheel = cycle, never zoom.** Native non-passive `wheel` listener on
   `.hrlg-rig` (React onWheel can be passive) preventDefaults + stopPropagations
   with a 90ms notch throttle; state.js's board-zoom wheel handler early-returns
   for targets inside `.hrlg-rig/.hrlg-panel/.hrlg-hub/.hrlg-crown` (no
   preventDefault → panel lists still scroll natively). Clicking a dim
   neighbour rotates it to center (deliberate: no accidental END TURN); only a
   center click fires. The minute hand winds 30°/notch.
3. **Instant hide (hud.js `useMenusHidden` + battle.js `GAME.boardBusy()`).**
   `boardBusy()` mirrors `_waitForAnimationsThen`'s signals: walk flag,
   cinematic, `_dying`, hit/heal flashes, projectile layer, ThreeRenderer
   .hasActiveAnims(), ThreeVFX.hasActiveParticles(), camera.isBusy().
   `_setWalkAnimActive()` mirrors the walk flag onto `state._walkAnimActive`
   (online.js already does this for remote walks) and dispatches
   `ew-state-change` so the hide is same-frame. useMenusHidden re-renders only
   on hidden↔shown transitions (110ms boolean poll + 180ms linger to stop
   strobing). Confirm-clicks (target row 2nd click, enemy quick-cast, END TURN)
   call `window._hrlgNoteAction(ms)` → hides before engine flags even flip.
   ALL four menus (ActionMenu, SubMenu, EnemyActionMenu, TileActionMenu) take a
   `hidden` prop from ReactHUD.
4. **Crown BACK (hud.js).** `.hrlg-crown` stopwatch pusher at 12 o'clock; `live`
   whenever view≠root or an actionMode is armed; click = handleBackAction + the
   minute hand unwinds. The '← Back' rows were REMOVED from every submenu;
   panels instead get a ‹ chip in the header (`.hrlg-panel-back`) + footer hint.
5. **Panel chrome unified.** `.hrlg-panel` CSS now owns the material (blade
   gradient, faction spine via `--hfc` inline vars, angled clip, `.hrlg-panel-
   head/-foot/-stem`); SubMenuPanel, EnemyActionMenu and TileActionMenu all use
   it — pass `'--hfc': fc` etc. inline when adding a new panel.
6. **Bonus AP.** Pips past base 3 (`UNIT_MAX_AP`) get `.bonus` → green #6ee2a8;
   the max number renders as its own span, green when maxAP>3 (x/4, x/5).
7. **CSS gotcha:** blade entrance anim must be `animation-fill-mode: backwards`
   NOT `both` — a filling animation overrides the transform/opacity transitions
   and the drum snaps instead of gliding. Erupt keyframes end on `var(--o)`.
8. **Playtest-harness gotchas (verify scripts in scratchpad):** headless Chrome
   intensive-timer-throttling clamps setInterval to ~1Hz after ~5min — launch
   with `--disable-background-timer-throttling --disable-backgrounding-occluded-
   windows --disable-renderer-backgrounding`. Do NOT spam maybeAdvanceTurn while
   waiting for the menu: each call re-enters `_continueBlitzWithUnit` → banner/
   camera busy loops forever and the menu (correctly) stays hidden. Just wait;
   assert on `GAME.boardBusy()===false && document.querySelector('.hrlg-rig')`.
- **Verified** via scratchpad verify_menu.js/verify_menu2.js with
  LOCAL_ASSETS=hud.js,battle.js,state.js: carousel cycles (Attack→Combo→…→END
  TURN wrap), zoom unchanged after wheel-over-menu, Abilities/Items/More panels
  + enemy/tile quick menus all in horologe chrome with live crown, crown returns
  to root, menu hides ≤1 frame after doMove/END TURN and returns ~1.9s later
  when the board settles, AP shows ◆◆◆ gold + ◆◆ green and "5/5" with green max,
  0 page errors.

### v2 (same day) — straight drum + EVERY menu is the carousel (hud.js only)
User feedback on v1: rotated blades "look like eyelashes"; submenus were still
"plain boring boxes". v2 (only hud.js changed; battle.js/state.js unchanged
from v1):
1. **Straight stack hugging the bezel.** Blades no longer rotate. `_hrlgSlot`
   maps carousel offset → `--tx/--ty` translate: rows stack at 44px pitch and
   each row's left edge follows the circle (`tx = √(97² − ty²) − 14`), so the
   selected center row rides the equator and protrudes furthest. Same
   fade/scale slots (1 above, center big, 2 below).
2. **One carousel for EVERYTHING.** SubMenu, SubMenuPanel, TargetRow,
   EnemyActionMenu, TileActionMenu components are DELETED. ActionMenu now
   builds blade lists per view via `_hrlgSpellBlades/_hrlgItemBlades/
   _hrlgMoreBlades/_hrlgSwitchBlades/_hrlgPingBlades/_hrlgOrientationBlades/
   _hrlgTargetBlades/_hrlgEnemyBlades/_hrlgTileBlades` — all render through
   HorologeMenu/HorologeBlade. The quick-menu executor + 3D move-arrow
   previews moved to module scope (`_fireEnemyAction`, `_showMoveArrowPreview`,
   `_clearMoveArrowPreview`, `_predictTargetShove`, `_actionPlanArrowColor`);
   `_computeEnemyActions`/`_computeTileActions` unchanged.
3. **View tab.** `.hrlg-view-tab` — a skewed banner riding the top-right of
   the bezel — names the open view (✦ ABILITIES 6/6, ⌖ CYBORG 100% 9t,
   ⬚ Tall Grass F10·h6·1t) so you always know where you are.
4. **Blade item model** (HorologeBlade): `power{v,color}`, `mp`, `cost` (AP
   pips), `count`, `meta{text,color}`, `note` (amber MOVE→CAST), `sub` (red
   reason), `check` (pending ✓), `hint`, `iconColor`, `forceLive`, and
   per-item `fire/hoverIn/hoverOut` (tooltips + range/arrow previews).
   Target pickers keep the two-click confirm: first click centers + ✓,
   second fires (with instant menu-hide).
5. **Rich detail lives in the hover tooltip** (showSpellTooltip) — center-
   hover a spell blade to see desc/range/status like the old cards.
- Verified same harness: root drum straight + hugging (tx 83/72/27 at
  ty 0/±44/±88), items "❖Items2", more "…More8" (Guard centered, 2 AP hint),
  enemy quick "⌖Cyborg 100% 9t" with Dead Eye + dmg previews + reasons, tile
  "⬚Tall Grass", END TURN instant hide, 0 page errors.

### v3 (2026-07-04) — no-wrap ladder, verb order, type badges, red crown, pushers, vitals (hud.js only)
User feedback on v2: wrap-around confusing, verb order scrambled, BACK too
subtle, special actions buried in More, type badges missing from spells, wanted
HP/MP under the watch. All shipped; ONLY hud.js changed:
1. **No wrap.** `_hrlgOffset(i, sel)` is now plain `i - sel` (ladder, not loop);
   `cycle()` clamps at 0/len-1 and plays a 4px translateY bump on the rig at the
   ends. `_hrlgSlot(off, rowH)` shows a symmetric window (±2 rows, op .5/.22)
   and takes a row pitch (44 normal, 58 for badge rows). `▲/▼ N MORE` markers
   (`.hrlg-more-ind`, inline `top` from ±2.55·rowH) + `⭥ sel/len` readout in
   `.hrlg-scroll-hint` show off-window items.
2. **Root order is declaration order** — Move › Attack › Abilities › Combo ›
   Items › More › END TURN. HRLG_ANG + the angle sort are DELETED.
3. **Crown = big red arrowed BACK** (◀ in the cap, "◀ BACK" label, #ff5e70
   family). Same live/pulse behavior.
4. **Bezel pushers** (`.hrlg-pusher`): ActionMenu builds `pushers[]` (Channel
   Nexus ⬡ cyan / Detonate 💣 red / Enter Building 🛗 amber) ONLY when usable
   right now; HorologeMenu mounts up to 3 at bezel angles −33°/−63°/+33°
   (slot math inline, hub center 103,240 in rig coords), root view only. They
   pulse + ring-ping; click strikes the clock hands onto the pusher's angle
   then fires. Actions stay duplicated in More.
5. **Move+action-aware greying**: Attack uses `attackHasReachableTarget` →
   stays lit with an amber MOVE→ATK note; Abilities root blade greys (new
   `.ghost` class = grey but clickable via forceLive) when `abilSub` set.
6. **Type badges on spell blades**: `badges[]` on the blade item → `.tall`
   blade (54px) with a second `.hrlg-badges` row: spellType chip
   (typeBadgeStyleFor), PHYSICAL/MAGIC/UTILITY (spellDeliveryBadge),
   ⚔ MELEE / ⤢ RANGED (spellRangeBadge), plain RNG n + T·tier.
7. **Vitals** `.hrlg-vitals` HP/MP bars (green/amber/red HP tint, cyan MP)
   between the AP row (b102) and the mode line (moved b82→b56).
8. **Keyboard**: ArrowUp/Down cycles, Enter fires center blade (disabled in
   aim views); listeners guard INPUT/TEXTAREA/SELECT focus.
- Verified via scratchpad menu_visual_test.js (LOCAL_ASSETS=hud.js): 9 down-
  scrolls stop on END TURN (no wrap), 9 up-scrolls stop on Move, ArrowDown×2
  = Abilities, badge row text "HUMAN PHYSICAL ⚔ MELEE RNG 1 T·I", crown click
  → root, forced st.bombs → 1 DETONATE pusher at 11 o'clock, vitals 913/913 +
  250/250, mode label intact, 0 page errors.

### v4 (2026-07-05) — inline badges, SMT description bar, HUD scale setting (hud.js + ui.js)
User feedback on v3: type badges too tiny at 1080p, hover-tooltip disliked,
whole clock menu too small on desktop / too big on phone. All shipped:
1. **Badges are INLINE with the name now.** `.hrlg-2line`/`.hrlg-line1` are
   GONE — badge blades are single-row: glyph · name (flex:0 0 auto, never
   shrinks, maxWidth 220) · `.hrlg-badges` (shrinks/clips first) ·
   `.hrlg-spacer` · right chips. Badge font 11px pad 2px/8px (was 7px) via
   `_hrlgSpellBadges(sp, cat, compact)` — shared builder; compact=true (type
   chip only) used by the enemy/tile quick menus, which now ALSO carry badges
   + `spell:` on their blades. `.tall` blade = 46px × 560px wide, pitch 52.
2. **SMT-style description bar** replaces the mouse-follow tooltip.
   `#ew-spell-descbar`: fixed bottom-center strip (min(1160px,96vw)), black
   fill + gold/holo-blue 1px hairlines, both fading at the ends; shows name /
   type chip / desc / DMG-Range-MP-AP-tier / status line. It always describes
   the drum's SELECTED blade — HorologeMenu calls `_setSpellDescBase(selSpell)`
   DURING RENDER (a mount useEffect provably lagged: passive effects didn't
   flush until the next state change → bar missed the menu-open frame; the
   `sp === _descBarShown` guard makes the render-path call free). Hover still
   overrides via the old names `showSpellTooltip`/`hideSpellTooltip` (kept so
   every hoverIn/hoverOut call site works; battle.js's same-named legacy fns
   are shadowed because hud.js loads later). Cleared on menu unmount +
   unmountReactHUD.
3. **HUD scale.** `--ew-ui-scale` on :root drives `.hrlg-rig` and the desc
   bar (transform scale, corner-anchored). `_applyUIScale()` in ui.js (near
   _saveParticleSettings) = device base (≤760px→0.68, ≤1100px→0.85, else
   1.22 — the old hrlg media queries are DELETED, JS owns it now) × pref from
   localStorage `ew_uiScalePref`; runs at load + on resize. Pause menu →
   Video → Display has a "HUD Size" seg row (XS .72 / Small .85 / Normal 1 /
   Large 1.15 / Huge 1.3) calling `window._setUIScalePref`. Per-device by
   nature of localStorage — phone remembers Small, desktop Normal.
- Verified via scratchpad uitest.js (USE_ASSET_CACHE=1 LOCAL_ASSETS=hud.js,
  ui.js): 1920×1080 → scale 1.220, abilities drum shows "Pistol Whip HUMAN
  PHYSICAL ⚔MELEE RNG 1 T·I", bar shows Pistol Whip desc on OPEN (not just
  hover), wheel-scroll re-points bar to Double Pump, pause HUD-Size Large →
  1.403; 690×400 → 0.680, everything fits, bar wraps to 2 rows. 0 pageerrors.
  Gotcha: `.hrlg-rig` can be absent for long stretches (AI turns / menu
  hidden) — tests must poll for it and retry the open, not sleep-and-hope.

### v4.1 (2026-07-05) — user corrections to v4 (hud.js + ui.js)
Feedback: ONLY the TYPE badge should be name-sized (delivery/range were
shouting), blades reached past mid-screen, scoreboard text still tiny, phone
HUD ate the whole screen. Fixes:
1. **Badge hierarchy**: type badge stays 11px; PHYSICAL/MAGIC/UTILITY and
   MELEE/RANGED chips dropped to 8px @ 0.85 opacity (`_HRLG_SUB_FS/_PAD` in
   `_hrlgSpellBadges`). RNG n / T·tier chips REMOVED from blades (the desc
   bar shows exact range/tier). `.tall` width 560 → 440 — right edge lands
   ≈815px at 1.22 on 1920, safely inside mid-screen.
2. **Scoreboard/meta text bump** (kept panel size): mode label + score
   caption 7→10, TIME/ROUND labels 6→8, clock 13→16, /limit 9→11, team name
   10→13, ALIVE sub 8→11, tower hp 7→9, MatchMeta 9→11 (zodiac 13→15, ☰
   14→16), combat log 9→10 (header 7→9).
3. **--ew-hud-scale** (second root var): scales the FIXED panels together —
   `.ew-unitpanel` (new class on ActiveUnitPanel; ClipPanel spreads props so
   className passes through), `.ew-scoreboard` (needs `!important` — inline
   translateX(-50%) — origin 50% 0), `.ew-matchmeta`, `.ew-combatlog`,
   `#battleMinimap` (three-renderer DOM, plain CSS hits it), and
   `.battle-subtitle-text`. Formula in _applyUIScale: clamp(0.45..1,
   min(w/1500, h/760) × pref(0.75..1.25)) → 1 on desktop (panels unchanged),
   ~0.46 on a 690×400 phone. Action-menu var is now continuous TOO:
   clamp(0.4..1.35, min(w/1574, h/885)) × pref → 1.22 @1080p, 0.44 on phone
   (the v4 width-only steps left phone HUDs enormous — height matters).
- Verified same harness both viewports: desktop blades "Pistol Whip HUMAN
  physical melee" (big/small mix), scoreboard legible, subtitle untouched at
  hud-scale 1; phone 0.438/0.46 — board actually visible, subtitle tiny,
  minimap/log/panels all shrunk. 0 pageerrors.

## Signature 3D spell cinematics (three-vfx-effects.js) — 2026-07-04
A "SIGNATURE 3D SPELL CINEMATICS" section now lives in three-vfx-effects.js
(just above `_spell3DGeometry`). It's an anime-style set-piece layer built from
three.js geometry + procedural canvas textures (no new image assets, no new
script files). **To give a spell a cinematic, add an entry to
`_spell3DGeometry` choosing a builder + palette — do not write bespoke code.**

Toolkit (all exported on `window.ThreeVFXEffects` as `sig*`):
- `_sigMagicCircle3D(tx,ty,opts)` — spinning double rune disc (floor or sky via
  `height`), `_sigShockRing3D`, `_sigSpeedBurst3D` (anime speed lines),
  `_sigLightPillar3D`, `_sigCrescentSlash3D`, `_sigScreenFlash(color,ms,peak)`
  (DOM overlay), `_sigSparks` (routes through the existing particle pool).
- Hero builders: `_sigStandSword3D` (stand-summon greatsword: circle → blade
  materializes → plunge → shockwave/crescents/sparks → embed → dissolve;
  `bladeTex`/`guardTex` pick the pixel sprite, `hologram:true` for energy
  blades), `_sigStandFist3D` (stone-golem fist slam: rock.png blocks + gold
  knuckle plates + additive aura shell), `_sigUFO3D` (real 3D saucer clad in
  metal.png like the turrets: lathe hull, glass dome, chasing rim lights,
  tractor cone; swoops in, hovers, blasts off), `_sigStormStrike3D`,
  `_sigJudgmentSword3D` (timing derived from the spell's descentMs so the
  blade lands exactly with the damage).
- PIXEL AESTHETIC: hero objects are clad in the game's own R2 terrain sprites
  via `_sigTerrainTex(file, repX, repY)` (NearestFilter + RepeatWrapping +
  flat tint — the exact tree/turret recipe). Palettes used: obsidian.png =
  lava-cracked dragon blade, gold.png = judgment blade, metal.png = steel
  blades/fittings/saucer hull, rock.png = golem fist. Blade UVs are rescaled
  to board texel density (1 sprite repeat per 128px) via `_sigScaleUVs` —
  ExtrudeGeometry UVs are raw shape-space px and read as noise otherwise.
- Infra: `_sigRun` (self-disposing rAF runner, caps 20 concurrent sig effects),
  `_sigTex` (cached procedural canvas textures), easings.

Wired staples: dragonSlash/guardSlash/sneakSlash/sentaiRedSlash/
raceSyntheticBlade (sword variants), reallyGoodPunch (fist), judgment +
raceDivineJudgment (golden heaven sword + light pillar), thunder1 (sky rune
circle + impact shock), meteor (rune circle during fall + impact ring/flash),
divineIntervention, exorcism, mindShatter, fire2, heal1, raceCropCircle (3D
saucer replaces the flat ufo sprite; ring/shaft sprites kept),
raceAbductionBeam (saucer hovers over the existing 3D beam).

Gotchas learned:
- `fire('impact')` now SKIPS `_spell3DGeometry` when the spell also has a
  descent mapping (descent pipeline already fires it — prevents double spawn).
- Descent pipeline calls `_spell3DGeometry[spellId](tx,ty)` at descent START
  (after telegraphMs); impact-synced extras must self-delay by descentMs.
- Verified via standalone Playwright harness (stub CONFIG/state/ThreeVFX +
  local three.min.js r128; game scripts load from R2 so local playtest can NOT
  see repo edits): all effects fire through the real dispatcher with 0 errors
  and scene children return to baseline (no leaks).

## Signature Arsenal — real 3D weapon/anatomy rigs (2026-07-05) — three-vfx-effects.js, three-renderer.js
Full rework of the "goofy" sword/fist plus 8 new weapon rigs, all built with the
tree/turret recipe (R2 pixel terrain sprites, NearestFilter, flat tint +
additive glow accents). Everything lives in the SIGNATURE ARSENAL section of
`three-vfx-effects.js` (search that phrase); the persistent Tesla coil model is
in `three-renderer.js` (`_buildTeslaCoil3D`, called from the deployed-objects
render loop).

What exists now:
- **Greatsword v2** (`_sigBuildSword`): slim tapered blade w/ profile curve,
  edge-grind bevels, glowing energy fuller + runic strip, swept twin-quillon
  guard, wrapped grip w/ rings, faceted pommel. Judgment descents still plunge.
- **`_sigSlashCombo3D`** — THE sword fix: chained real swings (wind-up →
  accelerating arc w/ 2 lagging afterimage blades → crescent + sparks →
  reposition), heavier finisher w/ shock ring + flash. Wired: dragonSlash (3
  cuts), guardSlash (2), sneakSlash (3 fast), sentaiRedSlash (X-cross),
  raceSyntheticBlade (holo 3). Slash yaws derive from caster→target direction
  via `_sigYawToward` (blitz active unit, falls back to nearest unit).
- **Fist v2** (reallyGoodPunch): sculpted knuckles/curled fingers/muscled
  forearm + wind-up cock-back before the slam.
- **Shield** (`_sigBuildShield` heater + gold trim + boss + crest):
  `_sigShieldBash3D` (summon→brace→RAM) on shieldBash; `_sigShieldRing3D`
  (rising ring of shields) on fortify / raceShieldWall / raceOathOfValor.
- **Jaws** (`_sigJawsBite3D`): flesh.png gums, marble.png fangs, snap-shut +
  clench-tremor. Wired: racePounce, raceFeralDive, raceInfectiousBite,
  raceGhoulishBite, raceLoveBite (pink, tiny), and raceSavageRend =
  claw-claw-BITE (2 claw swipes then jaws, per its desc).
- **Claws** (`_sigClawCombo3D`): 4-talon fan, triple-crescent rake, lingering
  gouge decal. Wired: raceNinefoldScratch (3 swipes), raceDemonicClaw (1 huge).
- **Cannon** (`_sigCannonShot3D`): carronade on wooden carriage, fuse embers,
  muzzle blast + smoke ring, recoil, ballistic obsidian ball w/ ember trail,
  3×3 explosion. Wired via a `raceCannonball` **bolt** mapping that
  `_fireBoltMapped` intercepts (bolt is the only intent that knows caster AND
  target) — the generic bolt is skipped entirely.
- **Guns** (`_sigGunRig3D`, kinds `revolver|shotgun|sniper`): giant spectral
  stand-weapons floating over the caster on a spinning summon disc; muzzle
  flash cross + recoil + tumbling brass shells; revolver cylinder rolls;
  shotgun cycles its pump between shells; sniper paints an aim-laser + scope
  glint then a tracer. Multi-hit spells REUSE the live rig (registry keyed by
  kind+caster tile) and just fire again. Wired via `_SIG_GUN_FOR`: deadEye/
  ricochet1/raceHighNoon→revolver, doubleShot→shotgun, headshot/precisionShot/
  kneecapShot→sniper. shootout additionally hangs two sky revolvers over the
  bullet-rain box.
- **Tesla Coil**: `_sigTeslaCoil3D` deploy cinematic (rune circle, charge
  pillar, ThreeLightning arcs off the toroid) + PERSISTENT board model in
  three-renderer (plinth/copper primary/wound secondary/toroid + owner-colored
  corona) replacing the flat marker for `raceTeslaTrap` deployed objects.

New SPELL_MAP wiring (after `_BOLT_WIRING`): raceCannonball.bolt,
raceFeralDive.impact (reuses racePounce_impact), raceLoveBite.impact (reuses
raceInfectiousBite_impact) — without an impact mapping `_spell3DGeometry`
never fires.

## Signature Arsenal round 2 (2026-07-10) — jaws/claws everywhere + SONIC BOOM
Audit pass: every bite/claw/roar spell now uses the arsenal rigs.
- **Jaws newly wired**: raceBite (werewolf feed, long 420ms clench),
  raceVenomFang (green venom palette), raceJurassicJaw (1.55× dino chomp),
  raceApexPounce (needed a SPELL_MAP impact → reuses racePounce_impact).
- **Claws newly wired**: raceBloodFrenzy (2 fast rakes → jaws finisher;
  its SPELL_MAP was aura-only and is now IMPACT-ONLY on purpose — the aura
  intent also calls `_spell3DGeometry`, so keeping both would double-fire
  the combo at caster AND victim), raceBorrowedClaw (arcane purple).
- **`_sigSonicBoom3D`** (new staple, exported): jagged zigzag concussion
  rings (`_sigSonicRingTex`) echoing out from mouth height + an upright
  camera-facing ring on the first crack; `gentle:true` = smooth slow rings,
  no shake. Optional `notes:` count spawns **`_sigMusicNotes3D`** — big
  spectral beamed-eighth-note billboards (`_sigNoteTex`, canvas-drawn);
  `broken:true` = cracked glyphs with worsening off-key vibrato that
  SHATTER in sparks (discord). Wired: raceHowl (moon-blue echoes),
  raceDemonicRoar, racePrimalRoar, raceLabyrinthRoar (barrage-kind fires
  the *aura* intent → had to add an aura mapping reusing raceDemonicRoar_aoe
  or nothing plays), raceDeafeningWail (broken notes), discordance,
  lullaby (gentle notes + slow circle).
- **Discordance is now the debuff showpiece**: two counter-spinning rune
  circles (magenta/pink) grinding + 4-ring sonic boom + 4 big shattering
  broken notes. Old effect was a 55px flash ("really small" — user report).
- **discord STATUS now visible everywhere**: added `_status_discord`
  hand-authored EFFECTS def + `_statusEffectMap.discord` +
  `fireStatus('discord')` spawns 2 broken 3D notes over the victim. NOTE:
  battle.js gates status VFX via its local `vfxStatusMap` (~line 3893) —
  discord had to be added THERE too, else fireStatus is never called.

## Signature Arsenal round 3 (2026-07-10) — PS2-cinematic tier
User supplied PS2 JRPG reference shots (crossed-staves holy prison inside a
rune sphere → whiteout; green poison cloud; anime rush-line backdrop). New
staples in three-vfx-effects.js (all exported on ThreeVFXEffects):
- **`_sigSpeedLinesFx`** — DOM canvas overlay (like `_sigScreenFlash`),
  radial anime rush lines converging on screen centre, `mix-blend: screen`.
  Auto-fires on: slash-combo heavy hit, jaws snap when `shake:'hard'`,
  claw `heavyFinish`, and inside the whiteout.
- **`_sigWhiteout3D`** — mega-flash finisher: big screen flash + giant
  starburst + stacked shock rings + rush lines + sparks.
- **`_sigRuneSphere3D`** — translucent seal sphere + 2 counter-rotating
  scripture bands (`_sigGlyphBandTex`, glyphs wrapped on open cylinders).
- **`_sigSpearPrison3D`** — THE reference cinematic: rune sphere + magic
  circle, N spectral polearms (`_sigBuildSpear`: metal shaft/marble tip,
  origin at tip, grows +Y) materialize on a ring and thrust home staggered,
  quiver, hold crossed, then optional `finisher` whiteout. GOTCHA: the
  aiming holder needs `rotation.order='YXZ'` — with default XYZ the yaw
  never moves the +Y thrust axis and all spears stack on one side.
- **`_sigGasCloud3D`** — churning billow: staggered soft glow puffs swell/
  drift up over radiusTiles + sickly ground circle.
Wired: raceValkyrieSpear (5 divine spears + whiteout), raceShadowBind
(4 obsidian stakes, no finisher — they STAY), raceSandglassPrison (gold
rune sphere), raceIceSpear (count:1 pitch:1.4 = single sky-plunge ice
spear), exorcism (+gold containment sphere), raceToxicNova (green cloud;
barrage-kind → needed aura mapping reusing raceToxicNova_aoe),
raceInkCloud, raceExhaustCloud, racePlaguefield (+miasma over the mound).

Dedicated sprites (added to the R2 terrain folder 2026-07-05, wired in):
`enamel.png` (fangs + talons), `gunmetal.png` (all three guns; also the cannon
barrel tinted dark 0x9299a4 as cast iron), `copper.png` (tesla primary +
secondary windings), `leather.png` (sword grip wrap), `skin.png` (the ORA
fist — pass `rockTex:'rock.png'` for the old stone-golem look). Still
placeholder: FUR — the jaws' outer hide ridge uses flesh_3.png tinted dark.

Testing recipe that WORKS (models verified rendering in-game, 0 errors):
`USE_ASSET_CACHE=1 LOCAL_ASSETS=three-vfx-effects.js,three-renderer.js` makes
the Playwright harness serve REPO edits in place of the R2 copies. Trigger
effects from the console: `ThreeVFXEffects.fire('impact','dragonSlash',{tx,ty})`,
`fire('bolt','raceCannonball',{fromX,fromY,toX,toY,flyMs:600})`,
`fire('aura','raceTeslaTrap',{tx,ty})`, or the exported `sig*3D` functions
directly (all accept long-hold opts — e.g. `clenchMs:8000` — to pose for
screenshots; swiftshader screenshots are SLOW, transient effects finish during
capture, so pose-and-hold is the only reliable way to screenshot them).
Anchor test effects on the ACTIVE unit's tile (`st._blitzActiveUnitId`) — it's
the tile the camera actually frames. `_sigRun` now console.warns tick
exceptions instead of silently killing the effect.

Tuning knobs if models read too small/big on other maps: gun `modelScale`
(default 2.2) in `_sigGunRig3D`, cannon `scale` (1.35), claw fan ×1.25, tesla
renderer model `g.scale.setScalar(1.3)`.

## Production-readiness review (2026-07-05) — ROADMAP.md + boot loader + perf probe
Full holistic audit session (QoL/architecture/perf/workflow). **Read `ROADMAP.md`** —
it's the handoff plan (delivery pipeline, loading, draw calls, achievements, ranked
maps, retention) with file:line anchors. Changes shipped (all non-visual):
- **index.html**: real boot progress (head telemetry counts finished script/CSS via
  the Performance API) + failure overlay & 45s watchdog (dead R2/CDN core file now
  shows a RELOAD card instead of the silent "· LOADING ·" soft-lock) + preconnects +
  dark pre-CSS background. GOTCHA: Chromium does NOT propagate `load` events for
  script/link elements through window capture-phase listeners — only `error` events
  capture. Progress must come from `performance.getEntriesByType('resource')`.
- **server.js/package.json**: gzip `compression` middleware (index.html 115KB→28KB).
- **three-renderer.js**: `powerPreference:'high-performance'`; new `ThreeRenderer._renderer`
  getter → live draw-call/memory stats at `ThreeRenderer._renderer.info.render`.
- **map.js**: MS_GAME_MODES descriptions fixed to match MULTIPLAYER_MODES rules
  (Arena 33→15 rounds, TDM 15→12).
- **match-select.js BUG FIX**: `_msSelectedRounds`/`_msSelectedGM`/etc. were mirrored
  to globals in a useEffect that (a) omitted `rounds` from its deps and (b) is
  deferred, so `_msConfirm` read stale values — every TDM started from mode select
  ran a 15-round match clock (HUD "1/15") while the rules/log said 12, and manual
  ROUNDS tweaks were ignored. Mirror moved into the render body. When probing this
  UI, note `_msSelectedRounds` is a module-level `let` in map.js — NOT visible as
  `window._msSelectedRounds`.
Probe facts (8×8 TDM, 8 units, headless swiftshader — object counts valid, FPS not):
~13.5s cold boot to `_gameReady` even with all assets local; scene = 1,089 meshes +
684 sprites, 752 visible drawables, 467 unique geometries, **2,016 unique materials**,
11 lights; DOM = 17.4k nodes (212 in the CSS2D overlay). No instancing/merging/atlas
anywhere — see ROADMAP §4 before optimizing (shadow autoUpdate=false is NOT safe:
GLB units idle-animate + castShadow and the sun eases every frame).
HARNESS GOTCHAS: `ThreeRenderer` is a top-level `const`, NOT `window.ThreeRenderer` —
in page.evaluate use the bare identifier / `typeof ThreeRenderer !== 'undefined'`
(`window.ThreeRenderer && …` is always falsy). In the remote container launch with
`executablePath: '/opt/pw-browsers/chromium'` (repo playwright wants a browser build
that isn't installed; do NOT run `npx playwright install`).
R2 delivery facts (verified by curl): the `pub-*.r2.dev` dev bucket serves battle.js
as 1,356,685 raw bytes — **no Cache-Control, no gzip/brotli** — and index.html loads
TWO three.js copies (r128 global + 0.160 module importmap for the menu/sky shaders).
Custom domain on the bucket = brotli + edge cache + real headers (ROADMAP §2.1).

## ROADMAP §4 performance pass (2026-07-06) — three-renderer.js, three-post.js, three-vfx-effects.js, ui.js
User-approved perf/stability session ("run on a potato, zero visual change; anything
visible → Video-settings control"). Shipped §4.1/4.2/4.4/4.6/4.7/4.8/4.9 — full detail
in ROADMAP §11.8. Engine facts a future session needs:
- **Terrain batching (§4.1)**: `_rebuildMergedTerrain()` (three-renderer.js) bakes all
  static plain-Lambert tiles into one merged mesh per material bucket after every
  `rebuildTerrain`. Originals stay in the graph `visible=false` — **r128 Raycaster
  ignores `visible`** (verified: pick parity probe, 0/27 mismatches), so screenToTile
  still hits them; merged meshes have a no-op `raycast`. NOT merged: lava/fluid,
  custom-shader mats (own-property `onBeforeCompile`), and tiles that rise ≥2 steps
  over any 8-neighbour (walls/cliffs — kept individual for the action-cam occlusion
  fade). GOTCHA: `_ew_height` is the ABSOLUTE column top-z, not prominence — the
  first cut rejected `_ew_height>1` and merged NOTHING on plateau maps (TDM map =
  uniform z=7). Measured on that map (50/100 tiles merged → 8 meshes): total draw
  calls −42%, triangles −47%. Auto-disables when `state.fogOfWar` (fog toggles per-tile
  visibility) or `state.phase==='editor'`. Toggle: Video → "Batched Terrain";
  console kill-switch `window.EW_DISABLE_TERRAIN_MERGE=true`. NOTE: **TDM ships with
  fog of war ON**, so batching engages on fog-free modes/maps only.
- **Shadow gating (§4.2)**: `renderer.shadowMap.autoUpdate=false`; renderFrame sets
  `needsUpdate` when: any rebuild ran / `hasActiveAnims()` / any `entry.mixer` (GLB
  idle) / `ThreePost.isLightingEasing()` / turret arm or flying-bob moved
  (`_shadowMotion`) / tower cubes exist / fog on. Kill-switch
  `window.EW_DISABLE_SHADOW_GATING=true`. Idle sprite board = depth pass fully skipped
  (probe: 60 frames, 0 pending updates, shadows still correct).
- **Serial hashing (§4.4)**: all `_compute*Serial` now return 32-bit ints via
  `_hashStr/_hashInt/_hashVal`. If you add a field to a serial, hash it — do NOT
  return strings (comparisons are numeric now; '' initial values still mismatch fine).
- **VFX ticker (§4.6)**: three-vfx-effects.js effects register with `_fxSchedule(fn)`
  (fn returns false → done); ONE rAF pump. `ThreeVFXEffects.clear()` now kills
  everything (3D geom, domes, sig entries) and is called from
  `ThreeRenderer.resetForNewMatch()`. **Two pre-existing bugs fixed**: (a)
  `_activeThreeMeshes` was never declared — light-lance/glacial-tomb casts threw
  ReferenceError mid-spawn and stranded meshes; (b) `ThreeVFXEffects.clear()` ↔
  `ThreeVFX.clear()` (three-vfx.js:1654) mutually recursed → stack overflow the
  first time anything called clear; guarded with `_clearingAll`.
- **FPS cap/counter (§4.7)**: Video → Graphics. `ThreeRenderer.setFpsCap(0|30|60)`,
  `setFpsCounter(bool)`, `setTerrainBatching(bool)`; persisted as `ew_fpsCap`,
  `ew_fpsCounter`, `ew_terrainBatch`. Counter = `#ewFpsCounter`, DotGothic16,
  top-right, green/yellow/red at ≥50/≥28/below.
- **Plates (§4.8)**: `_plateRefs(po)` caches querySelector refs per plate object;
  `_scalePlates` skips the transform write when scale Δ<0.004.
- **Texture epoch (§4.9)**: `getTexture` stamps `tex._ew_epoch`; `resetForNewMatch`
  disposes textures unused for 2 matches.
- **Fog Grid toggle** (same session): Video → Graphics "Fog Grid" (`ew_fogGrid`).
  Off = fog VISUAL removed (no wire boxes, no terrain dimming, whole map shown);
  vision INFO unchanged — `_applyFogVisibility` splits into a world block (tiles/
  objects/decos, shown in full when grid off) and the always-vision-gated block
  (deployables/turrets/units/plates). `_updateFogPulse` has a 'nogrid' key state
  that refreshes `_fogVisibleSet` every 0.2s via `_computeFogVisibleKey()` (which
  was dead code — now the nogrid change detector). rebuildFog() early-returns to
  the same path. Terrain batching engages under fog when the grid is off
  (`_terrainBatchWanted` checks `state.fogOfWar && _fogGridWanted()`). Soak test:
  0 hidden-enemy leaks across 6 samples (grid-ON baseline itself shows a transient
  3-unit leak in the first ~15s of a match that self-clears — pre-existing).
- PROBE GOTCHA: with the EffectComposer, `renderer.info.render.calls` resets on EVERY
  pass — sample with `info.autoReset=false; info.reset()` and divide by
  `info.render.frame` to get calls per frame across all passes.
- Harness combo that serves LOCAL edits: `PW_CHROMIUM=/opt/pw-browsers/chromium
  USE_ASSET_CACHE=1 LOCAL_ASSETS=three-renderer.js,ui.js node playtest.js tdm`.

## Persistence
This is Claude Code on the web: the container is ephemeral and the repo is cloned
fresh each session. Commit `CLAUDE.md`, `playtest.js`, this file, and `package.json`
to the branch so future sessions auto-load context (CLAUDE.md) and reuse the harness.
`node_modules/`, `package-lock.json`, and `shots/` are gitignored.

## 2026-07-07 MAP OVERHAUL — MapForge: the entire launch roster is now GENERATED
User asked for a full map redo: lore-driven competitive maps, layered ground
(lava→cave floor→dirt under a themed surface), per-map skies/backdrops, race
biome tags, and a "Smash delta stage" way to normalize any map into a fair
ranked board. Files touched: **data.js, state.js, map.js, three-renderer.js,
server.js, index.html** (all but server/index are on R2 — re-upload together;
server.js redeploys on Render with index.html).

### The system (data.js "MAP FORGE" section, after PREBUILT_MAPS)
- Every launch map is BUILT AT LOAD TIME by a `_MF_BUILDERS[id]` function using
  a small authoring kit (`_mfNew`: rect/disc/ring/hole/lintel/obj/mon/building/
  sym180/spawnEdges/finishSpawns). `EW_MAP_META` (same file) is the single
  source of truth: label/desc/size/teamSize/tier/biomes/env per map. data.js
  shrank ~3.5k lines because the giant literal grids are gone.
- **Roster**: 29 lore maps (T1: Shasta/Stonehenge/Giza/Nuketown/Heaven/Hell/
  Cyberpunk/Camelot/Stadium; T2: Atlantis/Babel/Olympus/Mars/Area51/Antarctica/
  Skinwalker/HollowEarth/FairyForest/Moon; T3: Technoticlan/Agartha/Vatican/
  BohemianGrove/Gobekli/DUMB/CERN/Backrooms/NorthPole/Flatlands) + Custom Map
  (kept verbatim). ALL old prebuilts were deleted per user instruction.
- **Δ variants**: `_mfDelta` crops a 10×10 window (meta.deltaX/Y, default
  centered) out of each finished map, strips buildings, enforces 180°-rotation
  symmetry (terrain+heights+objects; monuments mirrored, near-center ones kept
  single, spawn-row ones dropped), re-seats 4v4 spawns on N/S rows → 29
  `prebuilt_*_delta` ranked maps, auto-registered everywhere.
- **Layered ground**: every column = strata z0..z2 (per-map, e.g. Hell
  lava/lava/obsidian, Heaven cloud_thick all the way) + themed surface at
  z3 (baseline). Raised cover = h5+ (blocks ground move, MAX_CLIMB=1); steps
  = h4; hazard pits carved to h2 (always 1-step escapable); `hole()` = truly
  empty column (bottomless void — Heaven/Olympus rifts, terrain cloud_gap).
- **Tints**: maps carry `terrainTints` {terrainKey:'#hex'} (multiplicative).
  state.js applyGameMode now copies PREBUILT_MAPS[id].terrainTints →
  state.terrainTints for prebuilts (was editor-only). Same texture, different
  map, different color (Mars = moon_2 tinted rust; Backrooms yellows; Stadium
  end zones = carpet/carpet_2 tinted team colors).
- **Per-map sky/env**: MAP_LAYOUT_PRESETS[id].env → state.mapEnv →
  three-renderer `_updateEnvironment`: `{tint,tintAmt,stars,nebula,
  fog:{color,amount,top,band}, scenery:'divine|infernal|ruins|pyramids|
  crystals|orbs|eyes|islands|city|space|dark|none', density}`. New dome
  uniforms uMapTint/uMapTintAmt/uMapStars/uMapNebula; map fog feeds the same
  uFog* pipeline as the pause-menu retro fog (user fog wins while enabled);
  `_hzThemeRoster()` re-weights the floating horizon landmarks per theme
  (Heaven floats goldgates+stairways, Skinwalker/Flatlands get watching
  eyeballs, Moon is near-empty, underground maps are 'none' + heavy fog).
- **Race biomes**: `EW_RACE_BIOMES` (data.js) stamps `biomes:[...]` onto every
  RACE_PROFILES entry; maps carry matching meta.biomes. Helpers:
  `EW_racesForBiome('forest')`, `EW_mapsForRace('bigfoot')`. No UI yet —
  data + grouping only, per user ("not sure what to do with them yet").
- **Generated plumbing** (never hand-sync again): state.js builds
  GAME_MODES entries from EW_MAP_META+PREBUILT_MAPS (spawns come from the
  built map!), and regenerates all 7 MULTIPLAYER_MODES.compatibleMaps;
  map.js MS_MAP_LIST is generated (fulls in tier order → Custom Map → Δs);
  server.js MAP_POOL lists Δs (team 4) + fulls (team 6/8) — hand-mirrored,
  update it when the roster changes. Challenge pools (_CHAL_MAP_POOL_*) and
  map.js _TRAIN_MAP_POOL now reference the new ids.
- **Validation**: scratchpad `validate_maps.js` (rebuild it from this recipe if
  lost: stub window/PREBUILT_MAPS/MAP_LAYOUT_PRESETS/RACE_PROFILES, eval the
  forge, then per map assert dims, tid/oid ranges, voxel-stack consistency,
  building pads flat+on-board, spawns safe, Δ symmetry, and height-aware BFS
  from team-1 spawns with monument collision stamped → team 2 reachable, ≥90%
  of non-wall passable tiles reachable, center reachable). All 58 pass.
- **Gotchas learned**: (1) NEVER place 2×2 buildings before `sym180()` — the
  object mirror shifts anchors by one tile (sym180 now strips building oids;
  place via buildingSym AFTER). (2) Monument collision (`pyramid/ziggurat/
  stairway/obelisk/colossus`) must be part of any reachability check.
  (3) Icebergs/hop-islands must sit exactly +1 over the water they rise from.
  (4) The asset cache is URL-keyed INCLUDING ?v= — after a token bump, serve
  repo files via LOCAL_ASSETS (all .js/.css) or the first probe run refetches.
### Adding a map now = ONE data.js edit
Write `_MF_BUILDERS.prebuilt_foo` + one `EW_MAP_META` row (id/label/desc/w/h/
teamSize/tier/biomes/base/env/deltaPad). Everything else (Δ variant, GAME_MODES,
picker card, compatibleMaps, thumbnails) generates. Optionally add it to
server.js MAP_POOL for ranked and the challenge pools.

## 2026-07-07 (batch 2) — MAP-PROP FOUNDRY: 53 procedural 3D lore pieces
Follow-up to the map overhaul: user asked for 1-2 signature 3D assets per map
in the sacred-rings/colossus tradition. Files: **three-renderer.js, map.js,
data.js, index.html** (token → 20260708b).
- **53 new `_hz*` builders** (three-renderer.js "MAP-PROP FOUNDRY" section,
  before the horizon-themes block): pure procedural THREE geometry, terrain-
  sprite textured via `_hzTex`/`_hzGeoMat` (day/night graded) + `_hzGlowMat`/
  `_hzGlowCore`/`_hzPulse` bloom accents. Registered in `_MON_BUILDERS`
  (~line 4400) + `ME_MONUMENT_KINDS` (map.js editor palette, emoji cards).
  Kinds (surviving the 2026-07-28 cull — see below): lenticular trilithon
  brazier holoboard excalibur jumbotron babelcrane tablet biodome saucer
  whalebones windmill innersun toadstool fairyring holopyramid geode
  basilicadome censer effigy tpillar greytube blastdoor beamring securitycam
  sleigh candycane.
  **2026-07-28 CULL:** removed completely (builders, `_MON_BUILDERS`,
  `ME_MONUMENT_KINDS`, `_MON_COLLISION`, data.js placements, horizon rosters):
  mountain wickerman sphinx ankh bus mannequin throne seraph bonearch hovercar
  dragonskull blimp trident shipwreck zeusbolt cydoniaface radardish
  cattleskull fossil lander serpenthead owlidol handbag shiva wetfloorsign
  weatherballoon roadsign. `sleigh` + `excalibur` now render REAL Meshy GLBs
  (Assets/weapons Golden_Red_Sleigh / master_sword); five NEW grid-snapped GLB
  props added from Assets/misc: dumpster (2×1×1) greekcol (1×1×2) mushroom
  (1×1×2) mushroom2 (1×1×1) obelisk3d (1×1×3) — `_MON_GRID` (both
  three-renderer.js and map.js, keep in sync) stamps their exact tile box
  solid so units can't stand in / clip through them; the renderer fills the
  box visually (min-axis fit + clamped height normalize). Classic monuments
  now scale to FILL their footprint (no more shrink-to-maxH) with a clamped
  vertical squash/stretch, and `greek` stamps an h1 plinth platform.
- **Functional (collision, map.js `_MON_COLLISION` + validator mirror):**
  pyramid/ziggurat steps, stairway, obelisk/monolith/greytube blockers,
  colossus/greek h1 platforms, tpillar 2-voxel cover, blastdoor wall, plus the
  `_MON_GRID` boxes above. Everything else decorative (solid:false).
- **Placements** live in each map's forge builder (data.js). Saucers also
  drift in the 'orbs'/'space' horizon themes; lenticulars in 'islands'.
- **Floating props MUST carry a ground anchor** (tether/beam/shadow disc):
  `_buildMonumentObj` seats groups by `surfaceY - box.min.y`, so an anchor at
  y=0 is what keeps a blimp/balloon/inner-sun aloft.
- **⚠ THREE gotcha that bit this batch:** `group.add(child)` returns the GROUP,
  so `g.add(_hzGlowCore(...)).position.y = X` moves the whole group (and the
  engine wipes group position anyway) → the glow lands at the prop's FEET.
  Position the child in a variable first. Found via the standalone builder
  harness (scratchpad `check_builders.js`: blank page + three.min.js from the
  asset cache + stubs; asserts every builder constructs, non-degenerate bbox,
  min.y ≤ ground). Re-runnable — keep using it for new builders.
- `_buildMonumentObj`'s silent catch now `console.warn`s the failing kind —
  probe for 'monument builder failed' in console when testing new kinds.
- Verified: builder harness 53/53; BFS validator 58/58 maps with the new
  collision stamps; in-engine Nuketown run = 9/9 monuments built, 0 builder
  fails, 0 page errors. (Full-scene screenshots unreliable in the sandbox —
  swiftshader OOM; verify visuals on real hardware.)

## Targeting / nameplate / death-HP internals (2026-07-08 session)
- **Team-validity is centralized** in `_getSpellValidTargets` / `_getAttackValidTargets`
  (battle.js) — the target drum ('spellTargets'/'attackTargets' views) and their
  clickTile branch are pre-filtered. The FREE-AIM 'spells' view + its hover path
  used to be range-only; now gated by `_spellTargetTeamOk(unit, spell, x, y)`
  (skips tileTargeted/selfCast/directional kinds). Items gated by
  `_itemTargetTeamOk` (potions=allies, banes=enemies).
- **Nameplate visibility chokepoint**: `window._ewTargetableUnitIds` (Set of unit
  ids, or null=show all). Built in ui.js's highlight-cache block from `_hlCache`
  tile classes (units on 'spell-range*/attack/move*' tiles are excluded; 'heal'/
  'attack enemy'/'move ally'/'inspect' included). Consumed each frame by
  `_updatePlateVisibility()` (three-renderer.js). During `state._actionExecuting`
  ui.js now PRESERVES the set, and `_focusPlatesForAction(unit, x, y)` (battle.js,
  called at every player action-execution site) narrows it to caster + units
  within the spell's aoeRadius/auraRadius of the target tile — so only relevant
  bars show during animations.
- **Action-impact focus (2026-07-12)**: `_focusPlatesForAction` only fires from
  LOCAL click paths, so AI/online actions used to leave every plate up (an ally's
  plate could block the view of your unit being hit). New
  `_focusPlatesForImpact(actor, x, y, {radius, tiles, allies, holdMs})`
  (battle.js, also `window._ewFocusPlatesForImpact`) writes
  `window._ewActionPlateFocus = {set, until}` — consumed each frame by
  `_updatePlateVisibility` (three-renderer.js) AHEAD of `_ewTargetableUnitIds`,
  self-expiring by `Date.now()` (`state._actionExecuting` extends the hold).
  Called at the post-validation chokepoints of doAttack (hold 2200ms), doSpell
  (2600ms; radius = aoe/aura, `tiles` = beam line, `allies` for healAll) and
  doItem's potion (1800ms) / bane (3200ms) branches — these executors are shared
  by the local player, ai.js AND online.js replay, so every actor is covered.
  While ANY filter set is active, decoy plates hide too (a decoy can't be in the
  set; a plate ignoring the filter would betray it).
- **Invalid-target declutter (2026-07-12)**: full-HP allies (heal potion),
  full-MP/no-MP allies (mana potion) are no longer painted 'heal' in ui.js item
  mode and fail `_itemTargetTeamOk` (no hover-confirm) — so aiming a potion shows
  ONLY drinkable allies' plates, zero enemy plates. Free-aim ally-only spell
  paint ('heal'/'shield'/'buff'/'cleanse'/'guard' kinds) now also gated by
  `spellTargetUsableOn`, matching the target drum.
- **`.tp-targeted` CSS exists but nothing ever sets it** — plate emphasis is done
  via visibility filtering + `_updatePlateEffBadges`, not that class.
- **Killing-blow HP drain bug root cause**: the frame loop skipped BOTH
  rebuildUnits() and `_patchPlateStats()` while any tween ran; a kill always has a
  death tween in flight by the next frame, so the fatal hit's `width=0%` was never
  written. Fixed: `_patchPlateStats()` now runs during tweens (with
  `_lastUnitSerial` restored afterwards — the function refreshes it as a side
  effect, which would otherwise swallow the deferred post-tween rebuild).
- **Zero-range aura spells (War Cry etc.)**: `previewSpellRange` used to bail on
  `!spell.range`; now draws the `auraRadius || aoeRadius` ring around the caster.
- Death timeline: `defeatUnit` (map.js) sets `_dying` immediately, `dead=true`
  ~800 ms later; plates are dropped on the rebuild after `dead` flips, and
  `rebuildUnits` skips `dead || _dying` units. HP-bar CSS drain is 0.25 s.

## Elemental overhaul (2026-07-08, session "elemental-spells-animations")
- **`state.burningTiles`** = `{ "x,y": {x, y, t, p} }` (t = rounds left, p = igniting
  player). API in battle.js: `igniteTile(x,y,rounds,byUnit)`, `extinguishTile`,
  `_isFlammableTile`, `tickBurningTiles()` (called in the end-of-round pipeline just
  before `state.round += 1`). Flames: bite occupants 24/round (+burn), 18 on walk-in
  (`finishMoveAt`), 30 on knock-in (`_applyKnockbackHazard`), spread 45%/adjacent
  fuel tile/round (grass/tree/leaves/wood families, cap 48 tiles), burn out → tile
  chars to `scorched` (trees felled). Water/ice/flooding smothers. Syncs online
  automatically via `_serializeState`. VFX: `_tickBurningTiles` in
  three-vfx-effects.js reads the same structure (looping flame/ember/smoke).
- **Wall of Fire** (`burningRounds: 3` in data.js) now ignites its line via the
  `terrainCreate` branch, which ALSO now calls `triggerTerrainSpellReaction`.
  `_reactFireForest` ignites the connected stand (burns over time) instead of
  instantly scorching it.
- **HM-style elemental tile casts**: `_elementalTileCastInfo(spell, x, y)`
  (exported on GAME) — `kind:'damage'` spells with a fire/lightning/cold element
  can target reactive tiles: lightning→water/metal/crystal/trees (water conduction
  hits every unit in the connected pool, i.e. beyond cast range), fire→ice/crystal/
  trees/any flammable, cold→water or burning tiles (douse). Execution is a branch
  in `_resolveOffensiveTarget` (before the "No valid target" bail). Wired into:
  clickTile spellTargets validation, `previewSpellRange` (element-colored
  `spellRangeElem` overlay on castable tiles), `_spellTargetPromptText` hints,
  hud.js `_computeTileActions` (`_elemTileOk`), ai.js `_elementalTileFallback`
  (used when no enemy is in direct range; `{x,y,_elemTile}` targets get a flat
  score in `scoreSpell`).
- **VFX**: `wave-1..6` sprites are now PROCEDURAL canvas frames (additive cyan) —
  wave_*.png no longer loaded; `_ELEMENT_THEME.water` → new `'water'` theme.
  Tesseract rain shapes render additive+bright (bloom glow). Water/deep_water tile
  tops have animated caustics/sparkle (uniforms `uFluidTime`/`uFluidTile`, ticked
  in `_updateFluidWaves`; lava untouched). Lightning: whiter core + impact flash.

## Spell VFX overhaul (2026-07-10, session "spell-vfx-animations")
- **Throw-arc tween** (`three-renderer.js`): `startThrowArcTween(unit, fromX,
  fromY, toX, toY, opts)` / `ThreeAnim.throwArc(...)` (returns true when the 3D
  renderer took the animation). Phases: **lift** (straight up to `opts.liftPx`,
  stretched), **hang** (flailing hover, fires `opts.onLift` once), **fling**
  (accelerating ballistic slam into the landing tile), **impact** (big ground
  puff, fires `opts.onImpact` — damage + logical tile change belong THERE),
  **settle** (eases from the impact point to `_unitRestPos`, doubling as the
  bounce-off-the-victim beat when battle.js moved the unit to an adjacent tile
  in onImpact). `opts.drop: true` = no horizontal travel (skyDrop).
- **All four sky/leap kinds now use it** (battle.js): `skyThrow` phase 2 (victim
  lifted→hurled; UFO with tractor beam paces the fling for `raceAbductionBeam`),
  `skyDrop` (lift + straight drop in place), `skySlam` (the CASTER arcs onto the
  target, sonic boom, bounces to the landing tile), `leapStrike` (dive arc, keeps
  the dash streak). Damage/status/terrain all apply in the extracted
  `_apply*Landing()` closures — legacy `setTimeout(actionMs(400))` path retained
  as the 2D fallback. skyThrow grab phase now pins the victim with a
  `sigLightPillar3D` lock-on (green for grey saucer / violet unholy / sky-blue).
- **Lasso** (`raceLasso`, any /lasso|wrangle/ pull): tether system grew a
  spinning rope-loop tip — `_buildLassoMesh` in three-renderer.js (torus +
  honda knot, rope texture); the loop spins about the flight axis during the
  tether's shoot phase, then drops flat and CINCHES (scale-down) on the bite,
  staying around the victim through the retract. Classifier
  `_tetherLassoForSpell` in battle.js; opts flow playTetherEffect → ThreeAnim.tether
  → startTetherTween `{lasso:true}`.
- **Delayed yank for ALL pull spells**: `startDisplaceTween`/`ThreeAnim.displace`
  and `animateDisplacementPath` accept `opts.delayMs` — the victim now holds
  still for rope-flight + bite (280+120 ms, lassos 280+220) before the drag,
  with tether retract + camera path shifted to match. Fixes "victim moves before
  the rope reaches them" on Lasso/Harvest Hook/Earthen Grasp/Tentacle Lash/
  Undying Grip and the tractor-beam tow.
- **End-of-round detonation multi-cam**: `playDetonationCinematic(ds, {descentMs})`
  in battle.js (exported on window; gated by `state.cinematicActionCam` + 3D).
  Beat 1 = hard cut to a low ground-zero shot (sky in frame — the nuke's f22
  flyover and falling ordnance finally read on camera) with a slow push-in for
  the whole descent; beat 2 = reverse-angle wide hard cut at the impact frame
  (kill-flash chrome, hard shake), slow push through the aftermath; then the
  camera releases to `eorFocusCamera`. state.js `detonateNext()` uses
  `_cine.impactMs` to land `_detonateDelayedSpell` exactly on the cut, and
  `_cine.afterMs` before the next blast. Letterbox chrome shows the spell name.
- **Descent-less detonators get visuals**: new `ThreeVFXEffects.fireGeometry(
  spellId, tx, ty, r)` fires a spell's `_spell3DGeometry` entry directly —
  Crystal Ball / Prophecy of Disaster now conjure their orb as the "arming"
  beat (impact delayed ~1100 ms), and ALL no-descent blasts fire a palette-
  matched `sigSonicBoom3D` + 'explosion' sfx at detonation.

## Opening cinematic (match intro) — added 2026-07-11

The flat VS splash is now replaced (when possible) by a ~13s multi-cam intro
shot on the real battlefield. `battle.js showVSSplash()` checks
`_introCineEligible()` and routes to `playOpeningCinematic(onDone)`; any
failure or ineligibility falls back to the classic VS splash unchanged.

**Sequence** (all beats ride the cine TPS rig, like `playDetonationCinematic`):
1. 0.0–2.2s ground-level feet shot: viewer's team marches up a grand staircase
   out of the void into its spawn zone (real walk clips via `_walkTweens`).
2. 2.2–4.0s cut: enemy team's feet mid-march on their own staircase.
3. 4.0–6.3s skewed medium shot: your party settles into line (team tag lower-third).
4. 6.3–7.8s SNAP TURN in place (orbit trick: refocus on the enemy line with a
   map-length boom so the eye stays put while the view whips 180°), then a
   950ms BLITZ DOLLY straight across the battlefield into the enemy's face
   closeups (speed-lines burst + teleport whoosh; staircases dissolved via
   `introCineFadeStairs` just before the turn).
5. 8.8–11.2s hard cut: eye flat on the MAP CENTER looking straight up
   (tilt 164→168, yaw/zoom already = rest framing) — pure sky, no map edges —
   while the map title + mode slam in (`_lsMapTitle()` + mp mode label, Cinzel).
6. 11.2–13.0s ONE pure rotation down out of the sky onto the tactical rest
   view → "FIGHT!" slam + flash + `shakeBoard('hard')` → onDone.

**Visibility during the intro**: per-beat `ThreeRenderer.introCineSetFocus(uids)`
feeds the WHOLE framed team to the action-cam occlusion fade (terrain/props
between camera and any of them ghost out; canopy cutaway follows the row's
center unit via camera._cineShotUnitId). Spawn-zone overlays + sanctuary walls
are hidden for the duration. FLYERS are visually grounded (unitSurfaceY
override via _introGroundSet) so low shots frame the whole roster — their
logical airborne z is untouched and they pop back up when the intro ends.

**Renderer side** (`three-renderer.js` exports): `introCineStart(opts)` builds
one wide terrain-textured staircase + floating causeway per team off the
spawn-zone edge and stages per-unit marches by inserting entries directly into
`_walkTweens` with a future `startTime` (the updater now clamps gt ≥ 0 for
this) and fractional off-board path points with explicit `z` levels
(`_tileSurfaceY(x,y,z)` honors explicit z). Walk-clip `timeScale` is slowed
×0.55 during the march (restored after) so feet don't skate at parade pace.
`introCineEnd()` is the universal teardown (also wired into
`resetForNewMatch`). Unit LOGIC tiles never move — skip just deletes tweens.

**Skip**: any click. Online BOTH players must click — votes ride the relay
channel as `{type:'intro-skip'}` (online.js dispatcher latches
`window._ewIntroRemoteSkip`, pokes `window._ewIntroSkipPoke`; votes reset on
match prepare / guest phase transition). Hint text switches to
"WAITING FOR OPPONENT…" after voting.

**Eligibility/fallbacks**: skipped for dev-sim/animations-off, camera-disabled,
Mystery Dungeon. Plays in fog-of-war matches too (intro march tweens are
exempt from the fog visibility check in _updateWalkTweens). A team only stair-marches when ALL its
units sit inside `state.spawnZones[p]` (FFA scatter-spawns / custom maps keep
units in place but still get their camera beats). Hard-safety timeout 17s.
CSS lives at the end of styles-cinematic.css (`.ewi-*`; `body.ewi-cinema`
parks #sidebarPanel/#scorePanel/scoreboard/#css2dOverlay via visibility).

**Kill-switch (console)**: `window.EW_DISABLE_INTRO_CINE = true` → classic VS splash.

## Action-menu (Horologe) redesign — 2026-07-11
- **Crown = ONE labelled button** (`.hrlg-crown-cap` now holds arrow + `.hrlg-crown-text`
  "BACK"/"END TURN"; the floating `.hrlg-crown-label` above the nub is gone). 116px wide.
- **⚒ BUILD moved OUT of the verb drum** onto the bezel: permanent pusher at 10-11
  o'clock (`.hrlg-buildbtn`, `build` prop on HorologeMenu, root view only, greys with
  the `_buildActionProblem` reason). Still in the More list + B key. Root order is now
  Move › Attack › Abilities › Combo › Items › More › END TURN.
- **View tab** (`.hrlg-view-tab`) is 44px tall / 17px Cinzel — fits the 34×34 unit
  portrait chip the enemy quick-menu puts there. Moved right (left:170) to clear the
  wider crown.
- **Abilities sort**: castable first, then damage › debuff › heal › buff › utility
  (classifySpell), then tier. Each spell blade is TINTED by category (`catColor` →
  `.hrlg-blade.catc`, `--bc*` vars): red/green/blue/purple/amber. Quick-menu spell rows too.
- **Selection**: yellow `▶` JRPG cursor (`.hrlg-cursor`, inside .hrlg-body — outside
  would hide under the bezel) + breathing glow (`hrlgSelGlow`) on the .sel row.
- **Combo finally lists targets**: `_hrlgComboBlades` two-step drum — adjacent ally
  partners (portrait rows, combo name + synergy) then in-range targets; fires
  `state.comboPartner` / `doComboAttack` directly. Board clicks still work in parallel.
- **Palette**: EW ink/panel + all hrlg surfaces de-blued to bone-on-black neutrals
  (#0c0c0a family); descbar chrome bone+blood-red instead of gold/holo-blue; crown red
  now #ff4a3c. Vitals bars 17/14px with 12px numbers (were 8px unreadable).

## Targeting fixes — pick rings + AoE/zone team filtering (2026-07-13)
- **"Can't click the enemy beneath my elevated unit" root cause**: the team
  rings / facing wedge / selection halo / hover glow are wide HORIZONTAL discs
  in the unit's pick group with no raycast guard. From an angled camera an
  elevated unit's discs project down over the tile at its column base and
  swallow clicks aimed at the unit standing there (screenToUnit in
  three-camera.js is pure nearest-hit against unitGroup). Fixed with the same
  `mesh.raycast = function(){}` no-op already used on silhouettes/shadow
  proxies (three-renderer.js ~8425-8500 + `_hoverGlowMesh`). Any NEW
  decorative mesh added to a unit group MUST get this guard.
- **`spellTileTeam(spell)` → 'ally'|'enemy'|'both'** (battle.js, next to
  `_kindMeta`, exported on window): payload-first judgment of who a
  tile-targeted AoE/zone spell serves. Don't trust spell.type/classifySpell —
  Sticky Bomb is type:'buff' with dmg:144, Plunder kind:'utility' dmg:70,
  Smoke Screen kind:'zoneDebuff' but cloaks allies. leechSeed is 'both'.
  Consumers: `_getSpellValidTargets` (target drum — beneficial zones list
  allies only, hostile zones enemies only), `_computeTileActions` (hud.js —
  ally-tile menu hides hostile zone casts; caster's OWN tile keeps them),
  `_computeEnemyActions` (hud.js — hides ally-serving zones, un-hides
  misclassified damage spells like Sticky Bomb), ui.js `_hlCache` utility +
  generic branches (allies light 'heal' green under beneficial zones; enemies
  no longer light red for them).
- **`_getSpellValidTargets` range = engine parity**: was flat 2D Manhattan;
  now `combatReach` (3D, gravity rule, sky-grabs horizontal-only) like
  getSpellRangeTiles/doSpell — so an enemy directly beneath a flyer (same
  column) measures ≥1 and shows in the drum, and far-above flyers no longer
  get bogus in-range rows.

## King Arthur + Necromancer rework (2026-07-13)
**King Arthur**
- `raceShieldWall` (Walls of Camelot): terrainType `mountain` → `castle_wall`
  (wears the R2 `bricks_2.png` "Brick Floor Alt" texture; wall-ness still comes
  from the +2 `terrainDeform` height raise, same as knight's Castle Fortress).
- `raceKnightsOath` (swap) REPLACED by `raceKnightsOfRound` — new kind
  **`rallyPull`** (battle.js, right after the warCry handler): self-cast, every
  living non-rooted ally is pulled to the nearest free tile around the King
  (ring-by-ring BFS, closest knights claim closest tiles, `_applyKnockbackHazard`
  runs on arrival). Meta: selfCast/fogExempt. AI: score = scattered-ally count
  (ai.js scoreSpell/pickTarget). VFX: reuses `raceRoyalDecree_aura`.
- Excalibur Strike / Royal Decree kept; Holy Avenger and the shared terraform were REMOVED (2026-07-13 follow-up) — the kit is exactly the 4 spec spells. Deathfeed passive surfaced in party-builder RACE_TRAITS.

**Necromancer**
- `raceCurseOfDecay` REPLACED by `raceRigormortis`: kind `aoe`, range 4, 3×3,
  dmg 40 magic + **root 2 turns**. VFX: `raceRigormortis_aoe` effect (poison
  tile bursts + `_dark_shadow_impact` center) + the laughing-skull sig.
- `racePlaguefield`: was zoneDebuff — now kind `terrainCreate` with
  `squareFlood`, painting a PERMANENT 3×3 of new terrain **`plague_flesh`**
  (data.js TERRAIN_RULES near the flesh trio; sprite = `flesh_2.png` via
  sprites.js; minimap colors in data.js + match-select.js). Its `endTurn`
  poisons (2 turns) anyone ending a turn on it EXCEPT race 'necromancer'.
  healMultiplier 0.5. VFX: wall-intent mapping to `sharedPoisonSwamp_tile`
  fires per tile + the flesh-mound sig at center.
- `raceDarkResurrection` REPLACED by `raceRaiseDead` — new kind **`raiseDead`**:
  targets ANY dead unit's tile in range 4 (ally gravestone or enemy bone pile,
  gated on `!u._corpseConsumed`). Consumes the corpse (`_corpseConsumed` +
  `reviveLocked`; renderer skips its grave marker & hashes the flag out of the
  deployable serial) and pushes a **zombie** into `state.turrets`:
  `{ zombie:true, hitsToKill:true, hp:3 }` — 3 hits to destroy, inherits the
  whole turret pipeline (attackable, fogged, rebuilt on serial). End-of-round
  (processTurretVolleys): shambles up to 2 tiles toward the NEAREST unit of
  EITHER side and mauls it (melee, ~60 + half caster spellpower, no sourceUnit).
  Real-time mode: shambles 1 tile / attacks adjacent on the turret clock.
  Model: `_buildZombie3D` (three-renderer, above `_buildTurret`) — flesh-terrain-
  textured meat hunch + enamel skull/claws/bone spurs, seeded from its id.
- Bone Barrage: kept mechanics; added `_sigBoneRain3D` (three-vfx-effects, after
  `_sigSkull3D`) — real 3D enamel-textured bones + mini skulls hail over the
  3×3, bounce, settle, fade. Fired from the existing `raceBoneBarrage_aoe`
  mapping via `_spell3DGeometry`.
- **Racial passive "Deathfeed"** (battle.js `getNecroDeathPower`, folded into
  `getSpellStatBonus`): +8 effective INT per unit CURRENTLY dead on the board
  (both sides) feeding all magic spell power. Not shown in HUD stat panels.

Gotchas learned:
- New spell `kind`s must be registered in FOUR places: SPELL_KIND_META
  (battle.js ~246), hasSpellTargetInRange, `_desc` real-time cat map (give
  turn-only kinds their own cat so the exec switch refuses cleanly), and
  ai.js scoreSpell + pickTarget. `_getSpellValidTargets` needs explicit
  handling for corpse-targeted kinds (dead units are filtered by default).
- data.js TERRAIN_RULES endTurn hooks CAN call battle.js helpers like
  `ensureUnitStatus` — every gameplay file's functions are top-level/global
  (the deep_water hook already does this).
- Spell-made terrains (castle_wall, plague_flesh) do NOT need MF_TID /
  ME_TERRAIN_IDS entries — those arrays only serialize editor-placed maps.

## FLOW STATE rename + anime power auras (2026-07-16) — three-renderer.js, three-vfx-effects.js, battle.js, hud.js
Token bumped `20260716d` → `20260716e`. NOT playtested (per RULE #1c) — syntax-checked only.
- **"ON FIRE" (3+ killstreak) renamed to "FLOW STATE"** everywhere player-facing
  (it read like the burn status effect): STREAK_LABELS[3] = `🌀 FLOW STATE!`,
  bounty post/claim log+dialogue lines, unit-panel status entry, hud.js chip,
  nameplate badge (still class `tp-onfire`, now gold-tinted), combat-log
  colorizer (gold, next to LAST STAND red). INTERNAL names unchanged:
  `isUnitOnFire/_killStreak/onFireOverflowAP/ENTROPY_PTS.bounty` etc.
- **DBZ-style power aura system** (three-renderer.js, after _updateTorchFlames):
  two nested wobbling shader flame shells (tileable value-noise canvas scrolled
  in the frag shader, additive), pulsing ground shock-ring, base glow sprite,
  8 rising energy streaks, occasional ThreeLightning crackles, budgeted
  PointLight (max 4). Driven per-frame by `_updateUnitAuras()` straight from
  unit STATE — attaches/detaches to `unitEntries` groups itself, survives
  rebuilds (re-attaches at full fade if seen <600ms ago → no flicker on move),
  shared geometry cache flagged `_ew_shared`.
  - killstreak ≥3 → persistent GOLD Flow State aura (replaces the old
    head-torch flame billboard, which was removed from _buildUnitEntry).
  - `_lastStandTriggered` → persistent CRIMSON aura.
  - `window.EWPowerAura.burst(tx, ty, {color, durationMs, scale, radius})` →
    timed spell-cast aura; only `color` needed (mid/core/light/ring/spark
    stops derive); `radius` wraps same-team units in Chebyshev range.
  - Kill-switch: `window.EW_DISABLE_POWER_AURA = true`. Suppressed during
    devAutoSim/animationsDisabled.
- **Spell integration** (three-vfx-effects.js `_POWER_AURA_SPELLS`, called from
  `_fireAura`): raceKiCharge (ki blue-white, the flagship), warCry (gold),
  raceNordicWarcry (ice, radius 2 → allies too), raceRampage (red), raceApeFury
  (orange), raceInnerDemon (violet), overclock + raceOverclock (teal),
  raceNitroBoost (blue), raceHowl (silver), raceAdrenalineRush (amber).
- **ONLINE PARITY (RULE #2)**: persistent auras key off SYNCED unit fields
  (`_killStreak`, `_lastStandTriggered` ride the wholesale state.units sync),
  so guests render them locally — no relay needed. Spell bursts fire inside
  `_fireAura`, which the guest replays via the existing `vfx3d` relay (with its
  fog gate). Fog hides persistent auras with the unit group they're parented to.
- GOTCHA: `_updateUnitAuras` builds a fresh id→unit map each frame — on guests
  `state.units` is REPLACED by every state-sync, and `_unitById` only refreshes
  on STRUCTURAL rebuilds, so caching unit refs there would go stale.
- **BUGFIX (2026-07-24, token `20260724c`): auras NEVER showed since shipping.**
  Root cause: `_buildPowerAuraEntry` seeded flicker with `(unit.id * 13) % 100`
  — but unit ids are STRINGS (`"1-0"` from makeUnitsFromBuilds/createUnit), so
  seed = NaN → every per-frame value (group scale, shader uOpacity, ring/glow/
  streak opacity, light intensity) NaN-poisoned → subtree rendered as nothing,
  no exception, totally silent. Fixed with `_auraSeed(id)` string hash.
  LESSON: never do arithmetic on `unit.id`; hash it (NaN in a transform/opacity
  fails invisibly — check for NaN when a whole VFX subtree "doesn't exist").

## MYSTERY DUNGEON v3 — ROAM/CHASE AI, GROUND LOOT, SILENT ENEMY TURNS, NO SPAWN ZONES, L5 START (2026-07-17) — data.js, battle.js, map.js, three-renderer.js, index.html

Difficulty + pacing pass ("couldn't get past floor 5, enemy turns too slow"):

- **Roam/chase enemy AI (battle.js, MD runtime block):** every P2 unit on a floor
  wakes with `u._mdAlerted=false` and `u._mdHomeRoom` (its spawn room rect from
  `entry._mdRooms`, emitted by generateMdFloor; corridor spawns get a ±2 pseudo-
  room). `_mdEnemyRoam(unit)` is a pre-step in `runComputerTurn` (before
  aiTakeTurn, same contract as `_mdGuardRegroup`): unalerted monsters amble to a
  random `getMoveTiles` tile INSIDE their home room (65%) or idle, `ap=0`, done —
  they never attack/cast/leave the room. Alert triggers (checked at the top of
  their turn): took any damage (`hp<maxHp`), a party member inside their home
  room, or party member within `getEffectiveAwr` AND `isInVision` (walls block).
  Alert is permanent, ripples to same-room packmates, and logs "👁 spotted" +
  '❗' float ONLY when the monster is screen-visible. Alerted = stock unit AI.
- **Silent hidden enemy turns:** `_mdHiddenEnemyTurn(u)` = MD floor && P2 &&
  `!_shouldCameraFollowUnit(u)` (fog screen-truth). When true:
  `_continueBlitzWithUnit_impl` skips showTurnBanner + showPlayerTurnAnnounce and
  drops its 650ms delay to 60ms; `maybeTriggerComputerTurn`'s 350ms
  runComputerTurn delay → 60ms. Fog-hidden walks already skip the walk anim, so
  a far-room monster turn now resolves in ~0.2s with zero UI noise.
- **Spawn zones GONE in MD:** `autoGenerateSpawnZones` (map.js) MD branch now
  sets `state.spawnZones = null` (was: authored-spawns-verbatim copy) and
  `_mdOnBattlePrepared` re-nulls it. Kills the pulsing overlays (which leaked
  enemy spawn positions through fog + on the minimap), the 15%/turn friendly-
  zone regen monsters got by idling home, and the 35%-maxHP enemy-zone scorch
  on random maze tiles. All consumers null-guard (verified: end-of-round
  regen/scorch, recall, CTF, intro cine (MD-ineligible anyway), tower gen,
  three-renderer overlays/walls/minimap).
- **Level 5 start:** `_mdLoadFloor` run level = `max(5, floor)` (MD_START_LEVEL).
  Enemy levels unchanged (floor-matched, a step behind) → floors 1-4 are now a
  real on-ramp. Enemy count softened in generateMdFloor:
  `1 + floor/3 + (partySize-1)`, cap 7 (was `1 + floor/2 + partySize`, cap 8).
- **Ground item pickups:** generateMdFloor scatters 3-5 items on plain room
  tiles (skips stairs/spawns/spring/vein/pool; 30% healPotion, 20% manaPotion,
  12% entropyGrenade, 10% panacea, 8% adrenalStim, 20% bane) → `entry._mdItems`
  → live-copied to `state._mdItems` in `_mdOnBattlePrepared`.
  `_mdCollectItemsOnTile(unit,x,y)` (battle.js) grants to P1 non-NPC units,
  respects `getItemCapForClass` + `unitItemsFull` (over-cap finds stay on the
  floor), logs + '📦 +1' float + uiConfirm sfx. Hooked per path step in
  `resolveMovePath` (walk-OVER collects without stopping) and at the top of
  `_mdCheckStairs` (covers jump landings). Rendered by
  `rebuildMdItemPickups`/`_updateMdItemPulse` (three-renderer.js, next to the
  spawn-zone overlay calls): bobbing THREE.Sprite emoji (canvas texture of
  ITEM_META icon) over a pulsing glow disc, per-frame `visible` gated on
  `_fogVisibleSet` so fogged loot stays hidden; serial includes tileSize.
- Floor-start log now mentions loot count + the roam/sneak mechanic.

## 2026-07-23 — Dual-tech cut-in cinematics (Combos + Entropy Strike) + per-combo impact VFX
- **ccin-\* cut-in system** (styles-cinematic.css end; builder `_ccinShowCutin`
  in battle.js next to `_ewsShowBanner`): manga-panel caster showcase — angled
  skewed panels w/ animated speed-lines, CRT scanlines, type-accent ribbon,
  portrait (`getUnitPortraitUrl` face art, else `getBattleMapSpriteUrl` body,
  pixelated), unit name, slam-in/sheen/shatter-out anims, center `.ccin-name`
  slam + `.ccin-flash` whiteout. Two layouts: `ccin-combo` (2 big panels,
  initiator top-left / partner bottom-right, panel 1 slides from right via
  `ccin-from-r`) and `ccin-team` (4 small edge panels, ES). Overlay id
  `comboCutinOverlay`, z 5150, pointer-events none, self-dismissing.
  `opts.mute` suppresses its sfx (guest replays). Panels reveal IDENTITY only
  (roster public via VS splash/logs), never positions.
- **Combos**: presentation extracted to `_comboPlayPresentation(initiator,
  partner, target, combo, T)` (battle.js, above doComboAttack; exported on
  window). T = host-decided clock {ccOK, sourceHold, launchAt, hitAt, hitGap,
  projMs, hits, mute, remote}. When `ccOK` (cinematicActionCam, no 2D duel
  up, offline additionally `_ccinEligible` fog check) doComboAttack stretches
  beat 1 (sourceHold 1750, `_noCinematic:true` so the 2D duel cutscene never
  doubles) and the presentation plays: cut-in page + per-caster casting
  circles/pillars (fog-gated `_shouldCameraFollowUnit`), type-tinted converge
  streams (`fireCombo` now takes typeA/typeB → sprite per type, + comet head;
  `_vfxCombo` forwards), one-two strike clips, then at hitAt: hard shake,
  `triggerHitstop(130)`, and a **per-variant signature recipe** from
  `_COMBO_IMPACT_FX` (battle.js, keyed by combo.name, all 21 registry combos;
  fallback = type-colored shockring+flash; beam recipes collapse fog-hidden
  caster anchors onto the target tile). multiHit visuals (alt strike clips,
  projectiles, crescent arcs, gold finisher) also live in the presentation;
  doComboAttack keeps damage only.
- **Entropy Strike**: cinematic extracted to `_ewsPlayCinematic(unit, targets,
  allies, hooks{applyHit,mute,remote})` (returns totalMs; doEntropyStrike
  passes applyHit). Adds: up to 4 ally cut-in panels during charge (shatter at
  sky-tear), `ThreeAnim.slowMo(0.45)` breath before annihilation, fog gates on
  the caster camera dive + per-ally casting circles (hidden enemy channelers
  no longer leak).
- **ONLINE (the big one)**: engine fns run HOST-ONLY (`_hostRunAndSync`), so
  guests previously saw NO ES cinematic and only cam+chrome for combos.
  online.js now wraps `_ewsPlayCinematic` / `_comboPlayPresentation` (bare
  identifier rebind, same pattern as animateStrikeLeap) → host emits
  `relay {type:'entropy-cine'|'combo-cine'}` (ids + T clock); guest handlers
  (dispatcher, after 'vfx3d') resolve units, look up the combo from their own
  registry, and replay via window.* with `{mute:true, remote:true}` — mute
  because ALL playSfx is already relayed ('sfx'), remote skips
  animateStrikeLeap (covered by 'strike-leap' relay). Guests re-decide panel
  visibility for their own fog view inside the presentation. Damage never
  rides the relay (state-sync authoritative).

---

## 3D AIR-GAP MAPS — bridges, storeys, roofs (2026-07-24)

Custom maps with air gaps kept breaking because most of the engine still keyed
off `getHeightAt(x,y)`, which returns the **column TOP**. On an air-gap map that
is the bridge deck / the roof — not the surface under the unit. This pass moved
every affected system onto **air pockets**.

### New primitives (map.js, exported on `window.GAME`)
- `getFloorBelowZ(x,y,z)` — highest solid block at/below z (counts roofWalkable
  building roofs). The surface a body at z rests on.
- `getCeilingAboveZ(x,y,z)` — lowest solid block above z, `Infinity` = open sky.
- `airBodyFreeAt(x,y,z)` — can a body hover at stand-height z? Feet occupy cell
  `z+1`, head `z+2`; a `roof` slab hugs the top of its cell so brushing one with
  your head is legal (mirrors `columnLaneClear`).
- `getFlightZChoices(x,y,prefZ,span,limit)` — legal hover altitudes near prefZ,
  nearest-first. Min clearance relaxes below `FLYING_ALTITUDE_CONFIG.minClearance`
  **only inside a tight pocket**, so flyers thread under a bridge but never skim
  an open field at altitude 1.
- `verticalSightBlocked(x1,y1,z1,x2,y2,z2)` — the vertical half of point-blank
  LoS. Blocks ABOVE each end's own standing surface count; the floor you stand on
  never occludes you, so hills/cliffs behave exactly as before.
- `wallOpeningRects(w)` — doorway/window rects for an edge wall (renderer + rules
  read the same function).

### What changed
- `isUnitAirborne` / `getMinFlyingZ` / `getMaxFlyingZ` take an optional `refZ`
  and resolve against the pocket. **2-arg calls keep the old column-top
  behaviour** — pass the unit's z at every new call site.
- `getMoveTiles` / `findMovePath`: airborne neighbours now sample
  `getFlightZChoices(nx,ny,cur.z,FLY_STEP_ALT_SPAN)` (span 2, capped 3) instead
  of one column-top-derived altitude. Output is collapsed to the nearest-z entry
  per column so the move overlay isn't three highlights deep.
- Airborne wall test uses the **destination-altitude** body span
  (`wallStepInfo(...,nz,nz,0)`). The old merged from/to span is exactly why a
  flyer next to a bridge could reach neither under it nor over it: the forced
  climb to `deckTop+2` stretched its body through the deck's parapet.
- `finishMoveAt` trusts the path's altitude for airborne movers instead of
  re-deriving it (the re-derive flung a flyer that had just gone under a bridge
  up onto the deck).
- `doAltitudeChange` lands on `getFloorBelowZ`, not the column top.

### Edge walls: doorways & windows
`state.edgeWalls` holds **exactly one record per edge** — walls do not stack. A
multi-storey facade is therefore ONE tall wall carrying `ops`:
```js
{ z0, h, tex, ops: [ {z:1,h:2,kind:'door'}, {z:5,h:1,kind:'win'} ] }
```
`ops` cells are ABSOLUTE. Legacy `door/doorH` + `win/winZ/winH` flags still work
and are migrated into `ops` the first time a door/window tool touches the wall.
Doors pass bodies + sight; windows pass sight/shots only.

### Fog / LoS
- Point-blank (Chebyshev ≤1, incl. same column) now runs `verticalSightBlocked`
  — a unit on the roof directly above you is no longer visible/shootable.
- `_isRayBlocked3D` no longer skips the WHOLE source/target column: it skips only
  cells at/below `z+1` (the eye), so your own ceiling occludes you.
- Sight-blocking TERRAIN occludes the 2 cells above the surface carrying it, not
  the whole column — flyers see over walls, the span under a bridge stays clear.
- `_isUnitVisibleToViewer`'s awareness radius now REQUIRES line of sight (it was
  pure x-ray). `wallVision` units keep theirs.
- three-renderer `_unitLosSeen()` refines the 2D `_fogVisibleSet` with a z-exact
  probe (150ms cache). Strictly subtractive — it can hide a unit the tile set
  allowed, never reveal one.

### Rendering
- Water inset (`WATER_TOP_INSET`) applies whenever the fluid surface is **exposed
  to air**, not only when it's the column's last run — placing a block above a
  water tile used to pop the pond up by the inset.
- Canopy cutaway peels only the **first ceiling above the subject**
  (`ceilZ … ceilZ + window.EW_CANOPY_CUT_BAND` , default band 1). It used to
  vaporise every canopy above the unit, i.e. the whole column on multi-floor
  buildings.
- `rebuildWalls` emits a wall as full-width bands + flanking pillars around each
  opening rect instead of one box.

### Craters
`applyTerrainDeform` → `_settleArchitectureAfterDeform(modified)`: a wall that
lost one level of support slumps onto the new ground, a wall whose footing is
gone collapses, and roof slabs with no wall / column / neighbour carrying them
come down (3 relaxation passes). Bumps `_wallVersion` / `_voxelVersion`.

### Map editor
- Tools: **Doorway**, **Window**, **Floor**, **Fill Roof**, **Fill Floor**,
  **Erase Slab**, **Place Building**, **Nexus Zone**.
- `_meSlabH` (Slab H stepper): 0 = auto (nearest wall top via
  `_meNearestWallTop`, ring search — interior tiles used to fall back to
  floor+2 and lay the slab a level low), >0 = cells above `_meColFloorZ`.
- `_meFloodEnclosed(sx,sy,rz,cap)` powers the fills; reports `open` when the
  room leaks so the fill warns instead of carpeting the map.
- `_meStampBuilding(ox,oy)` = `_meBldPlan(ox,oy)` (pure, no side effects) +
  `_meBldApply(plan)`. Splitting it is what lets the HOVER GHOST draw the exact
  structure that a click will stamp (see below). Click/hover = NW corner anchor.

- Spawns carry `z`; nexus zones carry `z` (`_meNexusZ`, exported as
  `window._customEditorNexusZ`). `_initNexusFromObjects` paints the zone terrain
  into that voxel LAYER instead of the column top, and `nexusZoneContains` takes
  an optional z (±1 tolerance) so a unit on the roof isn't "in" the room's nexus.
- Multi-storey recipe (also in the panel's help text): walls h=3 → Slab H 3 →
  Fill Floor → next wall ring with Z-Lock at that layer → Slab H 6 → Fill Roof.

### Building Placer v2 (2026-07-25) — map.js, ui.js
Everything is decided in `_meBldPlan` and rendered twice: once as the ghost,
once as the stamp. Reading the plan object is the fastest way to debug it.
- **Hover ghost** — `window._meBldHoverTile(x,y)` (called from ui.js
  `handleTileDragEnter`, and from `#meGrid`'s pointermove on the legacy flat
  editor). Builds a scene-root THREE group `bldGhost`: footprint pad, per-edge
  wall silhouette at true height, doorways green, passages cyan, stair steps
  amber, plus a CSS2D summary tag; `_meBldGhost2D` tints the flat board the
  same way. Cleared on tool change, on stamp, on editor exit, and by a
  document-level pointermove when the cursor leaves the board. It is added to
  the SCENE ROOT, not terrainGroup/objectGroup, so it never intercepts picks.
- **Two entrances, always** — `_meBldEntrances`: chosen face + "Door 2"
  (default = opposite face), centre bay first then outward, never on a passage
  bay and never on a face flush with the map edge (that door opens into the
  void). Doorway ops are `h = min(2, SH)` because `_ewBodyFitsDoorway` needs
  BOTH body cells (feet z+1 and head z+2) open.
- **Auto-connect** (🔗 toggle, `_meBldConnect`) — `_meBldSnapOut` slides a
  footprint that would overlap a tracked room out until they only TOUCH (share
  one wall line, least-movement axis, ≤8 passes), then `_meBldPassages` finds
  every contiguous run of PRE-EXISTING wall on the new perimeter and cuts a
  `ME_BLD_PASSAGE`(=2)-tile passage centred on it. One record per edge, so
  cutting it opens both sides at once. Works against hand-drawn walls too.
  `_meBldApply` MERGES a shared edge (max height, both op sets, deduped)
  instead of overwriting — a 1-storey annexe used to truncate its neighbour's
  3-storey facade.
- **Rooms are tracked** — `_meBldRooms = [{x0,y0,x1,y1}]`, in the undo
  snapshot and in save / load / export / import as `bldRooms` (absent = []),
  so snapping still works on a reloaded map. `ME_BLD_MIN`(=4) is the size
  stepper's floor: 4×4 is the smallest room that fits a 2-wide passage AND a
  stair run without sealing itself.
- **Stairs** (🪜 toggle) — `_meBldStairPlan`: one flight per storey change plus
  a rooftop hatch when capped and ≥2 storeys. A flight is `SH-1` one-cell steps
  along the interior ring (`_meBldRing`, consecutive entries are always cardinal
  neighbours so a flight can turn a corner), then one step up onto the slab —
  every rise is exactly `MAX_CLIMB_HEIGHT`, so climbing is an ordinary walk, no
  `stairs` object needed. The slab above the top 2 steps is NOT laid (that hole
  is the stairwell; without it `getWalkableSurfaces` rejects the top step
  because `zSet.has(z+1)`). Holes are per SLAB LEVEL, and only the flight
  DIRECTLY below blocks the next one — blocking every past hole starved 6-storey
  4×4s of anywhere to put the upper flights.
- **Wall style** (🏰 toggle, `_meBldUseWallStyle`) — the Walls & Roofs panel's
  cap (crenellations / overhang), inner texture and flip now apply to the
  building. `see`/`low` only apply to a SINGLE-storey building (they can't hold
  a floor and `wallOpeningRects` refuses openings on them); there the doors are
  stamped as real GAPS in the ring instead of ops, or the building would be a
  sealed box.
- One building per pointer-down (`_meBldStrokeDone`): the paint pipeline
  re-fires the active tool for every tile the pointer crosses, which used to
  stamp a whole terrace from one twitchy click.

### Console kill-switches
`window.EW_CANOPY_CUT_RADIUS`, `window.EW_CANOPY_CUT_BAND`,
`window.EW_DISABLE_CANOPY_CUTAWAY`.

## Prismatic / psychedelic VFX kit (2026-07-25) — three-vfx-effects.js, index.html
Prism Burst and Bad Trip both shipped on shared element defaults (a generic
divine bolt and a generic psi bolt + `_psychic_dark_impact`). They now have
bespoke shows, and — more usefully — the shows are built out of **seven new
general-purpose primitives** that any future spell can reuse. Everything lives
in the "PRISMATIC / PSYCHEDELIC SIGNATURE KIT" block just above
`_spell3DGeometry`, and every primitive is exported on `window.ThreeVFXEffects`.

### New reusable primitives (all `sig*` on `ThreeVFXEffects`)
- **`sigWireframe3D(geo, opts)`** — the big one. Takes ANY three.js geometry
  and returns a Group of thick, glowing neon wire bars: one open cylinder per
  unique edge (via `EdgesGeometry`), optional `joints:true` spheres so corners
  don't gap. Exists because `LineBasicMaterial.linewidth` is ignored on every
  desktop GL backend — a 1px wireframe is invisible at battle zoom. All bars
  SHARE one material, so the caller animates colour/opacity in one assignment
  (`group.userData.wireMat`). opts: `{material|color, radius, radialSegments,
  joints, renderOrder, thresholdDeg}`. Verified edge counts: 3-sided cylinder
  (triangular prism) = 9 edges, octahedron detail 0 = 12.
- **`sigPrismRefraction3D(fromTx, fromTy, toTx, toTy, opts)`** — Dark Side of
  the Moon as an attack. A white wireframe triangular prism folds out of
  nowhere on the caster→target line, a hard white beam lances into its face,
  and seven ROYGBIV tubes fan out of the far face and converge on the victim,
  ARRIVING AT `opts.flyMs` (so it drops straight into any travel handler).
  Fires `sigSpectrumBurst3D` + the spell's mapped `impact` layers on arrival —
  it is a COMPLETE bolt replacement. opts: `{flyMs, spellId, prismAt,
  prismLift, prismSize, spread, wireColor, linger}`.
- **`sigSpectrumBurst3D(tx, ty, opts)`** — rainbow detonation: white core,
  seven phase-offset spectrum shock rings stacked a hair apart in Z, seven
  light lances splayed up and AWAY from the caster (`_sigYawToward`), plus
  spectrum-ordered pool motes, flash, shake and a bloom pulse.
- **`sigNeonGrid3D(tx, ty, opts)`** — vaporwave floor grid (`LineSegments`) +
  a breathing octahedral wire cage over the victim + pulse rings racing
  outward, the whole thing hue-cycling. opts: `{radiusPx, divisions, rings,
  cageDetail, hue, hueRate, ms}`.
- **`sigFractalTunnel3D(tx, ty, opts)`** — nested wireframe polygons scrolling
  upward and widening, one hue per ring: the DMT tunnel. `opts.sides` picks the
  shape (3 = triangles, 6 = hex…).
- **`sigKaleidoscope3D(tx, ty, opts)`** — counter-spinning mandala discs on the
  ground AND overhead, hue-cycling through the wheel. Texture is
  `_sigKaleidoTex()`: a cached 12-fold mirrored motif with nested fractal
  triangles at the core, drawn pure white and tinted per use.
- **`sigPsychedelicTint(opts)`** — full-screen rolling `hue-rotate` +
  saturation crush on `#threeCanvas` with a colour-dodge wash on top. Same
  shape as `_sigFlashbackTint` (one at a time, self-cleaning, no-ops on the 2D
  renderer) with a `setTimeout` belt-and-braces cleanup — `clearAll()` killing
  the ticker mid-wash would otherwise leave the battlefield stuck under a
  filter.
- **`sigBadTrip3D(tx, ty)`** — the four above composed + three staggered
  laughing skulls + spectrum sparks + magenta flash. Use it as the worked
  example of how to stack primitives into one set-piece.
- **`SIG_SPECTRUM`** — the ROYGBIV int array every prismatic effect refracts
  into. Its pool counterpart is `_SIG_SPECTRUM_SPRITES` = `laser-red, ember,
  steel-spark, acid-green, spark-blue, plasma, psi-pulse` — the closest ROYGBIV
  run available from the procedural mote sprites. **Do NOT use `ring-1..7` for
  this**: they look like a rainbow in `_spriteMap` but they are R2 ring-shaped
  DECAL PNGs, so at mote size they read as invisible specks.
- `sigSkull3D` now takes `dx` / `dz` (px offsets off tile centre) and `yaw`, so
  a caller can hang a whole crowd of cackling skulls around one victim instead
  of stacking them all on the tile centre. Also newly exported.

### Two new BOLT behaviours (engine-level, reusable)
The bolt intent is the only hook that knows BOTH caster and target, so it is
where travel-shaped signatures belong. Two opt-in flags on a bolt def:
- **`boltPrism: true`** — `_fireBoltMapped` intercepts and hands the whole
  travel to `sigPrismRefraction3D` instead of drawing a bolt (same pattern as
  `raceCannonball` → `_sigCannonShot3D`). `boltPrismColor` tints the wire.
- **`boltGeometry: true`** — the bolt still flies, and fires the spell's
  `_spell3DGeometry` signature when it LANDS. This closes a real gap: bolt
  spells previously could not carry a 3D apparition at all, because
  `playProjectileToUnit` returns right after firing the bolt and the `impact`
  intent (the only thing that runs `_spell3DGeometry`) never executes. Any bolt
  spell that wants an arrival set-piece now just sets this flag.

### Wiring
- `racePrismBurst` → `{ bolt: '_bolt_prism', impact: 'prismBurst_impact' }`,
  `_spell3DGeometry.racePrismBurst` = spectrum burst. Its old
  `_BOLT_WIRING` entry (`_bolt_divine`) was removed — `_BOLT_WIRING` is applied
  at ~line 1941 and would be OVERWRITTEN by the later block anyway, but a stale
  entry is a trap for the next reader.
- `raceBadTrip` → `{ bolt: '_bolt_psychedelic', impact: 'badTrip_impact' }`,
  `_spell3DGeometry.raceBadTrip` = the full hallucination.

### Online parity (RULE #2)
Both spells ride the **bolt intent**, which goes through `VFX3D.fire()` —
already wrapped by online.js's host→guest relay, and `fromX/fromY/toX/toY/
fromZ/toZ/flyMs` are all on the relay's param whitelist. So the guest replays
the identical show with zero new plumbing. **The ricochet bounce comes free
too**: `_applyRicochetDamage` re-enters `playProjectile` with the same
`spellMeta`, so the bolt mapping fires again and the prism refracts a second
time from the first victim to the second — no battle.js change needed.

### Gotchas learned
- `TubeGeometry` is INDEXED and its indices run in path order, so
  `geometry.setDrawRange(0, n)` is a clean, free "extend the beam" animation —
  no per-frame geometry rebuild. Round `n` down to a multiple of 3. (A 44-seg
  tube has 1320 indices.)
- To stand a triangular prism up the way the album cover does, don't chain
  Euler angles — build the basis directly: `Matrix4.makeBasis(x, perp, up)`
  with `perp = (-dir.z, 0, dir.x)`, then `Quaternion.setFromRotationMatrix`.
  Cylinder local +Y is the extrusion axis, local +Z is the first vertex.
- A group whose children are laid out in ABSOLUTE world coordinates must sit at
  the origin with identity rotation; put the one rotated thing (the prism) in a
  child sub-group. Rotating the root warps every beam.
- `_sigRun`'s cleanup disposes each mesh's material as it traverses, so a
  shared material gets `dispose()`d N times — harmless (it only dispatches an
  event), but geometry must NOT be shared unless flagged `_ew_shared`. Give
  every ring/lance its own geometry (or `.clone()` a template and dispose the
  template).
- Module-scope `new THREE.Vector3()` in this file is a hazard: if the THREE CDN
  is slow the whole IIFE throws and EVERY effect definition is lost. Build
  shared vectors lazily (`_sigUp()`).
- Don't let a composed effect double-shake: `sigBadTrip3D` calls `_sigShake`
  itself, so `badTrip_impact` deliberately has NO `shake` key.

### Verification
Headless harness (`scratchpad/smoke.js`): loads real three.js **r128** plus
`three-vfx-effects.js` in a `vm` context with the game globals stubbed
(CONFIG / state / ThreeVFX / ThreePost / canvas 2D / img), then drives every
primitive and both `fire('bolt', …)` end-to-end paths through their full
timelines on a fake clock. All 22 checks pass, scene children return to 0 (no
leaks), ~700 pool particles spawned. Every r128 API used was confirmed present
(`EdgesGeometry`, `OctahedronGeometry`, `TubeGeometry`, `CatmullRomCurve3`,
`Matrix4.makeBasis`, `Vector3.fromBufferAttribute`, `setDrawRange`,
`Color.setHSL`). NOT playtested in-browser (RULE #1c) — the R2 upload has to
happen first.

## SPELL GRADE — shader post-FX for spell beats (2026-07-25) — three-post.js, three-vfx.js, three-vfx-effects.js, ui.js, index.html

**Ask.** "Can we use shaders for spell animations — make the map and background
go dark except the caster, the VFX and the target; more chromatic aberration
and cycling colours like Bad Trip; and a lot of spells just look like white
blobs of light." Target look: cult-classic PS1-era esoteric psychedelic JRPG.

### 1. `ThreePost.spellGrade()` — the shader layer (three-post.js)
A timed beat (rise → hold → ease-out fall) driven through the **existing
cinematic pass** — no new fullscreen pass, so it costs nothing when idle. New
uniforms on `_CinematicShader`:

| uniform | what it does |
|---|---|
| `uSpotDim` + `uSpotA`/`uSpotB` (vec3 `uv.x, uv.y, radius`) | pools of light on the caster + target; everything else darkens and desaturates |
| `uSpotSoft` / `uSpotLift` | pool feather; how much of the night grade the pool lifts back out |
| `uTrip` + `uHue` | hue rotation about the (1,1,1) grey axis (Rodrigues) + saturation blowout |
| `uWarp` | UV wobble — the frame breathes/melts (two beat frequencies per axis) |
| `uChromaRadial` | radial RGB split in px, R/B pulled along the radius and G along the perpendicular. INDEPENDENT of the CRT filter's own `uChromaShift`, so it reads with CRT off |
| `uGradeTint` / `uGradeTintAmt` | per-archetype colour push |

**The spotlight does not hide the spell.** Pixels are exempted from the dim by
LUMINANCE (`smoothstep(0.45, 0.95, lum)`), so additive VFX and their bloom keep
burning anywhere on screen — the battlefield goes black, the spell stays lit.

**Focus points are WORLD-space**, projected per frame in `render(cam)` via
`Vector3.project`; the radius is measured by projecting a second point pushed
along the camera's right axis (`matrixWorld.elements[0..2]`) and taking the
screen gap, expressed in units of screen HEIGHT so the pool stays round at any
aspect. Pools therefore track through camera pans/orbits for free.

API: `spellGrade(opts)`, `spellGradeFocus(points)`, `spellGradeKick(px, ms)`
(short additive aberration snap for the impact frame), `spellGradeClear()`,
`isSpellGradeActive()`. Overlap rule matches `dramaDim`: a weaker beat never
cuts a stronger one short. Scaled by the Impact FX slider; killable with
`window.EW_DISABLE_SPELL_GRADE = true` or the new **Spell Cinematics** toggle
in the pause menu (persisted as `ew_spellGrade`, default on).

**Exposure caveat:** `dramaDim` pulls `toneMappingExposure` down globally.
While a SPOTLIT beat runs that is skipped — a global exposure drop would take
the caster and target down with everything else.

### 2. Per-particle tint (three-vfx.js) — killing the white blobs
252 of the 609 effect recipes build their core out of the warm-white `flash`
gradient and ~40 more out of `shockwave`; that is *why* so many spells read as
the same white blob. The pool hands every particle its own `SpriteMaterial`,
so a colour multiplier was free: `spawn({ tint })` accepts `0xRRGGBB`,
`'#rrggbb'` or `{r,g,b}`, normalized to peak ~1.12 (raw multiplication always
DARKENS, which would read as dull rather than coloured).

`_emitLayer` passes `layer.tint` through, and `fire()` hands `_spawnEffect` an
**auto-tint** resolved from the spell's staging archetype which applies only to
the two neutral sprites (`_NEUTRAL_SPRITES`). Explicit `layer.tint` always
wins. Measured: **136 of the 204 spells with impact particles now emit tinted
particles**, across **16 distinct flash colours**, with zero recipe edits.

### 3. Archetype grade profiles (three-vfx-effects.js)
`_STAGE_GRADES` gives each of the 17 staging archetypes a tint/chroma/trip/
warp/hueRate profile, fired from the existing `windup` / `burst` / `finish`
beats via `_stageGrade()`:
- **light** — nothing on windup, a small aberration kick on the burst
- **standard** — colour push + kick, no world-dim
- **heavy / ultimate** — the full beat: spotlight the caster + target, drain
  the rest of the board, archetype tint, trip/warp/chroma per profile
  (`_STAGE_TIERS.dim` raised to 0.58 / 0.80 now that it is spotlit, not global)

Live spread over the 468-spell registry: 88 light / 234 standard / 119 heavy /
27 ultimate — so ~146 spells get the world-drop treatment.

New **`mind`** archetype resolution runs FIRST in the name regex (`psych|mind|
hypno|halluc|nightmare|dream|trance|…`) — it would otherwise be swallowed by
the `unholy` test on words like "nightmare". 14 spells land there: Psychosis,
Mind Shatter, Bad Trip, Nightmare Pulse, Psychic Beam, Dream Siphon, Hypnotic
Pulse, Trick Room, Remote View, Omni-Vision, Cosmic Sight, Encore, Tune
Frequency, Pulse Lattice. Per-spell overrides go in `SPELL_STAGE_MAP[id].grade`
— that is the one-line hook to make any spell trip.

### 4. `_sigPsychedelicTint` is now a real shader
It used to set a CSS `filter: hue-rotate(...)` on `#threeCanvas`, which drags
the whole canvas's compositing around, can't do aberration, and can't spare the
caster/target. It now delegates to `spellGrade` and keeps the DOM version only
as a fallback for a build where the post stack failed to init.

### 5. Two bespoke signatures
- **`_sigPsychosis3D`** — the world COLLAPSES INWARD (vs Bad Trip's outward
  hallucination): hexagonal fractal tunnel, mandala, a rune cage spinning the
  wrong way, 26 spectrum-tinted motes spiralling IN, one silent skull, and the
  trip grade with the victim spotlit.
- **`_sigMindShatter3D`** — a wireframe icosahedron (the intact mind) snaps
  shut and tightens while the aberration winds up, then BREAKS at 34%: every
  bar flies outward spinning, spectrum shards scatter, `spellGradeKick(14)`
  tears the frame on that exact frame.

### Online parity (RULE #2)
Zero new plumbing. Everything rides the `windup`/`burst`/`finish` and `impact`
intents, which already go through `VFX3D.fire` — the function online.js wraps
for the host→guest relay — and `sx/sy/tx/ty` are already on the relay
whitelist. The guest grades its own frame from the same beat, fog-gated by the
existing `_isTileVisibleToViewer` check in the relay handler.

### Verification
`node --check` on all four JS files, plus a `vm` sandbox harness that loads
data.js + three-vfx-effects.js with stubbed globals and drives `fire('windup'
| 'burst' | 'impact', …)` for the whole 468-spell registry: confirmed the
archetype/weight spread above, the grade payloads per weight tier, and the
auto-tint counts. NOT playtested in-browser (RULE #1c).

## LEVEL COMBAT MATH rework (2026-07-25) — data.js, state.js, battle.js, ai.js, ui.js, hud.js

**Symptom.** Challenge Battle 1, player unit level 1 vs a level-1 enemy: both
sides chipped for 1–3 HP a swing, abilities barely better, and the match ran
past 12 rounds. The same disease existed at every level, just less visibly.

**Root cause (measured, not guessed).** Flat damage used to be scaled by the
ATTACKER's `levelScale()` and mitigation by the DEFENDER's. That reads as
"proportional" but isn't, because `atk/def/mdef/int` grow **additively** on top
of the race base (`LEVEL_TOTAL_STAT_GAINS`) while HP is a pure multiple of the
level curve. So a level-1 unit swung with 82 of its eventual 140 ATK into a
fully compressed HP bar. Measured same-level numbers *before* the fix
(homosapien, `?v=20260725g`):

| lvl | HP | basic attack | Fire |
|---|---|---|---|
| 1 | 49 | 2 (4.1%, **25 hits**) | 7 (14.3%, 8 casts) |
| 100 | 985 | 67 (6.8%, 15 hits) | 134 (13.6%, 8 casts) |

Two compounding factors: (a) level 1 was ~2× *proportionally* weaker than the
cap, and (b) the cap itself needed 8 casts / 15 hits for one kill with a
1-action-per-turn turn model. Plus MP: `EW_MP_L1_FRAC = 0.20` gave a level-1
Black Mage 63 MP against a **flat** 30-MP Fire — 2 casts for the whole battle,
with 3%-of-pool regen refunding 2 MP a round. After those 2 casts the only move
left was a 2-damage punch. That is the twelve rounds.

**Fix — three knobs, all in the `LEVEL COMBAT MATH` block of `data.js`.**

1. **`levelPowerStat(unit, key)`** — every damage/armour formula now reads ATK /
   INT / DEF / MDEF at its **level-cap equivalent** (current stat + growth not
   yet earned; exact when the unit carries `_lvlStatGains`, which everything
   built through `setUnitLevel` does). Race and job differences are untouched —
   only the *level* component is flattened, because level advantage is (3)'s
   job. Adds exactly **0** at the cap. Read through `pwrAtk()`/`pwrInt()` in
   battle.js and `_aiAtk()` in ai.js — never `unit.atk` directly in a damage roll.
2. **`EW_COMBAT_PACE = 1.75`** — a single time-to-kill dial applied to flat
   damage **and** flat mitigation alike, so every relative ratio (class, race,
   spell, armour's share of a hit) is preserved exactly and only the round count
   moves. Set it to `1` to restore pre-2026-07-25 magnitudes byte-for-byte.
3. **`levelGapMult()`** — `1.08^(attackerLevel − defenderLevel)`, clamped
   `[0.30, 3.50]`. This is the classic-JRPG level gap, and unlike the implicit
   one that (1) removed it is **consistent**: +10 levels means the same thing at
   level 5 and at level 80. Inert in PvP (all units level 100 ⇒ gap 0).

Plus `EW_MP_L1_FRAC 0.20 → 0.42` — a fresh caster gets 4–5 casts of a starter
spell instead of 2. Spell MP **costs stay flat at every level**; only the pool moves.

**The three resolution-time scales** (use these, don't hand-roll `levelScale`):

| helper | for | formula |
|---|---|---|
| `offenseScale(src, tgt)` | flat DAMAGE | `levelScale(tgt) × EW_COMBAT_PACE × levelGapMult(src, tgt)` |
| `defenseScale(tgt)` | flat MITIGATION (armour, bulwark, hourglass, height soak) | `levelScale(tgt) × EW_COMBAT_PACE` |
| `supportScale(tgt, src)` | flat HP-SPACE (heals, shields, %-HP floors) | `levelScale(tgt)` — no pace, no gap |

Damage resolves in the **victim's** magnitude space (it's their HP bar it has to
eat through), which is why `offenseScale` takes the target's level, not the
source's. Source-less hazards (DoT ticks, turret blasts) keep
`opts.scaleByTargetLevel: true` and resolve at gap 1.

**Result — same-level time-to-kill is now flat from level 1 to 100:**

| lvl | HP | MP | basic attack | Fire | Fire casts on a full pool |
|---|---|---|---|---|---|
| 1 | 49 | 133 | 6 (12.2%, 9 hits) | 11 (22.4%, **5 casts**) | 4 |
| 10 | 86 | 140 | 10 (11.6%, 9) | 21 (24.4%, 5) | 4 |
| 20 | 150 | 152 | 18 (12.0%, 9) | 36 (24.0%, 5) | 5 |
| 50 | 411 | 204 | 49 (11.9%, 9) | 98 (23.8%, 5) | 6 |
| 100 | 985 | 316 | 117 (11.9%, 9) | 235 (23.9%, 5) | 10 |

**And the level gap now bites (basic attacks vs a level-20 defender):**

| attacker | hits to kill the L20 | hits it survives from the L20 | gap |
|---|---|---|---|
| L10 | 30 | 4 | ×0.46 |
| L17 | 12 | 7 | ×0.79 |
| L20 | 9 | 9 | ×1.00 |
| L23 | 6 | 12 | ×1.26 |
| L30 | 4 | 33 | ×2.16 |

A 2–3 level deficit is a ~25% swing — recoverable with a type advantage (×1.30
effect × ×1.25 STAB), a flank, high ground or a crit. Ten levels is a rout.

**Invariants to preserve when touching this.**
- `levelPowerStat` adds 0, `levelGapMult` is 1 and `levelScale` is 1 at the cap,
  so **PvP/Arena differs from the old game only by `EW_COMBAT_PACE`.**
- Any NEW damage roll built from ATK/INT must go through `pwrAtk`/`pwrInt`
  (`_aiAtk` in ai.js), or it silently under-hits at low level again.
- Any NEW flat damage/heal/shield must pick the right scale from the table
  above. Heals and shields are HP-space — pacing them would cancel the pace.
- The damage previews mirror the engine (`_pvLs`/`_pvLsT`/`_pvLsS` in ui.js
  `predictTargetOutcome`, `_esLs`/`_esLsT`/`_esLsDot`, `_baLs`/`_baLsT`, and
  `_dbNum`/`_dbNumS` on the hud.js spell card). Change the engine, change these.
- ai.js `_aiKillHp(target, attacker)` de-scales through `offenseScale` — that's
  what makes the AI respect the level gap when it asks "can I kill this?".

## 2026-07-27 — End-of-match redesign: 3D victory podium + achievements fix (battle.js, styles-cinematic.css, index.html)

**Achievements bug (the perpetual 14/14).** `checkAchievement` fired for ANY
acting unit — an enemy/CPU double-kill, overkill, last stand, crit streak or
combo unlocked achievements on the *player's* profile, so every store crept to
14/14 and both end-screen readouts were lies. Fixes in `checkAchievement`:
- `if (state.devAutoSim) return;` — dev-sim can't farm the trophy case.
- `if (unit && unit.player !== getViewerPlayer()) return;` — unit-scoped
  triggers must come from the viewer's own units. Null-unit triggers
  (ace/perfectVictory/weatherSurvivor/winStreaks) stay gated at the call site.
- One-time store repair in `loadAchievements()`: any entry with
  `unlockedAt < _ACH_REPAIR_CUTOFF` (2026-07-27T12:00Z) is deleted and the
  store re-saved — all pre-fix unlocks were suspect. Idempotent, repairs each
  profile slot as it loads. Post-fix unlocks persist normally.
- End screen now shows only match-earned chips + ONE career line
  (`.vic-career-ach`, count + gradient progress bar); the full 14-item grid
  (which read as "earned this match") is gone — trophy case lives in Profile.

**3D victory podium.** POST_MATCH keeps `state.phase='battle'`, so the Three
renderer keeps running behind `#resultOverlay` — the redesign stages the LIVE
scene as the end-screen backdrop instead of the painted 2D sprite lineup:
- `_stageVictoryPodium()` (battle.js, above `showResultOverlay`): winning team
  sorted kills→damage, teleported into a chevron at board centre (MVP one row
  toward the camera), visually revived (`dead=false`, hp refilled), faced
  `{dx:0,dy:1}`, fog forced off. Mutating x/y/dead/hp is enough — the renderer's
  per-frame `_computeUnitSerial` diff triggers `rebuildUnits()` automatically.
- Camera: `camera.moveTo({x,y,zoom,tilt:60,yaw:0,_allowZoomChange,_bypassCap,
  _fogAllowed})` for a near-horizon hero shot, then a rAF loop of
  `camera.snap({yaw: sin, tilt: 60+sin})` for slow psychedelic drift.
- Flourishes: `ThreeRenderer.strikeRT.playAnim(uid, ['castAOE','cast'])` — MVP
  opens with a charged cast, random front-liners keep pulsing every ~3-5s.
- ORDERING IS LOAD-BEARING: staging runs at the very END of
  `showResultOverlay`, after career stats, gold banking
  (`_accountBankMatchGold` reads `u.dead` for the no-deaths bonus!) and every
  stat readout snapshot the real outcome. `_teardownVictoryPodium()` restores
  every mutated field; wired into `hideResultOverlay` and
  `prepareBattleStateFromCurrentBuilds`.
- Online parity: viewer-local, no relay needed — match is decided, both
  clients stage the same lineup from their own final state; fog-off at match
  end is the standard full reveal.
- CSS: `.result-overlay.vic-3d` goes transparent, hides the painted
  sky/ground/party, adds `.vic-vignette` (letterbox + CRT corner fade) and
  `.vic-scanlines` (flickering CRT lines). `body.vic-podium` hides everything
  in `#mapRow` except `#threeCanvas` + `#css2dOverlay` (nameplates stay, FPS
  style). Title is now iridescent gradient text (background-clip) with
  magenta/cyan chromatic-aberration ghost layers driven by `data-text`;
  planetary-glyph strip (`.vic-glyphs`) under it. `#vicMvpTag` MVP plate
  bottom-centre (portrait via `getUnitPortraitUrl`, sprite fallback).
- Fallbacks: renderer inactive / campaign / no-contest / dev-sim →
  `_canStagePodium()` false → old 2D sprite lineup renders exactly as before.
  Mystery-Dungeon + campaign overlays share the result DOM and explicitly
  clear `vic-3d` + the MVP plate.

## Match replay system (2026-07-27)
"Save the most recent match + play it back cinematically" — lives entirely in
`online.js` (MATCH REPLAY section at the bottom) + one main-menu button in
`index.html`. Architecture: the replay IS the online guest mirror, fed from a
recording instead of a socket. No re-simulation (RNG is unseeded — an action
log can never reproduce a match); we record the presentation stream itself.
- RECORDER: auto-records every local/VS-CPU match and every online-HOST match
  (guests can't — the engine/relay stream originates hostside; devsim skipped).
  Two sources, one timestamped event list:
  (1) delta state snapshots — `_ewRecTick` rides every `_broadcastState()`
      call (its guard now passes when `_ewRecOn()`), throttled to 120ms with a
      trailing capture. Per-top-level-key JSON dedup, per-UNIT dedup
      (`{_t:'U', o:[ids], c:{id:unit}}`), append-only fast path for grow-only
      arrays (`{_t:'A', a:[items]}` — battle log etc.). Codec round-trip is
      unit-tested (scratchpad codec-test.js pattern: encode → decode → exact
      state match incl. Set boxing + `_REPLACE_WHOLESALE`).
  (2) the full relay stream — `_emit('relay')` is tapped; all ~30 host-emit
      guards were mechanically rewritten `(_netOn && _isHost() || _ewRecOn())`
      so banners/action-cams/walk-jump-displace anims/strike leaps/VFX/SFX/
      cinematics are generated even offline. Lobby/control types are
      blocklisted (SKIP_RELAY).
  On `state.winner`: final capture, meta stamped, kept in memory
  (`window._EW_LAST_REPLAY`) AND gzip'd (CompressionStream) into IndexedDB
  `ew-replays-v1`/`replays`/`last` — localStorage's ~5MB quota is too small.
  Only the most recent match is kept.
- PLAYER: `window._ewReplayLastMatch()` (main-menu 🎬 Replay button; a
  "🎬 Watch Replay" button is also injected into `#vicBottom` after each
  recorded match — injected, not static HTML, because
  `_restoreResultOverlayButtons()` rewrites that container). Playback = a
  synthetic guest: snapshots resolve through an accumulator and apply via
  `_ewDeserializeInto` (exposed from the NET closure, same for
  `_ewSerializeState`); relay events dispatch through `window._ewApplyRelay` —
  the socket relay handler EXTRACTED out of `_connectSocket` to closure level;
  its 26 inline `NET.role === 'guest'` gates became `_ewMirrorView()` (true
  for real guests OR replay). Engine stays dormant: `maybeTriggerComputerTurn`
  has a replay guard, `clickTile` is wrapped to no-op, keyboard is swallowed
  by a capture listener. `NET.myPlayer` pinned to 1, controllers LOCAL/AI
  (stable `getViewerPlayer`), fog forced OFF each snapshot (toggleable),
  baseline snapshot applies onto a CLEAN slate (keys deleted first — the
  deserializer merges dicts, stale session state would leave phantoms).
  Camera: follow-active-unit baseline + all recorded action cams; "FREE cam"
  toggle drops the camera relay types (CAMERA_RELAY) so you can film your own
  shots — trailer workflow. Chrome: `body.ew-replay` hides HUD vic-podium
  style (canvas + nameplates/damage text stay), letterbox bars, auto-hiding
  control bar (pause/speed 0.5-4×/restart/cam/fog/letterbox/exit; Space ← →
  C F L Esc), progress readout, end card. Exit restores pinned state and runs
  `backToMainMenu()` (which restores `#startOverlay` inline styles — verified).
- GOTCHAS for future work: recording aborts if the match is left unfinished
  (only decided matches are saved); replay of a match recorded pre-refactor
  breaks silently if `_serializeState`'s shape changes → bump the recording
  `v` field; new relay types added to online.js are recorded automatically
  (nothing to do) but if one is session-control, add it to SKIP_RELAY; no
  seeking/scrubbing (deltas are forward-only) — restart is instant though.
  Debug hooks: `window._ewReplayInternals`, `window._EW_REC`,
  `window._EW_REPLAY`.

### Replay froze on the end-match tableau — Maps died in `_serializeState` (2026-07-27)
First bug report on the replay: "units standing like the end match screen, I can
see spells going off and the player playing but nothing is happening on screen."
That symptom (DOM banners/floating text/VFX overlays play, 3D board is a frozen
still) is the signature of **`renderFrame` throwing every frame** — three.js keeps
calling the animation loop, the exception aborts it before `renderer.render()`, so
the canvas keeps whatever was last drawn (here: the victory podium / final board).
Root cause chain:
- `state._monumentTiles` is a **Map** (`map.js _stampMonumentCollision`, non-null on
  every map with monuments). `_serializeState` boxed `Set`s but not `Map`s, and a
  Map has no enumerable own props → it serialized to `{}`.
- Live online this was masked: `_deserializeInto`'s merge branch kept the guest's
  own object when the key already existed. The replay's baseline **deletes every
  key first** (clean-slate rule), so the wholesale-set branch planted the bare `{}`
  on `state`.
- `rebuildTerrain()` then called `state._monumentTiles.get(x+','+y)` (and the grass
  pass `.has()`) → TypeError → frozen canvas, forever, because the terrain/object
  serials only update at the END of the rebuild that throws.
- Guests hit the SAME thing whenever their local `_monumentTiles` was falsy — this
  was an online bug too, not just a replay bug.
Fixes (online.js + three-renderer.js):
- `_serializeState` boxes Maps as `{_t:'M', v:[[k,v]…]}` at top level and one level
  deep, exactly like Sets.
- `_deserializeInto` rehydrates boxes via one `_unbox()` helper at EVERY depth —
  including the wholesale-set path, which previously left
  `state.foundByPlayer[1]` as a raw `{_t:'S'}` literal (every `.has()/.add()` on it
  throws). `_MAP_KEYS` (`_monumentTiles`, `_batTransformIds`) are coerced through
  `_toMap()` so recordings made before this fix still play.
- three-renderer: `_monumentMap()` returns the Map only when it really is one, so a
  lossy snapshot can never freeze the canvas again.
- Replay start/restart share `_applyBaseline()`: calls `ThreeRenderer.resetForNewMatch()`
  (playback always begins on top of a FINISHED match — leftover death/carry tweens,
  time-warp, clamped death-pose rigs and stale serials), applies the baseline in a
  try/catch that LOGS instead of silently leaving the old board up, then
  `invalidateUnits()` + `invalidateLayoutCache()` + `renderBoard()`.
- Playback now logs its event composition (`N snapshots, M relay`) — first thing to
  check if a replay ever looks dead again.
Lesson: any non-plain object on `state` (Map/Set/class instance) must be boxed by
`_serializeState` AND unboxed at every depth, or it silently becomes `{}` — and a
`{}` where the renderer expects a collection is a total black/frozen screen, not a
small glitch.

## 2026-07-28 — Online PvP bug batch (press-turn attack lockout, soft-lock, wrong loading-screen map, guest role leaking into VS CPU)

User + friend live-tested online PvP; four bugs, all root-caused and fixed.

### 1. Press turn: guest couldn't ATTACK ("not enough AP" at 2 AP) but could cast
Not an AP desync — unit fields sync wholesale and press writes only unit fields.
The guest's attack CLICKS were being eaten client-side:
- After emitting an action, the guest's `doAttack`/`doSpell` wrappers return a
  nominal delay → `_execAction` leaves `state._actionExecuting = true` (cleared
  only by the next state-sync apply, online.js `st._actionExecuting = false`).
- While that latch is true, `selectTargetFromMenu` and `clickTile` route EVERY
  click into `_tryQueueRepeat` — but the repeat queue is drained by
  `endUnitIfDone`, which only runs on the HOST. On a guest the queue never
  drains: clicks are consumed, and once `(queued+1) > unit.ap` it plays the
  error chirp — read by the player as "not enough AP".
- Spells still worked because the enemy quick-cast path (`hud.js
  _fireEnemyAction`) never checks `_actionExecuting`. That's the whole
  attack-blocked/spell-allowed asymmetry.
Fixes (battle.js + online.js):
- `_netGuestViewer()` helper; guests SWALLOW in-flight clicks instead of
  queueing them (latch clears ~RTT later — a forced broadcast follows every
  remote action — then fresh clicks emit normally).
- Guest `_execAction` watchdog shortened 8s → 1.5s (a missed sync no longer
  means 8s of dead input).
- Serializer skip list += `_repeatQueue`, `_actionExecutingWatchdog` (the
  host's setTimeout HANDLE used to stomp the guest's own watchdog id).
- `_applyRemoteState` re-resolves `st.comboPartner` into the fresh units array
  (it's a live unit ref kept across syncs while `st.units` is replaced
  wholesale — detached-stale `.ap` made combo reject at full AP).

### 2. Soft-lock: neither player had an active unit / action menu
The blitz loop is purely event-driven; between `maybeAdvanceTurn` nulling
`_blitzActiveUnitId` and `_continueBlitzWithUnit_impl` setting the next one,
only a pending timer keeps the match alive. Found three ways to drop it:
- `_continueBlitzWithUnit(null)` returned into the void (post-EOR restart with
  every unit frozen/spent/_dying). Now re-drives `maybeAdvanceTurn` after 800ms
  (next EOR ticks statuses → frozen thaws), like simul mode already did.
- Relayed guest `triggerEndTurn` had NO ownership/turn validation (unlike
  'engine'): a late/duplicate end-turn could zero ANY unit's AP (ui.js
  `unit.ap = 0` bypass via `data._selectedUnitId`) and re-enter
  `maybeAdvanceTurn` mid-advance, bumping `_blitzTurnGen` and killing in-flight
  EOR continuations WITHOUT clearing `_roundAdvanceInProgress`. Now validated:
  must be remoteP's turn, an active blitz unit must exist, named unit must be
  remoteP's.
- `_continueBlitzWithUnit_impl` had no generation guard → stale delayed
  activation could crown a dead/0-AP unit. Now gen-checked + re-validated.
- NEW watchdog (battle.js, near `_waitForAnimationsThen`): engine side only
  (host online / any local), fires after 15s of battle-phase with NO active
  unit AND no visible activity (walk/cinematic/banner/dying/camera — a real
  EOR always has beats running); force-clears `_roundAdvanceInProgress` and
  calls `maybeAdvanceTurn()`. The shot clock could never catch this state —
  `_shotClockExpired` bails when `_blitzActiveUnitId` is null.

### 3. Different maps on the two loading screens
The loading screen title (`battle.js _lsMapTitle`, also the cinematic title
card + HUD map chip) reads local global `activeGameMode` — and the ONLY
assignment to it is inside `applyGameMode`, whose guest guard ("Only the host
can change the map size") silently swallowed even the AUTHORITATIVE map id
from the server (ranked `match-found`) / host (`friendly-config`,
`game-mode` relay). `_rawApplyGameMode` was a bare alias of the same guarded
function — a bypass in name only. The match still PLAYED on the right map
(terrain rides the snapshot; CONFIG dims re-derived from synced boardTerrain)
— only the displayed identity was wrong.
Fix: `applyGameMode(modeId, authoritative)` — authoritative skips the guest
guard (and the host's re-broadcast/lock-reset); ranked + friendly config
paths pass true; `_rawApplyGameMode` is now a real bypass wrapper.

### 4. VS CPU after an online match: human seated as P2, his team on the CPU
Stale online identity — nothing ever reset it:
- `NET.myPlayer = 2` (guest) survived EVERY teardown path; `getLocalPlayer()`/
  `getViewerPlayer()` read it whenever `NET.online` (which `lobbyBackToPlayHub`
  and `lobbyBackToFriendlyMain` never set false).
- `state.builderSelectedPlayer = 2` (written by ui.js renderBuilder while
  online) is what the OFFLINE party-builder branch reads → the human's picks
  were written into `state.partyBuilds[2]` = the CPU's team.
Fix: all four teardown paths (`backToMainMenu` online branch,
`lobbyBackToPlayHub`, `lobbyBackToFriendlyMain`, `lobbyPlayOffline`) now reset
`online=false, myPlayer=1, builderSelectedPlayer=1`; `_msConfirm` (map.js)
also defensively re-seats P1 at every local match start.

Lesson (general): guest-side input plumbing must never depend on engine-side
drains (`_repeatQueue`), and EVERY relayed player action needs the same
ownership+turn validation as the 'engine' case — `triggerEndTurn` was the one
that slipped through and it could zero host units.

## 2026-08-02 — Spell Lab v2: timeline cue editor, auto-desc, prune, cue primitives

The Spell Lab (Settings → Developer → Spell Library → OPEN SPELL LAB) grew an
After-Effects-style TIMELINE (bottom-docked bar, ui.js `_slbTl*`, CSS in
styles-hud.css `.slb-tl-*`). Everything below survives export→bake unchanged
(fields live on the spell def, ride the EWSpellMods diff layer).

### Timeline cues (the "gun SFX off-time" fix + full VFX layering)
- Spell def fields: `sfxCues: [{sfx, at, offsetMs, volume?}]` and
  `vfxCues: [{fx, at, offsetMs, anchor?, scale?, tint?, durMs?}]` with
  `at ∈ 'cast'|'launch'|'impact'` (offset in ms, negative = earlier),
  `anchor ∈ 'target'(default)|'caster'|'midpoint'`.
- Scheduled by battle.js inside `_stageSpellCast` (the universal doSpell
  commit point → covers every kind); impact-anchored cues re-arm in
  `_stageRetimeBurst` when a path learns its real impact frame. Cue timers
  ride the staging rec so a re-cast cancels stale cues.
- ANY spell with `sfxCues` suppresses the default launch sound
  (`spellLaunchSfx` returns null) — the cues own the cast's audio.
- Default fix even without cues: percussive keys (gun/doubleShot/shootout —
  `_PERCUSSIVE_LAUNCH_SFX` in battle.js) now play at `projectileDelay`
  (muzzle flash frame) instead of cast start in `executeSpellAnimation`.
- VFX cues fire `VFX3D.fire('cue', spellId, params)` — a new intent handled
  BEFORE the SPELL_MAP gate in three-vfx-effects.js (`_fireCue`). online.js
  already wraps fire() so guests replay cues; cue params (fx/anchor/scale/
  tint/durMs) were added to the relay whitelist. Fog-gates on tx/ty like
  every vfx3d relay.
- `fx` is either a CUE PRIMITIVE id (30 of them, `_CUE_LIB` /
  `_CUE_PRIMITIVES` in three-vfx-effects.js: explosion, muzzle_flash,
  fire_burst, flame_jet, speed_lines, light_rays, holy_pillar, portal,
  lightning_strike, energy_beam, ice_shards, poison_cloud, void_burst, …)
  or `bank:<effectId>` to replay ANY of the ~600 authored EFFECTS recipes.
  All primitives take scale/tint/durMs.
- Beat markers: real cast times land in `window._EW_LAST_CAST_BEATS`
  (written by `_stageSpellCast`, refined by `executeSpellAnimation` /
  `_stageRetimeBurst`); pre-cast estimates via
  `window._EW_PREDICT_CAST_BEATS(spellId)`. Timeline auto-grows its view
  window (2s/3s/5s/10s) to keep IMPACT on screen; chips drag with snapping
  (70ms) to the CAST/LAUNCH/IMPACT lines.

### Auto spell descriptions
- `describeSpell(def)` (data.js, house voice: "Deals MEDIUM magic damage to
  a Single Enemy. Applies Burn.") covers all kinds + riders (statuses,
  stages, ignoreArmor, drain, recoil, cooldown…). Editor desc row has
  AUTO-DESC ON/OFF + ↻ GENERATE + live preview; `descAuto: true` on a def
  regenerates desc after every field edit (`_slbSetField` hook). New spells
  default descAuto:true. Tier words: <100 WEAK, <140 MEDIUM, <185 HEAVY,
  else SEVERE (heals <80/<125/BIG).

### Stuck "pending change groups" counter — FIXED
- `EWSpellMods.prune()` (data.js) runs at boot: drops stored groups whose
  values already ship in the loaded data.js (per-field for `modified`;
  `added` that now ships converts drift → sparse modified patch; baked
  deletions/learnsets/movepools dropped). Manual button: ✓ CLEAR APPLIED in
  the Spell Library action bar. This is why the "47 pending change groups"
  badge finally clears after an export gets baked.
- data.js `Object.assign(window,…)` export list now also carries
  SPELL_BY_ID, RACE_ABILITY_BY_ID, STATUS_DEFS (headless tooling parity).

## 2026-08-03 — Movement-spell action cams, heal letterbox cinematic, ground-truth rune VFX (battle.js, online.js, three-vfx-effects.js, styles-cinematic.css)

### Rune/ground VFX floated at body height — ROOT CAUSE + FIX
- `three-vfx-effects.js` `tileZ`/`unitSurfaceZ` computed ground from RAW
  VOXEL heights (`_getElevationPx(boardHeights)`), but the renderer stands
  units on the SMOOTHED natural landform (`ThreeRenderer._naturalSurfaceY` =
  bilinear corner-mean of the 4 neighbours + organic swell). On any tile
  whose neighbours are lower, the corner-mean sinks WELL below the voxel top
  (h2 tile ringed by h0 → mean 0.5 lv, error 1.5 lv ≈ 96px at ts128) — so
  every "floor" effect (magic circles, shock rings, scorch, target rings,
  ALL sig ground effects) hovered at knee→chest height. Fix: both fns now
  prefer `ThreeRenderer.tileTopY(ix,iy)` / `ThreeRenderer.unitSurfaceY(u)`
  (try/catch, isActive-gated; voxel math kept as the non-3D fallback).
  EVERY effect routes through these two fns (`_worldPos`, `_spawnEffect`,
  cue primitives), so the fix is global. If ground VFX ever float again,
  check THIS mapping first — not the individual effect recipes.

### Heal/potion letterbox cinematic (was: light chrome, felt cheap)
- `_isHealFlavoredCast(opts)` (battle.js, near _playSupportCineShot): kind ∈
  {heal, healAll, selfHeal, zoneHeal, seedHeal, revive} OR heal/healAmt/
  selfHealPct on the def OR /healing potion|mana potion|heal|revive/i on the
  name (potions have no def). Heal-flavored casts now get the FULL action-
  cam language; other support (shields/buffs) keeps the light glide.
- `_playSupportCineShot`: heal path = letterbox (`heavy:true`), HARD CUT to
  the recipient mid-flight (¾ reverse + pair-shot widening ≤4.2 tiles, cut
  flash, slow push-in) and longer holds (1000/1250 × stage pace).
- `_playSelfCastHeroShot`: heal self-casts wear heavy chrome, hold 1900ms.
- Chrome: `showActionCamChrome({tallyKind:'heal'})` relabels the corner
  readout TOTAL HEALED (green — `.acam-chrome.heal-tally` in
  styles-cinematic.css); `_actionCamTallyHeal(n)` fed by applyHealingToUnit
  (host-side; guests see bars/cuts via the support-cine relay, tally stays
  host-only). `_actionCamTallyDamage` now refuses heal-mode chrome.
- selfHeal kind: heal application deferred to the hero shot's push-in
  (~680ms); removed its duplicate +N floating text (applyHealingToUnit
  already pops one). Potions: self-use now gets the hero shot (was NO shot
  at all); swig + HP land at ~680ms; ally use passes tallyKind:'heal'.

### Movement-spell cinematics (charge/dash/pull/swap/leapStrike)
- `animateDashActionCamera` REWRITTEN as THE CHARGE SHOT (same signature,
  still online-wrapped): BEAT 1 brace — low front ¾ on the charger,
  letterbox + name slam (~520ms) → HARD CUT to a low chase cam looking down
  the dash lane from behind (yaw = travel dir + 0.6·offset, tilt HIT-4),
  focal gliding launch→landing with NO elevZ (rides terrain) → landing kick
  + zoom punch. Returns `{windupMs, runMs, totalMs}` (legacy follow-glide
  returns windupMs:0 when the rig declines; false only on full decline).
  Callers DEFER the entire dash execution by windupMs so the run starts ON
  the cut: dash kind wraps everything in `_runDash()` (VFX, breach, path
  damage, shove, position mutation, leaveTerrain, displacement anim);
  `_runChargeToTargetSpell` (Brave Charge & co) same via `_runCharge()`.
  online.js dash-cam-follow relay now carries `attackName` (guest title).
- pull kind: full `playOffensiveActionCamera` (850/1000) replaces the old
  uiConfirm + flat pan. Tether/pull-VFX launch at sourceHold, yank waits
  camHold+shoot+bite, spell.dmg lands at the bite (was frame 0), drag
  follows via `_cineRetargetShot` (falls back to the path pan).
- swap kind: offensive cam with `frameTiles` [caster, target] (wide beat-2
  framing both); swap mutation + displacement anims deferred to sourceHold.
- leapStrike: offensive cam (lowHero) replaces the flat 250ms pan; the
  throwArc dive launches on beat 1's release (`_lsRunDive`).
- Parity notes: all four ride EXISTING online wrappers (camera-events /
  dash-cam-follow / support-cine / displace-anim / VFX3D.fire), so guests
  replay everything except tethers (never relayed — pre-existing gap).

## 2026-08-10 — STATUS EFFECT PASS ("a stat change is not a status effect")
Design rule locked in this pass: **a badge/library entry is only for real
status effects** (DoT, CC, unique mechanics). Anything whose whole story is
"a stat goes up/down" reads through the existing stat-change chips
(+1 ATK / MOV+2 / …) instead. Implemented via `statChange: true` on the
STATUS_DEFS entry — such carriers keep working internally (durations,
moveDelta/rangeDelta/stageMod, resist rolls) but are filtered out of the
pause-menu Status Library (ui.js), unit-panel status entries
(battle.js getStatusEntries), the mini roster badges (ui.js), and were never
in `_STATUS_EFFECT_IDS` (nameplate badges / Horologe chips).
- statChange carriers: `discord` (also LOST its hidden +10 MP spell-cost tax
  — getStatusMpCostDelta plumbing remains but nothing sets mpCostDelta now),
  `overclock`, `pixieDust`, `jackOfAll`, `statUp`, `statDown`. All the
  "Applies Discord/Overclock/Jack of All" spell descs were rewritten to say
  what the stats actually do, and the codex auto-desc generator
  (`_dscStatChange` in data.js) now renders statChange appliers as stat text.
- DELETED statuses: `lasered` (was never even applied — the delayed-shot
  system uses `state._delayedSpells` + the 3D laser beam; badge was pure
  noise) and `sirenSong` (see below).
- **Siren Song** (mermaid raceSirenSong) is now a hook: `kind:'pull'`,
  pullDistance 3, `pullThroughHazards` (sirens lure you onto the rocks),
  `groundsFlyers`. The end-of-round "lured 1 tile" block in battle.js and
  every sirenSong reference (immunity passives, resist table, AI hard-CC
  sets, color maps) are gone.
- **Contract FIXED** (was backwards): it now heals the contract-holder for
  40% of damage the CONTRACTED unit DEALS (applyDamageToUnit, keyed off
  `opts.sourceUnit` having the status + `_contractCasterId`). Previously it
  healed when the contracted unit TOOK damage. DoT ticks never proc (no
  sourceUnit). `contract` and `root` were also added to `_STATUS_EFFECT_IDS`
  + badge color maps — real conditions that never showed a badge before.
- **Stun vs Rooted differentiated**: stun = hard CC (`blockMove` +
  `blockAction`, and getNextBlitzUnit in state.js now skips a stunned unit's
  whole activation, mirroring frozen — all stun appliers are duration 1 =
  "lose one turn"). Rooted stays move-only (can still attack/cast; flyers
  yanked to the ground). doAttack/doSpell blockAction messages are now
  status-aware (say "stunned" vs "frozen solid").
- `bonusVsStatus` upgrades: new global `bonusStatusMatches(target, id)`
  (battle.js, also used by ui.js intent preview) — `'statDown'` matches the
  Weakened carrier OR any negative stat stage. Exorcism switched from
  vs-discord to vs-statDown. FIXED: Haymaker's bonus was
  `status:'rooted'` (id is `root`) — it never fired.
- Census after the pass (unique class spells + race abilities = 445):
  **157 apply a real status effect, 9 deal bonus damage vs a status
  (1 overlap → 165 total status-interacting spells)**; 19 more apply only
  stat-change carriers. Per-status applier counts: stagger 37, slow 26,
  burn 19, poison 13, stun 10, invisible 10, protect 7, marked 7, root 6,
  silence 6, jammed 5, regen 2, frozen 2, taunt/charm/hexed/contract/
  indomitable/minimize/scanner 1 each.

### 2026-08-10 addendum — STATUS COMBO WEB (same delivery)
Design rule: every kit's basic combo is "apply your status → hit it with your
finisher". Implemented across the whole roster:
- `bonusVsStatus` is now UNIFORM ×1.5 (Frozen Punch was ×2 — normalized) and
  `status` accepts a LIST (any match triggers): Exorcism is the anti-curse
  finisher, `['contract','hexed']` — per design, NOT statDown/Weakened.
  Engine: `bonusStatusMatches` (battle.js) handles arrays; the combat-log
  callout and codex auto-desc render lists.
- 71 finisher spells now carry bonusVsStatus (was 9), every one keyed to a
  status its own kit (or its shared applier) can apply — e.g. demon Contract →
  Devour Soul; succubus Charm → Draining Embrace; dreameater sleep-stun →
  Dream Siphon; pirate Anchor root → Land Ho; annunaki Gravity Well slow →
  Star Decree; cowboy Lasso stagger → High Noon; Engineer EMP → Railgun;
  Black Mage burn → Meteor; Harbinger Lullaby → Requiem. Finisher targets:
  stagger 18, slow 11, stun 8, poison 8, burn 6, jammed 6, hexed 5, root 4,
  contract 2, silence 2, charm 1, frozen 1. No finisher is a SHARED_ spell.
- STAGGER TRIM: 37 appliers → 19. The rider came OFF generic charges/filler
  (Bull Rush, Quick Draw, Robo Punch, Brutal Slam, Dragon Fist, Feral Dive,
  Avalanche Strike, Sneak Slash, Colossal Crush, Sasquatch Smash, Stone Drop,
  Titan Drop, Cliff Charge, Nightmare Pulse, Spike the Ball, Primal Smash,
  boulder hurls, Taser Bolt, Hydraulic Crush) — descs updated. It stays only
  on each kit's designated setup (Tremor Stomp, Stonefall, Lasso, Blitz,
  Flashbang Mine, Cataclysm Stomp, Quake, Ram Charge, Unstoppable Charge,
  Gore Charge, Apex Charge, Titan Step, Demonic Roar, Neural Hack, Boo,
  Cosmic Slam, Yellow Thunder, sharedFissure) — most of which now feed that
  kit's stagger finisher.
- Census: 139 spells apply a real status, 71 punish one → 199 of 445 total
  spells interact with the status system.

### 2026-08-16 — FLOATING-TEXT TIMING: falls/groundings land WITH the body
User report: "⬇ GROUNDED!" popped before the unit visibly fell. Root cause:
forced groundings changed `unit.z` with NO tween — the 3D renderer defers
structural rebuilds while ANY tween runs (three-renderer.js ~24657), so the
victim held its airborne pose (often for a whole action-cam beat) while the
pop fired at frame 0. Fixes (battle.js/state.js/online.js):
- NEW `playForcedFallAnim(unit, toZ)` (battle.js, next to triggerFallAnim,
  exported on window): fires a 1-segment `ThreeAnim.walkPath` drop — call it
  BEFORE assigning the new z (start node reads unit.z, same contract as
  doAltitudeChange's descent) — and returns the ms until touchdown
  (actionMs(260); 0 when visuals are skipped, during buffered EOR replay, or
  on the 2D board → callers then fire landing FX synchronously = old
  behavior). ONLINE: online.js wraps it into a `forced-fall-anim` relay
  (fromZ/toZ + walk-anim save/restore dance on the guest, fog-gated), so the
  guest rides the same drop; the pops arrive via the floating-text relay at
  touchdown automatically.
- All grounding sites now schedule pop + forced fall damage at touchdown:
  forceGroundUnit (⬇ GROUNDED!/💥 CRASH! + thud sfx), _applyAoeDamage
  groundAirborne, pull spells (timed to the drag tween end — the drag IS the
  descent when steps > 0), Grapple (timed to the reel-in). Deferred branches
  call checkWin() after the damage (lethal impacts land after the caller's
  own checkWin); synchronous branches keep the exact old order. Logic stays
  synchronous throughout: z/_onFlyerLanded/AP/turn flow unchanged — ONLY the
  landing FX + fall damage ride the animation delay.
- Voluntary '⬇ LAND' (doAltitudeChange) pops at descent end, matching the
  jump path's existing 420ms-delayed JUMP/DROP text.
- Knock-off falls: resolveForcedSlide's landing fall damage now fires at
  res.animMs (landing-consequences block moved BELOW the animation setup);
  applyBlowback (state.js) defers its fall/splash pop by 520ms (300ms
  post-impact beat + 200ms ghost slide). Flyer immunity makes the inner
  slide-fall call still return 0 for pulled flyers — no double damage.
- finishMoveAt ledge drops: new module-local `_walkAnimEndAt` (battle.js,
  set by both animateWalkPath branches) times the 'Fall:' damage to the walk
  tween's touchdown. NOT a state.* field — nothing to add to sync skip lists.
- Collision 🎳 CRASH!/💥 SLAM! pops were already timed (playCollisionImpactFx
  delayMs=atMs); crash-through 💥 CRASH! coincides with the wall visibly
  breaking — left alone. _slideSlamDamage stays synchronous ON PURPOSE: the
  bounce loop's dead-checks depend on it (deferring would change mechanics).

## Achievements spine (2026-08-31 — ACHIEVEMENTS_PLAN.md Phases 0+1)
- **The "Flawless" mystery is SOLVED and it was a real bug, not a persistence
  artifact**: every economy mode (arena/tdm/clash) has respawns — defeatUnit
  schedules `_respawnIn`, processRespawns revives with `dead=false` — so the
  old end-of-match `u.dead` scans in `_accountBankMatchGold` and the
  perfectVictory check missed every death that respawned. The honest signal
  is per-life `u._matchDeaths` (incremented in defeatUnit map.js, NEVER
  cleared by respawn). Both now sum `_matchDeaths===0`; the chip is renamed
  "Deathless ×1.25". If you ever add a new "no deaths" condition, use
  `_matchDeaths`, not `dead` flags.
- Profile persistence: `ensureActiveProfile()` (profile.js, runs at boot
  after migrateOldData) guarantees an active slot — before this, EVERY
  post-match save silently dropped when no profile was selected (the 0/14 +
  re-toasting-achievements bug).
- Tiered achievements: catalog in data.js (`ACH_CATALOG`/`ACH_CHAMP_LINES`,
  validated by achievements.test.js), runtime `commitAchProgress()` in
  battle.js (called from finalizeMatch / finalizeCampaignBattle / _mdEndRun),
  store `profile.progress` v2 (profile.js, career seeds in a `legacy`
  bucket). Everything folds from per-unit `_match*` counters at commit — NO
  live tally, NO new relay events; the guest gets counters via unit
  state-sync and commits its own side in its finalizeMatch call (online.js
  already invokes finalizeMatch when a synced snapshot carries a winner).
  The once-per-match guard keys on `matchNumber:startTime` (both synced)
  because the guest never runs startMatch.
- New per-unit counters (auto-reset with unit rebuild, ride state-sync):
  `_matchBackstabs, _matchOppStrikes, _matchCleanses, _matchSuperBanes,
  _matchDisplacements, _matchStorms, _matchHealCasts, _matchScans,
  _matchHourglasses, _matchFirstBloods, _matchTrueDodges` (true dodge =
  excludes `_blindMiss`).
- `state._winCondition` engine strings are now stored VERBATIM in match
  history (profile.js buildProfileMatchSummary) — the old mapping compared
  against strings the engine never emits and recorded 'elimination' for
  nearly everything. Do display-mapping in the UI (`_winCondLabels`).

## 2026-09-02 — CAMERA PASS: flat floor, head-turn sky look, unit occluders (three-camera.js, three-renderer.js, index.html)

Player complaints: (1) a zoomed-in orbit around a character SNAPPED up/down
whenever the boom swept over a raised neighbouring tile; (2) looking up at the
sky read as the camera zooming IN on the unit; (3) spell action cams were
routinely blocked by a bystander unit's back.

- **FLAT FLOOR (three-camera.js `sync`)**: the eye's hard floor is now a PLANE
  at the subject's own footing — TPS rigs: the subject's ground; board view:
  `min(focalY, ground under the focal)`. It is NO LONGER the terrain under
  the eye, so the boom passes straight through hills/walls (the renderer's
  occlusion fade ghosts them) and only ever stops at the map / the platform
  the subject stands on. Strike Mode (`cam._tpsCollide`) alone keeps its
  physical boom march (dolly in front of the blocker).
- **HEAD TURN past the horizon**: for hand-held cameras (`state._userPanning`
  / `_userOrbiting` / `cam._panElevLatch`) and every TPS rig, tilt > 90° no
  longer keeps orbiting UNDER the pivot (the floor then slid the eye along the
  ground toward the unit = the phantom zoom-in). The eye parks at the tilt-90
  orbit point and only the GAZE pitches up. Bit-identical at 90°. The
  cinematic SKY-GAZE LIFT (programmatic board shots: intro crane, zodiac),
  the flyer subject-look and keep-subject action shots keep their own
  past-horizon responses unchanged.
- **Hand-held focal subject (three-renderer.js `_occComputeBlockers`)**: while
  the camera is hand-held, the FOCAL TILE is an occlusion-fade subject too
  (besides the selected/active unit), so orbiting low around any tile sees
  through whatever the boom crosses. Bare tile point → no fog leak.
- **UNIT OCCLUDERS (three-renderer.js `_occUnitBlockers` / `_occSetUnitGhost`)**:
  during a cine action shot, any other unit whose vertical capsule
  (feet→`_ew_spriteTopY`, radius `OCC_UNIT_RADIUS` 0.34 tiles) crosses an
  eye→caster / eye→target segment is ghosted to `OCC_FADE_TARGET` (opacity +
  `depthWrite:false` on its OWN `_ew_billboard`/`_ew_modelSkin` materials,
  silhouettes/team rim hidden, nameplate hidden via `po._ew_occHid`).
  Guard: the shot's subjects plus everything in `window._ewActionPlateFocus`
  (battle.js `_focusPlatesForImpact` — caster + AoE/beam/team victims),
  accumulated per `_cineShotId`, is never ghosted. Intro cinematic keeps every
  unit solid. Analytic capsule test — no skinned-mesh raycasts.
- Online parity: everything here is viewer-local rendering (the guest runs
  the same shot code via the relayed action cam), nothing new to relay.

## ENTROPY STRIKE — THE SIX APOCALYPSES (2026-09-07)

**What changed for a playtester.** A full Entropy Gauge no longer fires on
one click. The ⚛ ENTROPY row opens a six-row picker (root → `entropy`
sub-panel, ESC / CANCEL backs out): For All Mankind (human), Invasion Day
(alien), Revelations (divine), Hell on Earth (unholy), Robot Uprising
(tech), Reality Shift (anomaly). Each row shows `~dmg` per enemy (chart
average × STAB), a ▲weak / ▼resist chip counted over the enemies currently
in sight, a STAB chip when the triggering unit shares the type, a green
`!` when every visible enemy is weak to it, and BEST on the row the CPU
would take. Hover any row for the flavour + forecast sentence in the
description bar. Clicking a row IS the strike (1 AP, drains the gauge,
ends the unit's turn).

**Damage.** `applyDamageToUnit(enemy, dmg, name + ': ', { sourceUnit,
damageType: 'magic', spellType })` — so expect the usual `×1.3 WEAK!` /
`×0.75 RESIST` pops on each victim and silent STAB. Log line names the
apocalypse. Stats: `state._entropyStrikeTypeCount[type]`,
`state._entropyStrikeLast = {player, type, round}`.

**Harness.** `GAME.doEntropyStrike(unit, 'divine')` fires a chosen type
directly (any unknown/omitted type → `getEntropyStrikeBestType`).
`GAME.getEntropyStrikeForecast(unit, type)` / `getEntropyStrikeBestType
(unit)` for the numbers. Simul: the plan step carries `strikeType`.

**Cinematic anatomy (per type, fixed timings so guests stay in step):**
| type | charge / stagger / resolve | world event | per-enemy flavours | resolve |
|---|---|---|---|---|
| human | 2800 / 640 / 1600 | sepia+grain grade, WEAPONS FREE stamp, every gun's bullet rain landing on the hit frames, reverse-OTS beats | flame burst / cannon (lead −760ms) + orb / stand-sword | brass whiteout, "…AND WE ARE STILL HERE." |
| alien | 3000 / 700 / 1700 | green tint, crane to the sky, `sigUFOFleet3D` strafing the board (host-only call, relayed), escort saucers over channelers, THEY ARE HERE | probe descent (lead −700ms) / abduction pillar / heat-ray laser + black smoke | green whiteout, "THE SKY IS THEIRS" |
| divine | 3200 / 700 / 1800 | god shot, gold aurora, merkaba over the field (detonates on resolve), VII seal card, whiteout grade | radiant burst + pillar / spear prison finisher / triple white lightning | blinding whiteout, "IT IS DONE" |
| unholy | 3000 / 680 / 1700 | INFERNO void stage (allies + visible targets), giant cackling skull, red lightning, hellfire on every target tile | face-cam + skull in the face, then flame / crimson bolt / stand-fist | crimson whiteout, "WELCOME HOME" |
| tech | 3000 / 620 / 1600 | CODE void stage with SYSTEM OVERRIDE readout, freeze-frame + scope grade, neon cages on every target, chain lightning down the roster | reverse-OTS down the beam: laser / storm strike / spiral beam | cyan whiteout, "HUMANITY: DEPRECATED" |
| anomaly | 3200 / 720 / 1900 | psychedelic tint, KALEIDO void stage, board-wide fractal tunnel + kaleidoscope, slow-mo, dolly-zoom, invert flicker | black hole (lead −1050) / supernova (−1150) / ego death (−720), each ending on the hit frame | spectrum burst + whiteout, "REALITY: RESTORED?" |

**Bug classes to watch.** (1) A void stage that outlives the strike — the
camera restore's `_cineReleaseAllFx` is the safety net; if the board stays
hidden after the whiteout, that's the bug. (2) Guest double VFX (two fleets
/ two probes): a director called a relayed VFX without the `ctx.relayed`
guard. (3) Picker rows all grey: `canUseEntropyStrike` false (gauge not
full / no visible enemy) — the pusher shouldn't have been there. (4) A
cinematic camera shot on a fogged enemy — every director beat is
`_see`-gated; a position leak is a bug.


## NEXUS REWORK — 4-tick zones, step-on ticks, spawn lockout, buildable zones (2026-09-12)
Design request: nexuses should be faster, juicier and STRATEGIC. Shipped
(data.js / ui.js / battle.js / map.js / state.js / ai.js / hud.js /
online.js / three-renderer.js; guard test `nexus-rework.test.js`):
- **4 ticks capture** (`NEXUS_CAPTURE_THRESHOLD`). Ticks: channel (1 AP),
  STEP IN (+1 per unit per zone per round — the last body of a full team
  flips a fresh zone the instant it lands), hold at the round transition
  (+1 / +2). An enemy-held zone drains their 4 pips first (NEUTRALIZED
  banner), then yours build. Contested (both teams inside) = frozen.
- **Hold = heal, enemy hold = burn** at the round end (15% HP+MP + cleanse /
  25% max HP, armour ignored — the paced scorch beat). Neutral = nothing.
- **Spawn lockout replaces the instant win.** You respawn ONLY on a zone
  you hold: home spawn first, else the nearest held zone (centre / their
  spawn — automatic, logged "returns through the Central Nexus"). Hold
  nothing → the fallen wait in the void (`_spawnLocked`, scoreboard
  `⛔ Pn SPAWN LOCKED`, dead chip tooltip, the spawn's meter reads LOCKED
  OUT) until the team reclaims any zone (`⬡ SPAWN RESTORED` banner; they
  return at the next round transition). Wipeout is unchanged — attrition
  under lockout now ends matches.
- **Cube siege**: ×1.5 Cube damage with one non-home zone held, ×2 with
  both (`⬡ SIEGE ×1.5` float on the hit).
- **Zones are buildable**: `isObjectiveTile` guards the Cube tiles only.
  Reshape / dig / flood / block / terrainCreate work on nexus + spawn
  tiles. Respawn skips a zone tile that became lava / deep water / wall and
  falls back to the nearest open tile.
- **Visibility**: every zone (spawn nexuses too) wears a terrain-hugging
  perimeter — rim line + halo on each exposed edge at that tile's top,
  gradient skirts down cliff faces (between zone tiles as well), owner
  wash per tile, short curtain — rebuilt the frame the terrain changes.
- **Juice**: 4-pip meter that pops on every change, `⬡ n/4` float at the
  zone centre in a new gold `nexus` float kind, aura VFX per tick, capture
  banner + shake + fanfare, `ONE MORE` on the CHANNEL row, all relayed to
  the online guest (`nexus-fx`).
Not browser-playtested this session (RULE #1c). Things to watch on the
first Arena run: (1) the perimeter's curtain on very bright terrain — it
is additive, drop `curtainH` or the gradient alpha in `rebuildNexusWalls`
if it washes out; (2) the 8-tick swing to flip a HELD zone (4 to break +
4 to take) — if that feels slow, the one knob is `_nexusApplyTicks`
(e.g. drain the owner 2 per tick); (3) `NEXUS_HOSTILE_DMG_PCT` 0.25 vs the
old spawn-only 0.35 — one rule for every zone now.

## ARENA RULES PASS — fixed 5-Key pool, 3 to win, 100-round safety cap (2026-09-07)
Balance/AI-training request: every Arena win condition must stay live and
a match ends ONLY on a real win. Shipped in state.js / battle.js / hud.js /
map.js / match-select.js:
- `MULTIPLAYER_MODES.arena` (state.js) now carries `keySpawnCount: 5`,
  `keysToWin: 3`, `roundLimit: 100`. Only Arena has the two key fields —
  every other mode keeps the legacy "carry EVERY Key on the board" rule and
  the map's `CONFIG.winHourglasses` spawn count.
- battle.js `getArenaKeyRules(mp)` → `{ spawn, toWin, fixedPool }` and
  `getKeysToWin(mp)` (both on `window`) are the ONLY readers. Used by
  `randomizeSharedObjectives` (spawn count), `checkWin`
  (`hourglasses_collected` threshold), the round-10 `spawnPeriodicHourglasses`
  restock (SKIPPED for a fixed pool — a top-up would hand out extra Keys
  against a fixed 3-of-5 target), the match-start log, the win banner text.
- `state.hourglassTarget` is set at spawn (ai.js `assessWinCondition` reads it
  for `hg_winning` / `hg_losing` — it used to default to 5). It is a plain
  state scalar, so the online guest gets it through `state-sync`.
- HUD: the Arena scoreboard tower block shows `🗝 held/needed` per team
  (hud.js `_scoreboardModeData` → `keysToWin/p1Keys/p2Keys`; flares gold
  when a team is one Key from the win).
- Round cap: 100 is a "never literally forever" backstop. Past it the old
  composite Arena score still decides, tie → Sudden Death. Nexus Surge now
  covers rounds 96–100. match-select ROUNDS stepper cap raised 99 → 100.
  A tighter limit is planned once the objectives are balanced.
- Key placement: `canPlaceHourglassAt` keeps the Chebyshev-2 spacing; the
  centre band (2–4 columns) fills first, the fallback pool is the rest of
  the board, so 5 Keys always fit on 8×8+. The log reports `placed/spawn`
  if spacing ever loses one.

## THE MAIN MENU SCENE — the lone door in the open (2026-09-08)
The main menu's void is a 3D place (three-renderer.js `ThreeRenderer.menu`,
map.js `_menuSceneEnter`; CLAUDE.md "THE MAIN MENU SCENE"). Probe:
```bash
npm start   # :3000
NODE_USE_ENV_PROXY=1 node playtest_menu.js desert|antarctica [tag]
# → shots/menu/<biome>_<tag>_{shut,push,open,back}.png
```
It boots the title with the LOCAL js/css, skips the ident, presses ENTER
off the title (the door stands shut), dispatches ENTER on the menu and
photographs the beat at 1.2 / 2.3 / 5.4 beat-seconds, logging the camera
(metres) each sample. Findings that shaped the scene:
- **Screen-right is world −X.** The camera looks down +Z with +Y up, so
  right = forward × up = −X. The first cut put the door at +2.3 and it
  landed LEFT of frame (the user's screenshot). Every `_MENU_BIOMES` x is
  now mirrored; keep that in mind before moving anything.
- **The environment's network policy blocks every CDN outright** (CONNECT
  403 from the agent proxy — not just the browser, Node too), unlike the
  sessions playtest_hq.js was written in. The probe serves three r128 +
  its examples and React from node_modules (`npm install --no-save
  three@0.128.0 react@18.2.0 react-dom@18.2.0`), socket.io from the
  server, and answers every blocked IMAGE with a flat grey PNG so lit
  materials keep their tint; GLBs are aborted → the door is the
  procedural stand-in, the Sedan is absent (check `M.sedan` by position),
  the DOOR seal is a grey square. Composition and the beat verify; the
  leaf's look and the car do not.
- **Software GL runs ~1 fps at 1600×900 with post**, so a real-time beat
  is over in three frames: `window.EW_MENU_CINE_SCALE = 6` (the probe sets
  it) stretches the keyframes and the swing; beat-seconds in the log are
  unscaled.
- Framing that survived: door 2.15 m leaf + lintel + seal ≈ 3.1 m tall,
  at 8.3 m from the menu camera (38° vfov) it is ~40% of frame height at
  60–75% across; the beat's cineDist 6.4 m holds the whole door (seal
  included) at ~73% height — 3–5 m overflowed the frame. The ice biome
  blows out under the full light spill: `lightMul: 0.5`.

## THE TERMINAL (2026-09-08): match-select on the console's CRT
- The bug that started it: E at a room's console → the panel's CROSS →
  `_hqClosePanel()` un-paused the walk → `setPaused(false)` →
  `_hqTryLock()` → `requestPointerLock()` (ASYNC) → `_hqLaunchMission` →
  `_hqLeave` → `exitPointerLock` skipped (the lock was not held yet) → the
  grab landed on the match-select page: no cursor, nothing clickable. Two
  fixes, both kept: the renderer releases any lock that lands while the
  walk is paused or within 2.5 s of a leave (`_hqOnLockChange`), and panels
  on the way to a launch close with `{ keepPaused: true }`.
- Flow now: consoles open `#hqTerminal` over the PAUSED building
  (`_hqSuspend`), the camera pushes onto the desk's `crt_terminal`
  (`hq.focusScreen({ counterId })` — nearest CRT within 3.4 m of the
  counter), the overlay powers on 430 ms in. STEP AWAY / ESC →
  `_hqTerminalClose()` → power-down, `unfocus(560)`, `_hqResume` (no room
  rebuild). FILE → `_msConfirm` → `_hqTerminalClose({ launch: true })` →
  `_hqLeave` → the party builder (the classic path from there). The
  return spot is the console (`doorId` → `_hqLastDoor`).
- Harness note: `playtest_hq.js` drives `_hqEnter` directly; to photograph
  the screen, stand at the console (`ThreeRenderer.hq.goTo('crossing')`),
  call `ThreeRenderer.hq.interact()`, wait ~1.2 s (push + power-on), then
  screenshot; `window._hqTerminalIsOpen()` says whether it is up;
  `window._hqTerminalClose()` steps away. The FULL desk: `goTo('range')`
  in `training`, or `goTo('dispatch')` + the panel's THE DESK'S SCREEN
  button. Software GL: the push is 720 ms — ~1 frame at 1 fps; set the
  overlay's `.on` class and screenshot after the mount instead of waiting
  for the tween.
- Headless check that is NOT a playtest: `react`/`react-dom` from npm +
  `react-dom/server` renderToString of `MatchSelect` with stubbed globals
  (MS_GAME_MODES / MS_MAP_LIST / MULTIPLAYER_MODES / GAME_MODES) catches
  undefined refs in both variants in a second.

## THE FORGE TERMINAL (2026-09-09): the party builder on a CRT — Stage 1
The pre-match builder (`#builderOverlay`, ui.js `renderBuilder` →
`_mountReactPartyBuilder`) and the standalone archive (`#teamBuilderBody`,
map.js `_goToTeamBuilder`) now render ONE monitor — the match-select
`.ms-crt` chrome with `.ms-crt-forge` on the root. PARTY_BUILDER_PLAN.md is
the spec (§4 anatomy, §5.1 what shipped, §7 keys). Hooks a harness can drive:
- `window.PB_TABS` — `[{ id, label, hint }]`: roster · tech · gear · dossier.
- `window._pbSetTab(id)` — switch tabs (set while the builder is mounted).
- DOM: `.pb-tab` (the pills, `.on` = active, `data`-less — read `aria-selected`),
  `.pb-tabcap` (L1 / R1), `.pb-body[data-tab]`, `.pb-zone-tech` (the left
  column — the Codex wall `.pb-roster > .pb-vessel-card` on ROSTER, the
  tree on TECHNIQUES, `.pb-gear` on GEAR), `.pb-stage` (the hero; one
  element, never remounts), `.pb-zone-stats`, `.pb-party > .pb-party-slots >
  .pb-party-slot` (`.on` = selected, `.filed` = confirmed), `.pb-party-cap`,
  `.pb-foot .ms-tty-btn.primary` (SEAL / WAITING / START), `.ms-tty-btn.ok`
  (CONFIRM), `.pb-veil` / `.pb-window` (a picker or the team modal is open),
  `.pb-locker` (the standalone archive is showing).
- Keys: Q / E or [ / ] cycle tabs, 1–4 jump, ← → walk the party row, ESC
  closes a window else BACK (pre-match `doBack`; standalone edit → locker;
  locker → main menu). All ignored while an input / select has focus.
- Nothing relays (local UI); the online foot ladder (`isWaitingOnline` /
  `opponentLockedToo` / `friendlyHostCanStart`) is verbatim from before.
Playtest harnesses that click the old left-column slot cards must use
`.pb-party-slot` now; the old ASSESSMENT / DOSSIER sub-tabs are gone (stats
live in the right column, the dossier is a tab).

## THE FORGE PROBE (party builder screenshots) — added 2026-09-09

`NODE_USE_ENV_PROXY=1 node playtest_builder.js [tag]` (server on :3000;
needs `npm install` + `npm install --no-save playwright three@0.128.0
react@18 react-dom@18` — the shim serves three r128 + the React UMDs from
node_modules because the CDNs are blocked here). It boots the title with the
LOCAL R2 files, enters the game, opens the STANDALONE forge (main menu →
PARTY BUILDER → the locker → NEW TEAM — the pre-match route FILEs straight
into a match when a team is already on file, so it is no good for shots)
and photographs `shots/builder/<tag>_{roster, roster_hover,
roster_sortmenu, roster_typefilter, tech, tech_preview}.png`, printing the
party-ring sizes (w×h — circles read 96×96 / 111×111), the stage title after
a wall hover, the tile count after a type filter, page errors. Every
selector is scoped to `#teamBuilderPage`: TWO forges live in the DOM (the
pre-match one sleeps in `#builderOverlay` under the title overlay) and an
unscoped `page.$` picks the hidden one. GLBs / sprites / audio cannot load
in the sandbox — the hero is the summoning ring, portraits are the grey
placeholder PNG, the VFX preview reports nothing — so the move + the frame
(three-renderer.js `_cvMovePlan`) are verified by reading + `npm test`
only; the user checks them live. Bugs it found on day one: the shared
`_pbStandaloneMode` flag (the standalone forge ran as pre-match once the
sleeping instance re-rendered — ESC opened match-select) and match-select's
always-on ENTER / ESC listener. Both fixed 2026-09-09 (PARTY_BUILDER_PLAN
§9 rev 5).

## THE STRIKE FRAME — the animation libraries VIEWED, every action slot timed (2026-09-09)

The user committed `rigged_animations/` (the two Quaternius UAL libraries,
MAL1/MAL2, and every Meshy `withSkin` export the MALs were built from — 218
MB, NOT an R2 upload set). Claude rendered a frame contact sheet of EVERY clip
(12 frames a row, ¾ view + side view, hand/foot peak-speed and hips-travel
stats per clip) with the repo tool **`node anim-sheets.js [out-dir]`** (needs
`npm i --no-save playwright three@0.128.0`; uses the preinstalled Chromium
at /opt/pw-browsers; writes `shots/anim-sheets/*.png` + a stats JSON). Read
the PNGs with the Read tool. Two gotchas the tool already handles: the Meshy
exports carry a METRE-scale skinned mesh under a 0.01-scale armature, so
`Box3.setFromObject` sees a 1.7 cm model — frame on BONE world positions;
and the clips' `Armature` / `.scale` tracks must be stripped before playing.

**What the sheets showed (source seconds; `strikeAt` in sprites.js UAL_SLOTS
is this column):**

| clip | dur | what happens | strike |
|---|---|---|---|
| mage_soell_cast_3 (castMagic) | 3.37 | arm raise 0.3, THRUST forward 0.6–0.7, both arms held out 0.9–2.5 (a channel), recover 2.75 | 0.70 |
| mage_soell_cast_7 (castSupport) | 2.73 | swipe 0.25–0.5, arm up 0.75, arms SPREAD wide 1.0–1.5, lower 1.75 | 1.00 |
| mage_soell_cast (castHeal) | 2.30 | gather 0.4, arm forward 0.6, hand to the SKY 0.85–1.05, idle from 1.45 | 0.90 |
| Charged_Spell_Cast (castAOE) | 2.70 | hands to face 0.25–0.5, PUSH forward 0.6–1.5, arms flung to the SKY 1.7–2.2, back 2.45 — TWO beats; the sky-raise is the strike | 1.90 |
| Charged_Ground_Slam (castSlam) | 3.03 | crouch 0.3, arm overhead 0.55–1.4 (charging), SLAM 1.6, crouched hold to 2.5, rise 2.75 | 1.62 |
| Cowboy_Quick_Draw_Shooting | 7.33 | standing 0–1.9, draw 2.0–2.4, SHOT ~2.5, aim held 2.7–4.0, holster 4.5, standing to 7.3 | 2.55, trim [1.85, 4.35] |
| Archery_Shot_1 (castArrow) | 1.07 | draw 0.3–0.5 (arm high), LOOSE ~0.6, bow arm held 0.7–1.07 | 0.60 |
| Spartan_Kick (castKick) | 1.47 | arms up 0.27–0.4, leg EXTENDED 0.55–0.8, foot down 0.93 | 0.68 |
| Sword_Attack (castMelee) | 1.53 | arm back 0.28–0.42, spinning SLASH 0.56–0.84, follow-through 0.98, recover 1.12 | 0.70 |
| Sword_Regular_Combo | 3.00 | slash 0.55, low sweep 0.82–1.09, LEAPING strike 1.36, down-cut 1.64–1.91 | 0.55 |
| Punch_Cross / Punch_Jab | 1.00 / 0.87 | full EXTENSION 0.27 (cross) / 0.24 (jab), held to 0.55, back by 0.8 | 0.25 |
| Punch_Combo (MAL2) | 2.50 | jab 0.45, cross 0.9, big OVERHEAD 1.36, recover | 0.45 |
| Punch_Combo_1 / _5 (spares) | 2.27 / 3.87 | _1: right 0.62, left 0.82, straight 1.44 · _5: uppercut 0.7, high 1.05–1.4, low 2.1–2.5 | — |
| OverhandThrow (castThrow) | 1.33 | arm back/up 0.24–0.36, RELEASE ~0.45 (crouching), follow-through | 0.46 |
| Zombie_Scratch (castClaw) | 1.80 | rear back 0.33–0.5, the RAKE 0.65–0.85, hunch back 1.15+ | 0.72 |
| TreeChopping_Loop (castChop) | 0.97 | raise 0.1–0.26, CHOP down 0.44–0.53 | 0.47 |
| Farm_PlantSeed (castPlant) | 2.77 | kneel 0.5–0.75, hand to the SOIL 1.0–1.75, rise 2.0+ | 1.30 |
| Fixing_Kneeling (castTrap) | 5.20 | kneel 0.5–0.95, works the device 1.4–4.2, rise 4.7 | 1.60 |
| Consume (castConsume) | 1.33 | hand to mouth 0.36–0.48, standing from 0.6 | 0.42, trim [0.05, 0.95] |
| Shield_OneShot (block) | 0.83 | arm across 0.08–0.3, drops by 0.6 | 0.10 |
| Sword_Dash (castDash, NEW) | 1.57 | crouch 0.14–0.28, low lunging STAB 0.43–0.85, up by 1.3 | 0.50 |
| Shield_Dash (castTackle, NEW) | 1.10 | OPENS on the shoulder-charge impact (lean, arm swept back), straightens | 0.06 |
| Roll (dodge, NEW) | 1.47 | dive 0.13–0.27 (airborne), tumble 0.4–0.8, standing 1.2 | — |
| Block3 (was dodge) | 1.53 | a two-hand GUARD held throughout, slight sway — never moves | — |
| Face_Punch_Reaction (hitHeavy) | 2.87 | raised GUARD 0–0.35, head snaps 0.5–0.8, reel 1.0–1.6, recover 2.0+ | trim [0.35, 2.45] |
| Hit_Reaction_1 (hit) | 1.27 | flinch 0.23–0.58, recovered 0.9 | — |
| Regular_Jump (jump) | 1.93 | crouch 0.18–0.35, launch 0.53, airborne 0.7–0.9, land 1.05, recover 1.4 | — |
| Basic_Jump (jumpStrike, MAL2) | 5.93 | STANDING 0–1.6, the jump 1.6–4.2 — trim it when the approach is wired | — |
| Pistol_Shoot (was castRanged) | 0.63 | recoil on frame 0 from an aimed pose — pops out of idle | — |
| Spell_Simple_Shoot (cast) | 0.50 | a hand flick from the spell-idle pose (designed as Enter→Idle→Shoot→Exit) | 0.05 |
| Melee_Hook (+_Rec) | 0.47 (+0.60) | a leaping overhead hammer-fist, impact 0.25–0.3 — unwired heavy-punch candidate | — |
| Sword_Heavy_Combo | 4.33 | two big spins: 0.8, 1.6/2.0, 3.1 — unwired ultimate candidate | — |
| Hit_Knockback | 0.83 | flung onto the back, flat by 0.38 — no get-up; pair with LayToIdle (1.53, rises by 1.4) | — |
| NinjaJump_Start / Idle / Land | 0.97 / 2.0 / 1.27 | crouch→leap pose / hanging / land — teleport-blink candidates | — |

**What changed (the four R2 files, delivered 2026-09-09):**
- sprites.js `UAL_SLOTS`: `strikeAt` on every action slot, `trim` on
  castRanged / castConsume / hitHeavy, castRanged → the trimmed cowboy draw,
  dodge → Roll (pinXZ), castMagic ts 2.6→2.2, new castDash / castTackle;
  `_ualClipRef` builds every slot record (the `lib:` overrides and the female
  defaults included); classifySpellAnimKind routes `kind: 'dash'` / `'tackle'`
  BY KIND before any text.
- three-renderer.js: `_libBakeClips` honours `trim` (samples `t0 + t`, key
  carries the window); `_slotStrikeMs` / `_unitAnimStrikeMs`;
  `ThreeRenderer.castStrikeMs / attackStrikeMs` + the `ThreeAnim` wrappers
  (−1 = no library clip); `_castChainFor` dash / tackle; the forge preview's
  burst / blink-out / charge-arrival hits fire on `_cvStrikeMs` (45 % of the
  clip only when the rig has no table).
- battle.js: `_releaseCastSprite` trades the source hold for the lead
  (`holdMs − castStrikeMs`, never below 0 — a next-tick support release still
  starts on the beat); doAttack starts a melee clip at `impactDelay − lead`
  and a ranged clip `lead` before the shot (`_attackStrikeLeadMs`,
  `_attackAnimKindFor` shared with triggerAttackAnim); the basic-attack SFX
  stays on the source hold.
- `anim-strike.test.js` pins the table to the GLBs and source-scans the
  consumers (`npm test`).

**Still open:** Basic_Jump's 1.6 s of standing (jumpStrike is not read by the
renderer yet — no `_updateStrikeApproach` exists); a heavy-punch slot on
Melee_Hook; Sword_Heavy_Combo for ultimates; Hit_Knockback + LayToIdle for
push victims; the Pistol_* aim set (Aim_Up/Down/Neutral are 0.17 s poses —
an aim blend, not clips).

## THE CHARACTER CREATOR PROBE (2026-09-11): the creator assets from disk

`NODE_USE_ENV_PROXY=1 node playtest_creator.js [tag]` (server on :3000;
`PW_W` / `PW_H` size the viewport) boots the title with the local R2 files,
opens the standalone forge → GEAR → CHARACTER CREATOR → CREATE APPEARANCE and
photographs `shots/creator/<tag>_NN_*.png`: default body, face close-up,
beard + eye colour, three hair styles, two fabrics + long sleeve + shorts,
the female base (body + face), a random look, the walk. Unlike the forge
probe, the RIGGED GLBs, hair GLBs and fabric tiles DO load: every
`cdn.entropywars.net/Assets/Models/charactercreation/*` request is fulfilled
from the repo's `charactercreation/` folder (the exact files the user uploads
to R2), so this exercises the real path — GLB parse, weight skinning, hair
fit, fabric + face bake — on swiftshader. Prints page errors and every
`[ThreeRenderer]` line. First run 2026-09-11: it caught two real bugs
(the UV-seam cloth tears and FEMALE snapping back to male) that the Node
tests could not see. It needs `node_modules/{three@0.128.0,react,react-dom}`
— install them in ONE `npm i --no-save` (a later `--no-save` install prunes
the earlier extras).

**Headless renders without a browser (2026-09-11 rev 4):** `node creator-render.js
[male|female] [tee|tank|suit] [tag] ['{"beard":"goatee",…}']` (needs only
`three@0.128.0`) builds the rig the way character-creator.test.js does and
software-rasterises body / top / bottom / the FACE shell with its baked texture
to `shots/creator-render/<tag>_<gender>_<outfit>_<view>.png` — `VIEWS=torso,
torso34,side,head,head34,eyes,full`, `CROP=1` for a 3× texel crop round each
eye, `RENDERER=<path>` for a before / after of another three-renderer.js copy.
Lambert + key + fill, no hair / fabric textures — geometry, normals and paint.
It found the chest plank, the temple-set eyes, the under-jaw "mouth bag"
patches and the rectangular beard in one session; reach for it before the
Playwright probe. Timing caveat: the vm sandbox (this tool and the test) makes
global lookups interceptor-slow — a bake reads ~4 s there and ~265 ms in the
same realm / the browser.

**rev 11 (2026-09-13) — POSED:** `POSE=walk|idle|kick node creator-render.js female tee tag '{"bottoms":"skirt","outer":"jacket"}'`
poses the leg bones, runs the cloth-collision tick, CPU-skins every shell and renders it posed; prints `HEM <pose> mean |Δ²y|` (the
skirt hem's sawtooth number — bind 0, the rev 10 lathe 5.4 mm in the walk, rev 11 1.3 mm) and `COLLIDE moved n` (the pass moves 0 in
bind by design). The bind pose hides every skinning fault — judge a skirt / dress / coat tail POSED. Needs three@0.128.0 like the rest.

**rev 5 (2026-09-11):** `creator-render.js` now decodes the fabric tiles
(its own 40-line PNG reader — `'{"topFabric":"denim"}'` maps them through the
garment UVs exactly as the runtime does, luminance-normalised, tint × 1.18) and
loads a hair style with its embedded alpha texture (`'{"hair":"hair000"}'`,
alpha-tested cards, the grey mask × the hair colour), so bald spots, the
scalp cap and fabric seams are all visible headlessly; new views `back`,
`top` (looks straight down), `hair34`, `hairside`, `hairback` (`pitch`
tilts a view). It found the off-centre hair fit, the atlas-island "cracked"
fabric and the skull poking through the crown in one pass. **What it CANNOT
see: skinning.** Every headless render is the bind pose — the 2,835 seam
duplicates with different weights (the real "cracks": thin dark lines on the
shins, light ones on the shirt, only once the rig is posed) showed only in
the Playwright probe's screenshots. Rule: a "crack" that the headless tool
does not reproduce is a POSE problem — go to the browser. Crop a probe
screenshot for a close look with a 20-line node script that reuses
creator-render.js's `decodePNG` / `png` (eval the two function sources) —
there is no PIL in the sandbox. The probe run needs
`npm i --no-save three@0.128.0 react@18.3.1 react-dom@18.3.1 playwright@1.63.0`
in ONE command (a second `--no-save` install prunes the first).

**rev 6 (2026-09-11):** `creator-render.js` takes `VIEW='{"name":"strap",
"yaw":25,"cx":0.09,"ct":0.815,"scale":3600}'` — ONE custom view (cx / ct in
q units, `pitch` optional; add its name to `VIEWS`) — and `NO_HEMS=1`
renders the bare cut edges without the inward hem strips (that pair is how
the sawtoothed openings were pinned on the RELAXATION sliding vertices, not
on the hems). Any catalogue top is a valid positional arg (`node
creator-render.js female racer tag`). `playtest_creator.js <tag> --tops`
photographs every top of `EW_OUTFIT_STYLES` on both bases posed
(`shots/creator/<tag>_top_<gender>_<label>.png`) plus the tank on the walk
— the headless renders are the bind pose, so a sleeve or a strap that
hangs wrong only once the arm drops shows here.


**rev 7 (2026-09-12):** `creator-render.js` renders every LAYER with its own
fabric + tint — `'{"outer":"blazer","bottoms":"skirt","feet":"boots",
"gloves":"gloves","belt":"belt"}'` dresses the whole wardrobe, the skirt
lathe, the coat's tail, the sole slabs and the buckle included, and the
vertex-gain shading (hems, lapels, soles) rides through (`vcol` is per
vertex × 3 — the rasteriser reads `VC[v * 3]`). It found, in order: the
lathe's triangles drawn over the chest (generated geometry indexed from 0
instead of past the layer's base vertices), the bikini's straps as dashes
(a 3D capsule on a 4 mm ease), the band's "fringe" (per-vertex hem
darkening fanning across coarse triangles — now ramps), the vest's
z-fighting opening (a hem strip pushed through the tank beneath). What it
CANNOT see, again, is the pose: the skirt's leg poke-through and the
trousers under a dress showed only in `playtest_creator.js <tag>
--layers` (every bottoms / outer / feet style, the gloves + belt, the
dress + gown and the WALK on both bases, `shots/creator/<tag>_layer_*`)
— the lathe's columns now follow the nearest leg with a swing allowance
on the front / back panels. Run `--layers` after any lathe or weights
change; the headless renders after any cut.
## Online freeze: "cyclic object value" in _broadcastState (2026-09-12)
Symptom: mid-match both players lose the action menu for good; the host
console repeats `[NET] Serialize error: TypeError: cyclic object value`
from `_broadcastState` (heartbeat, maybeAdvanceTurn, _afterTowerDamage…).
Cause: battle.js `applyDamageToUnit` stored the ATTACKER UNIT OBJECT as
`target._lastDamageSource` (kill-credit fallback; the DoT / link / tether /
bomb / status-tick setters in battle.js + data.js did the same). Two units
trading blows made `state.units` cyclic (A._lastDamageSource = B,
B._lastDamageSource = A); every JSON.stringify of the snapshot threw, was
caught, and the guest never received another state-sync — the host kept
waiting for the handoff, the guest for the snapshot. Fix: the field is
`_lastDamageSourceId` (an id) everywhere; the killer fallback resolves it
through `unitFromId`. Belt-and-braces: online.js `_ewSafeStringify` (used
by `_broadcastState` and the recovery snapshot) cuts a true cycle instead
of throwing, warns once per key naming it, and re-parses a clean copy
before socket.io serializes the object. `npm test` runs
`net-snapshot-cycle.test.js`. RULE for writers: NEVER put a unit / state
object on a unit or on `state` — store the id and resolve it.
(Unrelated console line from the same session: `_spawnEffect called on def
without layers` for `raceDarkDominion` — a VFX wrapper passed where a
layered def belongs; cosmetic, not the freeze.)

## THE SPACESHIP (2026-09-13): the Derelict renamed, the deck de-busied, cargo for cover, rev 3 pace
User asks: the `metal_3` grate on the 8×8 floor was too busy while the
fuselage was too plain ("something in between for both"), the specimen
tanks had to go, the name should be generic, and the moving maps faster
still. Done in data.js / three-renderer.js / map.js (see CLAUDE.md "THE
SPACESHIP"). Playtest: the CDN AND every other CDN (cdnjs, jsdelivr,
socket.io) were egress-blocked this session, so `playtest_maps.js` could
not fetch a single asset. Workaround that worked: a scratch copy of the
tool whose router serves `three.min.js` + `three@0.128.0/examples/js/*`
from `node_modules/three` (`npm i --no-save three@0.128.0 react@18
react-dom@18 three.meshline@1.4.0` — install them in ONE call, a second
`--no-save` install prunes the first), React / MeshLine / socket.io from
their packages, every cdn.entropywars.net `.js` / `.css` from the repo and
404s the rest. The page boots in 2 s, the match launches through the
selection mirrors, four poses in 41 s, zero page errors. What that shows:
geometry and glow only — every `_hzTex` surface is BLACK (a texture whose
image never arrives), so a floor / hull sheet cannot be judged here; the
ribs, the hatches, the stacks' silhouettes and the pace readout can.
`PROBE_EVAL='ThreeRenderer.motion()'` → 5.28 tiles/s easing to 6 at
round 1 on the Spaceship. (Never `pkill -f "node server.js"` from the
tool shell — it matches the shell's own command line and kills it.)

## MOVING MAPS rev 2 (2026-09-12): faster, the Flying Dutchman's hull, the starship, the pieces, wheel + rise
Playtested with `playtest_maps.js` (the user allowed it this session) —
the tool's selectors were three days stale (`.ms-map-card` / `.ms-mode-card`
/ `.ms-btn-primary` predate THE TERMINAL): it now clicks `.ms-tty-card` /
`.ms-tty-row` and launches through the render-mirrored `_msSelectedMap` /
`_msSelectedGM` + `window._msConfirm()` (the launch contract — no DOM at
all if the card is filtered away). New poses `far` (zoom 0.16, tilt 50),
`side` (yaw 90) and `bow` (yaw 0) frame a whole setting; `PROBE_EVAL='<js>'`
prints any page expression after the shots (use `ThreeRenderer.hq.dev.
scene()` for the scene — `scene` is closure-local).
- **Pace**: rev 1 was 1.0–1.2 tiles/s at round 1 with a 4–4.5× cap; the
  user wanted faster → 3.0 / 3.6 / 3.0 with 5–5.5× caps (`ThreeRenderer.
  motion().tilesPerSec` read 2.6 easing to 3.0 at round 1). The sea sheet,
  wakes and motes take any speed (they wrap per tile).
- **The hull was a box**: the apron strips + a triangular bow cap + a box
  castle read as a barge. Now `_nrShipPlan` → `_nrLoft`: a real hull to
  the keel, a bulwark following the sheer, torches on the posts. The far
  shot at "day" (probe: `phase: 'day'`) was still nearly black — that is
  the map's env (dark tint + dark fog + the storm floor), not a bug; rev 2
  lifted the tint / fog a notch and gave every hull material a strong
  self-lit `lift`. 9 point lights in the near group (8 rail + the prow).
- **The fuselage vanished**: the first Derelict shots showed the light
  strips and the bridge but NO fuselage — the line-of-sight fade. With
  `occ: true` the board's centre + corner tiles are subjects, each with
  five jittered rays (one 0.45 tile BELOW the point); a ray below the deck
  hits the fuselage's closed back under the board from every angle → the
  whole mesh faded to 0.05. Fix: `_ew_occSkip` on the hull / fuselage /
  deck meshes, honoured in `_occComputeBlockers`' hit loop. (The
  Dutchman's hull is open at the top, so it never faded — but it wears the
  flag too.)
- **The sea roster crowded the ship**: lighthouses and islands stood 12
  tiles off the rail at deck level and dwarfed her. `latMin` for `'sea'`
  rows 0.26 → 0.44 of the disc, the lighthouse share trimmed.
- **The pieces**: the Looking-Glass's Δ and full board now stamp
  `chess_*` monuments (1×1 boxes: pawn / knight h2, rook / bishop / queen
  / king h3). delta-maps.test.js' two-disjoint-routes rule still passes
  with the knight solid (it was a climbable step before). Screenshot:
  dark pawns on P2's half, light on P1's, the rook and bishop columns
  read at a glance as cover.
- **Wheel / rise** (Stonehenge, Area 51 / Babel, Hell): not screenshotted
  (a still frame cannot show a turn). Read `ThreeRenderer.motion()
  .angleDeg` over a few seconds to verify a wheel; the dome turns with
  `skyYaw` (sun and moon included — the henge is an observatory on
  fast-forward). If Area 51's wheel is dizzying, drop its `speed` (3.0)
  or `max`.
- Untested in the browser: the HQ site rooms after the builder rewrite
  (both hulls are `!HQ`; the room keeps its quay, masts and deck props),
  online (nothing new is relayed — the speed reads `state.round`).


**rev 8 (2026-09-13) — the prints + the cut probe:** `creator-render.js` draws a PRINT the way the
runtime does (`'{"topPattern":"stripes","topColor":"#1f5f8b","topColor2":"#f0ece2"}'` — the same
`_ccPatternBytes` painter, colour 1 → colour 2 over the fabric tile, the vertex tint white). To
LOOK AT A CUT rather than a render, set `c.EW_CC_DEBUG_CUTS = (garments, part) => …` in the
sandbox before `_createAppearanceRig` (the runtime calls it once per rebuild with every layer's
`cuts` and the part — `part.shoulder`, `part.armR`, `part.limbs`): evaluating the vest's cuts along
|x| at t 0.78–0.84 is how the shoulder-joint sphere that ate every strap was found in one probe,
after three render passes had only shown the symptom. Verified headlessly on both bases (bind
pose): every outer layer, the tank / atank / racer / bikini straps, the coat tail, the dress, the
prints. Still unseen: a POSED jacket over a tee (`playtest_creator.js <tag> --layers`).

**rev 9 (2026-09-13) — THE PROBE IS POSED NOW:** `playtest_creator.js` serves
`cdn.entropywars.net/Assets/Models/*` from `rigged_animations/Assets_Models_<file>`
(UAL1 / UAL2 / MAL1 + the Meshy clips), so the idle and PREVIEW WALK play and every
shot is a POSE — until this run every "posed" creator probe in these notes was the
bind pose, which is why the coat's torn lathe tail and the right wrist were never
seen. Recipe for a close-up: wheel events on the stage canvas zoom
(`page.mouse.wheel(0, -400)` × n), a pointer drag yaws / tilts, `FULL BODY` resets,
and `EWCharViewer.dev.state()` exposes the live record (`.appearanceRig.tick()`
returns nothing but runs the skirt collision; `.model` is the posed rig — read a
bone's world quaternion from it). Measuring beats guessing: a scratch `bones.js`
(three r128 in a vm, GLTFLoader) printed both bases' hand rest quaternions and the
mesh palm normals (mirror-symmetric) and `clipsym.js` sampled MAL1 `Idle_5` — the
RIGHT wrist is bent 67° / twisted 51° in the clip itself; the left 16°. That is the
"contorted hand": the source animation, capped by `def.wristLimit` now.
`EW_NO_CLOTH_COLLIDE` / `EW_CC_NO_DETAILS` toggle the rev 9 passes live for an A/B
screenshot.

## 🎥 THE SPELL CAMERA PROBE (2026-09-13) — playtest_spellcam.js
`node playtest_spellcam.js` (repo tooling; needs the server on :3000 and
the offline library copies: `npm install --no-save three@0.128.0
react@18.3.1 react-dom@18.3.1 three.meshline` — ONE command) launches a Δ
map offline exactly like playtest_world.js (repo scripts, node_modules
libraries, generated stand-in textures; GLBs / audio 404 → units are
placeholder boxes, the F-22 is the billboard sprite), takes both seats,
TELEPORTS a caster and a dummy (`CASTER=x,y TARGET=x,y`), hands the caster
one spell (`SPELL=<id>`; classRestriction stripped, cost 0, range 30),
casts through the real doSpell with the action cam on, SAMPLES the camera
(controller x/y/zoom/tilt/yaw, the TPS pivot + lift, `_fpEye`, the three
eye + view dir, the ground under the eye, on/off-board) and prints a
verdict: the lowest eye vs the board top and how many frames sat off-board
under the edge — the beam edge bug read −5 tiles there before the fix.
- `DETONATE=1` (`DETONATE_AFTER=ms`): a delayed strike's camera is at the
  END-OF-ROUND detonation — the probe forces `roundsLeft = 1` and runs
  `processDelayedSpellDetonations` itself, re-zeroing the clock.
- `FREEZE_AT=ms`: software GL renders ~1 fps and a screenshot takes 3–7 s,
  so a beat can never be photographed live; this clears every pending
  timer + the camera tween at that instant and shoots the held frame
  (`shots/spellcam/<TAG>_frozen<ms>.png`). Camera TWEENS crawl here (they
  are rAF-paced) — hard cuts land, glides do not; trust the numbers for
  anything timed.
- `SHOTS=ms,…` plain screenshots (their real wall time is printed),
  `TAG=` file prefix, `START_CAM='{"x":..}'` a starting framing.
- Verified this way: the beam end-cap (`raceLaserBeam` 1,7 → 7,7 on
  Nuketown: pivot [7,7], tilt 62, eye 1.6 tiles over the edge tile,
  board in frame), the sniper POV (`precisionShot`: `fp: true`, the eye
  0.88 tiles over the shooter's tile, yaw down the lane, the lids + the
  reticle in `pov2_frozen2600.png`), the Nuke fly-by (`sharedNuke`
  DETONATE=1: tilt 90, lift 3.2 tiles, horizon mid-frame in
  `flyby_frozen250.png`). The jet itself and the bomb follow's glide are
  UNSEEN here (GLB 404 / rAF-paced) — eyeball live.

- **2026-09-23 (THE SPELL DIRECTOR):**
  - the probe defaults to `MAP=prebuilt_stadium` (Nuketown was retired); use
    `MAP=prebuilt_flatlands` for flat ground: the Stadium's stands block a
    cast from 4,4;
  - `LEGACY=1` sets `window.EW_DISABLE_SPELL_DIRECTOR` for an A/B of the
    same cast;
  - `CAST_AT=x,y` casts at another tile than the dummy's (a self buff = the
    caster's own tile, e.g. `CAST_AT=3,4` for Howl);
  - the output ends with a `DIRECTOR` line (the last `window.SpellDirector.log`
    entries: director, rig, owned / claimed, beats);
  - read the camera timeline as the distinct (x, y, zoom, tilt, yaw) states in
    `shots/spellcam/<TAG>_samples.json`. Software GL samples ~1 per second,
    so trust the order of states, not their timestamps.

## THE DOOR-KIT BATCH — measuring a leaf's silhouette (2026-09-14)
The frame is cut to the LEAF's shape now (CLAUDE.md "THE DOOR-KIT BATCH +
THE SURROUND"). Before giving a new leaf a `shape` / `hole` / `arch`, look
at it: a 60-line Node script parses the GLB (JSON chunk + BIN, POSITION
accessors, node transforms), projects every triangle onto the leaf's
front plane and rasterises 48×48 coverage — print it as ASCII (`#` /
`.`), read the row widths bottom→top and the four 15 % corners. A second
pass keeps the max front-depth per cell (0–9) — that is how the vault
turned out to be a ROUND door proud of a thin dark SQUARE plate (depth 2
everywhere, 7–9 on the disc): the plate is what read as "black space", so
its `hole` (0.64) is the disc, not the bbox. Hinge side = where the hinge
/ handle NODES sit (`VISAGRA`, `Picaporte`, `HANDLE`, `SHEET METAL`), then
apply the `yaw`: rotation.y +90° maps local +Z → world +X (right). Session
scratch: glbsil.js / depth.js / handle.js (not repo tooling — rewrite in
ten minutes from this note).

## THE DUNGEON — the cave grids (HQ plan 9.3 stage 2) — 2026-09-15 rev 11, local delivery
Not playtested (RULE #1c). What was run: `node --check` on data.js /
three-renderer.js, `npm test`, and a SCRATCH smoke build of
`_hqBuildCave` on every chamber with the real three r128 (`npm i
--no-save three@0.128.0`; the renderer's helpers extracted into a vm with
stubbed textures) — every chamber builds (the cavern: 343 meshes + 562
instances, 12 ramps, 26 rope-rail segments, water + deep water + lava
ticked), a ramp's midpoint interpolates (4.41 → 5.21 m across the `f`
cell), a ledge stands at 5.25, water wades at −0.55, a door's sill is
its lane's level. **Eyeball first, live:** walk THE CAVERN from the
well room's door — up the terrace ramps (`a b` at the west end), along
the terrace rail, down the hall's stair, across the ford under the
fall, over the planks to the mouth; climb the long ramp up the east
wall onto the hot shelf and the causeway to the fissure's arch; the
rope bridge over the pool to the west shelf and `e f` up to LEVEL −6.
Things to look at: the wedge shading (Phong, smooth normals — a hard
crease may want flat normals), the rock border's jitter against the
box walls (it stands 0.4 units low so it meets the floor), a door frame
standing on a 5.25 m tier (its jambs are the wall's texture; the rock
beside it is the border cell), the falls (the fluid sheet stood
vertical — if it reads flat, a scrolling streak texture is the
upgrade), the lava light (one point light per lake, at the lake's
centroid), the well heads on the crag (3.5 m up). Dev: every helper is
on `window` (`hqCaveInfo('site_prebuilt_hollow_earth_gallery')`,
`hqCaveReach`); `ThreeRenderer.hq` → `_hq.site.cave`.

## THE DOOR GUN — THE PORTABLE THRESHOLD (HQ plan 9.5 stage 1) — 2026-09-15 rev 13, local delivery
**What it is:** two freestanding DOOR-issue doors the walker places. F draws
(a ghost frame follows the aim; Q / right click holsters), LEFT CLICK places
THRESHOLD A, the next click B, the third moves A (Portal's rule — the pair is
the last two). Walk into one, step out of the other. The pair is
`door.hq.portal` on the profile, rebuilt on every room entry, cleared on the
next arrival from Play. Issue: the QUARTERMASTER door panel in the hall (the
90° vault door) → SIGN FOR IT (KEYHOLDER + 24 Keys). Dev: `index.html?hq&portal`
(or `window.EW_HQ_PORTAL = true` before entering) skips the issue.
**Walk first (RULE #1c — none of this has been seen):**
1. `?hq&portal`, F in the hall: the ghost should stand on the terrazzo where
   you look, GREEN, an arrow at its foot pointing at you; aim at the wall →
   it vanishes (no surface); aim at the reception desk's top → green ON the
   counter; aim at your own feet → RED (TOO CLOSE); aim beside a room door →
   RED (A DOOR IS THERE).
2. Click twice, ten metres apart. Two frames in teal with the seal on the
   plate, THRESHOLD A (cyan strips) and B (amber). Walk into A from its
   front: the leaf swings as you approach, the press-in fires, you stand 2.4
   m in front of B facing away with a flash. Walk into B → back at A.
   Walk round BEHIND a door: it should be a wall (three discs on the leaf
   line); the leaf must not swing from behind.
3. A third click: A MOVES (the toast says MOVED); the old A is gone with its
   blockers.
4. Cross-room: place A in the foyer, walk into Room 13's site room, place B
   on the walkway, walk into B → the ordinary door-blink → you stand in the
   foyer in front of A. Walk into A → back in the site room at B.
5. A site board: aim at a +1 climbed cell (green), a +2 wall cell (green —
   the `hard` tapes' shelf; then walk through and stand on it), the moat
   (RED · NOT ON WATER), a lava cell (RED), the battle marker's cell (should
   be `room` or `door` refused — if it is green, that is a finding).
6. The cave (Hollow Earth's chambers): a ledge two levels up should be
   green; rock should end the ray; a pool should be red.
7. EXIT to the menu and Play again: the pill reads ⌂ THRESHOLD ·· — the
   pair is gone, the issue stays.
**Readouts:** `ThreeRenderer.hq.portalAim()` → `{ ok, reason, x, y, z, face,
dist }` (drawn or not); `ThreeRenderer.hq.portalDoors()`; `window.hqPortalStatus
(ProfileSystem.getActiveProfile(), { force: true })`.
**Known limits (stage 1):** one-sided doors; no declared roofs / galleries
yet; the placed door's plate can hide under a low ceiling (it is clamped to
`S.h − 0.12`); in third person the ray starts at the boom camera, so a floor
right under the walker reads TOO CLOSE by design.

## THE FINDS + THE TAPES (HQ plan 9.1 stage 1) — 2026-09-15 rev 12, local delivery
Not playtested (RULE #1c). What was run: `node --check` on every edited
file, `npm test` (1324 / 1320 pass / 4 pre-existing skips), and a
scratch build of the three procs (`find_tape`, `find_pay`, `tape_shelf`)
+ `_hqFindSparkle` on real three r128 where the sandbox allowed it (see
the §9 entry). What to walk first: **Room 360** — the shelf on the east
wall by the astronomer's desk (E = BROWSE; the CRT reads STANDBY, every
spine dim); then **any site room** — a magenta sparkle in the far
corner of the walkway (E = TAKE: the chime, the stamp, the toast, the
pill on the strip ticks to 1 / 100, the object bursts and is gone) and a
gold one somewhere else on the walkway on a third of the days (the
envelope: +30 on the wallet); look at the board — the second cassette
stands on a wall cell (Camelot: cell 7,1 at 3.5 m — the prompt must NOT
offer it from below; a climbed +1 cell offers it); then **the shelf
again** — the spine you found is labelled and banded, its sibling on the
board reads LAST SEEN · the site; click the found one: the set plays
STATIC (no clip on file yet) with the OSD and the tracking bar. Then a
cave chamber (the find stands on its cell — if it floats or sinks, the
cell read is wrong: `hqCaveTopAt`), the cold room (the tape in the NE
corner, the envelope on the shelving at 1.2 m), and the garden (deep
rate: +45). Dev: `EW_HQ_FINDS_ALL = true` before entering a room builds
every row taken or not; `EW_HQ_NO_FINDS` none; `ThreeRenderer.hq.finds()`
lists what stands; `hqFindsInRoom('site_prebuilt_camelot', profile)`;
`DOOR_HQ.finds.filter(f => f.hard)` = the 29 wall finds. A find that
stands inside a setting's piece = `_hqSettingFreeSpot` did not move it
(it only moves walkway rows: `!f.cell && f.y == null`). The toast sits
136 px up, over the prompt; if the prompt and the toast overlap on a
short window, `.hq-toast { bottom }` is the edit.

## THE SKATE PROBE (2026-09-17, rev 3) — playtest_skate_offline.js: the posed rider on the real deck
The gun probe's mirror (same mirror / stand-ins / GLB-from-disk rules, same steps; the skateboard GLB sits at the repo
root and the candidate list already reads `REPO/<base>`), output `shots/skate/`. Recipes that settled rev 3: THE
STANCE — `[{"teleport":{"x":0,"z":2,"face":90,"dist":4.5,"pitch":-0.15}},{"eval":"ThreeRenderer.hq.skate(true)"},
{"wait":2500},{"shot":"stand"},{"eval":"ThreeRenderer.hq.dev.lookAt(ThreeRenderer.hq.dev.walk().x, ThreeRenderer.hq.
dev.walk().z - 8)"},{"wait":800},{"shot":"side"}]` (the camera looks −z while the heading is +x = a true side view;
+6 / −6 for a three-quarter); THE STRIDE — `{"keydown":"w"}` + shots every 2.5 s; THE BAIL — push, `keyup w`, then
`{"keydown":"space"},{"wait":150},{"keyup":"space"},{"keydown":"down"},{"wait":120},{"keyup":"down"}` (a backflip
pressed at once on a tap ollie lands under landGrace → the bail) and shots every 700 ms: the fall lying on the floor
by the second, upright on the deck by the fourth (the clock runs at dt 0.05 a frame — ~5 real seconds a bail here).
`ThreeRenderer.hq.ride()` prints v / hd / bail / trick. What it found: a flat −90° stance put Idle_10's forward foot
off the deck (→ `_hqRideFitStance`), the deck sat a foot behind the feet (→ the centred offset), a quarter pipe at
a cruising pace walked off its lip before the launch (→ the coping check before the move). Slow, like the gun probe:
judge poses, not timing.

## THE DOOR GUN PROBE (2026-09-16, rev 4) — playtest_gun_offline.js: the posed walker, the real gun, the keys
`playtest_hq_offline.js` serves every GLB as a 404 — fine for rooms, useless for a HELD gun. `playtest_gun_offline.js`
is the same harness (the npm mirror, the stand-in textures) plus every GLB the repo holds from disk: `Assets/Models/
<X>.glb` → `rigged_animations/Assets_Models_<X>.glb` (the UAL / MAL libraries — the walker is POSED), `Assets/Models/
charactercreation/<f>` → `charactercreation/<f>` (the avatar is forced to the creator base: `EW_HQ_AVATAR = { race:
'homosapien', gender: 'male', appearance }` — the cast GLBs are R2-only), `Assets/door/models/<f>` → `doors/<f>` (the
kit + the first ray gun; rev 5's gun, `Meshy_AI__0916054803_texture.glb`, is served from the REPO ROOT — the `path.join(REPO, base)`
fallback — since it lives in Assets/misc/ on R2). Two headless truths it works around: (1) `requestPointerLock` is stubbed on init — a refused lock
fired `pointerlockchange`, THE PAUSE rule (C-28) read it as the eaten ESC and opened the pause menu over every shot;
(2) a headless window BLURS on every `page.evaluate` and `H.onBlur` clears the keys, so real key events walk one frame
— the probe holds a key through `hq.dev.press(key, on)` (a probe-only write) and re-presses it on every sample.
Steps (a JSON list): `{eval}` (any page expression; `ThreeRenderer.hq.portalDraw(true)` / `portalFire()` /
`portalAds(on)` / `portalAim()` / `portalDoors()` / `dev.walk()` = the walker's frame: keys, pause, carry, velocity,
the last fit refusal `fitFail`), `{teleport: {x, z, y, face, pitch, fp, dist}}`, `{shot: name}` (closes the pause,
hides the strip / prompt / hints), `{wait}`, `{keydown|keyup: key}`, `{sample: ms, n, hold: key}` (prints
`[x, z, y, mvx, mvz, air, camYaw]` per tick). To photograph the HELD gun from the front / a side, turn the walker's
group: `hq.dev.playerGroup().rotation.y = Math.PI` (THE STANCE squares the model on the camera every frame, so the
camera alone cannot get in front of it). The frame rate is ~8–10 fps (a 2.4 m/s walk reads ~1 m/s per real second;
`dt` is clamped at 0.05) — judge distances, not times. What it settled: the grip (`gun.rot / pos / span` — see the
build log), the wall placements (the snap, the frame-sized fit, the lane), the carry through a wall pair (the Medical
Wing's north / south walls — its side walls are its doors' lanes; the training room's west wall stands behind 1 m
risers and its far walls are past `reach`, so use the lobby).

## THE FIELD PROBE (2026-09-16, Phase 9 Delivery 8) — playtest_field_offline.js: a cave encounter, end to end, offline
The offline HQ harness (see THE VISUAL PASS: repo scripts from disk, three / React / socket.io mirrored
from node_modules, stand-in textures, every GLB a 404; `npm i --no-save playwright three@0.128.0 react@18
react-dom@18 three.meshline`, then `npm start`) plus a strike:
```
node playtest_field_offline.js                                  # the gallery (site_prebuilt_hollow_earth_gallery)
node playtest_field_offline.js site_prebuilt_hollow_earth_adit  # any chamber with a race-hinted native
```
It enters the room through `_hqEnter({ from: 'play', room })`, teleports the walker 1.3 m WEST of the
room's first race-hinted native at that cell's own height (`hqCaveTopAt` — a teleport lands at level 0
otherwise, under a ledge), faces east, calls `window._hqResume()` + `hq.setPaused(false)` (**the harness
enters PAUSED** — `hq.strike()` returns false under it; that cost one run), prints `hq.encounterAim()`
(the native in reach, in the cone, with LOS), strikes, and polls until `activeGameMode` is a `field:` id
with `state.round ≥ 1`. It prints RESULT (`mode`, the board size, `state.spawnZones` with `field: true`,
every unit as `[player, x, y, z, race, name]`, the run marker's `fieldId` + cells, `state.boardHeights`
as rows), CAM (`ThreeCamera.seedState()`), COUNTERS, ERRORS (with stacks) and the [HQ] / [SpawnZones]
logs; shots/field/field_before.png (the walker beside the native) and field_battle.png (the first frames).
**What it measured (the gallery, the Gnome at (−11.375, 0.875) on the lvl-2 ledge):**
`field:site_prebuilt_hollow_earth_gallery:3,7` · 8 × 8 · TDM · zones `{1: (4,5) (3,5) (3,4) (3,6), 2: (5,5)
(6,5) (6,4) (6,6), field: true}` · P1 seat 1 at (4,5) = the walker's cell, P2 seat 1 at (5,5) = the Gnome
named "Gnome" (the room's label) · heights `77777777 / 77777555 / 77777555 / 66666666 ×5` (the shelf at
+2, the ledge at +1, the pit at 0 — B = 5) · the camera seeded (`until` > 0) · the result stamp's site
line reads CAVE · THE CAVERN · THE FIELD. **Two bugs found and fixed by it**: (1) `Cannot read
properties of null (reading 'chars')` in `_hqTickChars` — THE SLIDE's callback runs INSIDE the walker's
tick and `_hqLeave`s the building; `_hqFrame` now returns when `_hq !== H` after the walker / the crossing
tick. (2) The Gnome landed at P2 seat 4, then seat 2, on the first two runs — D2's pin read
`window._hqPreselect.encounter` in `optimizeRandomizeParty`, but `_msConfirm` nulls the preselect long
before the CPU party is drawn; the lead now rides `window._hqEncounterLead` across the null (set beside
it, spent after the draw). **Harness noise to ignore**: `THREE.Scene is not a constructor` at index.html's
inline loading-screen script — the mirrored three.min.js lands after that script runs in this sandbox;
it is not the game's. The shots are stand-in textures (the concrete-grey cells are `cave_floor`'s stand-in);
the real sheets, the rock's height against the chamber and the eye's first frame are UNSEEN (RULE #1c).

## THE TERRAIN ROOMS — check-terrain.js (2026-09-17)
`node check-terrain.js [roomId …] [--step 0.875] [--json]` dumps every terrain room (data.js `terrain`) as ASCII —
a digit per 0.875 m of height, `^` a slope the walker cannot climb (a cliff), `~` water waded, `W` deep water,
`L` lava, `#` a wall, `T` a tree, `D` a door's pad — and runs THE SOLVER (`hqTerrainReach`) from the first door,
naming any door it cannot reach. Author a field, dump it, read it: a ramp that ends deep inside a tier reads as a
step in the digits; a deck that ends on a bank shows `^` at its end (a one-way cliff: extend it past both banks);
a door pad on a crag shows a high digit under `D` (the crag never stands in a lane — check the feature order).
The offline HQ harness (`playtest_hq_offline.js <room>`) photographs a field with stand-in textures; the real
sheets are unseen. The tape pinnacles: `hqFindHardReachTerrain` (data.js) prints the shot when it exists.

## DISASTER CITY, THE SECOND PASS (2026-09-17) — the offline HQ probe serves the repo's GLBs now
`playtest_hq_offline.js` serves any GLB the repo holds (doors/, the repo root — the road tiles, the crashed car,
the escalator, the skateboard, the gun) from disk; every other GLB still 404s (the vehicles, the batch on R2), so
a `way` that is only a GLB (the subway train) is invisible offline and the sprite prisms wear stand-in grey. The
screenshot timeout is 180 s (a loaded sandbox timed out at 30). Shots that read the second pass: the streets from
above (`{"x":-20,"z":-12,"face":90,"pitch":-0.85,"dist":40}` — the prisms from the kerb, the road tiles), the
ring road's corner (`{"x":46,"z":36,"face":308,"pitch":-0.45,"dist":18}` — the quarter tile joining the two
legs), the mall's mezzanine (`{"x":-3,"z":-2,"face":90}` — the escalator over the ramp). A spawn on a traffic
route reads HIT BY A CAR in the first second — that is how the first probe found the streets' spawn in the ring
road's west leg (moved to the tower's side street, x −50).

## THE PROBE'S HEIGHT (2026-11-15, the Hollywood Hills): pass `y` in a view
`ThreeRenderer.hq.dev.teleport` sets the walker to level 0 + `o.y`. In a plot room whose ground is not at 0 m (the Hills: 14 to 31 m) a view without `y`
puts the camera UNDER the land: you photograph the sea sheet or the shell floor from below and it reads as "the room is flooded / flat". Get the ground
first, headless: `hqTerrainCompile(DOOR_HQ.rooms[id], id).hFn(x, z)` (load-data.js sandbox), and pass `"y": <that + 0.05>`. `face` 0 looks north, 90 east.

## THE CITY PROBE — playtest_city.js: the HQ with THE REAL SHEETS (2026-09-17, THE URBAN PACK)
WALK PROBES (2026-11-22, the otherworld gates): the software walker covers about 20 m in 70 s, so start a `walk` view 5-6 m from the door (a "NO CHANGE" from 16 m is usually just time). When a walk stops short, `ThreeRenderer.hq.dev.blockersNear(x, z, r)` (in a `drive.sample`) lists what blocks near the spot.
**THE HAND-OVER PROBE, A FIGHT ON A NAMED SQUARE (2026-11-17, the One World test slice):** `--at=x,z[,y]` stands the walker there before the strike and
`--race=<unit>` names who is struck (default dinosaur); `EW_SHOTS=<dir>` = where the pictures go. The slice's fight on a trail plot:
`node playtest_handover.js site_ow_l8 --at=6,-25,0.2 --race=mothman` (12 s to round 1, back after 6.4 s). A room's draw and memory numbers: a view's
`"eval"` printing `ThreeRenderer.hq.perf()` in playtest_city.js with `--loglen=1400` (calls, triangles, `mem.misc.mb` + `mem.rigs.mb`); frame rate under
llvmpipe swings 2 to 18 a second in any room and says nothing.
**THE PLANET FIGHT PROBE (2026-11-29):** `node playtest_planetfight.js site_prebuilt_moon_plots --at=750,147 --tgt=7,0 --race=grey` steps off the ship on a round world, strikes, pictures of the board (flags in its header; areas-complexes.md "A FIGHT STAYS ON ITS OWN SIDE OF THE SEAM").
THE WHOLE PLANET IS THE BOARD (same day): use `--tgt=-7,0` at x 750 (`7,0` seats the foe over a cut seam, 24 squares off). `--cpuprofile`
prints PROFILE / RULES lists (RULES = battle, ai, map, state, hud, ui, data, online only; a step with `"profile": true` prints its own);
`EW_PROBE_EVAL=playtest_planetfight_drive.js` plays Player 1 from a steps file (`__pl.go / hold / meet`, see its header);
`window.planetDevRelay(k)` + `EW_PL_HOLD = 1` lay the frame round net face k and hold it (the picture must not change);
`--flags=EW_PL_LOG` logs each relay with its ms. The probe's log keeps only lines with `[HQ]`, so a new log line starts `[HQ] `.
The CPU's picks: `EW_AI_DEBUG` prints an object (a probe sees `JSHandle`): wrap console.log in the page (the driver does). Seen: a
weather / sky event can fall in any round (Blizzard, Blood Moon on the Moon); a cloud round is about 23 s.
**THE HAND-OVER PROBE (2026-11-16):** `node playtest_handover.js [room] [--flags=EW_HQ_NO_PARK]` walks a room, strikes
(`window._hqEncounterFire`), ends the fight (`u.hp = 0; checkWin()`), presses `#encReturnBtn` and comes back; pictures in
`shots/fight/`, counts (merged meshes, squares, "BACK after N s") and the `[HQ] left / resumed` lines in the log. Use it for any
change to the walk -> fight -> walk hand-over (rendering-loading-perf.md "THE PARKED ROOM").
**A PROBE THAT NEVER GETS READY (2026-11-18):** since NPCs start fights (npc-system.md "NPC-STARTED FIGHTS"), a room with a Brute or a mugger near its
spawn hands the room to a battle seconds after the probe enters it (`[HQ] left (the room handed to the battle)` in `EW_LIVE_LOG=1`), and the probe
waits for a room that is gone: no SHOT lines, no error, it runs until killed (seen on `site_prebuilt_downtown_subway`). Run such a probe with
`--flags=EW_HQ_NO_ENCOUNTER` and under `timeout -s KILL <s>`. To press E in a view: `"eval"` a `setTimeout` that dispatches a `KeyboardEvent`
(`keydown` + `keyup`, `key: 'e', code: 'KeyE'`) on `document` and `window`, with `"settle": 3000` (the door audit's subway panel pictures). To
arrive at a door as the game does: `"keep": true` + `"eval": "ThreeRenderer.hq.goTo('<door id>', true)"`. `--pre=<js>` runs before the room is
entered (file a value on the active profile with `ProfileSystem.loadProfile / saveProfile` there: `_hqEnter` reads the saved card, not a session value).
**THE DRIVE (2026-11-20, the Outer Space fix): motion bugs need motion.** A playtest_city.js view takes
`"drive": { "sample": "<js expression>", "every": 700, "steps": [ { "note": "W", "down": ["w"], "up": [], "mouse": [dx, dy], "ms": 4000, "eval": "<js>", "shot": true } ] }`:
real key presses (Playwright key names: `w`, `Shift`, `Space`) and mouse moves held over time, the sample printed as `DRIVE <view> <t>s <step> <json>`
lines, a step's `"shot"` saved as `<room>_<view>_<i>.png`. Game time runs slow in the cloud browser (a 4 s hold is about 1 s of play): read the
numbers, not the clock. In the space room the Bridge's stick has you ABOARD at the launch spot already: a view's eval must test
`ThreeRenderer.hq.dev.ship({})` before `hq.board(id)` (a second board is E: it sets the ship down). Flying probe views: `mk3.js` style,
`dev.ship({ x, y, z, yaw, camYaw, pitch })` with `yaw = PI - camYaw`.
**A NEW FONT DRAWS AS PLAIN SANS IN A PROBE (2026-11-20):** playtest_city.js caches CDN answers in `shots/.cdn-cache/` by URL WITHOUT the query, so every Google font sheet is one file, `fonts.googleapis.com_css2`: after you add a family to an index.html font link the probe still serves the old sheet and the new face never loads. Delete that file before the run. (Seen on the Western Town: Sancreek + Ewert in Arial while Rye, in the old sheet, was right.)
**STAND ON THE GROUND + A SIGN'S CANVAS (2026-11-20, the branding pass):** a playtest_city.js view takes `"ground": true`: the walker stands on the terrain at x, z (`y` = metres over it), so a raised city street needs no hand-found y (y 0 in Disaster City is under the streets: sea and undersides). `face` 0 looks north (-z), 180 south; a positive `pitch` looks up. `ThreeRenderer.hq.dev.signTex('txt:WORDS|fg|bg|aspect||font')` draws any sign without a room (its `.image` is the canvas): ten signs on a blank page take 20 s, a city run takes 8 min. A sign seen in a plain sans in a probe = its font sheet was late (fixed 11-20: the sign waits and redraws).
**A VIEW CAN ANSWER WITH DATA (2026-12-04, find-collision.js):** a view with `"dump": "<expression>"` writes the expression's value (a promise is awaited) to `shots/city/<room>_<view>.json`; `"noshot": true` skips its picture. The board stays mounted between views (`_hqRideMem.on`): mount with an eval that reads `ThreeRenderer.hq.dev.rideRaw().R.on` first, a blind `b` key press takes the rider OFF in the second view. NEVER EDIT A GAME SCRIPT WHILE A PROBE RUNS (even `node list-flags.js`): the page re-reads its scripts, sees the changed file and covers every later picture with the red CODE MISMATCH screen (the numbers still come from the copy it loaded).

**THE FAST PROBE (2026-11-16, read this first; it replaces tip 2 and RULE 3 below).** Every harness now launches through
`probe-fast.js` (`require('./probe-fast.js').launch(chromium, {...})`); a probe you write yourself must do the same. What it does:
(1) runs Chromium on Mesa llvmpipe under its own Xvfb, 2-4x the frame rate of SwiftShader (`EW_PROBE_GL=swiftshader` = the old
one; `--use-gl=swiftshader` is refused by this Chromium, do not pass GL flags yourself); (2) `page.screenshot` HOLDS the game loop
for the capture: 0.2-2 s a picture, was 20-45 s in a big room; (3) `fast.roomReady(page)` waits for the room's load gate + a quiet
network and, until then, switches the drawing off (the game draws the whole room under the load card; on a software GPU the files
starved: 4 of 719 after 70 s); (4) cdn.entropywars.net's game scripts are answered from the checkout in every harness (no red CODE
MISMATCH page). In playtest_city.js: NO `--wait=150000` and no `EW_NO_MODEL_QUEUE` any more; `--wait` is only the longest it waits
(default 240 s), `--sleep=<ms>` adds a fixed pause, `"settle"` on a view is optional (default = 3 drawn frames). The log prints
`TIME <s>` per step and `[PROBE] room ready in N s`; `ROOM NOT READY` = the pictures may be half loaded. Measured, Disaster City
(729 files, 5,296 props), three views: ~200 s in all (before: not loaded after 6 min, then 35-45 s a picture); a small room ~55 s.
Still true: never run two probes at once. THE CITY ROOM (2026-11-20): add `EW_HQ_NO_SURVEY` to `--flags` (map.js's background survey of every room kills the cloud browser 30 to 70 s after the city is ready, whatever the view) and run nothing beside it, not even a `git commit`. `EW_PROBE_DRAW_LOAD=1` draws during the load (to watch the card), `EW_PROBE_NO_HOLD=1`
takes pictures the old way.
**Tips learned on the Estate (2026-11-15):** (1) a view on sloped or raised ground needs its own `"y"` (metres over the room's
level 0): without it the camera stands at y 0, under the ground, and the picture is sky colour below the horizon. (2) Props stream
in through the model queue and the cloud's software renderer is slow: with the default wait a big outdoor room shows its buildings
and terrain but few props (no error, the models were simply never requested yet). Use `--wait=150000 --flags=EW_NO_MODEL_QUEUE`
and every prop is in. (3) A view takes `"eval": "<js>"` (run in the page after the teleport; `console.log("[HQ] PROBE ...")` lands
in the PROBES line) and `"settle": <ms>`. (4) `ThreeRenderer.hq.dev.props()` reports a batched / instanced prop as a flat box, so it
cannot tell you whether a model has loaded: look at the picture. (5) A run with many views can outlast a 10 minute shell limit when
the browser crashes and retries: run it in the background and read its log.
`node playtest_city.js <room> '[{"name":"v","x":0,"z":0,"face":0,"pitch":-0.2,"fp":true,"dist":4}]' [--wait=45000] [--flags=EW_HQ_NO_TEX_BUILDINGS,...] [--loglen=900] [--nogltf]`
→ `shots/city/<room>_<name>.png`. Unlike playtest_hq_offline.js (stand-ins) every R2 sheet / GLB / OBJ loads for real:
the sandbox's egress proxy (`HTTPS_PROXY`, CA bundle in /root/.ccr) reaches cdn.entropywars.net and the JS CDNs, so the
browser is launched with that proxy (localhost bypassed — the first cut sent localhost through it and got a 405) and
EVERY CDN response is fetched by the probe and re-served with `access-control-allow-origin: *` — the proxy strips the
CDN's CORS header, WebGL then refuses every image as cross-origin ("WebGL: too many errors") and the whole city
rendered BLACK with grey boxes. Responses are cached under `shots/.cdn-cache/` (gitignored; ~900 files after a city),
so the second run is fast; the urban pack is served from the repo's `textures/` (+ the root) so an unuploaded sheet
still shows. RULES learned: (1) the headless Chromium (swiftshader) dies now and then while a big room builds —
"Target page, context or browser has been closed" with no page error — the probe relaunches up to three times; (2)
NEVER run two probes at once (they kill each other); (3) `--wait` ≥ 40 s for a city (the GLBs stream); (4) a flag name
in `--flags` is set on `window` before the page's scripts (an init script) — the kill-switches; (5) the `room=` after
each SHOT names where the walker really is (a crash + retry once photographed the hall). What it settled: the pack's
asphalt / pavement / concrete on the field, the plates' facing (a lane's own heading read MIRRORED from behind — the
plates face the road now, with a grey back), the neon city's black floor (the field's emissive lift + the shell's
tint), the road out over the void on a site room (capped to the apron).


## THE COVER PROBE (2026-11-26) — playtest_cover.js
`MAP=<id> TAG=<name> MINUTES=6 node playtest_cover.js`, then `node playtest_cover_report.js ./shots/occ/<name>.json`: a real VS CPU
fight with real rays from the lens to the caster / target every drawn frame; says what covered a body and how often, and saves a
frame when a body is two thirds covered. `FLAGS=EW_NO_CLEAR_SHOT` = the old picker for an A/B. Learned: (1) the match start is
racy in the cloud (phase falls back to `setup`): the probe restarts the match until `battle` holds 6 s; (2) raycast each mesh
in a try (one `scene` raycast throws on a half-loaded skinned mesh) and set `raycaster.camera` for sprites; (3) about 3 samples a
second on llvmpipe, 15-25 spell shots in 6 minutes; (4) floating numbers and effects are not caught by rays or DOM rects (they
draw in the canvas): look at the saved frames. Notes: docs/notes/spells-vfx.md "THE CLEAR SHOT".

## THE CLUTTER PROBE (2026-11-27) — playtest_clutter.js
`MAP=<id> TAG=<name> MINUTES=8 node playtest_clutter.js`: a real VS CPU fight (playtest.js's P1 tactics) that ~0.4 s after each damage
number of a spell shot saves a frame (one a shot) and measures how much of every body on screen (6 x 6 points a body) sits under a
floating pop, the corner title, or a HUD box (score, match line, toast, centre banner). `FLAGS=EW_NO_CLEAN_READ` = the A side.
Learned: (1) the fight runs UNDER the loading card for minutes on llvmpipe: wait for `.ls-status` / "TAP TO SKIP" to leave before
counting; (2) plates are sprites in the canvas (THE PLATES IN THE WORLD), not DOM: judge them in the frames; (3) a pop's DOM box
has a wide margin round its ink: use `_ewMargin*`. Notes: docs/notes/spells-vfx.md "THE CLEAN READ".
- THE CLUTTER PROBE (11-27 addendum): each HIT row now also logs `tgtH` / `casH` (target / caster body height, % of screen),
  `pitch` (real lens pitch, degrees down), `dolly` + `big` (frame guard push-in), `live` (shot still on). A/B the big read with
  `FLAGS=EW_NO_BIG_READ`.

## THE HAND CAMERA PROBE (2026-11-27) — playtest_handcam.js
`MAP=<id> TAG=<name> [ZOOMS=4.5,2 PITCHES=78,60 SPOT=x,y FLAGS=EW_NO_HAND_ORBIT] node playtest_handcam.js`: a real VS CPU fight, both seats
local so no turn takes the camera, then the REAL mouse: the wheel to each zoom, a right-drag to each pitch, a full turn in twelve 30 degree
right-drags released between (a picture every 90 degrees), a pitch sweep to the top and to level, the wheel through its range, a left-drag
pan. Every drawn frame logs the real lens (place, direction), the controller's pose and real rays from the lens to the active body.
REPORT lines per step: `boom x` = lens distance / (base distance / zoom) (1.00 = the plain orbit), `pitch off` = real pitch less the
hand's, `lift` in squares, `jump` = the worst one-frame move as a share of the boom, `hidden` = share of body rays that met something
solid, and by what. `FLAGS=EW_NO_HAND_ORBIT` = the old rig for an A/B. Learned: (1) a full run is about 12 minutes on llvmpipe, 6 for one
zoom; (2) a faded piece (transparent, no depth write, under half there) is not cover; a back face of a one-sided piece is not drawn.
Notes: docs/notes/spells-vfx.md "THE HAND ORBIT".

## THE DEMIURGE PROBE (2026-11-27) — playtest_demiurge.js
`MAP=<id> SPELLS=all|id,id TIMES=c1400,h150,h700 TAG=<name> [W=800 H=450] node playtest_demiurge.js`: a real VS CPU match with both Demiurge forms on P1;
it stands the caster and three foes on a flat spot, casts each spell and holds the page at each mark (`cN` after the cast, `hN` after the real hit).
Use `prebuilt_holosim` to iterate (4-6 fps here; the Stadium is 1 fps). Never park a unit on a NaN square: its body never comes back.

## THE FREED SHEET PROBE (2026-12-04) — playtest_freedtex.js
A VS CPU board on WebGPU (`EW_PROBE_HEADFUL=1 EW_PROBE_GL=webgpu GPU=webgpu xvfb-run -a node playtest_freedtex.js`; since 12-05
plain `EW_PROBE_GL=webgpu GPU=webgpu node playtest_freedtex.js` draws and counts headless too: "THE WEBGPU RECIPE"). MODE=raw destroys drawn sheets' GPU copies (the positive control:
the GPU error count must grow, then stop with THE FREED SHEET HEAL); MODE=dispose disposes them the way the memory budget does;
MODE=sweep lets the budget's own sweep run in the fight (FLAGS=EW_MEM_MB=60). It prints `ThreeRenderer.gpuStatus()`'s GPU error
count, `ThreeRenderer.freedSheets()` and DEAD: the draws that still bind a destroyed GPU copy. playtest_handover.js now honours
EW_PROBE_HEADFUL (a field fight on WebGPU in the cloud). Notes: rendering-loading-perf.md "THE FREED SHEET HEAL".

## THE PERF PROBE (2026-12-04) — playtest_perf.js
The city on the renderer mondo plays on (WebGPU) under a CPU profile, in the cloud. Launch (headful under xvfb: headless WebGPU dies):
`EW_PROBE_HEADFUL=1 EW_PROBE_GL=webgpu xvfb-run -a node playtest_perf.js site_prebuilt_downtown_streets --at=-357,150 --face=180 --secs=30 --settle=120000 --flags=EW_HQ_NO_SURVEY,EW_HQ_NO_ENCOUNTER --post --nodraw --gpucount --onlyglb='^[a-e]' --w=960 --h=600 --tree=_hqFrame:2,_hqGrassTick:4 --label=<name> --profile=<file.cpuprofile>`
- `--nodraw` is the point: the render pass draws nothing (draw calls and bundle replays return at once), all JS runs. Without it the
  software GPU takes 4 s a frame, the room never settles and the profile is all warm-up. The picture is black; read ms and counts.
- `--onlyglb=<regex>`: the whole city with every model runs the cloud browser out of memory; `'^[a-e]'` = 50K of its 62K meshes.
- `--settle=120000`: the warm (looks, pipelines, the static batch) goes on for about two minutes after the room is ready.
- `--at=x,z` is METRES (the lens's "square" x 3.5): his "square -102,53" = `--at=-357,185`. `--eval="ThreeRenderer.hq.skate(true)"` = fast feet.
- It prints: FRAMES (gaps), PROFILE + TOP SELF + TOP WHOLE (ms a frame), TREE (the profile under a function, by child), WEBGPU CALLS
  a frame by kind, MASK CHECK (a dry whole read against the mask's kept lists: all zeros = good), the lens's own text.
- `--grassab='x,z;x,z'`: the grass field grown in slices and whole at each spot, every cell summed: THE SAME FIELD or DIFFERENT.
- `--fight[=race] --fightsecs=40`: a strike 3.5 m ahead under the profile: every frame gap over 50 ms with its time after the strike,
  when the battle phase began, when the dissolve was gone, the profile of those seconds, the dip log. No `EW_HQ_NO_ENCOUNTER` then.
- `--fight2` = BACK to the room and a second strike (what every fight costs, not only the first). A fight run prints UPLOADS (every
  picture sent to the GPU: which sheet, first time or again, and WHERE IT CAME FROM: made new / a clone / disposed before), BIND
  GROUPS by second after the strike, the stacks of every texture dispose, bind group and buffer, BUILDS (`--flags=EW_BUILD_COUNT`).
  Add `EW_HQ_NO_RESIDENTS` to the flags: the units' models always load (`/characters/`), and with every resident's model too the
  cloud browser runs out of memory. `--alloc` (a walk run) = what a frame allocates, by function.
- `--spells[=moves,combos,strikes,casts] [--only=<regex>] [--unitscheck] [--idle=4]` (12-04): no walk; a VS CPU TDM match on the
  Training Room (`--map=prebuilt_training`), then every action fired TWICE through the engine's own call (`GAME.doMove`,
  `GAME.doComboAttack`, `window.doEntropyStrike` with a full gauge, `GAME.doSpell` for every spell the P1 units carry), each under
  its own profile: frames, frame JS, long tasks, GPU asks (shader builds, pictures, device calls), `builds:` (the game's own
  names), `shader builds, by pass:` (pass, camera, scene, target; SAME KEYS AGAIN = three built a look whose keys it had built
  before; a NEW key names which of the key's parts moved against the nearest look seen), `canvases, by who asked:`, the busy
  stretches. `--unitscheck` = THE ROSTER STANDS' check after every action (the kept roster against a whole rebuild, unit by
  unit). It ends with THE PERF BEACON's last line and how many were posted. "NOT FIRED" = the engine refused that cast from
  where the units stood (range, cost): not an error. About 9 minutes for everything, 4 for `--only='Abyssal|human'`.
- A fight run also prints (12-04, piece 4): NEW DRAW RECORDS (every draw record three made after the strike: the walked room's
  pieces or the fight's own, by second, by pass = context id / pass / call depth / camera / lights / scene, by piece), WHO ASKED
  FOR A CANVAS UPLOAD (the stack that made each new CanvasTexture), WHAT DRAWS THE NEW CANVAS PICTURES (which sprite or mesh
  wears each new canvas picture, with up to 8 of them saved as PNGs to `EW_PROBE_PICS=<dir>`: look at them, they name the
  feature), RUNNING CSS ANIMATIONS (what still animates in the DOM, plates marked), and CLIPS (`ThreeRenderer.libStats()`: the
  clip store, the eager slices, the late line, the party warm, the plates that waited) + ROSTER.
- `--shots=<dir>` (spell mode, a run WITHOUT `--nodraw`): a picture 1.5 s into each action, one a second after, one at its end
  (`<label>-<action>-<nth>-a|b1..|z.png`; first firing only, `--shots2` = both). The proof for a change to plates or hit numbers.
- Reading two runs against each other: the profiles are saved by `--profile`; a few lines of node over a `.cpuprofile` give the
  time under one function, its runs, or the stacks above it inside a window (sum `timeDeltas` over the samples whose chain holds
  the function). Frame gaps on the software GPU are 50-900 ms whatever the JS does: compare JS ms and counts, not gaps.
- `--draws` (spell mode, 12-04 piece 6): WHAT A STANDING FRAME DRAWS, every single draw of 3 s of the standing fight BY PASS (the
  context and its target; the sun's shadow is named) and BY PIECE (the two named groups over it; a piece under no named group is
  told by its `_ew_*` marks, its shape and its depth). Then THE BOARD: `ThreeRenderer.terrainMergeStats()` = is the merged board
  asked for and on, how many tiles are folded in, WHY each of the rest is not, and one such tile run by run with each look and
  whose shader it wears. A standing frame's cost is its count of single draws: 213 in a room fight, 4,860 on a voxel board before
  piece 6, 235 after.
- **A spell run is a ROOM fight or a VOXEL fight, and they are two different frames.** `_msConfirm` waits for the arena's room survey
  (map.js `_msArenaGate`); the probe used to start the match 2.5 s later whatever the survey said, so about every second run fought
  on the baked voxel board (no "bundles" in the status line, a shadow pass every frame, twice the frame time). It now waits for the
  arena ("arena room ready"); `--voxel` asks for the voxel board (`EW_HQ_NO_ROOM_IN_BATTLE`). Never compare a run with "bundles N
  groups" in its `match on; status` line against one without. `--map=<id>` must be a row of the match select list, else the first
  map plays (Mount Shasta).
- `--shots` also saves `<label>-standing.png`, the standing fight after the idle stretch.
- **Two things that are the probe's, not the game's**: (1) the first sample of every CPU profile carries the profiler's start as one
  "(program)" block (500-850 ms in an action's profile, 2.3 s in a fight's): it is not in the long-task list and is not game time;
  (2) `--unitscheck` rebuilds every plate after each action (`rosterWhole`), so "made new" plate pictures on the next action are
  the check's.
- **The probe sends canvases mondo's way (12-04).** His Firefox sends a canvas to the GPU as bytes (THE SOFT CANVASES, 0.17 ms each);
  this Chromium used `copyExternalImageToTexture`, which waits for the software GPU: 12-15 s of a 55 s spell run was that wait, a
  cost his machine does not have. The probe now sets `window.EW_SOFT_CANVAS`; `--gpucanvas` = Chromium's own way. Runs made before
  this (sp1-sp10) carry that wait in their picture and long-task times: compare only runs made the same way.
- **Scratch tools for a spell run's profiles** (one `<label>-<action>.cpuprofile` an action): sum them. Whole and self time by function
  over every profile, who calls a function, and where the time under a function goes, each about 15 lines of node over
  `nodes` / `samples` / `timeDeltas` (skip sample 0). The shares that matter in a room fight on 12-04: see rendering-loading-perf.md
  "THE BOARD IN ONE PIECE", Found, not done.
- **The page's own work (12-04, piece 7)**, printed at a spell run's end: THE PAGE BY BRANCH (the page's elements by branch of 400+:
  a battle page is 11,360 elements, 9,873 of them the hidden main menu and party builder), THE PAGE'S OWN WORK (layouts, style
  recalcs and their ms over all the actions, from CDP `Performance.getMetrics`: divide by THE RESTING HUD's frames for a
  rate; the baseline was 1.7 layouts and 4 style passes a frame), THE RESTING HUD (`window._ewHudRest()`: frames measured,
  frames skipped, wakes by kind), WHAT KEEPS THE HUD AWAKE (every DOM write, transition and animation by element, counted by
  the OLD churn rule: it shows what a rule would let through), THE FIGHT'S ROOM (`ThreeRenderer.fightRoomStill()`), THE PAGE
  ASKS (`pageAsks()`), BUILT AND FREED (THE DIP LOG's counters + the JS heap), WHO FREES (with `--flags=EW_FREE_WHO`), WHICH
  RAYS WALK A TREE (`bvhWhy()`). `--draws` adds THE MATRIX WALK BY GROUP. Each SPELL line carries the JS heap.
  THE FREEZE SAID = the freeze's own console lines (what the fight's room holds still, what it saw moving, by prop key).
  `--flags=EW_TP_CHECK` adds THE CUBE PLATE'S KEPT BOX (the kept box against the page's own, px off).
- **`--gpucount` in the spell mode (12-04)**: under each SPELL line and the standing fight, the WebGPU calls A FRAME by kind
  (`enc.beginRenderPass`, `queue.submit`, `pass.drawIndexed`, `pass.executeBundles`, `pass.setBindGroup`, `queue.writeBuffer`
  and the KB written): what the graphics side is asked for in a split screen against a standing frame. It works with `--nodraw`.
- **`--panes=<2-4>` (12-04, piece 8) = THE SPLIT SCREEN, the old way against the new.** After the spells (use `--spells=moves
  --only=zzz` for the panes alone) the Entropy Strike's panes are shown by hand (`ThreeRenderer.showSplitscreen`) over the first n
  units of the side whose turn it is (the other side stands in the fog) and held `--panesecs` (6): atlas, in the pass, atlas, in
  the pass (`--paneways=pass` = the new way alone, twice). Each hold prints frame JS, the device asks (shader modules,
  pipelines: the first hold of a way is its first use), every single draw BY RENDER and BY PIECE, the recordings replayed, and
  `the panes:` (`ThreeRenderer.paneUnits()`, `ThreePost.paneStats()`, the panes' eyes and each unit's skip bits). `--fight
  --panes=n` does the same in the walked room's fight (undrawn only: the software GPU draws a wood at 7-14 s a frame).
  - `--shots=<dir>` saves `<label>-panes-<way>-<nth>.png`; `--paneraw` also `<label>-raw-…png`, the scene pass's OWN picture
    read back before the screen effects. A difference between two ways is in the scene's draw or in the effects: the raw
    pictures say which (piece 8: the scene was equal, the effects were handed a wrong depth).
  - `--panewarm=<max secs>`: A DRAWN RUN NEEDS IT. THE LATE LOOK builds about one look a frame and a drawn cloud frame takes
    3-4 s, so a fresh fight's unit bodies are missing for two to three minutes (in the standing picture too). It waits until
    the late look has held nothing back over three polls with frames drawn between them.
  - `--panewhy=<secs>`: `window.EW_LATE_WHY` on from that long before the panes: why the late look held or built each piece
    (`build waits`, `pipeline waits`, `whole body waits`), with its look's key parts and context, the frames before as the reference.
  - Compare pictures of the same hold number only, and expect what moves on its own to differ (the ring under the unit whose
    turn it is pulses, the Cube turns, the wind): measure a region's mean and spread in both, do not eyeball one pair.
- **The sparring draw is random**: `prebuilt_training` lands on the Training Room (149 pieces, no Cube) or on a site arena (the
  Shasta slopes: 531 pieces, a Cube, a campfire). The status line's "bundles N groups" says which; rerun for the other.
- **A run that ends in "PAGE CRASHED"** (12-04): the cast list's `catgirl: Sprint` tries every square in one 20 s task and the page
  died there once. Leave the casts out (`--spells=moves,combos,strikes`) when the run is about frames, not about a kit.
- **Scratch tools kept in the thread's scratchpad, rewritten in minutes when needed**: `incl.js <prefix> fn1,fn2` (whole ms of named
  functions over every profile), `natives.js <prefix>` (the page-measuring natives and who called each), `tree.js <file|prefix>
  <fn> [depth] [minPct]` (the time under a function as a tree). To compare two runs, link the profiles both have under two
  new prefixes and run the same tool on each.
- A run is 7-9 minutes (4.5 to load). Never two at once (4 cores; the timings smear). The cloud CPU is about 2.5x slower than his
  M1 on the parts both readouts name; the mask scan was the exception that found the Firefox cost (see rendering-loading-perf.md
  "THE STEADY 60, PIECE 1").
- **A WALK RUN's end (12-04, piece 9)**: `--evalend=<js | @file.js>` reads an expression in the page at the end of a walk run and
  prints it as `END <label> <json>` (a returned promise is awaited: a diagnostic may sample frames for a minute); `--shotend=<png>`
  saves the page's picture there (a drawn run). The walk probe holds `w,Shift` by default (`--keys=` = stand still).
- **THE CITY NO LONGER FITS WHOLE (12-04).** The shell's memory group is 14.3 GB
  (`/sys/fs/cgroup/memory/process_api/*/claude-code-bash/memory.limit_in_bytes`); the city on the software WebGPU takes about 6 GB in
  the page and 6 GB in the GPU process, and `--onlyglb='^[a-e]'` was killed twice ("PAGE CRASHED"; Bayside 133,73 too). The run
  that fits, about 6 minutes (room ready at 205-215 s, settled at 300-310 s):
  `site_prebuilt_downtown_streets --at=-45,60 --face=0 --secs=30 --settle=90000 --flags=EW_HQ_NO_SURVEY,EW_HQ_NO_ENCOUNTER --post
  --nodraw --gpucount --onlyglb='^[a-c]' --w=960 --h=600 --top=45 --tree=_hqFrame:2,_hqStillSceneWalk:3`. With only a to c loaded,
  thousands of prop holders stay empty: the projection's visits and the prop chunk sweep read higher than on a full machine.
  Wait on the LOG (`until grep -q "^ERRORS\|PROBE FAIL\|CRASHED" <log>; do sleep 5; done`), never on `pgrep -f` of the run's label.
- **A picture of something in a walked room**: the city cannot be drawn in the cloud (7-14 s a frame). A route room draws: the
  Badlands Highway `site_ow_r9` has two traffic junctions (`--at=-21,29 --face=0 --keys= --secs=45 --settle=40000 --shotend=…`,
  about 2.5 minutes a run); `site_ow_dh1` has two more.
- **AN ENTRY RUN (12-05, piece 10)**: `--loadprofile[=<file>]` puts a CPU profile on the load itself, from the entry to the card's
  drop, and prints `THE LOAD <label>: N s from the entry to the card's drop, N frames` with `ThreeRenderer.hq.dev.loadStats()`
  (landed / ready ms, the settle's steps, which cap dropped the card, frames held without a draw, when the merges went live),
  then the profile and `--tree` over it. Use `--settle=0 --keys=` with it; the walk's own profile follows.
  **RUN IT WITH `EW_PROBE_DRAW_LOAD=1`.** Without it `probe-fast.js` makes `renderer.render` a no-op until the card drops (a load
  on the software GPU is faster that way), and then no frame ever teaches the warm-up its pass: the warm-up compiles the room
  for a pass no frame draws in (`ctxLog`: "compileAsync < _hqWarmRun", context 0), and the first minute after the card is every
  look built again ("[pass+material key]", 320 shader builds, 12,000 recordings made again in the city). That minute is the
  probe's, not the game's: the game draws under its card. A settled profile (`--settle=90000`) is past it either way.
  The city by an entry run, about 7 minutes: `EW_PROBE_DRAW_LOAD=1 … site_prebuilt_downtown_streets --keys= --secs=60 --settle=0
  --flags=EW_HQ_NO_SURVEY,EW_HQ_NO_ENCOUNTER,EW_BUILD_COUNT --post --nodraw --gpucount --onlyglb='^[a-c]' --loadprofile=<file>
  --evalend=@<diag.js>`. `EW_BUILD_COUNT` fills `window.EW_WHY_PASS` (which pass a rebuilt look moved from and to);
  `ThreeRenderer.hq.dev.ctxLog()` = every render context made, with the stack that made it.
- **A STALE CHECKOUT ENDS A RUN AS "page never ready []"** (12-05): the thread's own PR merged an hour ago is enough
  (`node fresh-check.js`: "1 PR behind"). `git fetch origin main && git merge origin/main`, run again.
- **THE SEAT CHECK** (12-05): `ThreeRenderer.hq.dev.seatCheck(true)` = what the old whole seat pass would move now, with `why`
  (what it stands on by both grids) and `ys` (every tabletop's height). Two runs, the new pass and `EW_HQ_SEAT_GRID_NEW`, are
  compared by `ys`. One piece in "would move" in BOTH runs is the old pass's own (the cafeteria's `solo_cup`, 0.006).
  Rooms with tabletops that load fast: `cafeteria` (24), `office`, `factory`. In the city the two ways differ in the book
  piles only (the old pass never came to rest on them: THE LOWER NEVER STANDS ON THE HIGHER, rendering-loading-perf.md).
- **A WALK THROUGH A DOOR, by the probe** (12-05): the probe's entry is a card entry. His own entries are walks through a door
  (map.js passes `walk: true`): `"--pre=(function(){var e=ThreeRenderer.hq.enter;ThreeRenderer.hq.enter=function(o){o.walk=true;return e.apply(this,arguments);};})()"`.
  `loadStats().walk` says it took; `batLive` against `readyMs` says whether the room was merged under its cover.
- **A DRAWN ROOM'S LOOKS COMPILE FOR 40 s A ROUND ON THE SOFTWARE GPU** (12-05): the cafeteria drawn with `EW_PROBE_DRAW_LOAD=1` is
  ready 145 to 150 s after the entry, 85 of them the settle's warm-up and its looks (a real GPU: a second or two). A drawn
  entry run measures the picture, not the time. With the old-way switches the card drops on the gate's cap with the looks
  still compiling and the instanced furniture (tables, chairs, the clock) is missing from `--shotend` for 85 s more: that
  is the old way, not a broken switch (`ThreeRenderer.bundles()`: the instance pass's `cold` count still rising).
  The live code in a probe that goes straight into a room has no menu frame, so its warm-up never learns its pass and its
  pipelines are made in the frame: its picture is whole and its entry is not what a player's is.
- **THE SENDS, COUNTED** (12-05, piece 11): `ThreeRenderer.uboStats()` = THE VALUES IN ONE BUFFER's counters and `gq`, every
  `queue.writeBuffer`, KB, `submit` and `createBuffer` of the page (counted both ways; `recs` / `marked` / `hidKept` = the
  recordings). Old way in the same build: `--flags=EW_NO_UBO_SLAB` (and `EW_BUN_HIDE_RELEASE`, `EW_ATTR_WHOLE`). A hook a
  `--pre` script sets on `GPUQueue.prototype` AFTER the renderer is made sees none of the game's sends (the game's own
  wraps sit on the queue object and call what they captured): sample `uboStats()` a frame, or use `--gpucount` (set at
  page start). The spell mode now runs `--pre=<js>`, prints `--evalend=<js | @file>` (a Promise is awaited) and takes
  `--shotend=<png>` after it; `--only=zzzz` = no action at all (a standing fight for a scripted step).
- **WHO RECORDS AGAIN, BY A TRAP** (12-05): the recordings' `why` counts did not explain 18 recordings made a frame in a
  strike. What did: `Object.defineProperty(group, 'version' | 'isBundleGroup' | 'visible', { set })` from the `--pre`
  script on each group met in `renderer._renderBundle`, keeping `new Error().stack` per setter call, split by
  `GAME.state._actionExecuting`. `version` named the tick's first-marking line, `isBundleGroup` the release and the
  hidden holder above the group, `visible` on that holder named `cineVoidEnter`. Three 5-minute runs.
- **THE ROSTER OF A PROBE MATCH IS RANDOM** (12-05): two runs of the same line have other units, and a many-part unit
  (the seraphim: 36 meshes, each drawn three times) moves a standing frame from 60 to 170 single draws. Compare two runs
  by what does not hang on the roster, or read the draws by piece (a `backend.draw` hook) before comparing draw counts.
  Without `--map` the arena is Shasta or the Training Room by the run. A DRAWN Shasta strike is 7 frames in 20 s on the
  software GPU: a step that lasts a second (the void) falls between two frames; script it (`ThreeRenderer.cineVoidEnter
  ({ color: 0x18101c, actors: [] })`, wait frames, `cineVoidExit()`) and take `--shotend`.
- **A FIGHT RUN NEEDS A ZONE ROOM** (12-05): a DOOR HQ room (`cafeteria`) has no fights, so `--fight` never leaves phase
  "setup" there; and `EW_HQ_NO_ENCOUNTER` in `--flags` stops the probe's own fight too. A zone room that fights:
  `site_prebuilt_downtown_subway` (7 minutes to its first frame in the cloud, undrawn). There the room's own encounter can
  start before the probe's (`FIGHT first (…, ERR Cannot read properties of null (reading 'position'))` with `phase now
  battle`: the walker was parked already; the fight is real, the line is the probe's). The fight mode's end takes
  `--shotend` and prints `--evalend` too.
  THE SUBWAY'S FIGHT IS A COPY FIGHT (12-05, piece 12): its room is built again in the fight's scene (`NEW DRAW RECORDS:
  … the walked room's pieces 0`, the fight's own `hq_wall_s`, `hq_inst`), `ThreeRenderer.hq.dev.fw().on` stays false. For
  THE FIGHT IN THE WALKED ROOM (`_fw*`: what his zone fights are) use the Woods Clearing: `site_prebuilt_fairy_forest_ow_
  clearing --settle=60000 --flags=EW_HQ_NO_SURVEY,EW_HQ_NO_RESIDENTS --post --nodraw --fight=dinosaur --fightsecs=20
  --fight2` (ready in 104 s, about 5 minutes in all; `the walked room's pieces` is not 0 there).
- **A WALK RUN'S END IN STEPS, EACH WITH ITS PICTURE** (12-05): `--steps=<file.js> --stepdir=<dir>`: the file is cut at
  lines `// ---`, each part is evaluated (a Promise is awaited: wait frames in it), printed as `STEP <i>`, and the page's
  picture is saved as `<dir>/<label>-step<i>.png`. THE STRETCH CHECK is one: a walked room drawn on WebGPU, every second
  piece of every merged square cut out of its index by hand (`ThreeRenderer.hq.dev.attrStretch(index, i0, n)`, the group
  above woken with `_ew_bunDirty`, as `_fwCut` does), then more on a later frame, then all put back; the last picture must
  be the first, and `uboStats().stretch` = [stretches sent, whole indexes sent]. A subway fight with the walker in the
  open cuts nothing (`stretch: [0, 0]`): do not wait for a fight to exercise the cut.


## THE SHOT CHECK (2026-12-05) — playtest_shots.js + playtest_shots_report.js
What it is for: a number for "is the spell well framed" for EVERY spell, old camera against new, without anyone watching 1,269
casts. Design notes: docs/notes/spells-vfx.md "THE SHOT SOLVER".
- **What a run does.** A real VS CPU match (`MAP=prebuilt_training` and so on), the page clock paused and stepped one 60th of a
  second at a time, the GPU draw off (`window.EW_PROBE_NO_DRAW`, three-renderer.js). For each act the caster's race is swapped
  in, the bodies are stood by a hash of the spell id (gap 1-4, one of four directions, pals and foes round them), the spell is
  cast through `GAME.doSpell`, and every step the page measures the frame the lens would draw: each subject's box on screen
  (six points along the camera's right vector), how much of it is inside the letterbox, how tall it stands, how much of it the
  lens SEES (rays against every triangle near the action + the other bodies), the lens (cuts, moves, the side of the caster ->
  target line), the guard's phase and the solver's mode. One JSON line a cast with all its samples (`rows`).
- **The commands.**
  `MAP=prebuilt_training SPOT=open BOARD=8x8 TAG=train_new RSHARD=0/2 node playtest_shots.js` (half the races, all their spells)
  `FLAGS=EW_NO_SHOT_SOLVER` = the old camera · `LIST=knight:raceRustle,yeti:racePermafrost` = named casts · `DONE=a.jsonl,b.jsonl`
  = leave out casts those files hold · `FLAGS=EW_SS_DEBUG` = every solve of each cast to `shots/check/<TAG>_<spell>_ss.json` + a
  stopwatch line · `DRAW=1 PICS=1` = pictures with the measured boxes · `VIDEO=1 VW=854 VH=480` = an MP4 a cast.
  `node playtest_shots_report.js <files>` = the summary + the worst; `--ab <old files> <new files>` = cast by cast; `--md` /
  `--csv` = the table. A line with `rows` is scored again when read: a scoring change needs no new run.
- **`ABFLAG=<window flag>`** (12-05): the paired run's old side is that one switch on instead of the solver off (`ABFLAG=EW_SCENERY_FLOOR`).
- **Several targets, the Action Cam off, turn starts** (12-27): `LAYOUT=lane` (three foes behind each other) / `LAYOUT=square` (four
  in one 3x3) stages multi-target spells (report number `pile`: 0 = all apart, 1 = one column); `ACTIONCAM=0 MINS=4` = the board
  camera path new profiles get (no spell shots; MINS = the least seconds filmed); `TURNS=30` = no spells, how long each unit is
  active before the lens has it (`<TAG>_turns.json`). `PICS=1` without `DRAW` draws only the pictured frames. Keep the server on port 3000
  (the CDN refuses other ports: bodies come out as cards with other sizes, and the numbers are wrong).
- **`AB=1` = THE PAIRED RUN, the only fair comparison.** Each act is cast three times in the SAME page and match: a rehearsal
  (its files load), then the old camera (`<TAG>_old.jsonl`), then the solver (`<TAG>_new.jsonl`). Two separate runs do NOT
  compare: every page load deals other teams and props, and a cold cast times differently from a warm one. Half of the first
  16 "regressions" between two separate runs were that noise (Tongue Lash 62 against 93 for the same camera).
  `MAP=prebuilt_training SPOT=open TAG=full_a AB=1 RSHARD=0/2 node playtest_shots.js`, then
  `node playtest_shots_report.js --ab shots/check/full_a_old.jsonl,… shots/check/full_a_new.jsonl,…`. A paired run needs no
  `BOARD=` pin (both takes stand on the same board).
- **Pseudo acts**: `LIST=knight:@attack` (a basic attack, `GAME.doAttack`), `LIST=human:@strike:human` (an Entropy Strike).
- **What it costs (a 4 CPU / 16 GB cloud shell).** One browser alone: a cast about 3 s, a paired act (three casts) 8 to 9 s,
  a new race about 4 s more (the tool waits on the caster's body only; waiting on every unit always ran into its 19 s
  timeout). Two browsers at once: 11 to 13 s a paired act each. So all 1,268 acts paired on one board = about 2 h 20 min on
  two browsers. Order by race: `RSHARD=i/n` (every n-th race with all its spells), never `SHARD` (every n-th act).
- **A long run on a frozen copy.** The page loads the checkout's scripts, and the tool reloads the page every 42 races: an
  edit to a game file in the middle of a run mixes two versions. `git worktree add --detach /tmp/ew_run HEAD`, copy the
  changed files over, link `node_modules`, start a second server there (`EW_ALLOW_STALE=1 PORT=3001 node server.js`) and run
  `/tmp/ew_run/playtest_shots.js` with `PORT=3001 OUT=<the checkout>/shots/check`. The checkout stays free to edit.
- **Only two browsers fit** (a page is 4.5-6 GB; a third is killed: "Target crashed"). A page grows with every race it loads:
  the tool stops itself after 42 races (exit 5) and is run again; it goes on where it stopped. Wrap it in a retry loop
  (`until env … node playtest_shots.js; do sleep 3; done`). An act the page died on twice is skipped (`<TAG>.crash`).
- **`BOARD=8x8`.** `MAP=prebuilt_training` is dealt one of TWO rooms, a page at a time: the Training Room itself (8x8, flat,
  no props) or a 12x12 cut of Shasta's slopes (a terrain room: the snow mound, a rise two squares high beside the staging
  spot). Each line says which (`board`, `room`), and the report prints the room. Good for a paired run (a flat room AND a
  terrain room in one list); for a debug run that must be one of them, `BOARD=8x8` / `BOARD=12x12` exits 3 on the other and a
  loop tries again (a wrong deal costs a page load, about 2 minutes).
- **THE BOARD AS IT WAS DEALT.** A spell that builds (Rampart: `terrainCreate` + `terrainDeform`), digs, summons or turns a
  body's side leaves the next casts ANOTHER board: foes stood elsewhere, casts refused (a third of one slot's run), bodies
  standing inside a raised block. Every stage now starts from the first one's board: all `state.board*` keys + the deform /
  mound / timer state, the unit list and every unit's side, then `rebuildTerrain` + `rebuildObjects`. The `soup` count in each
  line (triangles near the action) is the pollution detector: it must stay the same along a page. A jump of about +42,000
  after a deform is NOT pollution: the room's floor pieces are cut again (`_ew_fieldDeformed`), still flat.
  `SOUPDIFF=1` prints which meshes' triangle counts changed against the page's first soup.
- **`TALLDBG=1`** (prints, then stops): what the lens floor reads round the staging spot (ground level, solid ground, tall
  scenery with and without trees), the room pieces whose box covers the spot (size, height span, triangles) and
  `ThreeRenderer.tallFineStats()`. The tool for "the solver finds no pose in this room" (spells-vfx.md "THE REAL TOP").
- **A spell that picks its own victim** (`autoTargetLowestHp`: Blood Frenzy) hurts another body than the one the cast was
  aimed at. The report leaves the aimed-at body out of that cast's hit score (it read "hit seen 33 %" for a frame that showed
  the real victim whole). The flag is read from data.js through load-data.js.
- **A carried body** (the ally Suplex and Fifty Times Its Weight throw): while it is carried, `getUnitWorldPos` puts it far
  outside the picture with both cameras (screen x -8, y -7 in half-frames). Not looked into (is the body drawn in the
  thrower's hands by another object?): read those two casts' "out of frame" with that in mind, on film, before trusting it.
- **A third browser for a debug cast** fits in memory beside two scoring ones only while they are young, and halves their
  speed while it loads. Ten paired debug casts with `FLAGS=EW_SS_DEBUG` = about 8 minutes.
- **The Training Room's "open" spot is not flat**: two squares east of the middle are 2.2 squares lower. A body standing there
  can only be seen from above. Good: that is a real board.
- **A cold cast is not a warm one.** The first cast of a spell loads its effects in real time while the page clock stands
  still, so its numbers can pop a few steps later than on a second cast (Gimme a D-C-U! scored 77 cold, 100 warm). Compare runs
  made the same way; `VIDEO=1` rehearses each cast once first.
- **Reading a bad cast**: `FLAGS=EW_SS_DEBUG LIST=<race:spell>` and read `<TAG>_<spell>_ss.json`: each solve's bodies (id, role,
  x, z, foot, height, radius, in squares), its key (`|id` must, `|+id` a splash body), every pose tried
  `[yaw, pitch, fit depth, drop limit, bodies dropped, depth, why refused]` and the ten cheapest (`top`)
  `[turn, pitch, depth, depth asked, dropped, soft left out, loom, size, cost, cost with its sight lines, hidden]`. A cost
  near 4 with nothing dropped is the 180 degree rule (the other side of the caster -> target line); 5 a body dropped.
  `/tmp`-style one-liners used in the 12-05 thread: the rows of a cast where something changes (`r.t`, phase, solver mode,
  eye, gaze, each body's `in` / `h` / `vis`) read straight off the line's `rows`.
- `ThreeCamera` is a top-level const in the page, not `window.ThreeCamera` (`typeof ThreeCamera !== 'undefined'`).
- `performance.now()` stands still inside a task on the paused clock: time page code from Node (`shotSolverBench`).

  be the first, and `uboStats().stretch` = [stretches sent, whole indexes sent]. A subway fight cuts nothing (`stretch:
  [0, 0]`: a copy fight, see above): the cut runs only in a walked-room fight with something between the camera and a unit.
- **THE PROFILE READER** (12-05, piece 12): `node prof-read.js incl|self|runs|callers <file.cpuprofile> …` (repo root; its
  header has the arguments). `incl` = inclusive ms a frame by function, true under recursion (a render inside a render);
  `self <frames> <fn>` = where the time under one function really is, by file and function; `runs <leaf>` = how long
  single calls of a native function took; `callers` = who calls it. A merged call tree lies under recursion: use `incl`.
- **A NATIVE CALL'S TIME IN THE CLOUD CAN BE WAITING** (12-05): the cloud's city is bound by its software GPU. One run
  showed `writeBuffer` 11.2 ms a frame (single calls of 20 to 90 ms: `prof-read.js runs <file> writeBuffer`) and
  `setPipeline` 3.0; the next run of the same build had 0.25 ms in it. The same build family made 389, 308, 311 and 299
  frames in 30 s. Compare the JS of named functions between runs (`incl`), never a native call's time or the frame count.
  The lens's "Frame JS" line is its last half second: one GC in it and every part reads a third higher.
- **THE CLOUD'S FRAMES COME 100 TO 250 ms APART**: anything throttled by TIME (a 120 ms cache, a timer, React) runs in a
  larger share of its frames than on his machine. Read such a part a second, not a frame.
- **`--idlewait=<s>`** (spell mode): the standing sample starts that long after the match is on (the first seconds hold the
  grass growing in and the first plates). `--only=zzzz --idle=70 --idlewait=14` = a standing fight of 70 s.
- **THE SWEEP IN A MATCH, FORCED**: `--pre=window.EW_MEM_MB=50` (a budget always crossed) makes THE MENU SWEEP drop idle
  files every 20 s; `ThreeRenderer.rebuildStats()` at `--evalend` lists which re-read ran when (`sweep@73.8, soft@73.9`
  the new way; `sweep, hard, grass` with `window.EW_SWEEP_REBUILDS_ALL`, a 539 ms frame).
- **THE WALK'S CENSUS** (12-05): `ThreeRenderer.hq.dev.walkCensus(all, battle)` walks the walk's scene (or, `battle`, the
  fight's) as a pass does and counts who is visited (`all` = as if no list were kept); `wrong` must be 0 and `drawables`,
  `lights`, `recorded` equal both ways. `ThreeRenderer.walkStats()` = lists made, visits left out; `tailStats()` = THE
  FRAME'S TAIL. A sampler from `--pre` (a `setInterval` pushing the census of both scenes into an array, read at
  `--evalend`) follows a fight in a walked room through its two moves (`_fwMove`, the way home).
- **A WALK FRAME AGAINST A FIGHT FRAME** (12-05, piece 13): `--fight=<race> --fight2 --fightsteady=<secs>` profiles
  the same room standing in the walk, in the first fight and in the second, nothing happening, and prints a line each
  (`STEADY walk|fight1|fight2: … frame JS middle / mean / p95`), what the main thread did with the rest of the frame
  (idle, native, collector, long frames), the WebGPU calls a frame (with `--gpucount`) and the lens. `--fightsteps=<file.js>`
  (`module.exports = [{ label, js, nosteady }]`) runs steps in the first fight, each answer printed (`FIGHT STEP`) and
  each measured. `--walksteps=<file.js> --steady=<secs>` is the same in a walk run (`WALK STEP`): an old-way flag
  against the new way IN ONE PAGE, which is the only fair way in the cloud (two runs of one build differ by 10 %, two
  steps of one page by as much: read a step against its neighbours and run the new way first and last).
- **A FIGHT'S FRAME GAP IN THE CLOUD IS THE HUD** (12-05): the software compositor takes 100 ms a frame for the fight
  HUD's top strip (hud.js `Scoreboard`), so a fight's frames come 256 ms apart with 51 ms of JS. His own fights hold
  16 ms. For a fight in the cloud read the frame's JS, never the gap or the frame count.
- **THE LENS' REPLAY LINES HOLD THE SHADOWS** (12-05): "replay: the refreshes / a group, all of it" times the first
  refresh of the pass, and three draws the lamp's and the sun's shadow maps from inside it: read the lamp and the sun
  off their own lines ("lamp shadow: …", "sun shadow: …") and take them from the replay line.
- **THE TORCH'S OWN READOUT** (12-05): `ThreeRenderer.hq.dev.heroShadow()`: `why` (held / off the camera / a mover in
  reach / the wind in reach / a body moved …), `mover` = the first FREE mover with its looks, `moverWind`, `free`,
  `wind`, `sides`, `six` (THE SIX SIDES, ONE WALK: walks, replays, pieces, `refused` must stay 0), `drifter` = the first
  body or rigid piece that moved, `smallOne` = the first small body (a rabbit), `hops`. A torch that draws on every
  frame with no person near it is a bug: `mover` or `drifter` names the piece. The paces (the wind, the slow pieces:
  100 ms) are always due in the cloud, whose frames come 140 ms apart: `window.EW_HERO_PACE_MS = 1000` gives the cloud
  his 60 FPS' one frame in six. Rooms with a torch that draw in the cloud in
  two minutes: the Ritual Room (`ritual`, a brazier). `window.EW_HERO_SHADOW_EVERY_FRAME = true` makes every frame
  draw all six sides (through the one walk): the way to a picture of the new way against `EW_HERO_SIX_WALKS`.

## THE INDOOR FIGHT PROBE (2026-12-05) — playtest_handover.js
`node playtest_handover.js site_prebuilt_downtown_streets --at=-299,-217 --ground --fight=15000 --stop --wait=900000 --race=ghoul '--onlyglb=UAL|MAL|ghoul|mpfb|ewm|ewb|ew_face|creator|human|anomaly|face|hair|cloth|shoe|eye'`
(+ `EW_PROBE_EVAL=<file>` for a readout). New flags: `--ground` (the walker stands on the ground at --at, not at level 0: the city is 10-25 m up),
`--stop` (end after the fight's picture), `--onlyglb=<regex>` (the whole city with every model crashes the cloud browser), `--face=<deg>`. A room
mesh in a walked-room fight is under `ThreeRenderer.hq.dev.fwHolder()`, not the battle scene. Shops' insides: find-doors.js JSON `openRows`.
About 4 minutes a run once shots/.cdn-cache is warm. A 503 / "page never ready" = stale checkout: merge main.

## THE WEBGPU RECIPE (2026-12-05) — real WebGPU pictures in the cloud, Chromium AND Firefox
mondo plays Firefox / Mac / WebGPU. Until 12-05 a cloud WebGPU picture was black (headless) or mostly black in fights (headful
xvfb), and skinned units drew only with a slowed clock. The cause was the CANVAS HAND-OFF, not WebGPU: the old flags ran Chromium's
compositor on ANGLE-over-SwiftShader-GL while Dawn drew on SwiftShader-Vulkan, so the WebGPU canvas never reached the screen
(a plain test page: triangle drawn, page white). Two recipes now draw everything (board, skinned units, VFX, damage numbers, the 3D
main menu), both through `probe-fast.js`, no game change:
- **Chromium, headless:** `EW_PROBE_GL=webgpu node <probe>` with `?ew_gpu=webgpu` on the URL. Flags (probe-fast.js): `--enable-unsafe-webgpu
  --enable-features=Vulkan --use-angle=vulkan --use-vulkan=swiftshader --use-webgpu-adapter=swiftshader`. `--use-angle=vulkan` is
  THE fix (compositor and Dawn on the same Vulkan). Adapter = google / swiftshader, maxVertexBuffers 8. No xvfb, no slowed clock,
  no EW_PROBE_HEADFUL needed (the old headful lines below still work).
- **Firefox (mondo's browser), on a virtual screen:** `EW_PROBE_GL=firefox node <probe>` (probe-fast swaps the harness's chromium for
  Playwright's Firefox 159, starts its own Xvfb, prefs `dom.webgpu.enabled`, `gfx.webgpu.ignore-blocklist`, `gfx.webgpu.force-enabled`).
  WebGPU runs on Mesa's lavapipe (software Vulkan): adapter maxVertexBuffers 16 / featureLevel core, like a real GPU. Headless
  Firefox refuses WebGPU ("disabled by blocklist"), so it is always headful. One-time set-up per container, done by probe-fast
  itself when missing (~30 s): `apt-get update && apt-get install -y mesa-vulkan-drivers` + `npx playwright install firefox` run
  IN THE REPO (the repo's playwright 1.65 wants firefox-1572; the global 1.63 wants another build). Faster than Chromium here:
  the fight was up ~1 min sooner and the CPU side ran live (AI turns, blood, numbers) in the same seconds.
- Proof 12-05 (project files `webgpu-cloud/`): Training Room VS CPU fight, 21 skinned bodies drawn, Bigfoot / Catgirl / Sedan /
  Door Agent / Goatman visible, a spell's hit + blood + damage number on Firefox; the 3D main menu (door, sedan, Antarctica sky)
  on both. The menu canvas fades in: shoot it 30 s+ after `enterGameFromTitle` (at 10 s it is still opacity 0 = black).
- The probe: `playtest_webgpu.js` (title, 3D menu, fight, one in-range spell, shots + skinned count).
- Both are software GPUs: frame times are not mondo's (his Mac is many times faster); read pictures and counts, not fps.
- Firefox quirks seen: the mp3 music does not decode under Xvfb (no audio sink; harmless). The adapter info is empty on both.

## THE METER PROBE (2026-12-15) — playtest_meter.js
The check of THE FRAME METER (docs/notes/rendering-loading-perf.md "THE FRAME METER"; the master plan's job 01). Three modes:
- `node playtest_meter.js --clock`: no browser. The meter's own code (cut out of three-renderer.js between `/*EW-FM-BEGIN*/` and
  `/*EW-FM-END*/`) on a mock clock behind a copy of the battle's cap gate: 10 s at 60 / 120 Hz x cap 30 / 60 / off, a whole-ms clock,
  a 3.5 s freeze, the same pause hidden, the walk's card hold. Exit 1 when a count is off. Job 02 (the limiter) changes the gate
  copy in this file with the real one and must turn "late 100" on the whole-ms line into 0.
- `node playtest_meter.js [--secs=10] [--caps=0,60,30]` (needs `npm start`): a VS CPU match standing still; for each cap, F3 closed
  then open, the meter's callbacks / pictures beside a count the probe keeps itself (its own rAF chain + the main draw wrapped), the
  counter's text, F3's lines, the beacon's line, then a 3.5 s busy loop and a 3.5 s faked hidden tab. Picture `shots/meter/f3.png`.
- `node playtest_meter.js --walk[=<room>]`: a walked room's load (held callbacks), then the cap saved at 30 and off.
The cloud draws 4-5 pictures a second (llvmpipe), so the cap skips little there: the COUNTS agreeing is the check, never the rate.

## THE NEAR SHEETS' PROBE (2026-12-16) — playtest_near.js
- `EW_PROBE_GL=webgpu node playtest_near.js [room] --out=shots/near` (needs `npm start`): a big room drawn on WebGPU, four spots
  (arrival, a prop chunk from far, the same from near, inside a building), a picture each + `ThreeRenderer.vram()` and
  `nearSheets()`; writes `spots.json`. Then the old way IN A PAGE OF ITS OWN: add `--off --spots=shots/near/spots.json`
  (`?ew_near=0`; switching in one page sends 400 sheets whole at once and the cloud page dies).
- About 11 minutes a run in the cloud. NEVER edit a game .js while a probe page is open: the page re-reads its scripts and
  covers itself with CODE MISMATCH (the numbers stay true, the pictures are lost).
- A DOOR HQ -> city session (`playtest_perf.js central_egress --nodraw --eval="window._hqEnter({from:'walk',room:'site_prebuilt_downtown_streets'})" --settle=420000`,
  `EW_LIVE_LOG=1` for a timeline printed by a `setInterval` in the eval) dies about 300 s in: the page's own JS heap passes 5 GB.

## THE NUMBERS PROBE (2026-12-27) — playtest_numbers.js
`TAG=x SCENES=old:hybrid,hybrid,roots,file node playtest_numbers.js`: the floating numbers' worst cases in a real fight, photographed at their thickest and measured
(sizes, overlaps, how much of a body is covered). `SCENES=nexus SWEEP=1` = the Nexus counter over the acting unit from the lenses that covered it, old and new
(about 4 minutes); `CAMS='[{"zoom":1,"tilt":62,"yaw":225}]'` = your own lenses. Wait on drawn frames, not on time: with fixed naps the page had not drawn and the readings were stale.
THE LIBRARIES FROM NPM (probe-fast.js, every probe): cdn.jsdelivr.net now and then answers a headless browser with a bot challenge (403, shown as a CORS error;
then "MeshLine requires three.js" / "Cannot access 'ThreeRenderer' before initialization"). The launcher serves the same packages from the npm registry
(kept in `node_modules/.ew-cdn/`).
