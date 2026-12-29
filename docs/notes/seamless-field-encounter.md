# Notes: seamless-field-encounter

Moved verbatim from CLAUDE.md on 2026-09-24 (sections in original order). Encounter, Phase 9 field stages, Seamless Field deliveries 1-10.
Append new notes for this system at the end of this file.

## THE ENCOUNTER — PLAYER-INITIATED (HQ plan 9.4 stage 1) — 2026-09-15 rev 16 / rev 17 THE CLICK, local delivery
**REPLACED 2026-11-17 (NPC encounters step 3, THE STRIKE LADDER): a strike no longer starts the fight at once for an NPC with a temper. It walks the NPC's ladder (run, Talk, fight; three strikes at most); only the last rung launches. A race with no temper still fights on the first strike. Notes: `docs/notes/npc-system.md` "THE STRIKE LADDER".**
**REPLACED 2026-11-18 (NPC encounters step 4, mondo's answers of 11-17): "never random" no longer holds.** NPCs start fights on their own
now: Brutes at sight, a Territorial after its warning, muggers by a flat chance per game day; never in DOOR HQ, a cutscene, a quest scene or
from an online seat. Notes: `npc-system.md` "NPC-STARTED FIGHTS". The paragraph below is history.

**Never random (the user's rule).** In a WILD room (data.js
`hqEncounterRoomOk(roomId)` = `hqRoomSite` non-null — a site's board room
or a complex part; the facility is safe by construction) the officer
**LEFT-CLICKS with the door gun HOLSTERED** (rev 17, the user's
correction: "when you are not wielding the gun, clicking should do the
attack; press F and wield the gun, then clicking places a door" — the
1 · 2 · 3 · 4 keys are GONE, there is one gesture, the walker's
basic-attack clip: the def's `basicAttackKind` → `_attackChainFor`) —
three-renderer.js `_hqStrikeClick()` plays the one-shot on the walker's
rig (`pl.strike`, LoopOnce; the walker squares up on the camera's aim)
and takes `_hqEncounterAim()` = the nearest `hqEncounterCharOk` character
(a native / roster draw; never the cast, an agent, the online shift, the
clone) within `reach` 3.4 m, in the 55° aim `cone`, with `_hqLosClear`
line of sight (blockers except people, rock / raised cells, doorway
walls); `opts.onStrike` fires at once (the toast), `opts.onEncounter` on
the clip's STRIKE FRAME (`_slotStrikeMs`, else 380 ms) — guarded by `_hq
=== H` so a room change under the swing never lands. THE CLICK RULE in
`H.onMouseDown`: the door gun DRAWN reads the click first (LEFT places,
RIGHT holsters — never an attack); holstered, a LEFT click with the
pointer LOCKED strikes at once, the first (unlocked) click only grabs the
pointer, and with the lock refused a left click that did not drag strikes
on mouseup (`H.drag.strike`). `HQ_ENCOUNTER_RULES` = `{ reach, cone, dy,
cooldownMs, trigger: 'click', gesture: 'attack', labels }` — no `gun`, no
`keys`; `hqEncounterGesture('click')` → `'attack'`. API: `hq.strike()`,
`hq.encounterAim()`. map.js `_hqEncounterFire(ev)` →
data.js **`hqEncounterLaunch(roomId, ch, cfgRaw, { gesture })`** (pure:
the site, `delta: true`, the STICKY CONFIG `hqEncounterConfig` off
localStorage `ew_hq_encounter_cfg` — written by `_msConfirm` for every
crossing filed from the building, Clash / Gauntlet fall back to Arena ·
4 — the roster = the native's race first + `hqMissionPool`, `doorId:
'crossing'`) → `_hqEncounterStart`: THE LAST ROSTER (`_hqLastParty`)
rides `window._hqEncounterParty` into **`_msConfirm`**, which runs every
config rule as today and then seats it (`_hqApplyLastParty`), randomises
the CPU, `applyPartyBuild(false)` + `startMatch()` — NO party builder;
no roster on file → `_hqLaunchMission(...)` (the terminal, once).
`window._hqEncounterRun = { site, room, race, label, gesture, date, eye,
noIntro: true }`: battle.js `_introCineEligible` + the leaf warm-up skip
the intro PER LAUNCH (never `EW_DISABLE_INTRO_CINE`); the commit (before
the Code Red block) consumes it win or lose → `hqEncounterRecord(p, ev)`
→ `door.hq.encounters = { count, wins, losses, last }` (`hqEncounterLog`
reads; the OFFICER sheet's ENCOUNTERS row) and `window._hqEncounterResult`
→ `_hqReturnOrMenu`: a LOSS re-enters at `medical` (the ward, Part C row
30), a win at the console; a toast either way. The prompt reads `[CLICK]
ATTACK · ENGAGE` while holstered + aimed. Off: localStorage
`ew_hq_encounter = 'off'` / `window.EW_HQ_NO_ENCOUNTER`. VS-CPU only
(RULE #2 — `isOnlineMatch` refuses). `npm test` runs
`hq-encounter.test.js`. NOT BUILT: the walker's eye as the first battle
frame (the event carries it; three-camera.js has no initial-pose API),
the `spawnSide` mirror, the dissolve, a cleared-room rule. UNSEEN LIVE
(RULE #1c): the one-shot on the Player cast rig, the strike timing, the
builder-less first frame, the ward landing.

## THE ENCOUNTER stage 2 — THE EYE, THE CLEARED ROOM, THE GUARDED ENVELOPE (HQ plan 9.4) — 2026-09-15 rev 24, local delivery
**THE EYE (seam 2)**: three-camera.js **`ThreeCamera.seedPose(seed, easeS)`**
(+ `seedState()`) is the ONE initial-pose entry point: `seed = { tx, tz, up,
dx, dy, dz, look }` in TILES (`up` above the ground under the eye's column,
read through `_groundYWorld`); the next `sync()` — both branches — starts the
smoothed state THERE, renders that frame as the seed, then damps home with
time constant easeS / 3; `snapImmediate()` is IGNORED while the seed eases
(a match start snaps the camera; the seed survives it). The renderer's
`onEncounter` payload carries `eye` (`_hqEncounterEye`: the HQ camera's
position + gaze in room metres, the ground under it) and `board`
(`_hqEncounterBoard`: `{ N, C, half }`, null in a cave / a complex part);
data.js **`hqEncounterEye(ev)`** (pure) → the seed; map.js files it on
`window._hqEncounterRun.eye` (`walker` = the raw pose); battle.js
`showVSSplash` seeds it and returns — an encounter has NO VS card and no
cinematic. **THE CLEARED ROOM**: `hqEncounterRecord` writes a WIN to
`door.hq.cleared[roomId] = { date, ids }` (the native's spawn id rides the
run marker as `id` → the commit); **`hqEncounterCleared(profile, roomId,
now)`** = today's clearing or null; `_hqSpawnPopulation` leaves those ids out
(`hq-native-<spot>` / `hq-npc-<draw>`) until tomorrow. **THE GUARDED
ENVELOPE**: **`hqRoomGuarded(roomId)`** = a wild room with a race-hinted
`npcSpots` row → `hqBuildFinds` marks its pay row `guard: true`;
`hqFindsInRoom` hides a guarded row until the room is cleared today (51
rooms; one line to strike). **THE WARD**: `hqMedicalRecord` → CONDITION
`RECOVERING` (+ `exited`) the day you were exited from a wild room; leave
outranks it. **NOT BUILT, with the reason**: the `spawnSide` mirror — the
spawn zones (map.js `state.spawnZones[1]` = P1's ROW) and the Arena's
`spawn1` / `spawn2` nexus points are keyed by seat + row, never by `SPAWNS`;
a lane swap seats P1 on P2's spawn nexus. Never swap `SPAWNS` alone. Seam
(3) the dissolve is open. `npm test` runs hq-encounter.test.js (17).
Unseen live (RULE #1c): the eased move from the boom to the frame, the
emptier walkway, the envelope after a win.

## PHASE 9 DELIVERY 1 — THE LEDGER + the open edge + the Works' kit doors (2026-09-16, local delivery)
PHASE9_QUALITY_PLAN §9's Delivery 1, plus two rules of the user's. **B1 THE
STABLE TAPE ID**: data.js `DOOR_TAPES[i].id` is `<sheetKey>#<slot>`
(`prebuilt_revenge#0`) — the claim a profile files (`taken['tape:<id>']`,
`tapes[]`); `num` ('T077') / `no` are the DISPLAY number, recomputed per
build (map.js `_hqTapesHtml` prints `num`, files `id` in `data-tape`).
`hqTapeById` accepts either; `hqTapeLegacyId` / `hqFindLegacyId` read a
positional claim as the tape at that position today (`hqFindsRecord`
migrates on every read). Adding a site never renumbers a collection.
**B2 THE LEDGER**: the claims live in TWO places and `hqFindsRecord` is
their UNION — `door.hq.finds` (the building's local record + the pay tally)
and **`progress.hq.finds.taken`** (the SYNCED blob: `mergeProgressBlobs`
carries `hq.finds.taken` — `true` beats a date, two dates keep the later,
`FIND_RE` + `ACH_MERGE_CAPS.finds`; profile.js `profileLoadProgress` folds
the local record in on every read). `hqCollectFind(profile, id, now,
{ serverPays })` writes both; with `serverPays` (map.js `_hqTakeFind` passes
`PS.hasServerAccount()`) the local wallet is NOT credited — the take
schedules the debounced push (`PS.scheduleProgressSync`, exported now) and
server.js `/api/progress/sync` pays every newly-merged `pay:` claim once
through data.js **`hqFindsSyncPay(before, after)`** (`ACH.findsPay`; on the
FIRST sync too — a local credit never reached the server). A profile with no
v2 blob never gets one invented (`hqFindsSyncedTaken`). **Hardening**: the
encounter marker carries `armed: true`; battle.js `startMatch` spends it on
its own launch and DROPS a stale one on any later match. **B3 copy**: map.js
`_hqEncounterBoardCopy(board)` — THE ROOM IS THE BOARD on a board room, THE
SITE IS THE BOARD from a complex part / a cave. **THE OPEN EDGE** (the rule
above): no outdoor battle room wears facility walls. **THE WORKS WEAR THE
KIT** (the user: "the doors in the works need to be the GLB doors, not
procedurally generated ones — visual consistency"): three-renderer.js
`_hqWorksLeaf(U, w, h, i, knobSide)` = a catalogue leaf from
`_HQ_WORKS_LEAVES` (16 plain leaves, never a rank leaf) cloned through
`_miscModelInstance` + `_hqPropMatPick`, fitted to w × h on its bottom edge
facing +Z, the `_hqMiniDoor` panel a hidden STAND-IN once the file lands —
the belt, the arm's gripper, the pallet, the furnace, the vine, the shelf
all take it (hq-stage2.test.js insists no proc builds a panel of its own).
Still open from §8: D1 (return to the swing spot), D2 (the native's
identity), the dissolve, D3–D9. `npm test` 1439 / 0 / 4 skipped. UNSEEN
LIVE (RULE #1c): the open Stadium / Camelot / city rooms without their
walls (the link doors and the wardrobe stand alone on the north line), the
kit leaves at 0.2 m on the vine, the ledger's toast wording.

## PHASE 9 QUALITY REVIEW — the brief reconciled (2026-09-16, docs only)
`PHASE9_QUALITY_PLAN.md` is the ACTIVE Phase 9 specification (§1: one answer per
behaviour — read it before the plan's Phase 9 section, whose superseded bullets are marked
in place) plus the findings and the plan. Before the finds go live, ship §8 items 1–2:
**tape ids are POSITIONAL** (data.js `DOOR_TAPES` numbers T001… by `siteRooms.built` +
`HQ_TAPE_SHEET` order; claims are `tape:Tnnn` — give every sheet row a stable key and make
`Tnnn` display-only) and **hazard pay is a local credit the server wallet overwrites**
(`hqCollectFind` → `profile.account.gold`; `serverSyncProgress` → `_syncEconomyToLocal`
replaces it; `door.hq.*` is not in the synced progress blob — put a monotonic `hq.finds.taken`
map in the blob and let `/api/progress/sync` pay each new `pay:` claim once). From a complex
part or a cave the encounter fights the SITE'S Δ with no eye seed — the toast must not say
THE ROOM IS THE BOARD there. THE FIELD (§11: the room's own lattice as the 8×8 window,
in/out cells, heights clamped so walker-reachable ⇒ unit-reachable, units snapped to cell
centres at the strike frame, explicit spawn cells per seat, the battle built at the room's
transform behind a 0.6 s dissolve) and THE LOOK (§10: one material path, one light rig, THE
WORLD in the open room, the room's furniture in the battle) are staged there; the user's
decisions are §14. `npm test` at HEAD: 1438 / 0 / 4 skipped.

## PHASE 9 DELIVERY 2 — THE ENCOUNTER'S TRUTH (D1 · D2 · the dissolve) (2026-09-16, local delivery)
PHASE9_QUALITY_PLAN §8 items 3 + 7. **D1 THE SWING SPOT**: the run marker's
`walker` (feet + camera yaw at the strike) rides home on `_hqEncounterResult`
(battle.js commit); data.js `hqEncounterReturnSpot(result)` → `{ x, z, y, face°,
swing }`; map.js `_hqReturnOrMenu` lands a WIN there when the strike's room is
the return room (a loss = the ward, another room = the console); three-renderer.js
`_hqGoTo` accepts the FREE-SPOT form (any object with numeric x / z: the
walkable surface at the recorded level, the recorded heading, `faceAway`
ignored) before its door scan — use it for any "stand exactly here" landing.
**D2 THE LEAD**: `hqEncounterLaunch(...).encounter.name` = the room's label for
the native; `hqEncounterLead(enc)` validates race / gender / name; state.js
`optimizeRandomizeParty(2)` pins P2's SEAT 1 to it off `_hqPreselect.encounter`
(`randomizeIdentity(false, race)`, the gender, `sanitizeUnitName`) — the enemy
lead IS the character you hit. **THE DISSOLVE (seam 3)** = a 2D CROSSFADE, not
the material dissolve: `_hqLeave({ dissolve: true })` → `_hqDissolveStart` renders
the room once more and copies it over the canvas IN THE SAME TASK (the drawing
buffer is not preserved across tasks), disposes the room, holds 150 ms, fades
600 ms (`HQ_DISSOLVE_MS`); THE EYE seeds the battle from the same viewpoint.
Only `_hqEncounterStart` asks for it (map.js `window._hqLeave(opts)` passes it
through; a screen / menu exit still cuts). Off: `EW_HQ_NO_DISSOLVE`, reduced
motion. Any test that anchors on `window._hqLeave = function (opts)` reads the
new signature. `npm test` 1444 / 0 / 4 skipped. Unseen live (RULE #1c): the
crossfade's feel, the swing landing on a tier, the lead's nameplate. Next in
§8: items 5–6 (Delivery 3 — THE GUN READS: the ghost's refusal reason, the A/B
shape cue, the hatch-loop cap + the F-hold escape).

## PHASE 9 DELIVERY 4 — THE MAP REMEMBERS (D6 · D7 · D8 · D9 + THE LIP) (2026-09-16, local delivery)
PHASE9_QUALITY_PLAN §8 items 8 + 9. **D6 DISCOVERED ROUTES**: a world-graph link
is CHARTED when the officer walks one of its doors — map.js `_hqRecordVisit` on a
`link_<id>` door → data.js **`hqLinkSee(profile, id)`** (the ONE write; both
records: `door.hq.links.seen[id] = 'YYYY-MM-DD'` + the SYNCED blob
`progress.hq.links.seen` — `mergeProgressBlobs` carries it, EARLIER day wins,
`ACH_MERGE_CAPS.links` 512; profile.js folds the local record in on every read
like the finds; **ship data.js to Render too**), the caller saves once, a first
sighting toasts ROUTE CHARTED. Reads: `hqLinksSeenRecord` (the union),
`hqLinkSeen`, `hqWorldCharted(profile)`, and **`hqWorldRoutes(curRoom, { profile
})`** marks every leg `seen` / station `known` (`hqWorldApplyKnown`: here, a
FACILITY room, or a charted leg touches it) — no `opts` = no marks. THE WORLD
tab (map.js `_hqWorldHtml`) draws an unseen leg DOTTED (`.hq-world-unseen`), an
unknown stop as a hollow `?` + an UNCHARTED row; **GO stays on every stop** (the
user's rule, C row G). **D7**: `room.quiet = true` (the attic, the airlock) =
a tape and NO envelope (`hqBuildFinds`); the Spaceship's reveal is
`sun_viewport` (three-renderer.js proc + ticker) on the bridge's bow wall.
**D8 THE LEARNING SEQUENCE**: data.js `HQ_GUN_LESSONS` / `hqGunLessons()` (six
rows, `draft: true`, A15), catalogue `lesson_plaque` (wall) / `lesson_sign`
(a post) → proc `lesson_plaque(U, p)` — **`_hqProcProp(name, p)` hands a proc
its own placement row now** (a builder ignoring the 2nd arg is unaffected);
the six rows sit in training · the haunted hall · the foyer · upsidedown · the
stairwell · the Singularity's flavour (`lesson: '<id>'`); the hall's tape is
PINNED on the landing (`findSpots`, `y: 2.9`). **THE LIP (item 9)**:
`hqFindHardReach(row)` (data.js) proves every `hard` board find has a shot
from a walkway point — it FAILED on the gun as it stood (a 3.5 m top is
invisible from a 1.6 m eye; a wall exit lands at the base), so
`HQ_PORTAL_RULES.ledgeSnapM` (0.9) + three-renderer.js `_hqPortalLedgeSnap`:
a WALL hit on a raised board cell's side within 0.9 m of its top = a FLOOR
door ON the top, 0.55 m in (never in a cave; the ghost says THE LIP · ON TOP).
**D9**: `node check-find-spots.js --suggest` audits every find (spot · relax ·
distance · lesson · the case for a pin); the ~20 pins are the user's (§14 E).
`npm test` runs `hq-map-remembers.test.js`. NOT built: D5's blob keys, D7
variant beats for the Dutchman / Strip / Downtown, D3d. Unseen live (RULE
#1c): the dotted map, the plates, the post, the sun's pass, the snap's feel.

## PHASE 9 DELIVERY 5 — THE SYNCED BUILDING + THE THREE REVEALS (D5 · D7) (2026-09-16, local delivery)
PHASE9_QUALITY_PLAN §6 D5 + the rest of D7. **D5**: `hq.cleared` / `hq.encounters` /
`hq.skate` ride the progress blob beside the finds and the links (data.js
`mergeProgressBlobs`, MONOTONIC: the later day + the ids' union; per-field max +
the later `last`; the best line by score; `ACH_MERGE_CAPS.cleared` 256 ×
`clearedIds` 32). RULE: every READ is the UNION of `door.hq.*` and
`progress.hq.*` (`hqEncounterLog` / `hqEncounterCleared` / `hqSkateRecord` —
never read `door.hq.encounters` or `.cleared` or `.skate` directly again),
every WRITE continues from the union and lands in BOTH (`hqEncounterRecord` /
`hqSkateBank` → `hqSyncedHq(profile, true)`, which never invents a v2 blob);
profile.js `profileLoadProgress` folds the local record in through
`hqDoorSyncFold(prog.hq, p.door)`. `portal` and `punch` stay local. **Ship
data.js to Render as well as R2** (the server merges off it). **D7**: the last
three complexes' reveals are VARIANTS on the parts (never new rooms; rolled on
a fresh arrival like Room 86, the way in re-plated): `site_prebuilt_revenge_
gundeck.variants.battle_stations` (night / p 0.25), `site_prebuilt_strip_
casino.variants.dead_hour` (3–6) + `.jackpot` (p 0.2), `site_prebuilt_downtown_
subway.variants.rush_hour` (7–10) + `.last_train` (0–5). A variant on a part
keeps the identity the room's test pins (the casino: no clock, no window, one
door, eight machines; the platform: nobody on the track; the gun deck: the
guns where they stand) — hq-synced-building.test.js runs every beat through
the urban / Dutchman prop rules (landings, the spawn, the lights ≤ 10). Dev:
`?hqvariant=jackpot`. Lines are Claude's DRAFT (A15). `npm test` runs
`hq-synced-building.test.js`. Unseen live (RULE #1c): all five beats.

## PHASE 9 DELIVERY 6 — THE FIELD, STAGE A (the seamless encounter) (2026-09-16, local delivery)
PHASE9_QUALITY_PLAN §11.3 stage A, the user's rules: no VS screen, one click
back to where you were walking, TDM (Arena with a Cube / Code Red), a loss
wakes you in your office or the ward, "forget spawn zones — slid to the
nearest square tile, right up close to each other". **THE LATCH**: battle.js
`_encMatch` (module-local, never on `state`) is the run for THIS match, set in
`startMatch` from the armed marker; `_encRun()` is the ONE read for the intro
gate, the leaf warm-up, the VS card, the eye and the commit — nothing that
touches `window._hqEncounterRun` after the launch can bring the card back;
`window._ewEncounterField()` publishes its field; a rematch / a plain match
clears it. **THE FIELD RECORD** (data.js, after `hqEncounterEye`):
`hqEncounterField(ev)` = the board (or null), both feet, the walker → native
HEADING, the raw eye, and on a board the two CELLS (clamped in from the
walkway, never shared) + `snap` (their centres, room metres);
**`hqEncounterSeats(field, { W, H, n1, n2, free })`** = the START of both
parties: P1 seat 1 the walker's cell, P2 seat 1 the native's (no board → the
map's centre, P2 one cell east), each nudged to the nearest FREE cell, the
rest of each party on its own side nearest its lead; `free` is the caller's
walkability. map.js `autoGenerateSpawnZones` → **`_encounterPlaceSeats()`**
(a free cell = `_respawnTileSafe` + a walkable surface + nothing landing-
blocked) seats the units and the row relocation SKIPS them — the zones and
SPAWNS stand as before, so a TDM respawn still comes home to the team's row
and Arena's spawn nexuses are untouched. **THE SLIDE**: map.js
`_hqEncounterFire` → `ThreeRenderer.hq.encounterSnap({ walker, target,
targetId }, HQ_ENCOUNTER_RULES.snapMs, cb)` — three-renderer.js `H.snap` owns
the walker's frame (`_hqTickSnap`, smoothstep, no input, both bodies squared
up, the native's group moved) and the launch fires from its callback with the
eye re-read (`hq.encounterEye()`); a room with no board starts at once.
**THE EYE WITHOUT A BOARD**: `hqEncounterEyeFromSeats(field, seats)` (routed
through `hqEncounterEye(field, seats)`) hangs the camera's offset, rotated by
the heading, on P1's lead at `tileM` per tile — battle.js seeds it from
`field.seats` once the zone builder placed them. **THE MODE**:
`hqEncounterConfig(raw, ctx)` = `gm` TDM, `gmCodeRed` Arena when the site is
today's uncleared Code Red (map.js reads `hqCodeRed` and the encounter IS the
response — `L.codeRedRun` → `window._hqCodeRedRun`, `codeRed` on the
preselect); only the sticky TEAM SIZE is kept, rounds are the mode's own.
**NO ROSTER ON FILE** = a stand-in squad (`party.fallback` →
`_hqApplyLastParty` pads, `_msConfirm` randomises identities + loadouts),
never the terminal. **THE WAY OUT**: battle.js `_encounterResultButtons()`
replaces the result bar with ONE button (▸ BACK TO THE ROOM / ▸ WAKE UP →
`backToMainMenu` → `_hqReturnOrMenu`); `showResultOverlay` restores the
standard bar first when the last match left the encounter's. **WHERE YOU
WAKE**: `hqEncounterWakeRoom(profile)` = the ward on an odd loss count, your
office (Room 101) on an even one (the commit already counted this exit);
`_hqReturnOrMenu` lands there (`encRes.wake`), the toast says which. NOT
BUILT (stage A's rest): the battle at the room's transform with the room's
furniture as the setting (§10 stage 4), explicit spawn zones per seat for
respawns, the rasteriser (stages B–D — a cave / a complex part still fights
the site's Δ from its centre). `npm test` runs hq-encounter.test.js (30).
UNSEEN LIVE (RULE #1c): the slide's feel under the strike clip, the eased
first frame off the seats, the stand-in squad's identities, the one-button
card over the podium.

## PHASE 9 DELIVERY 7 — THE FIELD, STAGE A rev 2 (the seats are the zones, the board untouched) (2026-09-16, local delivery)
Delivery 6 seated the parties on their cells but the zone builder still ran its
ROW pass first — the site board's two edge rows were FLATTENED and their egress
rows rewritten for a fight the walker had just crossed, a TDM respawn came home
to an edge row and a Code Red Arena fight put spawn nexuses there. Now map.js
`autoGenerateSpawnZones` takes THE FIELD branch right after the custom-map one
(`_encounterPlaceSeats()` → `{ zones, index, seats }`): the seats ARE the zones
— data.js **`hqEncounterZones(seats)`** = `{ 1: [cells], 2: [cells], field: true }`,
EXPLICIT PER SEAT (`_spawnIndex` = the seat, `SPAWNS` = the seats) — and the
builder RETURNS: no row, no flatten, no egress rewrite, no `_initArenaSpawnNexuses`.
**`isFieldSpawnZones()`** (map.js, on `window`) is the ONE read every zone PERK
gates on: `getSpawnZoneOwnerAt` → 0 (the end-of-round regen / scorch skips; the
nexus branch is untouched), the Arena spawn nexuses stand down, three-renderer.js
skips the spawn wash / the sanctuary curtain / the minimap tint on a `field`
record. The respawn readers (`getRespawnZoneFor` → `section: 'home'`, recall,
Gauntlet reinforcements) keep the tiles — a respawn comes home to the seat you
started on. **`hqFieldTransform(board)`** (data.js, on `window`) is THE ONE
room-metre ↔ tile rule (`toTile` / `toRoom` / `cellOf` / `centre` / `inside`);
`hqEncounterField` and `hqEncounterEye` read it — never write `(x + half) / C`
again. Nothing relayed (an encounter is VS-CPU; `field` is a plain boolean on a
synced object). `npm test` runs hq-encounter.test.js (33). UNSEEN LIVE (RULE
#1c): a respawn landing on a mid-board seat beside the enemy, the Code Red
fight with only the centre nexus. Still open in stage A: §10 stage 4 (the room's
furniture as the battle's setting), §14 B (the party's arrival).

## PHASE 9 DELIVERY 8 — THE FIELD, STAGE B (the rasteriser on the cave) (2026-09-16, local delivery)
PHASE9_QUALITY_PLAN §11.3 B: "anywhere you stand becomes the 8×8" — a CAVE
chamber (no Δ under the walker; it fought Hollow Earth's board from the centre)
now fights ITS OWN WINDOW. data.js, the block after `hqEncounterWakeRoom`:
**`HQ_FIELD_RULES`** (size 8, base = MF_DELTA_BASE_H, rockMin 3 / rockPad 2,
fluidMin −1, prefix `field:`), **`hqFieldRoomOk`** (stage B = a wild room with
a `cave` grid), **`hqFieldRaster(roomId, ox, oz)`** (the 8 × 8 of the cave grid
at origin (ox, oz) — off the grid / `#` = ROCK at max(rockMin, the tallest IN
cell + rockPad), every cell's `tile` = its height in BATTLE LEVELS: a plain
cell round(top / C), a ramp its middle, a fluid floor(sheet / C) ≥ −1; a
hazard the walker never enters is OUT but drawn as the liquid), **`hqFieldReach`**
(the walker's own step rule inside the window), **`hqFieldWindow(roomId,
walkerPt, targetPt)`** (THE WINDOW'S CHOICE: every origin holding both feet,
scored by the walker's reach inside it, then the nearest centre to the feet's
midpoint → `{ id, board: { N, C, x0, z0, cave: true }, cells, raster }`),
**`hqFieldBuild`** (the map entry through the forge's `_mfNew`: the shared
bed, the site Δ's tints, deep water / a bridge flooding the layer under them,
spawns = `hqEncounterSeats` over the IN cells — explicit per seat, rule §7),
**`hqFieldRegister`** (PREBUILT_MAPS + MAP_LAYOUT_PRESETS under
`field:<roomId>:<ox>,<oz>`, the site Δ's env → the cavern world + `near`).
THE GUARANTEE (rule §4) holds by construction — round() of half-levels never
splits a walker's step — and hq-field.test.js proves it on every window of
every chamber (2910 windows). `hqFieldTransform` takes an explicit ORIGIN
(`x0` / `z0`; a site board stays centred) so THE SLIDE / THE SEATS / THE EYE
read a cave like a board; **`hqSiteId` reads a `field:` id as its room's
site** (the CPU pool, the Code Red response, the checklist, the stamp).
map.js: `_hqEncounterFire` chooses the window in a cave and hands its frame
to the event as `board`; `_hqEncounterStart` → **`_hqFieldRegister`** (the
GAME_MODES row + an MS_MAP_LIST row wearing `field: true` — match-select.js's
card filter drops it) and launches the field id; the toast says THE CAVE IS
THE BOARD. **Two bugs the probe measured and fixed**: (1) THE SLIDE's
callback leaves the building INSIDE the walker's tick — `_hqFrame` now
returns when `_hq !== H` after the walker / the crossing tick (the frame
ticked a disposed room's `chars`); (2) D2's seat-1 pin NEVER FIRED —
`_msConfirm` nulls `_hqPreselect` long before `optimizeRandomizeParty(2)`;
the lead rides **`window._hqEncounterLead`** across the null and is spent
after the draw (state.js reads the marker first). **THE PROBE**:
`node playtest_field_offline.js [roomId]` (repo tooling — the offline HQ
harness + a strike; needs the server + `npm i --no-save playwright
three@0.128.0 react@18 react-dom@18 three.meshline`) prints the mode, the
zones, the units, the heights; PLAYTEST_NOTES "THE FIELD PROBE". Measured:
`field:site_prebuilt_hollow_earth_gallery:3,7`, TDM, the seats the zones, P1
seat 1 on the walker's cell, P2 seat 1 the Gnome wearing the room's name one
cell east, the ledge at +1 / the rock at +2 in the heights. NOT built: box
rooms (stage C), the window's thin walls / a door as a threshold (stage D),
the HUD of the field (E), the room as the battle's setting (§10 stage 4).
UNSEEN LIVE (RULE #1c): the real cave sheets on the field's columns, the
rock's height against the chamber's walls, the eye's first frame in a cave.

## PHASE 9 DELIVERY 9 — THE FIELD, STAGE C (the rasteriser on the box rooms) (2026-09-16, local delivery)
PHASE9_QUALITY_PLAN §11.3 C's rasteriser: a COMPLEX PART (a box room with no Δ
under the walker — the hall, the hold, the casino, the platform) fights ITS OWN
WINDOW like a cave since stage B. data.js (the stage B block, grown):
**`HQ_FIELD_RULES.box`** (cell = HQ_CAVE_CELL · cover 0.5 · margin 0.4 · the
bands low 0.5 / high 2.2 · footMin 0.7 · climbM 1.46 = the walker's jump apex ·
dropM · galleryRise / galleryRun = the renderer's constants, hq-field.test.js
diffs them); **`hqFieldRoomOk`** = a cave chamber OR a wild box room that is not
a site's BOARD room; **`hqFieldBoxInfo(roomId)`** = THE LATTICE (cells of a
battle tile on the room's axes, edges at off + k·C from the centre, `off` per
axis 0 or half a cell — the one that puts the most cells inside; a cell is IN
when ≥ 50 % of it lies inside and its centre stands 0.4 m off the wall) + THE
COVERS (every floor prop the renderer BLOCKS — `foot > 0` and `block` or
standing, top = `y + cat.h || 1`, the renderer's own read — as a box in room
axes; a disc as the square of its area, ignored under footMin; a cover on
≥ 50 % of a cell sets its top; `seat: false` on a cover) + the gallery through
**`hqFieldGallery`** (`_hqGalleryFrame`'s frame in data: the slab a +2, the
flight's treads at the run's middle → +1 then +2); cached per room OBJECT (a
variant swap re-rasterises). **`hqFieldBoxTile(top)`** = the band (< 0.5 the
floor · < 2.2 a +1 · else a +2). **`hqFieldLattice(roomId)`** is ONE shape over
the cave grid and the box lattice (`walk(gx, gy)`) for **`hqFieldWindow`**,
which nudges a foot in a partial edge cell to the nearest walkable
(`hqFieldNearestWalk`) and marks the board `box: true`. **`hqFieldRasterBox`**:
OUT = the room's WALL (rock in the shell's wall sheet), IN = the floor sheet at
its band. **`hqFieldBoxStep(a, b)`** = the walker's own step (up ≤ climbM,
down ≤ dropM, the flight + the slab one run) — `hqFieldReach` dispatches on
`R.box`; THE GUARANTEE (walker-reachable ⇒ unit-reachable) holds by the bands
and the test proves it on every window of every part. `hqFieldLayout(site,
base, { box })`: a box field is INDOORS — no `near`, no `motion`, THE WORLD
inert (`kind: 'room'`); the site's sky stands until §10 stage 4 draws the room
round the field. map.js `_hqEncounterBoardCopy` says THE ROOM IS THE BOARD in
a part. Nothing relayed (VS-CPU; RULE #2). NOT built: §10 stage 4, stage D
(the thin walls / a door as a threshold), stage E (the HUD). Measured: the
hall 56 IN / three heights, the platform 5 wide inside rock, the attic 15 IN
(the plan's "≥ 24" predates the measurement; the test pins ≥ 12). Unseen live
(RULE #1c): the wall sheets as rock columns, the +2 landing, the eye's first
frame in a box room.

## PHASE 9 DELIVERY 10 — THE ROOM ROUND THE FIELD (§10 stage 4) (2026-09-16, local delivery)
An encounter's battle is built INSIDE the room the officer struck from. three-renderer.js
"THE ROOM ROUND THE FIELD" (right before `_hqEnter`): **`_hqBattleRoom()`** reads battle.js
**`window._ewEncounterRoom()`** (the latched run's `room` / `field` / `fieldId`; null outside an
encounter — a plain match never wears a room) and answers `{ room, T, site, base, field }` for a
box room that is not a cave (a site room only when the board is its Δ); **`_hqBattleRoomMatrix`**
= ONE matrix, hqFieldTransform's rule (cell (0,0)'s NW corner on tile (0,0)'s, the floor on the
base top, `(ts / C) / U`); **`_hqBuildRoomInBattle(ctx)`** (from `_buildHorizonScenery` at every
`scene.add` site, after THE WORLD; **`_hqBattleRoomKey()` rides the horizon key**) runs the HQ
builders on a SCRATCH `_hq` record in a try / finally (`_hqBuildBoxShell` · `_hqBuildGallery` ·
`_hqBuildSiteDressing` · `_hqBuildDoors` · `_hqBuildCounters` minus the `battle` marker ·
`_hqPlaceProps`), filters the pieces (CSS2D plates; `_ew_hqPart` floor / ceil / pipe / strip on a
site room, `ceil` on a part; a site room's `_ew_hqGround`; a prop on a COVER cell —
`_hqBattleRoomCoverAt`, the raster's '2'..'9'), bakes each through the matrix and hangs them as the
occlusion fade's facility group: a piece wearing **`_ew_hqWall`** (every shell slab — set in
`slab()` — every box-wall door / seam / wall prop) goes into its side's `_ew_occWall` group, so the
wall between the eye and a unit fades. A scratch record's **`floorHole`** makes the box shell draw
its floor as four bands round the window (the field's columns fill it). **`_hqBuildSiteDressing`**
is the site board's tail (signs · signboards · masts · lamps · strips) split off so it can stand
without the board. RULES: any new piece of a box shell must wear `_ew_hqPart` (the bridge drops by
part); a builder that reads `_hq` must tolerate the scratch record (null profile / site / setting,
every list present); `HQ_BATTLE_ROOM_LIGHTS` (4) caps the room's point lights in a battle. Kill-switch
`EW_HQ_NO_ROOM_IN_BATTLE`. NOT drawn: a cave chamber (the cavern world stands), the console's
crossing (no marker), the tickers. `npm test` runs `hq-room-in-battle.test.js`. Unseen live (RULE
#1c): all of it — DOOR_HQ_BUILD_PLAN §9 lists what to eyeball first.

## PHASE 9 DELIVERY 11 — THE SWOOP + THE CAVE ROUND THE FIELD (the encounter's seam) (2026-09-16, local delivery)
The user's three notes: the cave fight opened under Hollow Earth's stars / nebula / floating crystal roster, a
loading card stood between the strike and the board, and the cut should be ONE camera swoop. **THE DARK
CEILING**: data.js `hqFieldLayout(site, base, { cave })` — a cave field is indoors like a box field (no `near` /
`motion`, `world: { kind: 'room' }`) AND `scenery: 'none'`, `stars: 0`, `nebula: 0` (the fog + tint stay; the
site's own EW_MAP_META row is untouched). THE WORLD's dissolve was never it (`_wd.stab` starts grounded).
**THE CAVE ROUND THE FIELD**: three-renderer.js `_hqBattleRoom` takes a cave (`R.cave`); `_hqBuildRoomInBattle`
runs `_hqBuildCave(copy)` on the scratch record BEFORE the shell; `_hqBuildCave` reads `_hq.floorHole` and draws no
floor / ledge / ramp / bridge / pool / glow inside the window (the field's columns stand there) — its ROCK is drawn
inside too (the crag encloses the field's short rock column), stalactites outside only. RULE: a builder that runs
on the scratch record reads `_hq.floorHole` for the window. **NO LOADING CARD**: battle.js `showBattleLoadingScreen`
— `_encMatch` takes the auto-sim path (warmers fire, microtask boot, models stream in). **THE SWOOP**:
three-camera.js tweens the seed (`_seedFrom` → the ideal, smoothstep over the window, `_seedT0 / _seedEase`) — never
a damp (a damp reads as a jump then a drift); the ordinary damp after the window. **THE DISSOLVE keyed on the
first frame**: `_hqDissolveStart(H, { onFrame: true, hold, ms })` holds the room's last frame until `renderFrame`
has drawn the battle once (`_hqDissolveRec` → `_hqDissolveFrame`; `hold` = the cap), then fades over `ms`; map.js
`_hqEncounterStart` asks `{ onFrame: true, hold: 1500, ms: 220 }`. `npm test` 1512 / 1508 / 0 / 4 skipped. Unseen
live (RULE #1c): the swoop's feel (`seedPose(eye, 1.4)`'s second argument is the edit), the fade's pop, the GLBs
popping in, the black sky over the chamber, the crag at the window's rim.

## PHASE 9 DELIVERY 12 — THE FIELD, STAGES D + E (THE EDGE + THE HUD OF THE FIELD) (2026-09-16, local delivery)
PHASE9_QUALITY_PLAN §11.3 D and E — the last two stages of THE FIELD. **THE EDGE (D)**: a box room's lattice
used to sit at offset 0 or half a cell, whichever gave the most cells; an OUT partial cell is a ROCK COLUMN filling
its whole cell, so its inside share stood INSIDE the room in front of the true wall (the hold: a metre of rock proud
of BOTH long walls; a door in that wall buried). data.js `hqFieldBoxInfo`'s `axis` now picks the offset per axis
among the exact alignments (a wall on an edge, the two partials shared, 0, half) then a 0.05 m sweep by the rock
PROUD of the walls — `HQ_FIELD_RULES.box.edgeSnap` 0.3 (flush) / `proudMax` 0.8 (the bound the test proves — a
residue r < 0.8 m goes on ONE wall, r ≥ 0.8 splits into two IN partials, nothing proud) / `doorWeight` 3 (a wall
with doors stays flush when the other is free) / `sweep`; `bi.edges = { w, e, n, s: { proud, flush, doors, at } }`,
`bi.colsX / colsZ`. **THE RIM + THE DOORS ON THE FRAME** (`hqFieldRimBox`, run by `hqFieldRasterBox`): every OUT
cell touching an IN cell wears `edge: 'wall'` + `proud`; `R.doors` = every room door whose landing lies in the
window (`{ id, wall, rim, x, y, inX, inY, proud, flush, link, wide }`, the rim cell marked `door`) — a RECORD only
(rule §10: the rim IS rock in the engine; `entry.field.doors / edges / dump`). **THE DUMP**: `hqFieldDump(R,
{ walker, target, seats })` (8 lines: `#` rock · `%` rock proud > edgeSnap · `.` floor · `1`/`2` up · `!` hazard ·
`D` a door's rim cell · W / T / a / b); **`node check-field-windows.js [--all] [--json] [room]`** prints every
wild room's window from its door landings — stage D's acceptance grid, the user's to read; `--json` is what the
test reads (never `process.exit` after prints in a tool the test spawns — a draining pipe lost the tail under
the parallel run). hq-field.test.js proves LEGALITY FROM EVERYWHERE (every cell the walker can stand on in every
wild room: both feet in, the walker's cell IN, reach ≥ 8, both squads of four seated; ≥ 1500 windows). Fixed on
the way: **a lead never displaces the other lead** (`hqEncounterSeats` holds the native's cell while the walker
is nudged off a table top). NOT built, by decision: the thin-wall primitive on the rim (a thin wall is vaulted /
hovered over / breached — a floor strip behind the true wall would not be sealed; the rock column is the honest
cell, the true wall is §10 stage 4's) and the door as the party's ARRIVAL threshold (superseded by the user's
seat rule, Delivery 6). **THE HUD OF THE FIELD (E)**: the scoreboard's mode line reads THE FIELD · TEAM
DEATHMATCH while an encounter is live (hud.js reads battle.js `_ewEncounterField()` + `HQ_FIELD_RULES.hudLabel`),
the result stamp reads HELD / EXITED · THE ENCOUNTER · the room · the native with the mastery flag after it
(battle.js `_stampHqSite` READS `window._hqEncounterResult`, never consumes it — the return spends it; a Code Red
cleared still outranks), the pause menu's OFFICER row says LAST <RACE> IN <ROOM>. **`hqEncounterRoomLabel
(roomId)`** (data.js, on `window`) is the ONE wording for where a fight was (a room's label; a site's board room
the site's label; never an id). `npm test` runs hq-field.test.js (18). UNSEEN LIVE (RULE #1c): the residue wall
(the attic's north, the casino's east, the subway's north — 0.25–0.75 m of wall sheet before the true wall), the
scoreboard line's width with the tag, the stamp's length on the card.

## LIVE COMBAT IN THE AREAS — the plan (2026-09-19, docs only)
`LIVE_ACTION_PLAN.md` is THE doc for the Skyrim-style live combat the user asked for
(dual-wield the seven spells, LEFT / RIGHT click per hand, a roll, a middle-click
weapon wheel, a HUD health bar). Read it before building any of it. The rule it
sets: live combat is a SECOND SMALL RESOLVER (THE LIVE ENGINE, a walker mode like
the ride) that reads the same spell ROWS and applies them to real-time ACTORS in
`H.chars`, reusing only the pure math (`computeSpellBase`, `getTypeDamageMultiplier`,
`STATUS_DEFS` fields) and the VFX through the forge stage's `VFX3D.stage` route with a
ground callback — never `doSpell` / `applyDamageToUnit` / `state`. A tile is 1.75 m:
`range × 1.75` = reach, `(aoeRadius + 0.5) × 1.75` = the blast radius, a cooldown
round = 2.5 s. §2.2 maps every kind class to a live delivery; §4 lists the decisions
the user owns (the roll key, the wheel's bind gesture, live vs tactical toggle,
followers). Nothing built; VS-CPU only (RULE #2 has nothing to relay).

## THE SEAMLESS FIELD, delivery 1 — THE TRUE GROUND (the encounter stands on the room, no board mesh) — 2026-09-22, local delivery
The user: "turn-based combat straight from exploration, same world, same screen, seamless; but keep the high ground —
there are ledges, bridges, rooftops." THE EXPERIMENT'S ROOM is the Haunted House's HALL (any BOX complex part
qualifies; a site's board room and a cave keep their columns; a TERRAIN room still fights its part's Δ — delivery 2).
**THE TRUE GROUND**: data.js `hqFieldBuild` files every IN cell's REAL top in room metres on the entry
(`entry.field.tops`, `null` for rock); three-renderer.js **`_fieldGround()`** (the block right before
`_hqBuildRoomInBattle`; keyed on the room + the window + the tile) reads it through `_hqBattleRoom()` and
**`_fieldGroundTop(x, y)` is the FIRST line of `tileTopY`** — every unit, tween, highlight, float and VFX ground read
lands on the room's floor, a table's top, a tread or the 2.9 m slab, never on `level × tile`; `rebuildTerrain` builds
NO column under a true-ground field (the shell's walls, the gallery's slab and the props ARE the geometry); the room
round the field keeps its WHOLE floor (`H.floorHole = null` after the pinned cut) and every prop (the cover drop is
skipped); `_fieldGroundDress` stands the shell's fluorescents + desk lamps in the battle through the matrix and arms
the room's height fog in the battle's frame (cleared in `deactivate`); `activate()` arms the gate
(`_fieldGroundArmed`, before the board builds) and holds the BUILDING'S exposure context; ui.js's HUD write holds the
DOM cycle at `day` while `ThreeRenderer.fieldGroundLive()` (the rules' clock is untouched). THE ENGINE IS UNTOUCHED —
a +2 slab cell is still level base+2 to every rule; it is DRAWN where the slab is. Kill-switch
`window.EW_HQ_NO_TRUE_GROUND` (data.js `hqFieldGroundOn`; `HQ_FIELD_RULES.ground.on`). **THE TIER RULE** (for
delivery 2, the terrain rooms — tested now): `hqFieldTierOf(topM, refM)` = a cell is a LEVEL only when it stands
≥ `ground.tierMin` (1.2 m) over the reference floor, one more per `ground.step` (1.75 m), capped `tierMax` — a
rooftop, a bridge deck, a plateau, a slab keep the high-ground bonus and the LOS step; a mound never earns one. KNOWN
in delivery 1: THE EDGE's residue strip (0.25–0.75 m of rock proud of a wall) is no longer drawn — the eye reads floor
the engine refuses; the battle's hemi / sun / dome still light the room over its own lamps (the room's rig is not
replicated); the crossfade stays as the safety net. `npm test` runs `seamless-field.test.js`. UNSEEN LIVE (RULE #1c):
the hall under the battle's sun, a unit on the slab, the treads under a move tween, the table tops, the exposure
through the cut, the residue strip.

## THE SEAMLESS FIELD, delivery 2 — THE FIELD WINS + THE TERRAIN ROOMS (the haunted house fights on its own ground) — 2026-09-22, local delivery
The user: "encounters in the haunted house still go to a voxel grid map, not what I wanted at all." TWO CAUSES, both in the
routing: (1) data.js `hqEncounterLaunch` handed every part with an area Δ (THE Δ AREA PASS) its `launchId`, and map.js
`_hqEncounterFire` gates the window on `!L.launchId` — so the hall's true ground (delivery 1) NEVER FIRED; (2) `hqFieldRoomOk`
refused every TERRAIN room — and every generated AREA (THE GROUNDS the bay door lands you in, the cave, the woods) is one, so
they fought the site's Δ. NOW: **THE FIELD WINS** — `hqEncounterLaunch` returns `seamless: true, launchId: null` for any room
`hqFieldRoomOk` takes; the area Δ is THE MARKER's fight only (`hqMarkerLaunch` — the crystal's "battle on the delta map") and
the fallback for a room the rasteriser refuses (a room with `terrain.sea` — a swim has no tile). **THE TERRAIN LATTICE**
(data.js, after `hqFieldRaster`; `HQ_FIELD_RULES.terrain` = cell · sub · cover · margin · treePad): **`hqFieldTerrainInfo
(roomId)`** = every lattice cell of a terrain room judged once (cached on the room against its compiled record — a fresh
survey / a variant re-rasterises): a battle tile per cell about the room's centre, IN when the WALKER'S OWN FEET RULE
(`hqTerrainFeet` free query, refused on the plan's solid (`hqTerrainMaskAt < solidPad`), under a trunk (`info.trees` +
`info.thicket`), on a face steeper than `maxSlope` — a wall's top and a deck excepted) stands on ≥ `cover` of `sub × sub`
samples AND at the centre (a centre on a tier's edge blend takes the median of its standing samples; a centre on the solid
is OUT whatever the samples say); `top` = the feet there (THE TRUE GROUND), `key` = the path sheet on a path / `water` on a
wade (`seat: false`) / the room's floor; a pool the walker never enters is a HAZARD cell in its liquid; a wall row's top
wears `wall`, a deck its `bridge` layer. **`hqFieldRasterTerrain(ti, ox, oz)`** = the window: OUT = rock in the room's cliff
sheet at `rockTile`, a hazard at its sheet's tier (else `fluidMin`), an IN cell's LEVEL = **THE TIER RULE** `hqFieldTierOf
(top, ref)` over the window's OWN lowest IN top (`R.ref`) — `step` 1.75 > the jump 1.46, so THE GUARANTEE (a walker's step
never splits two levels) holds by construction and seamless-field.test.js proves it on every window of the grounds;
`hqFieldTerrainStep` is the reach's step (up ≤ climbM, down anything); `hqFieldLattice` / `hqFieldRaster` / `hqFieldReach` /
`hqFieldWindow` (`board.terrain: true`) / `hqFieldBuild` (`entry.field.terrain / open / ref`; a hazard's top = its sheet) /
`hqFieldLayout({ terrain, open })` (no near, no motion, THE WORLD inert; an OPEN room keeps the site's sky + roster, a closed
one is a dark ceiling) dispatch on it. **THE RENDERER**: `_hqBattleRoom` carries `terrain`; `_hqBuildRoomInBattle` builds
the scratch record with `opts: { room }` (so `_hqBuildTerrain` finds the SURVEYED record by id) and runs **`_hqBuildTerrain
(copy)`** before the shell — the field mesh, the water, the decks / bridges, the walls, the rails, the trees, the scatter,
the outer ground to the fog, the treeline, a city's lots — and `_hqBuildClimbs(copy)` after the props; the true ground
(delivery 1) then stands every unit on it, no column drawn. map.js's copy reads THE GROUND IS THE BOARD. `check-field-windows
.js` sweeps terrain rooms only with `--terrain` (a compile is seconds a room). Tests: seamless-field.test.js (8);
hq-terrain / hq-woods / hq-field's `hqFieldRoomOk` pins flipped. KNOWN: a tier's CLIFF is one level to the engine (level
+1 is a step) — a unit climbs the porch's 1.6 m face the walker takes by the stair (the plan's rule 4 promises
walker-reachable ⇒ unit-reachable, never the converse); the water sheets and the traffic do not tick in the battle; the
hall's residue strip (delivery 1) stands. Ship data.js to R2 AND Render. UNSEEN LIVE (RULE #1c): the grounds under the
battle's night, the tiers' read against the engine's levels (the porch +1, the crypt +1, the gazebo roof +3), a unit on the
footbridge, the trees as rock cells, the treeline and the fog past the window, the eye's first frame on a slope.

## THE SEAMLESS FIELD rev 3 — THE LIGHT HOLDS · THE CLICKS · THE HELD SWOOP (2026-09-22, local delivery)
The user: "I don't want the lighting to change, it makes the transition really abrupt; still a rough transition; I can't
click on tiles when I am trying to move". **THE LIGHT HOLDS**: the battle WEARS THE ROOM — three-renderer.js
`_fieldGroundDress` rebuilds the room's rig in the battle's frame (the same numbers `_hqEnter`'s box branches use — keep
them in step) and hands the key + hemisphere to **`ThreePost.setFieldLight(o | null)`** (three-post.js: the sun IS the
room's key — colour · intensity · direction, the board's shadow frame casts it —, the hemisphere the room's, the ambient 0,
the exposure `_expLk()` alone (no day preset), the bloom the building's (`renderScene`'s rule, ONE `_bloomThrFor` site),
the night grade 0, the tilt-shift off round the composer render, `_ssaoApply` forced to `'hq'`; `setFieldLight(null)`
hands every dial back); the fill + the point lights stand under the matrix (a PointLight's `distance` is world units the
parent's scale never touches — metres × `s`, the battle's px per metre); the room's FOG goes on `scene.fog` (the density
re-based to battle px; restored on deactivate); the room-box AO is re-centred — `_HQ_AO2` is a vec4 now (`.zw` = the box
centre; `_hqAoArm` writes 0, 0 — the building's room stands at the origin); the room's pieces cast + receive the key's
shadow (`_hqShadowFlags` on the scratch record; the `castShadow = false` traverse is skipped under true ground); the
whole HQ light budget (`H.propLights = 0`); **the CEILING STAYS** (`drop.ceil = false`) and fades as the eye rises through
it (`_fieldCeilRegister` clones its materials, `_fieldGroundTick` from renderFrame eases the opacity by the camera's
height); the dome is SNAPPED to the room on the first frame (`_envSnapPending` in `_updateEnvironment` — the eased tint /
stars used to arrive over the first second); data.js `hqFieldLayout(site, base, { look, dome })` carries the room's
`shell.look` as `env.look` and paints a CLOSED room's dome its fog colour (`hqFieldRegister` reads the shell). **THE
CLICKS**: `_fieldPickBuild(ts)` (from `rebuildTerrain`'s field branch) puts one invisible double-sided quad per IN cell at
its real top in `terrainGroup` (`colorWrite: false`, `_ew_occSkip`) — `screenToTile` raycasts that group, and under the
true ground there was nothing to hit. **THE SEAM**: `activate()` → `_fieldGroundArm` opens a ledger gate (`adoptLive`)
and `ThreeCamera.seedHold(true)`; `_hqDissolveFrame` fades the held snapshot only when `_fieldDissolveReady()` (nothing
pending, or the timer already faded it, or the hold's cap) and releases the hold (`_fieldSeedRelease`; the timer's
`fade` releases too); THE SWOOP's clock is pushed every held frame, so the crane starts the frame the fade does; the
walker's LENS rides the eye (`fov` on `_hqEncounterEye` → data.js `hqEncounterEye` → `seedPose`), the first frame is
shot at it and the swoop tweens it to the board's — the 52° → 45° pop is gone. Pins kept: the room-in-battle test's
`drop` / `propLights` literals (overridden on the next line), hq-encounter's `if (_hqDissolveRec) _hqDissolveFrame();`,
hdr-bloom's three threshold sites + `_tmSync` before each composer render, premium-polish-3's `_ssaoApply('battle')`.
`npm test` runs seamless-field.test.js (rev 3 ×3). UNSEEN LIVE (RULE #1c): the first frame against the last, the
ceiling's fade, the room's shadow under the board's bias, the fog on the units, the dome past the walls, the FOV tween.

## THE SEAMLESS FIELD, delivery 4 — THE READOUT · THE BATTLE RADIUS · THE HAND-OVER (2026-09-22, local delivery)
The user: "in a larger area like the city or the sewers the frame rate tanks once the battle starts — can we not
only load a smaller portion of the map?" **`SEAMLESS_FIELD_PLAN.md` is THE doc for the seamless field** (the contract
of the three earlier deliveries, the causes, the rule, the seven steps — read it before touching
`_hqBuildRoomInBattle`; append to its §7). THE CAUSE was never loading: the walk's room was DISPOSED and REBUILT
whole (every builder, every GLB re-cloned) and every piece of a 200 m room stood in the battle. THE RULE: **a battle
keeps what stands within THE BATTLE RADIUS of its window, beyond it only a backdrop; the walk's room is HANDED to the
battle, never rebuilt.** data.js `HQ_FIELD_RULES.ground.keepM` (28 m) / `keepFarM` (48 m) / `handover`. three-renderer.js:
`_hqHandoverRules` (the reads + `EW_HQ_NO_ROOM_HANDOVER` / `EW_HQ_NO_BATTLE_RADIUS`); `_hqLeave({ handover: true })` (map.js's
encounter start alone) stashes the shell / door / prop groups in `_hqRoomHandover` AFTER the dissolve's snapshot and BEFORE
the disposal loop (a reflector's mirrored material put back); `_hqBuildRoomInBattle` takes the stash for the same room under
TRUE GROUND and runs NO builder (the shadow flags still run), else rebuilds as before; `_hqHandoverDrop` at `_hqEnter` /
`deactivate` / a new stash. THE RADIUS in `take`: `farOf(c)` = the piece's box (room px, `Box3.setFromObject`; a streaming
GLB by its position) against the window's rect — a prop / door / counter / lamp / car past `keepM` is not taken, a lot
(`_ew_hqLot`) / backdrop prism (`_ew_hqBackdrop`) / tree (`_ew_hqTree`) past `keepFarM`; anything wearing `_ew_hqPart`,
`_ew_hqTerrain`, `_ew_hqOuter` or a merged batch (its box spans the room) always stands; the battle marker
(`grp._ew_hqMarker`, set in `_hqBuildCounters`) and the atmosphere (`drop.fx`) never. THE READOUT: `_perfTick` in BOTH loops
(renderFrame + `_hqFrameGuarded`), **`ThreeRenderer.perf()` / `hq.perf()`** = `{ fps, ms, calls, triangles, points, lines,
geometries, textures, programs, field, hq, room: _fieldRoomStats }`, and the build ALWAYS logs one line (`[HQ→battle] <room>:
kept n · culled m (props p · scenery s) · radius 28/48 m · handed over`). READ THAT FIRST on any "the battle is slow" report:
the walk's `hq.perf()` against the battle's `perf()` in the same room. OPEN (the plan's steps 4–7): chunk the merged batches
(the terrain mesh, `_hqTexBatch`, the road paint, the treeline) so the camera / shadow frusta cull them, a STATIC shadow pass
(refresh on a move, not every frame), the occlusion blocker set bounded to the subject lines, SSAO at half res in a field.
`npm test` runs seamless-field.test.js (delivery 4 ×4). Ship data.js to R2 AND Render. UNSEEN LIVE (RULE #1c): all of it —
the CDN is unreachable from the sandbox; the numbers are the user's.

## THE SEAMLESS FIELD — THE SECOND PLAN (THE CUT) — 2026-09-22, planning only
The user: the hall is fine, a city ~10 fps; "slice a 12×12 chunk, 8×8 the map, the rest a moat / holo grid, keep the fog
and the weenies, strata under the 8×8 per room, puzzles later — are we doubling something?" `SEAMLESS_FIELD_PLAN.md` §8
is the answer and the order — READ IT before touching the field again. THE DOUBLING (read off the code): (1) the
occlusion fade's raycast (`_occComputeBlockers`) runs recursively over `_facilityNearGroup`, which under the hand-over
is the WHOLE room — a city's ~300 k-triangle terrain mesh + every merged batch, no BVH, with the board's five grid
points as extra subjects: ~600 rays/s × 3 × 10⁵ triangles — that IS the 10 fps (the walk never raycasts geometry;
`_hqCamBlocked` reads data); (2) the board's shadow frame draws the whole room on every dirty frame; (3) an open
terrain room builds the SITE's far roster while the ROOM's sky + weenies (`H.sky`) are not handed over. THE ORDER:
5 THE BLOCKER SET (merged meshes out of the raycast `groups`, the board-point subjects gone under true ground) · 6 THE
STATIC SHADOW · 7 THE CUT (a 12 × 12 chunk RE-CUT from the same data — `_hqBuildTerrain(copy, { rect })`, the lots /
paint / treeline filtered by rect; the moat = the world-dissolve edge into a holo grid plane, the room's fog, the room's
sky + landmarks handed over, never the site's roster) · 8 THE STRATA (`HQ_FIELD_RULES.beds[family]`; a column drawn
ONLY where `boardHeights` differs from the cell's filed level — Meteor / Flat Earth / Build work in a field) · 9 THE
SWITCH (a counter that launches a pinned window — the puzzle hook) · 10 THE POST. Nothing coded, nothing measured live.

## THE SEAMLESS FIELD, delivery 5 — THE BLOCKER SET · THE STATIC SHADOW · THE SKY ONCE (SEAMLESS_FIELD_PLAN §8.3 steps 5–6 + §8.1 item 3) — 2026-09-22, local delivery
The second plan's first three items, in its order. **THE BLOCKER SET** (three-renderer.js, the block right before `_occInit`; the 10 fps
in a city): under a true-ground field `_occComputeBlockers` never raycasts the facility group whole (three r128 has no BVH — every ray
tested every triangle of the handed-over city). `_occFieldBuild(group, mPx, HR)` (run at the end of `_hqBuildRoomInBattle`, after the
pieces landed in the facility group) lists the group's DIRECT CHILDREN (the holders = the fade roots) with a measured bounding sphere;
a root carrying a merged / ground mesh (`_ew_hqTerrain` · `_ew_hqOuter` · `_ew_hqGround` · `_ew_hqTexBuilding` · `_ew_hqRoadMark` ·
`_ew_hqRoad` · `_ew_hqBackdrop`, or over `OCC_FIELD_TRI_MAX` 40 k triangles) is OUT of the list AND every mesh of it wears
`_ew_occSkip` — the ground never fades, a wall does. Per ray `_occFieldCandidates` hands the raycaster only the roots whose sphere lies
within `HQ_FIELD_RULES.ground.blockerM` (2.5 m) of the eye→subject segment (+ the board's own three groups); the FIVE BOARD-POINT
SUBJECTS are gone under a field (the units + the focal tile are the subjects — the shell's walls are the only thing that hides them).
A streaming GLB has an empty box: judged by its position, re-measured every recompute until it lands; every sphere on `occRefreshS` (2 s).
The list dies with the facility group (`_occFieldDrop` at both null sites). Readout: `ThreeRenderer.perf().occ` = `{ roots, merged,
rays, tests, ms }` (the LAST recompute's rays / candidate roots, a rolling ms) and the build line prints `blockers n (m merged out)` —
READ THAT FIRST on a slow field: `tests` should read a handful per ray. **THE STATIC SHADOW**: under a field the depth-pass gate in
`renderFrame` reads `_shadowsDirty` + the lighting ease ALONE (`staticShadow`; `EW_HQ_NO_STATIC_SHADOW` = every moving frame as
before) — never a tween frame, a rig's idle, the fog's fade, a flyer's bob — and the four tween-end loops (walk · displace · jump ·
strike) stamp `_shadowsDirty` on a landing, so a moving unit's cast shadow lands with it. **THE SKY ONCE**: data.js `hqFieldLayout` says
`scenery: 'none'` for EVERY field (box and terrain; an open room keeps its stars / day / tint — the site's far roster was built and
animated over a room whose own sky vanished); `_hqHandoverStash` carries the room's own floaters + landmarks (`sky: { group, landmarks }`,
`_hqHandoverDrop` disposes them) and `_hqBuildRoomInBattle` hangs them under a matrix holder `hq_sky` in the HORIZON group, outside the
facility group (`_ew_occSkip` on every piece — never raycast, never faded; `roomSky` / `EW_HQ_NO_ROOM_SKY`); a rebuild (no stash) builds
the landmarks again on a scratch record (`_hqBuildLandmarks(Hs, …)` — the floaters are the stash's alone). RULES: a new merged / ground
mesh in the HQ wears one of the tags above (or the fade raycasts it); a field never builds the site's roster; the rules live on
`HQ_FIELD_RULES.ground` (`_hqHandoverRules` reads them with defaults). `npm test` runs seamless-field.test.js (19 — the candidate
arithmetic in a vm); hq-field / hq-room-in-battle's box-layout pins moved. Ship data.js to R2 AND Render. OPEN in the plan: 7 THE CUT
proper (the re-cut 12 × 12 chunk + the moat), 8 THE STRATA, 9 THE SWITCH, 10 THE POST. UNSEEN LIVE (RULE #1c): the CDN is unreachable
from the sandbox — the fps in Downtown / the Grid / the sewers / the cavern is the user's to read (`hq.perf()` on the walk vs `perf()`
in the fight), a unit's shadow lagging its walk until it lands, the room's floaters standing still over the fight, the landmarks'
scale through the matrix (HQ px × the battle's px per metre).

## THE ARRIVAL — the seam from the walk into the fight is ONE camera move (2026-09-22, local delivery)
The user: "still a little janky and it zooms out way too much to an over-the-board view; fluid, stylish, cinematic,
seamless, no cuts, no loads." THE CAUSE (read off the code): `_afterVSSplash` ran the stock `resetBoardCamera(true)`
after the seed, so THE SWOOP flew from the walker's eye to the BOARD'S OVERVIEW (zoom ≈ 1, tilt 40, yaw 45), the ROUND 1
card played, then the first activation pulled back in to the lead — two moves, a card, a 45° spin (the walker's heading
thrown away), and `getCameraMode()` re-applying the preset FOV popped the 52° lens to 45° mid-swoop. NOW: data.js
`HQ_ENCOUNTER_RULES.arrival` is THE table (`tilt` 50 · `zoomMult` · `lead` 0.42 · `swoopS` 2.1 · `settleMs` · `barsVh`
· `crane { bow, lookLead, fovLate }`); `hqEncounterYawOf(dx, dz)` (both eye reads carry `yaw`) and
`hqEncounterArrival(eye, lead, foe, opts)` → THE MEDIUM TWO-SHOT (pure, on `window`). battle.js (the block after
`_encRun`): `_encArrivalFrame()` SNAPS the 2D controller to the two-shot in place of the overview reset (the focal
between the officer's lead and the native's, `getTurnFramingZoom() × zoomMult`, the arrival tilt, THE WALKER'S OWN
YAW — `snap` files it as the fight's resting orientation, so the first activation is a slide, never a re-frame; C
restores the player's preset), `_encArrivalRound(cb)` replaces the ROUND 1 card (letterbox `.enc-arrival-bars` ride
the crane and retract before it lands; `body.enc-arrival` holds the HUD at opacity 0 and `enc-arrived` fades it in;
cb after `settleMs`; styles-cinematic.css "THE ARRIVAL"), `showVSSplash` seeds `seedPose(eye, swoopS, crane)` and keeps
`er.eyeSeeded`. three-camera.js THE CRANE: the swoop's third argument shapes it — an ease-in-out cubic (`_seedEaseK`),
the gaze `lookLead` ahead of the body, the eye bowed over the chord by `bow` × its travel on a half-sine, the lens held
at the walker's until `fovLate`; **`setFOV` under the tween writes `fovTo`, never the live lens**; a window that elapses
between two frames lands the record (it used to linger). No opts = the straight tween as before. Nothing on `state`,
nothing relayed (VS-CPU; RULE #2). `npm test` runs `encounter-arrival.test.js`; hq-encounter's two swoop pins moved.
UNSEEN LIVE (RULE #1c): the bow under a low ceiling (`crane.bow`), the tilt against the preset (`arrival.tilt`), the
bars on a wide screen, the fade's pace. A 9 × 9 / 10 × 10 window is `HQ_FIELD_RULES.size` + the reach / seat pins.
**REPLACED IN PART 2026-11-17 (NPC encounters step 3): whoever STARTS the fight opens round 1. The officer still opens a fight he started; an NPC that came for him (a Guard that saw a strike: the run's `opener: 'npc'`) opens its own. Notes: `docs/notes/npc-system.md` "THE STRIKE LADDER".**
**THE FIRST STRIKE (same day)**: the user — "it makes me select my unit first before I can make an action". Measured with a
scratch offline probe (the field probe + a selection read): the engine DID auto-select the first active unit, but the first
activation went to the FASTEST unit (the catgirl, SPD 70) while the arrival framed the officer. Now the officer who swung
opens round 1 — battle.js `_afterVSSplash` sets `window._ewEncounterFirstId` to the walker's unit (`_encLeadUnit` off the
field's seat cell) BEFORE the order is built, state.js `buildBlitzTurnOrder` consumes it after the tutorial's hook (round 1
only, the unit to the front, the rest the SPD order), `startMatch`'s latch clears it. `buildBlitzTurnOrder` is a watched
function (TUTORIAL_MECHANICS `turn`): `first_steps` re-read (its copy states the SPD order of a plain match, unchanged) and
re-stamped. encounter-arrival.test.js pins it.

## THE SEAMLESS FIELD, delivery 6 — THE CUT + THE STRATA (dig and build in a field) + THE RED CI (2026-09-22, local delivery)
**THE CUT WAS UNDONE the same day (the next section) — the paragraph's CUT half describes code that no longer exists; THE STRATA and THE RED CI stand.**
**THE RED CI**: one stale source pin (hq-encounter.test.js's "a plain match starts with no latch" wanted the pre-FIRST-STRIKE
literal) — a regex now. **THE CUT** (SEAMLESS_FIELD_PLAN §8.3 step 7; `HQ_FIELD_RULES.cut = { on, moatTiles 2, fadeM 3, moat 'grid'
| 'flat' | 'none', outM 60, gridTiles }`, `EW_HQ_NO_FIELD_CUT`): a TERRAIN room's battle is built over the CHUNK = the window +
moatTiles a side (12 × 12). three-renderer.js `_hqBuildRoomInBattle` puts **`_hq.cut`** (room metres + fadeM) on the scratch
record; a handed-over room keeps its pieces (doors / props / counters) and DROPS the walk's shell group (the whole field's merged
meshes), re-cut by `_hqBuildTerrain(copy)` + `_hqBuildBoxShell` + `_hqBuildClimbs`; `keepM = keepFarM` = the moat's edge. RULE: a
builder that lays a merged mesh or a piece in a terrain room asks **`_hqCutHit(cut, x0, z0, x1, z1, pad)`** (no cut = true) before
it builds; the field's samples are `_hqCutRange(info, cut)` (the chunk + the fade band — the SAME samples); the outer ground, the
treeline, the sea, the traffic, the circuit are never built under a cut; the seed order stays (draw the rng, then test). THE FADE =
`_hqTerrainMat(info, S, cut)`'s `uCut` / `uCutFade` dithered discard past the chunk; THE MOAT = `_fieldMoatBuild` (four strips at
`R.field.ref` in the room's floor colour + a lattice pass at the tile pitch; `_ew_hqOuter` + `_ew_occSkip` + `_ew_hqMoat`); the
build line prints `cut 12×12 (moat grid)`. **THE STRATA** (step 8 — the user: "I still need to eventually be able to dig and
build"; `HQ_FIELD_RULES.strata = { on, beds[hub], fallback }`, `EW_HQ_NO_FIELD_STRATA`): data.js `hqFieldBuild` files
**`field.levels`** (every cell's engine height at the build), **`hqFieldBedFor(roomId)`** → `{ side, floor, hub }` (a room's
`terrain.bed`, else its hub's row, else the fallback — every key a terrain sheet); the renderer's `_fieldGround()` record reads
**`deltaAt(x, y)` = `getBaseHeightAt` LIVE − the level** and `yAt` = the true top + delta × the level step (every tween / float /
pick quad follows a dig or a raise at once); `rebuildTerrain`'s field branch runs **`_fieldStrataBuild(ts)`** on every
`_heightVersion` change: `_fieldStrataFaces(N, yAt, deltaAt, elev)` (pure) plans a top quad per moved cell (a raise the room's
floor sheet, a dig the bed's floor) and a face per edge where the top differs from the neighbour's (outward from the higher cell,
inward — the pit wall — into a dug cell beside an unmoved one, none between two digs) in the bed's side sheet, into `terrainGroup`
(`_ew_fieldStrata`). THE ENGINE IS UNTOUCHED (Meteor / Build / Flat Earth / reshape write `state.boardHeights` as on a board).
`npm test` runs seamless-field.test.js (26). Ship data.js to R2 AND Render. OPEN: §8.3 steps 9 (THE SWITCH) + 10 (THE POST); a
flooded dig draws no water under a field; the AI still forecasts a dig by the board's rule. UNSEEN LIVE (RULE #1c): the fps after
the cut, the fade under each fog, the lattice's brightness, the bed sheets in a crater.

## THE CUT UNDONE — the field is built whole round the window again (2026-09-22, local delivery)
The user: "undo the cut — it wasn't necessary any more, the frame rate was fine during battles now even
in the city" (delivery 5's BLOCKER SET + STATIC SHADOW were the fix). Backed out whole: data.js
`HQ_FIELD_RULES.cut`; three-renderer.js `_hqCutHit` / `_hqCutOf` / `_hqCutRange` / `_hqCutPtsBox`, every
`cut &&` guard in `_hqBuildTerrain` and the city / lamp / paint / stalactite / scatter builders, the
`uCut` / `uCutFade` dithered fade in `_hqTerrainMat`, the chunk branch of `_hqBuildRoomInBattle` (a
handed-over shell group stands whole again; `keepM` / `keepFarM` are delivery 4's radius), `_fieldMoatBuild`
+ its lattice texture, the `cut` read in `_hqHandoverRules`, `EW_HQ_NO_FIELD_CUT`; the three cut tests in
seamless-field.test.js (the rules test asserts the row is GONE). RULE: a TERRAIN room's field is built
WHOLE round the window (delivery 2–5's rule) — the outer ground, the treeline, the sea, the traffic and
the circuit build as before delivery 6. THE STRATA (`field.levels`, `hqFieldBedFor`, `_fieldStrataBuild`)
and THE RED CI fix are untouched. SEAMLESS_FIELD_PLAN §8.3 strikes step 7; the way back, if a room ever
needs it, is the plan's item 4 (frustum-culled chunks of the merged batches), never the moat.

## THE SEAMLESS FIELD, delivery 7 — THE HIGHLIGHTS CONFORM · THE LIVE LEVELS · THE WAY BACK (2026-09-22, local delivery)
The user's three. **THE HIGHLIGHTS CONFORM**: three-renderer.js `_fieldGroundSampler()` / **`_fieldGroundSampleAt(wx, wz, x, y)`**
(the block after `_fieldGroundLive`) is the SUB-TILE read of a true-ground field — a TERRAIN room's compiled height field
through `hqTerrainFeet` at the cell's OWN layer (a deck / a wall top resolves to the surface the unit stands on), the battle
point mapped to room metres by the matrix's rule inverted, the strata delta added, a refused sample (a wall, a hazard, the
solid) = the cell top, capped at `HL_FIELD_MAX_DY` (one tile) off it; a box room answers null (its cells are flat).
`_buildDrapeGeo` samples it at every vertex of the highlight grid (the field branch LEADS the stair and the landform
branches), so every move / attack / spell / inspect wash, the hover ring and the underfoot ring lie on the slope, the
bank, the ramp. The pick quads (`_fieldPickBuild`) stay flat at the cell top (a click on a steep cell lands a few px off
the drawn plate). **THE LIFT (rev 2, the same day — the user: "raised slightly so they don't get covered up by the
texture of the floor")**: a field plate rides `HL_FIELD_LIFT` (0.04 tile ≈ 7 cm) over the ground through `_fieldGroundLiftPx(ts,
hx, hy)` (added to the mesh's y in `_makeHlTile`; rock / off-window = 0) at `HL_FIELD_SEGS` 6 (the drape's grid, so the plate
follows the field between the 0.35–0.5 m samples) — the two constants are the edits if a plate still sinks or floats. **THE LIVE LEVELS**: battle.js `grantXP` no longer holds a story unit's XP — a kill / assist / trickle
lands on `_xp`, the level-up card, the cue and the burst play ON THE BOARD, `_recomputeStatsForLevel` climbs the stats
mid-fight (the unit was built at its ledger's level with its ledger's xp, so the ledger and the board agree); what the
unit earned is tallied on it (`_xpBattle`) and earning is FIGHTING (`_encFought`) — `spendAP` marks it too. THE VICTORY
SHARE (data.js `HQ_LEVEL_RULES.share = { fought: 1, present: 0.5, down: 0, poolMult: 0.6 }`; `hqPartyXpShare`): a WIN
shares the pool (`_encXpPool` = the natives' worth × `poolMult` — the kills already paid the killer live; the one dial)
with the WHOLE party — a body that fought takes the full share, one alive that never fought (the bench, an idle body)
the present share, a body DEAD at the end nothing (what it earned in the field it keeps); a LOSS shares nothing. The
commit's vit rows carry `xpBattle` + `fought` (`xpHeld` / `bench` still read); `hqPartyAfterMatch`'s beats carry
`battle · share · fought · bench · dead · won`; THE EXPERIENCE card's tag reads the rule (DOWN · NO SHARE / DID NOT FIGHT
· HALF SHARE / IN THE FIELD +a · THE ENCOUNTER +b / THE ROOM WAS LOST · NO SHARE). **THE WAY BACK**: the debrief's
▸ BACK TO THE ROOM runs battle.js `_encReturnLeave` — `ThreeRenderer.fieldSnapshot({ ms, holdCap })` returns a record,
the panel fades (`.result-overlay.vic-leaving`, `ENC_RETURN_FADE_MS`), then **`rec.take()`** renders the battle's frame once
more through its own post chain into a 2D canvas over the WebGL canvas (z 100050 — the crossing's dissolve in reverse)
and reads **THE EYE**: the debrief camera's position + gaze in ROOM METRES through `_hqBattleRoomMatrix(R, ts).invert()`
with its lens; `window._hqReturnArrive` rides it into `backToMainMenu` → map.js `_hqReturnOrMenu` → `_hqEnter({ …,
seamless })`: NO load card, no progress line, no arrival card; the renderer's `_hqEnter` takes `opts.arrive` → `H.arrive`
and `_hqTickCamera` HOLDS the camera at the eye (the lens too) until `H.ready`, then eases onto the walker's boom over
`HQ_RETURN_EASE_MS` (1500, smoothstep, the lens to 52) while map.js's `onReady` fades the snapshot; `holdCap` (4.5 s)
fades it regardless; a return that never enters the building drops it; no snapshot (reduced motion, `EW_HQ_NO_DISSOLVE`,
a failed take) = the old return with its card. **`_encRoomLast`** (battle.js): `window._ewEncounterRoom` outlives the
commit (which spends `_encMatch` before the debrief) — the podium stands on the TRUE GROUND (it stood on `level × step`
on a tiered field) and the return can read the room's frame; `startMatch` writes it from the latch (a plain match null),
a rematch drops it. `npm test` runs seamless-field.test.js (the sampler in a vm + the sources); party-levels /
hq-encounter / hq-room-in-battle pins moved. UNSEEN LIVE (RULE #1c — the CDN is unreachable from the sandbox): the drape
on a real slope against the plates' opacity, the level-up card mid-fight on the story units, the panel's fade into the
held frame, the ease's length (`HQ_RETURN_EASE_MS`), the fade's pop when a walker's rig takes a moment to attach.

## THE SEAMLESS FIELD, delivery 8 — THE DEFORM (a dig bowls the room's own floor, the map comes back) + THE RINGS ABOVE (2026-09-23, local delivery)
The user: "digging still doesn't show; spells that lower terrain put the units underground since the floor doesn't change —
temporarily overwrite the floor elevation for a tile / an area and put the map back after the battle; natural deformation,
not voxels; and the selection / vital rings are buried under the floor textures and the tile highlights." **THE DEFORM**
(three-renderer.js, the block before `_fieldStrataMats`; SEAMLESS_FIELD_PLAN §7 has the entry): a DIG is no longer a
column drawn UNDER the floor — `_fieldStrataBuild` runs **`_fieldDeformApply(ts)`** FIRST: the room's own floor meshes
(`_fieldFloorMeshes` = a terrain room's field `_ew_hqTerrain`, a box room's `_ew_hqPart === 'floor'` planes; never the
outer ground / a site's apron / the backdrop / the strata) are deformed IN PLACE in the battle frame by the pure planner
**`_fieldDeformPlan(N, deltaAt, elev, band)`** — a bowl per dug cell: the centre drops the full delta × elev (tileTopY's
number), a plateau `1 − 2·band`, the wall a smoothstep over `band` (`HQ_FIELD_RULES.strata.deformBand` 0.3 tile) either
side of the edge, the shared edge the two cells' mean (continuous; two dug neighbours share one floor; an unmoved neighbour
keeps its centre); a RAISE stays a BLOCK (the strata quad + faces draw only for `delta > 0` once the deform landed). The
ORIGINAL vertices are kept on the mesh (`_ew_fieldOrig`; a box floor's one quad is SUBDIVIDED on the first dig,
`_ew_fieldOrigGeo` kept) and every rebuild re-derives from them; `deactivate()` → `_fieldDeformRestore()` puts the floor
back — and the next room entry rebuilds from data anyway. `_fieldGroundSampler` carries the bowl (a box room gets a sampler
once something is dug), so the highlight plates and the rings follow it. Kill-switch `EW_HQ_NO_FIELD_DEFORM`. RULE: a floor
mesh under a field is deformed through this path, never a second mesh over it; a new floor-carrying builder tags its mesh
`_ew_hqPart: 'floor'` (or `_ew_hqTerrain`) or a dig will not show on it. **THE RINGS ABOVE**: the team reticle and the
selected-tile marker wear `renderOrder` **4** (`RING_RENDER_ORDER`; the plates are 0 / 2, nobody writes depth — the later
draw wins on every board); under a true-ground field they are GRIDS (`RING_FIELD_SEGS`) that **`_fieldRingsTick(g)`**
(both branches of `_updateUnitFacing`) drapes over the ground through the highlights' sampler, lifted `RING_FIELD_LIFT`
× the plates' lift (≈ 12 cm), capped half a tile off the unit's top, keyed on spot + yaw + the height version; a body in
the air wears them flat. `npm test` runs seamless-field.test.js (delivery 8 ×3). UNSEEN LIVE (RULE #1c): the bowl's read
in each floor sheet (the sheet stretches down the wall — `deformBand` is the edit), the box floor's subdivision under the
AO, the ring's lift against a rig's feet, a dig beside a raise.

## THE SEAMLESS FIELD, delivery 9 — THE NO-DEFORM FLAG + THE SINK (the fountain question) — 2026-09-23, local delivery
The user: "a circular fountain GLB sits on four cells — I dig a corner, what happens?" The deform moves FLOORS, never props
(the basin hung over a pit; a box cover cell dug from the fountain's rim). Now: data.js **`hqFieldFixedCells(R)`** files
`entry.field.fixed` (one letter per cell) at the build — C a cover · P a prop whose footprint covers ≥ `HQ_FIELD_RULES.
strata.fixedOverlap` (8 %) of MORE THAN ONE cell · D a door landing / rim (a terrain pad) · W water / a hazard · L a wall
row · B a bridge · G the gallery · K a counter · **S a prop wholly in ONE cell = NOT fixed** · `.` free; a cave carries none.
**`hqFieldFixedAt(field, x, y)`** = the reason (`fixedLabels`) or null. battle.js **`fieldCellFixed(x, y)`** (off the latched
field's `PREBUILT_MAPS` entry; null outside a field) is read by `applyTerrainDeform` (the cell is skipped like a wall),
`_buildProblem`'s dig and `_placeBlockProblem` (`Fixed ground: <reason>`). **THE SINK**: three-renderer.js `_hqPlaceProps` tags
every floor prop's group `_ew_hqProp`; `_fieldSinkProps` (run by `_fieldDeformApply`) drops one standing on a dug cell by the
bowl at its spot (its base kept, put back by `_fieldDeformRestore`). RULE: a new thing a unit must never dig under = a
letter in `hqFieldFixedCells`, never a check at a call site. **OPEN (the user's note): THE STRUCTURE HEIGHTS** —
SEAMLESS_FIELD_PLAN §9: measure roofs / bridges / stairs / platforms / building tops as a structure table per room, read by
the raster as a LAYER per cell, before any second-floor fight. `npm test` runs seamless-field.test.js (delivery 9 ×2).
UNSEEN LIVE (RULE #1c): the refusal's log line, a barrel sinking into a crater, the crater stopping at a landing.

## THE SEAMLESS FIELD, delivery 10 — THE UNITS STAND ON THE GROUND (the floating officer, the catgirl in the stairs) — 2026-09-23, local delivery
The user: "my character is on this raised circle but floating in the air, yet their vital ring is on the ground correctly; my catgirl is
inside the stairs; allow decimal heights if that is the issue." THE CAUSE: the ring was draped through `_fieldGroundSampleAt` (delivery 8),
but the BODY was placed by three-renderer.js `unitSurfaceY` and every tween's end by `_tileSurfaceY`, and neither read the field — both
returned the ENGINE's integer level × the level step (THE TIER RULE calls a 1.2 m dais level +1 = 1.75 m → the officer floated; a stair
cell whose centre is mid-flight is level 0 → the catgirl stood at the floor inside the treads). `tileTopY` (delivery 1) was right; the unit
path never went through it. NOW: **`_fieldSurfaceY(tx, ty, tz, wx, wz)`** (right after `_fieldGroundSampleAt`) is the ONE field-aware
surface read — the cell's real top (the strata's dig / raise folded in), sampled at a world point when given, and for a z ABOVE the cell's
engine height (a flyer, a jump node) that clearance over the real top. Readers: `unitSurfaceY` (a grounded body FIRST, before the roof /
multi-floor / natural branches; a flyer's hover sink over the real top), `_tileSurfaceY` (every tween's ends, the puffs, the projectile
heights), and `_updateWalkTweens` samples the ground under the body every frame of a grounded leg (a walk rides the treads / the slope; a
jump leg keeps its arc). The VFX file's `unitSurfaceZ` anchors to the renderer's unit and inherits it. THE ENGINE IS UNTOUCHED: a cell's
LEVEL stays THE TIER RULE's integer (the high-ground bonus, the LOS step); only the DRAWN height is the room's decimal one — the decimal
height was never the problem, the field already carried it. RULE: a new "where does a body stand" read under a field goes through
`_fieldSurfaceY` (or `tileTopY` / `surfaceYAt`), never `getBaseHeightAt × ELEV_STEP_RATIO`. `npm test` runs seamless-field.test.js (31).
SEAMLESS_FIELD_PLAN §7 has the entry. UNSEEN LIVE (RULE #1c): the foot contact on the treads during a walk, a flyer's bob over a dais,
the strike leap's landing on a slope.

## THE PLAN FOR THE NEXT STEP — EXPLORATION_BATTLES_PLAN.md (2026-09-30, docs only)
The fixed 8×8 window (`hqFieldWindow`), the seats, the followers, the hand-back and ESCAPE / TEAM ESCAPE are planned in
EXPLORATION_BATTLES_PLAN.md at the repo root (§1 has the causes read off the code, §11 the anchors). Nothing built yet.

## EXPLORATION BATTLES Phase 1 — THE FIELD IS THE ROOM (2026-09-30, PR, token 20260930-battles-01-cors)

mondo: "get rid of the 8x8 limitation", "the grid is always drawn with the enemies on a back edge", "units can spawn inside
the wall or floating in the air". EXPLORATION_BATTLES_PLAN.md §3 + §7, built. R2 files: data.js, map.js, three-renderer.js,
editor.js. PvP untouched: the arenas and the Δ boards read the 8 × 8 path (every arena pick's raster diffed identical after
the change, headless).

- **The frame** — data.js `hqFieldFrame(roomId, feet[])` (feet = walker, native, then the native's group) replaces
  `hqFieldWindow` on the encounter path: the room's whole lattice when ≤ `HQ_FIELD_RULES.max` (24) a side, else the 24 × 24
  crop centred on the feet's bounding box, clamped; a lattice under `min` (6) a side is padded with OUT cells. No reach score.
  Kill-switch `window.EW_HQ_FIELD_WINDOW = true` = the old 8 × 8 window (map.js `_hqEncounterFire`).
- **W × H** — `hqFieldRaster(roomId, ox, oz, W, H, { feet })` and the three rasters take W / H (default 8 = the arenas);
  records carry `W`, `H` (and `S` = the longer side for old readers). `hqFieldTransform` carries W / H (`cellOf` / `inside`
  clamp per axis); `hqEncounterEye` clamps per axis; `hqFieldBuild(…, { W, H, feet })` / `hqFieldRegister` / map.js
  `_hqFieldRegister` build a W × H entry and GAME_MODES row (`boardWidth` / `boardHeight`). The battle.js / map.js `|| 8`
  fallbacks already read the mode's `boardWidth` first: unchanged.
- **THE STAND RULE** — `entry.field.seats` (a '1' / '0' string per row: IN, not a hazard, not a cover) is the ONLY seat test
  map.js `_encounterPlaceSeats` uses for a field (`objectBlocksLanding` still refuses a carried door); `_respawnTileSafe` is
  out of the field path (a Δ fallback with no raster keeps it). `hqEncounterField` files every group member's cell
  (`cells.group`, from the aim's new `x` / `z` per member — three-renderer.js `_hqEncounterTargetOf`), and
  `hqEncounterSeats` seats each member on its own cell (ring-nudged towards the native) as P2 seats 2..k (state.js's order),
  before the fill for the bodies the walk never had (the party's other three until THE FOLLOWERS).
- **THE FEET RULE (box)** — `hqFieldBoxInfo(roomId, feet)`: a cell is IN when the centre stands `bodyR` (0.34) inside the
  floor; a prop is cover when its footprint holds the centre. Its own cache (`_hqFieldBoxCacheFeet`); the lattice offsets
  (THE EDGE) are the same in both modes.
- **The reference floor (terrain)** — under `feet` the tier reference is the MEDIAN IN top (the room's main floor), and a
  cell a real ledge under it (≥ tierMin) is level −1 (`hqFieldTierOf(…, down)`). DEVIATION from plan §2 rule 4 ("more than
  one level below = a hazard"): cells lower than that clamp to −1 instead, because a whole-room frame of a sloped meadow
  would otherwise turn its lower third into hazards the walker walks on; the body is drawn at its true top either way.
- **The cave's ground** — the cave raster files the walker's feet at each cell centre (`hqCaveFeet`) under `feet`
  (`entry.field.caveGround`); three-renderer.js `_fieldGround` stands a cave on it (no columns, the whole chamber drawn).
  No cave room exists today (all 91 field rooms are 19 box + 72 terrain), so this is dormant.
- **The renderer** — every `G.N` / `R.T.N` read is W / H: the bounds, the pick quads, `_fieldStrataFaces(W, H, …)`,
  `_fieldDeformPlan(W, H, …)`, the deform / sink rects, the room-build gate (`ctx.bw !== R.T.W || ctx.bh !== R.T.H`), the
  floor hole, THE BATTLE RADIUS's box.
- **The editor** — FIGHT previews the frame at the cursor (yellow = a cover); AUDIT 8×8 → AUDIT FIELD (`hqPlanFieldSeats`:
  per `space`, the lattice cells meeting the feet rule on the plan, the largest connected region; red under
  `fieldMinSeats` 48, amber over the 24 × 24 crop). `HQ_ZONE_TOOL_RULES.patchTiles` / `patchStep` and
  `hqPlanFightPatches` retired. ZONES_PLAN §2.3 / §4 amended.
- Headless check (load-data.js): haunted hall 8×7 whole, attic 5×4 padded to 6×6, hollow earth gallery 30×24 → 24×24 crop;
  a frame + build is 3–200 ms on a surveyed room.

## EXPLORATION BATTLES delivery 2 — THE CAMERA, ESCAPE / TEAM ESCAPE / THE RETREAT, THE FOLLOWERS, THE HAND-BACK lite (2026-09-30, token 20260930-battles-02-cors)

R2: data.js, battle.js, hud.js, map.js, three-renderer.js. Full log in EXPLORATION_BATTLES_PLAN.md §12.

- **The camera** — battle.js `_framingBoardTiles()` caps the framed side at `hqEncounterArrivalRules().frameTiles` (8) in a
  story fight (`_encRun()`); `_getBattleZoom` / `getDefaultZoomAtTilt` / the intro rest zoom use it (+4 rows as before).
- **Escape** — battle.js block after `_gauntletDeployReserve`: `escapeProblem(u)` → null | 'Story fights only' |
  'Unavailable' | "Not this unit's turn" | 'No AP' | 'Seen'; hidden = `isUnitSeenByAnyEnemy(u) === false`. `_escapeWalkPath`
  (BFS ≤ walkTiles toward the rim), `_escapeRemove` (state.units → `state.escaped[p]`, `_escaped`, turn-order ids filtered +
  rebuilt). `_escapeAll` = THE RETREAT (`_encRetreatOn`, winner = the other seat, `_winCondition 'retreat'`). Career stats
  skip a retreat. The commit carries escaped bodies' vitals (`escaped: true` rows are never dead / down).
- **Result + way back** — `_hqEncounterResult.retreat / escaped / escLoss / entry / end`. Stamp RETREAT, button BACK TO THE
  ROOM. map.js `_hqReturnOrMenu` `encBack` lands at `entry` (the door the room was entered by) with THE RETREAT / THE PARTY
  IS DOWN toasts.
- **Followers** — three-renderer.js `_hqSpawnFollowers(list)` (signature-diffed; rig loaded in the background), kind
  `'follower'` (no blocker, skipped by `_hqFindTarget` and the roamer), `_hqTickFollowers` after `_hqTickRounds`, API
  `hq.setFollowers / hq.followers()`. `_hqGoTo` resets the trail.
- **Hand-back lite** — on a win, `end.units` = [{ partyId, x, z, face, lead }] (room metres via `hqFieldTransform.centre`,
  face = atan2(dx, −dy) of `unit.facing`); map.js lands the lead there (`hqEncounterEndSpot(res, null)`, else the swing spot)
  and hands each follower an `at`; a held follower (`ch.follow.held`) stands until the lead is 1 m off its landing, then runs
  in at 6.5 m/s. The room is still rebuilt under the held debrief frame (no suspend; see the plan's §12 deviation).

## THE DASH-IN — the followers removed (2026-09-30, token 20260930-dashin-01-cors)

R2: battle.js, data.js, map.js, three-renderer.js. mondo: the followers were "too distracting"; the party should
"jump into action or dash in behind you" as the walk turns into the fight.
- **Followers removed** — no follower spawn / tick / trail, no `party` feet on a strike, no `HQ_FOLLOW_RULES`. The
  seats' fill (data.js `hqEncounterSeats`) places the party's other members on the lead's side as before delivery 2.
- **The dash-in** — battle.js `_encPartyDashIn()` (`ENC_DASH_IN = { backTiles: 3, ms: 620, stepMs: 150 }`), called
  before the first render of an encounter: every living P1 unit but the lead gets `ThreeAnim.jumpArc` from a
  standable cell up to 3 tiles behind the lead (away from the native; members fan left / right / centre; else the
  lead's own cell) onto its seat. Engine positions are already final; it is the 3D flight only. 3D + visuals only.
  Kill-switch `window.EW_ENC_NO_DASH_IN`.
- **Hand-back** — a win lands the lead on its end cell; nobody else is in the room.

## THE FLOOR LINE — the action camera under the Astral islands (2026-10-01, token 20261001-astralcam-01-cors)
mondo: "the action camera is all messed up and going underneath the map and not showing any characters in the astral realm"
(a story encounter). Cause: a terrain field's engine levels are THE TIER RULE over the field's REFERENCE floor (data.js
hqFieldRasterTerrain: `field.ref`, the median IN top in room metres), so level `base` (5) means "ref m". The renderer hung the
room with room metre 0 on the base plane (three-renderer.js _hqBattleRoomMatrix, _fieldGround's floorY, the dress floorY, the
ceiling). The Astral sea's islands stand 4–9 m over metre 0 (ref 5.8 m, ~3.3 tiles), so every body and island was DRAWN 3+ tiles
over the levels the camera (_camGroundPx, the TPS pivot + flat floor), the fog and the elevation reads use: the action shots
pivoted inside / under the island. Fix: `_hqBattleRoomFloorY(R, ts)` = base × level step − ref m × (ts / C), R.refM from the
field record; the four floor-Y sites read it. Box and cave fields have no ref (0) and are unchanged. A whole-room median scan
of the 70 terrain field rooms: only lookingglass_sea (5.8 m) and heaven_stair (0.8 m) sat more than 0.5 m off; both now line up.

## THE SKINS (2026-10-04) — painted terrain shows on the true ground
mondo: "i used great flood in a battle, it said it converted some tiles to water but nothing on the map changed."
Root cause: every arena and exploration fight stands on its room's TRUE GROUND (three-renderer.js `_fieldGround`);
`rebuildTerrain`'s field branch builds no tile columns, only the invisible pick quads and THE STRATA (columns where a
HEIGHT moved). A terrain-type change (any `setTerrainAt`: terrainCreate floods/lava, freeze, melt, scorch, rubble,
seeds' grass, bridges, spreading springs) changed the engine's state and the rules, but nothing was drawn.
Fix: map.js `setTerrainAt` notes each repainted cell in `state.paintedTiles` (cleared by `initMap`, rides the
state-sync to the guest). three-renderer.js `_fieldSkinBuild` (called from the field branch) puts a sheet at each
painted cell's real top when its terrain is no longer the field's built tid (`entry.grid` via ME_TERRAIN_IDS):
liquids use the animated fluid top (`_buildFluidTopMat`, which has the WebGPU twin), lava also feeds
`rebuildLavaLights`, anything else its terrain's top texture. Kill-switch `window.EW_NO_FIELD_SKINS`.
Classic (non-room) maps were never affected: their tile meshes rebuild on the terrain fingerprint.

## THE PATCH (2026-10-05) — spell-changed ground is one sheet, not a chessboard
mondo (Göbekli Tepe arena screenshot): "each tile has the same texture pattern so it looks stupid/unrealistic. it should
stem from the middle or lowest deformed tile and spread out and use the edge blending like for dirt paths."
Root cause: THE STRATA tops (`_fieldStrataBuild`) and THE SKINS (`_fieldSkinBuild`) drew one 0–1 UV quad per cell.
Fix (three-renderer.js "THE PATCH", above `_fieldStrataBuild`): cells of one surface are grouped into 4-connected runs
(`_fieldPatchRuns`), each run is ONE mesh (`_fieldPatchGeo`, 4×4 segments a cell) with world-space UVs at the room's
floor scale (`_fieldPatchRep`: terrain room `info.tile` m, else 2 cells), origin at the run's centre (a dug run: its
lowest cell, `_fieldPatchOrigin`). Where the run meets ground at its own level it fades out over `FIELD_PATCH_BAND`
(0.75 tile, noisy edge from `_hqTNoise`, the dirt paths' falloff) in VERTEX ALPHA (a 4-wide `color` attribute +
`vertexColors` on a transparent twin, `_fieldPatchFadeMat`) — no onBeforeCompile, so WebGPU's node materials draw it
too. Strata tops are solid (only the fringe fades); dry skins fade a little inside their own edge too and use
`_fieldPatchSheetMat` (`_hzTex`, a repeating sheet: the tile cache's texture clamps). Liquids stay one continuous solid
sheet with per-cell UVs (their base sheet clamps; flow/caustics/lava are world space already). Strata side faces got
world-space UVs too. Δ boards are untouched (voxel tiles by design). Kill-switch `window.EW_NO_FIELD_PATCH`.
Δ boards too (same day, Göbekli Tepe's arena is its Δ again): battle.js `applyTerrainDeform` notes each moved cell's
pre-deform height in `state.deformedTiles` (cleared by map.js `initMap`, rides the state-sync); three-renderer.js
`_deltaPatchBuild` (end of `rebuildTerrain`'s tile path) lays one patch per run of moved cells on the column tops
(`_fieldPatchSheetMat` of the top terrain, 2-tile repeat, fringe onto same-level tiles). Skipped on natural-terrain maps.

## THE TWO FLOORS — units under a bridge and on it at once (2026-10-16, mondo)
mondo: "on these maps with bridges that span gaps, like cern … units can be underneath the bridge on the ground and on top
of the bridge at the same time … think of the tile highlights and the user experience". Before: the field raster read only
the free ground query, so a deck over walked ground was never a battle square and a deck over a gap fell out of the board.
- data.js `hqFieldTerrainInfo` `deckAt`: a bridge slab at least `ground.tierMin` over the cell's feet, standing at the centre
  and on `cover` samples, is the cell's `deck` ({ top, layer, rails }); over a gap / wall / pool it IS the cell (`span`).
  `railSides`: the sides a railing runs along (a railed bridge's own rail, or a `railing` wall piece standing on the deck,
  within half a cell of the edge midpoint and parallel to it; gaps between pieces stay open).
- `hqFieldRasterTerrain`: deck tier = max(tier of its top, ground tile + 2) so the engine's headroom rule holds.
  `hqFieldStampDecks` (field build + `hqArenaEntry`): the deck is a roof slab `rf + dk` at B + deck tile over the air gap;
  each railed side gets a HIDDEN low edge wall (`hide: true`, z0 deck+1, h 1) — the drawn rail is the room's own, the engine
  wall is never drawn (`rebuildWalls`, the sconce probe skip it), never breached (`_tryBreachThinWall`), and a deck roof never
  collapses in `_settleArchitectureAfterDeform` (the room's piers carry it). Deck cells are fixed 'B' (no deform).
- The field record: `tops` = the deck top on deck cells, `lows` / `lowLevels` = the ground under, `decks` rows ('1' where
  the top floor is a deck). map.js keeps a deck column's air gap (`buildColumnsFromVoxels`, `fillVoxelsDown` skip),
  `_pocketCeilingIsRoof` ignores decks (flyers thread under). The engine's multi-floor code does the rest: two walkable
  surfaces, posKey3 paths, one unit per floor, z-aware sight lines and spellAimProblem.
- three-renderer.js: `_fieldGround` `lowAt` / `lowLevelAt` / `floorNear` / `twoFloors`; `_fieldSurfaceY(.., z)` puts a
  unit / plate / cursor / ring on its own floor (z under the column top = the ground); the low plates and cursor are drapes
  on the ground (`_makeHlTile` / `_buildCursorMesh` sub-floor branch), the deck plate stays flat (decks rows). Picking:
  `_fieldPickBuild` adds a quad on the ground under each deck; `_fieldFloorPick` (hover + click) takes the FIRST LIT floor
  along the pointer ray (move/jump: the highlight cache incl. zExtra; spell: spellAimProblem), else the front one. Both lit
  = the front one: turn the camera, or point at the ground where it shows past the deck's edge. The #227 overhead fade +
  ghost highlights show the ground plate through the deck.
- battle.js: a blink lands on the clicked floor (`_tpLandZ`); `clickTile` with no sprite hit takes the unit on the clicked
  floor (unitAt x,y,z).
- Browser-tested on the CERN arena (WebGL + WebGPU in the sandbox): a ghoul moved onto the catwalk over the halfdemon on the
  ground under it; deck and ground clicks resolved to their floors; the railing walls stop deck → ground steps (jump 1),
  the ground under stays clear. Arenas with decks now: CERN 24, Giza 15, Downtown 13, Antarctica 11, Mars 10, Haunted 3.
- Test-harness note: the Target Camera reframes on hover, so a probe must re-project and hover again until the tile stops
  moving before it clicks (else it lands a row off).
- Follow-up (same day, PR after #230): NARROW decks (a footbridge under two cells wide, a diagonal plank) seldom cover a
  cell's samples, so `deckAt` falls back to the cell its axis runs through (judged at the axis point nearest the centre).
  Rails are now judged by CROSSING: a side is railed when the step out through it (deck point → a quarter cell past the edge)
  crosses the bridge's rail line along the span (never out of its ends) or a hung railing piece; a side onto a neighbour on the
  same deck level is never railed (a diagonal bridge runs on). Rooms with bridges whose fights now have decks: 40 of 41 (the
  odd one, The Derelict's deck, is a 0.3 m plate — one floor). Arena 12 × 12 cuts: only CERN, Giza, Downtown, Antarctica,
  Mars and Haunted contain a bridge; the other 17 arenas' bridges lie outside their cut.

## THE CRYSTAL FIGHTS AN ARENA (2026-10-16)
mondo: "the maps used for the floating crystal battle icon ... are those the voxel maps? If they are, replace them with the arena maps for now."
- The crystal (`proc: 'battle_marker'`) launches data.js `hqMarkerLaunch`, whose board is now `hqMarkerArenaId(site)`: the site's own
  12×12 arena (`<site>_delta`, made the arena by hqArenaRegisterAll, or a kept board in HQ_ARENA_RULES.keep). The room's own 8×8
  area Δ is no longer used by the crystal (Camelot's ward had one).
- Sites with no arena (bake-arenas.js finds no 12×12 window): Hell, Bermuda, the Flying Dutchman keep their OWN moving Δ boards
  (the Dutchman sails, Bermuda sails, Hell descends). A stand-in table (Hell → Mars etc.) shipped in PR #239 and was REMOVED the same
  day — mondo: "flying dutchman has the pvp map where its moving on the water, why would you replace it". Never swap a moving board.
- Before, an arena crystal fight drew the bare baked board with no room round it (the run carried no field, so battle.js
  `_ewEncounterRoom` hid the arena's record). battle.js `_encArenaFallback` / `_encFieldId`: a marker run with no field reads
  `hqArenaRun(activeGameMode)` — the room is drawn, the arena's wall / no-deform cells hold.
- map.js return: the debrief eye is used only when it is in the return room's metres (`eye.room`); else the load card.
- Browser-checked: Stonehenge (handed over), Camelot Arena mode, the Dutchman on its own sailing deck.
- Hitting a native still uses an area Δ in the 4 rooms the field rasteriser refuses (Bermuda sea, Downtown harbour,
  Atlantis abyss, Dutchman deck).

## THE EARTHWORK MOUND — Rampart swells the ground on a true-ground field (2026-10-18, mondo)
mondo: Rampart "since this isnt the voxel map its kind of weird for it to be a perfect cube wall. can you just raise the
elevation like how raising elevation works in the map editor, and make the sides/walls dirt".
- data.js rampart `terrainDeform.mound: true`; battle.js applyTerrainDeform notes every cell a mound deform raised in
  `state.moundTiles` (any other raise on the cell deletes it; map.js initMap resets it). Plain state → the guest syncs it.
- three-renderer.js `_fieldMoundPlanLive` (the shape: centre at the engine's full height, a smoothstep bank FIELD_MOUND_BAND
  0.32 tiles either side of the cell edge, roughness on the bank only) + `_fieldMoundBuild` (one lattice mesh per rise set:
  dirt_2 banks, the room's floor sheet back on the flat crest, the foot fading over FIELD_MOUND_SKIRT). The strata drop
  mound cells (no column, no faces) and the skins skip a dry skin on them; `_fieldGroundSampler` gives mound cells the
  swell (highlights / walks / rings), the cells beside keep flat plates. Rules untouched (+2 levels, jump-only, LOS).
- Tile boards (Training Room, Holo Sim, every Δ / moving board) keep the voxel column. Off: `window.EW_NO_FIELD_MOUND`.
- Proof shots: /mnt/project-files/rampart-mound/.

## THE SEAMLESS CUT — walk ↔ fight without the freeze (2026-10-25, mondo)
mondo: "still a big frame drop transitioning from exploration to battle, and the game looks noticably different because i think
all the units get ring lights. I think I want to ditch encounters spawning multiple new enemies, i would rather it stick to the
enemies that were actually on the exploration map ... whatever you can do or think of to help make a seamless transition from
exploration to battle and back".
- THE MAP'S OWN ENEMIES (data.js hqEncounterLaunch): the fight = the struck native + the companions walking WITH it on the map
  (`ch.group`). No solo companions, no roamExtra, no swarm coin, no ENCOUNTER TABLE group draw. A lone native fights alone.
  The table's levels still apply. `hqEncounterGroup` still runs for its elite/race/kind; its member draw is unused here.
- THE WALK'S LIGHT IN THE FIGHT (three-renderer.js rebuildUnits): a story field fight (`field:` mode) hangs no per-unit lamp
  (three-post.js rebuildUnitLights, the "ring lights"); PvP / VS-CPU arenas keep them. `_ewRimTick` now also runs in the HQ
  frame off the walk's own night, so the rim / night fill no longer flips at the cut.
- THE BODIES CARRY OVER (`_rigCarry*`): `_hqLeave({handover})` parks the walkers' rigs, the fight's `_attachUnitModel` takes the
  matching one (url + creator look + clip set); `_hqEnter({from:'return'})` parks the viewer's standing units' rigs for the walk.
  `_rigRescale`: a rig baked at another tile size (the fight BASE_TILE, the debrief MENU_TILE) is rescaled (the clone's scale +
  offset, the fit half sizes, the outline width) instead of re-baked; the fast path does the same. Off: `EW_NO_RIG_CARRY`.
- THE SAME LIGHT COUNT (`_lightMatch*`): classic WebGL keys every lit program on the point-light COUNT. The walk carries the
  board's standing dark lights (void key + ThreeVFX flash pool = the battle scene's direct-child point lights) as dark pads;
  a story fight pads up to the count the walk had at the hand-over. Not on the node renderer (THE ONE RIG). Off: `EW_NO_LIGHT_MATCH`.
- THE WARM TARGET (three-post.js warmTarget): the HQ stage warm-up compiled with no render target set = the canvas twin of every
  material (tone map 1), never drawn. It now hands the classic / pmndrs chain's scene target.
- THE QUIET COMPILE (`_quiet*`), rev 2 (see NO HELD FRAME below): the fight draws from its first frame. That frame hands every
  visible object to renderer.compileAsync (keyed for the chain's target; KHR_parallel_shader_compile builds them on the driver's
  threads). Until they all stand (15 s cap), `_quietBefore` hides only the objects whose program is still building and runs the
  first use (`program.getUniforms()`) of finished ones for about 4 ms a frame. `_quietAfter` shows them again right after the draw.
  Off: `EW_NO_QUIET_COMPILE`.
- THE WALK'S OWN SKY (`_hqBuildRoomInBattle`): a handed-over sky + landmarks are `_ew_hzNearRoot` (no altitude-fog hook, fog not
  switched off): the walk's look and the walk's programs.
- THE INSTANCE SPHERES (`_bvhInstall`): InstancedMesh.raycast tests each instance's cached world sphere before the full test.
  The field's wall-fade rays walked every instanced tree on every ray (sandbox: ~40% of the main thread in the fight → ~5%).
- Hover re-resolve while the camera moves is throttled to 120 ms (`HOVER_CAM_MS`); data.js `isUnitOwned` reads the profile JSON
  once per text (`_ownedProfileRead`).
- Measured (harness, Fairy Forest clearing, the same native, old code vs new): into the fight worst frame 10.6 s → 4.7 s, 47 → 34
  program links, 19 → 13 point lights; the way back worst frame 3.0 s → 1.1 s, long tasks 10.1 s → 4.0 s, 13 → 5 links, no
  creator-look rebuild. Stills + numbers: /mnt/project-files/seamless-transition/.

### NO HELD FRAME (2026-10-25, the same day, mondo)
mondo: "should be zero seconds, no freeze ... what part of seamless transition dont you understand?? ... its the same room!!".
The first pass kept the room's last picture up over the fight's build (cap raised 1.5 → 2.5 s). He wants no held frame at all.
- INTO THE FIGHT: map.js `_hqLeave({ dissolve: { onFrame: true, hold: 3000 } })`. The snapshot covers only the one frame where the
  fight does not exist yet and fades on the fight's first drawn frame (`_hqDissolveFrame`). The 3000 is only a safety net for a
  fight that never draws. The wait for the party's rigs (`_fieldDissolveReady`, `_fieldGate`) is gone. THE SWOOP's seed hold is
  released by that fade, so the camera eases from the walker's eye at once.
- THE WAY BACK: map.js `_hqEnter({ seamless })` passes `onFirstFrame`. The HQ frame (`_hqFrame`, after the draw) calls it on the
  first drawn frame where the walker's rig stands (or there is no rig, or 4 s pass). The debrief's picture fades then, not at
  the room's READY (the gate: every file landed). THE WAY BACK's ease starts with that fade (`H.arrive.go`). The room's
  late files land in the live picture. battle.js `holdCap` 4500 stays as the safety net.
- Measured (harness, draw always, sandbox llvmpipe at about 2 fps on the walk):
  - Into the fight: before, about 2 s of still picture and then a 3.0 s first frame. After, the fight's first frame comes about
    1.1 s after the strike, with the snapshot fading on it. That is about two walk frames. No skipped draws.
  - The way back: before, the debrief still was up about 3.6 s. After, it fades on the room's first frame with the walker in it.
  - Left over in the sandbox: first uses of shadow depth/distance programs (MeshDepth/MeshDistance variants that three makes
    inside the shadow pass, which can't be warmed from outside) and late-arriving pieces. llvmpipe pays about 0.3-1.5 s for
    every first use, so this is far worse than real GPUs.


## THE LAID FLOOR GOES WITH THE GROUND (2026-12-29, three-renderer.js)
mondo, on the Flying Dutchman: "some spells that lower the ground were cast, but the top floor of the pirate ship still coveres me and
the other units that are lower than it".
- Cause: a dig bends the room's field and its paint, but a floor laid as `arch` rows (ship planks, hatch gratings, plaza paving, deck edges) is
  its own mesh (`_ew_hqArch`, also inside the merge batches) and never moved, so it hung flat over the hole. Every room, not only the ship.
- Fix (the `_ld*` block, called by `_fieldDeformApply` / `_fieldDeformRestore`): a floor piece on a DUG square goes; on the square beside it, it is
  cut fine and bends down the lip with the field; a deck's edge wall is cut down to its square's new top; small things standing there sink;
  anything else (walls, masts, the hull) stays. Always worked out from the board's heights, so an online guest draws the same and a
  raise puts the floor back. In story fights the pieces are the walked room's own (`_fwPiece` pushes `F.laid`) and are whole again after.
- How: a taken triangle is collapsed in its mesh's index, and what is left of it is drawn by small `field_laid` meshes.
  `_fieldDentWarm` prepares the meshes behind the loading card. A hull drawn in code flags its floor meshes `_ew_hqLaid = true` (`_hqBuildGalleon`).
- Checked in the cloud: Dutchman main + raised decks (WebGL, Firefox WebGPU), the story ship's fight, Disaster City's plaza. Dig cost about
  28 -> 37 ms in the cloud's Chromium. Not checked: his PC, two-browser online. Known: a thin beam trim can still cross the hole at a raised
  deck's edge. Kill switch `window.EW_NO_LAID_DEFORM`. Shots: /mnt/project-files/ship-deck-dig/.

## THE CRATER UNDER THE PAINT (2026-11-05, three-renderer.js)
mondo: "in the training room, i used meteor but the floor does not deform and the units are underneath the floor now".
- Cause: a room's PAINT (`_hqBuildMarks`: `terrain.marks`, the `board` feature's squares, a kit's `marksX`) is its own flat mesh
  1.5 cm over the field. A dig bent only the field (`_fieldDeformApply` → `_fieldFloorMeshes`: `_ew_hqTerrain` / floor parts), so
  the Training Room's 8×8 mats stayed flat over the crater and the units stood in it under them (their x-ray outlines through the
  mats). Same on the Stadium (the chalk floated over the bowl) and every room with paint on its board.
- Fix: every mark mesh carries the field's lattice (`_ew_hqMarks = { x0, z0, res, U }`) and is now one of the floor meshes. On the
  first dig `_fieldMarksCut` cuts each mark triangle along the field's lattice lines and cell diagonals (the field's quads are
  a, c, b / b, c, d), and `_fieldDeformMarks` gives each piece's corners the drop of the field's own nodes, mixed like the field's
  triangle — the paint lies the same 1.5 cm over the bowl everywhere. Paint on a DUG square is dropped (its blocks went; the
  square shows its dug ground / THE SKINS' sheet); the paint on the squares beside bends down the bowl's wall. Restored with the
  field (`_fieldDeformRestoreMesh`). Kill-switch `window.EW_NO_MARKS_DEFORM` (the old flat paint).
- Arenas only become their room after `hqArenaUpgrade` (VS CPU's gate, the labs): a harness that calls `applyGameMode` alone plays
  the voxel board, which never had this bug. Shots: /mnt/project-files/meteor-crater-floor/.

## THE TRUE DRAPE — no old-terrain slivers at changed squares (2026-11-09, three-renderer.js)
mondo on Bohemian Grove Arena (Firefox, ?ew_gpu=webgpu): "when terrain gets changed and deformed, there are little seams/edges
where it's still the old terrain ... this sliver of grass where it should be sand". Reproduced: dig 3×3 + paint desert gives
hard green strips along every crater wall and bank; also water in a crater and sand painted over a natural mound.
- Cause: the changed-terrain skins (THE SKINS `_fieldPatchGeo` with `ground: gDry`, liquids `_liqBlendGeo`) draped on every
  OTHER vertex (S=4 per square over the 0.5 m lattice) and read the EXACT deform drop, while the room's floor mesh is linear
  over its lattice triangles. Under a convex rim the skin's straight edge dipped under the floor, at a concave foot the floor
  rose over it, so the old floor poked through as strips (ray probe: floor up to 7 px over the sheet).
- Fix "THE TRUE DRAPE" (block after `_fieldDeformDug`): skins draped at `DRAPE_SKIN_SEGS` 8 (every lattice node);
  `_fieldGroundSampler(..., drawn, out)` reads the floor as DRAWN (`_fieldMeshFix` triangle mix, `_fieldDeformDyDrawn` drop at
  lattice nodes, ctx from `_fieldDrawnCtx`); `_trueDrapeCell` per square: liquid mode runs `_drapeCliffCut` on natural heights
  (dig walls no longer cut), dry mode cuts only clamped reads and skips single triangles across a natural sheer rise
  (`DRAPE_SHEER_RISE` 3 levels/node step; 1.2 gave checker noise) so the room's own cliff face shows; POKE lifts a quad by the
  worst floor-over-sheet at 3×3 interior samples (spread ≥ 0.05 tile, cap 0.25 tile), shared per vertex (max) so no hairlines.
  Free reads (no ±clamp, field fallback when hqTerrainFeet is null) stopped green humps on mound tops. THE FALLS ignore the dig drop.
- Same textures/pixel density, nothing rebaked. Every terrain change uses these two builders, so all of them get it.
- Cost: cold skin rebuild ~170 ms vs ~80 on headless llvmpipe (warm ~70). Switch `window.EW_NO_TRUE_DRAPE = true` (then bump
  `GAME.state._terrainVersion`).
- Proof (WebGL2 headless, not real WebGPU on screen): /mnt/project-files/terrain-slivers/. Left: the natural mound's cliff face
  shows the room's own cliff sheet as a stepped band (by design), two tiny leaf flecks at its crest.

## THE FIGHT IS AS BRIGHT AS THE WALK (2026-11-15)
mondo, Disaster City's metro platform: "i was started a battle in the subway/metro and the battle got brighter than the exploration mode".
- The platform (`site_prebuilt_downtown_subway`) is its own CLOSED box room (h 4), not a pocket of the open city room, so the fight
  already wore the closed-room rig (same hemisphere, key, fill and fluorescent as the walk). What differed was THE KEY LIGHT: the
  fight hung it `battleUp` 7 m over the floor at `battleIntensity` 1.5 in every closed room. Under a 4 m ceiling that is 3 m above
  the roof; it has no shadow, so it lit the whole floor from over the ceiling at about 1.15 where the walk's lamp gives about 0.8,
  and only round the walker.
- three-renderer.js `_fieldGroundDress` files the ceiling (`st.keyCeil`: shell.h, a bay's wallH; never a cave, a terrain room or an
  outdoor room) and `_fieldKeyLampTick` hangs the lamp `battleCeilGap` under it when that is lower than battleUp, at a strength that
  gives the floor under it what the walk's floor gets (`walkUp` 2.8 m = the walk's lamp over the floor), easing up to the old
  strength as the ceiling reaches battleUp. Rooms 7.35 m or taller are untouched. HQ_LIGHT_RULES.keyLamp. Off: `window.EW_FIELD_KEY_HIGH = true`.
- Also: the fight's fluorescents and desk lamps now take the room's `shell.lampK` as the walk's do (_hqBoxRoomLamps).
- No lights added (the 60 FPS lamp cull is untouched). Drawn locally, so host and guest alike. Worked out from the light numbers; not run in a browser.

## THE FIGHT WEARS THE WALK'S LIGHT, EVERYWHERE (2026-11-22)
mondo, after a fight in the Circus (`site_prebuilt_area51_ow_circus`): "the battle got super bright compared to what exploration was. i thought
we already fixed this????? Or is the fix only in disaster city? it needs to be game wide" · "seamless transition between exploration and battle".
- THE ANSWER: the 11-15 fix above was never tied to Disaster City by name, but it reached ONLY closed rooms with a ceiling under 7.35 m
  (the metro, offices, corridors). An outdoor room, a cave, a terrain room and a tall hall were left as they were, on purpose.
- What was measured (playtest_handover.js, WebGL2 headless, the Circus): BY DAY the walk and the fight already match (the same sun,
  hemisphere, fill, lamps, exposure, fog colour and the same ground material; sunlit sand 200,170,110 on the walk, 189,161,104 in the
  fight). BY NIGHT they did not: with the Key Light switched off (`EW_NO_KEY_LIGHT`) both read 64-72, so the one thing that differed
  was THE KEY LIGHT. The walk carries it as THE NIGHT FILL: 0.6 at the walker's head (3 m up, 16 m reach), a pool round the walker.
  The fight hung it 7 m up at 1.5 x 0.6 with a 30 m reach, over the whole board: sand 120-135 on the walk, 170-192 in the fight.
- The fix (three-renderer.js `_fieldKeyLampTick`, HQ_LIGHT_RULES.keyLamp.battleMatch 1):
  - UNDER THE OPEN SKY the fight hangs the walk's very lamp: `walkUp` high, `reach` far, `intensity` strong (x the night x
    nightFill.keyLight as before), over the square the camera looks at. By day it is 0, as before.
  - IN A CLOSED ROOM, A CAVE, A TERRAIN ROOM, A TALL HALL the lamp keeps its height and its 30 m reach (the whole board stays
    readable) but its strength is set so the floor under it gets what the walk's floor gets (0.83, was 1.15). The low-ceiling rule
    of 11-15 no longer eases back up to the old strength as the ceiling rises.
  - Off: `window.EW_FIELD_KEY_HIGH = true`, or battleMatch 0. Drawn from the room and the camera, never relayed: host and guest alike.
  - THE LAMP STANDS OVER THE GROUND IT LIGHTS: the lamp was hung over the point where the camera's ray met the room's LEVEL 0 plane. On
    raised ground that is nowhere near the board (the Cavern's upper level, 43.75 m up: the lamp read 36 m under the unit and off to
    the side, so the fight had no Key Light where the walk had 1.1). Outside a low closed room the lamp now stands over the camera's
    look-at point (ThreeCamera.getFocalWorld) at the room's real ground there (`_roomGroundAt`). NOT confirmed on screen in the Cavern:
    the probe's fight camera never reached the units there (the lamp's numbers moved to the look-at; the picture stayed off the board).
- NOT changed, and worth knowing: an outdoor fight's ROUNDS still flip day and night (THE BATTLE'S DAY AND NIGHT, 10-17). A fight struck
  at night is night on round 1 and DAY on round 2. That is the combat rule, not a light bug; asked mondo whether story fights should hold the hour.
- A fight struck inside the Big Top is seated there (cells 11,12 of the 24 x 24 board); the tent's cloth casts no shadow on the walk
  or in the fight (`hq_arch` castShadow false), so there is no shade to lose.
- Probe: playtest_handover.js grew `--hour=<h>` (hqClockSet), `--top` (the walk from above), DIAG-FIGHT (the fight's lights), FOCUS (the
  camera onto P1), `EW_PROBE_EVAL=<file.js>` (run on the walk and in the fight); ThreePost.getGradeNow() (the frame pass's gain + night grade).
- Proof (WebGL2 headless, not his WebGPU Mac): /mnt/project-files/battle-light-everywhere/.

## THE RING STAYS ON ITS OWN FLOOR (2026-11-15, mondo: "why is this white square outline being drawn higher than it is supposed to be")
A unit in a pit / a crater / at a wall's foot on a true-ground field wore its white acting tile + team ring half a square up in the
air: `_fieldDrapeRing` laid the flat plane at the HIGHEST ground under the footprint (rev 2), so a corner on top of the wall lifted
everything to the cap (measured 0.57 square over the feet, Fairy Forest 12x12, a 1-level dig). Now (three-renderer.js
`_fieldDrapeRing`, `RING_FLAT_REACH` 0.3 / `RING_SHEER_RISE` 3.0 / `RING_DRAPE_SEGS` 8): the plane is the ground within 0.3 square of
the feet; every vertex is walked out from the unit's spot along the sampler, a bank that comes up through the plane carries that
vertex with it (never buried), a sheer step ends the walk (a wall never lifts the ring). The reticle + the white tile are 8x8 grids
again (flat on flat ground). Off a field nothing changed (flat at the unit group). Proof: /mnt/project-files/tile-outline-floor/.

## THE FIGHT IN THE WALKED ROOM (2026-11-22, mondo: "I have literally been saying this for months ... making it a seamless transition")

mondo chose it on the frame dips thread: a fight keeps drawing the EXACT room he walked, nothing is copied, nothing switches.
Before, a fight was a second scene: `_hqBuildRoomInBattle` cloned ~3,100 pieces of the parked walk into the battle scene, and
the node renderer prepared all of it again for the new scene, lights and camera (about 6,000 to 7,300 group recordings re-made,
shader builds, a 1 to 1.5 s freeze on his Mac every fight).

How it works now (three-renderer.js, `_fw*`; search "THE FIGHT IN THE WALKED ROOM"):
- `_fwCan()` says whether this fight can use the walk's own room (the parked walk of the same room, a field fight). Not for a
  room with joined neighbours (the DOOR HQ stage), a round world, a vessel under way: those keep the copies. PvP and arena
  boards are not exploration rooms and never come here.
- `_fwEnter`: the walk's room groups go under one holder `hq_walked` whose matrix is the board's (`_hqBattleRoomMatrix`), and
  the holder stays IN THE WALK'S SCENE. The walk's point lights under it get their reach scaled to the fight's units.
- `_fwWrapRender` / `_fwDraw`: every render of the battle scene (the picture, a shot's panes, the unit mask) is drawn as a
  render of THE WALK'S SCENE with the battle scene pushed in as one more child for the length of the draw (its parent pointer is
  never touched, so every world matrix of the fight is what it was), with the WALK'S camera object carrying the fight camera's
  place and lens (`_fwCamOf`). Same scene, same lights node, same camera object: the renderer finds every recording, draw record
  and pipeline it made for the walk. The battle scene's own sun / sky / ambient lights rest for the draw (the walk's light both
  the room and the units); its point lights (spells) join the walk's list through the rig.
- The round's day and night (mondo's decision: story fights keep flipping): `_fwLights` copies the field light's sun and sky
  onto the walk's key and hemisphere light, only once the round has turned them; `_fwLightsBack` puts the walk's back.
- The walk's sun shadow is aimed at the board (`_fwShadowIn` / `_fwSunAim`), its box in the fight's units.
- Bundles (`_ewBunTick`): the walk's groups stay walk groups (`H = _hq || _fw.H`); a group whose only change is the holder's
  matrix keeps its recording (`_fwEp`, counted in `fwKept`) and its draw records are refreshed once (`rbOne`, `_ewFwE`).
- The fight's readers (dig / sink, tall scenery, board fog edge, floor meshes, the wall and tree fade) read the walked room's
  lists (`_fw.floors / .props / .roots / .box`), never the whole room (RULE #1e).
- `_fwLeave`: the holder leaves the scene, lights, camera, shadow box and fog go back; the walk resumes on the same objects.
- Off (the copies, as before): `window.EW_FIGHT_COPIES = true`. The fight in its own scene but no copies: `EW_FW_OWN_SCENE`.
- Online: nothing to relay. It is a drawing change on each machine; PvP boards do not use it.

### After mondo's F3 on walkedroom-01 ("Still freezes in during the transition", 11-22 20:47Z)
His F3 (Disaster City, Firefox M1 WebGPU): FIGHT START dip 7.4 s, worst gap 1,777 ms, 63 re-recorded (was 2,486), but
61 shader builds + 69 new pipelines + a 286 ms lay. Two things the first delivery left in:
- THE LATE LOOK WAS OFF IN A WALKED-ROOM FIGHT. `_ewLateTick('b')` compared the drawn scene and camera with the BATTLE
  scene and camera; a walked-room fight draws the walk's scene with the walk's camera object, so nothing matched and every
  new look was built whole in the frame that first drew it. Now it takes `_fw.HS` and `_fw.H.camera`, and it is on from the
  fight's first frame (no 600 ms grace: the room's looks are built already, only the fight's own are new). Off: `EW_FW_LATE_WAIT`.
- NO HELD PICTURE INTO A WALKED-ROOM FIGHT. map.js asks `_hqLeave` for a dissolve (`hold: 3000`): one more render of the
  walk, a canvas copy to 2D and a still held over the screen until the fight's first frame. It hid the copy scene's build;
  with the walked room it WAS the visible freeze. `_hqLeave` skips it when the fight will use the walked room (`fwGo`).
  Stage rooms, round worlds, a vessel and a room still loading keep it. Back on: `EW_FW_DISSOLVE`.
- THE DIP LOG NAMES ITS BUILDS: a dip line ends " · worst frame: JS X ms (part) · built: 6x <look> | ..." (24 kinds for a
  FIGHT START dip, 6 otherwise), so his next F3 says which looks are still first-time at a fight's start.
- Probe: `playtest_handover.js --early` takes `3_fight_first` at the battle phase and prints whether `.hq-dissolve` is up
  and the late look's state. Cloud proof (classic, the Clearing): `{"dissolve":false,"late":{"on":true}}`, no errors.
- NOT CUT YET: the lay itself (`activate` ~220 ms, unit load / animation bake the first time a race fights, the React HUD).
  On Firefox a new pipeline holds the frame even when asked async, so a look nothing drew before still costs once.

## THE END SPOT — a won fight hands the room back where the party's lead ENDED it (2026-11-23)
mondo: "at the end of a fight, after a victory screen, i think it goes back to the spot where i was standing when i started the
fight, i want it to go back to the spot i ended the fight on" (story, not PvP). THE HAND-BACK (EXPLORATION_BATTLES §5.2) already
filed the lead's end cell (battle.js commit `_endRows` → data.js `hqEncounterEndRows` → map.js `_hqReturnOrMenu` →
`hqEncounterEndSpot` → `ThreeRenderer.hq.goTo(free spot)`), but it fell back to THE SWING SPOT (where the fight started) whenever
the lead's row was missing, and it stood the walker on the surface nearest the STRIKE's height, so a lead who ended on a deck, a
step up or the ground under a bridge came back on the wrong floor. Now:
- **The floor**: the commit passes the fight's raster record (`PREBUILT_MAPS[erun.fieldId].field`) and each unit's engine level
  `z`; `hqEncounterEndCell(field, x, y, z)` gives the row its `y` = the cell's floor in room metres (`tops`; the ground under a
  deck, `lows`, when the unit stood at `lowLevels` or a step over it). `hqEncounterEndSpot` uses that `y` as the feet's hint
  (`_hqGoTo` takes the walkable surface nearest it); the strike's height only when a row has none.
- **Never in a wall or a trap**: a cell that is not IN on the raster (`cells`: '#' rock / wall, '!' hazard (lava, a pit, deep
  water), '?' outside) hands the row to the nearest IN cell within 4 squares (`moved: true` on the row).
- **The lead off the board**: no lead row (benched by THE TWO SHIFTS, swapped out) = the first party unit still standing; the
  swing spot only when nobody of the party stood at the end, or the fight had no field over the room (a quest fight on a site's
  board, a site Δ: their board is not the room, so no square maps back).
- Proof (`node playtest_handover.js <room> --movelead=dx,dy` moves P1's lead before the win; `--leadonto=wall|hazard` stands it on
  the nearest wall / hazard square; `END` prints the rows, `CAM-AFTER` the walker): the Clearing, lead moved 3,2 squares: back at
  x -89.25 z -64.75 y 3.91 (the cell's own height; the swing spot was x -99.75 z -71.75 y 3.54). RULE #2: story only, nothing relayed.

### THE WARM-UP WAS NEVER USED (mondo's F3s of 11-23, the Clearing, Firefox WebGPU)
His fight start still froze (4.9 s and 6.3 s at 1 FPS) on ~95 first-time looks. A probe in the cloud that named WHY each build
happened (the same piece's older draw record compared key by key) showed the room's pieces in the list (trees, edges, props,
the terrain) had been built once already, by the room warm-up under the load card, but in a stand-in scene with the room's raw
lights. On the node renderer every frame draws through THE ONE RIG's lamps, and a look is keyed on the scene and that lamp list,
so none of the warm-up's ~830 builds ever matched a frame. Whatever the walk camera had not looked at yet was built the first
time it was seen, and the fight's high wide camera saw most of it at once. Fix (three-renderer.js `_hqWarmRun`, rendering-loading-perf
"THE WARM-UP USES THE FRAME'S LAMPS" + "THE WARM-UP IN THE ROOM'S OWN SCENE"): each warm step stands the rig for the room (made by
the first drawn frame otherwise, often after the card) and compiles the piece in the room's own scene, its child list lent to
[the piece, the rig] for that one synchronous call. Cloud, the Clearing, WebGPU: the room's builds at the fight start went from
~60-90 to 0 in 3 of 4 runs. Off: `EW_WARM_FAKE`, `EW_WARM_RAW_LAMPS`.
Left: a rig that grows later (more point lamps than the 20 it is grown to at the door) changes every look's key again, so a fight
right after one still builds what was not seen since. The proof timer (`_ewScCheck`) builds one stand-in every ~250 ms after real
builds; it is JS only, no pipeline.


## THE CUT (2026-11-27, mondo in the Sewers: "i can't see the battle at all because the ceiling is covering everything up, i thought we already made it to where roofs would disappear" · "roof ceiling whatever, anything that is covering the action")
- WHY IT MISSED: the old opener only knew a room's flat shell ceiling (`_ew_hqPart 'ceil'`, faded by the eye's height, `_fieldGroundTick`),
  wall sides, trees and a piece over a unit on a sight line. The Sewers (bake-labyrinth.js) are plot-built on many levels: every closed square
  is a brick mass to the top of the room (54 m), each run of passage wears a barrel vault (`hq_arch`, a texbuilding: big, never faded) and
  the shell ceiling is 54 m up. Measured in a real fight (11-27): every ray from the battle camera met a plan wall's top or a vault first.
- THE CUT (three-renderer.js `_cutArm` / `_cutTick` / `_cutDrop`, beside `_fieldGroundTick`): in a fight in a room with no open sky
  (`_hqEnclosed`: a box room without `shell.open && shell.sky`, or a bay; 183 rooms), the ROOM's materials (the walked room's `hq_walked`
  holder, or the copied room's `_facilityNearGroup`) get one world clip plane `CUT_M` (3.5 m, one battle square) over the highest feet of
  the units the viewer can see (fog-gated), eased as units climb. Board, units, effects, HUD are never cut. Classic clippingPlanes on WebGL,
  `_ewNodeClip`'s discard on WebGPU (a moved cut marks the walked room's render bundles dirty). Shadows are not cut (clipShadows off).
  Looks read at the arm and every 20 s (a late model); every look given back at `_fwLeave` / `_fieldGroundRelease`.
- What the cut took covers nothing: the sight-line fade skips hits above it (`_cutHides`), `tallSceneryTopAt` and `shotBlockers` (THE CLOSE
  VIEW, THE CLEAR SHOT) are clipped to it (`_cutBoxes`).
- Not covered: open-sky rooms with floors over floors (the Bayside Mall, Camelot Palace) keep THE OVERHEAD FADE.
- Off: `window.EW_NO_CUT = true`; height: `window.EW_CUT_M` (metres). Drawn per viewer, nothing relayed.
- Proof (cloud WebGL, real fights via playtest_handover.js's strike): /mnt/project-files/battle-cut/ (Sewers before/after, a spell, an enemy
  attack, the close view; the D.U.M.B. before/after: its ceiling lamp panels hung over the board).

## THE CUT UNDER A DECK (2026-11-27, thread "Redesign Disaster City roads and layout")
Disaster City's highway now crosses North and South Avenue on bridges (areas-complexes.md "DISASTER CITY, THE SPREAD"). A fight on the avenue under a
bridge showed the deck's top and a ghost of the fighters under it: THE CUT only arms in a room with no open sky (`_hqEnclosed`), and the city has one.
three-renderer.js `_cutDeckOver(R, ts)`: in an open-sky room, when a DRAWN `bridge` row (not `hide`: roof slabs and stair landings are left out) hangs
2 m or more over the ground of any board square, the cut arms as a BOX: the same plane 3.5 m over the highest visible feet, but only over the board and
`CUT_BOX_PAD` (4) squares round it (four side planes + `clipIntersection`), so the buildings beside the fight keep their tops. A look that already has
clipping planes of its own is left alone. `_cutTop()` answers Infinity for a box cut, so the sight-line fade and the camera's blockers work as in any
open room. Units on the deck: the cut follows the highest feet, so the deck stays. Same switches: `EW_NO_CUT`, `EW_CUT_M`. Drawn from the room and the
camera on both sides: nothing relayed (RULE #2).


## THE FIGHT START BUILDS NOTHING: THE CUT IS WORN FROM THE DOOR + THE FADE IS NO NEW RECORDING + THE LIGHTS KEEP THEIR ORDER (2026-11-30, mondo's two F3s in the Haunted House, Firefox M1 WebGPU: "Game freezes going from exploration to battle still")
His readouts: fight start 1-5 FPS for 13 s (511 shader builds, 3,522 re-records, 251 new pipelines), then 10 s at 1 FPS in the fight ("replay: a group,
all of it", "shell (2097 pieces) is drawn piece by piece ... its list of pieces changed 5 times in 2 s"). Three root causes, all in three-renderer.js,
found with `playtest_handover.js site_prebuilt_skinwalker_ow_house --gpu --post --fight=20000 --at=1.75,22.75,7 --race=ghoul` under `EW_PROBE_GL=webgpu`
and a build tally (`window.EW_BUILD_COUNT = {}` before the fight; the names end in the reason, `[first]`, `[lights]`, `[material key]`).
1. THE CUT REBUILT THE ROOM. `_cutArm` / `_cutScan` gave every material of the room clipping planes + `needsUpdate` at fight start (one 13K-object
   read), and took them off at the end: clipping is part of a look's key, so every look was built twice a fight. THE CUT IS WORN FROM THE DOOR: a room
   that can be cut (`_cutWearRoom`: enclosed, or an open room with 3+ drawn decks 2 m over the ground and at most `CUT_WEAR_MAX_PROPS` 2,000 prop rows)
   wears five SHARED planes (`_EW_CUT_PL`, `_cutWearPlanes`) from its build: `_cutWearTick` dresses each arrival off THE FRONT DESK (no whole read), the
   shader recipe carries the wear (`R.cw`), a clone keeps the shared array (Material.copy patch). In the walk the planes stand at 1e9 (nothing cut). The
   fight only moves five numbers (`_cutWearSet`, one shared uniform group `_ewNodeU.cutP`): no look changes, no bundle goes dirty. `_cutArm` also turns
   a cut the fight's own near group armed first into the worn one. Disaster City (over the prop cap) keeps the old path. Old rule: `EW_CUT_NO_WEAR`.
   `ThreeRenderer.hq.dev.cut()` = armed / wear / worn count / the five numbers.
2. A FADING WALL RE-RECORDED THE SHELL. `_fwCut` pulls a piece out of its merged square to fade, which changed the group's piece list: twice a fade the
   whole group was recorded again, and after 5 changes in 2 s it "rested" (drawn piece by piece, his 1 FPS). THE FADE IS NO NEW RECORDING: a piece with
   `_ew_fwCutE` hashes as held and is drawn outside the recording (`_ewBunWalkTop` / `_ewBunWalk`; old rule `EW_BUN_CUT_HASH`). THE FADER STAYS OUT:
   a loose piece that fades once stays out of the recording for the fight (`_fwFadeOut`, `F.outs`, back in `_fwLeave`; old rule `EW_FW_FADE_IN_REC`).
   In a walked-room fight a group needs 24 list changes in 2 s before it rests.
3. THE LIGHTS CHANGED PLACES. three keys every lit look by the frame's lights in the order it meets them. `_fwEnter` pushed the holder to the END of
   the walk's scene, so the room's real lights (the shadow lamp, spots: they are not on THE ONE RIG) moved behind the scene's other lights: same
   lights, another order, a new key, every lit look built again with new pipelines. THE LIGHTS KEEP THEIR ORDER: the holder stands where `partRoot`
   stood. Old rule: `EW_FW_HOLDER_LAST`.
Measured (cloud WebGPU on SwiftShader, same fight, the 20 s after the strike): looks built 228 -> 32, new pipelines 115 -> 13, "light lists differed"
93 -> 0, groups resting 0. What is left is first-time only: the units' own looks, name plates, a few shadow looks of pieces first seen by the lamp.
NOT seen on his Mac. Not touched: the lamp's shadow triangles (2.87M in his F3), a fight begun while the room is still streaming in.
Drawing only, each viewer's own: nothing relayed (RULE #2).

## THE FIGHT START, SECOND PASS: THE CUT WORN WHERE IT FALLS + THE STILL TORCH IN THE FIGHT + THE WIND AT THE LAMP + THE PASS KNOWN FROM THE FIRST FRAME + THE SECOND WARM (2026-11-30, same thread, "the freeze gone everywhere")
All in three-renderer.js. Probe as above; `ThreeRenderer.hq.dev.cut()`, `.heroShadow()` (now names the `mover` that keeps the lamp drawing), `.ctxLog()`
(the first 24 pass contexts three made: target / context id / call depth, when, who asked).
- THE CUT IS WORN WHERE IT FALLS (`_cutProgOk`, `_cutProgIn`, `_cutProgWalk`): Disaster City does not wear the cut from its build (a discard in every
  look of 40,000 pieces is a GPU cost nobody can measure off his Mac), so a fight under a deck went the old way: every look of the CITY given planes and
  built again at the start and the end, and every recording made again each time the cut's height moved. Now only the pieces whose world box stands over
  the board's box (and reaches 1 m over its floor) take the SHARED planes (`_EW_CUT_PL`), and keep them: at rest outside a fight, a second fight there
  builds nothing, the height moves five shared numbers. A piece that lands over the board in the fight is dressed off THE FRONT DESK. Left: the FIRST
  fight under a given deck still builds the looks over its board once. Old rule: `EW_CUT_NO_WEAR`.
- THE STILL TORCH IN THE FIGHT (`_fwTorchHolds`, `_hqHeroGate(H, now, X)`): his F3 "lamp 6 side renders, 380 calls, 2.87M tris" a frame. THE STILL TORCH
  held the hero lamp's six-sided map only in the walk; a fight let go and every shadow pulse redrew all six sides. In a walked-room fight the same check
  runs in the fight's frame (after its matrix walks, the fight's camera, the fight's own pieces in the caster list): held when nothing in reach changed,
  only the sides a unit moves in otherwise. A copied-room fight is as before. Old rule: `EW_FW_LAMP_PULSE`.
- THE WIND AT THE LAMP (`_heroWindMat`, `_heroVertOut`, `HERO_WIND_MS` 100): in the Haunted House the hall candles NEVER held, walk or fight: the garden's
  merged hedge batch (a wind look, a plot wide) has a box that touches the candles' reach, and any live look in reach meant "redraw every frame". A piece
  the wind sways now counts only when one of its own vertices is within the reach (+ 0.5 m; read once a lamp place and piece), and then the map follows
  it 10 times a second. Old rule: `EW_HERO_WIND_EVERY_FRAME`.
- THE PASS IS KNOWN FROM THE FIRST FRAME OF THE PAGE (`_ewCtxHook`) + THE SECOND WARM (`_hqRewarmTick`): found with `ctxLog()`: the card's warm-up builds a
  room's looks for the pass its frames draw in (the chain's scene pass, call depth 7 here), learned from a real frame through a note on three's context
  table. The note was hung at the page's FIRST warm-up and no room frame is drawn under a load card, so the first room after every page load waited 4 s,
  then compiled everything at call depth 0, a pass no frame draws in: nothing it built was used, and a fight seconds after a reload built every piece the
  walk had not looked at (his case: new build, reload, straight into a fight). Waiting longer under the card does not help (tried: no frame comes). Now the
  note is hung by the first frame the page draws (the menu's, same chain), and when a warm-up still did not know its pass (`W.sig` ends `/-`) the room is
  warmed once more after the card, in the part warm-up's budget a frame. Off: `EW_NO_REWARM`. A probe that boots straight into a room has no menu frame:
  it always takes the second warm (in the cloud at 1 FPS it needs about 50 s; give the fight `--sleep=70000`).
- Cloud numbers cannot show the lamp's hold (at 1 FPS every body "moves" between two frames). NOT seen on his Mac. Drawing only: nothing relayed (RULE #2).
- Measured (cloud WebGPU, the Haunted House, fight held back with `--merge=75000` until the second warm was done): the fight's 20 s build 23 looks and
  10 pipelines (first pass alone, clean run: 138 / 25; before both: 228 / 115), every one a unit's, a name plate's or a fade's first time.
- The deck cut worn where it falls was seen in the Haunted House with `--flags=EW_CUT_WEAR_ONLY_COVERED` (dev: an open house of floors takes the city's
  path): 748 looks over the board dressed once, the picture the same as the worn cut's (/mnt/project-files/fight-freeze-20261130/pass2_*). The fully
  loaded city crashes the cloud browser; a fight struck while the city still loads is a COPIED room and keeps the old cut (1,611 looks dressed).

## THE INDOOR CUT + THE SEAT UNDER A ROOF + THE BOX CUT IS READ TOO (2026-12-05, thread "Show indoor fights from inside the building")
mondo: a fight inside a Disaster City building put the camera outside and every unit was its hologram; "if everyone involved in the fight is inside
the building, we just show inside the building"; "i dont want god damn holograms as the default view". Researched in real fights in three shops
(playtest_handover.js `--ground --stop --onlyglb=...`, PLAYTEST_NOTES "THE INDOOR FIGHT PROBE").
- WHY: a shop's roof is a HIDDEN deck (`bridge` row with `hide`), so THE CUT UNDER A DECK only armed when a highway bridge happened to cross the
  24 x 24 board (1 of 3 shops tried); otherwise roof + ceiling stood over every fighter and the x-ray twins (GreaterDepth: drawn wherever ANYTHING is
  in front) showed everyone as a hologram.
- THE SEAT UNDER A ROOF (data.js hqFieldBuild `seats`, map.js `_encounterPlaceSeats`): the same roof slab made every indoor square a two-floor cell,
  and `!c.deck` refused it as a seat: the lead was moved to the nearest open square (10 m out, on the street). A square under a deck with 2 m of
  headroom is a seat now; a body seated under a deck stands on the floor its lead's walker stood on (`lowLevels`; nearestWalkableZ with no wish
  took the TOP floor, the roof). Old rule: `EW_SEAT_NO_DECK`.
- THE BOX CUT IS READ TOO (three-renderer.js `_cutTopAt`, `_cutHides(point)`, `_cutBoxes`, `tallSceneryTopAt`): a box cut answered Infinity, so
  the sight-line fade, THE CLEAR SHOT's blocker boxes and the shot solver (three-camera.js reads both through ThreeRenderer.shotBlockers /
  tallSceneryTopAt) treated what the box had cut as solid. Inside the box a point reads the cut's height now. Old rule: `EW_CUT_BOX_UNREAD`.
- THE INDOOR CUT (`_cutIndoor`, `_cutLateTick`, `_cutIndoorProps`): in a walked-room fight where EVERY live unit stands inside the SAME hollow
  building (THE PROP CHUNKS' footprints), the cut arms as a box over that building (+ CUT_IN_PAD 4 m, so the eaves over the walls go too) at
  the one CUT_M height (THE FIXED CUT below): roof, ceiling, floors above and the walls over 2 m go; the city round it keeps its roofs. Asked on the first battle frames
  (the units are seated then). Placed props inside the box are never given the planes (one look is shared by every copy of a model), the ones on a
  floor above the fighters are hidden for the fight. A room that wears the cut from its build (houses of floors) keeps CUT_M over the box (its
  furniture already wears the planes). Off: `EW_NO_INDOOR_CUT`. Drawing only, each viewer's own: nothing relayed.
- Proof (cloud WebGL): /mnt/project-files/indoor-fight/. Cloud WebGPU fight pictures are black with and without the change (the probe says so).
- NOT done here: the opening view / turn start choosing a heading with no wall (three-camera.js; the shot solver thread took it).

## THE CLEAR OPENING (2026-12-05, thread "Never open a fight facing a wall")
mondo: "i dont wanna be fucking staring at a solid wall that takes up the entire screen ever during battle. especially not as the
view that starts the battle". The fight opened on the walker's own heading (THE ARRIVAL, `_encArrivalFrame`) and every turn started on
the resting heading (`getTurnStartCamYaw`), wherever that put the lens: behind a pergola post, a trunk, a counter, a wall.
- battle.js `_clearOpenPick(focal, yaw, tilt, zoom, subs, tilts, why)`: before the camera goes, sight lines from the lens the board rig
  would stand at (focal, `baseDist / zoom`, the hand orbit's two floors) to each body the frame is about (waist + shoulders on its DRAWN
  feet: `getUnitWorldPos`, `getUnitVisualHeight`) and nine lines through the picture (each stopped short of the board's ground, so the
  floor is no wall). Cost = body hidden² x weight + 1.2 x picture covered² + the turn (0.4 per 90 degrees) + a steeper pitch (opening
  only). A clear view (cost <= 0.06) never moves; else headings every 15 degrees, cheapest turn first, stop when nothing left can win;
  45 ms budget. A lens inside a hill (ground never fades) = everything covered.
- The opening: lead (3), foe (2), up to four allies (0.4), may also look 10 / 20 degrees steeper. A turn start: the unit (3) + the
  nearest foe the viewer SEES within 6 squares (0.8; fog never leaks). Turn starts change the heading only (the pitch stays his).
- three-renderer.js `ThreeRenderer.lensSight(ex, ey, ez, pts)` (`_lensSight`): one raycast a point against the board's groups, or in a
  field fight the fade's pieces near the line (`_occFieldCandidates`) plus the big pieces the fade never touches (`F.big`, as
  spheres, near the line only), never the room whole (RULE #1e). 0 clear, 0.35 a tree, 1 anything drawn. What a cut's planes took
  (THE CUT, THE INDOOR CUT: material clipping planes, `clipIntersection` honoured) and hidden / see-through pieces do not count; bodies
  never count. Warm: about 1 ms a heading on the cloud's llvmpipe.
- Nothing turns while a hand drags or orbits (`state._userPanning` / `_userOrbiting`). Camera is local: host and guest each check
  their own picture (RULE #2: nothing to relay).
- Kill switch `window.EW_NO_CLEAR_OPENING = true`. Probe: `window.__clearOpening` (the last check), `window.__clearOpenLog` (last 20).
- Probe: `playtest_handover.js <room> --openshot=<ms> [--turnshots=n]` (the opening picture + each turn frame, `EW_PROBE_EVAL2`
  read there) and `--repl=<dir>` (holds the fight open, runs `<dir>/in-N.js`, shot-N.png). The probe now parks the mouse in the
  middle of the page: at 0,0 it is an EDGE PAN, `state._userPanning` held true the whole fight and the camera drifted.
## THE FIXED CUT + THE FLOOR, NOT THE ROOF (2026-12-05, mondo)
mondo after the indoor cut: "the walls are changing heights inside the building ... why would they need to recalculate???", "should be the
same everywhere in the game, stop using different rules for sewers", "the tile highlights are showing on the roof instead of on the floor",
"the blood is drawing on the roofs too".
- THE FIXED CUT (three-renderer.js `_cutTick`, `C.fixed`): the cut height is read ONCE when the fight starts (the viewer's own fighters'
  highest feet + `CUT_M`) and never moves again: no easing, no following a unit that climbs, falls or walks. ONE rule for every cut: the
  Sewers / D.U.M.B. / every room with no sky, the box under a bridge, the box over a building. `CUT_M` = 2.0 m (was 3.5 m; the indoor box had
  its own 1.0 m `CUT_IN_M`, gone): a shop's ceiling hangs at 2.9 m, so 3 m left it standing over the far half of the shop (measured: a
  ray down at board (11, 8) met the ceiling at 747 px, the cut at 750). Height override still `EW_CUT_M`.
- THE INDOOR BOX reaches CUT_IN_PAD 4 m past the walls (was 1 m): the back eave over the wall stood uncut outside the box.
- THE FLOOR, NOT THE ROOF (`_fieldDeckGone`): a two-floor cell (a deck over walked ground: every shop's hidden roof slab, a bridge) whose
  deck is above the cut answers its FLOOR to everything laid on "the ground" with no floor named: tileTopY (`_fieldGroundTop`: blood, scorch,
  spell ground hits, pads, deployables, the cursor), the drape sampler with no refY (the move tiles), `_fieldSurfaceY` with no z and no refY.
  A body with an engine z still stands where the engine says. Old rule: `EW_DECK_DECALS_ON_ROOF`. Dev read: `ThreeRenderer.hq.dev.groundTop(x, y)`.
- Proof (cloud WebGL, shop at -299,-217): cut 713 px before, after an attack and after a spell (never moved); move tiles and blood on the
  checker floor; /mnt/project-files/indoor-fight/fixed-cut/. Probe evals: PLAYTEST_NOTES.md "THE INDOOR FIGHT PROBE".

## THE WINDOWED BLOCKERS (2026-12-05, mondo: "why the fuck can hills not fade???"; merged scenery stood solid in front of the fighters)
- The fade ghosts one piece at a time, so whatever a fight cannot pull apart never faded: the fight's own merge (`hq_field_batch`),
  a walked room's merged square that draws a big piece, the instance pass's copies (a ring of trees is ONE InstancedMesh), the
  textured buildings, the big GLBs (OCC_FIELD_TRI_MAX), the backdrops, the ground cover holders (`hq_cover`).
- Now (three-renderer.js `_winTick`, called after each blocker recompute in `_updateActionCamOcclusion`): those meshes stay merged and
  swap to THE GROUND WINDOW's windowed copy of their own look (`_gwWinMat`, cached per look; the hills thread's shader): per fragment,
  what stands IN FRONT of a fighter's body on the lens's line to it is cut away with a dithered edge, nothing else. The ground itself
  (`_ew_hqTerrain`, `_ew_hqGround`, `_ew_hqOuter`, strata, roads) is THE GROUND WINDOW's own, not listed here.
- The list is made where the fight's room is read anyway (`_occFieldBuild`'s big roots, `_fwPiece`'s big pieces or their square's
  merged mesh, `_fwJob`'s instance batches, the walk's `H.inst.group` and `H.cover.cells`, the fight's merge and instance pass as
  their holders grow): no room walk. Each recompute tests the unwindowed ones' world spheres against the lens-to-fighter lines
  (fighters the viewer can see, at most 8); a crossing mesh swaps once and keeps the windowed look until the fight ends (`_winEnd`
  from `_occFieldDrop`, `_fwLeave`, a new `_occFieldBuild`). One swap a mesh a fight: a recording re-records once, not as the camera turns.
- Off: `window.EW_NO_MERGED_WINDOW = true` (thrown in a fight it gives every look back). Readouts: `ThreeRenderer.hq.dev.win()`
  (candidates, windowed, tests), `winCross(maxSquares)`, `winBlock()` (real rays: merged meshes do not ray-test, so it reads nothing on most).
- Probe: `playtest_handover.js <room> --fight=8000 --stop --steps=<file.json>` (new flag: a list of { eval, wait, shot } after the
  fight's picture, an A/B in one page). The camera's `tilt` is from straight down (28 = nearly overhead, 80 = low).
- Cloud, classic: Woods Clearing, tilt 28 yaw 0, a tree crown buried both fighters (holograms only); with the window it opens round
  both bodies (`/mnt/project-files/merged-window/`). 54 meshes windowed of ~900 listed. Disaster City at the spawn: 62 windowed of ~1,680,
  0 errors. WebGPU in the cloud: DEVICE LOST on SwiftShader (no picture); the swap ran with no errors.


## THE SLANTED CUT + THE GHOST ON THE BODY (2026-12-05, thread "Never open a fight facing a wall", mondo: the player in a shop drawn as a hologram)
- Cause found in the Disaster City shop at yaw 330: nothing at the player's square, but the BOX cut (THE INDOOR CUT, also THE CUT UNDER A
  DECK) cut only straight up. A roof 15 px past the box (the shop's eave beyond CUT_IN_PAD, 6.5 m up) stood on the lens's slant over the
  player, so the whole body was its x-ray hologram. Proof: /mnt/project-files/shop-hologram/ (before_yaw330, after_yaw330/150/60).
- THE SLANTED CUT (three-renderer.js `_cutSlantSet`, `CUT_SLANT` 1.4): when THE FIXED CUT's height is read, the box's four side planes
  lean out as they rise (h over the cut -> k*h wider each side). One rule for every box cut, any heading; set once, never moves.
  `_cutTopAt` reads the lean (fade / camera / solver agree), `_cutProgIn` dresses pieces the lean reaches; a placed prop wholly past the
  upright box is never dressed (`_cutPropOut`: its look is shared with copies in the fight's room). Old box: `window.EW_CUT_SLANT = 0`.
- THE GHOST ON THE BODY (`_silAlongSight`): a sprite unit's x-ray twin was pushed LEVEL toward the lens, so under a looking-down lens it
  slid half a body down the screen (a second ghost figure under the fighter). It now moves along the card-to-lens line and lies on the
  body. Old push: `window.EW_SIL_LEVEL`.
- Probe: REPL (`playtest_handover.js ... --repl=<dir>`); a CPU raycast that skips the room must walk `ThreeRenderer.hq.dev.fwHolder()`'s
  scene (the walked room is not in `hq.dev.scene()`), call `THREE.Mesh.prototype.raycast` directly (room pieces have no-op raycast),
  and remember the ray ignores clip planes: check hits against `hq.dev.cut()`.

## THE BOARD WITH NO GROUND (2026-12-05)
Seen on the Shasta ski mountain: a fighter stood 3.6 m over the drawn slope. The walker had been set down (a probe's `--at`) 40 m
outside the room's walked ground, in the trees' wall at its west edge, so `hqFieldFrame` cut a 24 x 24 board with no IN square at all
(`field.seats` all '0'); `_encounterPlaceSeats` found no seat and both sides kept the old spawn rows (row 0 / row 23), on top of the
hidden rock columns. Fix (data.js `hqFieldFrame`, third arg `_moved`): a terrain board with no seat square is laid again ONCE round the
nearest walked square of the room's lattice (console: "the fight's board had no ground under the walker"). Scan: 235 rooms x 5 real
walkable spots = 1,175 frames, none without ground before the fix, so only a walker off the walked ground (a teleport, a landing in a
solid wall) meets it. Probe eval: feet = drawn ground after the fix (606 / 608 px).

## THE FIGHT MEASURES FROM WHERE IT STANDS + THE LOST DEVICE IN THE BEACON (2026-12-18, mondo's PC, Firefox WebGPU, RX 470: Disaster City at about 20 FPS, "got into a fight and the screen froze and went black")
His rows: none from that page (`perf_beacons` 283-284 are the page before it: 60 callbacks a second, `gq.dc` 0, no `vr`, no scene parts =
nothing drawn, standing at the spawn). So the cause was looked for in the cloud (`EW_PROBE_GL=webgpu node playtest_perf.js
site_prebuilt_downtown_streets --at=-357,150 --face=180 --settle=120000 --flags=EW_HQ_NO_SURVEY,EW_HQ_NO_RESIDENTS --post --nodraw --gpucount
--onlyglb='^[a-e]' --fight --fightsecs=40`, about 9 min a run; read its UPLOADS block).
- The fight DID draw the walked room there (`FIGHT START (its scene was laid in 41 ms)`): no copy, no rebuild.
- THE CAUSE FOUND: THE NEAR SHEETS (12-16, `_nsEval`) measure each owner's distance from the frame's camera. In a walked-room fight the
  room hangs under `hq_walked` (moved and scaled onto the board, `_fw.M`), the fight's camera is in the BOARD's frame and the records
  (`_ew_ckSph` centres) stay in the WALK's frame. The two were compared as they were: at the strike the sheets round the fight read as far
  and dropped levels, the sheets round an unrelated spot of the city read as near and went up whole. On a card already at its limit that
  is the out of memory, the lost device and the black screen. Now the camera's place goes through `_fw.inv` first (a person's record too);
  a perspective lens needs no more, a flat lens counts pixels a walk unit (`F * _fw.s`). `ThreeRenderer.nearSheets().fw` counts the
  measures taken that way. Old way: `window.EW_NS_FIGHT_FRAME_OLD`.
- THE UNDRAWN SHEETS (`_tpFrame`) never take the sky of the scene a fight draws (it read `_hq.scene` only, null in a fight).
- THE LOST DEVICE IN THE BEACON: `onDeviceLost` sends the window at once, and every later row carries `dl` = [times lost this page,
  rebuilds, the last reason, s since, 1 = in a walked-room fight]. Read `dl` beside `ge` and `gq.dc` before trusting an FPS.
- NOT seen on his PC. If a city fight still goes black: read `dl`, `vr`, `ns` (ups / downs) and `tp` of the row sent at the loss.
- The master plan's job 10 ("Walk into battle", `docs/plans/implementation/references/Entropy-Wars-transition-audit.md`) is the larger
  change: the room stays in its own coordinates and only the battle layer moves, which removes this whole class of fault. Not started.
Drawing only, each viewer's own: nothing relayed (RULE #2).

## THE STOREY THE FIGHT IS ON (2026-12-24, the giant tree's hive)
- A room with whole floors far over one another in one plan says `terrain.fieldStack: true` (opt-in; today the nest and the Bug Colony's grounds). Its board is only the storey
  the walker stands on: data.js `hqFieldStoreyOf` drops a floor more than `HQ_FIELD_STOREY.far` (8 m) off the walker's feet unless one can walk to it across the board.
  Before, levels were counted from the lowest floor: the hive, 50 m up, was "one level up", the lens hung under its floor and a step off it landed in the nest.
  map.js passes the walker's `y` in `hqFieldFrame`'s first feet row; without a `y` the rule is off.
- THE SEATS (map.js `_encounterPlaceSeats`, every room): on a two-floor square whose columns do not stand yet, the unit keeps the floor it asked for (was: level 0, so a fight
  begun on a deck started on the ground under it).

## THE WALK-IN (perf plan job 10, 2026-12-29: "walk into a battle without the world reloading")
The strike used to leave the walk first (its loop stopped, its canvas hidden), then make the whole fight in one task, then wait for a
250 ms timer to notice that a fight existed and start its loop. Now the walk goes on drawing until the fight is ready.
- **The order** (map.js `_hqEncounterFire` -> `_hqWalkInGo`): the walker and the native slide onto their squares and are HELD there
  (`encounterSnap({ hold: true })`; no input, the room and the camera still run) while the fight is made in steps between drawn frames:
  party, field, match, enemy, units, start, spells, music. A frame gives the launch a third of its own length, 6 ms at least, so a slow
  machine takes more steps a frame and the fight comes no later. Free time goes to `_hqWalkInPrep` (the mask files of the room's big groups).
- **The steps**: `_hqEncounterSteps` is `_hqEncounterStart` as a generator; `_msConfirm`'s encounter branch and battle.js'
  `showBattleLoadingScreen` push theirs on `window._ewWalkIn` (`W.push(name, fn, last)`; `last` waits for the slide). With no walk-in
  open every piece runs at once, as before. While it is open `render()` only marks the page dirty: the fight's page is drawn once.
- **The cut** (`_hqWalkInCut`, called in battle.js `_afterVSSplash` before the leap-in): title layer off, walk parked, fight's loop on, in
  ONE task: `window._ewThreeAutoActivate()` is the old timer's own body. The fight's camera starts from the walk's camera read at the cut.
- **The party's leap-in plays every time.** It needs a drawn fight, which used to arrive up to 250 ms too late. (A quest fight that starts
  with no strike takes the old way, its portal's leaps are as they were.)
- **Who takes it**: a strike whose fight is drawn in the walked room (`ThreeRenderer.hq.walkInOk`). A ball world, a voyage, an area board,
  a scene replay, a quest start with no strike: the old way. A CPU or PvP match never opens a walk-in. Off: `window.EW_NO_WALK_IN`.
- **A launch that fails** before the match exists goes back to the walk where it stood (`_hqWalkInAbort`); after, the old way out.
- **THE FAR SQUARES STAY PUT** (three-renderer.js `_fwFarChunks`): laying the room on the board wrote a world matrix on every piece of
  the city, and again on the way home. A chunk farther from the board than the fight reads keeps the walk's matrices and is placed the
  frame the fight's camera first looks at it (`_fwFarIn`); one never looked at goes home as it stood. Lamps are placed at once wherever
  they hang. The way home logs "N of M far chunks never touched". Off: `window.EW_FW_CARRY_ALL`.
  Rule for new code: a mesh in a far square carries the WALK's `matrixWorld` in a fight until the camera looks at it, so never read its place
  without checking `_ew_fwFar`. The fight's own read of the room (`_fwJob`) skips those squares whole (same reach:
  875 floors, 254 props, 1,112 big pieces with and without them).
- **THE SAME SQUARE TWICE** (three-renderer.js `_activateBody`): the fight's scenery is built again only when its key moves (room + the
  window's corner), and the walked room goes home after a fight, so a second fight on the same window stood in the bare sky (a green
  screen in the city). A fight that starts with a walk parked and no room hung now always builds it. PROBE LESSON: ten fights with the
  drawing switched off all "passed" with this bug in; look at `ThreeRenderer.hq.dev.fw().on` and at the picture of EVERY fight.
- **The grid costs less** (data.js; the boards are the same, seven spots hashed before and after): `hqFieldFixedCells` skips the props
  that cannot reach the window, `hqEncounterSeats` picks without sorting every free square, the register uses the strike's own raster.
- **The seats keep their own floor** (`_encounterPlaceSeats` `ownY`): each side's lead, and each of the native's group, takes the floor
  nearest its OWN feet; before, everybody asked for the walker's.
- **THE SQUARE'S OWN FREE SPOT** (`_hqSpotFree`, in `_hqGoTo`): a square the board allows can have its centre inside a pillar (nine under
  the highway). The feet get the nearest point that can be walked from: same square first, then to 8 m, same floor. Off: `window.EW_NO_SPOT_FREE`.
- **The field before is let go** (`_hqFieldRelease`): every strike left its window's record in four registries for the session.
- **Not done, on purpose**: the room is still laid under a holder in the board's own frame (`_fw.M`). Turning that round (room in its own
  metres, battle layer moved) touches every world-space look the fight has: fog, outlines, lamps, wall cuts, shadows.
- **Probe**: `playtest_handover.js <room> --replwalk --repl=<dir>` runs scripts in the page from the walk (`in-N.js` -> `out-N.json` + picture);
  `EW_PORT` picks the server. `window._ewWalkInLast.log` = [step, ms after the strike, ms it took].
Story fights only, against the CPU: nothing relayed (RULE #2).

## MATCH THE ROOM (perf plan job 11, 2026-12-29: a fight keeps the light, the hour and the walls of the room it began in)
Nothing here is a new look: the fight reads the numbers the walk already uses.
- **THE FIGHT WEARS THE WALKED TWIN'S LIGHT** (three-renderer.js `_fieldWalkedRoom`, `_hqKeyRigOf`; in `_fieldGroundDress`). Room 64 is
  walked as `training` (joined to the ring, so it wears the hall's rig) and fought as `training_hall` (joined to nothing). The fight's main
  light came from the other side (az 124, the walk 330), colder and weaker (hemisphere 0.485 against 0.78, key 0.34 against 0.42), so every
  shadow turned round at the switch. A board cut from a room that is walked under another id names it: data.js `room.walkedAs`. A story
  fight in any other closed room that is built again reads its own walk rig. A PvP board nobody walked keeps its own. Off: `EW_FIELD_OWN_RIG`.
  In that brighter light the pale home-ground tint bleached the mat to the white of its grid lines (WebGPU; the squares carry a perk, so the
  tint stays): `_zonePaint` draws it deeper (colour x0.4) with less glow (x0.35) while `_fieldWalkLit`. A Room 64 PvP match wears both too.
- **THE HELD HOUR** (`_fieldCycle.held`, `_fieldCycleRigMake`). The round's half (day / night) is a 0 or 1; dusk is neither, so a fight struck
  at 19:30 was graded as full night and its sky lost the sun, the moon and the horizon glow. `dark` is now what the walk's own hour says,
  and the sky keeps the walk's sun, moon and dusk; the turned round eases to the battle's fixed pair and back. Off: `EW_FIELD_DUSK_OLD`.
- **THE SCENE KEEPS THE ROOM WHOLE** (`_cutTick`). The cut (walls and ceiling 2 m over the feet) ran under the ambush scene too, so Kit's
  door opened under a blue sky. While `EWScene.on` in a closed room the cut rests; the fight's first picture has it back. Off: `EW_CUT_IN_SCENES`.
  The ceiling (`_fieldGroundTick`) stays whole in a scene too: its fade by eye height read the battle's own parked camera, high over the roof, not the scene's, and so did the sight-line fade; both rest while a scene plays (follow-up PR, token 20261229-matchroom-02-cors).
  On WebGPU a copied room's cut is now ONE shared value (`_ewNodeClip`, `_ew_cutOne`), as the walked room's is; read per object, a held
  recording kept the height it was made with, so some of Room 64's walls came back and some stayed cut (in the fight one stayed whole).
- **THE PLANTED FEET** (`_hqStridePace`, `_hqStrideRate`). A scene walk was paced as a share of the walk clip's BATTLE rate (2.05), so a body
  moving at 1.25 m/s took steps for 2.8 (the player) or 2.0 (Locke, one fixed rate for everyone else). The pace is now measured once
  a body off its own planted feet (about 1.53 m/s at rate 1 for the shared walk) and the clip runs at speed / pace. Off: `EW_SCENE_FEET_FIXED`.
- Not changed: the tactical view's cut and the blue backdrop round a cut room; contact discs under the copied room's desks (the matched views
  do not call for them); the walk's own rigs; PvP boards.
- Probe: `playtest_orientation.js` with `EW_PROBE_GL=firefox` now opens the WebGPU renderer. One browser at a time (two + the server ran out of memory).

## THE ROAD UNDER A ROAD (2026-12-29, mondo, on fights on the lower road "still seen through the bridge deck": "Yes fix that")
- WHY: Disaster City's highway bridges are drawn by the highway's own model, so their `bridge` rows (`dc:hw:deck2`, `dc:hw:deck6`) are `hide`,
  the mark a shop's roof slab wears; THE CUT UNDER A DECK passes hidden rows over, so the deck stayed and the fighters were holograms.
- three-renderer.js `_cutUnderRoad`: in a walked-room fight, when one of the VIEWER'S OWN live fighters stands on the lower floor under a hidden
  deck that is no building's roof, the cut arms over that deck's footprint + `CUT_ROAD_PAD` 1 m, upright (no lean: `_cut.road`), at the one CUT_M
  height. The deck, what stands on it and its pillars' tops go; the buildings beside keep everything. Asked at the arm and, on a two-floor
  board, a few times a second after (a fighter who walks under the deck later). A fight ON the deck is not cut.
- THE COST: the board's leaning box dressed 1,323 looks for it (the first fight's long frame three times longer in the cloud); the footprint asks
  only what reaches the deck's underside, a batch of copies by its copies' own places (`_cutRoadCopyIn`).
- Never an enemy's place (fog), drawing only, nothing relayed. Off: `window.EW_NO_ROAD_CUT`.
