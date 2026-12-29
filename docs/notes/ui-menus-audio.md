# Notes: ui-menus-audio

Moved verbatim from CLAUDE.md on 2026-09-24 (sections in original order). Main menu, terminal, forge, HUD, nameplates, pause menu, music.
Append new notes for this system at the end of this file.

## THE CROSSING (opening cinematic) — added 2026-09-06
The match intro (battle.js `playOpeningCinematic` + three-renderer.js
`introCineStart/_introBuildDoor/_introUpdateDoors`) no longer marches teams up
a staircase (the MAP SETTINGS aprons buried it). Each team files through a
freestanding D.O.O.R. threshold standing on the setting's apron outside its
spawn lane (past the moat): the leaf is the map's own `DOOR_HQ.thresholds`
catalogue door (data.js; `_delta` stripped from the mode id, else the `near`
key, else `leaf_closet_alt`), buzzed open / stamped shut with the DOOR sound
kit, dissolved at the cross-map push. Units are hidden "on the other side"
until their turn (walk-tween `_holdHidden`). The near kit publishes the apron
facts in `_nrLastKit` (apron top, level `B`, moat gap) — a board with no
setting gets a floating landing instead. Loading screen pre-warms the leaf
(`introCineWarm`). Lone doors also float in every far roster (`_hzLoneDoor`,
monument key `door`). Kill-switch unchanged: `window.EW_DISABLE_INTRO_CINE`.
Camera framing for beats 1–2 is anchored on `info[p].doorOut`/`zB` (battle.js
`doorLift`) — tune those two numbers before touching the renderer.

## THE MAIN MENU SCENE (the lone door in the open) — added 2026-09-08
The main menu's black void is a PLACE: three-renderer.js `ThreeRenderer.menu`
(`_menuEnter/_menuLeave/_menuBuild`, right after `_hqApi`) is a self-contained
scene on the SHARED renderer — same contract as the HQ — re-parented into
`#menuStage` (index.html, first child of `#mainMenuPage`) by map.js
`_menuSceneEnter` (called from `_showTitlePage` for `mainMenuPage`; every
other page calls `_menuSceneLeave`). ONE crossing door stands ~65% across
the frame (right of the text column) in the middle of a desert or out on
the Antarctic ice, the Sedan (the honda civic's static car GLB) is parked
off to the side with its headlights on the door, the site's own sky + far
roster (`_hqBuildSky(room, Hx)` / `_hqTickSky(now, Hx)` now take a target
record) hang round it, the page's CSS motes drift over it, and a scrim
(`.void-menu.menu-3d .menu-stage::after`, styles-base.css) keeps the left
column readable. The door IS the match door: `_introBuildDoor` (the
crossing's threshold builder — frame, seal, case line, catalogue leaf —
the leaf is a PLAIN door, `leaf_hollow_core`, per the user) on a flat kit
at y=0; `_MENU_BIOMES` (renderer) holds every framing number (camAt /
lookAt / doorAt / doorYaw / sedanAt / sedanYaw / cineDist / cineSide /
cineLookOff in METRES, the leaf key, the floor terrain key, the far
roster, `lightMul`) — tune those, not the code. **The camera looks down
+Z, so SCREEN-RIGHT IS WORLD −X** (the door stands at x = −2.6 to land
right of frame — the first cut mirrored it). The door stands SHUT on a
fresh arrival from the title (`enterGameFromTitle` → `menu.reset()`);
ENTER on the menu (ui.js keydown → map.js `_menuSceneEnterKey`) plays
THE ENTER BEAT — `menu.playEnter()`: the camera pushes to cineDist m in
front of the door (`_MENU_CINE` keyframes: push 1.7 s, the buzz + swing
at 0.8 s, hold 1.1 s, pull 1.9 s), the leaf swings open with the light
behind it, then the pull back out with the door left open; ENTER again
shuts it (the stamp). The "⏎ ENTER · THE DOOR" hint (`#menuEnterHint`)
shows while it stands shut (`onState` callback). Screenshot it with
`NODE_USE_ENV_PROXY=1 node playtest_menu.js desert|antarctica [tag]`
(repo tooling; `EW_MENU_CINE_SCALE` stretches the beat so a ~1 fps
software-GL run can photograph it — see PLAYTEST_NOTES "THE MAIN MENU
SCENE"). Built once per session and kept across visits;
`menu.dispose()` drops it (the Settings biome button rebuilds). Off = the
classic void: `?nomenu3d`, localStorage `ew_menu3d='off'` (Settings → Main
Menu Scene), `window.EW_NO_MENU_SCENE`; `EW_MENU_BIOME` / `?menubiome=` /
localStorage `ew_menu_biome` pick desert / antarctica (else a coin toss per
load); `EW_MENU_NO_POST` = bare render. Entering parks a post-match battle
renderer (same guard as `_hqEnter`) and refuses over a live battle or the
building (map.js leaves a suspended HQ first). Fixed on the way: a HOT
crossing leaf (introCineWarm) landed synchronously before its group was
parented, so `_introBuildDoor`'s fit ran on `g.parent` = null and bailed —
the guard is now `rec.dead` (set by `_introDropDoors`). doorhq.test.js
source-scans the signatures.
NO DAIS (2026-10-18, mondo): the round platform `_introBuildDoor` stood under every crossing door (menu + match
intro) is removed; the frame and sill stand straight on the floor below (menu sand/ice, the apron, the room's ground;
on a void board with no floor the door now hangs in the void like the far roster's lone doors).

THE MENU LIGHT + THE HEADLIGHTS + THE SMOOTH WALK (2026-11-29, mondo on his Mac: "The main menu looks really dark ... the car
headlights are not placed properly (they are off to the side), and there is the light by the door that only turns on after i press
continue. Also the going into the door the fps kinda drops"): (1) `_MENU_BIOMES` hemi/sun raised (desert 0.42/0.5 -> 0.95/0.95,
antarctica 0.42/0.3 -> 0.9/0.6, lighter hemisphere ground colours). (2) `_menuBuildSedan` places the lamps, halos, tail lights and the
beam on the NOSE the def's `yawOffset` names (raw -X for the old Meshy export, raw +Z for the Sedan Bot car since 11-27); they were
still placed for the old -X nose, so they stood off the new car's flank. (3) The door lamp burns at `MENU_DOOR_LAMP` (1.0) while the
door is shut (was 0.16); the open doorway adds 1.0 + the buzz flash. (4) map.js `_goToPlayHub`: the arrival warm no longer runs under
the walk. While the beat plays, `_hqWarmArrival({ diskOnly: true })` only fetches the saved room's files onto the disk store; the full
warm (model parse, textures, the survey of every room) runs at the beat's end. Measured in the cloud browser: the main thread was blocked
240-300 ms during the 2 s walk (hitches to 100 ms), now 0-19 ms. `playtest_menu.js` no longer needs React in node_modules.
THE HEADLIGHTS, PASS 2 (same day, mondo: "one of the headlights is still a little off"): the car's width counts the wing mirrors, so
0.36 of it put the glows ~0.2 m outside the lamps; now 0.27 (lamps) / 0.29 (tail lights), measured by projecting each glow onto a
straight-on view of the Sedan Bot. The halo sits at the lamp's own depth (it was 0.2 m ahead, which slid it past the car's corner in
the angled menu view) and is smaller (0.9 m). The left lamp looks dimmer in a close view only because the menu's text scrim covers it.
THE MENU'S DUSK (same day, mondo on his Mac: "The main menu screen is now too bright but the background and the sky is too dark"): measured in
the cloud on both renderers (they agree here; his Mac draws brighter still). Three causes: (a) the post grade pushes the lit sand hot, and the
door lamp's pool on it was the brightest thing in the frame; (b) the menu wears THE ONE AIR at full strength, so the fog colour (his Haunted
Green with Map Looks off) stood as a dark wall over the horizon line and over the feet of the far ranges; (c) the sky was `night: 0.62` with
no dusk. The fix, all in `_MENU_BIOMES` (three-renderer.js): the GROUND'S OWN COLOUR is 30 % down (`floorColor` / `duneColor` / `iceColor` /
`snowColor`: a colour multiply, no sheet touched), NOT the lights, so the door, the car and THE VISTAS keep their light; `lamp: 0.75` (the
door lamp shut; steady; `MENU_DOOR_LAMP` is the fallback); `air: 0.32` = the menu's share of the game's air (`M.airKeep`, read by
`_hqFogHold` -> `_ewAirHold` `keep`: fog on, his colour, his sliders still reach it, only thinner because the menu looks out over 2 km);
`night` 0.34 desert / 0.45 ice and `dusk: { amt, sun }` = a STILL clock record (`M.clock`: `sunCur`, `moonCur`, `duskCur`) so the dome draws
its warm dusk band from a low sun behind the camera. Nothing moves or breathes. Sand luminance in the proof box 91 -> 66, lamp pool 163 -> 115,
high sky 47 -> 55 (desert, cloud). If he still finds it bright on the Mac: lower the ground colours again first, then `lamp`; never the
hemi/sun (the ranges go dark with them). Probe: `playtest_menu.js` took `EW_MENU_GPU=webgpu` (real WebGPU pictures: `EW_PROBE_GL=webgpu
EW_PROBE_HEADFUL=1 xvfb-run -a node playtest_menu.js desert`, ~5 min, the models do not land in time but the light is true),
`EW_MENU_VARIANTS=<file.js>` (rows `{ name, js, settle }` run in one load, a picture each: live tuning through `ThreeRenderer.menu.dev.rec()`)
and `EW_MENU_NO_BEAT=1`. Pictures: `/mnt/project-files/menu-dusk-20261129/`.
THE STEADY LAMP (same day, mondo: "the main light you added keeps moving/growing and shrinking ... take it out"): the door lamp's
breathing (0.85-1.0 on a sine) is gone; it holds MENU_DOOR_LAMP and only rises with the door's open amount and the buzz flash.
NO LIGHT BREATHES ON A TIMER, ANYWHERE (same day, mondo: "why would you make the light breath on a timer???? take that out
everywhere"): every real light whose intensity rode a sine now holds its value: the menu door lamp, the menu Sedan's headlights + beam
(the "alternator" flicker) and the menu's glow accents (fxPulse); three-renderer.js torch lights (the dungeon sconce pool + each
torch), the aura light + its glow, the key pickup's hover light + halo; three-post.js ward lights (+ their glow), street lamp lights,
lava lights, unit lights. Fades that END (a light easing in or out once) stay. Flame meshes still move; only their light is steady.
Rule for new work: never drive a light's intensity (or its glow) from the clock.

## THE TERMINAL (the match-select screen is a console's CRT) — added 2026-09-08
Match-select is DIEGETIC: match-select.js renders a full-frame CRT monitor
(`.ms-crt` bezel → glass → screen, scanlines, the phosphor's warm black;
CSS in styles-base.css "THE TERMINAL" block, `.ms-tty-*` = the terminal
typography) in two homes and two VARIANTS. Homes: `#hqTerminal` inside
`#hqPage` (map.js `_hqOpenTerminal(spec)` — the building waits underneath,
paused via `_hqSuspend`; three-renderer.js `hq.focusScreen({ counterId })`
pushes the camera onto the desk's `crt_terminal` prop (found by catalogue
key in `_hq.props`, +Z-front, `hq.unfocus(ms)` pulls it back; the avatar
hides under the push) and the overlay powers on 430 ms in (`.on` =
`msCrtOn`, `crtOn` SFX); `#modePage` = the classic route (`?nohq`,
VS CPU from the play hub) — the same monitor on black, `frame: 'page'`.
Variants (`_mountReactMatchSelect({ host, variant, frame, pre })`): **SITE**
(`pre.locked`) = the site is the room you stand in — site file, then BOARD
(Δ 8×8 ↔ the full site, `pickBoard`), GAME MODE (Clash excluded — it is
pinned to its own stage; Gauntlet on full boards only), TEAM, ROUNDS, CPU
TEMPO, FILE THE CROSSING; **FULL** = MODE · every SITE (cards, filters,
optional `pre.presets` chips) · CONFIG. Who opens what (map.js
`_hqInteractTarget` → `_hqConsoleTerminal`): a walkable site's CROSSING
console → SITE for `room.site` (sealed / gated sites keep their panel);
the Training Room's RANGE console → FULL with ORIENTATION / PRACTICE
presets (`_hqRangeTerminal`; the facility boards have NO Δ cut — launchId
is the site); DISPATCH's panel → "THE DESK'S SCREEN" (`data-terminal`,
`_hqDeskTerminal`) → FULL, bare pre; a bay threshold's CROSS / DEEP /
RESPOND (`_hqLaunchMission`) → SITE over the paused ring, no push. The
launch contract is unchanged: `_msSelected*` mirrored during render,
`window._hqPreselect` (+ `locked`, `presets`) read by `_msConfirm`, the
CPU pool pinned only while the filed map is the pre-selected site. FILE →
`_msConfirm` → `_hqTerminalClose({ launch: true })` drops the overlay and
`_hqLeave`s (the match owns the canvas next; the return spot is the
console — `doorId` → `_hqLastDoor`). STEP AWAY / ESC → `_hqTerminalClose()`
→ power-down (`.off`, `vhsEject`), `unfocus(560)`, `_hqResume`. `_msBack`
/ `_msConfirm` / the walker's `onEscape` check `_hqTerm` first; `_hqLeave`
and `_hqEnter` drop a screen left up. **THE DEAD-CURSOR FIX that came with
it**: `requestPointerLock` is async — closing a panel un-paused the walk,
which re-requested the lock, and the grab landed AFTER `_hqLeave` on the
match-select page. Now `_hqUnbindInput` exits the lock unconditionally and
stamps `_hqLockStaleAt`; a document `pointerlockchange` listener
(`_hqOnLockChange`) releases any lock that lands while the walk is PAUSED
or within 2.5 s of a leave; panels on the way to a launch close with
`_hqClosePanel({ keepPaused: true })`. `npm test` (doorhq.test.js "the
terminal") source-scans all of it. Fallback: no host / no React → the old
panel + the page.

## THE FORGE TERMINAL (party builder redesign) — Stage 1 SHIPPED 2026-09-09
`PARTY_BUILDER_PLAN.md` is the staged plan for rebuilding party-builder.js
around the seven reference images in `party_builder_references/` (view
them with the Read tool): ONE CRT monitor (the match-select `.ms-crt`
chrome), four tabs (ROSTER = the champ-select wall · TECHNIQUES = the
three-pillar circuit + the technique panel · GEAR · DOSSIER), the party as a
ROW of circular portraits along the bottom, stats as pills, passives as
sticky notes ON THE BEZEL, and the hero playing its real cast animation +
VFX on the stage when a spell is hovered / equipped. Read the plan's §2
(anatomy: mount points, `EWCharViewer`, the cast chain, the VFX binding —
`ThreeVFX.init` is single-scene and online.js RELAYS `VFX3D.fire`, so a
preview must route around it), §3 (the rounding rule and the other design
rules), §5 (the six stages, in order), §6 (decisions the user still owns)
before touching the builder; append to its §9 build log every session.
**Stage 1 shipped (2026-09-09)**: party-builder.js renders the monitor —
root `.ms-crt.ms-crt-page.ms-crt-forge.pb-tarot` → bezel → glass →
`.ms-tty.pb-tty` (head · `.pb-tabbar` · `.pb-body[data-tab]` · `.pb-party`
· `.pb-foot`); `PB_TABS` (`window.PB_TABS`, `window._pbSetTab(id)`), React
state `pbTab`, ROSTER first, `pickRace` flips to TECHNIQUES; Q / E, [ / ],
1–4, ← →, ESC (closes a window, else BACK). The STAGE (`.pb-stage`, one
keyed element) never remounts across tabs — `EWCharViewer` is a singleton.
Windows (`PbWindow`, module-level — a per-render component remounts on
every keystroke) replace the modals; the standalone locker is `.pb-locker`.
CSS = styles-base.css "THE FORGE TERMINAL" block (`#builderOverlay` is
positioned there because the CRT root is absolute). `npm test` runs
`party-builder.test.js` (source scans: tabs, root, row, one stage, the
lock-flow names, the mechanic names). Every mechanic kept its function name
(plan rule 3.5) — re-skin, never re-implement.
**Stage 2 shipped (2026-09-09)**: TECHNIQUES is THE CIRCUIT —
`SpellTreePanel` (same name, same `TREE_NODE_POS`, same rules) draws
round-capped `<path>` connectors, 50 px chips (capstones 58 px in a
`.pb-node-crown` ring), pillar-head PILLS in their own strip
(`.pb-circuit` = heads · board · pips), a gold halo on `techSel`; the
TECHNIQUE PANEL (`TechniquePanel`, `.pb-technique`, fed by
`pbTechInfo`) follows `techHover || techSel` and its verb (`techVerb`)
does what the chip click does. Keys on TECHNIQUES: arrows walk the
circuit (`treeStepKey`; SHIFT+← → = the party row), ENTER = verb,
BACKSPACE = unequip, SPACE = replay. THE MOVE PREVIEW: three-renderer.js
`_castChainFor(kind)` / `_attackChainFor(kind)` are the ONE chain table
(the board's cast + attack sites call them — never inline a chain
again); `EWCharViewer` keeps the whole library bake and exposes
`play(slotOrChain, { full, name })`, `playSpell(spell, { attack, full })`
(`classifySpellAnimKind` → the chain; a basic attack → the def's
`basicAttackKind`), `stopPreview`, `isPlaying`, `hasClips`, `onState(fn)`.
The builder's `pbPreview(sp, { hover })` fires it (hover / keyboard =
180 ms debounce, idle only; click / equip = immediately) and the stage
wears `.pb-stage-pill` (`MOVE PREVIEW · name`, `NO PREVIEW · SPRITE
VESSEL`, `PREVIEW OFF`). Kill-switches: `state.animationsDisabled`,
`window.EW_NO_PB_PREVIEW`. The party row is sized by
`.pb-party { --pb-portrait }` (96 / 76 / 64 px by breakpoint).
**Stage 3 shipped (2026-09-09)**: the spell LIGHTS UP the stage — a click /
equip / ENTER / ▶ on a technique runs `EWCharViewer.previewSpell` (hover
stays animation-only, C-10): the viewer borrows the battle's VFX layer
through `ThreeVFX.attach(v.vfxGroup)` (the pools re-parented; a stage
opened before the first match initialises them and the board's
`init(scene)` ADOPTS them; `detach()` clears and sends them home) and
`VFX3D.stage.enter/exit/fire` (three-vfx-effects.js `_VS`: the stage cfg,
flat ground, `_suppressed` ignores the phase, `_post` → a shim,
`_shake` / `_LT()` / `_geom3D` route every board shake / lightning /
geometry read — **never add a bare `window.shakeBoard(` /
`ThreeLightning.` / `_spell3DGeometry[` to that file again**;
`stage.fire` is the INTERNAL fire, never the online-wrapped one). The beat:
turn to +X, windup, the clip, burst + the mapped intents at 45 % ((2,0) =
two tiles to screen-right, aura at the hero), finish. The monitor reacts
through `onStageFx` → `data-grade` (the type's ENTROPY STRIKE colour),
`.pb-crt-roll-on`, `.pb-crt-jolt`. Kill-switches: `EW_NO_PB_VFX` (Stage
2's animation-only preview), `EW_PB_VFX_NO_GEOM`, `EW_NO_PB_PREVIEW`.
**Stage 4 shipped (2026-09-09, rev 5)**: ROSTER is THE WALL — `.pb-rtile`
tiles (portrait full-bleed else the sprite, faction ring, type dots, ★, 🔒),
round filters (`.pb-type-disc` ×6 `PB_TYPE_GLYPH`, `.pb-faction-ring` ×3,
search pill, SORT / JOB pills → `PbWindow` menus — no native `<select>` on
the wall), hover → the stage shows that vessel (`rosterHoverIn`, 220 ms;
`stageRace` etc. feed `HeroViewer3D`). Same rev: the row's OVAL portraits
fixed (the legacy `.pb-party-slot` height clamp at styles-base.css ~3467 is
overridden in the forge block — never delete that override), the VFX plays
on HOVER too (C-10 overruled by the user), and THE MOVE + THE FRAME
(three-renderer.js `_cvMovePlan` / `_cvMoveTo` / `v.frameTo`): a charge
RUNS to the tile beside its dummy at (3,0) and strikes on arrival, a dash
slides its line, a teleport blinks, a melee swing lunges, and `_cvFrame`
pulls the camera out to hold the whole beat (`VFX3D.stage.caster(x, y)`
moves the effects' caster anchor with the hero). Two instance bugs fixed:
`PartyBuilder(props)` reads `props.standalone` (the module flag was shared
by the sleeping pre-match instance) and the key handler acts only for the
instance on screen; match-select.js's ENTER / ESC listener returns while
its host is off screen. Screenshot the forge with `NODE_USE_ENV_PROXY=1
node playtest_builder.js [tag]` (repo tooling; standalone route; GLBs do
not load in the sandbox — DOM / CSS only).
**Stage 5 shipped (2026-09-09, rev 6)**: THE STICKY NOTES — `pbUnitNotes`
builds a pseudo-unit and reads data.js `getUnitPassives` (so `flying`
resolves through map.js `canFly`, jetpack included; never the race table),
the non-passive `RACE_TRAITS` rows become one TERRAIN note, `PbNotes`
renders them ON THE BEZEL in a widened right margin (`--pb-notes-w`,
132 px; closes under 1180 px → the same text inline as `.pb-traits-inline`),
paper per faction, `Caveat` handwriting (index.html Google-Fonts link),
`PASSIVE_DEFS[id].note` = user marginalia (C-7), a click opens THE NOTES
window. STAT PILLS: `StatBar` / `VitalBar` keep their names (+ `statKey`),
`PB_STAT_LOOK` is paint only, `.pb-grade-ring` is the grade, the MOVE /
RANGE diamonds sit in `.pb-foot-badge`. AFFINITIES: `pbAffinities` reads
`TYPE_CHART` **strongVs / weakVs** exactly like state.js
`getTypeDamageMultiplier` (WEAK ×1.30 red ring · RESIST ×0.75 green ring;
the `resists` field is documentation). GEAR: `.pb-sub-pill`, the ZODIAC
wheel (`.pb-zodiac-chip` ×12 → `handleZodiacChange`; `PB_ZODIAC_ELEMENT`
mirrors battle.js Star Crossed's `_zElementOf` — the test diffs them; there
is NO `ZODIAC_NATURES` table, the wheel states the engine's +10 % move &
armor rule). No native `<select>` survives in party-builder.js (C-9 —
tested). Next: Stage 6 (the desk in the building, sounds, `EW_NO_PB_CRT`).
**THE RELAYOUT (2026-09-09, rev 7)**: the glass IS the screen — the
notes are ON THE GLASS (`PbNotes` inside `.pb-stage-view`, top-right of
the hero's band; no bezel margin), the STAGE spans the whole body on
TECHNIQUES / GEAR / DOSSIER (`grid-column: 1 / -1`) with the circuit and
the stats floating TRANSPARENT over it (scrims via `::before`); the hero
stands in the free band: `PB_STAGE_CX` (0.575 = `--pb-tech-w` 36% +
half the rest, party-builder.test.js ties them) → `HeroViewer3D
{ focus }` → `EWCharViewer.setFocus(cx)` (three-renderer.js `v.focusX`,
`_cvFrame` slides camera + look; a wide beat frame eases it home). The
future ground + sky belong in the viewer (it already fills the body).
The circuit is THREE LANES (`.pb-lanes` → `.pb-lane` → `.pb-tn` node
rows: disc + name + `pbNodeMeta` line; CSS `.pb-link` segments onto a
`.pb-bus` with the root hub) — `SpellTreePanel`, `TREE_NODE_POS`,
`treeStepKey` and every legality rule unchanged. ONE head row (tabs
inside `.pb-head`) and ONE bottom bar (`.pb-party-left` BACK + summary ·
portraits · `.pb-party-right.pb-foot` tools + CONFIRM + the lock ladder
verbatim). Cut: the officer chip, the prompt line, the ◂ ▸ caps, the
counter, the stage title, the hover-hint sub-head, the tab hint.
`node playtest_builder.js [tag]` honours `PW_W` / `PW_H`.
**rev 8 (same day)**: the body grid has TWO rows — the sheet, then the
bottom bar; on TECHNIQUES `data-panel="1"` puts `TechniquePanel` in its
own `.pb-zone-panel` cell under the lanes, beside the party bar (which is
a body cell, `grid-area: party`; the stage spans both rows). Portraits
84 px, closer; the bar's summary is gone (identity = STATS column).

## THE SPELL TREE UX PASS — the fork, the cascade, 7 slots (2026-09-13, local delivery)
`SPELL_SLOT_MAX` is **7** (data.js; was 6 — one capstone per unit still
holds, 4 + 4 > 7). On the forge's TECHNIQUES circuit (party-builder.js
`SpellTreePanel`): a TWIN node is **THE FORK** — both alternates stand on
the tier as `.pb-tn-opt` option discs (the chain through the left one, an
⇄ bridge to the right), each with its own state from `treeAltState(tree,
sealed, equipped, key, altId)` (`equipped` / **`swap`** = the node wears
the other option, one click trades in place / reachable / far / blocked /
sealed), its own hover + select (`techHoverAlt` / `techSelAlt`;
`pbTechInfo(…, altId)` → `alt` / `otherAlt` / `drop` / `dropCount`) and
its own click (`treeAltClick` → `twinPickSpell(twinKey, spellId)`). The
twin picker window is gone (the Freelancer socket window stays). A fork's
wrapper wears `st-<state>`, never `is-<state>`. **THE CASCADE**: an
unequip always lands — `treeDropIds(tree, equipped, id)` (data.js
`treeReachableKeys` without the id) = the node + everything that hung off
it, dropped together (`treeLegalSubset` is the safety net); hovering an
equipped node paints `.will-drop` + `.pb-link.cut` and the pips forecast
`−N`; hovering a reachable node lights the gold path and the pips forecast
`+N` (`.pend` / `.over`). Every refused click explains itself through
`flashTreeNote` → `.pb-tree-note` (1.6 s). TAB on a selected fork = the
other option. `npm test` runs `spell-tree-ux.test.js`. PARTY_BUILDER_PLAN
§9 has the entry.

## RING VITALS + NAMEPLATE STYLES (Video settings) — added 2026-09-11
An alternative to the HP/MP bars on the nameplate: the two meters are drawn
ON the team reticle at the unit's feet. three-renderer.js `_plateLook`
(`rings`, `style`; localStorage `ew_ringVitals` / `ew_plateStyle`; API
`ThreeRenderer.setRingVitals / isRingVitalsOn / setPlateStyle /
getPlateStyle`, applied LIVE — no rebuild). The reticle shader
(`_reticleFragmentShader`) has a `uMeters` branch: HP is the outer meter on
the ring's own radius (0.42), MP the inner one (0.335), both filled
CLOCKWISE FROM THE SCREEN'S 12 O'CLOCK over a dark track — `uMeterRot` =
camera azimuth + π − facing yaw, fed per frame by `_updateRingVitals` from
`_updateUnitFacing` (bat swarms included); fills ease toward the unit's live
hp/mp/shield (`_seedRingVitals` at build so a rebuild never re-drains).
Colours: ally HP green / enemy HP red / MP blue (`RING_HP_ALLY_COLOR`,
`RING_HP_ENEMY_COLOR`, `RING_MP_COLOR` = the bar gradients); the facing
chevron keeps the team colour, the gap + ticks + accent arc are off in
meter mode. `_updateDmgPreviewPlates` also drives `uPrev` / `uPrevHeal`
(the confirm-step forecast blinks on the ring). Unit entries expose
`entry.reticle` (`_reticleOfUnit(uid)`). Plate STYLES: `'bars'` (classic),
`'compact'` (`.tp-compact`, no bars, type chips in a row), `'side'`
(`.tp-side`: a white leader line `.tp-side-line` + the name beside the
ring at foot level, HP/MP numbers under it — the CSS2D anchor drops to
`po._footY`, `_writePlateTransform` pushes it right by
`SIDE_PLATE_OFFSET_TILES` × the projected tile width; the far-zoom card
always wins and returns to the head anchor). Real AND decoy plates wear the
style (`_plateStyleClass`, `_anchorPlateForStyle`, `_applyPlateStyleLive`).
Settings: map.js `window._buildVitalsLookHTML(refreshJs)` (Vitals: Bars on
plate / Rings at feet · Nameplate: Classic / No bars / Side line) rendered
in the pause menu (ui.js, under Nametags) and the main-menu Settings
Display group. Viewer-local cosmetics — nothing relayed (both online seats
read their own synced hp/mp). `npm test` runs `ring-vitals.test.js`.

## THE ROUNDED HUD + THE PARTY DOCK — added 2026-09-12
**THE ROUNDING PASS** (hud.js `_injectHudHideStyles`, the block "THE
ROUNDING PASS" at the END of the injected stylesheet): nothing on the
battle HUD keeps a hard 90° corner any more — plates wear soft radii + a
bevelled rim, command rows are asymmetric BLADES (`.hrlg-body` 7px left /
15px right, the left spine still carries the function colour), chips are
pills, bars are capsules, the scoreboard plate (`.ew-score-plate`) and the
match-meta pill (`.ew-meta-plate`) are classes now (their inline
background/border stay in the JS), `ClipPanel` is a rounded plate
(`corner` = the radius), `UnitSprite` frames / turn chips / FrameCorners
round inline. The overrides live AFTER the rules they soften — restyle
there, never by re-editing the original blocks. The HP bar on the identity
column can NOT clip (the heartbeat trace escapes it) — the fill wears the
capsule itself. **THE PARTY DOCK** (hud.js `PartyRoster` → `PartyPortrait`,
CSS `.ew-party-*` / `.ew-pp*`): a bottom-right row of circular portraits
for the VIEWER's party (home seat via `unitHomePlayer` — a possessed body
stays in its owner's row, chained), each wearing HP (outer) and MP (inner)
as ring meters drawn in SVG (`_ppArc`: `pathLength=100` circles,
dasharray = the fill, rotation = where it starts; both transition on the
same curve so the arc's end stays pinned at 12). **The rings DEPLETE
CLOCKWISE**: the fill ends at the screen's 12 o'clock and the spent track
sweeps clockwise from it, like a cooldown — and the 3D reticle ring
vitals (`_reticleFragmentShader`, `frac = fract((ang − uMeterRot)/2π)`)
were flipped the same day to match (ring-vitals.test.js pins it). Shield
leads the HP fill in pale blue; `getPendingDamagePreview` blinks the
forecast slice; RenderBus `unit:damaged` blinks the face; the acting unit
wears a turning halo (`.active`), spent units dim, the fallen go grey
under a skull; click = `selectUnit`. Gauntlet reserves ride a pill strip
above the row; the dock is OFF on Mystery Dungeon floors (the SCANNER
owns that corner). Sits above the bottom-centre description bar at the
same lift as the Horologe rig, scales with `--ew-ui-scale`. Viewer-local,
nothing relayed (RULE #2).
**THE COLOUR PASS (same day, after the rounding pass in the injected
sheet)**: the violet-black chrome is gone — every Horologe plate (identity
column, header blade, mode strip, tool rows, item slots, command rows),
the scoreboard plate and the match-meta pill wear CLASSIC FF BLUE under a
bone-white double frame. The material is two tokens on `.hrlg-rig` /
`.ew-scoreboard` / `.ew-meta-plate` (`--ew-plate-bg`, `--ew-plate-edge`;
rows `--ew-row-bg` / `--ew-row-sel-bg`) — black or "none" is a one-line
swap there. The scoreboard's inline `EW.panel` background is beaten with
`!important` in that block on purpose. Every blade carries `data-bid`
(its id) so the ROOT VERBS wear their own colour (MOVE teal · ATTACK red ·
ABILITIES blue · COMBO violet · ITEMS green · GUARD amber · SWITCH orange
· END / CANCEL red via `.danger`); spell rows keep `catVars`. The
SELECTED row (cursor / hover / the armed verb in a dimmed parent) turns
GOLD (`--ew-sel`): text, glyph and frame, the blue fill lifts. Restyle in
that block, never upstream.
**HUD THEMES (same day)**: the material is a TOKEN SET on `:root`
(`--ew-plate-bg/-edge/-seam/-rim/-lip/-scan`, `--ew-head-bg/-ink`,
`--ew-row-bg/-sel-bg/-edge/-lip`, `--ew-ink/-mute/-dim`, `--ew-hair`,
`--ew-dead-*`, `--ew-sel/-soft/-faint`, `--ew-tshadow`, `--ew-drop`) and
a THEME is one `:root[data-hud-theme="<id>"]` block overriding it. hud.js
`HUD_THEMES` (crystal = Classic Blue, the default and the bare `:root`
block · void = the old violet-black · onyx · leather · parchment (light,
umber ink, dark-gold select) · glass); `window.getHudTheme /
setHudTheme / applyHudTheme` (localStorage `ew_hud_theme`, applied at
script load as `data-hud-theme` on `<html>`, live — no rebuild). The
scoreboard / meta pill write their inline ink through `EW_T` (`var(--ew-
ink…)`) so a light theme darkens it; `EW.time/space/chaos` stay literal.
Picker: map.js `_buildHudThemeHTML(refreshJs)` under the Vitals row in
BOTH the pause menu (ui.js) and the main-menu Settings Display group.
Adding a theme = one `HUD_THEMES` row + one token block;
`hud-theme.test.js` ties catalogue ↔ blocks ↔ picker ↔ scoreboard ink.

## THE VIEW SIZE THE BATTLE OWNS (nameplates / Cube bar / nexus bars offset) — 2026-09-14, local delivery
The shared renderer is sized by THREE owners: the battle (`renderFrame`'s
resize block → `renderer` + `ThreeCamera.resize` + `ThreePost.resize` +
`css2dRenderer.setSize`), the main-menu scene (`_menuEnter` → the canvas to
`#menuStage`) and the HQ (`_hqEnter` / `_hqFrame` → `.hq-stage`). The
battle's block used to key on the CANVAS BUFFER alone, so when a host had
already sized the canvas to `.map-center`'s exact pixels (the menu scene
on a full-window layout) the battle never re-applied its size: the camera
kept init's 960×540 aspect and the CSS2D renderer kept init's 960×540
half-sizes — every nameplate, Cube bar and nexus bar landed at 0.6× toward
the top-left (Play → VS CPU; a site room's BATTLE marker was fine because
`_hqEnter` had sized the CSS2D layer to the full window). Now three-
renderer.js keeps **`_viewW / _viewH`** = the size the BATTLE last applied,
the block re-applies when `.map-center` differs from THAT (or the buffer
drifted — `Math.floor(w × pr)`, what setSize writes, so a fractional
product no longer resizes every frame), and `activate()` resets it so the
first battle frame always re-applies. init sets the overlay's `cssText`
BEFORE `setSize` (the assignment wiped the px size). RULE: anything that
sizes the shared renderer for another host never touches the battle's
record — the battle re-derives it on activate. Measured headlessly with a
scratch probe (CSS2D transform ≡ the plate's projected position on both
launch paths at 1600×1000); the look live is unseen (RULE #1c).

## THE HQ PAUSE MENU + THE LAST ROSTER + THE LANDING — 2026-09-15, local delivery
**ESC / P in the building = THE PAUSE MENU** (map.js `_hqOpenPause` /
`_hqClosePause` / `_hqTogglePause`; `_hqOpenSettings` is an alias now): an
OVERLAY inside `#hqPage` (`#hqPause`, index.html; CSS "THE PAUSE MENU" in
styles-base.css, z 35 — over the strip / panel / terminal, under the load
card), never a title-page swap. The old ESC pushed the whole Settings PAGE
over the HQ page (`_showTitlePage('settingsPage')`) and the walker's page
faded out under it with the cursor still spoken for — "escape pauses but
something has my mouse". Now `_hqSuspend()` pauses the walk in place
(`hq.setPaused(true)` releases the pointer lock; `exitPointerLock` again
for a late one) and a JRPG command column stands over it: **RESUME · PARTY ·
OFFICER · SETTINGS · DIRECTORY · EXIT** (`_HQ_PAUSE_CMDS`; ↑↓ ENTER, ←→
cycle members, BACKSPACE back, ESC / P resume — `_hqPauseKey` on document;
the walker's own ESC / P handler routes through `onEscape`, which closes
the menu first). **PARTY = THE LAST ROSTER**: state.js `recordLastParty()`
(`window._ewRecordLastParty`, localStorage `ew_last_party_v1`, the HUMAN
seat: the online seat, else the LOCAL controller, else P1) is called by
battle.js `startMatch` for a standard match only (never campaign / MD /
spell lab / tutorial) and files `{ seat, mode, members: [{ cls, name, meta:
{ race, gender, secondaryJob, customSpells, zodiac, appearance }, loadout:
{ spells, items, equipment } }] }`; `loadLastParty()` (`_ewLoadLastParty`)
reads it. The menu builds each member with the REAL `createUnit` (level,
sec job, tree-legal spells, gear bonuses — cached per open in
`_hqPause.units`) for the cards and the sheet (`_hqPausePartyHtml` /
`_hqPauseMemberHtml`: portrait or R2 sprite, race label, job, Lv, HP / MP
/ ATK / DEF / INT / MDEF / SPD / AWR bars, MOVE / RANGE / INSPECT, type
chips, ABILITIES with `type` category · MP · AP · RNG · PWR · desc,
PASSIVES via `getUnitPassives`, GEAR via `EQUIP_DEFS`, ITEMS via
`ITEM_RULES`); a build that throws falls back to the record's bare ids.
**OFFICER** = the file (`hqIntakeCard` / `hqMedicalRecord` / `hqPunchClock`
/ `hqKeys` / `hqMasteryCount` / `hqDailyOps` / `hqAvatarLabel` /
`hqMottoBarometer` / `getEloRankInfo`) + buttons into the ID card, the
trophies, the board (`_hqPauseFn` → `_hqDoAction({ fn })`; the modals
resume the building, a page comes home through `_hqReturnOrMenu`).
**SETTINGS** renders the main menu's settings body INTO the overlay:
`_renderMainMenuSettings` writes to `window._hqPauseSettingsBody ||
#mmSettingsBody`, and `_openMainMenuSettings` (the buttons' rerender hook)
re-renders in place while the menu is on SETTINGS. **DIRECTORY** drops the
menu and opens the directory panel over the paused walk. `_hqResume`,
`_hqLeave` and `_hqEnter` all `_hqPauseDrop()` — a screen opened from the
menu never comes back under a stale overlay. **THE LANDING** (three-
renderer.js): `_hqGoTo` stands the walker 2.4 m in from a flat wall (was
1.6) / 2.6 m from a curved one, and **`_hqCamInDoorway`** makes every door
a camera blocker — a slab 1.5 m deep on the room side of the wall plane,
the opening + the leaf's swing wide, door height — read first by
`_hqCamBlocked`; the boom used to stop at the wall plane INSIDE the
doorway behind the open leaf, so the door you came through filled the
screen until you stepped forward. Viewer-local, nothing on `state`,
nothing relayed (RULE #2). `npm test` runs `hq-pause.test.js` (the
recorder and the doorway blocker in vm sandboxes + source guards).
UNSEEN LIVE (RULE #1c): the menu's look over the building, the settings
body's width in the sheet, the portraits' crop, the landing on a wide
(revolving / hangar) door.

## THE SOCKET PICKER'S TABS + FILTERS (the Freelancer pool window) — 2026-09-14, local delivery
The ＋ RACE SOCKET / ＋ JOB SOCKET window (party-builder.js, the node
picker after the RACE ABILITIES strip) wears five category TABS (ALL ·
DAMAGE · UTILITY · BUFF · DEBUFF · HEAL — `PB_SOCKET_TABS`, coloured by
`PB_CAT` through `--pb-fc`, each with a count judged inside the other
filters) and a FILTER ROW: DMG PHYS / MAGIC (`pbSpellDmgKind` — the
`ew-dmgicon` rule, damage-dealers only, `damageType`), the six TYPE discs
(`sp.spellType`, greyed when the pool has none), SHAPE single / multi /
aoe / line / self (`pbSpellShape` — ONE shape per row derived from the
kind + `lineWidth` / `pbAoeLabel` / `hitDamages` / `range 0`;
`_PB_SELF_KINDS` mirrors battle.js SPELL_KIND_META `selfCast`), the
socket's TIERS (only when it spans more than one, `pbTreeTierOf` = the
tree ring) and a search (name / desc / school). State `flSocketFilt`
(`PB_SOCKET_FILTER_EMPTY`; reset whenever `flSocketPick` changes), the
match is `pbSocketFilterMatch(sp, f)`; the sub-line reads shown / pool.
CSS: styles-base.css `.pb-socket-tabs` / `.pb-socket-filters` /
`.pb-socket-empty` right after `.pb-window-body`. Viewer-local UI,
nothing on `state` (RULE #2). party-builder.test.js evaluates the
classifiers on the real race + job pools. Unseen live (RULE #1c): the
sticky tab strip over a long scroll, the row wrapping at narrow widths.

## THE LOBBY THEME + THE TITLE THEME'S LIMITS + concrete_floor rev (2026-09-15, local delivery)
audio.js `doorLobby` = R2 `music/door_lobby.mp3` (the user's HQ track, MASTER
B4; `_R2_MUSIC` / `_LOCAL_MUSIC` / `AUDIO_BASE_VOLUMES`, pause-menu name in
ui.js `_TRACK_DISPLAY_NAMES`). map.js `syncMusicToState`: in the building
(`GS.HQ`) it plays `doorLobby` while `_hqCurRoom` is in
`_HQ_LOBBY_MUSIC_ROOMS` (foyer · central_egress · ring_g · ring_m — the
arrival and the main circular hall) and `mainTheme` in every other room
(`_hqEnter` re-syncs on every room entry, walks included). The `doorMuzak`
slot is retired. **ff7 (`titleTheme`) is the TITLE SCREEN's alone**: the
menu key is `titleTheme` only while `gameState === GS.TITLE`;
`enterGameFromTitle` and the campaign map play `mainTheme`.
**concrete_floor.png was repainted in place**: the sprite URL carries
`?v=20260915` (sprites.js `TERRAIN_SPRITES.concrete_floor` + the
training_floor fallback, ui.js's two dome URLs) because the sheet is
immutable-cached — bump that query on the next repaint; every loader reads
`TERRAIN_SPRITES[key][0]` verbatim, so the query is harmless.

## THE MIXER — per-song / per-cue master levels (dev tool, Settings → Audio) — 2026-09-16, local delivery
The songs and the cues were not mastered at one loudness. audio.js "THE
MIXER" block (right after `audioFadeVersion`): **`_mixLevel(channel, key,
base)`** is the ONE read at every play path — `getMusicBaseVolume` /
`getSfxBaseVolume` / `_ambienceTargetVol` / `playDoorSfx` — precedence
LOCAL dev override (localStorage `ew_audio_mix`, what the panel writes) →
**`AUDIO_MIX_SHIPPED`** (`{ music, sfx, ambience, door }`, the mix every
player gets) → the four base tables (`AUDIO_BASE_VOLUMES` ·
`SFX_BASE_VOLUMES` · `AMBIENCE_BASE_VOLUMES` · `_DOOR_SFX_GAIN`). A level
is an ABSOLUTE base (the file's share of full scale, 0–1.5, clamped to 1
at play time), never a multiplier — an exported number reads exactly like
the table entry it replaces. **`window.AudioMixer`**: `open(channel)` /
`close()` (the panel `#audioMixer`, z 100000, CSS injected by `_mixCss`;
tabs MUSIC · SFX · AMBIENCE · DOOR KIT, a filter, ▶ audition at the
current level — a song through `playMusic` (the shuffle continues from
it), a cue once, a bed for 12 s kept alive by `_desiredAmbienceKeys`
through `_mixAudition.ambience`, a door-kit recipe — a slider per key,
`tbl n` = the table's value, gold = set here, ↺ per row / per tab / all),
`get / shipped / base / isLocal / set / reset`, **`overrides()`** = every
key whose effective level differs from the TABLE (a shipped value still
wanted survives a re-export), `exportJson()` (= the override object —
**paste it over `AUDIO_MIX_SHIPPED` to ship the mix**), `exportJs()` (the
four tables rewritten with the mix folded in, for baking into the
literals), `importJson(text)`, `audition / stopAudition`. Buttons:
map.js `_renderMainMenuSettings` Audio group (so the HQ pause menu's
SETTINGS has it too) and ui.js `_buildPauseMusic`. Viewer-local, nothing
on `state`, nothing relayed (RULE #2). `npm test` runs
`audio-mixer.test.js`. The user's workflow: tune in the panel → EXPORT
JSON → hand it to Claude (or paste it over `AUDIO_MIX_SHIPPED`) → ship
audio.js. Unseen live (RULE #1c): the panel over the CRT / the pause menu,
the slider's feel, the bed audition's fade.

## THE PLAYLIST — songs wear TAGS, places ask for tags (2026-09-16, local delivery)
audio.js "THE PLAYLIST" block (right before `MUSIC_CROSSFADE_MS`). Two new
facility songs: `doorLobby2` / `doorLobby3` = R2 `music/door hq 2.mp3` /
`door hq 3.mp3` (the spaces are `%20` in `_R2_MUSIC`; display names in ui.js
`_TRACK_DISPLAY_NAMES`). **The model**: every song carries a SET of tags in
five dimensions (`MUSIC_TAG_GROUPS`: role · mood · energy · style · setting —
a song takes as many as fit); `MUSIC_TAGS_SHIPPED` is the tagging every
player gets (the role tags ARE the old wiring: ff7 = title, the main theme =
menu + battle, the door tracks = lobby + hq, the alts = battle; the mood /
style tags on the alts are Claude's guesses off the titles — retag in the
panel). A PLACE is a `MUSIC_CONTEXTS` row `{ any: [role tags], not,
fallback }` — title · menu · lobby · hq · exploration · battle · boss; a
map's MOODS (`MUSIC_SITE_MOODS[near key]`, or `env.music: [...]` on its
EW_MAP_META row) are asked for first (`MUSIC_MOOD_MIN` 2 matches or the
pool is topped up); an empty pool falls down `fallback` and ends at the
main theme. ONE read per song `MusicTags.get(key)` (LOCAL override in
localStorage `ew_music_tags` → shipped); ONE pool read
`MusicTags.pool(ctx, moods)`; per-pool SHUFFLE BAGS (`_musicDraw`: every
song once before a repeat, never the same song twice running); a pool of
ONE song loops, a pool of many advances on `ended` (the battle crossfades
9 s early as before) — no track has `loop = true` on its own any more
(`_musicApplyLoop`; the pause menu's 🔁 pins `_pinnedLoop`). Entry points:
`playContextMusic(ctx, { moods })` (keeps a playing song that still fits the
new pool — a walk from the hall into an office keeps the track),
`setMusicContext('battle')` (the match keeps the song it pre-warmed at
startMatch), **`skipTrack()` = ⏭ ANYWHERE** (the fix for "no way to change
the song" — map.js `skipBattleTrack` delegates; it was gated to battle /
editor). map.js **`musicContextForState()`** is the ONE resolver
(`syncMusicToState` calls it): battle → `battle`; HQ lobby rooms
(`_HQ_LOBBY_MUSIC_ROOMS`) → `lobby`; a WILD room (`hqRoomSite`) →
`exploration` + the site's moods (`_musicMoodsForSite`); other rooms → `hq`;
title → `title`; else `menu`. The legacy names (`battleMusicKeys` is GONE;
`refillBattleShuffleBag` / `drawFromBattleShuffleBag` / `chooseBattleTrackKey`)
are wrappers over the battle pool. **THE DEV TOOL**: the mixer panel has two
more tabs — 🏷 TAGS (a chip per tag per song, click toggles, gold = tagged
here, ▶ auditions) and ⌖ CONTEXTS (each place → its rule → the resolved pool,
▶ plays a draw; the site-mood table) — `AudioMixer.open('tags')` from
Settings → Audio → 🏷 Song Tags and the pause menu's Music tab. EXPORT JSON
carries `tags` (paste over `MUSIC_TAGS_SHIPPED`); EXPORT JS TABLES prints
the table; IMPORT takes either. **Settings → Audio wears NOW PLAYING**
(map.js `_buildNowPlayingHTML`: the song, its pool, ⏮ ⏭, a picker of every
song with the current pool first; the HQ pause menu's SETTINGS renders the
same body). Viewer-local, nothing on `state`, nothing relayed (RULE #2).
Adding a song = `_R2_MUSIC` + `_LOCAL_MUSIC` + `AUDIO_BASE_VOLUMES` + a
`MUSIC_TAGS_SHIPPED` row + a display name; adding a tag = its group's list;
adding a place = a `MUSIC_CONTEXTS` row + a branch in
`musicContextForState`. `npm test` runs `music-tags.test.js`. UNSEEN LIVE
(RULE #1c): the chips' wrap in the panel, the picker in the settings row,
the crossfade when a walk changes pools.

## THE HQ HUD PASS — the exploring HUD wears the battle HUD's themes (2026-09-16, local delivery)
The user: "a dark box with a gold or purple outline … the same issues plaguing
the battle HUD." The D.O.O.R. HQ's exploring HUD reads the BATTLE HUD's theme
TOKENS now: styles-base.css "THE HQ HUD PASS" (appended at the END of the file
so it wins the cascade — restyle THERE, never the HQ block above it) maps
`--hq-*` on `#hqPage` to `--ew-plate-bg / -edge / -seam / -rim / -lip / -scan`,
`--ew-row-*`, `--ew-ink*`, `--ew-sel*`, `--ew-drop` (Classic Blue fallbacks),
and every plate — the strip, the prompt, the toast, the trick line, the panel
card, the pause frame + its command blades, the map stage / card, the buttons
(capsules) — wears the Horologe's rounded, bevelled material; Settings →
Display → HUD Theme restyles the building with the battle. hud.js injects its
stylesheet (the tokens live in it) ONCE AT SCRIPT LOAD now
(`_injectHudHideStyles()` after its definition — idempotent, battle-scoped
rules), because the HQ renders before any battle HUD mounts. **THE STRIP**:
the room you stand in IS the title (`#hqRoomTitle`, map.js `_hqFillStrip`;
`#hqRoomName` under it = D.O.O.R. HEADQUARTERS · ROOM № · sub) — no second
box with the room's name anywhere; the CSS2D **door plates are floating
labels** (no background / border, a hairline of the function colour under
the name; the battle marker's inline border is gone); NO buttons (DIRECTORY /
EXIT are the pause menu's — ESC / P); a pill sits on the strip only while it
is LIVE: `_hqStripFlash(key, ms)` (the one write; `HQ_STRIP_FLASH_MS` 6 s) /
`_hqStripPillLive(key)` (the one read, the strip re-fills when the flash runs
out) — a found tape flashes TAPES, a placed door flashes THRESHOLD (drawn =
always shown), FORM 365 flashes on a fresh arrival and on a return from a
match that ticked a line; the SKATEBOARD pill shows only while riding. The
pause menu's OFFICER sheet carries every count. **M = THE MAP**:
three-renderer.js `_hqKeyName` knows `m` (inserted after `d` — the pinned
`e … q || p` chain is untouched), the handler routes `onHotkey('m')` BEFORE
the pause gate; map.js opens the directory, M again closes it (a pause menu /
terminal / other panel keeps the key). **A NODE CLICKED TWICE GOES**: the
first click picks the room (the card: where it is + GO), the second click on
the same node walks you there through `_hqDoAction({ room, at })` — the same
path as the card's GO; the card says CLICK THE NODE AGAIN TO GO. `npm test`
1532 / 0 / 4 skipped. UNSEEN LIVE (RULE #1c): the plate material over each
room's light, the floating plates' legibility against bright walls, the strip
at narrow widths, the pill fade, the parchment theme's light ink in the
building.

## THE BUGFIX PASS (2026-09-25, token 20260925-bugfix-01-cors)
- **The debrief never half-builds.** mondo: the victory/defeat screen sometimes came up with only the title and the
  MVP tag (no XP, no achievements, no buttons: a soft lock). battle.js `showResultOverlay` is now a wrapper around
  `_showResultOverlayBody`: every card (lineup, MVP, fact line, field report, performance, honours, rewards +
  achievements, command bar, hazard pay, tabs) sits in its own try and logs `[Debrief] <card> failed` on a throw;
  whatever happened, the wrapper shows the overlay, puts the encounter's BACK TO THE ROOM / WAKE UP (else the
  standard bar) into an empty `#vicBottom`, and syncs the tabs. A second fill of a screen already showing for the
  same match (`_vicShownKey`) is dropped. If the screen still comes up thin, the `[Debrief]` console line names the
  card that threw. Test: debrief-safety.test.js.
- **The pause menu on room entry.** three-renderer.js `_hqOnLockChange` reads a pointer-lock loss as the ESC the
  browser ate. The swap window (`_hqRebuildAt`) was stamped only on room-to-room builds and only when the build
  started, so a slow room, the return from a fight or the menu, or the load card / arrival card outlasting 2.5 s
  opened the pause menu. Now every `_hqEnter` stamps it, `H.ready` and `hq.hold()` restamp it, the window is 4 s,
  a room that is not ready is never paused by a lost lock, and a hidden tab / unfocused window never counts.
  ESC and P still open the menu as before. Test: hwing.test.js.

## THE SPELL LIBRARY v2 — THE SHELL (2026-09-26, token 20260926-spell-library-02-cors)
Settings → Developer → SPELL LIBRARY is a new screen (ui.js "SPELL LIBRARY v2 — THE SHELL", styles-hud.css
`.slb2-*`; SPELL_LIBRARY_PLAN.md §5 is the spec, §11 the log). Layout: top bar (tabs SPELLS · PASSIVES ·
FAMILIES · UPGRADES · POOLS · REPORT, search ⌘F, edit count, EDITS ON/OFF, undo/redo, EXPORT, IMPORT, LAB, ⋯),
then rail (filters with counts) · centre (chips bar + virtualised table or cards) · inspector (420 px). Under
1100 px the shell is `.narrow`: the rail is a drawer (☰), the inspector a sheet. The table renders only the
visible 32 px rows (`_slb2RenderWindow` on scroll, rAF-coalesced); columns carry a priority and hide by the
CENTRE's width, not the viewport's (`_slb2VisibleCols`), and what remains scrolls sideways (`--slb2-minw`).
Every edit goes through `window._slbSetField(id, field, raw, ftype)` → `_slb2WriteField` (added rows edit
whole, shipped rows a sparse patch in `EWSpellMods.doc.modified`) → `_slb2AfterEdit` patches ONE row + ONE
field in place; the whole doc is snapshotted on the 50-deep undo stack first. The Spell Lab and its timeline
(the `.slb-lab` / `.slb-tl` block) are unchanged and dock on the same names as before. Keys: ⌘K palette,
⌘F search, ⌘S export, ⌘L lab, ⌘Z / ⌘⇧Z, ⌘A select all, ↑ ↓ walk rows, Enter opens the inspector sheet when
narrow, Esc closes menus / the sheet / the drawer. Probe: `node playtest_library.js` (server on :3000) →
shots/library/. Test: `node --test spell-library-ui.test.js`.

## THE SPELL LIBRARY v2 — THE GRID + THE LOOK (2026-09-26, Phase 2, token 20260926-spell-library-03-cors)
The TARGET tab's FOOTPRINT group is now a 7×7 click grid (ui.js "THE GRID", `_slb2GridHtml` / `_slb2WriteMask` /
`_slb2GridDown` → `_slb2GridUp`; styles `.slb2-grid*`): the centre = the target tile (the caster for
`aoeOriginSelf`, the victim for a splash rider), click paints, drag paints, right-click erases, the centre is
locked ON; PRESET buttons stamp `AOE_PRESETS` (· 3×3 5×5 ◇1 ◇2 X1 X2 +1 +2 ○1 ○2 |3 |5 □), ↔ ↕ mirror, ⟳ rotate,
▦ fill, ✕ CLEAR drops the mask (and puts the radius / shape fields back to the shipped row), ORIGIN target / self
writes `aoeOriginSelf`. A row without a mask shows its computed footprint (radius / shape fields) and the first
click converts it. Writing the mask is ONE undo step that also sets the kind's radius field (`crossRadius` for
cross kinds, `blastRadius` for bombs, else `aoeRadius`) to the mask's reach — the engine's forty "is this an area?"
gates test that field — and clears `aoeShape` / `diamond` / `diagonal`; the lint `maskVsRadius` only fires when the
two disagree. A single-target kind (damage, heal…) gets an amber note: its mask only lights tiles; area damage on
it is the SPLASH rider (Phase 3). The `aoeMask` field row is a readout ("x2 · 9 tiles · reach 2"), never a textarea.
The LOOK tab (ui.js "THE LOOK", `_slb2LookExtraHtml`; styles `.slb2-stage*` / `.slb2-anim*`) mounts EWCharViewer
on a race picker (the row's owner race, else the last race used, else the fortune teller; 300 px, idle-looping;
`ew-cv-fail` when the model is off) with ▶ FULL · 🔁 LOOP · ■ · ✦ VFX (`previewSpell`, the real staging), the
current pick in words ("AUTO hurl → cast · Spell_Simple_Shoot · UAL1 · 1.0 s · strike 0.10 s"), the strike lead
(`animStrikeMs`, blank = the slot's strikeAt), a search box and the list: AUTO (`classifySpellAnimKind(d, {noPick})`),
CAST VERBS (`SPELL_ANIM_KINDS` with `ThreeRenderer.castChainFor(kind)[0]` resolved through `EWCharViewer.slotInfo`),
SLOTS (the 75 `UAL_SLOTS` rows: clip · library · played length · strike · TRAVEL tag), RAW CLIPS (the 69 unwired
clips from `EWCharViewer.libClips` — "bakes at load / on first play"). Hovering plays the option once on the stage
(`play(chain)` / `playClip(name, lib)`); clicking writes ONE of `animVerb` / `animSlot` / `animClip` and clears the
other two (one undo step). TRAVEL is the Lab's `_animOverride.travel` select moved here; archetype · weight ·
projectile stay the generic LOOK fields. The stage unmounts on every inspector re-render, on ▶ LAB and on BACK
(ui.js wraps `_spellLibraryBack`). Probe: `node playtest_library.js` now serves the five library GLBs from the repo
so RAW CLIPS fills (the race model itself is R2-only: the stage shows `ew-cv-fail` in the sandbox). Tests:
`aoe-mask.test.js` (presets, clipping, the four readers' parity on every shipped aoe / cross row + every preset,
the shaped fields on the card, the lint + the mana formula, `_aoeBound`) and `spell-anim-pick.test.js` (the pick's
precedence, the slot: kind string, every verb's chain, `registerSpellAnimClips`, the census pin).

## THE SPELL LIBRARY v2 — THE TARGETING (2026-09-26, Phase 3, token 20260926-spell-library-04-cors)
The TARGET tab's RIDERS group always shows `randomTargets` and `splash` on a damage row (ui.js `_slb2RiderEditor`):
unset = one ＋ button that writes the plan's defaults (`_SLB2_RIDER_DEFAULTS`: 3 distinct enemies × 1; splash × 0.5
radius 1 enemies); set = SHOTS number · ENEMIES / ANY UNIT · DISTINCT / REPEATS · × per hit, or × · RADIUS (or
"drawn" when the SPLASH grid holds a mask) · ENEMIES / ANY UNIT, with a line in words of what the normaliser makes
of it (the engine reads data.js `spellRandomTargetsOf` / `spellSplashOf`). Every change rewrites the whole object
through `_slbSetField` (one undo step, `_slb2RiderWrite`); the field's ✕ drops the rider; adding a splash makes
the SPLASH grid appear under the FOOTPRINT. A non-damage kind gets the button greyed and an amber "damage rows only".
The rail's HAS group gains "random / splash" (`riders` flag). The rack / HQ blades: 🎲×N and SPL N% badges
(hud.js `_hrlgRiderBadges`) and a splash row's card shape; the board: a random row's self-cast preview washes its
range and lights the pool, a splash row's hover lights the splash tiles with dmg × mult badges. CSS `.slb2-rider*`.

## ◈ THE PASSIVES ROW (SPELL_LIBRARY_PLAN.md Phase 4, 2026-09-26)

- **The forge's rack** (party-builder.js `pbTierCtx` → `ctx.passives`, `SpellTierPanel`'s `pb-tier pb-tier-pas`): passive /
  gear rows leave the four tier rows for a ◈ PASSIVES row under Tier I (the unit's own passive rows first, then the
  16 GEAR rows), head "◈ n/2"; a chip wears the row's icon, its statBonus as "+28 AWR", "PASSIVE", and a refused one
  reads "2 PASSIVES MAX" (`is-passives`, styles-base.css). The keyboard grid walks it; a passive never previews a cast.
- **The GEAR tab**: the two accessory slots are retired — the boxes SHOW the equipped passive rows (at most 2); a click
  opens TECHNIQUES, ✕ unequips. The gear picker, `handleAccChange`, `equipAccessory` and `ACC_ICONS` are gone. The stat
  preview reads `passiveIdsStatBonus(customSpells)`; the sticky notes show the rows (`pbUnitNotes(..., spellIds)`).
- **The HQ pause rack** (data.js `hqPartyTreeCircuit().passives`, map.js `_hqPauseCircuitHtml`): the same ◈ PASSIVES row
  under the tiers; the member sheet's GEAR section lists the kit's passive rows ("n / 2 · IN THE SPELL SLOTS").
- **The library** (ui.js SPELL LIBRARY v2): a passive row's EFFECTS tab opens on the structured HOOKS editor
  (`_slb2HooksEditor`: one line per key with its type, desc, reader and a typed control; ＋ HOOK ▾ lists every
  `PASSIVE_HOOK_KEYS` key with its example; every write is a NEW hooks object through `_slbSetField`, one undo step;
  the hook lint on top). The PASSIVES tab lists the gear rows (owner "gear · universal"); NEW ▾ passive templates match
  the engine (build = `buildBonus: { build: 1 }`; new passives default to the `gear` family = equippable by every unit —
  retag to scope one). Pure helpers `_slb2HookRows / _slb2HookPalette / _slb2HookParse / _slb2HookCheck / _slb2HooksWith`
  (tested in spell-library-ui.test.js). Fixed a Phase 1 bug on the way: popovers and modals attach to
  `#spellLibraryPage`, outside the body's click delegation, so their buttons were dead (NEW ▾ items, ROLE, ⋯, the
  dialogs' CANCEL, EXPORT's COPY / DOWNLOAD) — `_slb2BindFloat` gives each its own listeners.

## ⚙ THE UPGRADES IN THE RACKS + THE LIBRARY (SPELL_LIBRARY_PLAN.md Phase 5, 2026-09-26, token 20260926-spell-library-06-cors)
- **The forge (party-builder.js):** a loadout cell whose spell takes upgrades wears a ⚙ button (lit ⚙n = n on); it
  selects the spell without unequipping, and the TECHNIQUE PANEL shows ⚙ UPGRADES — one toggle per allowed upgrade (glyph,
  name, its SP, the desc or the refusal from `spellUpgradeVerdict`). Off until the spell is equipped. The panel's chips
  read the DERIVED def (`pbTechInfo` → `spD`), the kicker says "2 SP + 1 ⚙", an equipped chip shows its whole price and
  ⚙n, UNEQUIP gives back tier + upgrades. `pbTierCtx(race, cls, equipped, ups)` holds the repaired map (`pbEffUps`); every
  verdict and the SP meter count it. RST / CLR drop the map; RND rolls one (`buildRandomUpgrades`).
- **The HQ pause rack (map.js):** under ◈ PASSIVES, a ⚙ UPGRADES block — one line per equipped spell that takes upgrades
  (its upgraded numbers, ⚙ n / 2, +SP), a toggle per upgrade (`data-party-act="upg:member:spell:upgrade"` →
  data.js `hqPartyUpgradeClick`). The model is `hqPartyTreeCircuit(m).upgrades`; unequip drops the spell's upgrades
  (`hqPartySetSpells` repairs the map), RANDOM rolls them, CLEAR clears them.
- **The battle menu (hud.js):** a derived def wears ⚙n (the names on hover), plus ↯ n% (ricochet) / ⑂+n (forked) rider badges.
- **The library (ui.js):** a spell's UPGRADES tab — THE MODE (AUTO · CUSTOM · NONE; the first tick in AUTO pins the auto set
  as CUSTOM, unticking the last turns NONE), a TRY pair (up to two, one of a kind) whose resolved line reads "= 92 dmg ·
  15 MP · 4 SP" with the changed numbers bold, and the registry with each row's fit and its one-upgrade result. The
  UPGRADES registry inspector gains `requires` (the fit test), `excl` (one-of-a-kind group) and `auto`.

## ✦ POOLS · RACE FAMILIES + THE BIG ✕ (SPELL_LIBRARY_PLAN.md Phase 6, 2026-09-26, token 20260926-spell-library-07-cors)
- POOLS → RACE FAMILIES (was RACE ROWS): the rail counts each race's families (red outside 3–10); the detail lists the race's
  families (glyph, name, every member as a tier chip that jumps to the row, ↑ ↓ reorder, a big ✕), the tree rungs outside them,
  and ALL FAMILIES as toggle chips (member count, races on hover). Writes go through the doc's `raceFamilies` registry
  (`_slbRaceFamWrite` → `_slb2WriteReg('raceFamilies', …)`), so undo, export and the bake carry them; ↺ REVERT drops the row.
- ONE FAMILY PER SPELL: `_slb2FamilyOf(id, fam, true)` REPLACES the row's family (the toast says where it came from); the
  inspector's picker reads "⇄ move to family…", the bulk op "Move to a family", the member search "moves it here".
- The ✕ on a family's member list is `.slb2-xbig` (28 × 24 button); the inspector's owner chips' ✕ grew to 13 px with a hover.
- The matrix's lint is 3–10. Probe: playtest_library.js shoots `families_members`, `pools_race_families`, `pools_race_toggled`.

## ✦ THE RACK BY FAMILY + THE CODEX FAMILY PAGE (SPELL_LIBRARY_PLAN.md Phase 7, 2026-09-26, token 20260926-spell-library-09-cors)
The forge's TECHNIQUES rack and the HQ pause rack both FOLD BY FAMILY (default) or BY TIER — one per-viewer choice in localStorage
`ew_rack_group` (party-builder.js `pbRackGroupGet/Set`, map.js `_hqRackFold/_hqRackFoldSet`, the `fold:` party act). By family: a
row per family (`.pb-fam` / `.hq-circ-fam`, the family colour on the head's edge, the race's families first, others dimmer), chips
tier I → IV; the keyboard grid follows the fold; a Freelancer gets ONE ＋ BORROW (key `B0`, every tier) instead of one per tier.
Both borrow windows list family by family under `.pb-socket-fam` / `.hq-circ-famhead` headers; the forge's has a TIER filter in
the family fold and its search matches a family's name. The codex dossier's DOCUMENTED CAPABILITIES is the race's families
(ui.js `_codexBuildFamilies`, `.cdx-fam*` in styles-hud.css), RACE_ABILITIES the fallback. Pins: spell-families.test.js (Phase 7
block), spell-tree-ux.test.js (the family grid + B0), party-builder.test.js (the borrow window anchor).

## THE IDENTITY GENERATOR, second pass (2026-09-27)
ui.js SLB IDENTITY block: kits for the 23 families of the user's 2026-09-27 export; archetypes that duplicate a race are cut
(spell-identity.test.js compares every archetype name with AVAILABLE_RACES and RACE_PROFILES labels, plural-folded) — keep new
archetypes off race names; 68 new characters from the new families; the list of candidates for new races is in
/mnt/project-files/spell-library/NEW_CHARACTERS.md.

## ✦ THE FAMILY TABS (the jobs removal, 2026-09-27, token 20260927-spell-library-12-cors) — SUPERSEDED by THE FAMILY COLUMNS below
mondo: "Easy to read spell slots organized by family, maybe tabs for the families, with one section that shows the spell
info for whichever one you have selected/hovered on." The forge TECHNIQUES rack (party-builder.js SpellTierPanel) is now:
- **Head:** the loadout as seven slot cards 4 × 2 (`.pb-ls` with `--fam` = the family colour: disc, name on two lines,
  family label, tier numeral, ⚙ upgrades) plus the ALWAYS READY cell (`.pb-ls-ready`: the ☠ finisher `.pb-ls-fin` over the
  ⚔ basic attack `.pb-ls-root`, no slot, no SP); under it the tab bar
  (`.pb-famtabs` / `.pb-famtab`: glyph · name · n on, lit when the family holds an equipped spell). Tab order: the race's
  families, ✦ TRAINING, ◈ GEAR, ＋ BORROW (locked card with an OPEN TRAINING button until Adaptable is equipped).
- **Body** (the only scroller, `.pb-rack-body`): the open family's head (`.pb-famhead`: glyph, name, desc, count) then its
  cards tier I → IV two to a row with `.pb-famrule` tier dividers.
- **No foot strip** (the finisher strip / ALWAYS READY foot of the tier rack is gone; it lives in the loadout's 8th cell).
- **Info:** the TechniquePanel below (unchanged position) follows hover, else the selection; its kicker leads with the
  family glyph + name. Keys: `,` / `.` cycle the tabs; the grid keys walk the open tab (pbTierGrid).
- The rack state is `rackTab` (reset per unit); `pbTierCtx(race, cls, equipped, upsWish, tabWish)` returns `tabs` /
  `tab` / `sourceOf` / `famOf` / `borrows`. The old BY FAMILY / BY TIER toggle (ew_rack_group) is gone.
- Job pickers are gone from the builder, the roster wall (no job pill), the MD delver page, the campaign creator
  (`#cccJobSelect`), the shop, the HQ pause menu, the dungeon picker and the secondary-job dialog. Role labels in the
  builder read the race's role (pbRoleLabel = CODEX_CLASS_LABELS[RACE_CLASS[race]]).

## ✦ THE FAMILY COLUMNS (spell picker fix, 2026-10-01, token 20261001-spellpicker-01-cors) — replaces THE FAMILY TABS
mondo: the info panel covered the spells and flickered on hover; "Each spell family should be a column so I can see every
spell a unit has at one time. We dont need to show the tiers anywhere ... Get rid of the crt filter of scanlines ... Where
did the clear button for the spell slots?"
- **Cause of the flicker:** the technique panel sat in an `auto`-height grid row under the rack; a hovered spell's longer
  info grew the row upward over the cards, the mouse left the card, the panel shrank, repeat.
- **TECHNIQUES grid** (`.pb-body[data-tab="tech"][data-panel]`, styles-base.css "THE FAMILY COLUMNS"): columns
  `rack | --pb-side-w`, rows `46fr 54fr auto`, areas `"tech stage" "tech panel" "party party"`. The hero has its own cell
  (stageCx 0.5), the technique panel a FIXED cell under it that scrolls inside. No stats column on TECHNIQUES (they live
  on GEAR / DOSSIER). Sticky notes ride the hero cell, smaller.
- **The rack** (party-builder.js SpellTierPanel, `.pb-rack-cols`): tech bar (slots pips, SP meter, 🎲 RANDOM / ↺ DEFAULT /
  ✕ CLEAR ALL in `.pb-tech-tools`; the bar wraps, it used to clip RST + CLR; "SLOTS FULL" hint), the loadout strip (7 slot
  cards + ALWAYS READY, one row; a slot card shows its SP, ✕ on hover, click removes, ⚙ opens upgrades), then
  `.pb-famcols`: one `.pb-famcol` per `pbRackCols(ctx)` = ctx.tabs minus BORROW unless Adaptable is on. Each column scrolls
  on its own; the grid scrolls sideways when the glass is too narrow (min 136 px a column).
- **The card** `.pb-sc`: category disc, name (2 lines), then the gold SP chip + MP / range / AOE / power, or its own refusal
  (only SP / sealed; a full loadout or a full passive pair is said once in the bar). `.step` adds a gap where the cost goes up.
- **No tiers in the builder UI:** slot numerals, `TIER n` rules, panel kicker / chips, tooltips and the borrow window
  (its tier filter reads 1–4 SP) all show SP only. `pbTierOf` still drives costs and sorting.
- **The glass:** `.ms-crt-forge` hides `.ms-crt-scan`, `.ms-crt-glare`, `.pb-crt-roll`, stops the screen flicker and the
  heavy inset vignette. The type grade wash and the jolt stay.
- Keys: ↑↓ walk a column, ←→ change column (pbTierGrid / pbTierStep are column-based); `,` `.` are gone with the tabs.
- Small glass: ≤1400 px slot cards drop the disc; ≤1180 px the loadout is 4 × 2; ≤680 px tall (phone landscape) cards are
  one line (name + cost), party portraits shrink, notes hide; ≤940 px wide stacks hero / rack / panel / party.
- Not touched: the HQ pause menu's party rack (map.js) still shows tier rows.

## THE ONE BAR COLOUR + THE GRADE COLOURS (2026-10-01, token 20261001-spellpicker-02-cors)
mondo: "for the stat bars, get rid of the different colors ... why is B and S both blue? F red, C orange, B yellow, A green,
S Blue/Silver".
- Every stat bar is one ivory `#e3dcc6`: ui.js `EW_STAT_BAR_C` (inspect card, codex dossier), party-builder.js
  `PB_STAT_BAR_C` (forge pills; zodiac ▲▼ still tints green / red), map.js `_HQ_STAT_BAR_C` (pause-menu party sheet).
  HP / MP / EXP keep their own colours. PB_STAT_LOOK now only gives the ungraded rows their glyph.
- Grade faces live in styles-base.css `.ew-grade.grade-*` (the ONLY drawing path): F red, C orange, B yellow, A green,
  S blue / silver. data.js STAT_GRADE_COLORS / STAT_GRADE_FACE still hold the old hues but nothing draws from them.

## THE MAP REMAKE (2026-11-16, plan + mock-up, waits mondo's OK; nothing built)
mondo: "completely remake the map/directory in the game to reflect the new plan/layout/world map with the districts and plots, like what's actually in the game".
- Why: the map draws one dot per ROOM; a plot-built zone is one room, so its districts and plots never show (pictures `docs/plans/map-remake/today_*.png`).
- The plan, the mock-up pictures, the page and the scripts that draw them from data.js: `docs/plans/map-remake/` (`MAP_REMAKE_PLAN.md` first).
- Already in the data: every plot-built room but Disaster City carries `room.plots.names` = `[plot id, name, district, level]`; nothing in the game reads it yet.
- Open: his answers to the plan's four questions (GO per plot, zone places, what a new save shows, the underground sheet). Board row: claims.md "The map / directory".

## THE MAP (ZONES_PLAN Z3, 2026-09-30, token 20260930-zones-04-cors)
- Area sheet draws a LAYOUT room as its plan: data.js `hqRoomPlan(roomId)` / `hqRoomPlanModel(profile, roomId, hereSpace)`;
  map.js `_hqAreaPlans` (called after `_hqAreaLayout`, non-HQ areas only). Space node ids are `<room>~<space>`; `_hqMapTravel`
  and `_hqMapSpaceCardHtml` resolve them to the room (`planOf`). Lanes are edges with `pts` (sheet units) + `sw` (stroke px);
  `_hqMapSvg` draws them as paths before the plain edges. `HQ_MAP_PLAN_M` = 16 m per unit.
- Ledger: `profile.door.hq.spaces[roomId][spaceId] = date`, written by `_hqPlanTick` (setInterval 400 ms, started in
  `_hqEnter`). Not synced to the server blob.
- Secret links: `hqMapGraph` gives a link door with `secret` (row or end) kind 'secret'; the layout walk and
  `_hqWorldFloorOf` still treat it as a seam. `hqWorldRoutes(cur, { profile })` drops unwalked draughts and shut exits.
- Fast travel: `_hqMapCharted(roomId)` / `_hqMapChartedSite(site)` gate every map GO; `_hqWorldGoRoom(place)` picks the
  anchor if charted, else the first charted room of the place. `EW_HQ_MAP_ALL` still opens everything.


## THE SQUAD DESK (menu + PvP entry flow, 2026-09-30, token 20260930-menu-01-cors)
mondo: "I dont want players to get into a lobby and then spend five minutes assembling their teams." The flow now:
- **Main menu:** the first button reads NEW GAME until a story is on file (map.js `_storyOnFile`: the officer is on file,
  or `profile.storyStarted`, set by `_goToPlayHub` when the building opens), CONTINUE after (`_mmRefreshPlayLabel`, run by
  `_showTitlePage('mainMenuPage')`). ONLINE → ONLINE PVP, PRACTICE → PLAY VS CPU.
- **#squadDeskPage** (map.js block "THE SQUAD DESK" after `_playHubBack`): both battle doors open it first
  (`_openSquadDesk(mode, next)`). Cards = `profile.teamPresets` (the Party Builder archive), newest used first. Online needs
  4+ vessels (a smaller team shows "Needs 4 vessels"); VS CPU takes any (a team of 2 plays 2v2). A team of more than 4
  opens THE PICK (`_sqPickOpen`, keys 1–9 toggle, remembered as `preset.lastPick`). No team → BUILD YOUR FIRST TEAM →
  the standalone forge opens on a new sheet (`window._ewForgeOpen`) and SAVE / BACK return to the desk
  (`window._ewForgeReturn`, party-builder.js `tbSaveTeam` → `_ewForgeSaved`). EDIT on a card opens that team.
- The pick is `window._ewSquad = { mode, teamId, name, slots }` (UI-only, dropped by the main menu). `_ewApplySquad(seat)`
  seats it the way the forge's LOAD does.
- **VS CPU:** the desk goes to the practice terminal with `_hqPreselect.squad` (match-select.js shows YOUR SQUAD read-only,
  team size = the squad, no reserves); `_msConfirm` seats it, draws the CPU and starts the match (no builder; a failed start
  falls back to the builder). ESC on the terminal goes back to the team pick.
- **Online:** the desk → the online hub (squad strip + CHANGE) → Quick Play (mode only; 4v4; the server draws the map) or
  Friendly (the host picks mode + rounds; the map is drawn at random by `_friendlyDrawMap` at room create / mode change,
  sent in friendly-config as before). `_goToQuickPlay` / `_goToFriendlyMatch` open the desk first when no squad is armed
  (DISPATCH's desk in the building).
- **THE READY ROOM** (online.js `_rrOpen`, `#ewReadyRoom`, z 10000 under the loading screen): at room-full the squad is
  copied to `NET._squad`; `_enterOnlineMode` calls `_ewSquadAutoLock` (seat the squad on my seat, `applyPartyBuild(false)`
  after 450 ms). The host auto-starts friendly rooms too (`_tryAutoStartRanked` accepts `NET._squad`). The guest re-sends its
  party on every `host-locked` so a rematch reset order never loses it. Rematch reopens the room and re-locks. Closes when
  `.ls-overlay` appears, the session ends, or the phase turns to battle after setup was seen.
- Fixed on the way: the host stored the guest's `partyNames` array as one String (every guest unit read a single letter).
- Quick Play search is a radar (`.lq-radar`, "THE QUEUE" CSS); match found turns it gold.
- CSS: styles-base.css "THE SQUAD DESK" + "THE QUEUE" (end of file).

## THE TEAM ROOM (Squad Desk backdrop, 2026-10-07, token 20261007-teamroom-01-cors)
mondo: "instead of just a bunch of boxes with their portraits can we make it a room inside the door facility and your team is
just hanging out posing ... a desk and chair and computer and a plant ... a drop down menu or a button or arrows to choose a
different team that would have their portraits (sprites for fallback)".
- **The page** (map.js "THE TEAM ROOM" in the Squad Desk block): one team at a time. The card grid is gone; the bottom dock is
  ‹ the team's plate › + EDIT / NEW TEAM / DEPLOY. The plate (portraits via `_sqFace`, the map sprite as the fallback; a
  bigger team's bench faces dimmed) opens THE LIST (`#sqDrop`, every team with its faces). ← → / the arrows cycle teams,
  ENTER deploys, ESC closes the list then goes back. No key-hint text (the foot is empty; THE PICK's hint line is gone).
  The pick-4 sheet, the deploy beat, the forge round trip and the online / VS CPU hand-offs are unchanged.
- **The room** (three-renderer.js `ThreeRenderer.teamRoom`, "THE TEAM ROOM" before the API return): a small D.O.O.R. office
  drawn on the SHARED board renderer through the post chain (the menu scene's pattern: `enter({host})` / `leave()` /
  `setTeam(slots)`; no second WebGL context). Drywall over an oxblood dado, teal trim, carpet, acoustic ceiling (`_hqMat`,
  the building's sheets, 2 m tiles), catalogue props through `_miscModelInstance` + `_hqPropMatPick` (desk_wedge_a,
  crt_terminal + desk_lamp on the desk top, office_chair, potted_plant, water_cooler, wall_clock), real lights only (a
  hemisphere, the ceiling point light, key / fill / rim directionals, the desk lamp's point light), the box-room AO on, no
  fog. THE GATE (`own: true`) holds the canvas at opacity 0 until the room's own files land (cap 20 s). Members (the
  remembered pick of a bigger team, else the first four; `_sqShownIdx`) use the board's Lambert look and appear only once
  their rig AND idle are in (no T-pose); idles start at random phases, and every 5–9 s one member strikes a library pose
  (`TR_POSES`: castSupport / castHeal / castAOE). heightRatio 1.0 = 1.75 m. The camera frames the tallest member between the
  title and the dock (feet 33 % from the bottom, heads under 74 %) and drifts slightly. 30 fps on EW_PERF_LOW / phones.
  Tunables: `TR_ROOM`, `TR_PROPS`, `TR_SPOTS`, `TR_POSES`.
- **Hand-over:** `_showTitlePage` calls `window._sqRoomLeave` for any other page; the menu scene, the HQ and a battle
  `activate()` each leave the room first. The room refuses while the HQ or a battle holds the canvas (the desk then shows on
  the void as before). `#menuBgCanvas` is hidden while the room is up. CSS: styles-base.css "THE TEAM ROOM".


Follow-up (token 20261007-teamroom-03-cors, mondo: "turn the bloom off and add a ceiling ... make the ui look more like the hud of
the exploration mode ... match the ui theme of whatever the player has selected in the settings"):
- BLOOM: three-post.js `renderScene(scene, cam, opts)` takes `opts.noBloom`; the room passes it, so bloom strength is 0 for
  that draw only (restored in the finally). The player's slider is untouched everywhere else.
- CEILING: TR_ROOM.h 2.7 (was 3.1) so the lid sits in frame; hemisphere ground 0x8a7c6c / 0.7 and the ceiling point light at
  (0, h-0.6, 1.0) light it; the top page gradient is lighter (0.35 -> clear by 16%) so it is not hidden.
- HUD THEME: `#squadDeskPage` joins `#hqPage, #pauseOverlay` in the --hq-* token block (styles-base.css), and the block
  "THE TEAM ROOM — THE HUD THEME" restyles the head, plate, arrows, action rows (gold cursor on the hot one), drop list and
  pick panel as HUD windows, so they follow hud.js HUD_THEMES (data-hud-theme) like the exploration HUD.

## THE WALK IN (Select Your Team, 2026-12-24, token 20261224-teamwalk-02-cors)
mondo: "regarding the characters in the team select, we cant have them like, walk in and walk out of the office? so they dont just
poop in randomly? ... This needs to be a complete AAA experience". Plan + mock-ups approved by his door pick ("dont use those doors, the texture looks
all messed up" = never `leaf_wired_double` here; he took A, the dark wood half-window pair, `leaf_window_medium`).
- three-renderer.js "THE WALK IN" in the team room: two double doorways in the back wall (`_trWall` takes `gaps`), a hallway stub and two swinging
  leaves each (`_trDoor`). `TR_DOOR` / `TR_WALK` = sizes, speeds, gaps. The desk, chair, cooler and clock moved clear of them.
- A team change (`_trSetTeam`): members of both teams stay (or step over), the old ones walk out left (`T.leaving`, then THE BENCH), the new
  ones wait behind the right doors and start one by one, leftmost spot first (`_trInTick`). A body still loading is let by and comes when it
  is in. Pressed again mid-walk: not in yet = back to the bench, in the room = turns for the left doors, asked for again = turns back.
- `m.go` = a member's path (arc length, corners cut by `round`); the walk clip's pace follows the ground (1.4 m/s at 1.75 m). No walk clip = it glides.
- Taller than `fitH` 2.35 m or wider than `fitW`: in past the screen's right edge, out past the left (`_trOffSide`, from the camera's own framing).
- The page closed mid-walk: `_trWalkEnd` puts everyone on their spot. Off: `window.EW_TR_NO_WALK = true`.
- Probe: `playtest_teamwalk.js` (steps the room's clock, draws only the pictures; A= / B= teams, spam + leave checks).

## THE RANDOM TEAM (Squad Desk, 2026-10-26, token 20261026-rndteam-01-cors)
mondo: "When i play vs cpu or online i want an option to pick a random team from the team select menu. Like just a random
button and it shows the random team and then i deploy. Pressing the button again should show another random team each time."
- map.js "THE RANDOM TEAM" in the Squad Desk block: RANDOM in the desk's action row (and RANDOM TEAM under BUILD YOUR FIRST
  TEAM when no team is on file) rolls `_sqRandom` = { id 'sq-random', name 'Random Team', slots, random: true } with SQ_DEPLOY
  members via state.js `randomizePartyIdentities` (one of each unit, 3D-ready races, never a removed race), each slot on
  data.js `raceDefaultKit` (the forge's default), no custom name, default look. A press never repeats the team on screen.
- `_sqPresets()` puts it first (plate stamp RANDOM, foot "Not saved"); no EDIT on it; the TEAMS count and the NEW TEAM cap
  count saved teams only. DEPLOY sends it like any team (VS CPU desk / online hub, ready room, PvP level 100 as usual).
- Never filed: `_sqDeploy` skips lastUsed/lastPick for it; `profile.teamPresets` is never touched. 4v4 <-> 5v5 tops up one
  more random unit / drops the last. `_sqRandomDrop` clears it on desk BACK and whenever the main menu shows.
- THE RANDOM TEAM, KEPT (2026-11-28, token 20261128-teamroom-02-cors; mondo: "When i hit edit after pressing random it goes back
  to the default units, i want it to have the ones that were on this screen"): the roll now HAS an EDIT. map.js `_sqForge('sq-random')`
  sets `_ewForgeOpen = { random: {slots} }` + `_ewForgeFromRandom`; party-builder.js loads those slots on a new unsaved sheet
  (`editingTeamId` null). SAVE TEAM files it as a new team ("Team N"), the desk comes back focused on it and the roll is dropped;
  BACK without saving keeps the roll on the desk.
- THE HIGH CEILING (same day; mondo: "give this room in the team select a higher ceiling so the bigger units can fit"): three-renderer.js
  `_trCeilTick` lifts the team room's ceiling (and its lamp, `_HQ_AO.z`) to the tallest member's REAL top + `TR_ROOM.headroom` (0.6 m),
  never under the old 2.7 m; walls are built `TR_ROOM.wallH` (7.5 m) tall, the floor/ceiling run `front` 12 m so the pulled-back camera
  stays inside. `_trMeasureTop` = a member's own box (non-skinned meshes' boxes + skinned meshes' BONES; a skinned geometry box is bind
  space and read a unicorn 2 m too tall), on show and once a second (late gear). `_trCameraTarget` frames that real top, not heightRatio.
  Probe: `playtest_teamroom.js` (big team shot + RANDOM -> EDIT -> SAVE check).
- THE STILL ROOM (2026-11-28 later, token 20261128-teamroom-03-cors; mondo: "the ceiling keeps changing sizes with the height of the
  tallest unit when i hit random team, it needs to stay the same height the whole time ... The camera keeps zooming in and out"):
  the ceiling and the camera no longer read the team. `_trFixedH()` = max(TR_ROOM.fixedH 5.2 m, roster's tallest heightRatio × 1.75
  (cap 5) + poseRoom 1.2), read once; `_trCameraTarget` frames that height and the widest line-up, so it never moves on RANDOM, a team
  switch or an idle. Measured with `MAXTOP=90 node playtest_teamroom.js` (every member's real top through idles + forced poses):
  Janus 4.32 m, Saturn 3.79, Demiurges 3.72, Giant 3.65, Unicorn rearing 3.40; ceiling 5.225, one camera position over 90 s.
- THE WIDE ROOM (same day; mondo: "the width needs to be extended too, a team with 4 big units the two on the side clip through
  the wall"): TR_ROOM.w 16 m (was 8.4, `w0` keeps the old width so the props keep their corners), fixed. MAXTOP also reports each
  member's farthest reach from the middle: on Janus + both Demiurges + Saturn the outer spots stand at 4.0 m, Saturn's rings reach
  7.74 m, Janus 5.44 m; walls at 8 m. The camera frames the whole floor (xMax = w/2 - 0.3, dist cap 18, front 16 m so it stays inside).
- THE TEAM'S FRAME (same day; mondo: "It should still zoom in if the units are smaller, i just dont want the room to change sizes or
  the camera to zoom in and out constantly with the characters breaths or idles"): `_trSetTeam` works out `T.camFit` ONCE per team from
  each member's heightRatio x 1.75 m (x TR_FIT_TOP 1.3 for wings/halos/poses; side reach x TR_FIT_SIDE 0.6) and its spot;
  `_trCameraTarget` reads only that. Small team = closer camera, big team = further, nothing a member does moves it. Room size stays fixed.

## THE NAMES + THE ONE BATTLE PAUSE MENU — 2026-09-30 (token 20260930-pause-01-cors)
mondo: no random names, a unit is its race until the player types a name, rename in the story pause menu, one battle
pause menu (ESC and the HUD ☰ looked like two, and resuming from ESC ended the fight), no Strike Mode section.
- **Names.** state.js `generateRandomName` is gone; `getDefaultUnitName` returns `''` (empty = the race). battle.js
  `makeUnitsFromBuilds` falls back to createUnit's race label. `isGeneratedDefaultName` also treats the slot's own race
  label as a default. data.js `DEFAULT_PARTY_NAMES` (unused P1/P2 list) deleted. The forge's NAME field shows the
  typed name with the race as its placeholder (party-builder.js `customUnitName` / `resolveUnitName`). Default
  `state.nametagMode` is `'name'` (a nameless unit's name IS its race). One-time wipes: saved team slots
  (profile.js backfill, `p._namesV = 2`) and the story party's non-officer names (data.js hqPartyRecord, `r.names = 2`);
  `hqPartyNormMember` never files a race label as a name; `hqPartySpec` names a new member `''`.
- **Rename (story pause menu).** map.js member sheet: NAME block (`data-party-rename` input, ✎ RENAME, ✕ CLEAR, ENTER
  files it) → data.js `hqPartyRename(profile, id, name)` (18 chars; the race's label or empty = back to the race; the
  officer needs a name and it also writes door.hq.officer.name + the look's name). CSS `.hq-pp-name*` in styles-base.css.
- **The ESC bug.** The pre-match forge stays mounted in #builderOverlay through the battle, and its ESC listener ran BACK
  (`backToModeSelect`) under the pause menu: the fight ended and RESUME landed in the room. party-builder.js now ignores
  keys while `state.phase === 'battle'` or when the forge is not on screen.
- **The battle pause menu** (ui.js `_renderPauseMenu`): one menu for ESC / P / ☰ / START, in the building's frame (the
  `.hq-pause-*` layout + THE HQ HUD PASS tokens, now also defined on `#pauseOverlay`; `bp-*` CSS in styles-hud.css).
  Commands RESUME · PARTY (your units: portrait, LV, HP/MP, statuses; bench + escaped) · MATCH (the scoreboard + awards)
  · STATUSES · SETTINGS (AUDIO · VIDEO · GAME [speed, auto, CPU difficulty] · CONTROLS) · FORFEIT. ↑↓ commands, ←→
  settings pages, ESC / P resume. The Strike Mode block (and `_ewStrikeRebind`) is gone from the shared controls page.

## THE PHONE FIT + THE TOUCH CONTROLS (2026-10-01)

mondo: "mobile controls, like a joystick and maybe some buttons … especially for the exploration mode … the menus are kind
of impossible to navigate on mobile … one finger drag for pan and two for rotate … without changing how it is on desktop".
Everything is gated on `window.EW_MOBILE` / `html.ew-mobile` (index.html: touch + a coarse pointer or a phone UA), so the
desktop page, CSS and mouse / keyboard input are unchanged (the battle's touch gestures change for any touch screen).

- **THE PHONE FIT** (index.html, right after the mobile detection). The UI is laid out for a desktop window; a phone's
  390 px short side cropped every panel. On a touch device the viewport meta is rewritten to `width = deviceW / s,
  initial = min = max-scale = s` with `s = min(1, shortSide / 540)` (screen.width/height, so ONE scale in both
  orientations; iPhone 13 → s 0.722, layout 1169×541 landscape / 540×~920 portrait). The browser scales the page down;
  css px stay css px, so taps, raycasts and the canvas all agree (no CSS zoom). Tablets (short side ≥ 540) are untouched.
  `window.EW_FIT_SCALE` = s, `--ew-touch-k` = 1 / s (`calc(Npx * var(--tk))` = N real px on the glass). Settings >
  Performance > **Screen Fit** (phones only, map.js `_buildScreenFitHTML` / `_ewSetScreenFit`): Small 600 · Normal 540 ·
  Large 470 · Off; stored as `ew_mobileFit`, applied live (`window._ewApplyFit`).
- **THE WALK** (map.js `_hqTouchControls`, three-renderer.js `ThreeRenderer.hq.touch`). `#hqTouch` inside #hqPage (z 19:
  over the stage, under the strip / panels / pause). A floating thumbstick on the left 42% (analog: `touch.pad(ix, iy,
  run)` feeds `H.pad` into `_hqTickWalker` for any-direction walking and mirrors W/A/S/D/SHIFT into `H.keys` for the ride,
  helm, swim and climb; the rim (> 0.9) runs). A one-finger drag anywhere else looks (`touch.look`, mouse gain × the fit),
  two fingers pinch the boom (`touch.zoom`, the wheel's 1.5–7.5 m) and turn with the midpoint. Right thumb: JUMP (SPACE),
  USE (E; glows while the prompt is up), ATTACK / DOOR A / FIRE / FLIP, DOOR B / TURN / SPIN (`touch.fire('a'|'b')` = the
  mouse buttons; on the board both are THE STICK via `touch.stick`), DASH (C; reads DIVE / DOWN in water / at a helm). Top
  right column: GUN (F, only when issued), DOORS (the middle-button wheel: hold, drag, let go), BOARD (B, when issued), 1ST
  / 3RD (V), MAP (M), ☰ (P). Key buttons send real `KeyboardEvent`s on document, so every rule behind a key stays the
  keyboard's (F tap / hold recall included). The layer shows only when the walk runs (not paused, not editing, load done,
  not in a battle, not suspended) and lets go of every held key when it hides. `#hqHints` is hidden on phones; the
  prompt's `[CLICK]` / `[E]` read `[ATTACK]` / `[USE]`. A portrait walk / fight shows one "turn sideways" pill per visit.
- **THE BATTLE CAMERA** (state.js touch handlers on `.map-center`). One finger = pan (as before). Two fingers = ORBIT now
  (the pair's drag turns / tilts like the middle mouse button, the pinch zooms, a twist turns); three fingers still orbit.
  A touch that starts on the HUD (Horologe, panels, buttons, lists) is the HUD's and never drags the board.
- **THE BATTLE HUD on a phone** (ui.js `_applyUIScale`): `--ew-ui-scale` = min(0.72 / fit, h / 590) so the Horologe's
  blades are finger-sized (desktop 0.61 rule left them ~16 real px); `--ew-hud-scale` floors at min(0.56 / fit, h / 700).
  The ☰ on the match plate is a 24 px button.
- **CSS** (styles-base.css tail, all `html.ew-mobile`): safe-area insets for title pages / overlays / the strip / the
  terminal, a thin CRT bezel, `dvh` caps for dialogs / panels / pause cards, touch scrolling on the lists, portrait title
  + main-menu seal fixes.
- Not covered: the Mystery Dungeon hub walker (its own strike-mode input; `ThreeRenderer.hubFreeRoam.setPadInput` exists if
  it is ever wanted) and the editor. Checked in the sandbox at iPhone 13 size (landscape + portrait): menus, terminal,
  forge, HQ walk (stick walks 3.7 m, look turns, JUMP holds SPACE, ☰ pauses and hides the layer), battle start.

### THE BATTLE MOUSE (2026-10-04, mondo)
In a battle: LEFT-drag pans, RIGHT-drag orbits (the old middle-drag job), a plain right click still backs out
(handleBackAction), a plain left click still selects. Middle-drag and right-drag pan are gone in battle; the map editor
keeps right-drag pan + middle-drag orbit. state.js: the left pan arms on mousedown over the canvas/#boardStage and only
starts past BATTLE_PAN_DRAG_PX (6 px); the click after a real drag is swallowed by a window capture listener. A press on
the active unit's tile that starts drag-to-move (ui.js window._ewDragMoveActive) never pans. Hints: hud.js hints bar,
ui.js pause-menu keybinds + camera help. Touch and exploration untouched.

## MOVE MODE → QUICK MENU (2026-10-05)
mondo: clicking the Cube or another unit while Move is armed must open its quick action menu. Root cause: the
2026-09-19 "MODE HOLDS" rule in battle.js clickTile answered a unit-sprite click in move mode with "Pick a highlighted
tile" (and an occupied tile with "That tile is occupied"); the Cube tile fell through to move-towards/doMove. PR #94's
left-drag pan was NOT involved (it only swallows the click that follows a >6 px drag). Now `_moveClickMenuTarget`
(battle.js) picks a unit (its sprite, or its tile when that tile is no legal landing) or a Cube/turret tile, and
`_exitModeAndShowUnitMenu` / `_exitModeAndShowTileMenu` drop the mode and set the same anchors the no-mode click sets
(`_enemyActionTargetId` for any other unit, ally or enemy; `_tileActionTarget` for object tiles). Fogged tiles never
open a menu. Empty tiles still hold the mode. online.js guest wrapper uses the same helpers (viewer-local UI).

## THE QUICK-CAST AIM + PREVIEWS (2026-10-05, mondo)
"it doesnt show aoes that can hit them ... its just the center tile isnt on them", "i need to see ricochet damage",
"if its an aoe it doesnt show its aoe preview when i hover on it in the tile quick action menu".
- battle.js `isTileAoeSpell` (aoe / aoePull / tile-aimed cross) + `findBestAoeAimForTarget(unit, spell, tx, ty,
  {castFrom})`: legal centres from getSpellRangeTiles whose footprint covers the clicked unit; most visible enemies,
  then fewest allies, then nearest the victim. Memoized ~300 ms (the HUD rebuilds the menu every render).
- hud.js `_computeEnemyActions`: tile AoEs use it for in-range rows and for a MOVE→CAST search over walk/jump tiles
  when no approach puts a centre on the enemy. Rows carry `aim` + `aimFrom`; `_fireEnemyAction` casts at `aim`
  (re-picks if the caster ended elsewhere; a guest keeps the row's aim). Hover preview + nameplate forecast read the
  same aim (`_hoverActionForecast.aim` → ui.js forecastOnUnit 5th arg).
- ui.js `drawForecastChain`: forecast hits tagged bounce / chain / fork / split / splash get a crimson plate off the
  footprint (overlays `spellChain` normal aim, `actionPlanChain` quick menu; styles in three-renderer.js) and a
  crimson hop arrow; badges carry ↪ RICOCHET / ⚡ CHAIN / ⑂ FORK tags. The quick-menu hover now also renders the
  forecast badges (cleared in `_clearMoveArrowPreview`).
- Tile quick menu spell rows: hover calls `updateAoePreview(tx, ty, {unit, spell})` (new `ov` arg, also on
  updateIntentPreview) = the armed cast's footprint + forecast; hover-out clears it.

## ✦ THE VIEW CLICK (2026-10-06, token 20261006-spell-select-01-cors)
mondo: clicking an equipped spell to see its upgrades unequipped it (and dropped its upgrades). Now, in the forge rack
(party-builder.js SpellTierPanel): a click on an equipped card or loadout slot that is NOT the selected one only selects it
(the technique panel + its ⚙ upgrades show); a second click on the selected one takes it off. The loadout slot's ✕ is a
real button (styles-base.css .pb-ls-x lost pointer-events:none) that removes in one click. Passives / gear / training cards
share the same card, so they follow it. The HQ pause rack (map.js) lists every equipped spell's upgrades at once, so it
keeps its one-click toggle.

## THE CINEMATIC CAMERA + THE MAP SHOTS (2026-10-06, token 20261006-cinecam-01-cors)
mondo: "a cinematic cam mode where i can move the camera around the map and take screenshots or screen record ... a
screenshot of each map or arena so in the map select it can show the location in the background ... a cinematic pan ...
eventually ... cutscenes". Built in, no Theatre.js: its timeline editor (@theatre/studio) is AGPL, stalled since 2023 and
React-heavy; a keyframe path on three's own CatmullRomCurve3 does the pans and zooms and is the cutscene format.
- Code: three-camera.js `EWCine` (window.EWCine). three-renderer.js hands it the camera just before the draw
  (renderFrame after ThreeCamera.sync; _hqFrame in place of _hqTickCamera) and calls `EWCine.after(canvas)` right after the
  draw. In the building `_hqEditing(H)` is also true while it is on (`_hqCine()`): the walker stands, the room's keys and
  mouse stand down, a lost lock is never the walker's ESC.
- Open: CAMERA in either pause menu (map.js _HQ_PAUSE_CMDS, ui.js _pauseCmds) or F8. Leave: F8, ESC with the mouse free, EXIT.
- Fly = the editor's creative keys (WASD/arrows, SPACE up, SHIFT down, click or E captures the mouse, wheel = speed);
  Z / X lens. P photo (PNG, canvas size), M map shot, R record, K add key, BACKSPACE undo key, ENTER play path.
  The panel (buttons, SPEED / LENS sliders, SECONDS PER KEY) shows only while the mouse is free. No hint text.
- HUD: every page layer over the canvas (the canvas's ancestors' siblings) gets opacity 0 while on; stills and video read
  the canvas only.
- Stills/video read the canvas right after the draw through a 2D mirror (WebGL and WebGPU alike). Video = MediaRecorder on
  the mirror's captureStream(60), ≤1920 px long side, 16 Mbps, silent, MP4 if the browser records it else WebM.
- Path: keys {p:[x,y,z] METRES (world / unit; battle unit = tileSize/2), yaw, pitch, fov, s = seconds to the next key};
  localStorage `ew_cine_path:<hq|battle>:<room or mode>`; COPY PATH = the JSON; `EWCine.play(path, {record, onEnd})` flies
  it (one ease-in-out over the whole flight). Story cutscenes should call that.
- MAP SHOT: 1600×900 JPEG (centre crop) named `<site>.jpg` (hqSiteId: an arena and its full site share one). Saved to
  IndexedDB `ew_mapshots` (this browser's map select shows it at once) and downloaded; mondo uploads it to R2
  `Assets/MapShots/<site>.jpg` so every player sees it. match-select.js `MapShot` = `.ms-crt-shot` inside the tube's
  glass at 0.42 opacity (styles-base.css), fetched with the ?v= token; none = nothing drawn.

## THE THREE STEPS, the map selection (2026-12-21, token 20261221-mapsteps-01-cors)
mondo: "the locations on the left side in a single column list, and that map's screenshot (currently in the background) on the
right side and it changes based on what map you are hovered over/selected". He picked mock-up D of four
(`/mnt/project-files/map-select-layouts/`).
- match-select.js FULL variant only (the SITE variant, a site's own console, is unchanged and keeps the faint picture behind
  the tube). Body = `.ms-tty-full.ms-tty-steps`, two columns:
  - left `.ms-tty-stepcol`: tabs `.ms-tty-tabs` (1 LOCATION · 2 MODE · 3 SETTINGS; state `step` = site / mode / conf). LOCATION =
    presets, the search + ARENA MAPS + SIZE filters, then one line a site (`SiteRow` = `.ms-tty-row.ms-tty-siterow` inside
    `.ms-tty-cards.ms-tty-sitelist`: the name, the cut a click would play). MODE = the old mode rows. SETTINGS = the old form.
  - right `.ms-tty-shotbox`: the picture (`MapShot` with `box` = `.ms-tty-shot`, full brightness; no picture on file = the
    board's own grid, `.ms-tty-shotnone`) and the plate `.ms-tty-plate` (name, status, MODE / TEAM / BOARD / ROUNDS, the mini
    board, a SITE FILE chip). The picture and the plate show the row UNDER THE POINTER (`hoverIdx`), else the picked site.
  - The site file (stamp, summary, the stabilization checklist, the crossings) was the middle band; it now opens over the
    picture from the plate's SITE FILE chip (`.ms-tty-band.ms-tty-fileover`, so the theme's hidden words stay hidden).
- THE LOADING CIRCLE (12-21, token mapsteps-02; mondo: not the board's grid while it loads): `MapShot` box mode shows `.ms-tty-shotload` (a
- THE RETAKE (12-21, mondo: "the units are too small in the screenshots", since THE BIG BODIES): all 39 pictures on R2
  `Assets/ui/mapshots/` retaken from a real VS CPU match on each map (bodies 1.4x, camera on the player's spawn lane pulled
  0.3 toward the board's middle, zoom 1.7, tilt 42, page layers hidden, 1600x900 JPEG q88). The old pictures are kept in
  `/mnt/project-files/map-select-layouts/old-shots/`. Traps met taking them: start only after `hqArenaOf(mode).ready` (else
  bodyScale latches 1); seat 2 must not be `local` (a hot-seat match shows the ACTIVE seat's fog, so the player's team
  vanishes when the enemy acts first); `camera.moveTo` needs `_allowZoomChange` + `_bypassCap`, and the camera takes over
  10 s to settle in the cloud. Hollow Earth's board reports bodyScale 1. The Haunted House's lane is under trees.
  three-camera.js `mapShotUrl` order is now: a shot taken in this browser since the retake (IndexedDB key `v2:<site>`),
  else R2, else this browser's older shot (key `<site>`, kept): a browser holding its own old shots sees the new ones.
  turning circle) until `EWCine.mapShotUrl` answers; the grid `.ms-tty-shotnone` stands only for a site with NO picture on file.
- Foot: the summary line is the SITE variant's only (the plate carries it); NEXT: MODE ▸ / NEXT: SETTINGS ▸ walks the tabs;
  CONFIRM works from any tab.
- UI Maker: the selected site row wears a bar (blue, as the battle COMMAND menu) and the theme's "Selected grows" still
  applies: the list pads each side by half the growth (`--uim-sel-grow`) so a grown row is never cut. Pieces `msites` /
  `mcards` now point at the list, `mmodes` at the left column while its MODE tab is open; `mband` = the site file overlay.
  The UI Maker's own still sample of this screen (hud.js `match:` markup) is the OLD three-column layout, not redrawn yet.
- Harnesses click `.ms-tty-siterow` for a site; a mode row exists only while tab 2 is open (they fall back to the mirrors).

## THE RETAKE, 12-25: `shoot-mapshots.js` (the tool)
`node shoot-mapshots.js --out shots/mapshots [site…]` (server running) starts the cut the desk opens on for 5v5 (11 x 11, else the site's own 5v5 size),
waits out the loading card, shoots player 1's corner at zoom 1.5, tilt 42, 1600 x 900 JPEG, and prints every cracked-paving sheet still in the scene.
Then `node sync-zip.js --put <file> Assets/ui/mapshots/<site>.jpg` BEFORE the merge (it writes the ASSET_MANIFEST.json row). Run it for a map in the PR that
changes how the map looks: the picture is not live, it goes stale. About 2.5 minutes a map in the cloud; at most two at once (memory). `--mode <map id>`
shoots another cut (the 12 x 12 of a site: `prebuilt_giza_delta`), `--zoom` pulls back. Each PvP remake thread took its own map's picture.

## THE SHOT RECORDER (2026-10-18, token 20261018-shotrec-01-cors)
mondo: "a tool that snapshots/records the current camera orientation for clicking on a unit and facing towards them ...
frame the shot myself for different scenarios like being in the air and the target on the ground or vice versa or far
away vs close ... let me export them all at once so you can take it and apply it".
- Code: three-camera.js `EWShots` (window.EWShots; the panel, the free framing, the store, the export) + battle.js
  `window._ewShotRecApi` (pair(): the last target pick `_shotRecPick`, set at the top of `_tpsTargetShot`; bodies via
  `_menuCamBody`; autoPose(): `_menuShotPose`; reframe(); place()/lift() staging). three-renderer.js renderFrame calls
  `EWShots.frame(cam)` after EWCine.frame (only while FRAME IT is on) and `EWShots.after(canvas)` after the draw (the picture).
- Open: SHOTS in the battle pause menu (ui.js _pauseCmds) or F7. Panel docks top-right.
- FRAME IT overrides the THREE camera each frame (the board rig is never touched, so stopping hands the game's camera back
  as it was): orbit pivot, yaw/tilt in the rig's convention, distance, lens. LEFT-DRAG orbit, RIGHT-DRAG / SHIFT pan, WHEEL
  dolly, SHIFT+WHEEL lens, WASD pivot, R/F height, Q/E orbit, T/G pitch, Z/X lens, ENTER record, ESC stop. Sliders mirror it.
  GAME SHOT = the menu camera's own solve (in FRAME IT) or the game re-framing the pair (outside it).
- RECORD SHOT: `framed` (eye, gaze, lens, swing off the caster→target line, pitch, eye/look offsets in the pair frame,
  look fraction along the pair, distances, both bodies' feet/head on screen, `moveTo` rig terms) + `scenario` (gap,
  height gap, who flies, kinds, menu, spell, mode/site) + `game` (the same numbers for _menuShotPose) + a 400 px JPEG.
  `source` = framed | game. TRY re-applies a shot's swing/pitch/look point/distance/lens to the pair on screen now.
- MOVE UNITS (VS-CPU only, not online): click a unit then a free tile (no AP, no arrival effects); ▲/▼ lift a flyer 0-4.
- Store localStorage `ew_shot_rec_v1`; EXPORT ALL = `EW_CAMERA_SHOTS_<stamp>.json` (conventions block inside).
  Viewer-local, nothing relayed. Browser-checked (WebGL, TDM): game-shot record matches the solver within ~1°.

## THE UI MAKER — phase 1: the theme engine + the editor screen (2026-10-08, mondo, token 20261008-uimaker-01-cors)
mondo: "a ui editor that lets me customize all uis and menus and follows the themes in the settings ... set different uis
to different menus or huds ... shapes of panels like squares or beveled or round or circular or even diamond ... outlines
or gradients or even material ... a 9 slice that can be reused ... the match select screen has a totally different feel".
All of it lives at the END of hud.js (one IIFE, "THE UI MAKER"); `window.openUiMaker()` opens it (Settings → Display →
🎨 UI MAKER under the HUD Theme row, the same row in both pause menus, the world editor's 🎨 UI top-bar button).
- **Themes are data.** `HUD_THEME_TOKENS` (hud.js, next to HUD_THEMES) holds the six built-in token sets as JS (the CSS
  blocks in THE COLOUR PASS stay). A custom theme = structured `colors` (→ the --ew-* tokens + `--uim-accent/-good/-bad/
  -well`), `skins` per ROLE (panel, head, button, buttonSel, chip, chipOn), `text` (body font, title font, caps, spacing,
  shadow/outline/glow). `UIM_PRESETS` ship five read-only ones made with it (Gilded, Steel, Oak & Brass, Phosphor =
  the terminal as a theme, Crystal Glass). Store: localStorage `ew_ui_maker` {themes, slices, assign}; viewer-local,
  nothing relayed (like HUD_THEMES). HUD_THEMES gets the presets + customs appended, so the Settings picker lists them.
- **Skins = baked 9-slices.** `bakeSkin` draws a shape (square, round, pill, bevel, notch, tab, scoop + the whole-box
  hex, diamond, circle) with fill (solid/gradient/radial/material/none), a terrain texture as MATERIAL (Assets/Sprites/
  terrain/*.png, CORS-readable; blend + strength), outline + inner rim, bevel light/shade, gloss, glow, drop shadow on a
  canvas (2× px), and applies it as `border-image: url(png) <slice> fill / <w> / <outset> stretch`. The box keeps its
  size (border-image-width ≠ border-width); the shadow/glow ride the OUTSET. A skin can instead point at a saved
  9-SLICE (`db.slices`: an uploaded image (≤512 px), a game texture, or "Save this skin as a 9-slice"; cuts t/r/b/l in
  image px, display scale, outset, stretch/tile, fill middle) — reusable by any role of any theme.
- **Surfaces.** `UIM_SURFACES` = every themed screen: scope + role selector lists. `native` ones already read the
  tokens (Battle HUD, Victory/defeat, Exploration HUD, Battle pause, Squad desk) and only get skins + text. The rest get
  a generated THEME PASS that paints their roles from the tokens (PAINT): Match select (the CRT's --ph-* mapped onto
  the theme, bezel/scan/glare hidden, the glass = a plate), Party builder forge (same), Settings + every .pm-* settings
  row, Codex/shop/library/tutorial, Online lobby, Dialogs, Battle pop-ups (inspect card, weather tip, banner) — all
  default to the Settings theme; Main menu + play hub, Loading screens and the World editor default to ORIGINAL LOOK.
  The MENUS tab assigns any theme (or Original) per surface (`db.assign`).
- **One sheet.** `UIMaker.apply()` writes `<style id="ew-ui-maker">` last in <head>: `:root:root {global tokens}` (also
  fixes the HQ falling back to Classic Blue after a battle unmounted the hud sheet), then per surface its scoped tokens
  (when not the global theme), its pass, its skins (`:root:root` prefix + !important). Adding a screen = one
  UIM_SURFACES row. Not themed yet: Profile / Leaderboard / Community Maps (React inline styles), the 3D nameplates,
  the party dock SVG, the campaign/challenge pages.
- Next (phase 2 per the plan): more presets, per-element layout editing (move/resize/hide HUD pieces).

## THE UI MAKER — pass 2: the old-school designer's kit + a UX pass (2026-10-08, mondo, token 20261008-uimaker-02-cors)
Ask: "what would a veteran old school ui designer want from this tool that it doesnt have now? Add those features ... make sure it is easy to use and looks well, UX." All in hud.js (the UI Maker IIFE at the end).
- **Skin engine:** a `pixel` shape (stepped corners); `s.pixel` = PIXEL SIZE 1-4 (skinGeom rounds corner/outset/middle and line widths to multiples of N, bakeSkin draws at scale 1/N, the rule gets `image-rendering: pixelated` with `> *` reset to auto; `_pixelCss` holds those border-image strings; a 9-slice with `crisp` joins it too); `s.dither` 1/2 = Bayer 4x4 ordered dither to 15-bit / 12-bit after the bake (PNG, not webp); fill kind `corners` (c1 TL, c2 TR, c3 BL, c4 BR, a 2x2 canvas scaled bilinear: the four-corner window).
- **Text:** effects `hard` (1px 1px 0 #000) and `hard2` (2px).
- **MOTION (per theme, `t.motion` {open, ms, cursor, bob}, motionOf()):** window open animation on each surface's panel role (`uim-pop/stretch/unroll/wipe/fade` keyframes in the generated sheet, `scale`/`clip-path`/opacity, fill-mode backwards; `noAnim` on battlePop + loading so the banner's own animation stays). Menu CURSOR glyph via the surface's `cursor` pseudo list (pause + exploration pause `.hq-pause-cmd` ::before, match select `.ms-tty-row.sel > em::before` with `cursorPre`, the preview); bob = `uim-bob` on `translate`.
- **HUD LAYOUT (`db.layout[id]` {x, y, s, o, hide}, UIM_PIECES):** exploration area name / hazard pay / party portraits / prompt / toast; battle command menu (no hide) / scoreboard / match info / party dock / spell description bar / minimap / centre banner. `layoutCss()` emits `translate`/`scale` (compose with the pieces' own transforms), `filter: opacity()`, `display:none`. Layout tab = sliders per piece; ARRANGE ON SCREEN (`arrangeOn`, also `UIMaker.arrange()`): html.uim-arranging hides the maker + #pauseOverlay/#hqPause/#settingsPage, a box per piece on screen (rAF re-measure), drag (8px snap, Alt = free; live inline translate, sheet on release), wheel = scale, arrows nudge (Shift 8), right-click hide, double-click reset, grid + TV safe area (5%), Esc/Enter = done.
- **Presets:** Corner Blue (four-corner blue, white rounded frame, hard 2px text, stretch open, ☞ cursor), Pixel Black (pixel corners at 2x, DotGothic16, ▶), PS1 Grey (strong dither, bevel, unroll).
- **UX:** top bar = open theme + tags, Undo/Redo (Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y; whole-theme snapshots, a drag = one step), Use in the game, Done. Built-ins/presets edit through a DRAFT: the first change makes "<name> copy" (and if it was the game's theme the copy becomes it, syncPickerRows first or setHudTheme rejects it). Click any part of the preview to edit that role (dashed pink highlight); preview zoom 1-3x (`zoom`), Replay open, a message-window mock. Every slider has a number box, every colour a hex box. Skin sections collapse (`<details>`, UI.shut). Copy/Paste skin, Use on every role, Reset. Colours tab shows ink-on-plate contrast. Save file / Load file (.ewtheme.json) next to copy/paste text. 9-slices: link cuts, crisp pixels, game textures from a dropdown. Keyboard: a window capture listener eats keys while the maker is open (game hotkeys stay quiet).

## THE UI MAKER — pass 3: the live view, the dodging panel, the hero section (2026-10-16, mondo, token 20261016-uimlive-01-cors)
Ask: "in the ui editor with the layout and menus sections it would be nice to [see] what i am editing like with arrange on
the screen. but arrange on screen has a box that has the controls but it doesnt go away and its on top of the very hud
element i want to adjust. Also i want to be able to adjust and change the horologe hero section. just make the entire ui
editor better and more robust". All in hud.js (the UI Maker IIFE).
- **LIVE VIEW** (`liveOn(mode)` / `liveOff`, `UIMaker.live('layout'|'menus')`, `UIMaker.arrange()` = layout): the
  LAYOUT ⧉ and MENUS ⧉ tabs no longer render in the editor's columns; the maker hides (`html.uim-live`) and the real
  screen shows. LAYOUT also sets `html.uim-arranging` (hides #pauseOverlay / #hqPause / #settingsPage over the HUD).
  Layout boxes: pink = on screen, blue = a stand-in for a piece that is not up (where it was LAST SEEN, localStorage
  `ew_ui_maker_seen` via `noteSeen`/`ghostRect`, re-dressed in the current move + size; else `UIM_PIECES[].def`),
  orange = pushed off the screen (box clamped to the edge so it can be grabbed). "Not up now" picks which group's
  stand-ins show (Auto = the group on screen). Smaller boxes sit on top (z by area), so a piece inside a piece stays
  clickable; the parent's tag sits right (`tagRight`). Drags keep 24 px of the piece on screen. Menus boxes (cyan):
  every UIM_SURFACES scope that is up; a whole-screen layer boxes its panel/head role elements instead; a menu not up
  shows a mini preview in the theme it wears (the dock holds the only #uimPreview while live; the editor's middle
  column is emptied).
- **THE DOCK** (the controls box): moves itself only when it would cover the selected piece (`dodge`: best of 8 edge
  spots, fewest other boxes covered, furthest from the selection; top right on ties), fades + lets clicks through
  while a piece is dragged (`.busy`), drags by its bar, folds (F / ▾), Peek (hold Space or the button) hides boxes +
  dock. The selected piece's controls sit above the piece list. Keys: Tab / Shift+Tab next piece (or menu), arrows
  nudge (Shift 8), + / − size, H hide, R reset, Esc / Enter back to the full editor.
- **THE HOROLOGE HERO SECTION**: new pieces `hero` (.hrlg-side) and `cmds` (.hrlg-panels) beside `rig` (both noHide,
  grow from the bottom-left corner). `db.hero` = { w, watch, gap, face clock|portrait|dial, glow, header, hide: {watch,
  chips, name, sub, types, vitals, ap, items, mats} } → `heroCss()` in the layout sheet (same in every theme). New
  skin ROLE `hero` (battle surface roles.hero = .hrlg-side, drawn after panel so it wins; off = wears the panel skin;
  `fixTheme` gives every stored / imported theme the role). The preview shows a hero mock (`HERO_MOCK`).
- **Robustness**: layout + hero CSS ride their own sheet `#ew-ui-layout` after `#ew-ui-maker` (`applyLayout`; a drag
  rewrites only it, no inline styles React can lose). Layout, hero, per-menu themes and the Settings theme are UNDO
  steps (`snapLayout`, one step per drag, none for a plain click). The store is sanitised on load (bad layout numbers
  dropped, broken themes skipped, missing skin parts filled).

## THE UI MAKER — pass 4: health bars, the Horologe's look, the hero outside its panel (2026-10-16, mondo, token 20261016-uimbars-01-cors)
mondo: "let me change how the health bars look and what gets a normal health bar and what gets a circular one. also i
dont see the same options for the horologe menu as all the other stuff, like why cant i change its panel's shape and
corners and colors ... i want to have the hero portion outside of the panel but still have the panel for below."
- HEALTH BARS: a third live-view mode ("Bars" in the panel bar, "Health bars ⧉" tab in the full editor). db.bars =
  { place: { hero | turns | dock: 'bar' | 'ring' | 'both' }, look: { shape, h, fill, seg, hp, foe, lowOn, low, mp,
  track, frame, frameW, glow, wave, nums, labels, ring, caps } }, same in every theme, undoes with the layout. The CSS
  is hud.js barsCss() in the #ew-ui-layout sheet; an untouched setting writes nothing, so the defaults leave every bar
  exactly as it was. Every place draws BOTH shapes and the sheet swaps them: the watch ring (HorologeHub g.hrlg-hring,
  HP r109 / MP r102.5, inline display:none) + .hrlg-vnums (the numbers when the bars give way to the ring);
  PartyPortrait .ew-pp-bars; map.js _hqFillDock .hq-dock-bars. Low HP (≤30%) = .low on .hrlg-vrow.hp,
  .hrlg-thp-fill, .ew-pp, .hrlg-hring (the dock already had it); enemy target fills carry .foe; the XP row is
  .hrlg-vrow.mp.xp. Target rows + the quick look are bars only. (Name plates: see pass 5.)
- THE HOROLOGE'S LOOK: picking the hero section, the command panels or the command menu in the Layout view shows the
  full skin editor (shape, corners, fill, frame, light, retro, 9-slice) for the theme the battle HUD wears, by role
  (Hero section / Windows / Command rows / Selected row), plus that theme's colours. A built-in or preset turns into
  the player's copy on the first change; materialize() now also re-points db.assign entries to the copy.
- HERO OUTSIDE THE PANEL: db.hero.split + out ('watch' | 'name' | 'vitals') + splitGap + pad. hud.js _hrlgSide
  renders the column as .hrlg-side.split > .hrlg-side-top + .hrlg-side-low (HorologeMenu re-renders on the
  'ew-uim-hero' event); heroCss strips the column's plate and the low part wears the Hero skin (else Windows; both
  roles list .hrlg-side-low), else the plate tokens. The title bar is off while split.

## THE UI MAKER — pass 5: the hero's parts move freely, flat hero bars, name plates in Health bars (2026-10-16, mondo, token 20261016-heroparts-01-cors)
mondo: "i want to rearrange the elements like i want to have the health bars right under the portrait and clock or a
little on it ... move that stuff around and move it all in and out of the panel. also that health bar is a pill
looking thing when it should be like the other health bars or let it be a preset as well".
- HERO PARTS: db.hero.order (ids watch, chips, name, sub, types, vitals, ap, items, mats, tools), db.hero.where
  { id: 'out' }, db.hero.nudge { id: { x, y, s } }. Untouched = the plain column. Once customised, hud.js _hrlgSide
  wraps each part in .hrlg-part-<id> in that order; runs outside float as .hrlg-side-top, runs inside become
  .hrlg-side-low panels (several if the order alternates). nudge: x = translate, y = margin-top (parts below follow;
  negative pulls a part onto the one above, e.g. bars over the watch), s = zoom. Layout view: the hero's Parts list
  (▲▼, In panel / Outside, show) + green boxes on screen per part (drag, wheel = size, arrows after a part click).
  PR #229's split/out flags convert to where on load (heroLegacy).
- HERO BARS: the rounding pass no longer rounds .hrlg-vbar/.hrlg-vfill/.hrlg-vspend (flat like the name plates);
  Health bars > Shape > "Hero bars" picks their ends on their own (Pill = the old capsule).
- NAME PLATES: three-renderer.js .tp-bar plates are DOM, not canvas (pass 4's note was wrong); the Health bars look now
  reaches them (colours, ends, track + frame; not thickness). Place row "Name plates" (bars only).

## THE UI MAKER — pass 6: text, font, colour and tilt options for a Persona 5 look (2026-10-16, mondo, token 20261016-textstyle-01-cors)
mondo (with a Persona 5 command-menu shot): "more customization options in the ui editor to allow similar stuff. more
text and font and color options ... lets make it as robust as we can with the stuff we have available." No fonts or
art downloaded.
- FONTS: 12 system stacks added after the Google ones (Impact, Arial Black, Arial Narrow, Helvetica, Futura, Trebuchet,
  Verdana, Times, Didot, Palatino, Copperplate, Lucida Console), each with fallbacks.
- TEXT (theme.text, defaults in TEXT_DEF / textOf; '' / 0 / 1 = the old look): weight + titleWeight, italic +
  titleItalic, titleSize + rowSize (zoom; rows zoom their children so the padding stays), tcase ('' / upper / cap /
  lower / none; old caps:true still reads as upper via caseOf), effect gains 'offset' (offX/offY), effectColor,
  outlineW (outline ring of 16 shadows above 1px), glowR, shadow2 + s2x/s2y (a second solid copy under the effect:
  outline + red offset = the P5 letters). Colours: titleInk, rowInk, selInk (words only; the frame keeps sel),
  firstInk. Lettering: bigFirst (::first-letter em on titles, header first child, and rows when bigRows), titlePlate
  (a colour box behind the title words), titleSlant (skewX), titleTilt (rotate). Text tab is now 5 sections.
- Title / header / row text rules use preHi() (:not(#uim-hi) x2) so they beat the body-font rule; before, a scope
  with an id (#reactHudRoot *) beat the class titles and the title font never showed in the battle HUD with a body font.
- Battle surface gained labels / selLabels (.hrlg-blabel) because the row words sit below the row's first child.
- MOTION > Tilt + slant (theme.motion): rowTilt (rotate) + rowAlt (every other row the other way: x:nth-child(even),
  or :nth-child(even) > x:only-child for the battle blade body), rowSlant (transform skewX) + rowUpright, selTilt +
  selGrow (rotate/scale on buttonSel), panelTilt. Uses the rotate/scale properties so layout translate/scale stay.
- SHAPES: Shard (a torn card, size = skew) and Jagged (a burst, size = spike depth), both whole shapes.
- PRESET "Red & Black" (p_redblack) shows them together. Checked in headless Chromium: preview, the real Horologe
  command rows, editing a preset into a copy.

## THE UI MAKER — pass 7: screen stand-ins (2026-10-16, mondo, token 20261016-standins-01-cors)
mondo: "i cant see the screen i am editing unless i am on that screen in the actual game. but i cant access the
pause/settings menu from the party builder or match select ... ideally it would just show me the screen i am editing".
- UIM_SPECIMENS (hud.js, before UIM_PREVIEW): one markup string per UIM_SURFACES id (all 15), captured from the real
  screens in headless Chromium (real classes, real labels, sample rows), stripped of scripts/handlers/inner ids
  (battle keeps its SVG defs ids renamed uims-*; results keeps #mainMenuBtn; lobby keeps #friendlyMapSelect).
- mountStage(host, surfaceId, themeFn, onPick): an iframe (1280x720, scaled by fitStage) holding a copy of every page
  stylesheet (stageSheets; the UI Maker's own sheets left out) plus #uim-stage-css = stageCss(S, T): tokens +
  surfaceCss for that ONE surface and theme, with its own skin vars. apply() refreshes every mounted stage. Lives in
  its own document, so game scripts (getElementById, _watchPhaseForHud) never see it and ids never clash.
- The battle HUD's sheet (#reactHudHideStyles) is removed outside a battle, so its text moved into _hudHideCss() and
  stageSheets adds it when missing.
- Full editor: SCREEN picker in the preview bar (Sample windows or any screen); the stand-in wears the theme being
  edited; clicking a part opens that role in Skins (stagePick, :hover parts ignored).
- Menus live view: a picked menu that is not on screen gets a full-screen stand-in behind the dock (.uim-stand,
  z 10059) in the theme it wears (liveStand); its windows feed A.rects so the dock dodges them; Space peeks.
- To refresh a specimen after a screen's markup changes: capture the real screen's outerHTML headless (strip
  handlers, ids, canvases; trim lists) and replace its string.

### UI Maker pass 8: the hero clock (2026-10-16, mondo: "add the little rotating dashed lines around the enemy turn clock icon ... to my current unit's clock+portrait ... restyle the clock ... resize how big the portrait is")
- The Horologe hub SVG now ends with circle.hrlg-halo (r105, dasharray 3 4, the turn icon's ewPpHalo 9s spin, stroke
  var(--hfc)). Default on. When the health ring shows (bars place ring/both) and Distance is left at 105 it moves to 116.
- Hub parts got classes for styling: hrlg-face / hrlg-rim / hrlg-inrim circles, hrlg-ticks, hrlg-nums (hrlg-rom
  numerals, hrlg-dia diamonds), hrlg-cap. Extra clipPaths hrlgClipSquare / hrlgClipDiamond / hrlgClipHex.
- db.hero keys (HERO_DEF): halo, haloStyle dash|dot|long|solid, haloSpeed (s, 0 = still), haloDir cw|ccw, haloGap
  96-140, haloW, haloColor; pShape circle|square|diamond|hex, pSize 0.4-1.8 (portrait group scale, x1.7 in Portrait
  face), pZoom (image inside the frame), pRing (bold inner frame); nums all|roman|dots|none, ticks, hands, rim,
  faceColor, clockColor (sets --hfc for the hub). clockCss(H, hub) writes them; CLOCK_LOOKS = the Look buttons
  (Classic, Clean, Ticks only, Numerals only, Bare).
- Dock: Layout > hero piece > "The clock", "The portrait", "Turn halo" (clockForm). data-dk heroset (key:value) and
  clocklook; colour rows use data-optc so unticked = the old look.
- Halo distance uses the CSS `scale` property (not the CSS `r` property, kept off for browser safety) with stroke-width divided back.
- The battle stand-in specimen predates this pass (no halo there); recapture it if it matters.

### UI Maker pass 9: icon rows, reserves, party portraits (2026-10-16, mondo: "let me change the vertical spacing between the turn clock icons ... Take the reserves out of the turn clock and let me place them separately ... what if i want them stacked vertical? ... i want the health bars to be underneath just like everywhere else and i dont need a panel for it")
- db.icons (ICONS_DEF, iconsOf/iconsTidy/iconsCss, part of the layout undo + "Reset the whole layout"): tcGap (px between turn
  order icons, -20..40; the sheet writes --tc-gap on .ew-turn-col, TurnColumn reads it in measure() and uses it for the gap
  and the fit maths; below 0 = negative margins via --tc-neg); dockDir row | col | colup; dockGap; dockTag none | under | panel.
- The reserves + the escaped left the turn column: TurnColumn returns a Fragment, the column plus .ew-reserves-box (absolute,
  right 12 bottom 12, scaled from its bottom-right). New UIM_PIECES row 'bench' ("Reserves"). The column's fit no longer
  reserves height for them.
- Exploration party portraits (map.js #hqDock markup untouched): iconsCss lays each .hq-dock-pp out as a grid (ring, then the
  bars under it, then the name + HP under them or beside them). Bars-mode place 'dock' now defaults to 'both' with the bars in
  the flow under the ring (position static); the lead's name + HP plate is hidden by default (dockTag none).
- Layout > Turn order / Party portraits show "The icons" (iconsForm; data-ipath sliders, data-dk iconset key:value buttons).

### UI Maker pass 10: rings, plates, scoreboard, hero bars, AP icons (2026-10-17, mondo: "let me mess with the unit selection rings ... how the directional arrow looks ... on only for the current unit ... make the horologe one look different from the turn icons ... customize stuff with the scoreboard ... customize the nameplates too and their health bars and type badges"; later "the ap icons, they are blinking a little too fast ... ideally they can slide to the left")
- db.ux (UX_DEF, uxOf/uxTidy, part of the layout undo; fields write through data-xpath / data-xset, per-group reset
  data-dk uxreset with the key prefix): r* rings, p* plates, s* scoreboard, a* AP icons. uxCss() rides the layout sheet.
- THE RING LOOK: three-renderer.js reticle shader (WebGL GLSL + the WebGPU TSL port in _ewProgsInit) reads SHARED uniform
  objects _retLookU (uRStyle line/dashed/double/none, uRSize, uRThick, uRGlow, uRPulse, uRTicks, uRAccent, uRGap, uROwn+uRCol,
  uROp, uArStyle double/single/triangle/dot/none, uArSize, uArOwn+uArCol, uSpan). hud.js ringSignal() publishes
  window._ewRingLook + bumps _ewRingLookV; _ringLookSync() (per frame in the facing loop) copies it once per change and grows
  uSpan (the mesh is scaled uSpan / RETICLE_SPAN) so a big ring or arrow never clips; _ringLookApply sets each reticle's
  visible from Show (all / mine / current = _blitzActiveUnitId || selectedUnitId / none) and its scale. Defaults = the old look.
  The ring-vitals meters take size + thickness too. Bars mode row "Selection rings" (UI.bar 'sel') opens ringDetail;
  RING_LOOKS = the one-click looks.
- Name plates: Bars mode > Name plates opens platesDetail above the bar look (size via the CSS scale property, width, name /
  level / numbers / MP / status toggles, name font/size/case/colours, type badges beside/above/below/hidden + shape + size,
  panel none/dark/theme, ally / enemy fade). CSS only, prefix :root:root:not(#uim-x):not(#uim-x).
- Scoreboard: Layout > Scoreboard (scoreForm). Classes added for it: ew-sb-strip/-mode/-scores/-num p1|p2/-dash/-line/-time/
  -rnum, ew-ent-lbl/-cap/-line/-tick/-socket/-trace, ew-tower ally|foe.
- Hero bars own look: BARS_DEF heroOwn + heroFill/heroSeg/heroH/heroTrack/heroFrame/heroFrameW/heroEdge/heroEdgeCol/heroGlow
  (Bars > Hero section bars); written after the shared rules with a higher-specificity prefix, so the turn icons keep theirs.
- AP press icons: Layout > AP press icons (apForm): Grow toward right | left (left = a box aAnchor icons wide, icons
  right-aligned so extra icons spill out to the left), size, spacing, blink time (the pend flash, default now 1s, was 0.62s),
  breathe time, spent opacity, cube + ring colours, glow.

### UI Maker pass 11: turn icons fit the space, scoreboard text layout + split bars (2026-10-17, mondo: "make it bunch up when theres a lot of icons and spread out more when there is less ... ideally it could just always expand to the top of the screen ... remove the arena mode text ... make the team names different colors, and do different settings for the entropy and tower bars ... move the round n/20 underneath the timer")

- **Turn order > Spacing = Fit the space** (db.icons tcFit 'fill', tcGapMin / tcGapMax / tcTop; iconsCss writes `--tc-fit/--tc-gmin/--tc-gmax/--tc-top` on .ew-turn-col). TurnColumn.measure reads them and measures the room ON SCREEN: the column's drawn bottom (getBoundingClientRect, so the UI Maker move + Size are included) up to tcTop px under the screen top, stopping under the AP press icons when they sit top left; divided by the column's real scale (drawn height / offsetHeight). The render spreads the gap over the room, clamped between the tightest and widest spacing; past the tightest the old "+N" fold takes over. **Icon size** tcSize (`--tc-size`, 0 = auto) fixes the icon size in both modes (auto still clamps to TC_MIN..TC_MAX).
- **Scoreboard > Text layout**: the UI Maker publishes `window._ewSbLook` (sbSignal in applyLayout, repaints with an `ew-state-change` event); Scoreboard builds its rows from it: sModeShow (sudden death still shows), sCapShow (the "SCORE" word), sTimePos line|top|off, sRoundPos line|under|top|off, sPipsPos bottom|top|off. New classes: ew-sb-cap, ew-sb-round, ew-sb-sep, ew-sb-top, ew-sb-under, ew-sb-pips; ScoreSide carries `p1` / `p2`.
- Per-team colours: sNameP1Col / sNameP2Col (replace sNameCol), sScoreP1Col / sScoreP2Col.
- The bars split: tower = sTowerH/Fill/Seg/Slant/Fade/Ticks/Label/Ally/Foe/Track/FrameCol/FrameW; entropy = sEntH/Fill/Seg/Slant/Fade/Ticks/Label/Col/Track/FrameCol/FrameW + sWave. uxMigrate (UX_SPLIT) copies a pass-10 shared key into both.

### UI Maker pass 12: the wide unit info panel, the turn icon quick menu, the zoom cone, wider action lists (2026-10-17, mondo: "the info panel should be more horizontal than vertical, with the quick actions hanging off the bottom right edge of it to make like a sideways L shape. The unit portrait should be bigger, and make like a zoom in cone thing from the turn clock icon ... The one that opens up when you click on their turn clock icon should open the quick menu instead ... extend the panel out horizontally to the right, since a lot of spell names get cut off")

- **The card**: a quick panel (`enemy|<id>` / `ally|<id>`) gets `.hrlg-panel.quick`; its header is `.hrlg-thead.qp[data-uid]` = a CSS grid (areas port / tab / qv / stats / elem): `.hrlg-qp-port` (the big portrait from _hrlgPortraitData), the name tab (its small .hrlg-tport hidden), the vitals, `_hrlgQuickStats` (stats grid `--qp-cols`, then the element box). The panel keeps the list width (`--qp-list-w`); the card is `max-content` wide (or `--qp-w`) and `align-self: flex-end`, so it hangs LEFT off the list's right end (the sideways L).
- **UI Maker**: Layout > **Unit info panel** (piece `quick`, sel `.hrlg-panel.quick > .hrlg-thead.qp`, origin bottom right: Move X/Y slides the card against its list). db.ux q* (UX_DEF): qShape wide | tall (the old column), qAlign right | left, qW, qPort (0 = the small one in the name row) + qPortShape square | round | circle, qNameSize, qStats, qStatsPos beside | below, qCols, qElem below | right | off (qpGrid builds the grid areas), qListW / qListH / qRowH / qRowFont = EVERY sub-menu list (`.hrlg-panel:not(.root)`; the cascade overlap follows half the width), qCone / qConeCol / qConeOp / qConeEdges, qKeep (Keep clear of the menu, default on), qZoom (sprite portrait zoom 1-3, default 1.5, 1 = whole body).
- **The zoom cone**: hud.js QuickCone (in ReactHUD) — while `_enemyActionTargetId` is set, a fixed SVG redrawn per rAF from the unit's turn icon (`.ew-tc-icon[data-uid]`) to the card's portrait (or its left edge); look from `window._ewQpCone` (qpSignal). Hidden in spell shots. QuickCone also runs `_qpKeepClear`: with a short action list the card would cover the root verbs / hero section, so the list gets a min-height lift (never past the top of the screen), and a card that runs off the left edge gets its marginRight cut.
- **The turn icon click**: battle.js `window._ewTurnIconQuickMenu(id)` (beside _exitModeAndShowUnitMenu): on the viewer's own controllable turn it opens that unit's quick menu (the board click's path; the same icon again closes it; the acting unit's own icon backs out to root); off-turn or for a foe the viewer can't see (`_isTileVisibleToViewer`) it returns false and TurnIcon falls back to the old info card (_tcInspect). The icon of the quick target wears `.inspecting`.

### UI Maker pass 13: the pinned card, more card layouts, column widths, cone anchors, the combat text box (2026-10-18, mondo: "the unit info panel pops up overlapping with the action menu when its a unit i cant do any quick actions on, i want it to always pop up in the same spot above the action menu ... put the hp bars and type badges beneath the portrait maybe, or use stat bars instead of letter grade, or both. Maybe i wanna put the name on top of the portrait ... no way for me to resize their individual columns ... Let me change where the zoom cone is attached or anchored to ... the subtitles or combat text box ... needs to be part of the layout too")

- **The pinned spot** (qSpot pin, the default): the card rode on its action list, so a unit with few actions dropped it onto the root menu. Now the quick list is a fixed height (`.hrlg-panel.quick > .hrlg-list { height: var(--ew-qp-room) }`): hud.js `_qpPinRoom` measures, in the panels' CSS px, max(root menu height, the hero section's top when the card hangs left) + qPinGap and writes `--ew-qp-room` on <html>. It runs every frame AND in a ResizeObserver on `.hrlg-panels` + `.hrlg-side` (the hero section changes height when a target is picked; RO runs before paint, so no one-frame jump on open). A longer list scrolls. qSpot list = the old ride-on-the-list + keep-clear (_qpKeepClear's lift only runs there). The left clamp now also stops at the turn order column (`.ew-turn-col`) when level with it.
- **Layouts**: qpGrid builds the grid from the portrait column (port, then `types` / `qv` under it) + the right side (name row, one row of side-by-side parts with their own column widths, the parts underneath). qNamePos beside | above (across the top) | on (the tab shares the port area, nowrap); qVitalsPos beside | under; qTypesPos bars | under | on | off (the card has its own `.hrlg-qp-types` node, the copy inside the vitals hides). qStatLook grade | bar | both | number: `_hrlgQuickStats` adds `.hrlg-qstat-bar` (the grade's pct + colour; ungraded stats keep an empty slot), qStatBarW, qStatGap. qColInfo / qColStats / qColElem px (0 = fit); a fixed stats column makes the cells 1fr and lets bars + labels shrink. qElemSize = zoom on the element box.
- **Cone anchors**: qConeFrom icon | centre (a point), qConeTo port | portcorner | card | corner | name (corners = a narrow tip at the top-left).
- **Combat text box**: UIM_PIECES `subtitle` = `#battleSubtitleText` (ui.js ensureBattleHUD's text box: the "is up — select an action" prompt and the combat lines), Layout > Combat text box.

### UI Maker pass 14: spacing + numbers + name colours on the unit info panel (2026-10-18, mondo: "the space between the columns of the stats only lets me change horizontal space, i need vertical spacing too. let me make the name different colors depending if its my team or the enemy team. let me change the layout and spacing between the elements, vertical and horizontal. i want to change the vertical spacing between the health and mana bars, or at least let me choose if the number go beneath it or next to it on on top of it etc.")

- db.ux: qStatRowGap (stats grid row-gap), qNameAllyCol / qNameFoeCol (the card's `.hrlg-thead.qp.ally|.enemy .hrlg-view-tab-text`; ally/enemy = the quick panel key, i.e. relative to the acting unit = the viewer's turn), qGapX / qGapY (the card grid's column-gap / row-gap between its parts), qBarGap (`.hrlg-qvitals` gap = HP ↔ MP), qBarH (the card's HP bar height, MP 80%; beats the Bars mode's global height inside the card), qNumPos right | left | above | under | on | off: anything but right turns `.hrlg-qv-row` into a small grid (areas lbl / bar / num / fc); `on` puts the number in the bar's area, centred (bars 14/12 px unless qBarH is set). Form: Name, bars + badges (numbers, HP↔MP space, thickness, the two name colours), Stats (stat rows space), Column widths + spacing (the two part gaps). The tall shape gets the same rows in its Stats + elements section.

## THE DATA PANEL + THE ITEM EDITOR (2026-10-08, thread "dev tools")

R2 files: data.js, ui.js, map.js, battle.js, hud.js, ai.js, online.js, state.js, editor.js. mondo picked tools 2 (a live data panel) and
10 (an item editor).

- **The layer:** data.js `EWDataMods` (end of the file), localStorage `ew_data_mods_v1` = `{ set: { TABLE: { 'a.b.c': value } } }`. Edits
  are written INTO the live tables (restore-all then re-apply on every change, pristine values captured before the first write). A path the
  table lacked adds a key (new items, a shop row, a drop weight). A path under an edited ancestor folds into the ancestor's stored value.
  OFF online (online.js `applyOnlineRules` → `setOnline(true)`, state.js menu states → `setOnline(false)`). `T` at the top lists the tables
  (race and spell tables stay with their editors; rooms/maps with the map editor). Export / Import / Reset / ON-OFF like the race editor.
- **The window:** ui.js "THE DATA PANEL", `window.openDataPanel(tab)` / `closeDataPanel` / `toggleDataPanel`; F9 anywhere (not while typing),
  DATA in both pause menus, Settings → Developer (Open Data Panel / Open Item Editor), the editor's 🧮 DATA button. A floating, draggable,
  resizable window (position + tab in localStorage `ew_data_panel`). TABLES = a lazy tree (numbers, words, on/off, lists of numbers or words;
  functions read-only) with search; edited rows go orange with "was" + ↺.
- **ITEMS:** every ITEM_RULES row (name, icon, ITEM_META short label, description, carry max, shop price, the behaviour's numbers, story only,
  sold at the Dispensary = HQ_DISPENSARY.stock, drop weight / rarity = HQ_DROP_RULES). + NEW ITEM copies a template: heal / mana / revive /
  elixir set `like` (data.js `ITEM_LIKE_KEYS`, `itemBase`, `itemKeysLike`); throws (baneType), stims (selfBoost) and capture doors (kind)
  were data-driven already. Every heal/mana/revive/elixir key check now reads `itemBase` (battle.js `_ewItemLike` in canUse, targeting and
  doItem; ui.js highlights + previews; hud.js item rows, target blades and the inspect potions; ai.js loops `itemKeysLike` for potions;
  data.js `hqFieldItemOk` for the field; map.js pause item checks). Scanner, panacea and warp stone stay one of a kind. Equipment is the
  GEAR passives (Spell Library), so the panel has no equipment tab.

## THE SELECTED TILE MARKER (2026-10-11, mondo)
"if i select a tile, it should have the corner markers displayed on it even when i move my mouse off of it."
three-renderer.js `_syncSelectedTileMarker` (run every frame from renderFrame and on each cursor repaint) keeps a
second yellow corner-bracket mesh (`selTileMesh`, built by the same `_buildCursorMesh` as the hover cursor) on the
tile whose quick action panel is open: `state._tileActionTarget`, or the clicked unit's tile for
`_enemyActionTargetId`, only while `actionMode` is empty and the menu view is root (exactly when hud.js shows the
quick panel). Hidden while the cursor sits on the same tile, during busy states (`_hoverCursorSuppressed`), and
kept out of rebuildHighlights' sweep. Guest-local (the target fields are guest UI keys), so online works as is.

## THE WAY OUT STAYS (2026-10-12)
mondo: an encounter "got stuck on the victory screen, the buttons to return back to the game didnt show up". Cause: a UI
Maker theme with a window-open motion (Corner Blue ships `stretch`) wrote `animation: uim-<open> … backwards !important`
on the results scope's panels (.vic-debrief, .vic-mvp-tag, .vic-bottom). Those three start at opacity 0 and rely on their
own forwards entrance (vicFadeUp / vicPanelIn) to show; the theme's animation replaced it, so after the open they fell
back to opacity 0 and BACK TO THE ROOM / WAKE UP was invisible. Fix: hud.js UI_SCOPES `results.openAt` lists each
plate's entrance time; the motion rule opens each at that time with `both` fill and rests it at opacity 1. Any future
scope whose panels start hidden for their own entrance needs an `openAt` too (or `noAnim`).

## THE TURN ORDER COLUMN + THE SCORE SIDES (2026-10-13, mondo, token 20261013-turncol-01-cors)
Ask: combine the party dock (bottom right) and the scoreboard's turn-order portraits into one clickable column on the
left above the Horologe; the Horologe's portrait is the current unit; units that already acted loop to the top; click
= the unit's stats. Tower bar as long as the entropy gauge. All in hud.js unless named.
- **TurnColumn** (replaces PartyRoster and the scoreboard's TurnChip/TurnFlank, all deleted): one `.ew-tc-plate` the
  width of `.hrlg-side` (216), same token material, header TURN ORDER + R<round>. Rows from `_scoreboardTurnData`,
  both teams, read BOTTOM-UP: bottom row acts next, already-acted units sit at the top under a "↻ ROUND n+1" hairline.
  On the viewer's turn (`_tcViewerCommands`, ActionMenu's gate) the acting unit is NOT in the column (the Horologe is
  the NOW slot) and a notch points down into the rig; on other turns the bottom row is the acting unit (bigger, NOW
  tag). Position: `bottom` in px, measured from `.hrlg-side`'s rect every render + a 160 ms poll (UI Maker moves
  included); kept while the rig blinks out for animations; else the rig's own bottom. Rows shrink 42→24px to fit,
  then the latest-acting fold into "+N". Fallen = skull strip at the top; Gauntlet reserves / escaped pills inside.
- **Row** = `PartyPortrait` ring (HP outer, MP inner; `foe` = red HP ring; no name tag any more) + name + HP/MP/Lv.
  Click = `_tcInspect` (the Horologe ⓘ toggle aimed at any unit: focusUnitPanel + toggleUnitInfo). The ⓘ card
  (`.unit-hover-hud`) now docks right of the column (hud sheet override of `left`). battle.js `previewUnitInfoRange`
  skips the reach overlay for units `_shouldCameraFollowUnit` says the viewer can't see (fog/concealment leak).
- **ScoreSide** (replaces ScoreSideColumn): per team one block `SCORE_SIDE_W` wide = name row (keys / kills at the
  outer end) → `TowerBar` (11px skewed groove, chip-damage lag fill, ticks, low-HP pulse) → `EntropyWing` (now
  width 100%). Both meters use `SCORE_TAIL_MASK` (fade only the last ~12%) so they read the same length.
- UI Maker: piece `turns` (Turn order, `.ew-turn-col`) replaces `party`; `.ew-tc-plate` joined the battle panel
  role. Tutorial step `dock` (data.js) points at `.ew-turn-col`. state.js touch-on-HUD + styles-cinematic arrival
  fade list `.ew-turn-col`.
- **Same day, mondo: "just circular icons not big old panels".** The plate, header, names and HP text are gone
  (token 20261013-turncol-02-cors): bare ring portraits (`TurnIcon`, 46→26px) stacked on the clock face's centre line
  (the column box is 216 wide, icons centred), NEXT = gold dotted halo, NOW (other turns) = 1.3× + glow, acted units
  dimmed above a ↻ mark, "+N" pip when they don't fit, tooltip for name/HP. `.ew-tc-plate` left the panel role.
- **Same day again, mondo: "put them on the edge of the screen like a normal turn clock".** Icons are left-aligned
  flush on the screen edge (left 10px, the Horologe plate's edge), not centred over the clock face (token
  20261013-turncol-03-cors).

## THE AP PRESS ICONS (2026-10-17, mondo: "move ap pips to the top left ... a cube inside a circle ... glow when you have AP, fade when it is used, and flash when you are hovering or selected on an action that would use ap ... when you get a press refund it should show 2 new ones so 4 total but those first 2 are still faded ... similar to shin megami tensei v press icons")
- hud.js `ApPress` (mounted in ReactHUD, own piece, outlives the Horologe hiding while the board animates): one bare
  cube-in-a-ring SVG per AP of the viewer's active unit, top left (`.ew-ap-press`, l 14 t 12, --ew-ui-scale). Spent
  icons fade hollow on the LEFT, live ones glow gold on the right; level-up AP green, refund icons white-hot rim.
  The Horologe's old AP row (`.hrlg-ap`) is gone; its `_hrlgSide` slot stays null so the hero part order holds.
- Icon count = max AP + `unit._apRefundIcons` (battle.js: grown by applyPressTurn's refund and by onKillRefundAp,
  reset with `_pressGainedThisTurn` at every turn reset). Synced unit fields only → guest sees the same.
- THE REAL DRAIN: battle.js `TargetQuery.apSpend(unit, kind, opts)` mirrors the commit paths (step 1 AP, second step
  all; attack / combo / Entropy Strike / finisher / Guard / damaging or Protect cast = all; support cast = apCost (+
  the step of MOVE→CAST); Clash = all). hud.js `_hrlgApSpendOf` maps a blade to it (row cost pips now show it too, so
  Attack shows 2 pips at 2 AP); `_hrlgArmedApSpend` covers armed modes / target lists. HorologeMenu publishes the
  cursor row's drain through `_apPressSetPending` ('ew-ap-pending' event); those icons flash (remounted per pending
  set so the flashes stay in step).
- Juice: deal-in per turn, spend burst + ring, refund icons spin in with a ring, staggered. Fades out with the turn
  clock during spell shots (`body.ew-spell-shot`); its animations pause there so a mid-shot refund pops in after.
- UI Maker Layout piece `press` ("AP press icons"). TurnColumn stops under the icons when it would reach them.
- Browser-checked in a VS-CPU arena: hover Move = 1 flashing, Attack = 2, move then crit attack → 4 icons, first 2 faded.

## THE PASSIVE COLOUR (2026-10-17)
mondo: "make sure that passives are a separate color than utility moves." Passive rows (kind 'passive', category
'utility') paint rose `#f28ad0` (glyph ◈) instead of the utility gold in the party builder: rack cards, loadout slots,
info panel, hover card (party-builder.js `pbColourCat`; TREE_CAT_C / PB_CAT / TREE_CAT_GLYPH `passive`). Filters and
ordering still use classifySpellLocal. The type chip rule (only on damaging spells) is in champions-combat.md.

## THE STAT CARD BUFF READ (2026-10-17)
mondo: "make sure the unit info panel has its status effect badges ... green and red numbers ... should only show like that if the
unit is currently buffed or debuffed". ui.js renderSelectedUnitPanel (#unitHoverHud, the ⓘ card):
- Before: each stat was tinted green/red whenever the effective number differed from the race's raw stat, so gear armour,
  terrain, weather, day/night sleep affinity, zodiac and kill streak all lit it, and RNG was ALWAYS green (getEffectiveRange
  adds the basic attack's +1 reach).
- Now the number stays the real effective stat, but green/red + the white base tick come only from live buffs/debuffs: status
  atk/int/armor/mdef/move/range deltas, stat stages, the celestial nexus buff (Blood Moon also folds into M ATK; Lunar Eclipse
  into DEF / M DEF on the card), a key charge's move, SPD stages crossing a move band. CRT/EVA never tint.
- The old text pills are replaced by the nameplate/Horologe badge row (hud.js _hrlgStatusChips, class hrlg-schip, one hue per
  status from _HRLG_SB_COLORS) plus a celestial-buff chip. The panel FP now also keys on statStageMods, skyBuff, hourglassBuff,
  _killStreak.
- Known combat quirk found here: getEffectiveArmor clamps gear+status armour at 0 BEFORE folding the DEF stat in, so a DEF / M DEF
  debuff (and any negative terrain/weather/5G armour mod) does nothing to a unit with no positive armour mods. The card then shows
  DEF red with an unchanged number.

## THE RACE EXCLUDES (2026-10-17, mondo: "exclude certain spells from a race's family, just a toggle")
- data.js `RACE_SPELL_EXCLUDES[race] = [spell ids]` (after RACE_FAMILIES): family members that race does not learn. The
  family keeps the row for every other race. `raceExcludedSpellIds` / `raceSpellExcluded` / `raceFamilyMemberIds`;
  `raceFamilyPoolIds` drops them, so the pool, DEFAULTS kit, AI kits, recruits, party builder and verdicts follow;
  `flRacePool` never lets Adaptable borrow one back; the codex family page skips them.
- Spell Library → POOLS → a race: every member chip has a ✓ box (click = off for this race, struck through; click again =
  back on); an "Off for this race" line lists them with ↺ chips. REVERT clears the race's families AND excludes.
- Doc registry `raceExcludes` (EWSpellMods, list registry like raceFamilies; empty list = null), export summary line
  `RACE EXCLUDES <race>: [...]`, baked by bake-spell-mods.js into `const RACE_SPELL_EXCLUDES = {`.

### UI Maker pass 15: three fixes (2026-10-18, mondo: "increasing the glow settings on the button makes the entire button bigger"; "the height button for actions list for the unit info panel does nothing ... need it to change where the top button is"; "i still cannot change the spacing between the element icons ... the element box column does nothing")
- Skins, whole shapes (hex / diamond / circle / shard / jagged): bakeSkin's border-image cut the image at 50%, so the glow / shadow margin stretched along with the shape and a bigger glow drew a bigger shape. Now the margin is its own slice ring (`O` px) sitting in the outset; only the shape stretches to the box.
- Unit info panel > Action lists > Height: the quick list was pinned to the measured room (`--ew-qp-room`), which beat qListH. qListH now sets the quick list's real height (min 60), so its top button and the card above it move; other lists keep it as their scroll cap.
- Element box: new db.ux qElemGapX (column-gap between icons), qElemGapY (row-gap between the icon and symbol rows), qElemIcon (icon px; cells = icon + 5), qElemSpread (the box stretches across its grid area, 8 equal columns). qColElem ("Element box width") now sets the box width wherever it sits (it only sized a grid column that exists when the box is on the right) and spreads the icons over it.
- Browser check: every q* setting in a VS-CPU Training Room battle changes the card on screen (qNameFoeCol needs an enemy card).

### UI Maker pass 16: Layout on every screen (2026-10-18, mondo: "i want to be able to do that with any screen/menu. like the match select ... how it's arranged or what text shows up in the panels or what the panels look like and color ... make it like obs where you can snap panels into place and above and below other panels")
- Pieces per screen: rows (the `[surf, id, label, sel]` list after UIM_PIECES) pushed onto UIM_PIECES with `surf` = a UIM_SURFACES id (match, forge, menu, squad, settings, shell, lobby, dialog, loading, results, pause, battlePop, editor). `groupOf(P)` = surf, else battle / explore. `allPieces()` = UIM_PIECES + picks; `pieceById`.
- Layout dock: Screen picker (Auto = `autoGroup()`: HUD first, then AUTO_ORDER via `surfUp`, which also needs a hit-test on top so the party builder under the menus doesn't count). A screen that isn't up mounts its UIM_SPECIMENS stand-in (`liveStand`, layout mode too); `pieceVis` boxes pieces on it (st.k scale; drags divide by k). `uim-arranging` (pause menus hide) only for HUD groups. F4 anywhere toggles the Layout view (Auto); F4 again goes back where it came from.
- Snap to pieces (UI.snapTo): `snapLines` = edges + middles of the screen / stand-in and every other live piece of the screen (its own children skipped), `snapAxis` 7px, cyan `.uim-guide` lines. Corner handle `.uim-rs` on the selected box = `sizeDrag` (sets L.w / L.h).
- Per-piece look (LOOK_DEF keys on db.layout[id], `lookCss`, `preP` specificity): Size + order (w, h, pad, z (+zrel only for static boxes), ord), Panel look (skin = a theme role via `pieceSkinCss` in apply(), skinT theme, bg/bg2 gradient, edge/edgeW, rad, shad, glow/glowC), Text look (ink, font, fw, fsz, tcase, track, tfx, align). Forms: `lookForm` with `lp()` (data-lpath / data-lset).
- Words: db.words[piece id] = { game text: shown text ('' hidden) }; `wordsApply` swaps text nodes in place (MutationObserver re-swaps, original restored when the entry goes); `wordsForm` lists `pieceWordsNow(el)`.
- Pick a part (db.picks [{id, surf, label, sel, selAll, all}]): `pickMode` catcher + `elementsFromPoint` (html.uim-picking forces pointer-events; the stand-in iframe too), wheel = the part around it, `pickSels` builds nth-child + every-one-like-it selectors (state classes skipped). Detail: name, Every one like it, ⬑ The part around it, Remove.
- Stand-ins wear the layout (`stageLay`: layoutCss + pieceSkinCss + wordsApply in the iframe). Undo covers words + picks. Reset this screen / Reset the whole layout.
- Browser check: real squad desk (pick, words, look, snap under the title bar), match select stand-in (drag, words, pick) then the real match select shows the same edits.

### UI Maker pass 17: the unit info card's parts, free (2026-10-18, mondo: "just make the actions list its own separate thing. let me change the panel background of the portrait and the elements and let me have the option to add one to the stats. let me rearrange the stats ... i need to be able to move these individual elements freely on the panel or come up with something better than a bunch of checkboxes")
- **The action list is its own piece.** The card (`.hrlg-thead.qp`) is `position: absolute` off the quick panel's right edge (bottom = `--ew-qp-room`), so the "Unit info panel" piece moves the card only; the new UIM_PIECES row `qlist` ("Quick action list", sel `.hrlg-panel.quick > .hrlg-list`) moves / sizes / looks the list alone. layoutCss gives the panel's BACK chip the same translate as `qlist`.
- **Free parts** (db.ux `qArr: 'free'`, wide shape only): the card is a `qFreeW × qFreeH` box and every part (port, tab, types, hp, mp, stats, elem; or each stat with `qStatEach`) is absolute at `db.ux.qParts[id] = {x, y, w, h}` (card px). `qpFreeCss` writes it at the end of uxCss. In the Layout view with the Unit info panel piece picked, `qpBoxes` draws a green box per part: drag moves, the corner sizes, snaps to the card's edges/centre and the other parts (Alt or Snap off = free), arrows nudge, undo works. The first drag of a card placed by settings runs `qpFreeze` (measures every part as it stands, nothing jumps) and flips to free; a part dragged past the right/bottom edge grows the card (`qpGrow`). "Placed by settings" goes back to the old grid rows (kept, hidden while free).
- **Backgrounds per part** (free or grid): qParts[id].look (`panel` window / `well` inset / `clear` none) + bg / edge / edgeW / rad / pad, or hide. The portrait takes background-color only (its image stays).
- **Stats**: Stat order section: show checkbox + ▲▼ per stat (`qStatOrder` / `qStatHide`, CSS order). With each stat on its own, ▲▼ swaps the two stats' spots. Stat rows carry `data-qs` (atk, matk, def, mdef, mov, rng, vis, crt, eva).
- **Combat text box steps aside** (mondo: "slide to right to avoid the action menu secondary menus, and slide back whenever it can"): hud.js `_subDodge`, run from QuickCone's rAF. Each frame it checks the text box's home spot (the bar's live transform undone via DOMMatrix m41, so a mid-ease frame doesn't move home) against the children of every `.hrlg-panels > .hrlg-panel:not(.root)` (not the unit info card), slides `#battleSubtitleBar` right until clear (never past the right edge), 0 when nothing's in the way; eased by a transform transition. Off while `html.uim-arranging`.

### UI Maker pass 18: the unit info card fixes + every text its own (2026-10-18, mondo: "taking away the background of the portrait ... makes the whole portrait go away ... there is still a dark panel behind it" / "right of the bar puts the hp and mp numbers under the bar" / "changing the height of the quick actions list moves the height of the unit info panel too" / "anywhere with text should be editable" / "clicking on a turn order icon still brings up the old unit info panel")
- **Layers.** The card's panel is its own child `.hrlg-qp-bg` (classed `.hrlg-thead`, so the header blade's look + theme skins land on it; the card itself is forced bare by a 4-id rule). The sprite is its own `.hrlg-qp-img` inside `.hrlg-qp-port` (was the port's inline background, which `clear` wiped). QP_PARTS gained `panel` ("Card panel": size / move / look / hide it alone; `qpPanelSpot` cuts it at the portrait's right edge when the portrait's background is None). Placed by settings, None on the portrait starts `.hrlg-qp-bg` at the portrait column. The Unit info panel piece's own Panel look (lookCss) goes on `panelSel` (= `.hrlg-qp-bg`).
- **HP/MP numbers.** Every qNumPos (right included) makes the row a grid ("lbl bar num fc" etc.), label column `max-content`, bar `minmax(36px, 1fr)`; with the bars under the portrait and numbers beside them the portrait column widens to fit (`minmax(port, max-content)`). Grid-only settings are gated off in free parts.
- **Card and list apart, both ways.** The card's right end sits where a default 316px list ends (`right: calc(100% - 316px)`), never the list's width; `qSpot`/`qKeep` (ride on the list, list lift) are gone; uxMigrate (`db.qpAnchored`) moves a card saved beside a wider list by the difference once. The quick panel is the pinned room tall (`height: --ew-qp-menu`) and its list hangs from the top, right under the card (the L), shrinking to fit; qListH / qlist h only move its bottom end. Measured in a battle: 17 list/card settings each leave the other's box unchanged.
- **One spot.** `_qpPinRoom` keeps the tallest room met this battle (the hero is 83px taller at the root menu with its tool rows): reset on a new `state.units` / viewport; a UI Maker apply (`window._ewUimGen`) re-measures but keeps the old room as a floor until the root menu is up.
- **Turn icon peek.** TurnIcon → `_ewTurnIconQuickMenu` (quick menu, unchanged) else `_tcPeek` (the old `_tcInspect` / INFO card path is gone): `QuickPeek` draws `_hrlgQuickCard` (the card builder, shared with HorologeMenu) inside a stand-in `.hrlg-rig.hrlg-peek` (ghost side + ghost root, invisible, no clicks) so the card lands in the quick card's spot with every UI Maker setting. No camera move, no list, no distance (a fog foe gives nothing away). Viewer-local module var `_tcPeekId` (not on state, nothing to sync). Same icon / ESC / right-click closes (window capture listener bound once, so no pause menu); a quick menu opening replaces it; QuickCone draws the cone to it.
- **The ⓘ / I card is the unit info panel (2026-10-23, mondo: "the i info icon next to the unit name on the horologe still opens the old unit info panel, it needs to instead look like the unit info panel of the quick action menu").** The Horologe's ⓘ and the I key still toggle `state.showUnitInfo` (guest-local, `_guestUIKeys`) on focused-else-selected unit, but `QuickPeek` now draws the card for it too (a `_tcPeekId` peek wins), in the quick card's spot above the action menu; ui.js `renderSelectedUnitPanel` no longer builds the old `#unitHoverHud` card, it only keeps the fog-gated reach overlay (`previewUnitInfoRange`) and pokes `ew-state-change` on open/close. One card at a time: a turn icon peek drops `showUnitInfo`, `toggleUnitInfo` opening drops the peek, a quick menu (enemy/ally/tile) opening drops `showUnitInfo`. ESC / right-click / ⓘ again / I again close it (handleBackAction).
- **Every text its own.** `TEXT_PARTS[piece id]` = [part, label, selector inside the piece] for quick, hero, cmds, qlist, score, meta, turns, desc, subtitle, banner. Text look → "Which text" (All text / a part); a part's keys sit on db.layout[id] as `t:<part>:<key>` (TX_KEYS: ink font fw fsz tcase track tfx align hide), `textPartsCss` writes them at preP specificity (beats the q*/s* HI rules), tidyLayout keeps them. Name plates gained `pLvlSize`, `pNumSize`, `pNumCol` (Level + numbers).

### UI Maker pass 19: Portraits, faces zoomed from the sprites (2026-10-18, mondo: "for units that dont have a portrait and just a sprite, add a section in the ui maker that makes a portrait from their sprite by zooming in on their face. let me be able to readjust them and choose whether to use their portrait or their zoomed in sprite if they have both")
- **One hook.** sprites.js `getUnitPortraitUrl` = `getUnitPortraitArtUrl` (the RACE_PORTRAITS lookup, renamed) then asks hud.js `window.EWFaces.url(unit, art)`: undefined keeps the art, null = no portrait (the caller's whole-sprite fallback), a string = the face. Every caller already treats a portrait as a square face (cover), so turn icons, the unit info card, the Horologe clock, name plates, the INFO card, lists, exploration party/squad faces, the party builder rail + roster tiles and the debrief all wear it with no change of their own.
- **The face.** A square cut from the unit's own map sprite (`getBattleMapSpriteUrl` for a field unit, so a job sheet / form / werewolf day; `getR2RaceSpriteUrl` for a bare `{race, gender}`), loaded once with `crossOrigin` (the bucket answers CORS for the game's origin; a sprite that throws on getImageData keeps the whole sprite), drawn nearest-neighbour onto a 192px canvas, handed out as a PNG data URL, cached per sprite + aim. Async: until the sprite is in, the caller gets the art / null; then `faceBump` bumps `window._ewFaceGen` (the PartyPortrait + UnitSprite memos key on it), fires `ew-state-change` and `faceSweep` repaints markup portraits tagged `data-ew-face="<unit id>"` (+ `data-ew-face-sc` = the sprite class to drop): three-renderer `_platePortraitHtml`, ui.js `renderUnitPortrait`.
- **Auto aim** (`faceAim`, from the alpha): figure bbox; side = 0.34 × figure height for a tall figure, up to 0.8 for a squat one (height / the median row's opaque count, 1.8 → 1.2); centred on the head rows' pixels within ±0.45 side of the whole figure's centroid (wings / staffs / capes to one side don't pull it); top at 0.08 side above the figure; widened ×1.2 (≤8 times) while under 30% filled. Checked on all 102 sprites without art: ~90 land on the face; misses (occulus, watcher, gnome hat, mothman, starfish, kraken, dreameater, voidweaver, seraphim m) are what the aiming is for.
- **Store** db.faces = { off: true (units without art keep the whole sprite), u: { 'race|gender': { use: 'art' | 'face' | 'sprite', x, y, s } } }: x / y = the square's middle as parts of the sprite's width / height, s = its side as a part of the height; no s = auto aim; `use` only when it is not the default (art if the race has art, else face unless off). In the undo state (layState). Viewer-local like the rest of the UI Maker, nothing relayed.
- **The panel** = a 4th live mode `faces` (tab "Portraits ⧉", dock button Portraits, `UIMaker.live('faces')`): yellow boxes on every portrait on screen (turn icons, the card portrait, the Horologe hub, far plates; click picks that unit), "No art" switch, On the field rows (face thumb + use tag), Any unit (every RACE_PROFILES race × gender), then the unit: Portrait / Zoomed sprite / Whole sprite (· = default, Portrait only with art), the aiming view (232px canvas, the sprite with the square: drag inside to move, click outside to jump there, drag the corner to size, wheel to zoom), Zoom / Left-right / Up-down sliders, Auto aim, Turn icon + Unit info previews; Reset every portrait. `faceDockRefresh` redraws the open unit when its sprite comes in (`[data-fwait]`).

### UI Maker pass 20: card parts past the edge, the Back button, shaped part skins, stat sizes, status + buffs, the grown row (2026-10-18, mondo: "they are bound by the borders of the panel and they get cropped when they go past it ... let me move the red back button in the actions list around and resize it ... for the backgrounds i need the same panel options as the main ui editor that has the different shapes ... i can hardly read the ATK and DEF etc" / "the selected button grows bigger, but its making it clip out of the bounding box of the actions list" / "the unit info panel needs to have the unit's status effect badges and debuffs/buffs as sections too ... show and hide the number just like the letter grades and bars")
- **The cut was the piece height.** `lookCss` gave any piece with a Height `overflow: auto` (3-id preP rule), which beat the free card's `overflow: visible` (HI, 2 ids): a sized card scrolled and cut every part placed past its edge. Pieces flagged `qp` (the card) or `noScroll` keep their overflow now.
- **Back button piece** (UIM_PIECES `qback`, sel `.hrlg-panel:not(.root) > .hrlg-backchip`, every sub-menu's BACK chip): move / scale / size / look like any piece; TEXT_PARTS qback (word, arrow). On the quick list it still rides with the list: layoutCss writes the quick chip's translate as qlist + qback. `flowH: 24` = a sized chip grows upward (margin-top 24 − h) so the list under it never moves. The chip centres its insides.
- **Part skins.** db.ux.qParts[id].sk = only the changed keys of a skin spec; `qpSkinOf` fills the rest from `blankSkin(battle theme colours, 'panel')`. The dock part detail has "Shape + skin" = `skinForm(null, 'panel', true, { skin, path: 'sk' })` (the main editor's form: 13 shapes, fill kinds, texture, frame, light + shadow, retro, 9-slice; no theme buttons) rewritten by `qpx` to `data-qppath="<id>.sk.…"`. `qpSet` takes nested keys (setPath) and calls scheduleApply. `qpSkinCss` (in apply(), the theme sheet, 5-id prefix `#qp-k`) bakes it with bakeSkin → border-image (skinVar), border 0 solid transparent, background none. A skinned portrait: overflow visible, no inner shading, and the sprite clipped to whole shapes (`qpShapeClip`: ellipse, diamond, hex by the portrait size, shard, bevel, notch, rounded inset).
- **Status effects + buffs / debuffs** = two card parts (`status`, `buffs`, inside `.hrlg-qvitals` as `.hrlg-qp-status` / `.hrlg-qp-buffs`, from `_hrlgStatusChips`: st-* + flow state / stg-* + KEY + MOV). Always rendered (empty when nothing), hidden when empty; free mode draws their box at their spot anyway (qpBoxes) and a card made free earlier puts them under its MP bar (`qpUnderMp`). Each card stat with a live stage (`_hrlgStageOf`, MOV via `_hrlgMovDelta`) gets `.hrlg-qstat-stg` ▲n / ▼n beside its number; its chip carries `data-st` and hides in the part. `qBuffAt` stat (default) / part / both; a hidden stat or no stats sends its chips to the part.
- **Stat sizes**: qStatLblSize (9, the label's 34 px slot scales as min-width, nowrap), qStatNumSize (12), qGradeSize (16: `--gsz` on `.ew-grade.sm` + the letter at 0.56), qChipSize (9, status + buff badges + stat marks). "Each stat shows" = Letter grade / Bar / Number checkboxes (grade + bar still stored as qStatLook grade | bar | both | number, numbers = qStatNum).
- **The grown row** (`_listRoom`, in QuickCone's rAF next to `_subDodge`): the theme's MOTION numbers are published on the surface root (`--uim-sel-grow`, `--uim-sel-tilt`, `--uim-row-tilt`, `--uim-row-slant`). A list whose rows fit (measured from layout boxes, so transforms never count) gets `.ew-fits` (overflow visible, 4-id rule over any piece height); a list that scrolls gets `.ew-room` with `--ew-room-x / -t / -b` margins so the grown, tilted, slanted row lands inside its box. Nothing grows = no class.
- **Parts that fit what they hold** (qpFreeCss): free `status` / `buffs` take their set height as min-height (height auto, so a long badge row grows down); `stats` and each `st-*` take `width: max-content` with the set size as minimum (big names / numbers / grades widen the stats, never overlap the next one). `qpLiveSpot` measures the real size, so Fit the card to its parts and a drag past the edge (`qpGrow`) count it. Part boxes stack smallest on top (z by size), so a badge row over the element box still takes the mouse.
- Browser check (arena, real clicks in the Layout dock): Back button dragged + corner-sized (list stays put); card Height 296 + the name dragged above the card shows in full; Hex on the name, Circle on the portrait (sprite clipped), Shard on the status row; stat sizes 15 / 18 / 26 with numbers off, bars on; buffs In their own part; grow 1.3 row stands out of the quick list, and with the list at 110 px it stays inside the scrolling box. Buffs part dragged under the stats (after landing under MP + status by itself); Beside their stat shows ▲1 / ▼2 / ▼1 next to M ATK / DEF / M DEF with the part empty; 15 / 18 / 26 sizes with numbers on: no stat overlaps, Fit widened the card to 828.
- **Shortest + Tallest for the quick action list** (mondo: "never go below a certain height and never go past a certain height"): db.ux qListMin / qListMax (0 = none), in Action lists and in the Quick action list piece's dock ("Fit its rows", `qlistFit`). Either set = a 4-id rule (`#ew-lh`) gives the quick list height auto, min-height min(min, 100%), max-height min(max, 100%), so it fits its rows between them over qListH and the piece's own Height. It still hangs from right under the card (the card never moves) and stays inside the room (100% of the quick panel = down to the bottom of the command menu). Checked: piece Height 300 = 3 rows stood 305 tall (his report); Shortest 200 / Tallest 240 = 3 and 4 rows 203, 5 rows 244 and scrolling; Shortest 120 = 155 / 198 / 244; the card at the same spot every time.

### UI Maker pass 21: Arrows + tiles, the preview arrows and the tile highlights (2026-10-18, mondo: "i dont really like how the arrows look for spell/move previews. they look too simple or childish. add a section for them and the tile highlights to the ui maker" — thickness (too thick now), brightness, pulse, colour, the travelling dots' look + speed, a colour per action; tiles: outline, fill, brightness, colours per situation; "can you show them on screen as im changing them")
- **Where**: UI Maker tab "Arrows + tiles ⧉" and the live dock's "Arrows" button (`liveOn('aim')`, LIVE_MODES). The dock carries a small live board (`ThreeRenderer.lookPreview(canvas)`: its own WebGLRenderer, 7×4 tiles, every situation's tile + the walk / strike / heal / shove arrows + the gold cast glow), sticky at the top of the dock so it stays in view while scrolling; the legend chips under it show the current colours. The game stays clickable behind the dock, so the real arrows and tiles change too.
- **db.ux keys**: arrows `wShaft` solid|dashed|none, `wThick`, `wHead` cone|none, `wHeadLen`, `wHeadW`, `wOpacity`, `wBright`, `wGlow`, `wGlowW`, `wCore` (white-hot line inside), `wPulse`, `wPulseSpd`, `wDots`, `wDotShape` ball|diamond|streak|ring, `wDotSize`, `wDotCount`, `wDotSpd`, `wDotBright`, `wDotCol`; `wc<Kind>` per action (AIM_ARROW_KINDS move / hit / heal / force / util). Tiles `tLine` (outline width, 0 = none), `tEdge`, `tHalo`, `tHot`, `tLineCol`, `tFill`, `tBright`, `tOpacity`, `tPulse`, `tSpeed`, `tSize` (gap between tiles), `tRound`; `tc<Kind>` per situation (AIM_TILE_KINDS: moving, attacks + spells, other, the spell glow). Every number is on top of the game's own look (1 = as the game). Looks: ARROW_LOOKS game / fine / laser / dashed / comet, TILE_LOOKS game / clean / neon / soft / bold (a look resets that side's shape + light keys, colours stay).
- **The hand-off**: hud.js `aimSignal()` (from applyLayout) publishes `window._ewArrowLook` / `_ewTileLook` and bumps `_ewArrowLookV` / `_ewTileLookV` only on a change.
- **Tiles** (three-renderer.js): `_hlFragmentShader` + its TSL twin read shared look uniforms (`_hlLookU`, uLk*; a cloned subfloor material re-shares them, `_hlShareLook`); the defaults reproduce the old frame exactly. Each material records `userData.ewHl = { src, kind }`; the kind comes from the hl type (`_hlKindOfType`), the overlay name (`_HL_OVERLAY_KIND`, weather = none) or the colour (`_HL_HEX_KIND`); `_hlLookSync()` (each frame, once per version) writes the uniforms and repaints every cached material + the scene (`_hlPaint`). The cast glow (`_glowMakeMat`) takes glowFoe / glowFriend through `_ew_glowBase`.
- **Arrows**: `_buildArrowFromPoints` reads `_arrowLook()` (shaft, glow tube, hot core, head, dots, kind colour from `_ARROW_HEX_KIND`); `_arrowTick` runs pulse + dot speed + dot shapes; every board build is recorded (`_arrowBuilds`) and rebuilt on a version change, so a held hover redraws at once. The takeover hide (THE GAME HAS THE BOARD) still runs after them each frame.

### THE TILES TOUCH (2026-11-11, mondo: "i cant make the tiles big enough that they touch at the edges. There is always a little gap no matter what i do with the tile highlight and edge settings")
- **Cause**: every highlight plate is a MESH 0.92 of its square (`_makeHlTile(..., 0.92, ...)`, `_getSharedHlGeo`), and the UI Maker's Size (`tSize` → `uLkSize`) only drew the frame inside that mesh: past 1 it cropped the outline and the 8% gap stayed. His setup already had Size at the old max (1.08).
- **Fix** (three-renderer.js THE TILES TOUCH: `HL_BASE_FRAC`, `HL_SIZE_MAX`, `_hlCover`, `_hlFit`, `_hlRefit`): Size past 1 grows the plate itself. cover = 0.92 + (Size - 1), so **1 = the game's 92%, 1.08 = the whole square (neighbours touch)**, up to 1.12 they overlap a little (the overlap blends twice: a brighter seam, no z-fight, the plates write no depth). Under 1 the shader shrinks the frame as before (`uLkSize = min(1, size)`).
- A plate is BUILT at its cover (`_makeHlTile`, `_drapedTileMesh` for a highlight material, the cursor's sub-floor plates, the acting tile, the dock's preview board), so the drape samples the ground at the real footprint (slopes, steps, the skin line). A plate already on the board when the slider moves is scaled to the new cover by `_hlRefit` (from `_hlLookSync`) until its next rebuild. Wider frames (cursor 0.98, acting tile 0.96, glow 0.96) never shrink; markers under 0.9 of a square and textured decals keep their size.
- Covers: move / jump / climb / blocked, attack reach, spell reach + footprint, heal, inspect, every `setOverlay` (previews, AoE, enemy range), the cursor + selected tile, the underfoot tile, the acting tile, the cast glow. Not the spawn / nexus zones (their own look, PR #1110).
- hud.js: the Size slider goes to 1.12; tip "1.08 = the tiles touch".

### THE STRIKE ARROW: the red arrow in the Attack target menu (2026-10-18, mondo: "when i have attack selected and im hovering or selected on an enemy, i need to see the red attack preview arrow, im in the target menu from the attack button and i dont see arrows at all")
- **Cause**: the only red arrow was the approach preview (`_attackApproachHoverPreview` → `_drawSpellApproachPreview`: blue walk + red strike), drawn only for a target OUT of reach. A target already in reach went through `updateAoePreview`'s non-spell branch, which cleared every arrow and returned; opening the menu on the default pick drew nothing; the target rows had no hover hook.
- **Now** (ui.js `_drawAttackAimArrow` + `window._ewAttackAimArrow`): `updateAoePreview` in attack mode draws a red arc (0xff3333, arc 0.35, flowing dots, unit torso → target torso via `unitSurfaceY`) onto the hovered/picked tile. battle.js `setTool('attack')` calls `updateAoePreview` on the default pick so the arrow is there the moment the menu opens. hud.js `_hrlgTargetBlades` gives attack rows `hoverIn` (arrow onto that row's target) / `hoverOut` (arrow back onto `state.pendingTarget`). Confirm still clears it (`clearAoePreview`), and the PR #302 takeover hide still hides it while the attack plays out. Viewer-local like every preview (no relay). It takes the UI Maker arrow look like every board arrow.
- Checked in a real VS-CPU arena with real clicks: opening the menu, hovering each row, hovering an enemy on the board, picking a row and Confirm (the hit landed, the arrow cleared, no errors).

### THE STRIKE ARROWS: one arrow per body a spell hits + the ricochet hop (2026-10-18, mondo: "also an arrow should show for a ricochet , like from the target to the nearby enemy. and for an aoe or multi target spell i wanna see multiple damage arrows from the caster to the enemies that change with where i am hovering the spell over.")
- battle.js forecastSpellPlan's `hit()` marks `h.direct` on a body the cast itself reaches: an untagged hit or one tagged `random` / `return` / `shockwave` / `delayed` (`_FC_DIRECT_TAGS`). Hops off a victim (bounce, chain hop, fork, split, splash) and knock-ons (collision, pinned, intercepts, afterShot) are not direct.
- ui.js `drawForecastStrikes(plan, caster, fromX, fromY, fromPx)`: an arced crimson arrow (EW_PREVIEW.hit → UI Maker kind 'hit', arc 0.35) from the cast tile onto every direct body; returns the count. The hop arrows stay `drawForecastChain`'s (victim → bounce target).
- Wired into: the armed spell's board aim (`updateIntentPreview`, so it follows the hovered tile), the quick menu row hover (hud.js `_showMoveArrowPreview`: the single aim arrow is drawn only when the forecast hits nobody, e.g. heals / utility / basic attack), the board move-then-cast preview (battle.js `_drawSpellApproachShove` now also draws the strikes + hops from the cast tile, overlay `spellApproachChain`), and the spell target list rows (hud.js `hoverIn` → ui.js `window._ewSpellAimHover`, rows in reach only; leaving goes back to the pick).

### THE SHOT RECORDER, ROUND 2: his framing applied (2026-10-18, token 20261018-shotframe-01-cors)
mondo exported 11 shots (EW_CAMERA_SHOTS_20261018-055717.json): "keeping the caster in the middle except nudged to the
right a little bit because the action menu with the spell list open takes up like half the screen. the target in the top
right of the 3x3 camera grid, but closer to the point in the bottom left of that corner. there should be a little bit of
space between the caster and the target, not overlapping. obviously zoomed in way more. the last one is for when its first
one of my units turns or the top of the action menu with no actions selected. let me drag the shots panel".
- **Averages of his pair shots** (look-up shots and the turn shot left out): caster chest at screen (0.50, 0.39), target
  chest (0.68, 0.30), eye 1.64 tiles from the caster chest, behind-right at about shoulder height (often on the floor clamp).
- **battle.js THE MENU CAMERA, rewritten** (old _menuCamSolve / _menuPoseOf / MENU_CAM_SWING gone): `MENU_CASTER_AT`
  [0.53, 0.40], `MENU_TARGET_AT` [0.68, 0.30], `MENU_EYE_DIST` 1.65 tiles (scaled up to 1.6x for big bodies),
  `MENU_EYE_FLOOR` 0.4 tiles. `_menuShotPose` grid-searches the eye on a sphere round the caster chest (azimuth round
  behind the line, elevation -30..60°), `_menuAim` solves yaw/tilt in closed form so the TARGET chest lands exactly on
  MENU_TARGET_AT, and the cost scores the caster's screen error, terrain occlusion, other bodies in the way and side
  changes. `_menuPoseFromEye` turns eye + aim into the rig's {x,y,elevZ,zoom,tilt,yaw}.
- **The turn shot** (his last shot): `_menuUnitPose` / `_menuUnitShot` — eye `MENU_UNIT_EYE` 1.85 tiles ahead, 0.65 to the
  side of the unit's facing, low, chest at `MENU_UNIT_AT` [0.50, 0.58]; swings 25/50° or flips side when a body blocks.
  Used on a local hand-played unit's turn start (`_tpsUnitShot`), back to the root of the action menu (`_tpsTurnShot`) and
  menu home (`_ewMenuCamHome` when no action is selected).
- **Exact orbit** (three-camera.js sync): while `cam._menuShot` (or `_menuExactUntil`, set when leaving a menu shot and in
  `_captureCineReturnView`) the sky crane, head turn and subject look are off, so the eye sits where the solver put it.
- `_menuAttackTrackLeap` now translates the hold pose by the landing offset instead of re-solving.
- **The SHOTS panel drags** by its header; position saved in localStorage `ew_shot_rec_v1:pos`, clamped to the window.
- Checked in a real VS-CPU arena (headless, 7 s settle per shot): pairs landed caster ≈ (0.53, 0.35-0.44), target ≈
  (0.66-0.73, 0.26-0.35); the turn shot caster ≈ (0.50, 0.58); the panel drag moved and was restored.

### ROUND 2 UNDONE (2026-10-18, token 20261018-shotundo-01-cors)
mondo: "lets go ahead and undo those shots, they didnt turn out the way i wanted". battle.js is back to its pre-#311 state
(the old MENU CAMERA: _menuCamSolve / _menuPoseOf / MENU_CAM_SWING, no turn shot) and the three-camera.js exact orbit is
gone. Kept: the shot recorder and the draggable SHOTS panel. The Round 2 section above is history only.
### THE COMBAT TEXT COLOURS: names by side, damage red, heals green, spells + statuses in caps (2026-10-18, mondo: "there is a green heart emoji for hp which is confusing ... the damage number should always be in red, if its a heal the number should be in green ... Enemy names should ALWAYS be red ... ally name's ... blue (OBVIOUSLY). Status effects need to be capitalized ... spell names need to be made capital ... Easy to tell what is happening at a glance with color coding and caps")
- **Cause**: the log's `decorateTextWithIcons` put the Heal badge (💚) on every "HP", so "takes 45 HP damage" wore a green heart; "Player N" was only coloured before a few words ("turn", "wins"), so "Player 1's team attack is READY" stayed white; dialogue lines (`showBattleDialogue`) never went through the colouring at all, and their whole-line classes painted names too (the defeat line was one colour, name included); names were matched by text, so a mirror match (both sides "Grey") coloured both the same.
- **Now** (battle.js "THE COMBAT TEXT COLOURS", `_ctDecorate`): one formatter for the combat log AND the combat text box (log beats, dialogue lines, prompts — `_renderDialogueBox`). Unit names: your side blue (`.ct-ally`), the other red (`.ct-enemy`), "Player N" too; spell names gold CAPS (`.ct-spell`); status effects CAPS in their badge's colour (the stroke of the STATUS_DEFS icon, `--ct-c`) with the badge in front (`.ct-status`); damage numbers red (`.ct-dmg`), heal numbers green (`.ct-heal`); KO words caps (`.ct-ko`: RETURNED TO THE VOID, IS DEFEATED …). No HP badge. Hotseat keeps P1 blue / P2 red; online each screen colours its own side blue.
- **The tags**: the writer marks names and spells at the source — `_ctName(unit)` (private-use marks U+E001-E009 = player, U+E00A no player, U+E000 end) and `_ctSp(name)` (U+E00B … U+E000). Every `addLog` / dialogue line in battle.js, map.js and ui.js uses them (a mechanical pass swapped `unitDisplayName(` → `_ctName(` and `${spell.name}` / `${x.spellName}` / `${combo.name}` → `${_ctSp(…)}` on those lines). An untagged name falls back to a name match (a name both sides wear: the unit on turn first, the other side after); multi-word spell names from SPELL_BY_ID / RACE_ABILITY_BY_ID / COMBO_REGISTRY are matched too (one-word names only when tagged — "Heal", "Fear" are plain words). The match export strips the marks (`_ctPlain`). **New log lines: write names as `${_ctName(u)}` and spells as `${_ctSp(spell.name)}`.**
- Whole-line `dlg-damage` / `dlg-heal` / `dlg-status` colours in the box are now the box's ink (`color: inherit`, styles-hud.css): the coded words carry the meaning.
- **UI Maker**: the Combat text box piece is `keepCodes` — its All text colour paints the plain words only (`:not(.ct)`), and its Text tab has new parts: Ally names, Enemy names, Spell names, Status effects, Damage numbers, Heal numbers, Knock-out words.
- Checked in a real VS-CPU TDM battle (real `applyDamageToUnit`, `applyStatusPayload`, `addEntropy`, a real kill and the defeat line, a Grey-vs-Grey mirror, the turn prompt), with and without a UI Maker ink on the box.

## ENDS TURN (2026-10-18, mondo: "instead of damaging spells costing 2 ap, they really cost 1 ap and end your turn ... any damaging spell and the basic attack should have a text that says ENDS TURN on its button somewhere, clearly distinguishable from spells that dont end your turn")
- **Before**: row cost pips and the AP press icons showed the whole-pool drain (`TargetQuery.apSpend`), so a damaging spell read 2 AP before a move and 1 after, and hovering a "1 AP" spell flashed 2 icons.
- **Now** (battle.js `TargetQuery.apUse(unit, kind, opts)` → `{ n, ends }`, plus `TargetQuery.spellEndsTurn`): n = what the action costs (1 for an attack / damaging cast, 2 for a combo), ends = it ends the turn (attack, combo, Guard, Escape, structure attack, damaging / Protect casts, Entropy Strike + Finisher rows, the turn's last step; every paid act in Clash). The engine drain is unchanged (`apSpend` / `spendAllAP`), so the press refund still hands AP back.
- hud.js `_hrlgApUseOf` / `_hrlgArmedApUse` feed `b.apUse`; HorologeBlade draws n pips and a red `.hrlg-endsturn` tag after them (root verbs: under the name, where grey-out reasons go). Rows can force it with `endsTurn: true`. The description bar's cost line adds "· ENDS TURN".
- AP press icons (ApPress): an ending action flashes only its cost; the AP left behind gets `.lost` (dark, red slash, no blink) and `.ew-ap-ends` "ENDS TURN" sits under the icons (over them when the icons are in the lower half of the screen).
- **UI Maker**: AP press icons > ENDS TURN words > Where (Auto / Under / Over / Right / Left / Hidden, `ux.aEnds`); text parts "ENDS TURN words" (press piece) and "ENDS TURN tags" (every action list).
- Checked headless in a VS-CPU TDM battle (enemies placed adjacent): Attack / Combo / Guard tags, Elbow Grease tag vs support spells without one, the 1-flash + 1-lost icons, the Where = Right setting clicked in the UI Maker.

### THE COMBAT LOG: the whole match on the right, fading to the top (2026-10-18, mondo: "lets add a collapsaible combat log on the right side of the screen of course editable with the ui maker. it should be easy to read and track damage and health changes, basically the same stuff in the combat text panel but i can scroll all the way up to the start of the match. make it fade towards the top. allow me to adjust the size and everything. one button collapse, auto hide during spell animations/camera movements and any other time it is not necessary")
- **Where** (ui.js `renderFloatCombatLog`, was an empty stub; it already ran on every log / HUD render): `#ewCombatLog` in `#mapRow`, right 12 px, bottom 120 px, 340 × 340. Lines = `state.logEntries` through the combat text box's own filters (`_logVisible` fog + `_isDialogueWorthy`), plus the box's beats that are not log lines (`state.logDialogue`, battle.js `_clogKeepBeats`, written in `_realShowBattleDialogue_impl`: round-end heals, Free action!, FLOW STATE …; a beat whose words are ≥ 70 % in one of the last 40 log lines is the same news and is left out). Each line goes through `formatCombatLogLine` / `_ctDecorate`, so names by side, damage red, heals green, spells + statuses in caps read exactly like the box. Incremental: only new entries are formatted and appended; a reset log / another viewer / another filter rebuilds. DOM capped at 3000 lines.
- **HP after a hit**: `addLog(msg, vis, hp)` — an entry with `hp` becomes `{ m, h: [hp, maxHp] }` (numbers only). applyDamageToUnit passes it on its "takes N HP damage" line; applyHealingToUnit notes the healed unit (`_clogNoteHp`) and the heal line written within 1.5 s that names it (tagged or plain) takes it (`_clogHealHp`, log lines and box beats). Drawn as a small bar (green > 50 %, amber > 25 %, red) + `hp/max`.
- **Fade + scroll**: a mask on the whole box (`--clog-fade` 45 %, `--clog-top` 0); the mouse on it clears the fade (`--clog-top-h`). It sticks to the newest line unless scrolled up; then a ▼ NEW chip. Wheel / drag / clicks on it never reach the board (stopPropagation).
- **Fold**: ▾ (or the COMBAT LOG word) folds it to its bar; localStorage `ew_clog_folded`, viewer-local. The folded height is inline `auto !important`, so a UI Maker Height never holds it open.
- **Away**: three-renderer `_syncTakeoverHighlights` (THE GAME HAS THE BOARD, PR #302) now also writes `body.ew-board-busy` (the same `busy`: playing out, CPU / opponent turn, camera tween, banner, post-cast hold) and `body.ew-board-cam` (`_takeoverCamBusy`: camera flight, cinematic, death close-up, banner, a cine shot), only when they flip. CSS hides the log on those (+ `body.ew-spell-shot`) in 0.18 s and brings it back 0.5 s after (so a pan between two beats never blinks it); never while the mouse is on it (`.hold`); always shown in the UI Maker Layout view (`html.uim-arranging`). Off a battle / after a winner / while empty it is `display: none`.
- **UI Maker**: piece `clog` (Battle, "Combat log", keepCodes, noScroll) = move / scale / size handle / hide / panel look / text look; TEXT_PARTS: title, collapse button, round lines, HP numbers, ally / enemy names, spells, statuses, damage, heal, KO, big words. Its own section (`clogForm`, db.ux `l*`): Lines (combat lines | everything), HP after a hit (bar + number | bar | number | off), Round lines, title, Flash new lines, Fade length %, Left at the top, Clear while the mouse is on it, Hide while (the game has the board | spell shots + camera | never), Space between lines, Backing. uxCss writes the CSS; `clogSignal` publishes `window._ewLogLook = { auto, show }` and re-renders the log.
- **Online**: nothing relayed. The guest builds its own from the synced `logEntries` / `logDialogue` (only the host writes beats); its own colours, its own fog filter, its own fold.
- **Steady end of round** (2026-10-19, mondo: "during the end of round, the combat log keeps fading in and out between camera movements, either keep it on or keep it off for the end of round"): kept ON. battle.js `_setRoundAdvance` mirrors `_roundAdvanceInProgress` into synced `state._eorLive` (`isEndOfRoundLive()`); three-renderer `_takeoverBodyClasses` sets `body.ew-eor`; styles-hud.css keeps `.ew-clog.auto-board/auto-shots` up under it ("Hide while: Never" unchanged). Up from the first beat (status ticks) through the round banner, storms and announcements; it hides again on the first unit's pan. Browser-checked: a real round 2→3 end of round, visible at every sample through 8 camera flips.

- **Short opening** (2026-10-19, mondo: "Take this entire thing out of beginning of the combat log. all that is needed is \"A fight breaks out!\""): battle.js `_afterVSSplash` (THE SHORT OPENING) empties `logEntries` / `_fullLogEntries` / `logDialogue` right before the round-1 passives and writes the one line "A fight breaks out!", every mode. Gone: the mode rules (Arena, TDM, Domination, CTF, Hotspot, dungeon floor), Nexus rules, the Keys line placement wrote, the training notes, "Battle started for match N", the ranked line. The ⚡ Round 1 divider and the Squad Leader line stay. Rules screens and banners are untouched.
### THE SELF-CAST CONFIRM: self-casts wait for the green CONFIRM (2026-10-18, mondo: "self cast spells still get a confirm button, im tired of clicking on an aoe not realizing its a self cast and then it automatically goes off. the self cast doesnt need a target list since it can only be the caster, it just needs the green confirm button after i click it")
- battle.js `setTool`: a self-cast (`isSpellSelfCast`) no longer fires on the pick. It arms `pendingTarget = {caster tile, selfCast: true}` in the `'spells'` aim view with the footprint up (`updateAoePreview`). The confirm (HUD CONFIRM, a click on the caster, or LMB in Strike Mode) goes `selectTargetFromMenu` → `_fireSelfCast` (keeps Crossfire's MOVE→CAST step). A spell whose only valid target is the caster now lists the caster pre-marked ✓ instead of firing.
- Board while armed: hover never re-aims or clears it (`updateHoveredTarget` returns early); a click on any other tile beeps "… is cast on X: press CONFIRM." and keeps it armed.
- hud.js: the aim view for a self-cast has no target list (`_aimSelf`), mode label "<SPELL> — SELF CAST · CONFIRM TO CAST", the big green CONFIRM reads "CONFIRM — SELF".
- Quick menus (enemy / ally): `_hrlgSelfCastRow` wraps self-cast rows. The first click arms the row (✓, footprint), the inline green CONFIRM or a second click casts. The arm key (`_hrlgSelfArmKey`, module-level, never on `state`) holds menu + caster + row + tile + AP and is dropped once no quick menu is up. Tile-menu spell rows keep setTool's caster pick for self-casts.
- Online: the guest arms locally (setTool still relays), the confirm runs the same `doSpell` relay as every other confirmed spell.

### THE AOE PLACEMENT: quick-menu area spells wait to be placed (2026-10-19, mondo: "when i choose a placeable aoe spell from a unit's quick target menu, it needs to let me place it first, not just fire automatically")
- hud.js `_fireEnemyAction` (enemy AND ally quick menus): a row whose spell is a tile-aimed area (`_hrlgPlaceableAoe`: isTileAoeSpell, or any other tile-targeted, non-self, non-directional, non-teleport kind whose footprint is more than one tile) no longer casts on the pick. `_hrlgArmAoePlacement` runs `setTool('spell', name)` (the Abilities pick: 'spells' aim view, range lit, tactical framing) and sets `pendingTarget` on the row's own centre (the off-centre aim, `a.aim`; else the clicked unit) with the footprint up. From there it is the normal free aim: hover moves the footprint, a board click on the shown tile or the green CONFIRM casts, BACK/ESC cancels.
- MOVE rows walk / jump first (unchanged), then arm from where the caster stands (the aim re-picked from there; a guest keeps the row's aim). Self-casts keep `_hrlgSelfCastRow`; beams, teleports and single-target rows still fire on the pick. Tile quick menu already armed (no change).
- Online: the guest arms locally (setTool), the confirm runs the same doSpell relay as any confirmed spell.
- Browser-checked in a VS-CPU TDM: Meteor from an enemy's quick menu armed with AP/MP untouched, footprint followed the cursor, cast on the click; a MOVE → Meteor row walked one tile, armed, cast on CONFIRM.

### THE CONFIRM FIRST: a quick-menu AoE lands on CONFIRM, back frees it, back again returns to the quick menu (2026-10-23, mondo: "so when i click on an aoe spell from an enemys quick target menu and it makes me click the tile again and then confirm, when its on confirm the camera goes to a different angle that is not tactical over the board, please fix. and the first click on the aoe spell should take me straight to the confirm, but right clicking to go back should let me place the aoe, and right click from there would go back to the enemys quick action menu")
- Cause (browser-reproduced): the arm (PR #344/#357) set the pick at the row's aim, but the hover re-aimed it on the way to CONFIRM and leaving the board cleared it, so the player had to click a tile again; a board click on a unit's body then ran `_tpsTargetShot` = the low menu two-shot while CONFIRM waited.
- hud.js `_hrlgArmAoePlacement(unit, spell, x, y, fromId)` now also sets `state._quickAoeStage = 'confirm'` + `state._quickAoeFrom` (the enemy / ally whose quick menu it came from). The CONFIRM names that unit; the aim is still the row's own centre (the off-centre aim its forecast read).
- battle.js `updateHoveredTarget`: in the 'confirm' stage the hover leaves the pick alone (like the self-cast lock). clickTile + `selectTargetFromMenu`: a pick on another tile moves to 'place' and skips the menu two-shot (the tactical TILE_PICK_TILT range fit from setTool stays). setTool clears the three fields.
- ui.js `handleBackAction` (right-click / ESC / BACK chip / pad B): 'confirm' → 'place' (footprint follows the cursor, the usual click/CONFIRM casts); 'place' → `quickAoeBackToMenu()` = the quick menu of `_quickAoeFrom` with its two-shot (window._ewMenuCamTarget). The aim panel's CANCEL row goes straight to `quickAoeBackToMenu`. Prompt bar: "press CONFIRM to cast · right-click to place it yourself", then "right-click: back to <unit>'s menu".
- Online: per-viewer UI (`_quickAoeStage`, `_quickAoeFrom` in the state-sync skip list + `_guestUIKeys`); the cast is the usual doSpell relay.
- Browser-checked in a VS-CPU arena (Bigfoot, Entangling Roots from Popstar / Martian / Wizard quick menus): pick → CONFIRM aimed at the unit with the camera on the board (tilt 20); the mouse crossing the board to CONFIRM keeps it; CONFIRM casts in one click; right-click → placement; right-click → Martian's quick menu + two-shot; CANCEL → quick menu; a click on an enemy body while placing keeps the tactical view.

### THE CONFIRM FRAME: a quick-menu AoE's CONFIRM step frames the cast, not the whole reach (2026-11-05, mondo, Wizard's Meteor on a Chess Piece in the Training Room, CONFIRM / BACK / CANCEL up: "and it zooms too far out too")
- Cause (browser-reproduced, VS-CPU 8×8 Training Room, Meteor armed from an enemy's quick menu): the arm (hud.js `_hrlgArmAoePlacement`) runs `setTool`, whose free-aim tile pick frames the spell's whole lit reach (`_frameSpellTilePick` → `_tilePickFrame`, min ±3 tiles); with Meteor's range 4 from mid-board that is the whole board, and the CONFIRM step kept it.
- battle.js `_frameQuickAoeConfirm(unit, spell, x, y, fromId)` (window): the CONFIRM step re-frames to the caster, the AoE footprint at the aim and the unit it was picked for, bodies included (`CONFIRM_FRAME_BODY` 1.2 levels), same tactical tilt (TILE_PICK_TILT) and the free area the menus leave (`_menuFreeArea`, PR #945's band above the low panel). `_tilePickFrame(unit, tiles, fa, opts)` takes `opts.minHalf` (here `CONFIRM_FRAME_MIN_HALF` 1.5 tiles instead of 3); the refit (`_tilePickArmRefit`) keeps the opts. hud.js `_hrlgArmAoePlacement` calls it last.
- ui.js `handleBackAction` CONFIRM → placement: `_frameQuickAoePlace` frames the whole reach again (placing it yourself needs the range). A board click that moves the pick keeps the camera.
- Viewer-local camera, nothing relayed (the guest arms its own quick menu). Tune: `CONFIRM_FRAME_MIN_HALF`, else TILE_PICK_MARGIN_H/V.

### THE RIGHT-DRAG OVER THE MENU: a right press on the action menu orbits, only a plain right-click backs out (2026-10-20, mondo: "after i click an aoe spell from the quick action menu, if i want to move the aoe spell around to a different spot i will rotate the camera around to get a better view, but the right click goes back in the menu even though i am right clicking and dragging/holding")
- Cause: the Horologe rig (`.hrlg-rig`: Abilities list + target list, a solid hit block over the lower-left of the board while an AoE is placed) took BACK on its React `onContextMenu`, which Mac/Linux fire on the PRESS, so any right press over it backed out at once, and the orbit never started (the rig is outside the board's `_boardWheelParent`).
- hud.js `_hrlgRightPress` (rig `onMouseDown`, button 2): the RELEASE decides with the board's rule (no travel past 3 px, released within 450 ms by event timeStamp) → `pressBack`; a drag or a hold does nothing on the menu. `onContextMenu` only prevents the browser menu while a press is tracked or just ended (Windows fires it after the release); with no press behind it (menu key) it still backs.
- state.js: the orbit start is `_orbitDown(e, fromHud)`; a document mousedown listener starts it for a right press inside `.hrlg-rig` in battle, and the board's own clean-click BACK skips those (`_tiltFromHud`) so one click is one back.
- Viewer-local input, nothing relayed. Browser-checked in a VS-CPU TDM (Meteor armed from the enemy quick menu, and from Abilities): before, a right-drag starting on the menu backed out with the camera still; after, it orbits (yaw +80-90°) with the placement kept; a right-hold keeps it; a plain right-click on the menu or board still backs one level (Mac and Windows event orders).

### THE PRESS MARKS + UI Maker pass 22: the green ! over the enemies a hovered spell presses (2026-10-18, mondo: "hovering over a spell from the abilities menu needs to show the green exclamation point super effective icon on the enemy units that spell is super effective against. this way i can see what is super effective without clicking on an enemy first. also make the icon more clear like give it an outline or add it somewhere in the ui maker so i can make it look better")
- Hover a spell row in the abilities menu (hud.js `_hrlgSpellBlades` hoverIn) → battle.js `previewSpellPressMarks(name)`: every enemy the
  viewer can see (`_shouldCameraFollowUnit`, the screen-true fog gate; Blind/Jammed solo sight comes with it) for which
  `forecastPressOn(caster, enemy, spell)` presses (aimed at that body, in reach or not) gets a mark. Same rule as PR #295:
  only a hit the refund really pays for. Shows even when the row is greyed (no AP / no target in reach). Cleared on hoverOut
  and by `clearSpellRangePreview` (every cast / mode change). Viewer-local, nothing relayed (the guest's own hover reads its
  own state copy).
- three-renderer.js `showPressMarks(ids)` / `clearPressMarks()`: `.ti-press-mark` DOM marks in the intent badge overlay,
  re-projected every frame (`_updatePressMarks` in the loop) at the unit's `_ew_spriteTopY`, so camera moves keep them on the
  head; dropped when the phase leaves battle or an action executes.
- ONE LOOK for every green ! (the intent badges' `_SE_CIRCLE_HTML`, the menu rows' `.hrlg-supereff`, the marks): ui.js
  `_seBangHtml(px, big)` (window._ewSeBangHtml) builds it from CSS variables `--ew-se-fill/-mark/-line/-lw/-glow/-rad/-menu/
  -big/-lift/-anim`; the var() fallbacks are the defaults (green, dark !, 2px WHITE OUTLINE new, glow, mark 26px, 36px above
  the head so it clears the name plate, bobs).
- UI Maker: Arrows + tiles ⧉ > "Super effective !" (top of the panel, with a specimen of the mark, the badge and a menu row):
  db.ux e* (eHover, eBig, eLift, eBob, eFill, eMark, eLine, eLineW, eGlow, eShape, eMenu) → hud.js `seSignal()` sets the
  variables on <html> + window._ewSeLook.hover. Browser-checked in a VS-CPU battle: 4 marks on 4 pressed enemies, none on the
  fogged ones, gone on leave; Square + outline 4 + size 40 + red fill changed the marks on the board live.

### THE ONE MARK: the abilities menu's green ! on every hovered cast (2026-10-26, mondo: "when i hover over a spell from the ablities menu, i like the way the super effective icon looks on the targets, but hovering over a spell from a unit's quick action list does not show the same super effective on them. And in one screenshot im hovering over wall of fire and its not showing super effective over the selected target's head. So i just want to combine all of those into one coherent thing that looks like the way it does from the abilities menu" + "from the quick action menu, it will still show other useful info like resisted or grounded or poisons it etc, so keep that")
- three-renderer.js `showPressMarks(ids, halfIds, group, lifts)` / `clearPressMarks(group)`: group 'menu' = the abilities
  hover (battle.js previewSpellPressMarks / clearSpellPressMarks('menu')), 'forecast' = a hovered cast's preview. Each group
  replaces only its own; no group clears both. A forecast mark on a body removes another group's mark on it (one ! per body:
  the menu marks linger from the row clicked to arm a spell). lifts {id: px} = least height over the head.
- ui.js `_ewShowForecastPressMarks(ids, half, lifts)`: `_fcRenderBadges` (quick lists, tile menu hover, board aim) and the
  non-forecast `updateIntentPreview` path mark every body the cast presses (h.press / `_pressOf`, a bane's h.superEff). The
  plates keep every word (SUPER EFFECTIVE, RESISTED, IMMUNE, GROUNDED, the statuses); only their small ! moves up to the head,
  lifted over the plate stack (`_seStackLift`: 10 + yOff × 1.2). `clearIntentPreview` clears 'forecast'.
- hud.js `_showMoveArrowPreview`: a row the forecast does not read (Wall of Fire = terrainCreate, not in _FORECAST_KINDS,
  so it drew nothing: the bug in mondo's screenshot; attack + combo rows) marks the target from the row's own `press`.
  `_clearMoveArrowPreview` clears 'forecast'.
- battle.js `forecastPressOn`: a `missesFlyers` spell never presses an airborne flyer (the abilities hover marked a Ghost
  for Wall of Fire, which PR #532 made pass under it).
- UI Maker "Over the enemies" off: no head marks anywhere; the plates keep their small ! as before. Viewer-local, nothing
  relayed. Browser-checked (harness): quick list Wall of Fire + Fireball, abilities hover, board aim (one ! over the plates).

### UI Maker pass 23: Spawn + nexus zones (2026-10-19, mondo: "add them to the arrows and highlights section so i can change their settings and appearance and glow and all that")
- Arrows + tiles ⧉ has two tabs over the little board: "Arrows + tiles" (as before) and "Spawn + nexus zones" (UI.aimPrev;
  `ThreeRenderer.lookPreview(cv, 'zones')` = an 8 × 4 board with your spawn, a neutral, a yours and an enemy nexus and the
  enemy spawn, built by the board's own `_zoneMaskDraw` / `_zonePaint`, own maps + materials + context).
- db.ux zs* (spawn zones: TDM strips + Arena spawn nexuses) and zn* (every other nexus), keys from hud.js `zoneDefs(pre)`:
  Show, Fill, Rim, RimStyle, RimW, RimIn, Soft, Round, Glow, GlowW, Halo, HaloW, Pat / PatAmt / PatScale, Bright, Op,
  Pulse, PulseSpd, Wall, WallOp, ColAlly / ColFoe / ColNeutral. `zoneSignal()` → window._ewZoneLook {spawn, nexus} +
  _ewZoneLookV → three-renderer.js `_zoneLook()`. One-click ZONE_LOOKS per side (colours + Show stay).
- Reset groups are now `uxGroupOf(k)`: the first letter, except the zones' first two (zs / zn), so each side resets alone.
- Viewer-local like the rest of the UI Maker: nothing relayed, the guest draws its own look over its own state copy.
- **Both at once (2026-10-19, mondo: "with the nexus and spawn zones, i would like the option to edit that together or copy
  paste the settings from on to the other")**: a "Spawn + nexus together" block heads the tab. **Edit both together** = db.ux
  `zLink` (UX_DEF, false): the tab shows ONE form ("Spawn + nexus zones", the zs keys) and hud.js `zoneTwin(k)` makes every
  change land on the other side too (the data-xpath ranges / checks / colours, the data-xset segments), plus the one-click
  looks and **Reset both** (uxreset zs resets zs + zn while linked). Turning it on while the two differ asks "Which look should
  both start from?" (zonelinkfrom zs | zn copies that side over, then links; UI.zLinkAsk); a saved zLink with sides that differ
  shows the same ask. Unlinked, **Copy: Spawn → nexus / Nexus → spawn** (zonecopy) puts EVERY zone key of one side (Show and
  the colours too, `ZONE_KEYS` = zoneDefs keys) onto the other, one undo step. The renderer is unchanged (zoneSignal still
  publishes both looks). Browser-checked in a VS-CPU Arena (spawn nexuses + the earth nexus) and TDM (the spawn strips): the
  spawn colours alone turned only the spawn zones green, the copy turned the earth nexus green too, linked colour + light walls
  changed every zone, Undo / Reset both / unlink behaved.

### UI Maker pass 24: Floating text, the pops over the units (2026-10-19, mondo: "in the ui maker, lets add a floating text editor like for the damage and stuff. make it like the arrow and tile highlights editor where i can see a preview of what the floating text will look like with a model with a nameplate for scale")
- Live mode `float` (dock head button **Pops**, tab "Floating text" in TABS). db.ux f* keys (UX_DEF, hud.js): font / weight / case /
  letter spacing / icons, sizes (numbers, words, smallest + biggest number and smallest word as % of the screen height, big-hit
  swell, small hits smaller), outline + its colour, shadow, shine, gradient or flat, glow + its colour, the hit read (element
  colours, CRIT stamp, weakness icon, killing-blow glow), motion (rise, life, pop, fade start, start height chest/head/above,
  scatter, word wait, gap), which pops show (damage, heal, MP, TOTAL, hit words, status words, XP/pickups/Nexus) and a colour per
  kind (`fc<Kind>`, FLOAT_KINDS). Looks row FLOAT_LOOKS (As the game, Clean, Pixel, Comic, Impact, Glow). Reset = `xReset('f')`.
- `floatSignal()` (in the applyLayout signal chain) publishes ONLY the keys that differ from UX_DEF as `window._ewFloatLook`
  (null when untouched, so an untouched look draws the exact old pops) and bumps `window._ewFloatLookV`; a picked font is
  `document.fonts.load`ed first (a canvas never fetches one) and the version bumps again when it lands.
- three-renderer.js: `_buildFloatTextCanvas(text, kind, look)` reads the look (fonts, weights, case, emoji strip, colours as
  gradients from one colour, outline/shadow/shine/glow, chip). `_floatSpawn(ctx, ...)` + `_floatStep(ctx, cam, viewW, viewH,
  fullH, pane)` are the ONE spawn + step for the board (`_floatGameCtx`) and the preview: rise/life/pop/fade/start/scatter/wait/
  gap and the min/max sizes; Size multiplies AFTER the min/max clamp so it shows at every zoom. `_floatShows` hides a pop group.
  `startFloatingText` / `ThreeAnim.floatingText` return the pop (null when hidden) and battle.js dresses only that one.
- battle.js `_hitReadStyle` reads the look (elem, stamp, glyph, swell, killGlow); `window._ewHitReadDress(c, kind, opts)` lets
  the preview dress its pops with the same hit read. Viewer-local styling on both ends (the pop facts already ride the relay),
  so nothing new is relayed (RULE #2).
- The preview: `ThreeRenderer.floatPreview(host, opts)` = its own WebGL context (like lookPreview): the race's rigged model on a
  few tiles, its name plate (`_buildClonePlate`, global .tp-wrap CSS so the Name plates look shows), the battle lens (FOV 45,
  40° pitch, 45° yaw, board / turn / close-up distances) and a crop of a whole screen this size (setViewOffset), so number,
  plate and body keep battle proportions. Beats (FLOAT_PREV_BEATS): Hit, Crit, Heal, Status, Miss, MP + XP, Combo, KO; Loop;
  model picker (this turn's unit in a battle, else Fortune teller, or any race with a 3D model). A look change redraws the
  pops on screen at once.
- Browser-checked (scratchpad probe, jsdelivr served from a local npm mirror since the sandbox proxy blocks it): the dock
  preview showed the model, its plate and looping pops; in a VS-CPU arena battle each control was set through the dock's own
  inputs and the next real pop (window.showFloatingTextAtTile) was measured against one before.

### UI Maker pass 25: the floating text's gradient + layout (2026-10-20, mondo: "for the floating text, add more options for the gradient like the angle and all that" and "they like stack on top of each other but i want them to do more of a scatter and be side by side or and on top of each other, can we add settings for that, more motion settings i guess")
- **THE GRADIENT** (Pops > section "Gradient"; "Number fill" moved here from Outline + light): Type Linear / Radial / Sweep
  (fGradType), Angle (fGradAng, CSS degrees, 180 = top to bottom = the game's; the Sweep's start angle), Size % (fGradLen),
  Shift % (fGradOff, linear) or Centre left/right + up/down % (fGradX / fGradY, radial + sweep), Colour stops As the game / 2-5
  (fGradStops; each stop fGs<n>At %, fGs<n>Sh -100 darker .. 100 lighter, fGs<n>Col own colour, '' = the pop's own colour so
  damage stays red and heals green; picking a count re-spreads them evenly, `fgsSpread`), Bands (fGradBands, hard steps),
  Repeat (fGradRep), Reverse (fGradRev), Words get it too (fGradWords: words wear their kind's gradient, or one made from their
  colour). Only the controls the picked type uses show.
- three-renderer.js `_floatStops` (stops → reversed → banded → repeated), `_floatGradient` (linear: the line through the ink
  box's centre at the angle, half length (|w sin| + |h cos|) / 2 × Size, so 180° at 100% is exactly the game's cy - 0.62 →
  cy + 0.55 of the font size; sweep: createConicGradient, falls back to linear where missing), `_floatPaintRadial` (an ellipse
  through the box's corners: the text on a scratch canvas, source-in, the gradient under a scale transform). The hit read's
  element tint still works (it re-tints by luminance).
- **THE LAYOUT** (section "Layout", When pops meet, fLay): Stack (the old `_layoutFloatTexts`, untouched), Side by side,
  Side + stack (fRow pops in a row, then a row up), Scatter (fScat % of the screen height: each pop thrown that far on its
  own random heading, then on along it until clear). Gap above / below (fGap, moved here from Motion) + Gap beside (fGapX).
  `_floatPlaceFree`: candidates beside / above what is placed, the first clear one nearest (each pop leans to its own side,
  `tw.rnd`), keeps its last spot while it stays clear (no flip-flop), snaps clear at once and eases back like the stack.
  Placed order unchanged: newest number keeps its spot, so a word never covers a number in any layout.
- **Motion** adds Path (fPath: Rise = the game's ease-out, Steady, Hop = up and back onto its spot, Bounce = a hop and two
  smaller ones, `_floatRiseT`), Drift sideways (fDrift × 5% of the screen height over its life, random side), Tilt (fTilt,
  a random lean up to that many degrees). The old "Scatter" slider (fSpread) is now labelled "Random spot".
- All viewer-local like the rest of the look (nothing relayed). Browser-checked in a VS-CPU arena battle (sandbox at 5 fps
  with the perf lens at res 0.35, post + shadows off): every gradient control changed the next real pop's fill (measured by
  the ink's left / right / top / bottom colour and a contact sheet), and each layout's burst of 3 numbers + 3 words measured
  0 overlaps with the spread going sideways for Side by side, both ways for Side + stack and Scatter.

### THE GAME DEFAULT THEME: mondo's Entropy Wars Theme (2026-10-18, mondo: "can we add these ui settings as a preset but also make it the default for the game", with his export Entropy_Wars_Theme.ewtheme.json)
- **The preset**: hud.js `UIM_PRESETS` opens with `p_entropy` "Entropy Wars Theme", his exported theme as a literal with every value as exported (only the id is the preset's own; `slices` was empty, so no images). Read-only like every preset: editing it makes a copy.
- **The default**: `HUD_THEME_DEFAULT = 'p_entropy'` (getHudTheme / setHudTheme fallback, UI Maker `globalId()`, the fallback after deleting the theme the game wears). `HUD_THEME_BASE = 'crystal'` keeps Classic Blue as the token base with no data-hud-theme. Only a profile that never picked a theme (no `ew_hud_theme`) gets it; a picked theme stays.
- Checked in a real browser on a fresh profile (no ew_ui_maker / ew_hud_theme): the battle HUD opened in it, the UI Maker showed it as PRESET + IN THE GAME, and the generated `<style id="ew-ui-maker">` was byte-identical to the one his own export makes when loaded as a custom theme.
- **2026-10-27 swap** (mondo: "can we bake these into the game", with Entropy_Wars_Theme.ewtheme1.json): `p_entropy` now holds his newer export, every value as exported (heads + buttons parallelogram `para` size 16, button colour edge, purple `#931dff` to blue `#63bdff` selected row with gold ink, rows `'Press Start 2P'`, titles `'Ghiya Strokes Italic'` (an R2 @font-face in index.html), titleWeight/titleSize/rowSize, effect hard2). The 10-18 export stays pickable as `p_entropy_1018` "Entropy Wars Theme (Oct 18)". Same default rule: a profile that picked a theme or saved UI Maker edits keeps them; anyone on the default (or who picked "Entropy Wars Theme") gets the new look. Checked on a fresh profile in a real browser: the page's `p_entropy` deep-equals the export's theme; team select, match select, battle HUD and party builder wear it (shots in /mnt/project-files/ui-theme-default/).

## THE RETRO PARTS (2026-10-18)
mondo: "what is the point of the retro filter toggle that says dither + grade if there is already a dither slider ... what if i want pixelate but no dither?"
- The old "Retro Filter" toggle switched the whole retro pass (pixelate + grade + dither + quantize + grain) and collapsed the Retro / Haunted section, so pixelate needed it and brought the rest along.
- Now the toggle is **Color Grade** (mood tint, levels, saturation, Color Depth quantize). three-post.js `_retroLive()` runs the pass while ANY part is on: grade, Pixelate > 1, Dither > 0, Grain > 0. Uniform `uGradeOn` gates `grade()` in all three shaders (GLSL `_RetroShader`, the pmndrs frame built from it, the TSL `_ngFrame`). The dither + quantize block runs only when the grade is on or Dither > 0, so Dither 0 = no weave at all.
- Pixelate with no dither = Color Grade off, Pixelate 2x+, Dither 0. The section stays open (toggle no longer re-renders), summary lists the live parts.
- Ownership: `ew_retro_owned` (localStorage) marks every retro setting the player SET in the menu; a scene look (map / room `look.retro`) only fills settings the player never set. Before this, every look's `pixelSize: 1` beat a Pixelate slider left on its 2x factory value.

### UI Maker pass 22: the colour edge follows the button shape + the Trapezoid shape (2026-10-19, mondo: "see the colored lines sticking out at the left end of the action menu? those need to be put into the ui maker or they need to automatically follow what the shape of the button panel is so that they dont stick out like that. also i would like a trapezoid shape for the panels please, the closest right now is shard but i want a trapezoid with straight top and bottom edges")
- **The cause**: the battle surface's `keep` rule drew each command row's colour (`--bc`: move teal, attack red, a spell's type) as `box-shadow: inset 3px 0 0` on the square box. A skin's border-image fill covers an inset shadow, so under his shard skin only the part OUTSIDE the slanted shape showed: a straight line with a round top poking out at the left.
- **THE COLOUR EDGE** (hud.js after `roleSkin`): `edgeCss(S, T)` for surfaces with `edge: { row, sel, dead, pe, legacy }` (battle rows; the Sample windows preview on `::after`, its MOVE / ATTACK / ABILITIES / ITEMS carry the verbs' `--bc`). A skinned row gets `isolation: isolate` + a `::before` at `z-index: -1` (above the skin, under the words) filled with `--bc` and clipped by `edgeClip(s, E)`: `edgeChain(s)` = the shape's left side as `[x%, x px, y%, y px]` points (whole shapes in % because they are stretched, sliced shapes in px corners; 9-slice images count as square), moved right by the gap, as wide as the width, ends cut by the end gap (px-exact on sliced corners). Auto gaps = just inside the outline (in % for whole shapes, whose outline stretches). The selected row follows the Selected skin's shape. A role with no skin keeps the old inset line (`legacy`), so skinless themes look as before.
- **Settings** (`skins.button.edge`, `skins.buttonSel.edge`; Selected's unset keys come from Button; edge is left out of the bake cache key): Skins > Button / Selected > "Colour edge": Show, Width, Gap from the side, Gap at the ends, One colour (off = each action's own), Opacity, Greyed-out rows (Button only), Reset edge.
- **THE TRAPEZOID** (`trap`, a whole shape like shard): straight top + bottom, the Slant slider (-40..40 = 0..20% of the width; above 0 the top is the short edge, below 0 the bottom) + "Lean one way" (`lean`, both sides slant the same way; shapePath key `trapl` via `shapeKey(s)`). Also in card-part skins (`qpShapeClip`). Like every whole shape it is stretched to the box, so its outline is thinner along the top and bottom of a wide row (as shard).
- Browser-checked in a VS-CPU battle (local files swapped in for the CDN): the default theme's stripes now sit inside the shard's slanted side; all 14 shapes (trapezoid +/- slant, leaning, hex, round, pill, bevel, notch, scoop, diamond, circle, square, jagged, tab, pixel) keep the band inside; the spell list's type colours follow it; Width / Gap / One colour / Opacity / Greyed-out rows / Selected-only / no skin all changed the rows; the UI Maker's Trapezoid button, Slant -14 and Lean drew \‾\ rows live.
- **THE PARALLELOGRAM** (2026-10-20, mondo: "on the thread where i asked for a trapezoid, i meant a parallelogram, please add a parallelagram too"): its own whole shape `para` beside Trapezoid (kept) in every shape picker (SHAPES: theme roles + card-part skins). Straight top + bottom, both sides lean the same way: Slant -40..40 = 0..20% of the width, above 0 leans right (/ /), below 0 leans left (\ \); picking it sets Slant 12 like Trapezoid. Same outline as the leaning trapezoid: shapePath / insetSize / edgeChain / qpShapeClip share the `trapl` path, so the colour edge follows its slanted left side. Browser-checked in a VS-CPU arena under the Entropy Wars Theme (local hud.js in place of R2): Button + Selected set to Parallelogram drew / / rows in the UI Maker sample and the battle menu with each row's colour band inside the slant; Slant -14 flipped them to \ \ with the bands following.
- **End gap clamp** (after review, 2026-10-19): `edgeClip` wraps every y in `clamp(min(top, mid), y, max(bottom, mid))`, so a Gap at the ends past half the row closes the band in the middle and keeps it shut. Before, a 21-24 px end gap on a 42 px battle row crossed the ends and brought the band back as a growing block in the middle. Measured on the ABILITIES row: 10 px = 18 coloured rows, 16 px = 6, 19 / 20 / 21 / 24 px = 0; trapezoid and shard at 24 px = none.

### MORE FONTS: 61 Google fonts in every UI Maker font list (2026-10-20, mondo: "can we possibly add more fonts to the game")
- **Where they load**: index.html, a second Google Fonts link under the game's own (comment MORE FONTS). Only the @font-face
  rules load there (about 6 KB compressed); a font file downloads once text on screen uses it, so an unpicked font costs
  nothing. Same host as the game's nine web fonts, so nothing new goes to R2. Japanese display faces (Dela Gothic One,
  Reggae One, RocknRoll One) were left out: each one's rules alone are ~115 KB.
- **The list**: hud.js `FONTS` is now in groups; an entry `[null, name]` opens one, and `fSelect` draws them as `<optgroup>`
  headings: The game's own, Pixel + retro, Fantasy + medieval, Sci-fi + tech, Bold + display, Horror, Hand-drawn +
  typewriter, On your computer. The groups after the game's own list the families in the index.html link's order: add a
  font in BOTH places. The floating text list (`FF`) keeps the groups (`f[0] !== ''`).
- **The picker**: `fFont(label, path, val, opts)` = the list plus a line of sample text in the picked font under it (no line
  for the game's own face). Every font list uses it: Text tab body + title, Layout part text, Name plates, scoreboard text +
  score, Floating text numbers + words. The canvas pops already load a picked face first (floatSignal `document.fonts.load`).
- Browser-checked (scratchpad probe, VS-CPU arena): all 61 load a face and measure differently from their fallback on a
  canvas; the Text tab's stand-ins, the battle menus + HUD, the name plates and a real pop (showFloatingTextAtTile) all drew
  the picked fonts.

### UI Maker pass 27: THE CRIT LOOK (2026-10-21, mondo: "and let me change how the critical hit stamp looks or choose to just make it normal text")
- Pops > new section **Critical hit** (hud.js `floatCritForm`, after Hits; the Hits section's old "CRIT stamp" box moved
  here as the third choice). **Show a crit as**: Stamp (as the game) / Text / Nothing (`fCrit`; a look saved with the old
  box off reads as Nothing, uxMigrate drops `fStamp`). **Word** (`fCritWord`, '' = CRIT on a stamp, CRIT! as text).
- **Stamp** look (`fCrit*`, floatSignal -> `L.crit` = only the keys that differ): Shape Burst + plate (the game's) / Plate /
  Burst (the word on the burst) / Round / Just the word (`fCritShape`), Burst points (`fCritPoints`, 8), Where Top right
  (the game's shoulder) / Top left / Above / Beside / Under (`fCritWhere`), Size × (`fCritSize`), Tilt ° (`fCritTilt`,
  -14 = the game's -0.24 rad), Font + Weight, Plate / Letters / Outline / Burst colours ('' = the game's; Just the word
  fills the letters with the plate gold), Glow. battle.js `_hitReadStampGeo(fs, S)` measures the shape (its outline in
  its own frame, the turned box bx / by the canvas grows to on every side, the solid part's turned box ix / iy that
  `_ewMarginL/R/Top/Bot` report to the bunch, the solid half size sw / sh for the shoulder); `_hitReadStamp(ctx, cx, cy,
  fs, S, G)` draws it. With no look it draws the game's stamp at the game's spot (centre 0.7425 × the word size in from
  the corner, 0.835 above; the old 0.837). Above / Beside / Under keep the WHOLE stamp clear of the digits.
- **Text**: `_hitReadStyle` returns `critWord` (no stamp) and the display impl pops it at the number's tile as a
  'crit' kind word (`_hitReadCritPop`, 1100 ms like the old CRIT! pop), so it waits for its number and goes where the
  Layout puts words, in the CRIT / BACKSTAB kind's colour / font / weight / size (the section shows those same keys,
  fcCrit / fkCrit*). Hiding Hit words hides it. Each end pops its own from the relayed crit fact (RULE #2: nothing new
  relayed; the guest's look decides on the guest).
- The preview: `makePop` keeps the dress's `critWord` on the pop and `spawn` pops the word beside it; a change between
  stamp and text (or a new word) clears and replays the beat (`critWordNow`). Changing anything in the section switches
  the unit to the Crit beat (`floatCritBeat`). "Reset the critical hit" (`critreset`) clears fCrit* only; the one-click
  Looks keep them. The 2D board's `.hr-crit` span takes the word, font and colours.
- Browser-checked (scratchpad probe, VS-CPU arena, CRT 100 basic attacks so a real crit lands): before/after shots of the
  game's stamp, Text, a red Round CRITICAL! above the number and a glowing Just the word.

### UI Maker pass 26: YOUR FONTS + THE BUNCH + each kind of pop + the preview loops one beat (2026-10-21, mondo: "can you add these fonts to the game, specically as options for the floating text, but also anywhere else that has text options ... the motion and side by side settings are completely broken and make the numbers all over the screen and in weird spots and move and flicker etc ... All i want is an option that makes the floating text not just appear one after another on top of each other in a stack. They should be bunched up/scattered but still clearly on that enemy ... ideally i could choose different fonts for different words ... i want to be able to click on one of the options and have it loop that one")
- **YOUR FONTS**: his seven R2 files in `Assets/fonts/` load through @font-face rules in index.html (comment YOUR FONTS, before
  styles-base.css): Aida Serif Oblique (AidaSerifObliqueMedium.ttf, weight 500), Aida Serifa Condensed, Contra (CONTRA__.ttf),
  Contra Italic (CONTRAI_.ttf), Ghiya Strokes (Ghiya Strokes Reg.ttf), Ghiya Strokes Italic, Indira K. font-display swap; a
  file downloads only once text on screen (or a pop's `document.fonts.load`) uses it. hud.js `FONTS` opens with the group
  "Your fonts" right after "Game default", so every UI Maker font list has them (Text tab, Layout parts, Name plates,
  scoreboard, Pops numbers / words / each kind). Ghiya Strokes has no + - ! glyphs: those characters fall back to Georgia.
- **THE BUNCH** (three-renderer.js, replaces pass 25's `_floatPlaceFree` / `_floatClear`): Side by side and Scatter. Measured
  before on main in a VS-CPU arena: one burst of 3 numbers + 4 words spread 1210 px of pop centres across the screen (Side by
  side) and pops jumped up to 1047 px between frames, because every pop was laid out again every frame, out along a line
  until clear. Now a pop picks its spot ONCE, on its first frame, and keeps it: `_floatBunch(list, mode, gapPx, gapX, rowN,
  bunchK)` / `_floatBunchPick`. Spots are in U = a stock damage number's height on screen at that depth (FLOAT_HERO_INK), so
  the bunch keeps its shape at every zoom. The cost of a spot = how much its shape lies over the pops already up (now and at
  six look-aheads, FLOAT_BUNCH_AHEAD = shares of 1100 ms × Life ×, as each rises / hops / drifts, a pop past mid-fade left
  out; as a share of the smaller pop, a number either side ×1.5) × 10 + its distance from the middle; a spot already dearer
  than the best stops early. `_floatShape`: an upright pop = its ink box; a tilted one = up to 4 pieces along its slant, so
  it blocks the slant and not the whole box round it. A dressed number's box starts at its glyph and ends at its digits /
  stamp (battle.js `_ewMarginL` / `_ewMarginR`; `_ewMarginX` stays for the stack). Side by side = rows: the unit's own,
  then level with / just over / just under each pop up, beside what is in that row; "Pops in a row" = the most a row
  holds (only this unit's pops count: another unit's pops at the same height are kept clear of, not counted); a pop's
  near edge stays within the oval's width. Scatter = 112 golden-angle spots over the oval and out to 1.8×
  (dearer), turned by the pop's own dice. A spot off any edge of the view costs 2 + how far out (a unit at the
  screen's edge keeps its pops on screen); the preview's small view also moves a pop at its edge in whole (ctx.keepIn). Offline check with the real pop sizes (40 random bursts of 3 numbers + 4 words
  per setting, Life 1 and 3, with and without Drift 1 + Tilt 20): the worst pair over 320 bursts had 5% of the smaller pop covered. New setting `fBunch` (Bunch size 0.4-2.5, the oval);
  `fScat` is gone; a look saved with Side + stack ('rows') reads as Side by side. Numbers draw over words, newest over older
  (z-index, bunch only). Nothing is laid out frame to frame once every pop has its spot (no shapes measured those frames).
  Stack is the old `_layoutFloatTexts`, untouched.
- **Motion**: Drift sideways is now in number heights (`driftK × U`, was 5% of the screen height); Hop / Bounce are added
  after the layout (`tw._pathDy`), so a hopping pop never moves the others; the bunch looks ahead along both.
- **Each kind of pop** (Pops > section "Each kind of pop", `floatKindForm`): chips for every kind (Numbers / Words, in its
  colour and font; a dot = has its own settings); clicking one opens its Colour (the old `fc<Kind>` keys, the old Colours
  sections are folded in here), Font (`fk<Kind>Font`, "Same as the numbers/words" = ''), Weight (`fk<Kind>Weight`), Size ×
  (`fk<Kind>Size` 0.4-2.5) and Reset, and the preview plays that kind's own line on loop (`FLOAT_KIND_SAMPLE`, beat
  'k:<kind>'). floatSignal publishes `L.kinds = {kind: {font, weight, size}}`; `_buildFloatTextCanvas` reads it
  (`c._ewKindK` = the size, applied in `_floatStep` with the Size sliders).
- **The preview loops ONE beat**: the beat buttons (All, Hit, Crit, Heal, Status, Miss, MP + XP, Combo, KO, Busy hit) pick
  what the loop plays over and over (All = each in turn); a click clears the pops on screen and plays it at once
  (`api.fire`). Busy hit = one hit with every word + two more numbers (a pile-up). The wait between beats counts the look's
  Life × and a number's hold, so a beat never plays over the one before; a look change re-lays the pops on screen.
- All viewer-local like the rest of the look (nothing relayed, RULE #2).

## THE FULL STORAGE (2026-10-20, mondo: "UI Maker: the browser storage is full, the last change was not saved. Delete an unused 9-slice image." ... "getting this error but i dont even have any 9 slices saved")
- **Cause**: a site gets ~5,120 K characters of localStorage in all (Firefox and Chrome alike; measured 5,242,240 in the
  sandbox Chromium), shared by every key. The bulk was the game's own data, written by code that swallowed a refused write,
  so it grew until the storage was at the brim: the Balance Lab stats (battle.js `ew-balance-stats-v4`: `builds[race].loadouts`
  gains a row for nearly every random loadout, ~3.7 MB after a lab run; `-v3` and older stayed behind), the AI weights /
  training / imitation / A/B / strength stats, the Shot Recorder pictures (`ew_shot_rec_v1`, a ~25-40 KB JPEG data URL per
  shot) and the room file list (`ew_hqFileBook_v1`, up to 48 rooms x 900 urls). The UI Maker was just the first writer to
  say so, and its message guessed at 9-slices. Reproduced in the browser with main's code: the exact message, his change lost.
- **The stats** (battle.js `_aiStorageGet` / `_aiStorageSet`, the only way to them): IndexedDB `ew_stats` (store `kv`, same
  key, same JSON string). A key in localStorage is MOVED, never dropped: on its first read and by the boot sweep (every key
  matching `AI_IDB_KEY_RE`, old versions too; `window._ewStatsMoved` is its promise). A localStorage copy is always the
  newest (a write that reaches IndexedDB removes it), so a read prefers it. No IndexedDB = localStorage as before.
- **The pictures** (three-camera.js EWShots): IndexedDB `ew_shot_rec` (store `thumbs`, key = shot n). `S.inIdb` = the pictures
  IndexedDB confirmed; only those leave the localStorage copy. Moved on load and 6 s after boot (`window._ewShotsThumbsOut`).
  EXPORT ALL waits for them to come back.
- **The room file list** (three-renderer.js): kept under `HQ_BOOK_CHARS` (400 K) by dropping the oldest rooms; a refused write
  removes it; `window._ewHqBookDrop()` empties it. **The download store**: best-effort cap = min(1.5 GB, half the quota)
  (Firefox counts it and localStorage against one site limit); `_ewAssetStore.trim(frac)` evicts LRU to that share and
  deletes stored files the index lost.
- **The UI Maker save** (hud.js THE FULL STORAGE): refused → drop the room file list, retry; wait (≤ 4 s) for the stats and
  pictures to move, retry; localStorage not the full one (`lsFull`) → trim the download store by half, retry; only then one
  alert naming the real holders, biggest first (`lsLedger`, `LS_NAMES` plain names). A new 9-slice is taken back out only if
  that last step fails (`save(undo)`). Console: `UIMaker.storage()` = the ledger.
- Checked in the sandbox browser: main's storage state (5,118 KB, 1,873 chars free) → main shows the old message and loses the
  edit; the fix saves it with no message, localStorage 695 KB, every stats value byte-identical in IndexedDB, 14/14 pictures
  there and shown again in the SHOTS panel; custom maps filling it → the message names "custom maps: 5,119 KB".

### UI Maker pass 25: the combat pop-ups follow the theme (2026-10-20, mondo: "the opportunity attack and nexus capture still show a pop up box that is an old ui and doesnt follow the theme of everything else. are they in the ui maker and if not can you add them")
- **The box**: both are map.js `showCombatBanner` → `.combat-banner` (title `.combat-banner-title`, line `.combat-banner-sub`), the same box ~33 callers use (opportunity attack, Nexus captured / neutralized, spawn lockout / restored, flag, key, sudden death, strike mode, protected, spotted, tier 2+ achievements, records, dungeon floors). It was in no UIM_SURFACES scope, so it kept styles-cinematic.css's old dark rounded box.
- **Now**: the `battlePop` surface (Battle pop-ups) lists it in scope + panel (window), ink (title), mute (line) and titles, so it wears the screen's theme (Settings theme by default, his p_entropy), skins and text. noAnim stays: the box keeps its own pop/fade. The kind's inline border tint (friendly gold / enemy red) loses to the theme's frame (PAINT panel border is !important), like the centre banner's kind colours.
- **Layout**: piece `ppcombat` "Combat pop-up" on the Battle pop-ups screen (move / size / look / text / words) + TEXT_PARTS title / second line. The Battle pop-ups stand-in holds one opportunity attack box on screen (inline `animation:none`).
- Still on the old look (not themed, listed for mondo 2026-10-20): round banner `#roundBannerOverlay`, player turn sweep `#playerTurnAnnounce`, match intro `.ewi-overlay`, Entropy Strike / finisher cards `.ews-overlay`, split-screen chrome `.ssq-overlay`, spell name + TOTAL DMG `.acam-chrome`, insert cards `.cine-insert`, void captions, achievement toasts `.achieve-toast`, end-of-round chip `#eorPhaseChip`, input toast `#ewInputToast`, VS splash (fallback only). `.death-banner` has no callers.

### The play-out hold: no Horologe flicker mid-action (2026-10-20, mondo: "i used a healing potion and the action menu disappears and then reappears and then disappears again during the animation ... The horologe/action menu must only show when it is actually to be used")
- **Cause**: hud.js `useMenusHidden` hides the menus only while `GAME.boardBusy()` sees motion (walks, blocking anims, VFX, projectiles, deaths; the camera only while `_actionExecuting`). Items never hold `_actionExecuting`, and a potion's throw / catch / swig / +HP are timers with quiet frames between them, so the menu popped back up in each gap while the hero / gift shot was still on screen (browser probe: up at ~2.5 s with the shot live, after a hide at ~1.7 s).
- **Now**: battle.js `_playoutLive()` is part of boardBusy: the menu stays down while an action-cam shot is on screen (`_acChromeState`: every spell, attack, combo and item shot) and while a play-out hold runs. `window._ewHoldPlayout(ms)` (max 6 s) is announced by doItem for the heal / mana potion (shot length, or the drink + 450 ms with no shot) and the bane throw (`_baneSettleMs`). The menu comes back once, when the shot hands the camera back; the camera glide home still never hides it.
- **Online**: online.js wraps `_ewHoldPlayout` host-side to relay `playout-hold`; the guest applies it, and its own item click holds 700 ms until the host's hold lands.
- Browser-checked (probe sampling the DOM every frame): self potion, potion on an ally, a self-cast buff (Iron Dome): one hide, one return each.

## THE ROSTER CARD STATS (2026-10-20, mondo: "it needs all the main stats, 2 columns to fit them")
The ROSTER tab's quick card under the hero (party-builder.js `quickCard`, `QUICK_STAT_KEYS`) shows every main stat with the
race editor's names in a two-column grid (`.pb-stage-stats`, styles-base.css), paired row by row: HP|MP, ATK|M ATK, DEF|M DEF,
SPD|VISION, CRT|EVA, MOV|JUMP, RNG. JUMP reads data.js `raceJumpStat`. It follows the hovered wall tile like before.

## THE SPELL BUTTON ROWS + DAMAGE-KIND ICONS (2026-10-20, mondo: "it should be the crossed sword for physical attacks and a magic wand or like 3 diamond looking things for magic damage ... the spell description at the bottom needs to use the same symbols ... let me choose what goes on the top row and what goes on the bottom row ... the spell menu as well as the quick action menu ... i dont want to have edit them individually")
- **Icons**: the separate PHYSICAL/MAGIC burst/orb marks (`.ew-dmgicon`, `spellDeliveryBadge`) are gone. A damage spell's
  button glyph is the kind itself: ⚔ physical (`damageType === 'physical'`), three diamonds magic (hud.js `EW_MAGIC_PATH`,
  an inline 16×16 SVG in `currentColor`, so it sits in the same red chip at the same size). `spellDamageKind`,
  `ewDmgKindIcon` (React) / `ewDmgKindHtml` (string). The party builder's spell rows use the same chip (`.ew-dmgkind`).
- **One look for every spell button**: `_hrlgSpellLook(sp)` = icon, colours, title, badges (each tagged `part`: type / elem /
  status / riders / ups), area shape, power. The Abilities list, the enemy / ally / tile quick menus all spread it, so a spell
  reads the same everywhere; the quick menu keeps the forecast on the clicked unit as the power when it has one.
- **The rows**: HorologeBlade puts each part in the row the layout says (`rows: true` blades: spells, Attack, combos).
  Layout string `ux.bRows` = `id:side|top|bot|off` per part, in order (`EW_BTN_PARTS`, default `EW_BTN_ROWS_DEF` = the
  old look); `ux.bFold` = a button whose top row is only the name stays on one line. `btnSignal()` publishes
  `window._ewBtnRows` and repaints. The red ENDS TURN tag and the struck AP on hover are their own parts (ends / ap).
- **UI Maker**: Layout > Unit info panel, Command panels, or Quick action list > "Spell buttons: top + bottom row" (one
  setting for all of them): Beside / Top / Bottom / Hide per part, ▲▼ to order within a row, the one-line check, reset.
- **The description bar** (`_renderSpellDescBar`): the same icon chip, badges (`_hrlgBadgeEl`), area shape and cost chips
  (MP, AP pips, ENDS TURN) as the button, plus "Physical damage" / "Magic damage" in the stat line. `_ewStaticHtml` renders
  a React element to HTML for it. TEXT_PARTS desc: icon, badges, cost chips.
- Browser-checked: default rows unchanged apart from the icons; clicking type → Bottom, element → Bottom, power → Top in the
  real dock moved them in the Abilities list and the quick menu alike; unticking one line put Attack on two lines.
- **The party builder's discs** (2026-10-20, mondo: "there are still magic spells with the crosses swords ... I dont want the
  physical/magical icon after the name, it needs to be the red circle icon at the front"): TECHNIQUES' red category circles
  (spell card `.pb-sc-disc`, loadout slot `.pb-ls-disc`, the info panel's `.pb-technique-disc`) drew TREE_CAT_GLYPH's ⚔ for
  every damage spell. party-builder.js `pbCatGlyph(sp, cat)` gives them the kind (⚔ / three diamonds); the `.ew-dmgkind` chip
  after the name (info panel, SpellBlade rows) is gone. Checked: all 353 damage spells, 177 magic, none draws ⚔.

## PLAYTEST FIXES: LETTERBOX, ROUND CHIP, FORECAST, RESULT SCREEN (2026-10-21, the hands-on playtest https://claude.ai/artifact/FMcV14kczkjTPVRDNoWeFq)
- **The letterbox stuck over the scoreboard**: battle.js `showActionCamChrome` slid the bars in on the NEXT frame. A late
  frame (a shader compile on a first cast, a slow PC) landed after the shot's own hide timer had run, so `.acam-chrome.active`
  went on with no shot left to take it off: black bars over the score and Cube HP for whole turns. The frame now only adds
  `active` if `_acChromeState` is still the shot that asked. Reproduced in a browser by blocking the main thread 900 ms after
  a 600 ms shot; fixed run leaves the bars out, a normal shot still brings them in.
- **"END OF ROUND — RECOVERY" stuck up**: the same race in `_eorPhaseLabel` (the fade-in frame beat the hide);
  `_eorChipGen` makes a hide win. The chip also hides when a unit's activation starts (`_continueBlitzWithUnit_impl`) and
  when the result screen fills (it used to sit behind DEFEAT after the last round's regen).
- **The damage forecast in a corner / over empty ground**: three-renderer.js `showIntentBadges` placed the badges once, at
  the target's screen spot when it was picked, and the menu camera's two-shot glided away under them. Each badge keeps its
  tile + unit (`el._tiAnchor`) and `_updateIntentBadges` re-projects it every frame next to `_updatePressMarks`.
- **The result screen**: the head's fact line carries the final score for a points decision (`⏱ ARENA SCORE 404 – 447`,
  most kills / points / captures too) from `_vicArenaScore`, now a sibling of `_vicBuildModeTally` so both read the same
  numbers. `body.vic-podium` also hides `#css2dOverlay` (plates showing the staged party's posed full HP, the Nexus counters),
  `#eorPhaseChip` and `.acam-chrome`. "Player is exited." is the existing DOOR line, kept.
- Not code bugs: the "camera drift" while picking a tile and the target "off screen" mid-pick were the sandbox's frame rate
  (SwiftShader drew one frame per ~2.5 s, and the camera damping advances at most 0.05 s per frame, so a 12-frame, 0.2 s glide
  took ~30 s). Settled frames frame caster + target.

## THE A–Z DEFAULT (2026-10-20, mondo: "sort the characters alphabetically in the party builder and make that the default")
party-builder.js: the Codex of Vessels wall now opens on NAME A–Z (`sortKey 'label'`, `sortDir 'asc'`; was HP ↓).
NAME A–Z / Z–A moved to the top of the SORT THE WALL menu; every stat sort (HP ↓ included) is unchanged below them.
Owned-first and favourites-first still group ahead of the sort, as before. Sort is still per-visit React state (not saved).

## PLAYTEST FIXES: MENUS AND TARGETING (2026-10-21, mondo: "investigate and fix the issues found in the browser playtest")
From the Mount Shasta hands-on playtest (artifact FMcV14kczkjTPVRDNoWeFq). Existing rules only.
- **Shared column (a flyer over a ground unit).** A pick carries the body's z: setTool's pre-pick, cycleSpellTarget and
  selectTargetFromMenu's confirm (z from the row, else the pick's own z, else the body standing there, never the last
  BOARD click's stale `_clickedZ`). The ✓ / CONFIRM goes on the row of the picked body (hud.js `_hrlgPickIs`), the bottom
  bar names that body (ptLabel resolves by z), and the row hover forecasts that body (`_ewSpellAimHover(x, y, z)`).
- **A row names ONE body.** `spellAimProblemOn(unit, spell, u)` (battle.js) = spellAimProblem plus "the column rule would hand
  this pick to the OTHER body" → 'range'. The drum, spellCastableOnUnit and the quick-menu reach checks use it, so a flyer
  out of melee reach above an enemy reads MOVE→CAST instead of confirming and smashing the unit below. findSpellApproachTile
  and selectTargetFromMenu (`_mtcReachesPick`) judge that body itself, so the approach (walk / jump / raise) really reaches it.
  A board click keeps the old column rule (the in-reach body takes the hit).
- **MOVE→CAST lighting** (TargetQuery.hasReachableTarget) judges sight from where the caster stands (`_reachProbe`), like the
  drum's approach list — enemies hidden in fog no longer light a spell that then says "no targets".
- **Sprint / dashes / teleports**: no pre-pick on the caster ("CONFIRM — Homosapien" then a tile); straight to the tile.
- **Finisher victim list**: pick, then CONFIRM (or a second click), like every other target list (`_hrlgSelfArmKey` 'fin|…').
- **CHANNEL** fires channelNexus on the menu's own unit.
- **Bottom bar** (`_subDodge`) also dodges the dimmed root verbs and each row (it sat on END TURN).
- **SPACE** answers to the END TURN button's gates: the keydown handles it before the board-step guards, and
  `_ewRequestEndTurn` only refuses an `_actionExecuting` latch while the board is really busy (GAME.boardBusy).
- **Console**: `_hqSeatTabletops` (a room built into a battle has no HQ camera) gives its ray the battle camera / a stand-in,
  ending the boot-time "Raycaster.camera needs to be set" errors.

- **ONE WORD FOR A TYPE-WEAK HIT** (mondo 2026-10-21 picked "SUPER EFFECTIVE everywhere"): the type-matchup pop over the
  target reads "×1.3 SUPER EFFECTIVE!" (was "×1.3 WEAK!"), matching the preview, the green ! and the log. The ELEMENT pop
  ("🔥 ×1.5 FIRE WEAK!", the target race's element weakness on the element part) keeps its words. The Entropy picker /
  reserve chips that counted "▲2 WEAK" now read "▲2" (the words never fit; the title says SUPER EFFECTIVE); the finisher
  pick row reads "▲ ×1.3".
- **Follow-ups (mondo 2026-10-21 23:29)**: (1) "yes" to the MP beat: battle.js `processEndOfRoundRegen` pops the +MP
  floats `EOR_MP_BEAT_MS` (550 ms, actionMs-scaled) after the +HP floats when both happen; the phase waits that much longer.
  (2) Nexus zone edges: he adjusts them himself in UI Maker. (3) "they already fade ... you can make them fade more":
  three-renderer.js THE TREE FADE (`_occTreeHit`, `_occIsTreeRoot`): a tree (board tree objects tagged `_ew_occTree`, room
  trees `_ew_hqTree`, chess statues excluded via `_ew_occNoTree`) fades whenever a sight line to a seen unit / the hovered or
  panned tile crosses it above the subject's shins, in front of the unit, not only overhead. Seen units get a second (head)
  ray. Same switch EW_NO_OVERHEAD_FADE. Browser-checked on Mount Shasta Arena: a pine hiding a unit faded, the rest stayed.

### The Nexus counter in the world (2026-10-21, mondo: "can we not make the nexus counter like not part of the HUD, but part of the world like the exploration door text?")
- three-renderer.js `_buildNexusBar` now paints the counter (owner line, the 8 pips + n/8, NEXUS / HOTSPOT / SPAWN NEXUS,
  the lockout line) into a CanvasTexture on a `THREE.Sprite` in `_nexusBarGroup` (`_paintNexusPlate` / `_buildNexusPlate`),
  the way the HQ canvas door plates (`_hqCvPlate`) are drawn. Depth-tested, so walls / units / the board hide it, and it is
  under every DOM menu, the scoreboard and the combat log (it used to be a CSS2D overlay drawn over them).
- Size: `NEXUS_PLATE_W` tiles wide in the world, raised to a `NEXUS_PLATE_MIN_PX` legibility floor when the camera is far
  (`_scaleNexusPlates`, run beside `_scalePlates` after each render). Pop on a count change and the CONTESTED pulse run in
  `_tickNexusPlate`. Colours are the viewer's (yours blue, theirs red, neutral gold); the viewer is in the serial, so a guest
  and a hot-seat turn change repaint it. Fog gating unchanged. Hidden with the CSS2D layer (podium, intro cinema, encounter
  arrival, void stage: `_nexusChromeHidden`).
- Kill switch: `ew_text = 'css'` / `window.EW_NO_GPU_TEXT` (the plates' `_hqTextCss`) brings back the CSS2D bar.
- Unit name plates: "THE PLATES IN THE WORLD" above.

## THE PLATES IN THE WORLD (2026-10-21, mondo: "can we not make the nexus counter like not part of the HUD, but part of the world like the exploration door text? same with the name plates maybe?" + plates piling on each other when units bunch)
- Unit name plates (real units, the real-looking copies, the sprite decoys) are SPRITES in the battle scene now, not CSS2D: three-renderer.js
  "THE PLATES IN THE WORLD" block (`_pm*`). Depth-tested (walls, trees, bodies in front hide them), drawn on WebGL and the node renderer.
- THE MIRROR: the plate DOM is unchanged and still patched by the same code; it lives in `#ewPlateMirror` (fixed, opacity 0) instead of
  `#css2dOverlay`. `_pmPaint` walks that live DOM (getBoundingClientRect + getComputedStyle) and paints it into a CanvasTexture: fills,
  (repeating-)linear/radial gradients, url() images (portraits, the key icon), borders, radii, outer + inset box-shadows, text-shadows,
  ellipsis, rotate/scale/transform, opacity, filter. Repaints on a mutation (MutationObserver, `title` ignored), a running CSS
  animation/transition (getAnimations, ~25 fps) or a zoom-resolution tier. So UI Maker plate sheets, bar looks, far portrait card,
  compact/side styles all carry over with no extra code. Pseudo-elements can't be read: the eye's slash and the side style's HP/MP words
  are real `<i class="tp-eye-slash">` / `<i class="tp-bar-lbl">` now (number writes go through `_plateNumSet`, which keeps the word).
- The anchor (`po.css2d`) is an empty Object3D where the CSS2DObject was, so every visible/position/parent rule is untouched; `_pmBind`
  ties the holder (`_s`, `_off`, `_farMode` from `_scalePlates` / `_writePlateTransform`) to its sprite. `_scalePlates` + `_pmTick` run
  BEFORE the draw now. The sprite covers the same screen px the CSS plate did (scale floor/cap kept).
- `_pmGate`: whatever hides/fades `#css2dOverlay` (display none, splitscreen, podium, ewi-cinema, void stage, enc-arrival fade) hides/fades
  the plates too.
- NO PILE-UP (`_pmStack`): overlapping screen boxes stack upward; the acting plate, then the aimed one, keep their place, then the lowest
  on screen; lifts ease in. `window.EW_PLATE_PILE = true` = old pile; `window.EW_CSS_PLATES = true` (or the shared `ew_text = 'css'` / `EW_NO_GPU_TEXT`) + a unit rebuild = old CSS2D plates.
- In the world means the post stack applies: the tilt-shift band softens plates near the top/bottom of the screen like the ground there.
- The UI Maker's plate preview still shows the DOM (`_buildClonePlate(su, p, true)`); tower/door plates are still CSS2D (the Nexus counter has its own in-world sprite, next section).
- Offsets (anchor point, stack lift, side offset) move `sprite.position` along the camera right/up vectors; `Sprite.center` stays (0.5, 0.5) because the node renderer's SpriteNodeMaterial keeps the first center it saw.

### The enemy HP bar on the unit info card stays red (2026-10-22, mondo: "in the unit info panel enemy health bar should still show up as red, not green")
- Cause: hud.js `barsCss` (UI Maker > Health bars). Once ANY bar look setting is changed (fill, segments, glow, colours), its rules reach every bar. The HP rule `.hrlg-thp:not(.mp) > .hrlg-thp-fill` (3 classes) outranked the foe rule `.hrlg-thp-fill.foe` (2 classes), both `!important`, so the enemy's card bar (and the turn-icon target rows) took the ally green. A fresh profile (no bar setting touched) was always red.
- Fix: the foe selector is now `.hrlg-thp:not(.mp) > .hrlg-thp-fill.foe`, one class more than the HP rule. Colour only; the card's size and place are untouched.
- Online guest: the card's `enemy` / `foe` class is picked relative to the guest's own unit (`isEnemyUnit`; the turn-icon peek uses `getViewerPlayer`), so the same CSS covers it. Checked in a two-browser friendly room: guest's enemy card red, guest's ally card green.
- Not changed: the ally low-HP colour rule (`.hrlg-thp-fill.low`) loses to the HP rule the same way on this card.

### UI Maker pass 28: THE SMALL NAME PLATES (2026-10-24, mondo: "in the ui maker, let me control the smaller version of the nameplates, the ones that show the portrait when you zoom out from the map. I want settings that let place the health bars below the portrait, exclude the name, and choose how far/close you have to be from the board for them to show (i want them to require less zooming out than they do right now). All of these things should be separate from the normal sized nameplates")
- UI Maker > Bars (Health bars view) > row "Small name plates" (`data-bar="mini"`, hud.js `miniPlatesDetail`), its own reset group `m`:
  `mAt` Camera distance (battle squares, 4-40, default 11), `mName` / `mLvl` (Name, Level), `mBars` side (beside the portrait, the game's) | below.
- The swap to the portrait card (`.tp-far`) is by distance now: three-renderer `_plateFarToggle(holder, el, distSq)`, the camera's distance to
  the unit in squares (`dist / tileSize`), small from `_plateFarAtSq()` (window._ewMiniPlateLook.at from hud.js `miniSignal`, else
  PLATE_FAR_AT_SQ = 11), back to the full plate at 0.9 of it. A new line is taken fresh (`_plateFarGen`), so moving the slider redraws every
  plate at once. It was a tile under 68 screen px (back over 86): 12.8 squares on a 720 px tall window, 16 on 900, so 11 asks for less
  zooming out on any normal window. Decoys use the same toggle (indistinguishable), the Pops preview passes its own camera distance.
- The form's live line (`miniNowTick`, 400 ms while the form is open) reads `ThreeRenderer.plateFarInfo()`: nearest / farthest unit with a
  plate up, how many plates are small.
- CSS (hud.js uxCss, `MW = .tp-wrap.tp-far`): Name / Level hide `.tp-nm` / `.tp-lvl`, both off hides the row; below = the card stands up
  (`.tp-main { display: contents }` so the name sits over the portrait, `.tp-body` 48 px under it, the HP number centred under the bar).
  The normal plates' Name / Level (`pName` / `pLvl`) are scoped to `:not(.tp-far)` now, so the two pieces are separate.
- THE SHEET REPAINT: the in-world plates repaint only on a mutation of their DOM, so a UI Maker sheet change (any plate setting, normal or
  small) did not reach the board until the plate changed for another reason (an untick of Name left the names drawn). hud.js
  `uimSheetBump()` counts every write of the `ew-ui-maker` / `ew-ui-layout` sheets; `_pmTick` repaints every plate when the count moves.
- Proven in a real VS CPU battle (playtest harness): /mnt/project-files/small-nameplates/ (default before/after at the same camera spot,
  distance 20 vs 11, bar beside vs below, name/level off, normal Name off leaving the small names, the form). Viewer-local, nothing relayed.

### UI Maker pass 29: THE BACK + CONFIRM BUTTONS + THE STAMP (2026-10-24, mondo: "in the ui maker can we add settings for all back buttons and confirm buttons, like i want to be able to make a red back button and have every menu that uses a back button look like it, but also be able to change them individually, like the back button in the combat menu would look different. And same thing with confirm, i want all confirm buttons to be green. And that little stamp thing it does, let me choose if i want that or not or let me customize it")
- UI Maker > tab **Buttons** (live mode `buttons`, dock `dockBtnsBody`): three kinds, BACK / CONFIRM / STAMP (`UI.bkind`). The top row of
  each kind is "Every BACK" / "Every CONFIRM"; under it one row per menu (`BTN_MENUS`, hud.js). Untouched = the game's own look.
- db.btns (viewer-local, nothing relayed): `back` / `confirm` = the every-button look, `'<kind>-<menu id>'` = one menu's own look on top
  (`solo` = "Every X look" unticked: its own alone), `stamp` = STAMP_DEF. `btnTidy` drops a menu key equal to what it would inherit.
- Settings per look (BTN_DEF): Colour (one tint that derives fill/edge/words; ticking it starts red for BACK, green for CONFIRM), Fill
  top/bottom, Edge colour + width, Corners, Glow + glow colour, Pulse (the game's breathing glow, its colour), Hover brightness (only when
  colours are set), Padding, Words (ink, font, weight, size, case, tracking, glow), Icon/✓ colour, and Shape (the theme's Button skin via
  `skinForm(…, 'button', true, {skin, path: 'sk'})`). A button inside a theme's shaped skin keeps its shape; the colours re-bake it.
- CSS: `btnCss` → `btnRule` per menu, `:root:root` + `:not(#uim-b)`×3 (×4 for skin rules) so it beats every game/theme rule; written into the
  `ew-ui-maker` sheet (and the stand-in stage via `btnCss(true)`). Keyframes `uim-bpulse`, `uim-thunk`.
- Menus (BTN_MENUS): Combat menu (◀ BACK chip / CONFIRM + inline CONFIRM), Match select, Party builder (◂ BACK, ◂ TEAMS, ◂ MAIN MENU /
  SAVE TEAM, START MATCH, SEAL YOUR FATE), Character creator (BACK TO GEAR / intake BACK TO THE MENU, class `ew-back` added in
  party-builder.js), Squad desk (‹ Back / DEPLOY), Play hub, Online lobby, Settings, Codex, Shop (← Back + ✕ Cancel / ✓ Confirm Purchase),
  Spell library, Race editor, Tutorial shelf, HQ pause menu (◂ PARTY / ◂ DONE), Profile + leaderboard + community maps (class `ew-back`
  added in profile.js), Other pages (char select, challenge, campaign, map editor, shop overlay, `#backToLobbyBtn`), Victory/defeat
  (Back to Party Builder / Back to Map), Pop-up questions (ui.js confirm dialog now has class `ui-confirm-dialog`: Cancel / Confirm, the
  trade window, the banner buttons). Combat CANCEL rows are NOT counted as BACK.
- Live mode: orange boxes (`btnBoxes`, `.bbtn`) on every mapped button on screen (top-most only, `btnOnTop` uses elementsFromPoint so a
  hidden builder under a menu doesn't box). Click a box = its menu's row. `btnWhere` says where the menu is when it isn't on screen.
  The form has a preview iframe (`btnPrevMount` / `btnPrevRefresh`, `BTN_PREV_CSS`) of the menu's button(s) with the look applied.
- THE STAMP (`STAMP_DEF`, `STAMP_PLACES` M = match select CONFIRM `.door-stamp`, F = party builder slot `.pb-party-filed`, S = shop
  confirm bar): on/off per place, word, ink, size, tilt, font, frame, clean ink, slam scale, thunk ms, "Match starts after" ms, thunk
  sound. `stampSignal` publishes `window._ewStampLook = { matchOff, forgeOff, shopOff, wait, quiet }`: match-select.js `handleConfirm`
  (off = no stamp, match starts at once with the plain confirm click; wait = the delay before `_msConfirm`), party-builder.js
  `confirmSlot` and ui.js `_shopAskConfirm` (skip the stamp sound when off or quiet). Stamp off on party slots shows a green ✓ instead.
  No new sound: off/quiet plays the existing confirm click. The preview has "▶ Stamp it".
- The dock header wraps now (`.uim-dock-hd` flex-wrap) — undo/redo/peek/fold were cut off the right edge before this tab.
- Proven in a real browser (playtest harness): /mnt/project-files/ui-buttons/ (every BACK red + every CONFIRM green on the squad desk,
  match select, codex, shop, settings, team archive + forge; gold combat BACK over the red one in a real battle; the stamp custom and off).
- Found + fixed after (mondo: "yes"): opened from the main menu, the Codex / Shop "← Back" took no click. #hqPage sits after the menu
  pages with the same z-index; hidden it is opacity 0 + pointer-events none, but `#hqPage .hq-strip-l` (and the strip-r, the dock)
  turn pointer events back on, so its invisible name plate caught the click. styles-base.css: `#hqPage.title-page:not(.active) *
  { pointer-events: none !important }`. Proven by a real mouse click (Codex + Shop Back back to the main menu); shots in
  /mnt/project-files/ui-buttons/back-fix/. Escape on those two pages was never wired (no handler), left as is.

### UI Maker pass 30: THE BADGE LOOKS on the spell buttons (2026-10-25, mondo: "in the ui maker, for the spells list and quick action menu, let me control the size of the element icon, and the element icons should be the same ones in the unit info panel should, we need consistency. Also let me put the status effect and the status multiplier on different rows, and also change how they look, everything on the spell buttons look like type badges so its hard to tell at a glance, i want to differentiate their looks more. more customization for how spells display on the buttons")
- THE ELEMENT ART: a spell button's element is the unit info panel's own icon now (data.js `elementIconUrl`, Assets/Icons/elements/<el>.png;
  the ELEMENT_ICONS emoji if a file fails), drawn by hud.js `_ewElemBadgeEl`. The badge object keeps `label` (the old glyph) + `style` (the
  emoji pill) because party-builder.js `pbSpellBadges` and map.js `_hqSpellBadgesHtml` still read those two; they were not changed.
- THE MULTIPLIER IS ITS OWN PART: `_hrlgStatusBadges` tags the bonus-vs-status chip `part: 'mult'` (EW_BTN_PARTS row "Status multiplier",
  EW_BTN_ROWS_DEF `mult:top` right after `status`). `ewBtnRowsParse` puts a part a saved string lacks right after its default predecessor,
  on that part's row, so a saved layout keeps its look (the multiplier follows the status badges until moved).
- THE BADGE LOOKS (hud.js `EW_BADGE_PARTS` / `EW_BADGE_DEF`, db.ux `k<stem><Look|Size|Col|Font|Words|Case>` from `ewBadgeUxDefs`, stems Type,
  Elem, Stat, Mult, Ride, Ups; `kNameMin`). `btnSignal` publishes `window._ewBadgeLook` (`ewBadgeLookFrom`); `_hrlgBadgeEl` reads it
  (`_ewBadgeLookOf`, memoised on the object). A part at its defaults keeps the exact style it was built with (`L.game`); otherwise
  `_ewBadgeStyle(look, colour, L)`: pill (the game's) | box | outline | tag | text (words only). Dark status colours are lifted for words
  (`_ewBadgeTextCol`). Words: type ANOMALY | AN (party-builder's two letters, EW_TYPE_SHORT), status BRN | BURN | icon | icon + BRN,
  multiplier ×2 HNT | ×2 vs HNT | ×2 vs HAUNTED | ×2 + icon (`bd.words`). Element looks: Icon (default) | Icon on a chip | Icon in a ring |
  Icon + name | Name only, Size = the icon px (default 18). Every badge now carries `col` (its own colour) for this.
- `kNameMin` (uxCss): `.hrlg-blade.brows .hrlg-blabel { min-width: min(Npx, 70%) }` + the top row clips — the name keeps that much room
  and the badges past the end are cut. `.brows` = a blade laid out by THE BUTTON ROWS (new class).
- The form: `btnLookForm` ("Spell buttons: how each part looks"), beside `btnRowsForm` on Unit info panel, Command panels and Quick action
  list. Element icon size first, then a Part picker (`UI.bkPart`, • = changed), its Look / Size / Words / Letters / Colour / Font, a sample
  (`bkPrevHtml`: up to 3 real spells covering the most parts, the active unit's first, drawn by `_hrlgBadgeEl` itself, refreshed on every
  k* input), Name keeps at least, Start from (`BADGE_LOOK_SETS`: The game's look / Tell them apart = statuses outlined, multiplier a gold
  box ×2 vs HNT, riders + upgrades as words; a set only touches Look / Words / Col), reset group `k`.
- One setting for the Abilities list, every quick action menu and the description bar (it uses `_hrlgBadgeEl` too). Viewer-local, nothing relayed.
- Proven in a real VS CPU battle (playtest harness): /mnt/project-files/spell-buttons/ (Abilities list + quick action menu before / untouched /
  tuned, the form on the multiplier and the element, the multiplier on its own row, the four other element looks).

### UI Maker pass 31: THE MINIMAP (2026-10-26, mondo: "Can we add a minimap to the game. Add it to the UI maker and let me change how it looks and what displays in it and how it looks etd. Make sure you treat it like other elements of the HUD and hide it during spell animations and other appropriate times. Want it to look simplistic, all black with white gridlines and colored icons, options to customize and change and hide stuff")
- THE DRAWING: three-renderer.js "THE MINIMAP" (`MMAP_DEF`, `_mm*`, `_mmUpdate` from `_updateMinimap` each frame, 50 ms throttle +
  a signature skip). `div#ewMinimap.ew-mmap` with one canvas, appended to body, top right under Match info (r 12, t 64, 180 px).
  Battles only (`state.phase === 'battle'`), gone on a winner and at teardown. The old battle box (#battleMinimap) is now only the
  Mystery Dungeon SCANNER; its hud.js `:not(.md-scanner)` hide rule was kept.
- THE LOOK (default = mondo's words): black, white grid lines (0.45), white frame, team-coloured dots (ally #14b4ff / foe #ff3355 =
  the team ring colours), a white ring on the unit whose turn it is (pulses). Grid lines only where a floor square borders, so holes
  and void read as black. The whole board unturned keeps the board's shape (whole-px cell per square); round / turned / around the
  camera are square. Size is multiplied by ui.js `--ew-hud-scale` in the renderer (a CSS scale blurred the lines).
- THE FOG RULE: an enemy is drawn only when the board itself draws it (entry `group.visible`, the fog set + `_unitLosSeen`, not
  `_isConcealedFromViewer`); decoys are drawn like their owner's units (PR #363 rule); a roaming nexus and the enemy Cube need a
  visible tile; spawn colours follow the viewer. The guest's fogged enemies sit at -999 (online.js THE GUEST'S VIEW) so they are
  skipped. Viewer-local, nothing relayed.
- THE HIDING (styles-hud.css `.ew-mmap`): Hide while (gAuto) "The game has the board" (default: ew-board-busy / ew-board-cam /
  ew-spell-shot / ew-eor = like the rest of the HUD), "Spell shots + camera" (ew-board-cam / ew-spell-shot / ew-eor), "Never";
  "Also while you pick a tile or a target" (gAim, ew-aiming, off by default). Fades out in 0.18 s, back 0.5 s after the board is
  yours. ew-replay always hides it; arranging always shows it. Layout Hide (the piece's H) takes it off for good.
- THE UI MAKER: Layout > Battle > Minimap (UIM_PIECES `mini`, `mmap: true`, `mmapForm`), keys db.ux `g*` (reset group `g`,
  "Reset the minimap"), published by hud.js `mapSignal` as `window._ewMapLook` (MAP_KEYS). Sections: What it shows (your units,
  enemies, the turn ring + pulse + colour, Camera Off / Arrow / What is on screen + colour + opacity, Ground Black / Heights /
  Terrain colours, Fog shading + colour + opacity, Spawn zones, Nexus zones, Cubes + neutral colour), Look (shape, size, background,
  grid lines + width, a line every N squares, frame), Unit icons (dot / square / diamond / ring / portrait, size in squares, the two
  colours, outline), Area + direction (whole board / around the camera N squares, turn with the camera), Hide on its own.
- Calls made (not asked): camera, fog shading, zones, Cubes and ground start OFF (plain look first); exploration has no minimap
  (battles only); it hides at end of round with the rest of the HUD.
- Proven in a real VS CPU Arena battle (playtest harness): /mnt/project-files/minimap/ (every option, enemies only once seen,
  hidden in a spell shot, the form). Sampled opacity: hidden through camera glides, spell shots, CPU turns and end of round,
  back on the player's turn; "Never" stays at 1 through all of it.

### UI Maker pass 32: SAVE EVERYTHING + THE SHIPPED SETUP (2026-10-28, mondo: "ive noticed your screenshots dont have the nexus zones and the nameplates like the way i have made them in my game, even though i exported the data from the ui maker for you to bake. Every single change to the game needs to be exported so you can bake it, i cant sell a game to people and realize too late that they are all running a different experience than i intended" ... "no you need to make the export have that data, since it clearly didnt. there is no export that has the the way i set it up")
- THE CAUSE: Share > Save file (exportObj) wrote the open THEME only (`{ewTheme, theme, slices}`). Everything else in the store
  (db.ux = zones zs*/zn*/zLink, plates p*, small plates m*, rings, scoreboard, card q*, arrows w*, tiles t*, pops f*, crit,
  log, minimap, buttons, badges; db.layout, hero, bars, icons, words, picks, faces, btns, assign) and every Settings-menu
  value (Nameplate style ew_plateStyle, Vitals ew_ringVitals ...) never left his browser. Both exports he sent (10-18,
  10-27) are theme-only files; PR #612 baked the theme, nothing else existed to bake.
- SAVE EVERYTHING: UI Maker > Share (primary button) and Settings > Video > HUD Theme row (next to UI Maker), or
  `window.EW_SAVE_SETUP()`. hud.js `setupFile()` = `{format: 'entropy-wars-setup', v, exportedAt, build, summary, wear, ui:
  <the whole db>, keys: <every ew*/entropy* localStorage key as stored>}` minus SETUP_SKIP (progress, saves, teams, account,
  AI + Balance Lab data, caches, live-view piece spots, bake records, Shot Recorder: its framing was undone 10-18). File
  `Entropy_Wars_Setup_<date>_<hhmm>.json`. The old button is now "Save theme" (same file as before); Load file says a setup
  file goes to Claude.
- THE BAKE: `node bake-setup.js <file> [--keys k1,k2|all] [--dry-run]` (repo tooling). ui → hud.js between
  `/* SHIPPED-UI:BEGIN */ ... END` (`const UIM_SHIPPED`, null = nothing baked), verbatim. keys → index.html THE SHIPPED
  SETTINGS between `/* SHIPPED-KEYS:BEGIN */ ... END` (first inline script, ES5, runs before any game script reads a
  setting). Baked without asking: LOOK_KEYS ew_hud_theme, ew_plateStyle, ew_ringVitals. Every other key only with --keys:
  his rules ship bloom / fog / light rays / filmic / auto exposure ... OFF by default, so ask him which Settings values
  ship. Device keys (ew_gpu, perf mode, pixel ratio, fps cap, mobile fit, UI scale, batching) never bake. The editors'
  stores bake through their own route (printed per key): Spell Library EXPORT + bake-spell-mods.js, Race Editor / Data
  Panel EXPORT + data.js by hand, audio.js AUDIO_MIX_SHIPPED / MUSIC_TAGS_SHIPPED, map editor FILE > EXPORT.
- THE LAYERING (hud.js THE SHIPPED SETUP, index.html the same for keys): a browser with no store gets the shipped one whole;
  a value someone set stays theirs (shipped only fills what they never set); a value a browser took from a bake and never
  changed follows the next bake (`ew_ui_maker_shipped` = {v, h: {JSON path: hash}}, `ew_shipped_keys` = {key: value};
  0 / null = they took it out, it stays out). Leaves = one value at its path; themes / slices / picks are rows by id. The
  shipped themes land in "My themes" (rows by id), so the theme the game wears resolves.
- RESETS land on the shipped look: the live dock's *reset / faceaim buttons and resetPiece put back every shipped value the
  reset took out plus any shipped value missing beside it (same parent; in db.ux the same uxGroupOf group) — shipRefill.
  uxGroupOn (reset lit) compares with the shipped values. With nothing baked every path is as before.
- Proof (stand-in setup, NOT his: green / magenta / cyan zones with walls + patterns, dark Press Start 2P plates):
  /mnt/project-files/shipped-setup/. Saved with the real Settings button, baked into a scratch copy, a clean browser before vs
  after the bake vs the browser that saved it.
- OPEN: his real file. He saves everything once from his own browser; the thread bakes it (bake-setup.js, then a decision on
  the listed Settings values).
- HIS REAL FILE BAKED (2026-11-01, mondo: "implement into the game please", Entropy_Wars_Setup_2026-10-31_1916.json, build
  20261031-newteam-01-cors): `node bake-setup.js <file> --keys all`. UI Maker store → UIM_SHIPPED (2 themes, wears "Entropy Wars
  Theme" c_mvc8nxl9fo9g, 197 ux settings, 28 layout pieces, hero / bars / icons / words / picks / 57 portraits). SHIPPED-KEYS = 21
  keys: the 3 look keys + every Settings value he had (audio volumes, CRT/vignette, retro green + its fog, light rays 0.1, night
  mood 0.1, filmic on, DOF 0.15, exposure, polish, unit light, impact FX, fog grid off, bloom 0, scene looks off, action cam off).
  NOT baked: device keys, and (new in bake-setup.js) the Performance preset's own knobs ew_units3d / ew_shadows / ew_aa / ew_fxaa
  / ew_ambientFx — map.js _ewApplyPerfPreset writes them per computer and a phone's low mode needs them unset (OOM guard); on a
  desktop they already default to his values. Dev / window spots / last picks not baked (AI difficulty "hard" is a last pick).
  His Data Panel edits (ew_data_mods_v1) baked into data.js by hand: ELEMENT_AFFINITY_MULT weak 1.25 / resist 0.75 (was 1.5 /
  0.5), HQ_SKATE_RULES maxV 14.5 / pushV 5.2 / cruiseV 12.5 / friction 0.997, HQ_AREA_ENCOUNTERS = his 26 AREA UNITS room tables.
  The affinity's hard-coded copies now read the table (battle.js calcElementAffinityMult = all-element hits, ui.js forecast, ai.js
  estDamage, POWER_TRAIT_RULES.affinityMult) and the ×1.5 / ×0.5 words print the table. Race Editor / Spell Library mods were empty.
- MY THEME 3 = THE DEFAULT (2026-11-12, mondo: "bake this theme into the game. Make this the new default theme and the other one
  as another option", Entropy_Wars_Setup_2026-11-12_0544.json, build 20261112-entropystyle-02-cors): `node bake-setup.js <file>` (no
  --keys). UIM_SHIPPED = his whole store again: 3 themes (Red & Black copy, Entropy Wars Theme c_mvc8nxl9fo9g, My Theme 3
  c_mw5p8wvy2q54), 183 ux settings, 28 layout pieces. SHIPPED-KEYS ew_hud_theme = c_mw5p8wvy2q54; the old default stays a row in the
  Settings HUD Theme picker. A browser that took the old shipped theme and never changed it follows to My Theme 3; a browser that
  picked its own theme keeps it (both checked). CAREFUL: bake-setup.js without --keys rewrites SHIPPED-KEYS to the 3 look keys only;
  the 18 Settings values baked on 11-01 were put back by hand (unchanged). His file's newer Settings values (CRT, light rays, action
  cam, retro, Entropy Style, grass ...) were NOT baked: he asked for the theme. Shots: /mnt/project-files/theme3-bake/.

## THE WAY BACK IN (2026-10-22, mondo: edge-tile hover from outside the highlights)
mondo: "coming from outside the tile highlights to hover on a tile doesnt work ... for aoe spells its suposed to show the aoe
damage in red, but it wont show that coming from the outside".
- Cause (reproduced in a browser, Football Stadium, Entangling Roots): battle.js `updateHoveredTarget` keeps the hover pick
  (`state.pendingTarget`, viaHover) when the pointer moves onto an out-of-range / wrong-team tile, but that branch wipes the
  red AoE / aim preview (`clearAoePreview`). Coming back onto the SAME tile compared equal to the kept pick, so `changed`
  was false and `updateAoePreview` never ran: no red until the pointer crossed into another tile and back.
- Fix: module-local `_hoverPickLeft` is set when the pointer is on a tile other than the hover pick; the next valid hover
  counts as changed and repaints. The pick itself, CONFIRM and every targeting rule are untouched.
- Same family: the wrong-team branches (spell + item) wiped the MOVE→CAST approach arrow + ghost via clearAoePreview but
  kept `state._spellApproachKey`, so the way back onto that enemy skipped the redraw; they now `_clearSpellApproachPreview()`.
- Move: the walk preview (`_updateMoveHoverPreview`, key = tile + hover z) came back on every path tried (slow/fast, off the
  board, out to the sky). The one dead zone found: the combat log box (`#ewCombatLog`, 340x340, pointer-events auto) catches
  the mouse over its see-through top, so board tiles behind it never hover. Not changed (flagged to mondo).
- Shots: /mnt/project-files/edge-hover/.

## PLAYTEST 2: HUD, MENUS AND TRAINING TEMPO (2026-10-22, mondo's answers to the Pyramids of Giza playtest report)
- **The mode line is gone from the panels** (hud.js HorologeMenu): "SPRINT — CLICK A TARGET" over the "✦ Sprint" header was
  redundant (mondo: the header names the pick, the combat text box says what to click). Only the panel-less move / jump aim
  keeps its `.hrlg-mode.lone` line (it carries the BACK chip there).
- **The combat text box slide** (`_subDodge`, 2026-10-18) was already right: in a browser the bar clears the aim panel's
  CANCEL row. The playtest shot caught it before the next frame (the sandbox drew under 1 frame a second).
- **THE WORLD TEXT STEPS ASIDE** (three-renderer.js `_wmMenuRects` / `_wmOverMenu` / `_wmEase`, mondo "fade the nexus counter
  and name plates when they overlap with menus"): once a frame the open menu's boxes are measured (the clock column's pieces,
  every command panel's pieces with lists counted by their rows cut to the list box, the quick list and its unit card, the
  spell description bar `.ew-descbar-inner`). A world plate (`_pmTick`, its drawn box with the stack lift) or a Nexus counter
  (`_scaleNexusPlates`, the sprite stands on its bottom centre) over one fades to `MENU_FADE_OP` (0.22) in ~0.15 s and comes
  back when the menu goes. A rig at opacity 0 (the peek during a spell shot) counts as closed. `window.EW_NO_MENU_FADE = true`
  turns it off. Viewer-local. The combat log is not a menu here (it collapses on its own).
- **THE CPU TURN RECAP** (battle.js `_syncTrainingTurbo` / `_trainRecapTake` / `_trainRecapShow`, AAA polish idea 2, mondo
  "sure", he also asked "is the log not enough?" so it stays light): on Training, the first CPU turbo turn after a human turn
  snapshots every unit's HP + tile (a closure, nothing on state); when the next human unit comes up, every unit whose HP
  changed pops its NET change once (`TRAIN_RECAP_MS` 1.7 s) and the tiles the CPU's units walked to light red
  (`ThreeRenderer` overlay `trainRecap`) for the same time. Fog: an enemy the viewer can't see pops and lights nothing.
- **Training combo cinematic**: a CPU combo under turbo was staged in a browser (Blood Pact on the Sedan, `_setAiTurbo(true)`):
  no split screen, no shot, no chrome, camera untouched (doComboAttack / `_comboPlayPresentation` / `_playSelfCastHeroShot`
  are all gated on `_skipVisuals()` + `cameraDisabled`). The playtest's close-up was not reproduced; no code change.
- **Imitation Report** (battle.js `_imitReportEl` / `_imitShowReport`): opens top LEFT and drags by its title bar
  (`#imitDragHandle` through `_initTrainPanelDrag(panel, handle)`; a press on a title-bar button never starts a drag).
- **Menus**: the loading screen's Capture the Flag and Hotspot Nexus FIELD MANUAL lines are deleted (LS_HINTS); the match
  setup head line no longer shows the random canon year (match-select.js `canonDate` removed); the result line under DEFEAT
  says "is defeated." (was "is exited.").

### PLAYTEST 2 LOG + PREVIEW FIXES (2026-10-22, mondo's answers to the second playtest report, Bugs 1/3-8, Polish 3 + 6b)
- **One hit, one number** (battle.js): the extra "for N" flavour lines that printed the number before defence after the hit's own line are gone or number-free: dash ("is hit for N as X dashes through"), counter ("counter-attacks!" now, the number is on the riposte's line), opportunity attack (folded into the hit's own line), sky drop / leap strike, arrival blast, grapple, window shot, turret / summon / zombie. skySlam / leapStrike also floated a second pre-defence "-N" (and on every shockwave victim): removed.
- **One cast, one line**: `_applyMultiHitDamage` and combo `multiHit` pass `opts.logSink` (`_multiHitLogSink`); applyDamageToUnit rolls each hit into it (`_multiHitLogAdd`) and writes ONE "X casts NINEFOLD SCRATCH: Y takes 171 HP damage. (9 hits)" on the last hit or the kill (`_multiHitLogFlush`). Floating numbers per hit stay.
- **Corner TOTAL = the log**: `showActionCamChrome({ casterId })`; `_actionCamTallyBlocked` keeps a hit on the caster (counter, wall crash) or by the caster's enemy out of the corner total. Online: the float relay carries `nt: 1` for those hits and the guest skips its tally.
- **Adrenaline Rush** (data.js): type 'heal'; desc fixed to its real 40 % + cleanse 2. hud.js `spellPowerStat` shows `+40% HP · +1 SPD` for any `selfHealPct` row (and `healAmt`); the description bar adds "Heal 40% max HP", "Cleanse N".
- **Wall-crash forecast**: battle.js `crashThroughWouldBreak` / `dashCrashTiles` (pure reads of `_tryCrashThrough` + the CHARGE breach test); forecastSpellPlan's dash adds a CRASH_THROUGH_DMG hit on the caster tagged 'crash' per wall; ui.js badges it "−12 💥 WALL CRASH" on the caster's landing tile.
- **Clean back out**: ui.js `clearSpellAimPreviews` (footprint, reach wash, forecast badges, strike arrows, move-then-cast route/ghost, quick-menu plan) runs from `_dropHeldSpellPick` and every handleBackAction branch; `_ewSpellAimHover(null)` takes a row's paint down when nothing is picked. The AP icons' ENDS TURN words (mondo 10-18) follow the row under the cursor and were left as they are.
- **Log hides while aiming**: three-renderer `_playerAiming` → `body.ew-aiming` (any actionMode, or a target-list view, on the local player's turn); styles-hud.css hides `.ew-clog.auto-board` under it like `ew-board-busy`.
- Text: Nexus celestial reset says "resets … to neutral (4/8). Anyone still standing in it starts capturing again"; storm line "moves to D6, closing in on X"; zodiac surge capitalises the sign; bane super-effective line is plain text (no bane-sprite markup in stored log); a dead root row (ABILITIES "No target") says why in the combat text box when clicked.

### CHANNEL greys out off the Nexus (2026-10-23)
The 10-21 playtest note "CHANNEL lit with 1 AP off the Nexus" was taken by PR #400, which only made the row
fire on the menu's unit. Real cause: off every zone `getNexusAtUnit` is null, so the pusher's `available`
was `null`, and the tool-row renderer lights anything that isn't `=== false`. hud.js now builds `_chOk` as a
strict boolean; the row reads CHANNEL · NOT ON A NEXUS greyed. Pushers that can be unavailable must pass a
real `false`.

### Wipeout vs Keys matchup fixes (2026-10-23)
- **Charge forecast = the cast** (battle.js `chargeStrikesFirst`): doSpell and forecastSpellPlan ask one function whether a
  `chargeToTarget` row rushes in before its strike or strikes from where the caster stands and hops after. The fog term reads
  the screen that RUNS the cast; online that is the host's, so a guest's preview of its own charge reads the host's answer.
  The guest's airborne Superhero Heroic Leap showed -476 from the grounded landing tile while the host struck from the air
  (wind ×1.25 "on Air") for 597. Rule untouched: which path a charge takes (and so where it strikes from) is what it was.
- **CHANNEL greys "Land first" while airborne** (hud.js tool row; the tile menu drops its Channel row), like BUILD.
- **🔍 INSPECT tool row** on the root column in modes with Keys (`hasHourglasses !== false`, story too): arms the existing
  `actionMode 'inspect'` board pick (lit reach, "INSPECT — CLICK A TILE", walk-then-inspect past the reach). Tool rows now
  show up to 5 (was 4) so DETONATE still fits beside ENTROPY / CHANNEL / LAND / INSPECT.
- Self Phase Walk log reads "X teleports from A to B" (named the caster twice).
- Far Sight's unit list / caster pre-pick was already fixed by the Keys vs Keys thread (`_tileOnlyKinds` remoteView).

## THE PICK REPAINTS NOW + the loading card + the Online chip (2026-10-23, matchup playtests shared-bugs thread)
- Four of six matchup reports: after picking another target row the ▶ cursor moved at once but the ✓ CONFIRM chip
  stayed on the old row until the next animation frame (seconds on a slow PC). The cursor is HorologeMenu state, the
  ✓ comes from `state.pendingTarget` in the parent, which only repainted via rAF. battle.js `_hudPickNow()` dispatches
  `ew-state-change-now` (hud.js `useGameState` → immediate setTick) on every new pick: `selectTargetFromMenu`,
  `cycleSpellTarget`, `cycleAttackTarget`, the board-click pick in `clickTile`.
- Row "slide" after a list opens is the rows' open animation: one frame on real hardware, seconds on SwiftShader. Left.
- Loading card (`_lsFitCard` in showBattleLoadingScreen): a long map name wrapped and "BATTLE:1" sat on the CANON
  NOTICE / SITE FILE note. The note moves down (to 5vh) first; only then the title steps down (floor 45 %), and between
  notes it only shrinks. Re-fit on fonts.ready and every note.
- online.js `#netStatusIndicator` sits under `.ew-matchmeta` (measured each tick, the UI Maker can move it), not on the map name.

## THE MANA FORECAST (2026-10-25, mondo: "there needs to be a mana bar preview just like for healing and damage")
- ui.js `getPendingManaPreview()` = the MP side of `getPendingDamagePreview`: `{all: [{unitId, loss, gain, short}]}`.
  Caster cost = `getSpellMpCostFor` (what doSpell charges; `short` when it can't pay). Memory Leak (`kind: 'debuff'` +
  `mpDrain`) = min(MP, mpDrain) off the enemy. Free Energy (`manaRestoreAll`) = min(mpRestore||40, missing) on every
  OTHER living ally. Mana Potion = round(maxMp × mpPct) clamped to missing (`window._ewManaPotionGain`, doItem's math).
  Sources in order: `_hoverActionForecast` (quick-menu row with a target), `window._ewRowMpSpend` (the Horologe's
  cursor spell row, set in HorologeMenu's render), then the armed spell / item + its pending target.
- Painted on: 3D plate MP bar (`.tp-mp-preview`, three-renderer `_updateMpPreviewPlates`), ring vitals (`uPrevMp` /
  `uPrevMpGain`, GLSL + the WebGPU TSL twin), turn icon rings (`.ew-pp-arc.mp.prev`), unit info card + target rows
  (`_hrlgMpPreviewSlices` / `_hrlgMpPreviewChip`; Mana Potion and Memory Leak target rows show the MP bar and their own
  `previewMpGain` / `previewMpLoss` + a "+N MP" / "−N MP" chip), Horologe MP bar (`.hrlg-vspend.gain` for a restore).
- **How to apply:** a change to a spell/item's MP math in battle.js must be mirrored in ui.js `_manaForecast`.
  Viewer-local, nothing syncs. Browser-checked: every preview equalled the MP the cast really moved.

## THE LIST THAT SHOOK (2026-10-26)
mondo: one unit's quick action list jittered back and forth each time he clicked it, after a few rounds. Cause: hud.js
`_listRoom` (runs every frame from QuickCone) tested "do all rows fit" with whole-px offsetTop/offsetHeight against a
1px tolerance; rows on fractional px read up to ~1.6-2px too tall, so a list that fit took `.ew-room`, whose first/last
row margins grew the auto-height list, the next frame read it as fitting, and it flipped every frame (rows jumped
sideways by `--ew-room-x`). Reproduced in the harness with a selected-row grow of 1.3 (default 1.08 only lands in a
stable 3px-narrower state). Fix: the box is read as offsetHeight minus borders minus the room the pass itself added,
+2px. Which rows land on fractions depends on the unit's row mix, hence "one unit, after a few rounds".

### THE ZONE ON EVERY TILE + THE ZONE'S CAST LINE (2026-10-27, mondo: "there was a purple zone that the enemy made and it only had a danger icon in the middle tile, its supposed to be all tiles of the aoe ... If its a status effect zone then even put the status badge on each tile. The 2nd issue is the combat log didnt even say who cast it or what the zone was")
- Icons: three-renderer.js `_syncWeatherOverlays` draws the intent icon on EVERY footprint tile of every `state._activeZones` entry (it was the centre only for hostile fields): green cross for `type: 'heal'`, red warning triangle ONLY for a zone that deals damage (a `tickDamage` zone, or `gravityField: 'super'`'s slam; mondo 2026-10-27 follow-up: "the red triangle should only show for damage zones, a zone that only does a status effect should not have the red triangle" — a status-only zone like Cold Spot or Outbreak's poison field wears just its status chips). A zone with statuses also wears a status chip row over every tile (`_renderZoneBadges`: a camera-facing sprite, the nameplate chip = STATUS_DEFS short label on hud.js `_HRLG_SB_COLORS`). Badge list = the zone's statusEffects, else allyStatusEffects (Smoke Screen's INV), else a heal zone's enemyStatusEffects (`_zoneStatusIds`). A masked zone (`aoeMask`) now draws its real footprint (`_zoneMaskTiles`, same as battle.js `_zoneTiles`), not the square.
- Log: the cause was the fog filter. The cast line ("Zombie creates Outbreak zone at E8 for 3 rounds.") named only the caster, and a line naming an enemy the viewer can't see (or a fogged tile) is dropped (battle.js `_logFogVisible`, online.js `_gvLogShows` for the guest). The board draws every zone for both seats whatever the fog, so the zone's cast line now always reaches the log: battle.js `addLog(msg, vis, hp, { zone: true })` writes `entry.zn = 1`; `_logVisible` and `_gvLogShows` pass a `zn` line. Tagged: zoneDebuff's "creates", zoneHeal's "consecrates", `_pushDamageZone`'s "lays". Any new zone-laying line passes `{ zone: true }`.
- Checked in the cloud harness: online 2 seats (host Zombie's Outbreak from out of the guest's sight: before, the guest's log had no line; after, "Zombie creates OUTBREAK zone at D6" + 25 triangles with PSN chips on the guest's board) and VS CPU (Ghost's Cold Spot: 9 triangles with FRZ chips). Screens: /mnt/project-files/zone-icons-log/.
- Follow-up (2026-10-27, mondo: "it can say \"someone creates\" if the caster is in the fog but i can still see the zone"): the zone lines pass `{ zone: true, caster, anon: 'Someone …' }`; addLog judges ONCE as the zone lands which seats can't see the caster (`_zoneLogHiddenFrom`, fog/online only) into entry.zh, with the "Someone" text in entry.zs. battle.js `_logMsg` gives such a seat entry.zs; online.js `_guestLogFilter` sends the guest `{ m: zs, zn: 1 }`, so the name never reaches it. Checked online: the host read "Ghost creates COLD SPOT zone at D5", the guest "Someone creates COLD SPOT zone at D5", with 9 FRZ chips and no triangles.
- REV 2026-10-29 (THE ZONE ON THE MOVE PREVIEW, mondo: "for zone spells that show a status effect badge, instead i want it to show the status effect during the preview of moving to that tile, the same way how if i am moving to a tile where i take fall damage it shows the red damage number"): the per-tile status chips are GONE (`_zoneStatusIds` / `_getZoneBadgeTex` / `_renderZoneBadges` removed); the heal cross and the red danger triangle stay. battle.js `predictZoneStatusesAt(unit, x, y)` lists what a zone gives THAT unit for standing there, by the existing rules (enemy debuff zone → statusEffects, none from a gravity field; enemy heal zone → enemyStatusEffects; own debuff zone → allyStatusEffects while it lasts past this round or is smoke), minus the hard immunities applyStatusPayload bounces (passive immuneStatus / immuneKind, element immune/absorb). `_moveGhostBadges` puts it in `badges.st`; three-renderer `_makeGhostBadgeSprite` draws the chips (nameplate chip colours, `_tpStatusColor`) in the ghost's pill after the eye and the red -N; the pill widens for them. Every move / jump / move-towards / quick-menu ghost goes through it. Viewer-local, nothing relayed (the guest has `state._activeZones` from the sync). Proof: /mnt/project-files/zone-move-preview/.

### THE DAMAGE TRAIL (2026-10-27, mondo: "as a unit takes damage and their health bar is going down, let's have the health they lost be yellow until the bar goes down to better show how much health was lost. Maybe add a glow or a pulse or a grow to the health bar as it goes down")
- One tracker, ui.js `_hpTrailTick` (block "THE DAMAGE TRAIL", after `_ewManaPreviewFor`): every frame it notes each unit's HP (`state.units` by id), each Cube (`state.towers`, key `cube:<player>`) and each door (`state.doors`, key `dep:<x>_<y>`). A drop holds the lost chunk yellow for `HP_TRAIL_HOLD_MS` (550), then drains it to the new value over `HP_TRAIL_DRAIN_MS` (750, smoothstep). A hit while the yellow is still up keeps its top and restarts the hold; any rise (a heal) drops it, so heals look as before. A body's first 0.8 s is setup, never a trail. `window._ewHpTrailFor(id)` → `{hp, max, top, hpFrac, topFrac, phase}` or null. `window.EW_NO_HP_TRAIL = true` turns it off.
- The paint: any element `.ew-hp-trail[data-hp-trail="<key>"]` (a bar span → left/width; an SVG arc with pathLength 100 → dasharray + dashoffset) is set by the same tick while its trail is up, and its bar (parent, or the arc's svg) gets `data-ew-drain="hold"|"drain"`. React never writes those styles (no style prop), so re-renders keep them. Wired on: the name plates (`_buildPlateDom`, so decoys too: a copy's plate follows its caster's id via `_hpTrailKey`), the Cube and door plates, the turn icon rings + their mini bars (PartyPortrait), the target rows, the quick-menu unit card, the Horologe HP bar and watch ring, the Entropy Strike HUD bar. The ring vitals (reticle shader, GLSL + TSL) take `uTrail` from `_updateRingVitals`.
- The look (styles-animations.css "THE DAMAGE TRAIL"): a yellow strip (#ffd23a gradient, small glow); the bar grows (scale Y 1.4 then 1.22) and brightens on the hit, then eases back while the yellow drains with a quick opacity pulse; the plate's own nnn/nnn un-grows so the text never stretches. Arcs: yellow stroke + drop-shadow, pulse while draining. Side-style plates (numbers only) show none.
- Online: nothing relayed. The host's engine and the guest's state-sync both change `unit.hp`, so both trackers fire on the same hit (checked in the cloud harness, 2 seats: both pages logged `hold 1195->1428` for the same Gangster hit and painted it on their plates). Proof: /mnt/project-files/hp-damage-trail/.
- REV 2 (2026-10-27, mondo: "the health is supposed to drain down and reveal the yellow"): the FILL now drains, not the yellow. On a hit the yellow appears at once from the new HP to the old; the fill is HELD at the old HP for `HP_TRAIL_HOLD_MS` (180), then slides down over the yellow over `HP_TRAIL_DRAIN_MS` (800, smoothstep), revealing it; the yellow sits `HP_TRAIL_LINGER_MS` (450) and fades over `HP_TRAIL_FADE_MS` (300). The hold works on the `.ew-hp-trail`'s previous sibling (every bar's fill sits just before it): a bar fill gets `min-width` = the edge (its own width stays the real HP, so nothing of React's is overwritten), a ring's fill arc gets its dash held at the edge (its own dash is remembered and put back), class `.ew-hp-held` kills their width/dash easing meanwhile. The reticle ring holds `uHp` at `edgeFrac`. `_ewHpTrailFor` → `{hp, max, edge, top, hpFrac, edgeFrac, topFrac, fade, phase: hold|drain|linger}`. A second hit mid-drain drains on from the current edge and keeps the yellow top. Bars: hold = quick grow + flash (scale Y 1.3), drain = stays grown with a pulsing glow, linger = eases back.

### ONE EVENT, ONE LINE: Nexus burn, falls, area casts (2026-10-29, mondo on the 10-28 VS CPU report, Bugs 4 + 5: "yeah fix this" / "yeah fix both"; token 20261029-loglines-01-cors)
- **Nexus / spawn-zone burn** (battle.js `_zoneBurnHit`, used by `processLateNexusBurn` and `_applySpawnScorch`): was "Hostile Nexus: Astronaut takes 363 HP damage." + "The enemy-held Nexus burns 234 damage to Astronaut." (the hit, then the HP it had left). Now ONE line written by applyDamageToUnit through a one-hit `logSink`: "⬡ The enemy-held Nexus burns Astronaut for 363 HP damage." / "The enemy spawn zone scorches X for N HP damage."; the text box beat uses the same number (the hit, like every other hit line and the float).
- **Falls** (state.js `applyFallDamage`): was "Fall: Martian falls 4 levels and takes 95 damage!" + "Fall damage: Martian takes 95 HP damage." Now ONE line: "Fall: Martian falls 4 levels for 95 HP damage." with the mass / earth sign / Super Gravity notes after it (sink.note). Falls back to the old two lines only if battle.js's sink is missing.
- **Area casts name the caster once** (battle.js `_castLeadOnce(unit, spell)`): `_applyAoeDamage` (aoe / cross / aoePull: Whirlpool), `_applyLineDamage`, the zone cast strike (`zoneCastDamage`) and the wall/flood tile loop. First body: "Swamp Monster casts Whirlpool: Antperson takes 70 HP damage."; every other body: "Whirlpool: General takes 65 HP damage." Checked in a real browser (Mount Shasta Arena VS CPU): shot in project files log-lines/one_line_per_event.jpg.

### THE BAD MATCHUP MARK: the abilities menu's hover also says IMMUNE / ABSORBS / RESISTED (2026-10-30, mondo: "the same way i hover over an ability and it shows if it's super effective on a unit, I also want it to show if it is ineffective/resists/absorbs/immune")
- battle.js `previewSpellPressMarks`: an enemy the hovered spell does not press now asks `forecastBadMatchupOn(caster, target, spell, out)`
  (`out` = what `forecastPressOn(..., { out })` read: the plan's hit, or the fallback press context). Answers in the forecast plates'
  words: `block` = the hit lands nothing (IMMUNE for an immune element or the Ghost's incorporeal body vs physical, ABSORBS, REFLECTS,
  PROTECTED, OUT OF REACH) or an element part is immune / absorbed (FIRE IMMUNE / FIRE ABSORBED); `resist` = a resisted type
  (RESISTED) or element (FIRE RESISTED). Neutral hits get nothing; a +1 press keeps the hollow green !.
- three-renderer `showPressMarks(ids, halfIds, group, lifts, bad)`: `bad[id] = { kind, word }` draws ui.js `_ewSeBadBangHtml` there:
  the green !'s shape/size/outline/lift/bob (same UI Maker vars), RED fill for block, STEEL BLUE (#7799bb, the plates' RESISTED
  colour) for resist, with the word in a small plate under it. Same fog gate, same "Over the enemies" toggle, viewer-local (guest's
  own hover draws its own), menu group only (the aim forecast's plates already carry these words).


## THE CREDITS PAGE (2026-11-01, mondo: "make it like a real video game and make a real credits section ... Also add Dirty Mondo to the credits for music/soundtrack and SFX")
- Main menu → **CREDITS** (last button, under Settings) → `#creditsPage` (index.html, the Codex shell). map.js `_goToCredits` /
  `_creditsBack` / `_renderCredits`; Esc or ← Back returns. CSS = the `.credits-*` rules in index.html's YOUR FONTS `<style>`.
- Rows = data.js **`EW_CREDITS.sections`** (`{ title, rows: [{ role, by, what?, license?, source? }] }`), top to bottom. The
  section with `makehuman: true` also lists every author in Assets/Models/charactercreation/mpfb/CREDITS.json (grouped by
  author + licence, CC-BY first), the list the character creator used to show (its CREDITS button is gone: "its weird having
  it in the character creator itself").
- Sources were read off the files: Assets/foilage/License.txt (Quaternius CC0), the Sketchfab authors baked into
  Assets/stairs/*.glb (CC-BY 4.0), the FBX paths (halloween.fbx + Christmas.fbx = Elbolilloduro's "Paquete de modelos psx 3";
  UFO_Low_Poly.fbx = FlexUnit's free UFO), the car OBJ header (GGBot), the font name tables, the liquid sheet names (Screaming
  Brain Studios). Packs whose author is NOT known yet are not listed (insects, ocean, traps, instruments, orchestral, chess,
  farm animals, horse, bats, elephant, crow + rabbit, street lamp, urban sheets, terrain sheets, office doors/chairs,
  asteroids, pyramid, spear): add a row once mondo names the source.
- DEVELOPMENT section (same day, mondo): "As Above So Below Studios" = his own credit (developed by); Kenneth Robnett = Game
  Designer (spells, playstyles, passives, stats + race-editor rankings, rules like respawning, playtesting). Dirty Mondo stays on
  music/soundtrack + SFX.

## THE SAVED SETTINGS (2026-11-03)
mondo: "the game never saves my settings like having the action cam turned off. I have to keep turning it off every time i
refresh the browser". Cause: the pause menu's Action Cam wrote `ew_cinematicActionCam`, but ui.js's window-load block and
battle.js `getCameraMode` forced `state.cinematicActionCam = true` (left from the camera-modes retirement), so OFF lasted until
the next refresh. Now:
- ui.js THE SAVED SETTINGS (beside `onCameraToggle`): `window._ewActionCamPref()` (no key = ON), `_setCinematicMode`
  (`ew_cinematicMode`), `_setNametagMode` / `_cycleNametagMode` (`ew_nametagMode`, also the index.html nametag button),
  `_setGameSpeed` (`ew_gameSpeed`, the pause menu's ×1/×2/×4 only; the sims' ×8/×16 never save). Camera Follow saves
  `ew_cameraDisabled` from the player's own toggle only (the sim/turbo save-and-restore of cameraDisabled never writes it),
  like Animation's `ew_animationsDisabled`. All restored at boot.
- battle.js `getCameraMode` only fills `cinematicActionCam` in when it is not a boolean yet (the playtest harnesses still set
  it true and it sticks).
- online.js: cinematicActionCam / cinematicMode / animationsDisabled / nametagMode / particleSettings are per-viewer (skip
  list + `_guestUIKeys`), so the host's picks no longer stomp the guest's saved ones on every state-sync.
- The SHIPPED-KEYS bake carries `ew_cinematicActionCam: "0"` (mondo's 11-01 setup file, `--keys all`), so a browser that never
  touched the toggle now starts with Action Cam OFF. Rebake / drop the key if new players should start with it ON.
- Proof probe (scratchpad, not committed): changes every control on the battle pause menu's Audio / Video / Game / Controls
  sheets, reloads, starts a battle again and compares each control.

## THE PAUSE MENU STAYS PUT + KEEPS ITS PLACE — 2026-11-05 (token 20261105-pauseplace-02-cors)
mondo: "in the pause menu, when i change a setting it will close and reopen the menu again ... if i change a video setting
... i want the menu to open back up to the same spot i was after i close it".
- **Cause (seen in a browser):** the battle pause menu (ui.js `_renderPauseMenu`) rebuilt the WHOLE window through
  `_pauseOverlay.innerHTML` on every setting. The UI Maker's window-open motion sits on the pause screen's panel role
  (hud.js screen `pause`, `.pause-card.bp-frame`; the shipped theme = `uim-stretch`), and a new element replays its
  animation: every click snapped the window shut and stretched it open again.
- **Fix:** the window is built once; a re-render refills `.hq-pause-head` / `-nav` / `-body` (+ `data-view`) / `-foot`
  inside it. A new page still opens at the top (`bodyEl.scrollTop = 0` when there is no place to keep). Opening the menu
  still plays the motion (the overlay comes back from display:none; `openPauseMenu` now unhides BEFORE the render).
- **The place on reopen:** battle — `closePauseMenu` files `_pauseLastPlace = { key: tab/settings-page, snap }`
  (`_ewMenuPlaceSnap`: scroll + folds) before the overlay hides; the next render of that page while paused restores it.
  The tab + settings page were already module vars. Building (map.js) — `_hqPauseDrop` files `_hqPauseLast = { cmd,
  member, bagTab, snap of #hqPauseBody }`; a fresh `_hqOpenPause()` (no cmd, or the same cmd) goes back to it, the member
  sheet only if that member is still in the party, then restores the scroll + folds after `_hqPauseRender`. An explicit
  different cmd (`_hqOpenPause('settings')` from elsewhere) opens that page fresh. Memory only (not saved across reloads).
- The building's menu never rebuilt its frame (`.hq-pause-frame` is static in index.html; settings re-render in place via
  `_openMainMenuSettings`), so only its reopen spot changed.

## THE BATTLE HUD FITS — 2026-11-06 (token 20261106-hudfit-02-cors)
Playtest 2026-11-05 group E (E1-E6, /mnt/project-files/playtest-battles-20261105/PLAYTEST_BUGS_20261105.md). Viewer-local
display only, nothing relayed (each side lays out its own HUD / pops). Shots: /mnt/project-files/hud-fit-20261106/.
- **E1 the log under the top HUD:** ui.js `_clogFit` — the combat log keeps its bottom (the UI Maker's place) and its top
  never rises past `.ew-matchmeta` (site name + weather) or the P1 / P2 bars where they sit over it (6 px clear): an inline
  `max-height !important` from the measured screen rects (UI Maker move / size / scale included). Rechecked on each log
  render (rAF), window resize and a ResizeObserver on the log + the match info. Folded = left alone. (mondo's shipped
  layout moves the log up 232 px, which is what ran it under the weather.)
- **E2 the weather pill:** hud.js `_metaFitUnderBars` — the weather + zodiac pill stays beside the bars while it fits; when
  its words would reach a `.ew-score-side` / `.ew-score-plate` it drops just under them (marginTop, one line, right
  aligned). Measured where it would sit undropped (no flip-flop). Each weather is its own nowrap span (`.ew-weather-one`).
- **E3 the CUBE plates:** they are still CSS2D DOM (not THE PLATES IN THE WORLD sprites), so THE WORLD TEXT STEPS ASIDE never
  faded them. three-renderer `_updateTowerCubes` now fades them (`_wmOverMenu` + `_wmEase` on the outer's opacity).
- **E4 names:** hud.js `ewFitLine` (the unit panel `.hrlg-core` / `.hrlg-name`: the name's font steps down until the line
  fits, min 10 px, rechecked on render + `document.fonts` loadingdone) and three-renderer `_pmFitName` (each plate's
  `.tp-nm` before its paint: font from the room the strip leaves, worked out from the name's width at its own size so a
  fitted plate writes nothing next paint — no repaint loop; reset when a UI Maker sheet lands).
- **E5 Heat Ray:** (a) ui.js `updateIntentPreview` forecasts a MOVE→CAST board aim from `approachCastFrom` (the tile the
  row and the cast use); (b) the abilities menu's hover mark ("! RESISTED", group 'menu') stayed over the target on top of
  the forecast plates' own RESISTED — `_ewShowForecastPressMarks(…, spoken)` now drops the menu mark on every body the
  forecast plates speak for (three-renderer `dropPressMarksOn`).
- **E6 pops:** (a) THE POP RIDES ITS BODY — a pop over a unit follows that unit's model (`unitEntries` group position) each
  frame, so a body still sliding / being dragged (Lasso) wears its own numbers; (b) a word pop (not the solo kinds) stops
  growing at FLOAT_MAX_TAG_H = 7% of the screen up close; (c) a plate under a live pop fades to POP_FADE_OP 0.45 (half, so
  its HP drain still reads; the menu fade stays 0.22). The pops' boxes: `_floatGameCtx.popBoxes`, cleared when none are up.

## THE CURSOR CLEARS THE NAME — 2026-11-07 (status effects playtest D1)
"COWBO", "SUCCUB": the gold / red turn cursor (three-renderer `_buildSelectionChevron`) sat on the end of the acting unit's
name. Not the name fit (`_pmFitName` already fits every plate state, active included): the cursor was put a fixed 75 screen
px up the WORLD vertical from the plate anchor (`_syncSelectionIndicator`). On the tilted battle camera a world-vertical step
draws shorter on screen, and a plate with the type column / status badges / a UI Maker size is taller than 75 px, so the
cursor landed on the name row; plates are centred on the unit, so any name past the middle ran under it.
- Fix: `_pmTick` marks the plate in the cursor's unit group (`it.chev`, not the 'side' style) and `_chevPlaceAbove` puts
  the cursor's tip CHEV_GAP_PX (4) over the plate's own drawn top (`pm.top`, from the paint's box union) in the camera's up,
  at the anchor's depth; the bob (CHEV_BOB_PX) only rises. `_pmStack` keeps the cursor's room clear, so a plate stacking over
  the acting one rises above the cursor. CSS2D plates (EW_CSS_PLATES / HQ CSS text): `_chevOverCssPlate`, same spot off the
  element's box. No plate on screen (off, side style, fog) = the old 75 px spot. Viewer-local, nothing relayed (each side
  draws its own cursor over its own plates).
- THE ACTIVE PLATE: the plate code asked `getBlitzTurnUnit()`, which no file ever defined, so the acting unit's plate never
  wore `tp-active` (the gold name + glow in the plate CSS, first place in `_pmStack`). three-renderer now defines it locally
  (the blitz-active unit in battle), so the acting plate is gold and keeps its place while others stack over the cursor.
- CSS2D plates (EW_CSS_PLATES, localStorage ew_text = css) never ran THE NAME FITS (only a world plate's paint did), so
  long names kept the ellipsis there; `_scalePlates` now runs `_pmFitName` on them via `_cssPlateFit` (every 300 ms).
- Proof shots (longest names, status badges, zoom 1.6-3, tilt 15-50): /mnt/project-files/nameplate-cursor-20261107/.

## THE FIT — no cut-off text, no sideways scrolls in the forge + VS CPU (2026-11-06, playtest F2/F3)
mondo: text cut-off is high priority, no sideways scrolls, redesign panels to fit. Cause: the default theme (UI Maker
`p_entropy`) puts 'Press Start 2P' on every word of the forge and the terminal, about twice the width of the Cormorant SC
the boxes were drawn for, so names ran out of their boxes ("Jack-o'-La…", "Snow …", "Tune Frequenc"), and the ability
columns (min 136 px each) scrolled sideways.
- **party-builder.js `window.EWFitText`** (top of the file): `attach(root)` watches a screen (MutationObserver +
  ResizeObserver + window resize + `document.fonts` loadingdone, rAF-coalesced). Every box that clips its words (overflow
  hidden / clip: an ellipsis or a line clamp, ≤14 descendants, no img/input) and runs out gets its words' font-size scaled
  down (inline `!important`, `data-ewfit`) in batched read/write rounds, floor 50% / 6.5 px, then 5% more off (scrollWidth
  rounds). Still too long at the floor: `hyphens: auto` + `overflow-wrap: anywhere`; still no: size back + hover title
  (`data-ewfit-t`, the only boxes that keep an ellipsis: `.ms-crt *:not([data-ewfit-t]) { text-overflow: clip }`). Leaves
  first. A change inside the screen re-fits only the boxes around it (~3 ms a hover); resize / fonts re-fit the whole screen.
  Empty inputs whose placeholder is too wide shrink (canvas measure). THE GROWN ROW: a theme selGrow (`--uim-sel-grow`)
  gives `.ms-tty-row.sel` its grown height as margins (the VS CPU ARENA row ran over TEAM DEATHMATCH).
  Wired: the forge root (`crtRef` layout effect) and match-select.js `_msFitRef` on `.ms-crt`. Kill switch
  `window.EW_DISABLE_FIT_TEXT = true`; numbers `EWFitText.stats()`.
- **styles-base.css "THE FIT"** (end of file): names wrap to 2 lines (roster tiles, party names; party sub 3; column heads 3),
  the party slots are portrait + 40 px, header parts may shrink, stat labels clip; `.pb-famcols` = `minmax(0, 1fr)` columns,
  no sideways scroll; each `.pb-famcol` is a size container (≤200 px: the name on its own line under icon + count; ≤132 px:
  slimmer disc / padding); spell meta lines wrap (a rider wraps inside itself); the loadout is 4 × 2 up to 2200 px wide
  (was 8 across down to 1180 px); slot names 3 lines, family line 2. Sticky notes: whole text (no clamp), `flex: none` (one
  note slid under the next: Pathfinder under Showmanship), the stack scrolls down; on TECHNIQUES 34% of the stage
  (112-180 px) and under a stage pill. GEAR slot names sit under their circles. The TECHNIQUES info text scrolls whole.
  VS CPU: `.ms-tty-cards` + the site file scroll down only, the kicker wraps, the big title clips (`overflow-x: clip`) so the
  fit shrinks it, the footer summary wraps to 2 lines.
- Proven in Chromium with the shipped theme at 1280×720, 1512×860, 1920×1080: 0 clipped boxes, 0 sideways scrolls on
  ROSTER / ABILITIES (4 units) / GEAR / INFO and VS CPU. Shots: /mnt/project-files/party-builder-fit/.

## THE TEAM SELECT BUTTON ROW UNDER THE TITLE BAR (2026-11-06, playtest 2026-11-05 F1)
- Seen: after NEW TEAM > save a second team, the 4V4 / 5V5 / RANDOM / EDIT / NEW TEAM / DEPLOY row showed only as a
  sliver under the title bar and DEPLOY could not be clicked; the "2 / 20 TEAMS" counter was cut at the right edge.
- Cause: map.js `_sqKeepActsNow` (PR #881) pushes the UI Maker-moved row below `.sq-head`, measured on 4 timers (0-1200 ms).
  With the main thread busy (created characters dressing in the team room) all 4 ran while the head's UI Maker open
  (`uim-stretch`, scale 1 x 0.05 for its first half) and the dock's `sqCardIn` still played: the head read ~6 px tall, the
  row was parked at y 101-179 under the 148 px bar, and `#sqBody` (overflow-y auto, top 160) clipped it to 18 px.
  The UI Maker head width (1270 px) also ran past a 1280 px window.
- Fix: `_sqKeepActsAfterAnims` measures again once every finite animation on the page has ended; the head box is read
  from its layout size about its centre (immune to the open scale); the row also stays 4 px below `#sqBody`'s top; the head
  gets a `max-width` so it ends 6 px inside the window. Reproduced by blocking the main thread 1.6 s right after opening
  the desk: before = row 101-179, after = row 164-242, counter 1157-1256, DEPLOY on top at its centre and it opens the map.

## THE ABILITY LIST FITS + BACK CLEARS THE ROWS (2026-11-06, playtest 2026-11-05 E7/E8)
- E7: Bigfoot's sixth ability sat under the spell description bar. `_listDescDodge` shrank the list by the bar's overlap
  inside its Height cap (UI Maker qListH 390), so 5 rows showed. Now (hud.js `_listFit`, every list but the quick list)
  the panel RISES clear of the bar (margin under the list, only grows while one list is open) and the list's max-height is
  the screen's room from that lifted bottom up to the top HUD (`_listCeiling`: scoreboard / AP icons / match info that
  share its columns), less the BACK chip + title. A 7-ability list shows whole at 1280x720 and at 1280x540. The quick list
  (under the unit info card) keeps its own Height / Shortest / Tallest. qListH no longer caps the non-quick lists.
- E7 wheel: the wheel stepped the cursor, the list scrolled to it, the scroll slid another row under the still mouse and
  its mouseenter (hover = selection) took the cursor back. `hoverBlade` now ignores enter/leave while the pointer sits
  exactly where the last wheel/key step left it (`_hrlgPtrX/Y`, `stepPtr`); any real mouse move hands hover back.
- E8: on a spell's target step the active panel's BACK chip landed on the dimmed ability rows behind it. `_backChipDodge`
  (per frame, off in the UI Maker's Layout view) slides the chip right on its own line (margin-left) until it clears
  the dimmed panel; home when clear.
- Not changed (I2, waiting on mondo): spells on cooldown still leave the Abilities list instead of showing greyed.

## NO BROWSER MOUSE MENU, ANYWHERE (2026-11-07)
- mondo: a habit right-press while the camera was locked (automatic moves) opened Firefox's own menu and the drag hit
  Back, reloading the page. Cause: only the board canvas (three-renderer.js `_onContextMenu`) and the battle/editor
  board parent (state.js) cancelled `contextmenu`; while the camera is locked a full-screen overlay (`.ewi-overlay`
  match intro, cinematic bars, banners) sits over the canvas, and the title / mode select / party builder had no block
  at all. Probe (Chromium, real right-press): before 4 of 10 presses would open the browser menu, after 0 of 11.
- Fix: index.html, the second inline script (before every game script), a window CAPTURE listener that cancels the
  browser default only: `contextmenu` always (except in text boxes), right press/release, middle press (autoscroll),
  side buttons (back/forward). Game handlers all still run: right-drag orbit verified (yaw 1.4 -> 61.4), right-click
  BACK and the camera lock unchanged. index.html only, no R2 file, no ?v= bump needed.
- Shift+right-click in Firefox always forces the browser menu (a browser rule a page cannot override).

## THE GENDER KIT in the forge (2026-11-07, buffs/utility playtest H)
Switching a slot Priest -> Nun (or back) left 6/7 with slot 7 empty: same race key `priest`, so pickRace kept the old
picks and the scrub dropped the other gender's own spell (data.js RACE_GENDER_SPELLS: Holy Water / Ruler Smack).
party-builder.js `pbGenderKitChanges` / `pbGenderKitReset`: a gender switch on a race with gender-own spells starts the
kit over like a race change (roster pick, the creator's body gender, an assigned look's gender). Every race x gender
default kit is 7/7 (raceDefaultKit, 134 races checked); race-to-race swaps already reset. Cowboy/cowgirl-style races
(no gender-own spells) keep their picks.
## THE SUPPORT LOG LINES (2026-11-07, buffs/utility playtest family E)
- Every spell cleanse names what came off: battle.js `_logCleansed(spellName, target, keys)` → "✨ Absolution lifts Frozen, Blind off Catgirl."
  Wired in the heal, buff, healAll (both branches), selfHeal, warCry (written after the cast line), escape kinds; the cleanse kind now names them too.
- Round-end heal ticks (Blessed, Regen, Recovering, Stoneform…) write "🙏 X restores 40 HP from Blessed." (`_logStatusTickHeal`, both the
  visual and the no-visuals tick path).
- Escapes (Eject!, Reassemble, Agent Vanish, Spirit Walk, Shed Skin…) write a cast line, hoisted above the cleanse/status lines.
  With fog/online it is seat-scoped: addLog `o.seats` → entry `sn` (battle.js `_logVisible`, online.js `_gvLogShows` honour it): the owner +
  seats that see the landing read "X casts S, landing at E5."; a seat that saw it leave and can't see it now reads "X casts S and vanishes."
  A decoy escape (Shed Skin) writes nothing for the other side (keeps the decoy deception). No fog: one line, picked for the local viewer.
- Free Energy names its MP: "restoring 75 MP across the team (Sedan +25, …)".
- Chivalry ward badge CHV (`getChivalryGuardian(unit)`, looks only, reads `_guardedBy`): 3D plates, unit panel chips, Pause > Party.
  Pause > Party also shows a live shield as "🛡 96".
## THE CONFIRM TEXT PASS (2026-11-07, forced movement playtest families G + O)
Proof: /mnt/project-files/confirm-plates-20261107/ (before = report shot or kill switch, after = this pass). All viewer-local, nothing relayed.
- THE FORECAST COLUMN (three-renderer `_updateIntentBadges`): a body's forecast badges (number, pills, press !) form ONE column over its
  head, stacked by measured height; its press mark sits on top. Columns stack upward, lowest first; `_fcBoxes` {l,r,t,b,uid}.
  Plates stack over the columns (`_pmStack` starts from `_fcBoxes`). `window.EW_FC_PILE` = the old placement.
- THE CLEAR PICK (floats): a floating number's spot pays FLOAT_CLEAR_COST when it covers >4% of another; scatter adds an outer ring
  (×3.6) when every near spot is crowded (Sky Tackle's ~10 numbers).
- THE HEAD ROOM: `ThreeRenderer.headRoomPx(id, out)` = forecast column + plate height (out.hw = half width). The menu two-shot
  (battle.js `_menuCamBody`/`_menuCamSolve`) and the tile fits (`_tilePickFrame`: range fits, Rampart's aim, self-cast confirms) keep
  that room over (and beside) each body inside the free frame; `_clearFrameRefit` refits ≤3× when the room grows. `EW_NO_HEAD_ROOM`.
- THE FOOTPRINT IN FRAME: an armed AoE's footprint corners join the two-shot fit (`_menuAoePts`); a self-cast AoE arm frames through
  `_frameQuickAoeConfirm`. `EW_NO_AOE_FRAME`.
- THE NAME IN FRONT: the acting, aimed and forecast-hit units' plates draw with depthTest off (over walls/trees).
  `EW_PLATE_DEPTH_ALL` = all depth-tested. THE AIMED PLATE: the aim's plate filter keeps tp-targeted units and every unit with a
  forecast column (MOVE→CAST picks and self-cast hits had nameless bodies).
- World text yields: the Cube plate fades over unit plates, forecast columns and Nexus counters (`_nxBoxes`); the Nexus counter fades over
  menus/HUD chrome, forecast columns, unit plates and floating numbers. `_scaleNexusPlates` now runs BEFORE the draw (size cap + fade
  were a frame late; s9a's full-size counter over the map name).
- THE ONE AIM PANEL (hud.js): an orientable spell's ↔ / ↕ rows join the aim panel's CANCEL (no see-through second "RAMPART / CANCEL"
  panel); entering the orientation step clears the menu press marks (stale "EARTH RESISTED").
- THE HOLOGRAM READS AS ONE: the MOVE→CAST model hologram is lifted ×2.4 toward its tint and drawn at ×0.7 opacity (the dark Demon read
  as a second Demon). `EW_GHOST_OLD`.

### UI Maker pass 33: THE ARRANGE + THE SIDE, each team-select button its own, red BACK + green CONFIRM shipped (2026-11-07, mondo on the Select Your Team screen: "There's not enough customization/options in the ui maker for this menu layout. I want to put the buttons vertically on the left side of the swcreen, the deploy button needs to be green like other confirm buttons, and i thought i already told you to make all back buttons red. I also want to get rid of the random stamp. Just a lot of stuff wrong with this screen that i cant change")
- **THE ARRANGE + THE SIDE** (hud.js `flowCss`, LOOK_DEF `flow gap jal pin pinM pinA`, Layout > a piece > "Arrange + screen side"):
  any piece of any screen. Its parts = As the game / Side by side / Stacked (display:flex row|column); Space between (gap px; set,
  the parts' own margins go to 0); Line up = Left / Centre / Right / Same size (stretch in a column, equal shares in a row).
  Stick to = Left side / Right side / Top / Bottom (position:fixed, From the edge = pinM px), Along it = Top|Middle|Bottom (or
  Left|Middle|Right on the top/bottom); Move X / Y still nudge from there and Scale grows away from that edge + corner
  (transform-origin). Picking another side clears the old nudge across the new side (both axes when it turns from a side to the
  top/bottom). A pinned piece skips the `zrel` position:relative. The squad page's `.title-page.active` transform makes it the
  fixed box's containing block (= the whole screen), so the body's overflow never clips the column.
- **EACH BUTTON ITS OWN** (UIM_PIECES squad rows): Back button `sqbback`, 4v4 / 5v5 switch `sqbsize`, Random `sqbrnd`, Edit `sqbedit`,
  New Team `sqbnew`, Deploy `sqbgo` = pieces of their own: Hide, move, size, Panel look (fill / frame / glow) and Text look each.
  The squad stand-in (UIM_SPECIMENS) now carries the real buttons with their data attributes. TEXT_PARTS `sqbar` (the team plate):
  team name, unit count, team number, list arrow, unit names, bottom line, NEW stamp, arrows.
- **SHIPPED** (UIM_SHIPPED, by hand inside the SHIPPED-UI markers; his next SAVE EVERYTHING carries it): `sqact` = Stacked, gap 10,
  Same size, Left side 32 px, Along Top, Move Y 168 (under the title bar), Scale 1.3, Look like Window, Inner space 14 (x / y −408 /
  w 810 / h 58 / ord of the old top bar dropped). His three picked "Deploy" parts lost their old-row nudges (x/y) and the first its
  w 144 (it stretches with the column; buttonSel look + h 60 kept). `btns.back.tint #e0453a` + `btns.confirm.tint #3ccf6e` (the
  BTN_TICK colours) = every BACK red and every CONFIRM green unless a menu's own look says otherwise; `back-results.padX 34` so
  "BACK TO PARTY BUILDER" clears the re-baked Parallelogram's slanted ends.
- BACK audit: BTN_MENUS 'pages' gained the credits page `#creditsPage .ms-back-btn` and the map editor's ← over the map
  `.me-hud-back`. Left as they were (not BACK buttons): the tutorial's THE SHELF / BACK TO ROOM 64 end card, the editor banner's
  BACK TO MY WORLD, the map's ◂ YOU ARE HERE / ◂ THE CHART, the encounter's BACK TO THE ROOM continue.
- **NO RANDOM STAMP** (map.js `_sqPaintTeam`): a rolled Random Team wears no stamp on the plate (its bottom line still says Not
  saved); the NEW stamp on a team just forged stays. The RANDOM button stays (Layout > Random button > Hide hides it).
- styles-base.css: `.sq-team-size` centres its pair and each takes an equal share, so the 4v4 / 5v5 switch fills a stacked column.
- Proof (Chromium, local hud.js / map.js / styles-base.css over the live CDN, fresh browser = the shipped look):
  /mnt/project-files/team-select-ui/ (before/after, 1728×1000 + 1280×720, Random roll with no stamp, Layout view with every button
  boxed, column sent right, Random hidden, match select red BACK / green CONFIRM, the Buttons preview of every BACK + every CONFIRM,
  the squad stand-in). The 3D team room stalls headless screenshots after ~10 s (SwiftShader), so the proof shots run with it off.

## THE PLATE FITS — Select Your Team plate text (2026-11-07)
mondo's screenshot: the four unit names under the faces ran into each other ("BigfootCatgirl", "Nephilim/Catgirl/Politician"),
and a rolled Random Team's bottom line was cut to "NOT SAVED · RANDOM AGAIN FOR" at 1280×720. Cause: the theme font (Press
Start 2P) is ~2× as wide as the Cormorant SC the plate was drawn for, the names had `min-width: min-content` (a name wider than
its slot pushed over its neighbour), and the plate is the UI Maker's fixed 494×178 px (×1.65) box with `overflow: hidden`, so
two-line names pushed the bottom line out of it.
- map.js `_sqFitPlate` (called from `_sqPaintTeam` via `_sqFitPlateSoon`, on resize, on fonts loading, and by a
  ResizeObserver on the plate for UI Maker size changes): (0) teams of 5-8 whose slots are narrower than a face close the
  slot gap to 8 px and cap faces to the slot; (1) unit names share ONE size, shrunk until each fits its own slot on ≤2
  lines (min 6.5 px; if a one-word name still does not fit, the gap closes to 8 px and they refit; last resort
  `.sq-fit-break` breaks the word); (2) the bottom line shrinks to one line (`.sq-fit-wrap` if it cannot); (2b) the team
  name ≤2 lines; (3) if the words still run past the plate's bottom (measured from the in-flow children, NOT scrollHeight —
  the absolute `.sq-plate-sheen` counts in scrollHeight), faces shrink to 60 %, then names / foot / team name.
  `#sqPlate[data-sq-fit]` = "names foot faces title overPx". Sizes are layout px, so the result is the same at every window
  size (the plate's UI Maker size is fixed px).
- styles-base.css "THE PLATE FITS": slot `min-width: 0`, name `display:block; width:100%; min-width:0`, foot `nowrap`.
- Shots: /mnt/project-files/team-plate-fit/.

## THE TILE INFO PANEL (2026-11-08, mondo: "if i click on a tile, i want it to show the terrain texture and it list what effects it does ... inspect and move to can be little buttons underneath that on a row ... maybe it could have tabs at the top?")
Plan + mockup: /mnt/project-files/tile-info-panel/ (PLAN.md). He approved "Build it, open on the top thing".
- A clicked square's quick menu (`tile|x,y`) is a `.quick` panel now (its list is the Quick action list piece, like a
  unit's). Over the list: the TILE CARD (hud.js `TileCard`): the board's own ground sheet (three-renderer.js `tileSwatch`:
  TERRAIN_SPRITES via `_ewSandUrl`, TERRAIN_BASE_TINT × state.terrainTints multiplied, the runoff sheet over it; one sheet
  tile per square, pixelated) or the object's sprite, the name (ewFitLine, never "…": the old view tab's "POISO…" is gone),
  height / squares away / ⏳ clock, the stats, the effect chips and the small BUTTONS.
- The data: battle.js `tileEffectsAt(unit, x, y, z)` (window) reads the engine's own rules: TERRAIN_RULES fields
  (moveCost, healMultiplier, def/range/vision, slide, blocksRanged, flyingOnly, turnStatus / enterStatus / turnHealPct /
  turnMpPct), the row's endTurn run on a throwaway copy of the acting unit (`_terrainTurnTrial`: a flyer / adapted / immune
  body sees its chip struck through), Wet water, ground fire, runoff, oil, ELEMENT_TERRAINS ×1.25, fuel / smother, spell
  zones, the viewer's own or revealed traps, the clock. `words[]` = the description bar's sentence.
- TABS (`TileTabs`, `_hrlgTileView`): TERRAIN · OBJECT · UNIT, ground up; it opens on the top thing (a unit, else a hard
  object, else the ground; soft = walkable forest / open standing door opens on TERRAIN). A clicked unit's menu
  (enemy|ally) gets the tabs of its square too (`_hrlgWithTileTabs`): TERRAIN shows the tile card + that square's buttons
  (Inspect, Ward …) in place of the unit card; the unit's rows never change. The tab picked = module `_tileTabPick` keyed
  by the panel key (viewer-local, never state, nothing relayed). Click, `[` / `]`, pad D-pad ← / → (state.js menu ctx,
  `window._hrlgPad.tab`). A new tab puts the cursor on its first button. Fog: object / unit tabs only for things the
  viewer sees (`_isTileVisibleToViewer`, `_shouldCameraFollowUnit`); enemy decoys stay the unit they fake.
- BUTTONS = blades with `tbtn` + `ttabs` (`_TILE_BTN_IDS`: move, moveTowards, jump, takeoff-move, climb, inspect (gold),
  ward, channel, build:dig, build:place; `attack:*` = ATTACK / CHOP on the object tab, a soft object's on both). They
  stay in `blades` (cursor / wheel / pad step buttons first, then rows); the list skips them and TileCard draws them via
  the same `mkBlade` (HorologeMenu). A drop price ("Move here (−24 HP)") is a red chip; a greyed button's reason sits
  under it (subBelow). Spells + Place Capture Door stay rows.
- Description bar: a button carries its tab's card (`cards.terrain` = name + coordinate + the words; `cards.object` =
  `_objCardSpell`), so the bar reads the tab's full words; hovering a tab shows them too.
- UI Maker: Layout pieces "Tile info panel" (`tcard`, panel layer `.hrlg-tc-bg` = `.hrlg-thead` so theme skins land) and
  "Tile info tabs" (`ttabs`). The card follows the Unit info panel's move + size until it has its own (layoutCss); the tabs
  follow the card's size and are pinned over whichever card is up each frame (`_ttabsPin`, QuickCone tick). Tabs wear the
  theme's button / selected-button skins (battle surface roles). No stand-in (the unit info panel has none either).
- `_tileQuickObjectInfo` rows carry `sprite` (sprites.js TURRET / 5G / seed / keg / bomb / torch / OBJECT_SPRITES.tree,
  through ewAsset) and `stats` for the card.
- Size: the card is 680 px wide (the unit card is 750) so a square's usual four buttons sit on ONE row and the card stays
  short enough to clear the scoreboard at his shipped Unit info panel move (105, −48) × 0.75 (at 500 wide the buttons
  wrapped onto two rows and the card's top touched the P1 HP bar at 1600×900).
- Proof (2026-11-08, VS CPU arena, his shipped UI): /mnt/project-files/tile-info-panel/shots/.

## ONLINE PvP small fixes (2026-11-09, PvP playtest F1/F2/F3/F4/F5/F9)
- F3 online.js `_gvLogShows`: a line naming only the guest's own units (no other seat's unit) skips the tile check (a blinded unit's
  "jumps from B1 to D1!" reached the guest; proven live with a blinded Shaman's jump).
- F4 battle.js delayed mark line ("marks G7 with … Detonates in N rounds") goes out with addLog `o.zone` + `o.anon` like a zone:
  every log, "Someone marks …" for a seat that can't see the caster.
- F5 battle.js `_clickSeat()`: every one-argument refusal / click-prompt addLog followed by `playErrorSfx` (185 lines) goes to the
  acting seat only (blitz active unit's player, else activePlayer). New refusal lines: pass `_clickSeat()` as the 2nd arg.
- F2: `_shotClockExpired` clears selectedTool, the spell pick and every aim preview; the guest's `_applyRemoteState` clears the
  aim previews whenever a snapshot drops an aim the guest had armed (a one-click cast ending the turn too).
- F9 online.js `_startOnlineRematch`: host puts the room's rounds back into `_customRoundLimit` (startMatch spends it once).
- F1 hud.js `SbClock`: the scoreboard timer ticks itself once a second while the fight is on (the host only re-rendered on events).

## ONLINE: own throw / forced-move / teleport lines in fog (2026-11-09, PvP playtest leftover after PR #1073)
- Bug: "Cyborg hurls DOOR Agent 3 tiles to E8." never reached the thrower's own log when the landing square sat in that seat's
  fog (guest: online.js `_gvLogShows` tile check; host: battle.js `_logFogVisible`, same rule). Push lines led by a spell name
  ("Gale knocks Bigfoot 2 tiles back to E5.") also dropped once the pushed enemy ended hidden.
- Fix: battle.js `addLog(msg, vis, hp, { actor })` (a unit or a player number) writes `entry.a`; `_logVisible` and `_gvLogShows`
  always pass a line whose `a` is the viewer's seat. Every other seat judges it as before (no new leak to the opponent).
- Tagged: `_logPushMove(lead, target, res, verb, actor)` (knockbacks, line pushes, AoE pushes, arc hurls/tosses), the sky-throw
  hurl + its collision line, pulls, AoE hauls, Tackle carries + obstacle slam, slide slams (`opts.byUnit`), teleport-other,
  dash knock-asides / shove-backs, descent knock-aside, Trapdoor / door transfer / package lines. Not tagged on purpose: weather
  flings, aura-tree pushes, Door Gun maws (nobody's own action). A NEW forced-move/teleport line passes `{ actor: unit }`.
- Proof (2026-11-09, online friendly, 2 Chromium seats, Mount Shasta 10x10, real menu clicks): host Sedan To the Moon -> Gnome to
  C6 in the host's fog, and guest Gnome To the Moon -> Bigfoot to C6 in the guest's fog; each seat's own line shows, the same
  line untagged is judged hidden. Shots: /mnt/project-files/own-throw-log-fog-20261109/.

## THE END SCREENS: result, forfeit, rematch, pause camera (2026-11-10, PvP demo pass item 6)
- Readability (styles-cinematic.css "THE END SCREENS READ"): `.vic-subtitle` + `.vic-match-info` each sit on a dark square window;
  `.vic-sheets` gets a dark backing under the theme's plate (his glass theme left Hazard Pay rows on the bare board); the kicker
  has a shadow; online (`.result-overlay.vic-online`) the head starts under the room chip. Under 620 px tall the case stamp is
  `zoom: 0.5` so it never lands on the head's lines.
- Forfeit on the record: battle.js `_forfeitMark(by, how)` writes `state._forfeit = { by, how }` (how = quit | disconnect | timer),
  cleared on every line that clears `_winCondition`. Set by `forfeitMatch`, online.js relay case 'forfeit' and
  `triggerOnlineForfeitWin(forfeitPlayer, reason)`. Plain data, rides the snapshot to the guest; no rule reads it. The result screen
  adds the fact `🏳 FORFEIT` and a subtitle that says who ("You forfeited the match." / "Your opponent forfeited the match." /
  "... did not reconnect in time ..." / "... held the turn too long ..."). Never key it on `state.startTime`: each seat has its own.
- F5 (11-05): a profile still named "Player" reads "You hold the field." / "You are defeated."; a named profile keeps its name.
- Rematch line: battle.js `_vicRematchNote(text, tone)` = `#vicRematchNote` over the command bar (the bar is 26 px taller online).
  online.js `_ewSetRematchBtn(text, disabled, note, tone)` writes it with every button state; tones call (green, pulses) / wait
  (gold) / off (red). The waiting button now reads "✓ Rematch Requested"; the sentence is in the line.
- Buttons: hud.js BTN_MENUS 'results' gained `#mainMenuBtn` as a BACK and `#nextMatchBtn` as a CONFIRM, so the shipped red / green
  apply (stand-in `confirm-results`).
- Offline result after an online one: the bar's words come back ("Find Next Match", Back to Party Builder shown); online.js main
  menu teardown marks the session offline BEFORE the socket drops (its 'disconnect' wrote "Reconnecting…" on the bar) and removes
  `#netStatusIndicator`; the 1 s status loop removes a chip with no session (PvP playtest F8).
- "Unable to rejoin" window (`_recoveryFailure`): a square window with a red button, and `room-full` removes a stale one (a page
  reloaded on a closed room kept it over its whole next match).
- Narrow result (under 900 wide / 520 tall): no sideways scroll on the bar; a long label breaks inside its own button.
- F4 (11-05) three-camera.js EWCine: `#ewCineHint` key line while the mouse flies the camera or a path plays (exempt from hudHide),
  EXIT is red (`.ew-cine-btn.back`), Esc with the mouse still held frees it. DOM only: in no photo or video.
- Proof (2 Chromium seats, friendly TDM, real clicks; 1280x720, 1280x540, 800x500): /mnt/project-files/end-screens-20261110/.
  Not viewed: WebGPU, Firefox, a real 90 s closed tab from a second machine (the guest page was navigated away instead).

## THE DEMO (2026-11-10, mondo: the PvP demo set; "everyone can start off with the same 16 and can unlock up to 32")
data.js DEMO_RULES = { on, starters[16], unlocks[16], arenas[9 site ids] } + demoModeOn / setDemoMode / demoRaceIn / demoRaceFree /
demoArenaIn / demoRacePool. An optional FILTER: nothing is removed from AVAILABLE_RACES, the spells or the maps.
- The switch: Settings > Demo (out of battle), `?demo=1` / `?demo=0` (remembered in localStorage `ew_demo_mode`), or the shipped
  default DEMO_RULES.on (false). `on: true` ships the whole game as the demo, and the server's Quick Play pool then follows
  (it reads hqArenaPvpPool at boot).
- Roster: isUnitOwned counts the 16 starters as owned; isUnitUnlocked = in the 32 AND owned, in every scope. The 16 unlocks are
  bought the way units already are (the Shop: one must have fallen to you in a match, then ACCT_UNIT_PRICE or a free token). The
  forge lists the 32 (party-builder.js rosterEntries), the Shop lists the 32 ('demo' lock reason for the rest), the CPU's picks
  and random rolls stay inside the 32 (state.js cpu3DRaceForSlot, randomizeIdentity, the hard draft).
- Arenas: match-select.js deals the demo sites' ARENA cards + the Training Room and the Holo Sim (never a site's own console, a
  desk with pre.allow, or Clash's stage); hqArenaPvpPool deals the seven arena sites online. The Training Room and the Holo Sim are
  8×8 VS CPU boards: an online room only deals 9–12 boards.
- Online: the host's switch rides friendly-config (`demo`), the guest reads NET._roomDemo. A squad with a champ outside the
  roster (or a locked unlock) does not lock in (_ewSquadAutoLock says which); the squad desk flags it "Not in the Demo"; the host's
  party-config guard refuses it (state.js teamDemoBarredRaces).
Proof (headless WebGL, VS CPU desk + forge with ?demo=1, and ?demo=0 unchanged): /mnt/project-files/demo-set-20261110/.
Not run with two seats.

## THE AIM SIDE (2026-11-11, mondo: Purify's 3×3 on his own unit drew red)
- One answer for a cast's preview colour: data.js `spellAimSide(row)` → `harm` (red: deals damage, or lands something hostile
  on an enemy) | `help` (green: heals / shields / buffs / cleanses / revives, no damage) | `neutral` (a move, a placement, a
  scan). Damage wins; a heal kind stays help when its only damage is a rider (Divine Light); a blink or a placement is
  neutral even when it carries a status or a later bite. All 894 rows classed (the old kind lists missed
  cleanseArea, zoneHeal, aoeShield, transfer, cannibalize, manaRestoreAll, encore, guard, Rescue Line, the placements).
- Readers: ui.js updateAoePreview (footprint, single tile, self cast) + the reach lattice class, battle.js
  `_spellApproachAoeTiles` (move→cast), hud.js `_qaSide` / `_qaPlateHex` (quick-menu target plate, area, reach wash, arrow;
  a non-bane item is a help). Colours are ui.js EW_PREVIEW `help` / `helpSoft` / `util` / `place`: hexes the UI Maker's
  Arrows + tiles already names (heal, util, place), so his colour per situation still applies.
- Kept as it was: a buff's single aim tile is the blue "Buff spell reach", body moves blue, forced moves purple.
- Proof (WebGL2, VS CPU): /mnt/project-files/aim-side-colours-20261111/. Not looked at on WebGPU.

## THE ONE BATTLE PANEL (2026-11-11, mondo: "redesign the layout of the unit info panel / tile info panel and actions list to be one cohesive panel ... AAA JRPG"; plan + mock-ups approved "build it")
- Plan + mock-ups: /mnt/project-files/battle-panel-20261111/ (page https://claude.ai/artifact/SGAvR8qW2ywVjM9AKJkyYZ). His three
  picks, taken as recommended: the right bay shows your own stats + square when nothing is picked, the AP icons sit in the panel,
  the zoom cone is off in this layout.
- hud.js only lays out what the classic Horologe already builds (ActionMenu's panels / blades / TileCard / TileTabs / the quick
  card's vitals + stats, HorologeMenu's cursor, keys, wheel, pad, menu camera and AP pending). `HorologeMenu` returns the deck
  branch when `_ewDeckCfg().on`: `div.hrlg-rig.ewd` (`.ewd-c` compact, `.ewd-sub` off the root, `.ewd-nofocus`) holding
  `.ewd-bay.ewd-actor` (1 WHO), `.ewd-bay.ewd-cmd` (2 WHAT: plate, `.ewd-crumbs` with the red `.ewd-back`, the parent list or the
  armed row, `.ewd-list`, `.ewd-mode`, the green `.ewd-confirm`), `.ewd-bay.ewd-focus.<card|unit|self>` (3 ON WHAT: `.ewd-tabs`
  or a plate, `DeckUnitCard` or `TileCard`) and `DeckFoot` (4: the game's prompt / description mirrored, the live keys).
- `_ewdFocusOf` picks the right bay: the quick menu's card, else the unit a turn-icon peek / ⓘ asks for, else the cursor row's
  unit (target lists), else the unit on the picked square, else your own (UI Maker pick). Fog: a row / pick unit shows only when
  `_shouldCameraFollowUnit` says it is seen.
- DeckFoot mirrors `#battleSubtitleText` (a queued notice wins) or `#ew-spell-descbar` and both bars hide while it is up
  (`html.ew-deck-on`); a long text steps its size down to `--ewd-say-min`, never clips. QuickPeek / TacticWatch draw the same
  window off your turn (ghost bays keep the spots). ApPress `docked` = the AP icons inside the actor bay (module memory
  `_apDockMem`, so a menu re-open does not re-deal them).
- Size: `_ewDeckScale`: full layout from 1728 × 904 × HUD Size ≥ 0.86 (scaled up to 1.4), else the COMPACT layout sized for
  1300 × 548 (bays 246 / 282 / 430, its own font sizes), never the full one shrunk.
- Look: `_ewdCss()` (appended to `_hudHideCss`). Panel parts plain; the parts a theme skins as buttons (rows, tool rows, item
  slots, tabs) and the docked AP icons under a four-id prefix with !important, so the theme's skins (two ids) and the UI Maker's
  pieces (three ids) keep the classic layout and the panel keeps the approved look. Theme fonts / title zoom / caps still apply.
- UI Maker: Layout > Battle panel (piece `deck`): Layout One panel / Classic (`dPanel`), Right side (`dFocus`), AP icons
  (`dAp`), Zoom cone (`dCone`) → `window._ewDeck` + event `ew-deck`. Kill switch: `window.EW_CLASSIC_PANEL = true`.
- Camera + world text: battle.js `_menuFreeArea` takes the panel as a bottom band (the biggest box its bays leave: full width
  above it or the strip beside a tall list; the frame may rise like THE LOW PANEL), `_clearDropCover` and three-renderer.js
  `_wmMenuRects` count its bays, footer and tabs. TurnColumn docks above the actor bay's YOUR TURN plate.
- No cut-off: the breadcrumb wraps between menu names (`wbr`), a crowded target row drops its last chip (MOVE→CAST) to a
  second line instead of squeezing the turns-away count, the list scrolls only past `--ewd-list-max`.
- Viewer-local: nothing on state, nothing relayed.

## NO HIT CHANCE ON THE ROOT ATTACK ROW (2026-11-11, mondo: "I dont want the attack accuracy on the main/ top action list, only when i actually click the attack button")
- hud.js ActionMenu root `attackAction` no longer carries `acc` (the "89–90%" lowest–highest odds of every foe in reach).
- Kept: each target row after ATTACK is picked (`acc` in the target list, THE HIT CHANCE) and a foe's own quick menu Attack
  row (the click on that foe already picked the target). Same in Classic and the one battle panel (both draw these rows).

## THE MASTERY LEVEL (2026-11-11, mondo: "a visible level for the units ... purely cosmetic ... tie the achievements into it")
- Every unit (race) has a cosmetic Mastery level that only says how much its owner plays it. NO stat, rule or reward reads it.
  Called Mastery and drawn as an "M 134" plate because the battle panel and story mode already show a fight level as "Lv".
- Rules: data.js `UNIT_MASTERY_RULES` + `unitMasteryXp / unitMasteryFromXp / unitMasteryOf / unitMasteryBand / unitMasteryClean /
  unitMasteryChipHtml`. XP = 100 a finished match + 50 a win + 10 a kill + 25 a deathless win + a bonus per tier reached on the
  unit's own achievement lines (ACH_CHAMP_LINES: 100 / 250 / 750 / 2,000 / 5,000). A level costs 100 XP + 25 per level, 500 from
  level 17 on, no cap. Bands (the trophy colours): Bronze 1, Silver 10, Gold 25, Diamond 50, Entropic 100.
- Nothing is stored for the level: it is derived from `profile.progress.champs[race]` (games / wins / kills / deathless), which
  already syncs to the account. `games` is new: `ACH_CHAMP_COUNTERS` (a per-unit counter with no trophy; mergeProgressBlobs keeps
  it), counted in battle.js commitAchProgress for kind 'match' only. Old profiles: games is never read lower than wins.
- Reads: profile.js `ProfileSystem.unitMastery(race)` / `unitMasteryLevel` / `unitMasteryMap` (cached on the profile's saved text).
- In a fight a unit carries `ulv` (a number, battle.js `_mlStampUnit` in makeUnitsFromBuilds). Online: the guest's levels ride its
  party meta (`ulv`, online.js _sendPartyConfig; the host cleans them in _applyRemotePartyConfig) and the host's snapshots carry
  both squads. The Room's seats carry `lv` per face (online.js _lrMySeat, server.js lobbyCleanSeat). A CPU unit has none.
- Shown: squad faces (map.js _sqFace: Team Room, squad desk, hub strip, the Room, Match Found), hud.js `_mlChipEl` beside the type
  badges (unit info panel, own panel), the pause party list + post-match tables (ui.js / battle.js), the result screen's Unit
  Mastery block (battle.js _achBuildEndOfMatchHtml, `window._lastMasteryRows`), the builder's wall tiles (played units only),
  Profile > Achievements > Champions (plate, XP bar, sort by level). CSS: styles-base.css `.ml-chip`, styles-cinematic.css `.ml-row`.
- His to overturn: the name + M plate, CPU matches counting like online, the numbers, story / dungeon giving kill XP only.
- Proof (WebGL2, two seats): /mnt/project-files/unit-mastery-20261111/proof/. Plan: https://claude.ai/artifact/VsEJRAPQSuvSxMmQ3CTyfJ
- THE SORT (same day, mondo: "let me sort by mastery in the party builder roster ... just a button for ascending/descending, we
  dont need all those duplicate buttons"): party-builder.js SORT THE WALL lists each thing once (NAME, MASTERY, each stat) and one
  `.pb-sort-dir` pill beside the sort pill flips the order. A new pick opens on its natural order (name A-Z, numbers high first).
- THE HEADER FITS (same day): the wall's search box + the two sort pills moved from the title row to the TYPE filter row
  (`.pb-wall-fspace` pushes them right); in the title row the search box was squeezed to "SEAR" at 1280 wide. Checked 1280 + 1024.

## THE PANEL HOLDS STILL + ITS COLOURS (2026-11-11, mondo: "flickering issues when i hover over some buttons ... when i hover over the tabs the whole thing bounces up and down real fast. And is this new HUD compatible with the ui maker? I want to change it to all black")
- The bounce: a hovered tab (TileTabs onMouseEnter -> showSpellTooltip -> #ew-spell-descbar) or row / tile button put its
  description in the footer (DeckFoot mirrors the bar); a longer text grew the footer, the bottom-anchored panel rose off
  the mouse, the bar hid, the panel dropped back under it: a loop. Fix: `.ewd-foot` has ONE height (`--ewd-say-max` +
  padding: 56 px full, 48 px compact); its words step down to `--ewd-say-min` to fit and scroll (thin bar) only past that.
  Proof: the mouse parked on each tab / root row, the command bay's top and the footer height never change (old footer put
  back: the footer jumped 37 -> 66). Every ability's description fits at 1728 x 904 and 1280 x 540 (Bigfoot's six).
- Rule for later: nothing in the panel may change height with the hovered row (hover IS the cursor), see PR #936.
- Colours: UI Maker > Layout > Battle panel > Battle panel colours (`dLook`): Night blue (the shipped CSS, no variables),
  All black (`DECK_BLACK`), My colours (dBgTop, dBgBot, dEdge, dPlate, dRow, dRowEdge, dSel1, dSel2; the rest derived).
  `deckLook` writes `--ewdu-*` on <html>; `_ewdCss` reads every panel colour as `var(--ewdu-x, <shipped value>)`. The
  theme's fonts still apply; the theme's button / panel skins stay off the panel (its own frames).


## THE GUARD LINE (2026-11-11, mondo: "we dont need a whole novel")
Guard's combat text is ONE line: `🛡 <unit> Guards and restores a little HP.` (ui.js doGuard). The old paragraph
(+DEF/M DEF, +15% Counter, Overwatch…) and the two status lines ("Guard: X is guarding." / "is recovering.") are gone
from the text box and the combat log; the rules did not change. battle.js applyStatusPayload reads `payload.quiet`
(the caller writes its own line for that status).


## THE SCORE POP (2026-11-12, mondo: "whenever a kill happens or arena points are scored, i want the arena scoreboard to do a +N animation ... like a 3 pointer"; mock-up approved "looks good")
hud.js, the block before `function Scoreboard`. A **+N** stands ON the scoring side's score digits (his word: "over the
team's score number, like in the same spot"): the digits step out, the +N holds, the digits come back rolling up.
- No new rule: `_sbPopFeed` diffs the score the plate already draws (`_getModeInfo`), so kills, Cube damage, Keys, Nexus
  rounds and bounties all pop, in every mode, and the guest makes its own from the synced state (nothing relayed).
- THE PLATE WAITS: `_sbPopBlocked` holds while a letterbox is over the scoreboard (`.acam-chrome.active:not(.light)`,
  `.ews-letterbox`, `.vs-letterbox-in`, or the plate hidden); everything scored under the bars is ONE +N per side, fired
  `afterBarsMs` after they leave (never held past `maxWaitMs`).
- THE SIZE: `SCORE_POP_RULES.tiers` (<10 tick, 10-24 pop, 25-49 bounce + plate flash, 50+ slam + ring). A kill-count
  mode's +1 weighs as a kill (`killWeight`). P1's +N grows left, P2's right, in the side's scoreboard colour.
- A score that drops (a Key carrier falls) just drops, no pop. Off switch `window.EW_NO_SCORE_POP`; probe
  `window._ewScorePopState()`. Not seen yet: online guest, his Mac, the motion at full speed (stills only).

- 11-12 later, mondo: "it's maybe a little too wavy": the bounce / double bounce / up-and-down are gone. Every size is ONE
  overshoot and a settle (t4 lands from big); the digits' bump on the roll is smaller. Sizes, flash and ring unchanged.
- 11-12 12:45 AM: "too wavy" was the GRASS, not the +N ("i meant the grass, sorry ... bring back"): the bounce / double
  bounce motion of PR #1174 is back as it was.

### THE MINIMAP STAYS UP IN THE COMMAND MENU (2026-11-12, mondo: "make the minimap not disappear while im navigating the combat menu")
- Cause: the menu's own camera glides (range fit, target two-shot, glide back) set `body.ew-board-busy` + `ew-board-cam`
  (three-renderer.js `_syncTakeoverHighlights`), and the minimap's Hide while = "the game has the board" took each glide
  for the game's: it faded on every row.
- Fix: `body.ew-deciding` (three-renderer.js `_playerDeciding`): the viewer's own unit's turn, nothing playing out, no
  cinematic / close-up / centre banner / spell shot / end of round. styles-hud.css keeps `.ew-mmap` up while it is on
  (the UI Maker's "Also while you pick a tile or a target" still hides it while aiming). The combat log is untouched.
- Viewer-local (a body class), nothing relayed; the guest's own turn runs the same test.

### THE PREVIEWS ON THE MINIMAP (2026-11-12, mondo: "I also want the minimap to kind of mirror the spell previews and have arrows and tile highlights and damage aoes etc, like a simplified mini version of the board"; mock-up OK'd "looks good, go ahead")
- ONE SOURCE: three-renderer.js `_mmPreview` reads what the board shows this frame: every visible plate in `highlightGroup`
  (the selection's reach from rebuildHighlights + every `setOverlay` layer), the board's arrows (`_arrowBuilds`, in the UI
  Maker's arrow colours) and the hover cursor. So it cannot disagree with the board, it carries the tile colours
  (spellAimSide: harm red, support green) and it is the viewer's own (the board never paints the other seat's aim; nothing relayed).
- Reach (`_OVERLAY_STYLE` fill < 0.5, and the selection's reach) = a faint wash; hit / landing plates (fill >= 0.5) = solid
  squares; a unit standing on a solid square gets a white ring; arrows flat from above; the cursor = a white square.
- Left out (`_MM_PV_SKIP`): zones, weather, telegraphs, the action glow, the hovered enemy's range, the Inspect search map.
- UI Maker > Layout > Minimap > Previews: gPvReach / gPvArea / gPvArrow / gPvCursor (on) + gPvOp (MMAP_DEF pv*).
- Proof (WebGL2 headless): /mnt/project-files/minimap/previews-20261112/. Not seen: WebGPU, online guest, round / turned / near views.

## TEAM SELECT: NO INWARD FLASH (2026-11-12)
mondo: "the buttons on the left briefly show more inward before showing in the correct place". Cause: the entrance
(`.sq-page.sq-enter .sq-dock`, sqCardIn) put a transform on the whole dock for ~0.66 s; a transformed box is the frame
its `position: fixed` parts measure from, so the UI Maker screen-pinned button stack (sqact: pin l, pinM 32) stood 32 px
inside the DOCK until the animation ended. Fix (styles-base.css): the dock no longer animates; `.sq-bar` flies in and
`.sq-actions` only fades (sqFadeIn, no transform). RULE: never put a transform / filter animation on a box that holds a
piece the UI Maker can pin to a screen side. Proof: /mnt/project-files/team-select-flash/.

## THE PORTRAIT STUDIO: portraits cut from the unit's own model (2026-11-12, mondo: "how the game takes a screenshot of the player's created character model and uses that is the portrait, the angle and framing is all messed up" + "cut one from her model" for Agent Locke)
- Before: a unit in a creator look (the player's officer) showed the generic Door Agent sprite's face in battle (turn icons,
  YOUR TURN panel, plates, lists); Agent Locke (`appearance.cast`) the same. The only "photo" of the look was the mirror's
  bust (`EWCharViewer.snapshot`, the ID card + the HQ party card), aimed at 86 % of the body's height: head against the top
  edge, a hat cut off, mostly coat.
- Now: three-renderer.js THE PORTRAIT STUDIO (`window.EWPortraits`). `url(unit[, 'bust'])` -> a data URL or null. A unit
  qualifies when it wears a model of its own: a creator look on a look race (`normalizeCharacterAppearance` gives a look,
  `getCharacterAppearanceModel` a def) or a story character's rig (`appearance.cast` -> `getCastModel`). The studio is a second
  small WebGL renderer (128 px, the character viewer's lights + sRGB/ACES), one body at a time: clone the GLB, `_cvOwnBakes`,
  the appearance rig, the idle; wait until dressed; 8 frames to settle; aim the camera off the Head bone (`_cvHeadPoint`) and
  along where the FACE looks (the Head bone's turn since the bind pose, so a bowed idle head is met face on), PT_YAW to the
  side; read the canvas (PNG, clear behind); a look also gets its 256 x 320 ID photo (`#bust`). The body is disposed after the
  shot, the renderer 30 s after the last job. Cached per session by key (`cast:<id>` / `look:<race>|<gender>|<hash of the look>`).
- A def's own aim: `portrait: { yaw, frame, expo }` (sprites.js DOOR_CAST_MODELS.locke: yaw -0.3, her hair covers the eye from
  the other side). Meshy bakes shoot at exposure PT_BAKE_EXPO 0.62 (1.05 washed her face out).
- Wiring: sprites.js `getUnitPortraitArtUrl` asks the studio first (so it counts as the unit's ART: the UI Maker's Portraits
  choice face / sprite still wins); until the photo is in, the sprite's face stands in, then `EWFaces.bump` (hud.js) repaints.
  map.js `_hqPausePortrait` + `_sqFace`, party-builder.js `PortraitSprite` pass the slot's `appearance`; profile.js
  `doorCardPortrait` swaps a stored (badly framed) mirror photo for the studio's bust once it is in. `EWCharViewer.snapshot`
  itself is aimed off the Head bone too (PT_BUST), so the mirror's new photos are right.
- Viewer-local (nothing on a unit, nothing relayed; the guest photographs the host's look from the snapshot's `appearance`).
  Off: `window.EW_NO_MODEL_PORTRAITS = true`. Proof: /mnt/project-files/portraits-20261112/.
- STRAIGHT ON (same day, mondo: "why are the battle portraits at an angle when the id photo is straight on? ... The battle portraits
  should be straight on, just like the sprite portraits"): PT_YAW 0, PT_POLAR 0, PT_PITCH 1 (the camera stands exactly where the
  face looks); Locke's `portrait.yaw` is gone. RULE: a portrait is straight on, never a three-quarter view.
- **THE LIVE PORTRAITS (2026-11-12, mondo "Do B"):** the player's own created character and Agent Locke idle, breathe and blink in
  their portrait icon (turn order `PartyPortrait`, the YOUR TURN panel `HorologeHub`). three-renderer.js: a live subject stays in
  the studio after its still (`S.live`), `_ptLiveTick` redraws it at `PT_LIVE_FPS` 12 into every attached HUD canvas
  (`EWPortraits.attach(canvas, unit)`), at most `PT_LIVE_MAX` 2 bodies, dropped `PT_LIVE_LINGER` 8 s after the last canvas leaves.
  Who is live: a cast def with `portrait: { live: true }` (sprites.js `locke`) and the viewer's own profile look (`_ptOwnKey`).
  hud.js `LiveFace` (a canvas in the icon's SVG, the still under it until the first frame) + `useLiveGen` (the icons are memoised:
  the switch fires `ew-live-portraits`). Settings > Video > Live Portraits On/Off (`ew_livePortraits`, default On; Off = stills);
  console kill `window.EW_NO_LIVE_PORTRAITS`. Creator bodies blink (faceIdle); Locke's Meshy model has no eyelids, she only
  sways and breathes until she is remade on a creator body (the remade-looks thread). Viewer-local, nothing relayed.

## THE OFFICIAL DOOR LOGO (2026-11-12/13, mondo's DOOR folder)
mondo: "Uploaded a folder called DOOR to the inbox ... the DOOR logo, color and black and white ... separated out into
individual pieces, so you can animate the intro logo animation better ... the game is already putting the text, so thats why
included the parts without the text ... there is a carpet in the foyer that needs to use these logo assets, not ai generated.
Please replace any ai generated DOOR logos with these assets."
- **His files, as he exported them:** R2 `Assets/ui/brand/door_logo/{color,blackandwhite}/{png,svg}/` = arc, cube, door,
  door-text (the D.O.O.R wordmark), subtitle, and the whole logo (`colored_black_bg`, `blackandwhite`). The text SVGs need
  the STIX Two Text font: use the PNGs for text. Never redraw / recolour them.
- **THE MARK (no text):** `door_logo/door_mark_color.png` + `door_mark_mono.png` (1024 x 795, + .svg) = his whole-logo SVG
  cropped to the arc + cube + door (viewBox 365.07 0 905.21 702.5; text + rules taken out, his paths untouched).
  data.js `DOOR_TEXT.LOGO.mark / markMono / pieces`.
- **Where the mark is now** (each had the 1920 x 1080 with-text PNG shrunk tiny beside the game's own text): the title
  corner seal, the main menu seal, every `.door-hdr` header (codex, credits, shop, orientation), the HQ strip, the HQ loading
  card, the HQ pause title, the forge head, the party builder `DoorSeal`, the onboarding card, the orientation tape's seal
  slide, the hud.js UI Maker sample pages, the plate over every crossing door + HQ portal, the round dispatch desk.
  The 3D planes are 1 : 0.776 now (the old square plane stretched a 16:9 image).
- **THE FOYER FLOOR SEAL** (three-renderer.js `door_seal`): the navy disc, brass rings and rim text stay; the code-drawn
  circle / square / door device + "D.O.O.R." + "CANON REALITY" lines are gone, his mark is drawn in the middle when it lands.
- **THE INTRO** (index.html `#doorIdent`, styles-cinematic.css `.door-ident-seal`): the box is 905.21 x 870 of his sheet;
  the cube lands with the colour split (0.3 s), his arc path is uncovered left foot to right foot by a mask stroke (0.75 s),
  the door swings in from its hinge with an amber flare (1.4 s), his wordmark wipes open (1.7 s, shown white by `invert`),
  the game's line types (2.0 s), PRESENTS (2.7 s). Still 4.3 s: audio.js identSting's tape stop sits on the squish at 3.15 s.
- **Left as they were** (his own earlier with-text exports, used big or as a watermark / ink mask): `DOOR_TEXT.LOGO.onDark /
  onLight / onMid / mono`, the CSS `--door-seal-*` (dossier watermarks, result stamps), the ID card crest.

## THE BACK: ESC, E AND RIGHT CLICK (2026-11-15, mondo: "pressing escape just opens the pause menu again forever and ever" + "e should exit the dialogue too" + "right click is supposed to be universal back button")
- **ESC CLOSES, IT NEVER LOOPS** (three-renderer.js `_hqEscAt` / `_hqEscHeld`, `_hqTryLock`, `_hqOnLockChange`): the ESC that
  closed the HQ pause menu unpaused the walk, and the unpause took the pointer lock ON that ESCAPE press. The browser throws a
  lock out on ESC (Firefox on the key's release), and the lost lock read as "the walker pressed ESC" = the menu opened again.
  Now no lock is asked for while ESC is down or for 700 ms after it (hover-look covers the walk; the next movement key or
  click takes the lock), and a lock lost within 1.2 s of an ESC the page already acted on is never a second ESC.
- **THE BACK** (map.js `window._hqBack`): the ONE answer for ESC, P and right click in the building. Newest thing open
  closes: a window over the walk, the terminal, the pause menu, a panel / a dialogue box. The pause menu opens only when
  nothing is open. A screen over the walk (ID card, trophies, leaderboard, creator, community maps: `_hqSuspended`) gets
  `false` and the key passes on to it; before, ESC there opened the pause menu under the screen and let the walk go.
- **E LEAVES WHAT E OPENED** (map.js `_hqPanelPlain`): a box whose only button is its close (`data-close`: a person's line,
  a notice, a sheet on the wall) closes on E. A box with something to pick (a door's ways, a counter's action, the map)
  keeps E out; THE TALK still turns its pages with E. The closing E / click is never a new talk: `ThreeRenderer.hq.interactHold(ms)`
  + the walk's E ignores key repeat. Cutscenes (three-camera.js EWScene): E turns the line and answers a choice, like SPACE / ENTER.
- **RIGHT CLICK = BACK, EVERYWHERE** (map.js, after `_hqBack`): a plain right click (under 6 px, under 0.7 s; a right-drag is the
  camera's) is sent as an ESCAPE key press, so each screen's own ESC handler answers it. In the building it calls
  `_hqBack({ step: true, open: false })`: the pause menu steps back one level (socket, circuit, armed item, member sheet) then
  closes; it never OPENS the pause menu. It stands down where the right button has a job: the walk itself (door gun), a fight in
  play (hud.js / state.js back one menu level; only its pause menu + dialogs are sent ESC), the editors (`body.ed-on`), the UI
  Maker, a cutscene / the tape, a text box, a canvas preview, a paint grid (`[oncontextmenu]`, `[data-rmb]` opt a new element out).
- **THE BACK BUTTON** (`window._ewBackKeyFallback`, window bubble): an ESCAPE nobody answered (no preventDefault) on a screen
  whose BACK button is on top (`.ms-back-btn`, `.lobby-back`, `.sq-back`, `[data-back]`, or a button whose text starts with
  BACK) presses that button. A new screen gets ESC + right click for free by having a BACK button; a handler that acts on
  ESC must preventDefault or the button is pressed too.

### THE MAP REMAKE (2026-11-16, owner project, the map remake thread)
mondo 11-16 (in the map-pass thread): "can you start a thread to do this map remake plan, but make the maps look kinda like the images you have
provided here" = build `docs/plans/map-remake/MAP_REMAKE_PLAN.md` (the second side's plan) with the look of the map-pass thread's top-down
audit maps (/mnt/project-files/map-pass/audit_*.png: every 3.5 m square by its height, soft ground green, hard ground grey, water blue, lit
from the top-left).
- THE PICTURES: `node bake-map.js` (about 2 minutes, 4 rooms at a time; `node bake-map.js <room>` for one; `--table` = only data.js) compiles
  each plot-built room's terrain (hqTerrainInfo) and samples every square: height (hqTerrainFeet), water / lava / sludge / sea
  (hqTerrainFluidAt), solid (hqTerrainSolidAt / WallAt), paint family, trees. It writes `Assets/ui/map/<room>.png`, ONE PIXEL A SQUARE, a
  data picture (R = height in `hs` m steps over `h0`, G = ground kind, B = flags: 1 solid, 2 tree, 4 water, 8 lava, 16 sludge, 32 sea,
  64 nothing, 128 ground you cannot stand on = the forest mass), 0.2-14 KB each, on R2 at the same key. The picture's sha (`v`) is in the
  table and on the URL (`?h=`), so a rebake reaches players with the data.js that names it.
- THE TABLE: data.js `HQ_ZONE_MAP` (between ZONEMAP-BEGIN / END, written by the tool): per zone (hub id) its rooms with their WORLD place
  (`wx, wy` in plots, layout 3, north up, the city's first plot = 0,0; `layer` surface / under / off), their ZONE-SHEET place (`zx, zy`),
  the plot grid's origin in metres (`ox, oz`), cols / rows, the picture's size + `h0 / hs / v`; the district names (each zone's
  layout.json) + inks; Disaster City's 183 plots (from docs/disaster-city/: the game has no plot list for the city). Every other room's
  plot names are read LIVE from `room.plots.names`. Where a zone sits is the tool's ZONES table (edit there, rerun `--table`).
- THE PAINT (map.js `_zmPaint`, 4 screen px a square): the kind's colour lifted by height (lighter = higher), a slope light from the
  top-left, water / sea blue with glints, lava orange, sludge green, the forest mass dark green with leaf noise, a tree = a dark dot, a solid
  square darker. Painted once per room per session to a data URL, then reused.
- THE ZONE SHEET (mode 'area' on a hub with a HQ_ZONE_MAP row): the ground, a thin dark plot grid, white district borders, the district
  names (full size when they fit, down to 50 %, else not drawn), every plot's name once it fits its square (measured in the theme's own
  font, two lines at most; then the district names go off), the doors (gold = DOOR HQ, green = a way out, white diamond = a way inside;
  hidden ways stay off unless EW_HQ_MAP_ALL), YOU ARE HERE (ThreeRenderer.hq.pos()). Several rooms (the Mountains + North Pole, Heaven +
  Vatican + Catacombs + Hell, the four worlds of Outer Space) stand side by side with their names. Click a plot = its card (name,
  district, room, its doors; GO = the zone, as before); click it again = GO. The right column lists the districts (plots each) + the ways out.
- THE WORLD SHEET: every charted zone's ground at its place, SURFACE or UNDERGROUND (buttons in the bar; the other layer's zones are
  dashed outlines), a zone you have only seen a door to = a dashed "?" block, a zone you never heard of is not drawn (as before). Zone names
  go on last (over every picture), shrunk to fit (60 %) or off. A click on a zone opens its sheet; zooming in over a zone opens it, zooming
  out of a zone sheet comes back (the map's own thresholds). DOOR HQ + Heaven, Outer Space, the Astral Realm are rows in LOCATIONS.
- UNCHANGED: DOOR HQ's own sheet and any non-plot place (the old room sheet), M / Escape / right click, the LOCATIONS list, the search,
  the card's GO rules (charted rooms only). `window.EW_OLD_MAP = true` = the old sheets. Viewer-local, nothing relayed (RULE #2).
- PROBE NOTE: a harness tap must target `.hq-map-stage [data-mapnode=...]`: the first `[data-mapnode="w:hub:x"]` in the page is the
  LOCATIONS list's button (a pointer event on it does nothing). Pointer events work; a synthetic Enter keydown did not reach the sheet.
- OPEN (the plan's M4 / M5 + §6): a plot charted when you stand on it + GO to a plot; plot search; mondo's four answers (the defaults used:
  GO to a zone as today; zones as layout 3 places them; a zone shows whole once charted; the underground on its own sheet).

### THE MAP GOES EVERYWHERE (2026-11-20, token 20261120-map-01-cors)
mondo 11-20: "I'm in the directory clicking on the map and it's not doing anything. How am I supposed to test the game if the fast travel and map isn't even working".
- Cause: the click code was fine; the map only travels to rooms the save has stood in (ZONES_PLAN Z3), and One World gave most zone rooms new ids, so a
  save had almost nothing charted: every zone a "?" that a click only selects.
- Now: map.js sets `window.EW_HQ_MAP_ALL = true` when nobody set it (above `_hqMapCharted`): every zone, room and hidden way is drawn and every GO works
  on any save. The charted-only rule is unchanged behind it: `window.EW_HQ_MAP_ALL = false` before the map opens. FLIP IT BACK FOR RELEASE.
- Travel on the ground sheets is still: click a zone (its sheet), click a plot (its card), click the plot again or the card's GO.
- Also fixed: `_zmDetail` read the sheet's size while the panel was still opening (25x too small), so with the charted rule on the "?" blocks and names
  were drawn 25x too large until the first zoom. It reads the laid-out size now and reruns on a resize (a ResizeObserver per sheet).

## THE EYE BY THE PORTRAIT (2026-11-17, NPC encounters step 2)
The walk's party dock (map.js `_hqFillDock`) draws one eye right of the lead's portrait, inside the portrait's svg (`.hq-dock-eye`, styles-base.css): green and
slashed = nobody who would act sees you, amber = someone does. `.hq-dock-pp.lead.has-eye .hq-dock-tag` moves the name tag 30 px right when the tag sits beside
the portrait (hud.js zeroes that margin when the UI Maker puts the tag under it). The rules are in `docs/notes/npc-system.md` "THE AWARENESS + THE MARKS".


## THE DIALOGUE BOX (2026-11-18, mondo picked option B "THE PORTRAIT")
mondo: "story dialogue needs to be separated from all that [the UI Maker + theme] ... not get overriden by how the battle buttons
are", "we dont need where they live in a panel", "text on a black background with the sides faded, like the spell description in
battle", fight / back off buttons were invisible; then on the mock-ups: "B, but ... delete all of that [hint text under the box]".
Mock-ups: /mnt/project-files/dialogue-boxes/ (A faded bar, B portrait, C cinema). Proof: /mnt/project-files/dialogue-boxes/proof/.
- ONE builder, map.js `window.EWDlg` (html / start / finish / face / move / answer): a black band with faded sides (the spell
  description bar's gradient + hairlines), the speaker's face in a PS1 window on its left, the name in gold (Press Start 2P), the
  line typing in (55 letters a second; the band takes the full line's height first), a ▼ when there is nothing to answer, the
  answers in a PS1 window on the right under YOU (the walker's dock face) with a ▶ on the picked one. Tones: `back` red (BACK OFF,
  NOTED on the ladder, LET IT GO), `go` green (FIGHT, TAKE THE PAY-OFF), the rest white. NO hint line under any of it.
- ITS OWN LOOK: classes `ew-dlg-*` only (styles-base.css "THE DIALOGUE BOX"); no UI Maker role / theme / battle-button selector
  names them; on the walk the themed `.hq-panel-card` is stripped with !important under `.hq-panel-say` and the ✕ + foot hidden.
  Restyle the dialogue THERE, never through the UI Maker.
- Used by: the walk (map.js `_hqDlgBox`: the plain line, THE TALK pages + choices, the strike ladder's Talk box, THE MUGGING, a
  cast member's line + what they are doing), the battle pay-off box (battle.js `_npcTalkOpen`), the cutscene words
  (three-camera.js EWScene mount / sayShow / choiceShow; root has `ew-dlg-own` = the scene keeps its own keys and timing, no typing).
- The name only: the target's `sub` (LV, "LIVES AT …", a title) is never shown in the box.
- Faces: `window.ewDlgFace({ cast | name, race, gender }, late)`: a story character (DOOR_CAST with a `model`) shows ONLY its own
  model portrait (three-renderer THE PORTRAIT STUDIO, async; the face window stays hidden until it is in, never a race stand-in);
  anyone else its race face (getUnitPortraitUrl / hud.js EWFaces). A cutscene finds the cast member by the line's `who` name.
- Keys: E / ENTER / SPACE / a click finish the typing first (window capture, before the box's own keys); ↑ ↓ ← → move the ▶,
  ENTER answers it, E answers it only once the ▶ was moved (else E keeps its job: BACK OFF on the ladder, close elsewhere);
  1-4 answer straight; ESC + RIGHT CLICK = back (unchanged). Viewer-local, nothing relayed.

## THE PANEL ANIMATIONS (pilot, 2026-11-20)
mondo 11-20: "pilot having these sprite animations in her unit info panel corresponding to her actions ... instead of her
closeup face portrait you would use these". Catgirl (female) only, a test of Sprite AI's animation sheets.
- Table: sprites.js `RACE_PANEL_ANIMS` (+ `getRacePanelAnims(unit)`): per race + gender, `idle` / `walk` / `attack` / `hurt`
  sheet urls, `frames`, `fps` (idle), optional `actFps` (actions, default 12). A sheet = ONE horizontal strip of square frames
  (Sprite AI's export: 8 x 128 px = 1024 x 128). R2: `Assets/characters/races/<race>/<gender>/panel_<clip>.png`.
  A race or gender without a row keeps its face portrait: nothing else changes.
- Drawn by hud.js `PanelAnim` in BOTH unit info cards: the quick card (`_hrlgQuickCard`, `.hrlg-qp-port.anim`) and the one battle
  panel's unit card (`DeckUnitCard`, `.ewd-uport.anim`). The wrapper keeps the old image class (`hrlg-qp-img` / `ewd-uimg`) so the
  UI Maker's inset + clip rules still land; the strip is its `<i>`, one frame as tall as the portrait, stepped by the CSS
  animation `ewPaStep` (`steps(n, jump-none)`): no per-frame timer, no re-render.
- What plays: idle loops; `unit:moved` = walk, `unit:animChanged` with the unit in `state.attackAnimIds` / `castAnimIds` =
  attack, in `state.hitFlashIds` (or `unit:damaged`) = hurt; one pass at `actFps`, then idle. The same signals the board's own
  animations read, so the online guest gets them (online.js replays triggerAttackAnim / triggerCastAnim). A foe acts in the
  panel only while the viewer can see it (`_shouldCameraFollowUnit`). Viewer-local, nothing on state, nothing relayed.
- A hit refreshes the card and rebuilds the portrait (the hurt clip fell straight back to idle in the first probe): `_ewPaLive`
  remembers the action that is playing per unit id and a fresh mount picks it up.
- THE HOROLOGE TOO (11-20, second step, mondo: "Yes"): the acting unit's disc (`HorologeHub`, both the Horologe and the one
  battle panel's left bay) draws the same `PanelAnim` in a `<foreignObject>` (class `ew-pa-hub`) in place of the face / the
  live face, so her clips play on her own turn. The walk now lasts about as long as the board's walk: 220 ms a square moved
  (`unit:moved` fromX / fromY), at least one pass, at most 3 s.
- THE STANCES (11-20, step 3; mondo: the hurt / walk clips replay the board, "what animations would be useful and actually
  help communicate information to the player as they are navigating the combat menu?"): the catgirl's table is now `idle`,
  `attack`, `wounded`, `guard`, `cast`, `brace` (walk + hurt dropped from the table; their sheets stay on R2 and the code
  still plays them for a race that lists them). What loops between actions is the STANCE: on the disc, the pose for the
  cursor (`HorologeMenu` `_paStance`: `am` attack / spell first, else a usable root row: Attack = attack, Abilities / Combo /
  a spell row = cast, Guard = guard); on a unit card, `brace` while the aimed action's damage forecast reaches that unit
  (`_ewPaBraced`, ui.js getPendingDamagePreview); else `wounded` at 30 % HP or less; else `idle`. `hold: { clip: 1 }` in the
  table = a sheet that goes from the stand INTO a pose: played once, the last frame stays (Sprite AI always starts from the
  source pose, so a pose clip cannot loop cleanly). Made with the `Custom` preset + `custom_prompt`; say "big clear change
  of silhouette" (the first wounded try, "hunched, heavy breathing", looked like the idle; "sinks onto one knee" read).
- **SWITCHED OFF 11-20** (mondo, after seeing steps 1-3: "not really feeling them to be honest, go ahead and put catgirl's
  portrait to the way it was (no animation)"): `RACE_PANEL_ANIMS` is EMPTY, so every portrait is the face again. The player
  code stays (a row in the table brings it back); the eight catgirl sheets stay on R2. Do not re-enable for a race without
  asking him. His next idea for Sprite AI: animated STATUS EFFECTS over the portraits (flames, static, poison).
- NOT done yet (pilot): no death clip; no head shake on a greyed-out row; no spent pose at 0 AP; the whole body is small in the 63 px card portrait and on the disc.
  Off: `window.EW_DISABLE_PANEL_ANIMS = true`.
- Making more: Sprite AI (sprite-ai.art, key in the env's Network secrets). SINCE 2026-12-08 THE OLD PER-TOOL ROUTES ARE CLOSED
  (410 route_closed): every tool starts with `POST /api/jobs/{kind}` (202 + id) and is read with `GET /api/jobs/{id}`; the repo
  tool `node sprite-ai.js` does both (see its header). `import` `{ image: <base64>, title, asset_type }` (free) -> id;
  `animate` `{ source_generation_id, preset: Idle|Walk|Run|Jump|Attack|Hurt|Death|Custom, frame_count }` (14 tokens for 8
  frames); the finished job carries the PNG (`image.pngBase64` / `image.spritesheetBase64`), also at `GET /api/sprites/<id>/download`.
  Source must be a still 32-256 px. Reach it at `sprite-ai.art` (the `www.` host is not allowed from the cloud container).

## THE CORNER SHOWS THE DISTRICT (2026-11-20, mondo 11-19)
mondo: the top-left box said "D.O.O.R. HEADQUARTERS · NINE DISTRICTS · 144 PLOTS" in Disaster City and never the district.
map.js `_hqStripSub`: "D.O.O.R. HEADQUARTERS · ROOM n · sub" ONLY in an HQ room (no `room.site`). In a plot-built zone room
(HQ_ZONE_MAP) the sub-line is the DISTRICT under your feet (`_hqDistrictTag`, `#hqDistrictTag`, a 4-a-second one-cell look-up
of the plot grid from `ThreeRenderer.hq.pos()`; roads between plots keep the last district); elsewhere `room.sub`, dropped when
it is a count ("DISTRICTS" / "PLOTS"). The clock's " · " only shows when something stands before it. The pause title also
drops "D.O.O.R. HEADQUARTERS" outside HQ. Never put zone counts back on the player's HUD.

## THE STATUS FRAMES (2026-11-20)
mondo 11-20, after the panel-animation pilot was switched off: "Maybe animated status effects for their portraits (like
flames, electricity static, poison, etc)" then "we need to do it for every status effect in the game then, at least the
ones that make sense ... the pixel density might have to be lower. If this 128x128 try 64x64".
- What: a unit with a status wears that status's animated BORDER over its portrait. One sheet serves every unit.
  40 sheets, each one strip of 8 frames of 64 x 64 (512 x 64), on R2 at `Assets/ui/status_fx/<sheet>.png`.
- Table: sprites.js `STATUS_PORTRAIT_FX` (status id -> sheet; shared sheets: grievous = bleed; bends, submerged = drowning;
  pixieDust = sparkle; momentum = quickened; protect, spawnGuard, guarding + a live `unit.shield` = shield; guardRegen = regen;
  shadowRealm = shadow) + `getUnitStatusFx(unit)` (battle.js getActiveStatusKeys order, no sheet twice).
  NO frame on purpose: markers (exited, captured, sealed, climbing, bodiless), the forms (wolf, car, mecha, serpent), the
  pseudo rows (heal, mana, damage, hourglass, scanner) and the one-race gimmicks (debt, shorted, tithe, pickedCard, contract,
  yellowCard, doxxed, onCamera, viral, encrypted, taunt, voodoo, monster, indomitable, burrowed, discord …). Add a row +
  a sheet to give one a frame.
- Drawn by hud.js `StatusFx` (CSS `.ew-sfx`, stepped by `ewPaStep`): the quick card (`_hrlgQuickCard`), the one battle
  panel's unit card (`DeckUnitCard`) and the Horologe disc (`HorologeHub`, a `<foreignObject>` on the square the disc holds
  whole). Several statuses = one pass each in turn (a 1.4 s timer only then). NOT on the small turn-order icons (too small
  to read). The status chips stay the full list. Viewer-local, nothing relayed; a card only shows a unit the viewer sees.
  Off: `window.EW_DISABLE_STATUS_FX = true`.
- CORRODED = FIRE + POISON (mondo 11-20: "corrosion in the game is fire+poison ... make sure its sprite reflects that"; data.js
  corroded `countsAs: ['burn', 'poison']`, "chemical fire"): its sheet is `corroded2.png`, green poison slime outside with
  fire burning inside. The first sheet (`corroded.png`, rusty metal + acid) stays on R2, unused. A sheet redone = a NEW file
  name (these urls carry no `?v=`), then the table row. Before drawing a status, read its STATUS_DEFS row and STATUS_HELP line.
- KEEP `corroded.png` (mondo 11-20: "hang on to the original corroded you did, I might change the rules later and call
  fire+poison something else"): the rusty metal + acid sheet is held for a status that is really rust / acid. Never delete it;
  if fire + poison is renamed, `corroded2.png` follows the new name and `corroded.png` goes back on Corroded.
- THE CHECK AGAINST THE RULES (11-20, every sheet read against data.js STATUS_LIBRARY_DESCS; listed for mondo, NOT redone yet):
  wrong picture: `blind` (dark smoke; the rule says vision WHITED out), `broken` (pale shards read as Frozen; it means passives
  off), `infected` (leafy rot reads as Rooted / Regen; it is the zombie's control), `haunted` (blue-white wisps read as frost /
  lightning; should be ghosts). Wrong share: `submerged` (a BUFF, hidden under the surface) and `bends` (HP per square moved)
  wear Drowning's debuff sheet; `grievous` (healing halved, no damage) wears Bleeding's. Weak: `stagger` close to `stun`;
  `feared` dark on dark; `possessed` a plain purple frame; `statUp` / `statDown` / `pixieDust` / `overclock` are stat-change
  carriers (the RULE over STATUS_LIBRARY_DESCS says those are not status effects).
- THE CHECK, DONE (11-20, mondo: "that all sounds good except the bends definitely has to do with deep water, but maybe add
  something else too. Just keep it named corroded for now"): new sheets `blind2` (white fog), `broken2` (dead grey frame, a
  broken heart), `infected2` (zombie hands), `haunted2` (little ghosts), `stagger2` (a ring of stars), `feared2` (shock lines,
  eyes in the corners), `possessed2` (puppet strings); own sheets for `submerged` (calm water, reeds), `grievous` (bandages
  over a wound) and `bends` (deep water + gas bubbles + a pressure gauge in the red). statUp, statDown, pixieDust, overclock
  have NO frame now (stat-change carriers). The replaced sheets stay on R2 under their old names. 45 statuses on 40 sheets
  in use. Corroded keeps its name.
- How they were made (Sprite AI, see THE PANEL ANIMATIONS for the calls; since 12-08 `POST /api/sprites` = `POST /api/jobs/image-gen`, `/api/sprites/import` = `/api/jobs/import`): `POST /api/sprites` `{ prompt, asset_type: 'effect',
  width: 64, height: 64, direction: 'none', camera_perspective: 'front' }` (1 token; the reply carries the PNG, also at
  `/api/sprites/<id>/download`), prompt = "a hollow square ring of <what> hugging the four edges ... the whole middle empty
  and fully transparent". About one still in five comes back with the middle FILLED (fire always): flood the fill out from
  the centre locally, `POST /api/sprites/import` the cleaned still (free), then animate that id with the Custom preset
  ("Seamless looping ... the border keeps exactly its shape, size and position ... the last frame matches the first",
  `palette_extras: 8`), 14 tokens. Six stills were redone for a weak first try (corroded, drowning, jammed, marked,
  quickened, radioactive); corroded's acid ran over the face in the animation and its middle was cleared by hand.
  64 px reads better than 128 px at portrait size (chunkier, matches the face art). Whole set: about 610 tokens.

## THE SETTINGS PAGES, ONE LIST (2026-11-22, mondo: "there are no tabs for video and audio ... in exploration ... They need to be the same")
The building's pause menu SETTINGS and the main menu's Settings were one long list (map.js `_renderMainMenuSettings`); the battle
pause menu had pages. Now all three read ONE tab list, ui.js `window._ewSettingsTabs` (AUDIO · VIDEO · GAME · CONTROLS · WORLD ·
DEVELOPER; `battle: false` = not shown in a running fight: WORLD, DEVELOPER), draw the strip with `window._ewSettingsTabsHtml` and
share the remembered page `window._ewSettingsTab` (pick VIDEO in a fight, the building opens on VIDEO). `_renderMainMenuSettings`
builds every group into `pg.<tab id>` and shows one page; a NEW settings group goes on a page there (never under the strip), a new
page = a row in `_ewSettingsTabs` + its `pg` entry. `window._ewSettingsGo(id | null, step)` picks a page; ← → walk the pages
(`_hqPauseKey` when the command is SETTINGS, `_mmSettingsKeydown` on the main menu; not while a slider / field has the key). No
setting was removed: Display (fullscreen) + the video groups = VIDEO, CPU Difficulty = GAME, D.O.O.R. Headquarters + The World on
Disk + Main Menu Scene = WORLD. Still different on purpose: a fight's VIDEO page adds the battle-only toggles (`opts.battle`), its
GAME page the speed + auto battle, its AUDIO page the track list. The strip takes the UI Maker's chip role in the building too
(hud.js hq surface `#hqPage .bp-subtab`). Proof: `/mnt/project-files/pause-menu/settings_tabs_exploration_and_battle.jpg`.
**THE COMMAND COLUMN NEVER CUTS A WORD (same day):** the pause menus' command column was a fixed 236px (styles-base.css `.hq-pause-main`); the
pixel theme font clipped SETTINGS / DIRECTORY and the building's column grew a sideways scrollbar. Now `minmax(236px, max-content)`: the column
grows to its widest command (`b` never wraps), the small line under it wraps inside (`width: 0; min-width: 100%`, so it never widens the column),
the building's nav keeps a scrollbar gutter and no sideways scroll; under 900 / 760px the row buttons size to their word. Measured at 1280, 1000, 860 wide.

## THE PAIRS ON THE WALL (2026-11-22, mondo: "pair male and female units together ... a combined panel, but you can choose either")
- party-builder.js `rosterEntries`: one PANEL per race. A race with a male and a female (`getAvailableGendersForRace` = 2) is ONE
  double-wide panel (`.pb-rpair`, two `.pb-rhalf` portraits, a dividing line between them: his words, "double wide is right, but
  still put a dividing line between them"). Each half is picked, starred, hovered and greyed (ON TEAM) by itself.
- A two-name pair whose names start with DIFFERENT letters gets a second panel under the other name, halves the other way round
  (`alt`): Priest / Nun + Nun / Priest, Incubus / Succubus, Streamer / E-Girl. Same first letter = once (Cowboy / Cowgirl, Wizard /
  Witch, Merman / Mermaid). The `alt` panel shows only in the A-Z sort and is not counted in the header's number.
- Kept apart on purpose (his OK 11-22): Demon Prince + Demon Princess (two races), Man in Slacks + Spy (split 10-25).
- The wall's grid is `grid-auto-flow: row dense`: a pair that does not fit a row's last square leaves no hole.
- THE MALE + THE FEMALE ARE TWO UNITS (mondo 11-22: "let's allow for a player to have a male and female of the same unit on the
  same team"): ONE OF EACH counts race + gender for a race with both (state.js `teamUnitKey`, `teamDuplicateUnits`,
  `teamDuplicateRaces` takes `{ race, gender }` rows). Read by the forge, the squad desk (map.js `_sqUnitKey`) and the host's check
  of the guest's sheet (online.js). Two of the same gender is still refused.
- THE SERAPHIM IS GENDERLESS (mondo 11-22): sprites.js RACE_SPRITE_GENDERS `seraphim` = one; an old save's female Seraphim reads
  as the one Seraphim (state.js resolveIdentityForBuild), the model def keeps a `female` key only so old rows still draw.
**THE MAIN MENU'S SETTINGS USE THE SCREEN (same day, mondo: "it is a really narrow column ... I am on a pc"):** `.mm-settings-body` was `max-width: 400px`
and its `.ms-container` shrank to it. styles-base.css: `#settingsPage > .ms-container { width: min(1180px, 100%) }` (the pause menus' frame width), the
body `max-width: none; overflow-x: hidden`; `.hq-pause-body[data-view="settings"]` `overflow-x: hidden` too (the theme's pop on a focused / picked
`.pm-set-btn` scales it past its group, which grew a sideways scrollbar on CONTROLS / WORLD). Looked at 1920, 1280, 860 wide.

## THE EXPLORATION MINIMAP (2026-11-22)
mondo: "Let's add a minimap to the exploration mode. It should look similar/identical to the one from battle. It should have quest
markers too". His picks on the mock-up: "definitely bottom right, north always up, grey walls and blue water are fine, yes npcs should show".
- Where: three-renderer.js THE EXPLORATION MINIMAP (`_hqMmUpdate`, called from `_hqFrame` at its own 50 ms pace); `#ewHqMinimap`
  (`.ew-mmap.ew-hqmm`, styles-hud.css) inside `#hqPage`, bottom right. Its own element, so the UI Maker's place for the battle
  minimap (piece `mini`) does not move it; its look (size, colours, grid, frame, round) is the battle minimap's `_mmLook()`.
- What: 15 squares of 3.5 m around the walker, north (-z) up. Arrow = you; ally colour = a story character (cast); foe colour = a unit
  you can fight (`hqEncounterCharOk`); white = anyone else; green = a door / way out; gold diamond = the quest (map.js THE QUEST
  MARKER's target: `hq.questMark` leaves its metres in `_hmm.quest`), pinned to the edge with an arrow when out of range.
- No room scan (RULE #1e): a square is asked once when it first enters the window (`_hqMmAsk`: `_hqNavQuery` at four points + the
  terrain's water), at most 1.2 ms a tick, kept for the room, asked again every 20 s; people from `_hq.chars`, doors read once.
- Away: scene, cutscene, panel / pause (`H.paused`), editor, a fight. Off: `window.EW_NO_HQ_MINIMAP = true`.
- Seen on screen (cloud, WebGL2): the Woods clearing and DOOR HQ's rotunda. NOT seen: blue water, a fightable unit's red dot,
  Disaster City, his Mac, a phone (it may sit over the touch buttons).

## THE SHORT PROMPT: NAME, LEVEL, ACTIONS (2026-11-22, mondo: "way too much info and text, and its missing the most important info. It needs to say their level. Idgaf if they are a native or not, why ... does it say 'the ground is the board' ... '[click]' needs to be the left mouse click button like how the back button in the combat menu has a right mouse click icon")
- The box near a unit you can fight (map.js `_hqSetPrompt`, the encounter branch) reads: `▸ <name>` · `LV <n>` · (left mouse icon) `ATTACK` · `[E] TALK`
  (TALK only in talk reach). Gone: "A NATIVE", the board copy, the unit's sub line, "ENGAGE". Never put filler back.
- The level (`_hqAimLevel`) is the level the unit FIGHTS at: its own set level (`aim.lvl`), else the lead level of data.js
  `hqEncounterLaunch` (seeded by room + id, so the prompt and the fight agree). Kept per unit + party level, not recomputed each tick.
- The left mouse icon (`_hqLmbIcon`) is the twin of hud.js `_HrlgRmbIcon` (the combat menu's BACK chip), the left button lit.
- A phone (`html.ew-hq-touch`) names its own buttons: `[ATTACK]`, `[USE] TALK`. On a controller the prompt shows the pad's button (see THE CONTROLLER, 12-27).
- The other prompts (doors, counters, seats, story characters who only talk) are unchanged.

### THE SHORT PROMPT, pass 2: BOATS + THE REST (2026-11-22, mondo: "what about boats? anything else left that has similar unnecessary overexplanation?")
- Boats: the skiff / rowboat / bathyscaphe box reads `▸ <boat> [E] BOARD`, no sub line; NO box while aboard any vehicle (map.js `_hqSetPrompt`
  hides `t.aboard`; the aboard target id is `<id>:in` so the box redraws on boarding). The skiff's toast is gone; the bathyscaphe keeps
  `SPACE UP · C DOWN` (keys no other game has).
- Gone: the board copy in every ENGAGING toast ("THE GROUND IS THE BOARD" etc.; `_hqEncounterBoardCopy` is no longer shown anywhere),
  "D.O.O.R. PERSONNEL" / "ON BREAK" under a person's name (an authored `sub` still shows), "A SEAT" / "SEATED", the SEATED toast, the
  ladder's "SPACE LETS GO", "SHIFT FASTER" in the swim toasts, the skateboard's flavour line and "B OFF".
- RULE: a toast or box names only what the player cannot guess (a game-only key, a level). Standard controls and flavour lines stay out.
- Left as is (game-only mechanics): the door gun / threshold toasts (left / right click, hold F, Q).

### THE SHORT PROMPT, pass 3: THE FLAVOUR LINES (2026-11-22, mondo: "'hit by a car nobody is driving it cross at the light' what the fuck is that????? you missed that")
- Every exploration toast in map.js was read again; the second line now says only what the player needs (a count, a place, what to do)
  or nothing. Gone: "NOBODY IS DRIVING IT · CROSS AT THE LIGHT" (now just HIT BY A CAR), "THE ROOM IS YOURS" / "YOU CAME TO IN THE WARD"
  (now VICTORY / DEFEATED / RETREATED + the party line), "BACK ON DUTY", "A WALL MEETS A WALL AT NINETY", "IT WAS ALWAYS A DOOR",
  "THE ISSUE IS TO A NAME", "AN UNMARKED ENVELOPE · NOBODY SAW", "THE DIRECTORY REDRAWS", "THE WORLD · DIRECTORY", "THE PAIR IS CLEAR",
  "THE QUARTERMASTER HAS NOT SIGNED…", the cache / tape / one-way-door / nav console explanations. `.hq-toast span:empty` hides an empty line.
- RULE (again): no jokes, lore or explanation in a toast. NPC dialogue (`say`) is not a toast and is untouched.
- Left as is: the door gun's key toasts (game-only keys), counter subs (they name what the counter does).

### THE PLOT GO (2026-11-23, fast travel thread)
mondo: "Im clicking on a square to travel to and its not taking me there, no go option shows up. It seems completely random" + "is it
because im already in the zone i want to fast travel to". Two causes, both fixed in map.js:
- A plot-built zone is ONE room (Disaster City, each Desert part), and the plot card offered GO only for ANOTHER room, so every plot
  of the room you stood in had no GO and a second click did nothing. Now GO ▸ <PLOT> lands ON THE PLOT: in the same room at once,
  in another room through its way in and then onto the plot (`_hqGoRoom(room, at, onReady)`). The landing is
  `ThreeRenderer.hq.goSpot(x, z, rad)` (three-renderer.js): the nearest 1.75 m step to the plot's middle where a body stands
  (inside the shell, ground not under the sea, no terrain wall, no blocker at feet or waist), 20 m out, then 36 m; a driven car
  moves with you; a flown craft says LAND THE <KIND> FIRST. One-off read on a click (RULE #1e).
- The district names, room names, door marks and YOU ARE HERE are drawn OVER the plots and are not plots: a click on one picked
  nothing. `_zmNodeAt` now picks the plot (zone sheet) or the place (world sheet) under the pointer whatever is drawn on top.
  The click wobble is 6 px (`HQ_MAP_CLICK_PX`, was 4: a trackpad tap on a 2x screen read as a drag).
- A plot that cannot be travelled to says why on its card in red (`_zmWhyNot`: not built, rebuilt room, uncharted, no ground).
- **THE WAY OUT (2026-11-27, mondo: "i fast traveled to bayside and it put me inside the mall and everything is see through and i cant find
  the exit or the way out").** The plot "Mall concourse" (P10-10) has its middle inside the mall's OUTSIDE shell in the city (the solid
  building `dc:P10-10-B1`; the inside is its own room). A solid building's walls stand only on its outline, so its middle passed every
  test of goSpot (no wall near, not the plan's mass) and the walker landed in a sealed box, seen from inside (every face culled: "see
  through"). Now a landing must be able to walk away: data.js `hqTerrainEscapes(info, x, z, { room, area, seen })` is a bounded
  hqTerrainReach, true once it meets one of the room's door landings or has covered `area` m² (6,000, more than any sealed building),
  false when it runs out (the mall's shell: 3,397 nodes, 0.2 s in node). A room with no door never refuses. A refused pocket's nodes
  are kept for the rest of the search. Measured in the cloud browser: the Mall concourse GO lands at (188.25, 2.75), the service
  walk on the mall's north side (was (188.25, 20.25), inside the shell), 2.2 s on llvmpipe. A survey of every plot of every zone with
  the old rule (scratch, not kept): 68 plots landed in a sealed pocket (Disaster City's church, library, museum, gym, the mall and its
  plaza; Camelot's towers, gate, Great Hall, stables, barracks; the Ski Lodge, the Rental Hut; the Great Pyramid, Menkaure, Khafre;
  Hangar 18; the Haunted House, the Farmhouse, the Barn; Katana's Samurai Quarter; Heaven's cloud paths; Hell's Bowl and Plinth; ...).
  Off: `window.EW_GO_NO_WAYOUT = true`. Proof: /mnt/project-files/fast-travel-way-out/.
- **THE WAY OUT, PASS 2 (2026-11-27, mondo: "camelot castle has the same problem ... in the orchard").** The Orchard plot (P02-02 of
  `site_prebuilt_camelot_kingdom`) has its middle inside the Keep, a solid block (ghost walls on its outline, base 6.7, top 21.45). Pass
  1 refused (-21.75, -21.75) and took (-25.25, -21.75): inside the west wing. The wing's east wall and the Keep's west wall stand 0.3 m
  apart, the start rounded to the lattice node IN that slot, and the walk ran out along it to the court. Three fixes in
  `hqTerrainEscapes`: THE START SQUARE (the nearest of the four nodes round the body that it walks to in a straight line, no wall on the
  way and none within 0.2 m of the node; none = sealed), `o.y` (the body's real feet: one under the ground's top is in the rock), and a
  door landing counts only at its own height (±1.6 m). Now the whole palace block (Keep + wings) reads sealed and the Orchard GO lands on
  the open court north of the Keep. THE ARRIVAL RESCUE: three-renderer.js `_hqWayOutOnArrive(H)` runs when a room is ready; a player stood
  sealed (any way in: the room GO, a spawn, a door) is moved to the nearest door landing with ground (`goSpot(x, z, 8)`), logged
  `[HQ] THE WAY OUT: the arrival ... was sealed`. Every terrain box room's spawn checked at its ground's top: none sealed.

### ONE MAP (2026-11-23, owner project, thread "Make the map one zoomable map")
mondo 11-23: "i hate how zooming in makes the rest of the map disappear, its supposed to be one map with increasing detail as
you zoom in ... If im zooming in on a district then the level of detail that shows building names should all appear at the same time".
- map.js: the ground WORLD sheet (`_zmWorldSvg`) now draws every charted zone's plot grid, district borders, district names, plot
  names and doors itself (`_zmRoomDetail`, at each room's `wx, wy`). The wheel never swaps it for a zone sheet any more
  (`_hqMapZoomSwitch` returns false on the ground world). A zone picked (click, LOCATIONS row, THIS AREA, OPEN THE AREA MAP) =
  `_zmFocusWorld`: the world glides to the zone, its layer (surface / underground) chosen, the card on the right = the zone card
  (`_zmWorldCard` -> `_zmCardHtml`). Zones with no world place (Heaven, Outer Space, the Astral Realm, the Internet, `layer: 'off'`)
  and DOOR HQ keep their own sheets.
- The zoom levels (`_zmDetail`, both sheets): far = zone names; nearer = district names (a room's named districts share ONE size);
  close = plot names, ALL the districts of a room on screen at once, when the longest name among them fits its square at 66 % of
  full size or more, every name at that one size; district names go off then, zone names go off once their districts are named.
  Plot grid + plot clicks from 14 px a plot, doors from 34 px. Names the sheet edge would cut stay off until panned in.
- `_zmSplit`: names wrap to up to 3 lines of ~9 letters (a long word breaks after its dash), so a district's names fit together.
  Districts with no real name (a route's bare key 'R', 'L', 'T') get no label.
- Wheel-out limit = max(6000, 1.6 x the fit) (the world is wider than 6000 units; the old cap zoomed IN on a wheel-out).
- Proof: /mnt/project-files/map-one-zoom/before.jpg + after.jpg.

## THE LOADOUT (2026-11-26, mondo: the party screen as a JRPG loadout)
mondo: "look and function more like a traditional RPG or JRPG character loadout screen ... full screen ... the 3d unit models in
the middle ... change their abilities and held items ... xp to the next level ... health and mana ... little tab row at the top with
portraits of my party ... functional and simple". The pause menu's member sheet (map.js `_hqPauseMemberHtml`) is now FULL SCREEN:
`#hqPause.hq-loadout` (toggled by `_hqPauseRender` when the body holds `.hq-lo`) hides the head + the command column. Layout: the TAB
ROW (a portrait a member, ★ = the lead, ◂ ▸, ROSTER = the old shifts / on call / captives list, ✕), the BAR (name, race, LV, HP, MP,
EXP TO NEXT LV with bars), three columns STATS | THE STAGE | THE KIT, and one DETAIL LINE (the hovered row's numbers + description, or
the last write's result). THE STAGE = the forge's `EWCharViewer` mounted on `.hq-lo-stage` (`_hqLoMount` after each render,
`_hqLoUnmount` when the loadout closes or the menu drops): MANIFESTING ring until dressed + idle playing, never a frozen figure; drag
turns it. THE KIT: ABILITIES one line each (✎ EDIT opens the tier rack in the right column, widened), PASSIVES (the race's own),
HELD ITEMS = the GEAR rows (`C.passives.rows` with `sp.accessory` / `gear*` ids; ✎ CHANGE lists them all with HOLD / REMOVE =
`node:<member>:<id>`), USE AN ITEM = the bag's field items on this member (`itemon:bag:<key>:<member>`). PARTY (the command) opens
the loadout on the lead; the menu's fresh open still shows the roster. Keys: ← → member, Backspace roster, Esc steps back.
CSS: end of styles-base.css "THE LOADOUT". Viewer-local (RULE #2).
- 11-26 pass 2 (mondo: "make that element box bigger/wider. The HP MP and XP bars should be on top of each other ... make sure this
  is added to the ui maker"): HP / MP / EXP TO NEXT LV stack in `.hq-lo-vits` (label | bar | number rows); the element box is
  `size: 'xl'` at the stats column's full width; the windows sit 8 px apart. UI MAKER: surface `loadout` ("Party loadout", hud.js
  UIM_SURFACES, scope `#hqPause.hq-loadout`: panels = tab row / bar / stats / kit / detail line, head = section heads, buttons =
  portrait tabs + kit rows, the stage untouched; a row keeps its category colour on its left edge) + its stand-in
  `UIM_SPECIMENS.loadout` (captured from the real screen, the stage shows the portrait). Refresh the stand-in after a markup change.

## EVERY SCREEN, ALWAYS (2026-11-26, mondo: "I need every part of the ui maker to always have all of that stuff no matter what screen")
Angry at the Party loadout entry (PR #2643) offering only a theme. What changed (hud.js):
- **The Party loadout has pieces**: portrait strip, portraits, each portrait, arrows, ROSTER, close, the name + bars strip, name,
  level, HP / MP / EXP bars (block + each bar), columns, stats column, stat rows, move/range block, type chips, elements box,
  name + slot line, model, abilities column, section titles, every row, description bar (ids `lo*`, scoped `#hqPause.hq-loadout`),
  each with TEXT_PARTS (names, numbers, labels...). So the Layout view has move, size, scale, order, arrange (side by side /
  stacked, line up), stick to a side, panel look (fill, fade, frame, corners, shadow, glow, look-like a theme role), text look per
  text part (colour, font, weight, size, case, spacing, effect, align, hide) and words for all of them.
- **A screen with no piece list gets pieces by itself** (`auto_<surface>`: the whole screen + each `roles.panel/head/well/button/chip`
  selector), so a screen added to UIM_SURFACES later has the full Layout tools the day it lands. Add hand-named pieces when you can.
- **A piece with no TEXT_PARTS finds its own** (`txAutoScan`: each kind of element in it that holds words, kept in `db.txauto`).
- **The Menus view lists the picked screen's pieces**: "Layout, look + text" and one button a piece open the Layout view on that
  screen with that piece picked (`data-dk="arrange"`).
- autoGroup: the open party sheet wins over the HQ strip; any surface not in AUTO_ORDER is still found.
- Proof: `/mnt/project-files/ui-maker-every-screen/` (HP/MP/EXP bars moved left, portraits right, name font + colour + size,
  stats panel fill/frame/corners, kit frame + title colour), on the loadout stand-in.
- **THE BATTLE PANEL, PART BY PART (same day, mondo: "It doesnt have the same customability as the old command panel and quick
  action panel ... you can get rid of those, they are old/not used. Just need to be able to edit the battle panel")**: 22 pieces
  `dk*` (left bay, plates, portrait ring, name, badges, HP/MP bars, AP, tool buttons, each tool, items, middle bay, BACK + path,
  BACK, list, each row, CONFIRM, right bay, tabs, each tab, right buttons, footer, key caps), each with text parts. Their
  selectors start `body:not(#ewdu-a):not(#ewdu-b):not(#ewdu-c) .hrlg-rig.ewd` so a piece (3 more ids from preP) beats the
  panel's own 4-id skin (_ewdCss X). The row pieces carry the one spell-button layout form (btnRowsForm / btnLookForm).
  REMOVED from the piece list: Command menu (`rig`), Horologe hero (`hero`), Command panels (`cmds`), Unit info panel
  (`quick`), Tile info panel + tabs (`tcard`, `ttabs`), Quick action list (`qlist`), Back button (`qback`); the Battle panel's
  Layout switch (One / Classic) is gone and deckSignal always says on (console kill switch `EW_CLASSIC_PANEL` stays).
  Proof: `/mnt/project-files/ui-maker-every-screen/4-6_battle_panel_*.png` (unit card moved right with its own fill / frame /
  corners, command list moved left with rounded cyan rows and its own word colour).
- **EVERY PART ITS OWN BOX + THE CUT + THE PARTY ICONS (same day, mondo: "i want to change how the level has an outline around
  it and i need to be able to change the width of the health bar and mp bar inside the unit that i click's panel ... The party
  icons ... really hard to control the layout ... if i have a parallelogram for the header then the panel of the whole thing
  shows underneath ... crop the panel")**:
  - "Which part" (was Which text) now lists the hand-named parts AND every part found inside the piece (`txAutoScan` runs on every
    piece now and adds elements with words or a visible box: bars, badges, frames, pictures; `db.txauto`). A picked part has
    "Its box": width, height, fill, outline (as game / none / own colour + width), corners, cut to shape, nudge X / Y, size
    (keys `t:<part>:pw ph pbg pedge pedgeW prad pclip pclipS pdx pdy ps`, PART_DEF; `txDef` is the default of any part key).
  - Battle panel parts: Level badge (`.ml-chip`), Type badges, own HP / MP bars, and the new piece `dkfvitals` "Picked unit HP /
    MP bars" (+ hpbar / mpbar parts on `dkfocus`).
  - THE CUT: piece Panel look "Cut to shape" (CLIP_SHAPES: parallelogram both ways, trapezoid both ways, bevel, notch, round,
    hexagon, tab) + "Slant / corner" + "Only the top (px)" (shapes only that band: the slanted title bar case). `clipCss` cuts
    corner triangles out of a big square (evenodd), so a name plate standing on the frame is never cut.
  - Party icons (`dock` piece, ICONS_DEF): Lead size, Others size, How many in a line (wraps into a grid), Space between lines,
    Line up; plus its parts (each ring, lead ring, other rings, each portrait, bars, name + HP plate, name, HP words).
  Proof: `/mnt/project-files/ui-maker-every-screen/7-12_*.png`.

## THE LOADOUT LAYOUT (2026-11-28, the party builder's ABILITIES screen)
mondo 11-28: "make the party builder abilities screen look more like the party menu from the pause menu ... the character is
center and the stats are on the left and the abilities are on the right ... all of the functionality ... good UX ... Needs to
not cover up the middle since that is where the spell preview plays". Then: no key-hint text at the bottom; HP + MP bars
under the name, over the other stats; drag an unequipped spell onto a slot, also when the slots are full, replacing the one
dropped on. Then: "isnt the gear tab obsolete now? ... I think we can fit all of that on this abilities screen". Plan (with
mockups): https://claude.ai/artifact/W8ab29S2ew5w6rg5vkZSCS.
- Tabs: ROSTER · ABILITIES · INFO (GEAR gone; `gearPanel` / `techPanel` stay as the fallback when a unit has no rack).
- `loMode` (party-builder.js) = ABILITIES with a rack. Body `data-lo="1"` grid: party strip / name bar / stats · stage · kit /
  detail line. Nothing is drawn over the stage (the sticky notes are a NOTES fold in the stats column on this tab).
- THE NAME BAR `loNameBar`: name (click = rename, was GEAR's NAME), race · role, types, ✎ LOOK (the creator in the kit's
  place; ◂ ABILITIES / ◂ BACK closes it), SLOTS pips + SP cells with the +/− forecast (a hovered slot during a trade too).
- THE KIT `kitPanel`: 🎲 / ↺ / ✕ tools; the loadout (7 boxes in pick order, two columns, + the finisher box with ⚔ = the
  basic attack); ⚙ on a slot opens its upgrades under that row; the 3 item boxes (click = the ITEMS tab); one tab a family
  (`pbRackCols`: + TRAINING, GEAR, BORROW while Adaptable) + ITEMS; one list.
- THE TRADE: `loSwapVerdict(idx, inId)` / `loSwap(idx, inId)`: drag a list row (or a slot) onto a slot. Empty = equip, a
  slot of the loadout = move, a filled slot = out with its upgrades, in with the new one (the SP check counts the outgoing
  one as gone). A click on a row with no free slot (or no SP while full) ARMS the trade (`swapArm`), then a slot click
  finishes it; Esc cancels. A slot that would fail shows a red ✕ and its reason on hover.
- Stats column: the same `statsPanel` (HP / MP first) + the zodiac wheel (was GEAR's) + NOTES. A hovered passive that is
  not on shows its stat gain on the bars (`sFull` / `sDelta`).
- THE DETAIL LINE `loDetail`: glyph, name, family · SP · MP · RNG · AOE · power, badges, the text, the verb (EQUIP / REMOVE /
  SWAP / NEEDS N SP / SEALED / ✕ CANCEL), ▶ preview.
- Keys: ↑ ↓ rows, ← → or Z / C tabs, TAB list ⇄ loadout (arrows walk the two columns), ENTER equip / remove / finish a
  trade, U upgrades, SPACE preview, BACKSPACE remove, ESC trade → upgrades → back.
- The party strip is ON TOP on every tab (CSS order only; the PbNotes fit measures to the body's foot when the bar is above).
- CSS: styles-base.css "THE LOADOUT LAYOUT" (the end of the file; 720p and narrow fallbacks there). UI Maker: forge pieces
  `flname … fldetail` (hud.js).
- Probe: shots taken with a builder probe at 1280×720, 1512×860, 1920×1080 + WebGPU (headful xvfb): drag-trade + click-trade
  both verified.
- 11-28 mondo: "opening the character creator should still be the same full screen menu it was before". ✎ LOOK now opens the
  creator in GEAR's old layout (body `data-tab="gear"`: the creator column left, the stage, the stats right); `loMode` is off
  while it is open; its ◂ ABILITIES button goes back.

## THE PARTY CYCLE: Q AND E (2026-11-30, mondo: "in story mode q open up a dispatch menu, get rid of that completely. I want q and e to cycle between party members instead")
- Walking in story mode, **Q = the previous party member takes the lead, E = the next** (the lead is the walker, slot 1; the body swaps in place, a short "NAME · LEADS THE PARTY" toast).
- Only the FIRST SHIFT (the 4 who fight) rotates, as a circle (data.js `hqPartyCycle`); DOWN members are skipped while anyone is fit; the second shift never rotates in.
- **E still uses what is in front of you** (person, door, seat, car, getting out of a car): three-renderer.js asks `_hqFindTarget` first, so every `[E]` prompt stays true and E still closes what E opened. E with nothing in front = next member. **ENTER only ever uses.**
- No cycling at a wheel, on the board, on a ladder, seated or swimming; one swap per 250 ms. Q holsters a drawn door gun first (F also holsters; the hints now say F).
- Q no longer opens DISPATCH. The DISPATCH desk in the building (its counter) is untouched.

## THE MAP, THE UNDERGROUND'S OWN SHEET (2026-11-30)
mondo: the underground on the map was "a bunch of randomly placed disconnected zones". THE MAP's UNDERGROUND tab now draws every underground
room at its place in data.js `HQ_UNDER_SHEET.rooms` (map.js `_zmAt`), laid as one connected block, north up; `HQ_UNDER_SHEET.links` = dashed
lines (`.hq-zm-ulink`) for ways that are not a shared wall. No ghost boxes of the other layer on either sheet any more. The plan, the layout
and what a new underground room must add: docs/notes/world-layout.md "THE CONNECTED UNDERGROUND + THE POLAR HOLES". Probe: enter a small
room, `window._hqOpenDirectory()`, click `[data-mapmode=world]` then `[data-zmlayer=under]` (playtest_city.js hides the pause panel after a
view's settle: take the picture from a copy without that line).

## THE HUD RESTS THROUGH A SPELL (2026-12-04, the steady 60 thread, piece 7)
hud.js: the menu code asks its lists of `#reactHudRoot` (`_hudDoc()` / `window._ewHudDoc()`; the whole page while a UI Maker
sheet is on), what changes every frame and moves no menu no longer wakes the measure loop (`HUD_CHURN`, `HUD_STILL_PROPS`),
and the match plate's fit under the bars runs when what it shows changed (`MatchMeta` `fitKey` + a ResizeObserver), not after
every render. As before: `window.EW_HUD_WAKE_ALL = true`. A NEW HUD piece that the menus must dodge has to live inside
`#reactHudRoot`, or be asked by its own id (the combat log is). The whole account: rendering-loading-perf.md "THE PAGE IS
ASKED ONCE + THE FIGHT'S ROOM STANDS".

## THE LOADOUT RACK (mondo 2026-12-05, PR "spell loadout redesign")
mondo on the story party screen's ✎ EDIT abilities panel: "near infinite scroll ... so wordy ... my eyes cant even tell what to
focus on ... make this an actual functional spell/equipment loadout fit for a AAA JRPG". Mock-up v1 approved ("yeah thats better").
map.js `_hqPauseCircuitHtml` is now one window (CSS styles-base.css `.rk*`):
- HEAD one line: SP pips, SP n/m, SLOTS n/m, DEFAULTS / RANDOM / CLEAR (red) / ✓ DONE (green, `!important` so a UI Maker skin keeps it green). No rule notes.
- LEFT = what is ON: numbered slots (click selects for the detail, ✕ takes off), ALWAYS READY (finisher, basic attack), PASSIVES on, EQUIPMENT (held gear).
- RIGHT = tabs: a family each (FAMILY fold) or a tier each (TIER fold, the same `ew_rack_group` the forge uses) + Passives, Gear, Learn,
  Borrow (Adaptable). A family tab lists its unlearned rungs under the known ones (LEARN ▸ / NEXT PICK / why shut). The borrow picker opens in the list.
- DETAIL fixed at the foot: hover a row = its `<template data-rk-tpl>` swaps in (no re-render); off the rows = the selected one (`_hqPause.rkSel`).
  An equipped spell's ⚙ upgrades toggle there. Then one line LEARNED n OF m · NEXT PICK AT LEVEL x.
- A name is never cut: `_hqRkFit` shrinks a name's font until it fits (once a render, no timer).
Every old function kept (equip/unequip, SP, slots, finisher, fold, defaults/random/clear, learn, upgrades, borrow, gear). The Party Builder's
own rack (party-builder.js SpellTierPanel) is unchanged. Probe: playtest_city.js cafeteria with a drive that enlists a Mime and clicks ✎ EDIT.

## THE DOOR STORE, REDESIGNED (mondo 2026-12-05/06)
mondo: the shop's BUY 1 / BUY 5 were tiny, no visual weight, wordy door text, "Story only" needless (the store is story-only);
"keep increasing the number until i can buy all that i can afford"; "pressing - when its on 1 should take me to the max like it
should loop around"; no boxed stats ("just make a normal table"), no BATTLE / FIELD badges. Mock-up v2 approved.
- map.js `_hqPharmacyHtml` (the one shop panel: the Door Store's till `doors` + the vending machines' `potions`): `#hqPanel.hq-panel-shop`
  = a wide black sheet with a white outline; a one-line list (name, IN BAG n, price; the bag's other shelf items under ALSO IN THE BAG);
  a fixed detail box (icon, name, one line, a plain table: hits, seal rounds, range, tune-to, in bag; a red SELL 1 when you own some); a QUANTITY
  picker that LOOPS (− at 1 = MAX, + at MAX = 1; MAX = all you can afford, capped 999; ← → / A D step, ↑ ↓ / W S pick a row, ENTER buys,
  the mouse wheel over the picker steps) and one big green BUY; red ◂ CLOSE with the sale's one-line result beside it. No key list.
- State `_hqShopSel` / `_hqShopQty`; `window._hqShopQtyStep(d|'max')`, `window._hqShopPick(key, step)`; `window._hqOpenCounter(id)` (probes).
- CSS `.ds*` in styles-base.css, every rule prefixed `:root:root:not(#ds-x):not(#ds-x) #hqPage` + !important so the UI Maker skin
  (hud.js pre/preHi) cannot repaint the green BUY / red CLOSE.
- The bag has no per-key cap (HQ_PARTY_RULES.bagStack 0); ITEM_RULES `max` is the battle carry cap, untouched. Door `desc` lines shortened.
- Proof: playtest_city.js doorstore with `ProfileSystem.creditLocalGold` + `_hqOpenCounter("till")`, 1920x1080; pics in
  /mnt/project-files/door-store-redesign/.

## THE SECOND STEP, one short line (mondo 2026-12-24)
mondo, on Horn Toss's bottom bar: "just needs to say 'Choose where to toss Reptilian' ... maximum simplicity with as little as words
as possible". battle.js `_secondStepText` = the ONE place a two-part spell's second step gets its bar line: what this step asks, no spell
name, tile label, "click to confirm" or key hints, unchanged while the aim moves. Covers the tosses, sky throws, Teleport / Basket Toss,
the door pairs, lane doors (facing), Voodoo / Soul Bind / Sacrifice, the 3-tile walls (direction, then place), Tune + the Music
Producer's pickers; combos and the quick-menu area placement say theirs in `_computePlayerPrompt`. The line takes the bar at once
(`_dlgSecondStep`); the pick's own log line only says what was picked. A new two-part spell adds its line there.
The line is `.dlg-step` (battle.js `_promptStepHtml`): 1.8x the bar's text, white with a gold glow, one blink every 1.4 s (`dlgStepGlow`, opacity
only); CSS in styles-hud.css + hud.js `_ewdCss`. mondo asked for the blink; it marks ONLY the second step, so it keeps meaning "do this now".

## THE RED CANCEL (mondo 2026-12-24: "the cancel button is always lit up purple ... A cancel button should be red")
- Cause: aiming on the board, the list is often CANCEL alone, so the menu cursor's default row was CANCEL and wore the picked look for good (ENTER fires only CONFIRM there).
- hud.js HorologeMenu `_isCxl` / `_selLit`: on the aim CANCEL is lit only under the mouse; leaving it with the mouse sends the cursor home to the list's own row (the ✓ pick).
- Look: `_ewdCss` `CX` (both layouts, ids `cancel` + `quickAoeCancel`): BACK's red at rest; brighter red, white frame, yellow words when hovered / under the cursor. The panel's CONFIRM gets a gold ring on hover.

## THE OPEN LOOK: Select Your Team + the scoreboard without boxes (2026-12-24)
mondo 12-24: "I really dont like these big ugly black boxes with barely any text in them ... Similar to the black boxes on
this screen, i also dont like the scoreboard during the battle, for the same reason, its just in a black box with white
outline ... So basically just fix this screen and the scoreboard". A quick fix, not the redesign (that waits for his pick of
the mock-ups in `/mnt/project-files/ui-redesign-20261224/`).
- All the looks are one block at the end of styles-base.css, "THE OPEN LOOK", under two classes on `<html>` that hud.js
  `sbSignal` sets from the UI Maker's store: `ew-open-team` (`tOpen`, on by default; tick box on every Squad desk piece) and
  `ew-open-score` (`sPanel: 'open'`, the new default of Scoreboard > Panel; a Fill or an Edge picked there wins over it).
  Off = the old boxes with every UI Maker move, size and skin, nothing was deleted. The `:not(#ewo)` run is only weight.
- While the team look is on the page places its own title, buttons, team plate and list (UI Maker moves of the Squad desk
  pieces do nothing) and `_sqKeepActsNow` steps aside. Every size is `--u` = one pixel of 1920 x 1080, so any window keeps
  the proportions; words never go under 11 px. Phones (`ew-mobile`) keep their own layout.
- The arrows are drawn with clip-path: in the pixel font `‹` came out as ":".
- "Last used <date>" is hidden in this look (`.is-when`); warnings and "Not saved" still show.
- The weather + zodiac pill beside the scoreboard wore the same box and lost it with the scoreboard.

## THE FACE-OFF (2026-12-25, mondo picked "face-off on loose paper" with the ID cards of mock-up 4, "since we already have pixel art")
Asked: the battle layout "when previewing a spell done on a unit"; the Fire Emblem Engage forecast "communicates the appropriate
information". Mock-ups + source: project files `spell-preview-mockups-20261225/` (6 = the one built).
- **When:** the target lists of an attack / spell / item / finisher / combo, the board aim, and a clicked unit's quick menu (hud.js
  HorologeMenu `_foOn`). The command menu, the Abilities / Items lists and Move keep LOOSE PAPER's panel.
- **What:** `FoCard` = an ID card a side (acting unit bottom left with its AP in the band, the target bottom right: blue = your side,
  red = foe; pixel portrait, statuses on the photo, HP / MP "1120 to 830" with the lost part hatched). `FoMid` = the number (coral
  hurt, green heal, else the row's word), "Also hits" faces for an area, the paper slip (name, type, MP, ENDS TURN, words that step
  down in size and are never cut), red Back + green confirm, the target faces. Quick menu: the actions as two columns of rows, the
  green button does the lit row; "Stats" swaps the target's card for the old stat card; the square's tabs stand over the card.
- **Numbers:** `_foRead` reads the one forecast (ui.js getPendingDamagePreview; an empty square = battle.js forecastSpellPlan).
  **Spells never crit** (battle.js `_spellCritRoll`): crit % is shown on basic attacks and on a spell with its own `critChance` only.
- **Keys:** ← → ↑ ↓ the target, **Q / E the action on the middle card** (mondo 12-25: attack, then every usable ability, round and
  round; the usable items on the item card; the quick menu's rows), `[` `]` the square's tabs / Stats in the quick menu only, Enter, Esc.
- **THE 3D CHARACTERS (12-25, mondo: "make an option for what you originally had in this image", mock-up 2):** pause menu > Settings >
  Display > Battle Preview = ID Cards (default) / 3D Characters (localStorage `ew_faceoffLook`, viewer-local, `_ewSetFoLook`). hud.js
  THE FIGURES (`FoFigure`, `_foFigure`): the unit's cut-out from bake-busts.js instead of the card, name + bars under it, one line
  "Next target, 1 of 2" instead of the faces. A unit with a look of its own (creator) is shot live by the portrait studio
  (three-renderer.js `_ptFigures`, 512 px). `FO_WHOLE` in hud.js mirrors the tool's `full` list (whole bodies stand lower and wider).
- **Camera:** battle.js `_menuFreeArea` frames in the stage between the cards, above the number. A target list opened by a click now
  frames its first row (a potion's ally stood off screen). The area-spell view keeps 7 % of the screen's height over a head (battle.js
  `_castHeadPx`, 90 px at most): a fixed 90 px stood a small window's view twice as far out.
- **Minimap + combat log: top right**, side by side (styles-hud.css `.ew-mmap`, `.ew-clog`; the log's right = `--ew-mm-w`, set by
  three-renderer.js `_mmUpdate`). Their old shipped UI Maker moves are gone. The log hangs from its top now (ui.js `_clogFit` pushes
  it down with a margin); its title bar shows under the mouse or when folded.
- Turn clock: docks on the left card's top. Off: `window.EW_NO_FACEOFF = true`, or UI Maker > Battle panel > Look. Viewer-local.
- **THE SOFT PHOTO + THE FEATHER (12-26, mondo: the demon's wings "are cropped", the lighting "makes all of the imperfections of the
  models more visible ... i just want them to look smoother"):** the first set was shot under the stage's hard key light on top of
  each bake's own glow (whites burnt out, every fold and facet drawn). three-renderer.js `_figSoftly` (`snapshot({ soft: true })` and the
  live `_ptFigures`) lights the photo evenly, near the paint alone: values in `FIG_SOFT` (`window.EW_FIG_SOFT` tries others), bumps
  off, no film curve; white paint lands just under 255. The photo is 1.3x wider than the body's frame (`WIDE`; `PT_FIG_WIDE` for the
  live ones), shot at twice its size, and styles-base.css `.fo-fig` fades its inner and top edge with a mask (not on `.whole` / `.art`).
  New photos live in a NEW folder, `busts2/` (hud.js `FO_BUSTS`): the CDN keeps an old file at a name it has served.
- `bake-busts.js`: every unit photographed from its 3D model, both ways round (`Assets/characters/busts2/<race>_<gender>_<r|l>.webp`),
  read by THE 3D CHARACTERS above: a NEW unit or a changed model needs its picture in the same PR. All 281 units are on R2, see-through (936 px since 12-26); copies + contact
  sheets in project files `unit-3d-pictures-20261226/`. Big or odd bodies = the tool's `FRAMES` (`full` = the whole body); a new unit = `--only <race>`.

## THE PAPER STOCK (2026-12-26, mondo: "make it look better like with actual paper texture ... better than a little svg code generated paperclip")
LOOSE PAPER's layout is unchanged; what it is made of is now pictures (R2 `Assets/ui/paper/lp_*.webp`, about 1.1 MB in all).
- **Paper:** real CC0 scans (ambientCG Paper001 / 002 / 003 / 005) lit through their own normal maps by `bake-paper.py`. In styles-base.css:
  `--lp-paper` = the repeating tile (tabs, chips, small things; it has a colour, so it can only be the LAST background layer),
  `--lp-grain` = the same without the colour (to multiply over a photo's backdrop), `--lp-slip` = a picked row (torn right end), `--lp-note` = a
  strip of words, `--lp-sheet-site / -wide / -tall / -file` = a whole page with its own folds, worn edge, turned corner, mug ring or seal.
  A page is stretched to its box, never repeated. `--lp-age` = the browned inner edge that goes with `--lp-lift` on tile paper.
- **Metal:** the paperclip (map select) and the binder clip (party builder) are Blender renders, `bake-paper-clips.py`, with the sheet as a
  holdout: the wire goes over the top edge and behind. The CSS `top` puts the picture's paper line on the sheet's edge; keep that ratio when resizing.
- **The ID card (`.fo-idc`):** `lp_card` (security lines, barcode) under the words, `lp_plastic` over everything (`::after`: sheen, scratches, clear
  lip, the DOOR seal as a foil disc). The 3D CHARACTERS look has no card and wears neither.
- The team's name sits in `lp_folder` (manila), the map's board print is held by `lp_tape`.
- hud.js `sbSignal` fetches them all once the look is on. A CHANGED picture needs a NEW NAME: the CDN keeps the old file at a name it has served.
- Bake: `python3 -I bake-paper-clips.py <studio.hdr> <dir>` (bpy; Poly Haven studio_small_09), then `python3 -I bake-paper.py <scans> <dir> <DOOR_BlackAndWhite_Logo.png> <out>`.

**THE BUTTONS (12-26, mondo on the battle picture: "these buttons too please").** Every filled green / red button of the paper
screens is a worn coloured card: `--lp-go` (lp_btn_go.webp) and `--lp-back` (lp_btn_back.webp), made by bake-paper.py `button()`,
stretched to the button. Buttons that are off, and the battle's "Move it", are the paper grain on brown. `--lp-green` / `--lp-red` stay
for words, small tags and outlines. A new confirm / back button uses the two pictures, never a flat colour. No stamp look, no tilt.

**A GREYED ROW NEVER LIGHTS UP (12-25, mondo: "seeing the button change color makes it seem like it can still be clicked").** In the
battle menus hover IS selection, so a row that can't be used used to get the picked slip. hud.js `HorologeBlade` + the face-off's `row`
now hold `sel` back from a dead row (every look, not only paper); the bar below still describes it. Keys / wheel / pad leave a thin dashed
mark (`.at`), so their cursor is not lost. Words and badges are colourless at 45 %, the reason ("No MP") stays readable.

## LOOSE PAPER (2026-12-24, mondo picked blend B of six mock-ups; "keep the type badges", "keep the turn clock the way it was")
One look for the battle HUD, Select Your Team, the party builder (+ Saved teams + its small windows) and the map select. Words
stand bare on a soft dark shade; the ONE thing you are on is paper (cream slip, clipped photo, sheet), the go button is a
plain green box with white words, straight (mondo 12-24: no "slanted stamp look for confirm buttons, it looks really cheesy"), Back is a red
slip bottom left. The MAIN MENU keeps its own look (his word). The character creator page and the battle's pause menu joined the same day.
- Where: `styles-base.css`, last block "LOOSE PAPER" (vars `--lp-*` on `html.ew-paper`: TWO FONTS, his pick from a board of pairs:
  titles `--lp-air` = Cinzel, text `--lp-ui` = Fira Sans Condensed; `--lp-type` / `--lp-stamp` point at those two). On/off: `<html class="ew-paper">`, put on by hud.js `sbSignal` from UX_DEF `paper` (UI Maker >
  Battle panel > Look). Off = the old windows with every UI Maker setting, untouched. Desktop only (`:not(.ew-mobile)`), except the battle.
- The six `:not(#ewo)` are weight against the UI Maker's !important sheets. Inside, use nested `&` rules; a blanket font rule goes in
  `:where()` or it beats the exact ones. `--u` = 1 px of a 1920 x 1080 screen, `--pu` = the page's left/right margin.
- Battle: the command list stays standing left of an open submenu (hud.js HorologeMenu `rootEl` / `ewd-rootcol`, full layout only). The
  actor's plate is hidden, so TurnColumn `measure()` ignores a plate with no height, or the turn clock flies off the top.
- Pause menus: the block THE PAUSE MENU dresses the frame, commands and settings of both the battle's (`.pause-overlay`) and the
  building's (`#hqPause`, story); THE BUILDING'S PAUSE MENU block adds its own pages (party five across, bag, officer, quests), THE LOADOUT
  (`#hqPause.hq-loadout`) the member's page + the rack.
- Select Your Team: Random / Edit / New Team in one column on the left, Deploy bottom right. ALWAYS 5v5 (mondo 12-24): no 4v4 / 5v5 switch,
  map.js `SQ_DEPLOY` is a constant 5, a saved team of four has to be edited up to five. It needs `ew-open-team` too. The unit names hang above the plate at the units' spacing (188u for five, 206u for four):
  if map.js TR_SPOTS or the room camera moves, move those. `_sqFitPlate` returns early in this look (it shrank the names).
- Party builder: absolute places over the old grid; the creator (`.pb-body[data-tab="gear"]`) sits in the same frame, its own rules in THE CHARACTER CREATOR block. THE FIT
  (EWFitText) still shrinks what runs out of its box; after a font change it refits on resize.
- A new row / chip / window on these screens needs a look here too, or it shows up as a black box on paper.

- THE PARTY CARDS (12-24, mondo: "i really dont like the swap and relieve button on every unit's card ... 'sheet' should be 'info'"): a card on the
  story pause menu's Party page (map.js `_hqPauseCardQuickHtml`) carries INFO only, plus a heal spell / potion while it can be used right now. SWAP = drag
  a card onto another (an open slot = last in the order; `_hqPpDrag`, it runs the same `swapto`). SWAP + RELIEVE buttons live on the member's own page.

## THE CONTROLLER (2026-12-27, mondo: "can we add controller support, if its not already")
Before: `EWPad` (state.js) knew battle + the battle pause menu only; exploring had no pad input at all and the menus were dead (`titleScreenVisible`
stays true in the main menu and in the HQ; ask `state.gameState === GS.TITLE` instead). Now one router, `_context()`, picks the layer each frame:
rebind, domnav (any menu), dialog, scene, cine, talk, walk, title, menu (the battle's command list), aim, free.
- **Bindings**: `PAD_ACTIONS` in two sets (`group: 'walk'` = exploring, the rest = battle and menus); a button swaps only inside its own set. Settings > CONTROLS
  shows both lists. Positions, not letters: Nintendo pads swap A/B.
- **Exploring** (`_walkFrame`): left stick walks, right stick looks, A = jump, or talk / use when something is in reach (`window._ewPadWalk`, map.js), Y use / get off, X attack, B dash,
  RT attack / door gun A, LT door gun B, LB/RB = the party, D-pad up gun, down skateboard, left camera distance, right door wheel (hold), START pause, VIEW map, L3 run, R3 first
  person. It goes through `ThreeRenderer.hq.touch` (the phone's own path) + the same
  key presses the keyboard makes, so a new walking key needs a row here and nothing else.
- **Menus** (THE MENUS ON A PAD): a ring (`#ewPadRing`) steps to the nearest visible button in the pressed direction; LB/RB = tabs, triggers scroll, B = back, right stick = a free
  pointer (`#ewPadPtr`) for what the ring can't name (maps, sliders). A screen opens on `[data-pad-first]`, else its current command, else its picked row (`.sel`), never on its CONFIRM.
- **Battle**: the command list takes one step a press (`_navDir`: 360 ms, then 105 ms); B at the bare list does nothing (it used to end the turn); Y twice ends it.
- **Words**: `EWPad.words(text)` turns the battle prompt's, the mode line's and the pause footers' key names into the pad's own; `ew-input-device` redraws the walking prompt. New text naming a key goes through it.
- **The button pictures** (12-27, mondo: "the original colors ... for a playstation controller, it has green triangle, blue x"): `EWPad.icon(action | button number | 'LS' 'RS' '✚' '◀▶')`
  returns an inline `<svg class="ew-pi">`; every prompt uses it (React: `PadBtn`). Art = Kenney's Input Prompts (CC0, the copy on opengameart.org/content/input-prompts), in state.js
  `PAD_ART`; that copy has no PlayStation, so its symbols and L1-R2 are ours (`PAD_PS`). The set follows the pad's maker (`_look()`); Settings > Controls "Button Icons" overrides it,
  for a PlayStation pad that reaches the PC as an Xbox one. `words(t, true)` = plain letters for a line that is not HTML.
- Not covered: the cinematic camera, the editor, the dev screens.
- Probe: `node playtest_pad.js menu|walk|panels|battle`, `FO=1 … battle` = the face-off, the pointer, the tools (needs `npm start`; a simulated Xbox pad, pictures in `shots/pad/`).

### THE CONTROLLER FIRST (2026-12-28, mondo: "still shows q and e and my mouse pointer even though i have a controller connected, everything needs to be made for controler when conrtoller is plugged in")
- **Plugged in = the pad.** `EWInput.device` (whose buttons are named) stays `'pad'` while a pad is connected; a stray key or mouse nudge no longer flips it. `EWInput.lead` = what
  was touched last (the ring and the pointer follow it). Settings > Controls "Controller Prompts: LAST USED" brings the old flip back (`opts.prompts`).
- **The mouse pointer** hides (`html.ew-nocur`) while a pad is plugged in; 12 px of real mouse movement shows it, 2.5 s of rest hides it. The browser's own at-rest hover events are swallowed meanwhile.
- **THE SWEEP**: one strict word table (`_say`, state.js) turns key and mouse words into pad buttons in ANY text the page writes (a MutationObserver, only what was added). New copy: write it for the
  keyboard as always; if its wording is new, add a row to the table (a key counts only in its company, so "ENTER THE BAY" stays). Text a script draws itself (canvas, 3D signs) calls
  `EWPad.say(text, true)`. `data-pad-raw` = leave alone; `.kbm-only` / `.pad-only` = two wordings. A React key cap uses `FoKey` (hud.js) / `PbKey` (party-builder.js).
- **Reached now:** typing (`#ewPadKeys`: A on a text box; Y space, X delete, START done, B closes), dialogs with several buttons (`_modalRoot`), BUILD + the turn order + the log (D-pad left at the
  command list), skip screens (A / B / START), the replay player (A pause, B exit, LB / RB speed). In the face-off LB / RB switch the action, D-pad left / right the target.

## THE SFX MUTE (2026-12-29, performance plan job 08)
At SFX 0 % some sounds still played: a cue that names its own level (`playSfx(key, { volume })`: the AP tick, Fireball, the burn, many spell cues) skipped the slider and the mixer. audio.js `_sfxCueVolume(key, opts)` is the one
level rule now: the cue's own level, times the mixer's change to that cue, times the slider. The level is read again once a file has loaded, and `applySfxVolumeMix()` (the slider's input) moves sounds already playing, so a mute is silent at once.
At 100 % nothing is louder or quieter than before. Kill switch: `window.EW_OLD_SFX_LEVEL = true`.
