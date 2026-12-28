# Notes: hq-building-rooms

Moved verbatim from CLAUDE.md on 2026-09-24 (sections in original order). HQ rooms, floors, wings, gallery, seams, directory map, floor plans.
Append new notes for this system at the end of this file.

## ROOM 86 + ROOM VARIANTS (HQ plan 7.4 / 5.1) — added 2026-09-11
`DOOR_HQ.rooms.cafeteria` (data.js) is THE CAFETERIUM, a `kind: 'box'`
room off the ground ring at 75° (`central_egress.doors` id `cafeteria`,
`leaf_saloon`; the hall's break nook moved in). Counters: `notice` →
`_mountLeaderboard`, `till` → `_goToShop` (map.js's counter panel reads
the counter's `verb`). `npcSpots` = the roster on break; **`onlineSpots`**
= one anonymous D.O.O.R. agent per online player besides you
(online.js `_updateCounterUI` publishes `window._ewOnlineCount`;
three-renderer.js `_hqSpawnPopulation` seats them; `EW_HQ_ONLINE = n`
forces a crowd). Two new procs in `_hqProcBuilders`: `notice_board`
(wall, `depth`) and `mobius_bar` (the after-hours counter, `block`).
**VARIANTS**: a sheet room may carry `variants: { <id>: { when: { hours,
p }, label, sub, why, door, shell, drop, add, counters, agents, npcSpots,
onlineSpots, lines, spawn } }`. `hqRoomBase(id)` is the sheet
(`DOOR_HQ.roomsBase`); `hqVariantRoll(id, profile, { force, now })` = the
clock, else a roll seeded by `profile.door.hq.variantSeed` (set once per
profile in map.js `_hqRecordVisit`) + the day + the visit count;
`hqApplyRoomVariant(id, vid)` SWAPS `DOOR_HQ.rooms[id]` for the merged
copy (same `roomNo` / `kind` / `doors`) and re-plates every door whose
action leads into the room (`d._base` keeps the sheet's plate; `null`
restores); `hqRollRoomVariants(profile, opts)` does every room and is
called from map.js `_hqEnter` on a FRESH arrival only. Dev:
`?hqvariant=after_hours` / `window.EW_HQ_VARIANT` (`none` = the sheet).
Every reader goes through `DOOR_HQ.rooms[id]` — never cache a room
object across visits. doorhq.test.js guards the room, the roll, the
apply / restore and the source sites.

## ROOM 247 + FORM 365 + THE PUNCH CLOCK (HQ plan 7.4 / 7.9) — shipped 2026-09-11
`DOOR_HQ.rooms.clockroom` (data.js) is THE CLOCK ROOM, a `kind: 'box'` room
off the ground ring at 225° (`central_egress.doors` id `clockroom`,
`leaf_frosted`, between MEDICAL and RECORDS). Three counters: `form365`
→ `overlay: 'form365'` (map.js `_hqForm365Html`), `punch` → `overlay:
'punch'` (`_hqPunchHtml`), `codered` → the hall's Code Red panel. Three
procs in `_hqProcBuilders`: `world_clocks` (SHASTA · GIZA · LOCAL · CERN ·
THE MOON, none agree), `punch_clock`, `form_sheet`; every `wall_clock` in
the room hangs at its own height. **FORM 365 = Daily Office Operations
Requirements** (data.js, the block after `hqCodeRed`): `DOOR_HQ.dailyOps =
{ pay: 120, allBonus: 150, count: 3, force }`; `hqDailyOpsRows` draws three
lines from `HQ_DAILY_TEMPLATES` (site · cond · keys · exits · native ·
strike · delta · codered) seeded by `hqHash(date | employee no | 'form365')`
— the same sheet all day, a new one tomorrow; `hqDailyOps(profile, opts)`
reads progress from `door.hq.dailies` (date-matched); `hqDailyRowMet(row,
ev)` is the rule per template (lines that say WIN need a win); battle.js
`commitAchProgress` calls `hqDailyOpsJudge(p, ev)` AFTER the Code Red
commit (so a cleared Code Red counts), credits Hazard Pay locally
(`creditLocalGold`), sets `window._lastHqForm365` for the result stamp
(`_stampHqSite` → `.drs-site.form365`), and logs a 📋 line. Standard matches
only (`kind === 'match'`; MD / campaign never). The strip pill `#hqForm365`
(index.html, `.hq-strip-form`, map.js `_hqFillStrip`) mirrors the count and
opens the sheet (`window._hqOpenForm365`); Room 86's notice board mirrors it
too. Dev: `?form365=site,keys,strike` / `DOOR_HQ.dailyOps.force`.
`hqCanonToday(date)` = the day's canon date. **THE PUNCH CLOCK** = the
login streak: map.js `_hqRecordVisit(null)` (a fresh arrival from Play)
calls `hqPunchIn(profile)` once a day (`door.hq.punch = { last, streak,
best, days }`); `hqPunchClock(profile)` reads it (a missed day → streak 0,
`lapsed`). Viewer-local, nothing relayed (RULE #2). doorhq.test.js guards
the room, the sheet, the judge, the punch and the source sites.

## ROOM 1287 + THE HQ AVATAR (Occam's Barbershop, HQ plan 7.4) — added 2026-09-11
`DOOR_HQ.rooms.barbershop` (data.js) is OCCAM'S BARBERSHOP, a `kind:
'box'` room off the ground ring at 105° (`central_egress.doors` id
`barbershop`, `leaf_glass`, between the Quartermaster and Reception; the
vending machine moved to 98°, a `barber_pole` wall proc hangs at 111°).
**THE CHAIR** (counter `chair` → `overlay: 'barber'`, map.js
`_hqBarberHtml`) is where the officer chooses what they WALK THE BUILDING
AS: data.js `hqAvatarPref(profile)` → `{ mode: 'player' | 'vessel' | 'agent'
| 'race', race?, gender? }` from `door.hq.avatar` (default `player` = the
recruit, the Player cast model); `hqSetAvatar(profile, choice)` validates
and writes it (`door.hq.cuts` counts changes); `hqAvatarLabel(pref)` is the
wording. map.js `_hqAvatar(profile)` reads the pref AFTER the dev override
`EW_HQ_AVATAR` (`'vessel'` still forces the most-played rule); a `race`
whose model is missing falls through to the recruit. Picking = buttons with
`data-avatar` (`player` / `vessel` / `agent` / `race:<race>:<gender>`) →
`window._hqPickAvatar` → save → `ThreeRenderer.hq.setAvatar(av)` swaps
the model IN PLACE (same spot, heading, camera; the `hq-player` rig record
is evicted and respawned — never a room rebuild) → the panel re-renders.
Only declassified races with a rigged, animated model are offered
(`profile.account.unlockedUnits`, `getRace3DModel`, `_DEV_UNLOCK_ALL`).
**THE MIRROR** (counter `mirror` → `_mountReactProfile`) is the ID card;
profile.js `doorCardPortrait` now lets a `race` / `agent` pick lead the
photo (the recruit / vessel modes keep the most-played rule). Procs:
`barber_chair` (floor, `block`), `barber_mirror` (wall, the catalogue
`glow` = its vanity bulbs), `barber_pole` (wall, a canvas-helix stripe
texture cached in `_hqPoleTex`; it does not turn). The in-tray shows a
WALKS AS row. Cosmetic and viewer-local — nothing on `state`, nothing
relayed (RULE #2). This answers HQ plan D13. doorhq.test.js guards the
room, the helpers and the source sites.

## ROOM 111 + ROOM 1984 (The Trophy Case, The Interrogation Room, HQ plan 7.4) — added 2026-09-13
`DOOR_HQ.rooms.trophycase` (data.js) is THE TROPHY CASE, a `kind: 'box'`
room off the MEZZANINE at 290° (`central_egress.doors` id `trophycase`,
`level: 1`, `leaf_glass_exec`, between Bay 6 and the Bureau, directly
over the EMPLOYEE OF THE MONTH board; the frame that hung at 288° moved to
281°). Counter `cabinet` → `fn: '_mountReactTrophies'` (profile.js) =
`_mountReactProfile({ tab: 'achievements' })` — `ProfilePage({ initialTab })`
is the only change to the page; map.js `_HQ_MODAL` maps the new mount to
`_unmountReactProfile` (add any future tab-mount there too or the building
never resumes). **`hqTrophyCount(profile)`** (data.js, on `window`) =
`{ done, total, champs, feats, lines }` off `progress.unlocked` — the ONE
read for the panel's count and the proc's gold. Proc `trophy_case`
(three-renderer.js `_hqProcBuilders`, wall, `glow`): three rows of three
plaques, gold for the first `lines.length` (read once at build). `DOOR_HQ.
rooms.interrogation` is THE INTERROGATION ROOM, a box room off the ground
ring at 255° (door id `interrogation`, `leaf_cell`, between Records and
Bay 1; the frame / extinguisher / boxes there moved to 247° / 262° / 263°).
Counter `table` → `overlay: 'transcript'` → map.js `_hqTranscriptHtml`:
the TRAINING MATCH imitation ledger from battle.js `_ewImitationSnapshot()`
(`total` + `weights` vs `AI_WEIGHT_DEFAULTS`) and a `[data-transcript]`
button that opens `_ewImitationReport()` IN PLACE (never through
`_hqDoAction` — a bare `fn` outside `_HQ_MODAL` leaves the building),
enabled by the new one-liner `_ewImitationHasReport()`. Counter `glass`
has `action: {}` — `_hqCounterPanelHtml` renders its own panel by id. Proc
`steel_table` (floor, `block`, top at 0.76 — tabletop props sit at
`y: 0.76`). Both rooms are viewer-local (RULE #2). doorhq.test.js guards
the rooms, the helper and the source sites.

## ROOM 1111 + ROOM 5150 (Medical as a ward, The Padded Room, HQ plan 7.4) — added 2026-09-13 rev 3
`DOOR_HQ.rooms.medical` (data.js) is MEDICAL, a `kind: 'box'` room behind
the ground ring's hospital door at 210° (`central_egress.doors` id
`medical` — it was a door straight to `_goToCampaign`; the number `1111`
now sits on the ROOM, `hqDoorNo` reads it through). Counters: `desk` (THE
SERVICES DESK) → `_goToCampaign` (Challenge mode); `chart` (THE CHART, a
`clipboard` on the east wall between the two cots) → `overlay: 'chart'` →
map.js `_hqChartHtml`, which reads **`hqMedicalRecord(profile)`** (data.js,
on `window`, beside `hqTrophyCount`) = `{ matches, wins, exits, rate,
healing, dodges, crits, days, leave, condition, tone, note }` off
`profile.career` + the punch clock — the ONE read for the ward; the
CONDITION line is INTAKE / FIT FOR DUTY / UNDER OBSERVATION (exits >
wins) / ADMINISTRATIVE LEAVE (`profile.door.leave` truthy — the story's
hook, nothing sets it yet). Door `padded` (north wall, `leaf_cell`) →
`{ room: 'padded', at: 'egress' }`. `DOOR_HQ.rooms.padded` is ROOM 5150 ·
THE PADDED ROOM, a 3.6 × 3.6 box room: three walls wear the wall proc
`wall_padding` (three-renderer.js `_hqProcBuilders`, front +z, mount
0.1, no block), the fourth is the door's back to the ward; counter `hold`
has `action: {}` — `_hqCounterPanelHtml` renders its panel by id (the
chart's condition row + SERVE IT / NOT TODAY). Both rooms are viewer-local
(RULE #2). doorhq.test.js guards the rooms, the helper and the source
sites. NOTE for tests that read data.js through the vm sandbox: never
`deepStrictEqual` an array from it (a different `Array` realm fails on
identical contents) — compare `.join(',')` or `.length`.

## ROOM 42 + ROOM 1337 (Records as a room, IT, HQ plan 7.4) — added 2026-09-13
`DOOR_HQ.rooms.records` (data.js) is RECORDS, a `kind: 'box'` room behind
the ground ring's wired double door at 240° (`central_egress.doors` id
`records` — it was a screen door with two alts; the number `42` now sits
on the ROOM, `hqDoorNo` reads it through). Counters: `codex` (THE READING
DESK) → `_goToCodex`; `unfiled` (THE CARD CATALOGUE) → `_mountCommunityMaps`
— a MODAL over the paused building (map.js `_HQ_MODAL` maps it to
profile.js `_unmountCommunityMaps`). Door `tapes` (north wall, `leaf_exit`)
→ `{ room: 'observatorium', at: 'projector' }` (the old REPLAY alt, walked;
`_hqGoTo` resolves a counter id in a box room). `DOOR_HQ.rooms.it` is
ROOM 1337 · IT, a box room off the MEZZANINE at 120° (door id `it`,
`leaf_holographic` — `leaf_hollow_core` is the L2 rank leaf, so the plan's
keypad hangs INSIDE by the way out; the round cabinet moved 120° → 113°).
Counters: `library` → `_goToSpellLibrary` (map.js `_spellLibraryBack` now
returns to the building when `_hqHome`, else to Settings), `bench` →
`_launchBalanceSim`, `racks` → `_launchAITraining` — all three in
`_HQ_FN_LABELS`; they leave the building like every page fn. Procs in
`_hqProcBuilders` (three-renderer.js, wall, front +z): `card_catalogue`
(block), `server_rack` (block, `glow`), `keypad`. A counter with a `desc`
and no panel of its own states it (`_hqCounterPanelHtml`, before the fn
button). Both rooms are viewer-local (RULE #2). doorhq.test.js guards the
rooms, the moved prop, the counters ↔ props and the source sites.

## ROOM 360 + THE STAR CHART (The Observatorium, HQ plan 7.4) — added 2026-09-11
`DOOR_HQ.rooms.observatorium` (data.js) is THE OBSERVATORIUM, a `kind:
'box'` room off the MEZZANINE at 240° (`central_egress.doors` id
`observatorium`, `level: 1`, `leaf_holographic`, directly above Records
between Bay 3 and Bay 6; the office locker moved to 232°). A planetarium:
counter `projector` → `_ewReplayLastMatch` (Replay MOVED here from
Records — Records' door `alt` is now `{ room: 'observatorium', at:
'projector' }`; map.js `_hqDoorPanelHtml` renders a door alt with `room`
/ `at` as a `data-room` button) and counter `chart` → `overlay:
'starmap'` (map.js `_hqStarmapHtml`). **`hqStarChart(profile)`**
(data.js, before the Keys block; on `window`) is the ONE layout every
reader shares: a unit disc (x east, z south) in equal wedges in bay
order, Bay 1 at twelve and clockwise, each bay's sites zigzagging from
the rim inward in roster order (seeded by `hqHash(id + '|star')`, never
the clock), joined in that order; every star carries `st` (=
`doorSiteState` on a synthesized `{ action: { mission } }` door:
stabilized / unstable / codered / sealed), `done / total` and `siteRoom`.
Readers: three-renderer.js procs `star_dome` (ceiling Points + the
constellation LineSegments + a number plane per star facing down),
`star_chart` (a wall proc; `_hqStarChartTex` canvas, cached by the lamps
it shows), `star_projector` (the room's light) and `telescope`; the
panel's SVG (`.hq-starmap` / `.hq-sky-*` / `.hq-star` in
styles-base.css). **Point at a star** = `[data-star]` in the panel click
handler (read before `[data-fn]`) → `window._hqOpenThreshold(mapId,
{ star: true })` opens the threshold's OWN door panel from anywhere in
the building (a door synthesized from `DOOR_HQ.thresholds[id]` like the
CROSSING console's, id `chart` so the launch's `doorId` returns you to
the chart post-match); `d.star` adds ◂ THE CHART (`[data-starmap]` →
`window._hqOpenStarmap`). A box shell can be painted down:
`shell.floorColor` / `wallColor` / `dadoColor` / `ceilColor` and
`ceilTile` (metres per ceiling tile) — `_hqBuildBoxShell`; the room's
ceiling is the `void` terrain sheet. `_hqStarColor(st)` is the one
colour rule (green / amber / red / grey). Viewer-local, nothing relayed
(RULE #2). doorhq.test.js guards the room, the layout and the source
sites.

## HQ PLATES = ROOM № · NAME · FUNCTION + THE BATTLE MARKER — added 2026-09-12
Every door / counter / room `label` + `sub` in `DOOR_HQ` (data.js) follows
ONE rule: the plate reads **ROOM № · one name · what pressing E does**
(RECEPTION → VIEW PROFILE, QUARTERMASTER → SHOP, RECORDS → CODEX, MEDICAL →
CHALLENGE MODE, bays → BATTLE MAPS, ring thresholds → BATTLE SITE, the
site room → BATTLE SITE · BAY n, every way-back door → BACK TO THE MAIN
HALL / BACK TO THE BAY, the console → BATTLE SETUP). No second titles,
departments or lore on a plate — lore stays in `desc`. A new door /
counter = a name + its function in `sub`, nothing else. **THE BATTLE
MARKER**: `hqSiteRoom` gives every playable site room a counter `battle`
at the board centre (`proc: 'battle_marker'`, `verb: 'BATTLE'`, `overlay:
'crossing'` — the same terminal as the console, post-match returns you
there); three-renderer.js `_hqBuildBattleMarker` draws the beacon on the
centre cell's top, `_hqTickWorld` spins it. doorhq.test.js checks both.

## ROOM 1 (Reception as a room, HQ plan 7.4) — added 2026-09-14
`DOOR_HQ.rooms.reception` (data.js) is RECEPTION, a `kind: 'box'` room
behind the ground ring's window door at 120° (`central_egress.doors` id
`reception` — it was a door straight to `_mountReactProfile`; the number
`1` now sits on the ROOM, `hqDoorNo` reads it through). Counters:
`window` (THE INTAKE WINDOW) → `_mountReactProfile` (the ID card — the
callsign and the desk are still edited there); `laminator` (THE
LAMINATOR) → `overlay: 'intake'` → map.js `_hqIntakeHtml`, which reads
**`hqIntakeCard(profile)`** (data.js, on `window`, beside
`hqMedicalRecord`) = `{ onFile, status, tone, note, empNo, callsign, desk,
clearance, rank, issued, photo, visits, days, reissues, fee, feeCharged,
serving, ticket, queue }` — the ONE read for the sheet, the dispenser
panel and the sign; `ticket` (NOW SERVING) has `action: {}` —
`_hqCounterPanelHtml` renders its panel by id (the sign = the first half
of the employee number, the ticket = the second, AHEAD OF YOU = the gap).
Procs in `_hqProcBuilders` (three-renderer.js): `now_serving` (wall,
front +z, `glow`; the digits are a `_hzTextTex` plane keyed by the ACTIVE
profile's number at build, `000` without one) and `laminator` (a
tabletop proc — place it with `y` = the desk top, `foot` 0). The hall's
intake wedge at 128° is untouched (the window from the hall side).
Viewer-local (RULE #2). doorhq.test.js guards the room, the helper and
the source sites. `HQ_LOST_CARD_FEE` (86) is never charged — a number the
sheet prints, not an economy hook.

## THE BUREAU OF CONTINUITY + THE MOTTO PLAQUE (the reality barometer, HQ plan 4.4) — added 2026-09-15
**THE MIDDLE MOTTO'S WORDING (mondo 2026-12-08):** "DON’T OPEN. OBSERVE & REPORT." (was "DON’T. OPEN. OBSERVE. REPORT."); data.js `HQ_MOTTO_FORMS[1]` + the plaque's fallback in three-renderer.js. The D.O.O.R. social art uses the same words.
`DOOR_HQ.rooms.continuity` (data.js) is THE CANON OFFICE, a `kind: 'box'`
room behind the mezzanine's house door at 315° (`central_egress.doors`
id `continuity`, `leaf_suburban_house`; the gate — GATEKEEPER + 24 Keys —
stays ON THE DOOR, and so does the number `№ — CONTESTED`: the room wears
no `roomNo`, `hqRoomNo('continuity')` reads the door's through). Two
by-id panels (`action: {}` → map.js `_hqCounterPanelHtml`): `plaque` (THE
MOTTO PLAQUE) and `notices` (CANON NOTICES). **THE BAROMETER** (data.js,
right after `hqCornerInspection`; all on `window`): `HQ_MOTTO_BANDS` maps
the CHAPTER BAND to a form of `HQ_MOTTO_FORMS` — until the story track
(4.1) lands the band is the clearance: L1–L2 → 0 DO OBSERVE OTHER
REALITIES · L3–L4 → 1 DON'T. OPEN. OBSERVE. REPORT. (the one orientation
taught; `hqCornerInspection` still prints it) · L5–L6 → 2 DO OPEN OUR
REALITY (MASTER A7). **`hqMottoBarometer(profile, opts)`** is the ONE read
(`{ idx, form, forms, band, act, tone, level, title, source, taught,
drift, changed, previous, remembered, reading, note }`); `profile.door.
mottoForm` (the story hook — map.js `window._doorSetMotto(n)`, null =
follow the band) beats the band, `opts.force` (dev: `?motto=n` /
`window.EW_HQ_MOTTO`, read through map.js `_hqMottoForce()`) beats both.
**`hqMottoObserve(profile)`** is the ONE write — map.js `_hqRecordVisit
(null)` calls it on every fresh arrival and files today's reading in
`door.hq.motto = { form, since, remembered: [{ form, until }] }`: a
wording the plaque no longer reads goes on the REMEMBERED list (one per
wording, never the current one) — the Mandela effect is the player's
alone. **`hqCanonNotices(profile)`** = the Bureau's board, GENERATED
(never stored): the motto (STANDING, or RETCON when it changed since your
last visit), one CORRECTION per remembered wording, the WORDING notice
when the story set the form, the ladder, the floors (no 13), Bay 6, the
front door, H-Wing, today's cleared Code Red, Room 86 after hours.
Readers: the plaque proc `motto_plaque` (three-renderer.js, after
`wall_plaques`; reads the barometer AT BUILD — a room is rebuilt per
entry — texture cached per form as `hq_motto_plaque_<idx>`), the two
panels, **the Bureau's DOOR panel in the hall** (the motto + the top
three notices, readable at ANY rank — "canon notices on the Bureau's
door"), and the LOADING CARD (`#hqLoadMotto`, `.hq-load-motto` — A7:
posters, plaques, loading screens). Viewer-local, nothing relayed (RULE
#2). doorhq.test.js guards the room, the helpers and the source sites;
hq-floors.test.js dropped its "the Bureau's door waits" exception. The
notices' copy is Claude's DRAFT (A15 — the user rewrites).

## THE FOURIER FOYER (the front door, HQ plan 7.4's last row) — added 2026-09-15
`DOOR_HQ.rooms.foyer` (data.js) is THE FOURIER FOYER, a `kind: 'box'`
vestibule SOUTH of the hall behind the ground ring's revolving door at
195° (`central_egress.doors` id `foyer`, `leaf_revolving`, wide — the
one free stretch of the lower wall, between the Training Room and
Medical; the cooler moved 196° → 204°, the round picture 188° → 186°).
No `roomNo` (a foyer; the register skips it). Doors: `egress` (north,
the same revolving leaf) → `central_egress@foyer`; `street` (south,
`leaf_entrance`) → `fn: '_hqExitToMenu'` — the strip's EXIT as a door,
the street IS the main menu (labelled in map.js `_HQ_FN_LABELS`; one
home). Counter `inspection` (CORNER INSPECTION, `action: {}`) → the by-id
panel in `_hqCounterPanelHtml`, which reads **`hqCornerInspection
(profile)`** (data.js, on `window`, beside `hqIntakeCard`) = `{ onFile,
empNo, callsign, corners: 4, angle: 90, verdict, tone, visits, days,
streak, punched, date, canon, motto, mottoForms, note }`; `HQ_MOTTO_FORMS`
= MASTER A7's three forms (the seal does NOT carry the motto — the
barometer is the Bureau's plaque, 4.4). Procs in `_hqProcBuilders`
(three-renderer.js, the Phase 8 block): `door_seal` (a 3.6 m canvas
decal, cached — the department's name + the Customs & Admissions slogan
round the rim, a door in a square in a circle), `doormat`,
`umbrella_stand` (block). **THE ARRIVAL**: map.js `_hqEnter({ from:
'play' })` lands in `_hqArrivalRoom()` = the foyer (spawn just inside the
front door, facing the revolving door) unless `?nofoyer` / localStorage
`ew_hq_foyer='off'` / `window.EW_HQ_NO_FOYER`; returns, walks, `opts.room`
and the dev entries land as before; the Code Red doorbell rings in the
foyer too. Viewer-local (RULE #2). doorhq.test.js guards the room, the
helper, the ration (the foyer's two faces of one door) and the source
sites.

## THE PENTHOUSE + ROOMS 4C + 8 (the elevator rides, HQ plan 5.4 stage 1 / 7.4) — added 2026-09-14
`DOOR_HQ.rooms.executive` (data.js) is THE PENTHOUSE, a `kind: 'box'` lobby
behind the mezzanine ELEVATOR at 0° (`central_egress.doors` id `elevator`,
`proc: 'elevator'`, KEYHOLDER + 12 Keys — the gate is that door's, the lobby
wears NO `roomNo`: it is a floor and the register skips it). The way down
is the car on the lobby's south wall (a box-room door with `proc:
'elevator'` and no leaf; never gated) → `{ room: 'central_egress', at:
'elevator' }`. Counter `floorpanel` has `action: {}` — `_hqCounterPanelHtml`
renders its panel by id (the elevator door's `floors` as chips, M and PH
lit, `M ▸ DOWN` = a `data-room` button). Two doors off it: **`rooms.corner`
= ROOM 4C · THE CORNER OFFICE** (east wall, `leaf_glass_exec`): counters
`intray` → `overlay: 'intray'` (the SAME case-file sheet as Room 101 —
the closet stays yours and keeps the rank door; 4C's door is never
`rankDoor`), `plaques` → `_mountReactTrophies`, `view` (`action: {}`) →
the by-id panel: one row per bay, `hqSiteMastery` summed over its
thresholds. **`rooms.pool` = ROOM 8 · THE INFINITY POOL** (north wall,
`leaf_glass`): the FIRST hand-authored OPEN room — `shell.open: true`,
`edge: 'low'` (the parapet), `shell.sky` = a hand copy of the
`prebuilt_heaven` env row (doorhq.test.js diffs tint / fog / scenery
against `EW_MAP_META` — edit both or the test fails), `apron: 'cloud_2'`,
terrain-sheet keys for floor / wall (`_hqTex` falls through to
`TERRAIN_SPRITES`), `shell.lights` = the point lights (an open room has no
fluorescents). Counters `edge` (`action: {}` → the by-id panel: the punch
clock as ON BREAK, the engraved count, the leaderboard button) and
`ranking` → `_mountLeaderboard`; `onlineSpots` on the loungers (Room 86's
rule). Procs in `_hqProcBuilders` (three-renderer.js, after `telescope`):
`floor_panel` (wall), `exec_desk` (wall, `block`, top 0.76 — desk props at
`y: 0.76`), `exec_chair` (floor, `block`), `wall_plaques` (wall; gold per
`hqTrophyCount` at build), `false_window` (wall, `glow`), `infinity_pool`,
`pool_lounger` (seat 0.42, `hqSit` at its x/z), `pool_umbrella`. **RECT
BLOCKERS**: a catalogue row may carry `rect: { hw, hd }` (metres, ROOM
axes — place the prop at `face` 0 / 180) and both prop-blocker sites in
`_hqPlaceProps` pass it through (`_hqBlkContains` already honoured
`b.rect`); the pool is the first. All three rooms are viewer-local (RULE
#2). doorhq.test.js guards the ride, both rooms, the sky diff, the rect and
the source sites. Still open in 7.4: the Fourier Foyer only.

## THE CAR'S WAY OUT — 2026-11-15 (mondo: "once i walk into it i am stuck unless i pick a different floor")
`DOOR_HQ.rooms.car` now has ONE door, `out` (south wall, `proc: 'elevator'`, walk-through). map.js `_hqGoRoom` retargets its
`action` + plate `label` on every boarding to the floor the car was boarded from (`_hqCarFrom`; the door there whose action
leads into the car; the mezzanine when unknown, e.g. the story ride). The floor panel's own row for that floor is a
`▸ STEP OUT` button inside the car (it was a dead YOU ARE HERE chip); a floor on no button (H-Wing, the thirteenth) gets a
STEP OUT button under the rows. Viewer-local (RULE #2). The door's frame covers the south wall's props (car_panel, camera,
certificate) until the car's redesign (same thread) lays the wall out again.

## THE BIG CAR — 2026-11-15 (mondo: "the elevator needs to be bigger ... the camera has no room to show the normal view")
`rooms.car` shell 2.6 × 2.4 × 2.6 → 7 × 7 × 3 m (2 × 2 squares): the 3.6 m walk camera fits behind the walker. The `out`
doors sit centred on the south wall; the floor panel (counter + `car_panel`) is beside them at x 1.9, clear of the door
frame again; camera + certificate on the same wall; two ceiling lights. Every lobby's elevator door now lands at
`car@out` (was `car@panel`): you arrive with the doors at your back. The look (textures, sign, window) = the redesign, pending his OK.

## THE EXPLORATION FLOORS (HQ plan Phase 8 stage 1) — shipped 2026-09-14, local delivery
The elevator is a ROOM: `DOOR_HQ.rooms.car` has no doors — its FLOOR
PANEL (counter `panel` → map.js `_hqFloorPanelHtml`, shared with the
penthouse's `floorpanel`) rides to `DOOR_HQ.elevator.stops` (PH · 3 · M ·
G · B; read through `hqElevatorStops(profile, fromRoom)` — PH wears the
old KEYHOLDER + 12 Keys gate, the mezzanine door is ungated; `window.
_hqCarFrom` = the floor the car was boarded from). Every lobby's
`elevator` door (`proc: 'elevator'`) leads back to `car@panel`. Three
floors + an undercroft on no button (24 rooms, the block after
`training` in data.js; plan §8.2 has the table): **G** THE GARAGE (P1,
THE RAMP landmark, the booth panel) + the dock; **B** SERVICES (the
lobby), the kitchen (350, a saloon door UP into the Cafeterium), the cold
room (−18), the laundry (60), Service Corridors A and B, the boiler room
(451), the room at the end, the server room (127, a stair UP into IT);
**B2** the dungeon (24601), the ritual room (333), the sacrifice room
(322, THE ALTAR panel = Form 322), Room X (the `floating_orb`, THE
OBJECT panel); **3** THE ANNEX, the lecture hall (314, THE BOARD panel =
TYPE_CHART), the cubicle floor (9-5, the online shift's `onlineSpots`),
the bathroom (WC), the crawlspace, the locker room (26), the natatorium
(50M), the garden (1618, open under Olympus's sky by hand, the L5 gate →
Room X). Un-numbered rooms are lobbies / corridors (the register skips
them). **SECRET DOORS**: `door.secret: true` = no leaf / lamp / plate; the
renderer hangs a wall slab on a hinge in the shell's tinted wall
(`_hqBuildDoors` `wallMatS`); `hqSecretDoors()` lists the five. **ONE
HOME PER FUNCTION** (plan C-27): every `fn` / overlay has ONE counter or
door in the building (the ID card = Reception's window; the leaderboard
= the hall's board; the shop = the Quartermaster; Challenge = Medical's
desk; achievements = Room 111; the case file = Room 101) — a duplicate is
a by-id PANEL or a prop, never a second launch; hq-floors.test.js fails
on a second home, and no panel carries a YOUR CARD button. **Renderer
rules that came with it** (three-renderer.js): a catalogue proc may carry
`light: { color, intensity, dist, y }` (a PointLight the placer adds,
`HQ_PROP_LIGHT_MAX` 10 per room); a builder that moves pushes a ticker
(`_hq.tickers`, run by `_hqTickWorld`); a shell may say `strips: false`
and `mood.ambient` (a dim room lit by its own props); a placement's
`rect: false` refuses the catalogue rect. The 44 Phase 8 procs live in
`Object.assign(_hqProcBuilders, {…})` before `_hqProcProp`; `parked_car`
is the Sedan (`getRace3DModel('honda civic')`, MODEL_INDEX). **THE PAUSE**
(C-28): P = ESC in the building and the pause menu in a battle (ui.js);
an UNREQUESTED pointer-lock loss is the ESC the browser ate —
`_hqOnLockChange` (`_hqHadLock`, outside `_hqLockStaleAt`'s window) opens
the settings, Strike Mode's `pointerlockchange` (`_strikeLockReleasedAt`)
opens the pause menu. `npm test` runs `hq-floors.test.js`. Unseen live
(RULE #1c): all of it — plan §9 2026-09-14 rev 3 lists what to eyeball
first.

## H-WING (HQ plan 5.5 stage 1) + THE DOOR THAT OPENED THE SETTINGS — 2026-09-14 rev 4, local delivery
**The bug**: after C-28 (the eaten-ESC rule) EVERY door in the building
opened the settings. `_hqEnter` re-appended the shared canvas into the host
on every room entry; appendChild on an element already in the host
REMOVES and re-inserts it, a pointer-locked element removed from the
document loses its lock, and `_hqOnLockChange` read that as the walker's
ESC. Now the canvas / CSS2D layer are appended ONLY when their parent is
not the host, and the room-to-room swap stamps `_hqRebuildAt` (a loss
inside 2.5 s of it is never an ESC). RULE: never re-parent the shared
canvas while it may be pointer-locked; test `parentNode !== host` first.
**H-WING** (data.js `DOOR_HQ.hwing` + eight `rooms.hwing_*`, built OPEN —
the user's rule: build as end-game, lock later; the gates go on
`garage/p2`, `deadend/hwing` and the site back door as `minClearance`):
an H of two 48 m legs + a bar under the facility. Ways in: THE STAIR from
the garage's west wall (P2) and the room at the end's SECOND secret wall
(six secret doors now — hq-floors.test.js). The west leg's EXIT walks
into `site_prebuilt_backrooms@hwing` — **`DOOR_HQ.siteRooms.backDoors
[mapId]`** is a second door row `hqSiteRoom` appends after the way in
(three-renderer.js `_hqBuildSetting` keeps every room door's lane clear
of the setting now, not only the way in); a `room` door is never gated by
a sector lock, so Bay 6 stays sealed (C-12). THE FRACTAL: `hwing_office`
is ONE room behind all eight office doors and its way out lands at
`hwing_w@office_1`; the east leg's far end opens onto `hwing_w@lobby`;
HOME's kitchen door opens onto its own front door. HOME is SCAFFOLDING
(A14 Q5): the hallway only, `house_stairs` to the ceiling, counter `phone`
(map.js by-id panel, ANSWER disabled). Procs: `square_cubicle`,
`house_stairs` (Phase 8 block). Panels: `wingplan`, `phone`. No room in
the wing wears a number (the register skips it; `hqHWingRooms()` /
`hqHWingEntries()`). The wing's plain leaf is **`leaf_coffee`** — never
`leaf_hollow_core` (the L2 rank leaf; doorhq.test.js refuses it). The
car has no H stop (the lobby's elevator door still calls it). `npm test`
runs `hwing.test.js`. Unseen live (RULE #1c): all of it — plan §9
2026-09-14 rev 4 lists what to eyeball first.

## THE GALLERY'S EDGE + ROOM X + THE CAR + THE PLANET IN THE ROOM + THE ISLANDS — 2026-09-16, local delivery
Five of the user's HQ fixes (DOOR_HQ_BUILD_PLAN §9 has the log). **THE
GALLERY'S EDGE**: the third ring's fascia (`_hqBuildRing3`) faced the DRUM
(a `_hqBand` cylinder is FrontSide = outward) and the underside is a sliver
from below, so the rail floated on the stone from the mezzanine and the
floor; it is `BackSide` now + a 0.25 m soffit lip (oxblood between two teal
trims, closed under). RULE: a fascia at a slab's INNER radius is seen from
inside — `BackSide`. **ROOM X**: the door landing (2.4 m in) stood INSIDE
the orb's blocker in a 5 m room = a soft lock (`railing_1m` is `foot: 0` —
it never blocked); `_hqGoTo`'s box landing is clamped to the room's depth
and walked back toward the door until it stands on no blocker, and the
room is 7 × 7 with the orb ring north of centre. **THE CAR**: no `metal_3`
grate (brushed `aluminium` walls / dado), the leaves brushed aluminium
instead of the trim sheet tinted grey. **THE PLANET IN THE ROOM**:
`hqSiteRoom` sets `shell.planet` + `shell.world` for a map whose
`env.world.kind` is `planet`; under `K.hq` the near builder's
`_nrApron({ planet: true })` records craters on `K.planet` (`_nrCrater` /
`K.inCrater` read it), `_nrKit` takes `ctx.hq.keepOut` (the room's doors,
console, props, natives, masts, spawn, finds — hoisted from
`_hqBuildSetting`'s clear zones) and rides on `ctx.kit`; after the build
**`_hqBuildPlanetGround(room, g, K)`** runs `_wdBuildPlanet` + the `_WD_RIM`
builders + `_wdInject` (dissolve off, the shared uniforms pinned grounded,
`_wd.mats` / `_wd.hasGround` untouched — `o.hq`) in the setting group; the
flat floor / apron / skirt wear `_ew_hqGround` and hide when it lands;
`_hq.planet.yAt` is a layer of `_hqSurface`'s box branch (the walker walks
the bowls). Saturn's storm walls + rings come indoors (no `!HQ` gate). Mars
/ Saturn rooms wear the board's own sheet + tint. **THE ISLANDS**: Bermuda
is the open sea — beaches (spawn rows), shallows to wade, the deep, the
treasure island with the X (`dirt_2`) + the chest, a wreck on a rock islet
a side, a sandbar; full map + Δ authored from `ROWS` sheets; the near
builder builds NO sand apron (the sea at `depth: 1` = the board's water
level, beach tongues past the spawn rows, the lighthouse on a rock, palms,
`_nrRocks` `y`). Ship data.js to Render too. Unseen live (RULE #1c).

## THE GALLERY — two floors in ONE box room (HQ plan 9.2 stage 2) — 2026-09-15 rev 20, local delivery
`shell.gallery = { h, side: 'n'|'s'|'e'|'w', w, stairAt: 'start'|'end'|null,
rail }` on a box room (data.js) = a SLAB along one wall at height h, w
deep, a straight closed-string flight at the named end of the strip (its
LOW end at the wall's corner, its foot open at the side; twelve risers over
3.36 m for 2.9 m — `rise` / `run` override) and a banister on the open
edge. three-renderer.js (the block right before `_hqSurface`):
`_hqGalleryFrame(room)` → `_hq.gallery` (set in `_hqEnter` BEFORE the
shell build; s ALONG the wall from its start corner, t INTO the room,
`local` / `world`), **`_hqGalleryAt(x, z, curY)` = THE LAYER** `_hqSurface`'s
box branch reads after the site cell — a number (a tread / the slab), `null`
(a wall: the flight's mass from below, the rail band = 0.15 m + HQ_BODY_R
from the slab or a tread above a step), `undefined` (not the gallery's: off
the strip, or the FLOOR UNDER THE SLAB — a free query, curY null, is always
the floor's); `_hqGalleryFloor` seeds `_hqBlockerFloor` (a jump lands on
the slab / a tread; the portal aim lifts to them); `_hqGalleryAir`
(`_hqAirOK`) and `_hqGalleryCam` (`_hqCamBlocked`) make the slab's volume
and the flight solid; `_hqBuildGallery` draws it (deck in the floor sheet,
underside in the ceiling sheet, trim fascia, solid tread boxes + nosings,
posts + top + mid rail, the sloped rail up the flight, newels) and registers
`_hq.rails` (two runs) + `_hq.ramps` (the flight) for 9.8. **A door on the
gallery's wall STANDS ON THE SLAB** (`_hqDoorFloorY` → `gallery.h`; an
explicit `y: 0` puts it under; a numeric `y` wins) and `_hqGoTo` lands 2.4 m
in at that height. **THE FIX**: `_hqFindTarget` found a box door by the
rotunda's LEVEL, so a box door at a height (this doorway, the stairwell's
`landing` at y 6) was never offered — a box door is found by HEIGHT now
(|Δy| ≤ 1.2). Props stand on the slab with `y: h`, wall props above it with
`mount` from the floor. `stairAt: null` = the door gun's ledge; `rail: false`
draws nothing but the edge stays a balcony. THE FIRST: the Haunted House's
HALL (`site_prebuilt_haunted_hall`, h 5.8): THE LANDING along the north
wall at 2.9 m, the flight out of the east corner, the `stairs` door (→
upstairs, still its own box room) at x 1.0 ON the landing, the
`house_stairs` / banister props retired. Adding a gallery = one `shell.
gallery` row + doors on its wall + `y: h` props; hq-complex.test.js's
landing harness reads `_hqDoorFloorY` and its park rule accepts the
gallery's banister / flight. `npm test` runs `hq-gallery.test.js` (THE
CLIMB: a walker climbs the flight and crosses the slab to the door by the
step rule alone). NOT BUILT: 8.4's third ring on the rotunda, natives on
the slab, a gallery on a site / cave room. Unseen live (RULE #1c): the
deck / underside / tread sheets, the sloped rail, the first step onto the
foot from the side, the boom on the landing, the plate at 2.9 m.

## THE THIRD RING (the hall's GALLERY, HQ plan 8.4 / 9.3) + ROOM 345 · THE BERMUDA TRIANGLE (7.7 wave 2 begins) — 2026-09-16, local delivery
**THE THIRD RING**: `DOOR_HQ.rooms.central_egress.shell.ring3 = { h: 3.3,
inner: 20.6, outer: 24, thick: 0.35, railH: 1.05, stair: { from: 278, to:
312, rIn: 22.6, steps: 20 } }` (data.js) — a second ring slab 3.3 m over
the mezzanine (the same radii; `upperWallH` grew 5.4 → 6.6), ONE curved
flight off the mezzanine's walkway whose MASS stands on level 1 in that
arc (nothing else may stand there — doorhq.test.js checks doors and
props). The key is `ring3`, NEVER `gallery` (that is the box room's
two-floor slab). Doors / props / spots with **`level: 2`** stand on it:
the four EXPLORATION doors (engineering 90° · it 120° · observatorium
240° · executive 315°) — the mezzanine keeps the bays + the elevator
(hq-suites.test.js: 11 / 6 / 4). three-renderer.js: EVERY rotunda level
reader goes through **`_hqLevelY(S, level)` / `_hqLevelR(S, level)` /
`_hqLevelOf(S, y)`** — never write `level ? S.wallH` again
(hq-ring3.test.js refuses it); the ring is a LAYER read FIRST in
`_hqSurface`'s rotunda branch (`_hqRing3At(x, z, curY)`: a tread from
either level, the slab only for a walker already up there — a FREE query
is never the ring's — the rail band from the slab side, undefined over
the void), a mass in the air (`_hqRing3Air`) and a wall to the boom
(`_hqRing3Cam`); `_hqBuildRing3` (end of `_hqBuildShell`) builds the slab
cut over the flight's band + the strip inside it, the rails, the flight;
the rail joins `_hq.rails`. map.js's directory says THE GALLERY ·. The
car has no gallery stop. `npm test` runs `hq-ring3.test.js` (THE CLIMB by
the step rule alone). **ROOM 345 · THE BERMUDA TRIANGLE** (`prebuilt_
bermuda`, Hollow, `near: 'bermuda'`, tier 2): the 7.10 checklist end to
end — the board is TWO right triangles of `desert` shoal meeting at a
`deep_water` hypotenuse (NE → SW), a two-tile SANDBAR at the centre (on
the Δ it IS the nexus tiles (3,4) / (4,3) — the forge's two routes), the
corner buoys (floor torches), a `sea` motion at HALF the Dutchman's pace
(speed 2.5 — motion-maps' ≥ 5 rule is the three travellers' only; the
movers list is pinned there), the storm from round 3; the site room on
the Dutchman's moat recipe in daylight; `_NR_BUILDERS.bermuda` (before
the MOVING MAPS block) = the sand apron, the streaming sea, the
LIGHTHOUSE (`_hzLighthouse` scaled to the build's tile — it reads
CONFIG.tileSize) at the NW corner, the lantern BUOY + the ∠ 90° plate at
the SE. **THE WEIR**: `links.weir_bermuda` (route `deep`, a `pool` way
FREE at both ends — Room 8's west parapet corner, whose loungers moved
south for the landing, and the Triangle's north strip). Two tapes
re-homed (sacrifice / orb → 345; the hundred stays a hundred);
delta-maps.test.js expects 39 Δ boards. NOT BUILT: the waterspout,
Flight 19's flyover, the yacht as the quay, the HUD compass. Next in 7.7:
Tartaria, then the Tesseract. Unseen live (RULE #1c): all of it.

## THE SUITES (HQ plan 9.3 "the crowding" / C-27) — 2026-09-15 rev 9, local delivery
A DEPARTMENT gets ONE hall door onto its own LOBBY; its rooms hang off
that. Three new hand-authored box rooms in `DOOR_HQ.rooms` (data.js, the
block right after `padded`), each wearing **NO `roomNo`** (a lobby — the
foyer and the penthouse are the precedent, so `hqRoomRegister` skips it):
**`medwing`** · THE MEDICAL WING behind the ground ring's hospital door at
**210°** (`ward` → Room 1111, `interrogation` → Room 1984; Room 5150 stays
behind the WARD's own cell door), **`recwing`** · THE RECORDS WING behind
the wired double door at **240°** (`records` → Room 42, `clockroom` → Room
247) and **`execwing`** · THE EXECUTIVE SUITE behind the mezzanine's house
door at **315°** (`trophycase` → Room 111, `continuity` → the Bureau).
The ground ring is 13 → **11** doors (225° and 255° are free wall), the
mezzanine 11 → **10** (290° free). **THE RULE a suite keeps**: every moved
room's own `egress` id, leaf, `wide`, counters, cast and NUMBER are
untouched — only the FAR END of its way out moved (`central_egress@<id>`
→ the wing), and the three hall doors keep their ids (`medical` /
`records`, plus the new `executive`) so a remembered landing still
resolves. **THE BUREAU'S GATE AND ITS `№ — CONTESTED` STAY ON THE
BUREAU'S OWN DOOR** (GATEKEEPER + 24 Keys), which now hangs on the
suite's north wall: the suite is ungated, so a recruit walks it, reads
the notices and does not go in; `hqRoomNo('continuity')` still finds the
number (the helper scans every room's doors). A lobby LAUNCHES NOTHING
(C-27) — doors, a bench and a rail; THE PARK RULE is met with a
`railing_1m` run in each (the ramp waits on 9.8). The one non-data
change: map.js's door panel reads `d.id === 'continuity' || d.id ===
'executive'`, so the canon notices are still readable from the hall at
any rank (rev 2's promise). `npm test` runs **`hq-suites.test.js`** (the
lobbies + the register, one hall door per department + the freed angles +
the door counts, full reversibility, the gate + the number, C-27, and the
PRODUCTION landing on all nine lobby doors). Adding a suite = a lobby
room + re-point the rooms' `egress` far ends + a row in the test's
`SUITES` table. Unseen live (RULE #1c): all three lobbies, the two house
doors in the executive suite, the landing through a WIDE door in a small
box room.

## THE SEAMS THAT ARE NOT DOORS (HQ plan 9.3 `way`, the first two) — 2026-09-15 rev 6, local delivery
A `DOOR_HQ.links` row may carry **`way: '<kind>'`** instead of a `leaf`:
the seam is an ENTRYWAY OBJECT, not a door. **`DOOR_HQ.ways`** (data.js,
before `links`) is the catalogue AND the gate — `{ verb, sub, sfx, w, h }`
per kind; `hqLinkDoors` holds back a `way` it does not list, and one
unsupported end holds the WHOLE link back (never half a seam). Shipped:
`wardrobe` (upstairs in the Haunted House, east wall z 0.4 ⇄ Camelot's
north wall x −5 — the user's Narnia) and `well` (FREE in the cellar's floor
at (−2.6, 1.6) facing east ⇄ Hollow Earth's north wall x −5). A link end is
a wall end (`wall` n/s/e/w + x|z) or **free** (`wall: 'free', x, z, face`
= the heading its opening faces); an end may override the wear with its
own `leaf` (a plain door back) or `way`. Reads: `hqLinkEndOk`,
`hqLinkEndWear` (on `window`). The generated door row wears `way`, `leaf:
null`, the kind's `sub`, the link's `why` / `note`. **Renderer**
(three-renderer.js): `_hqBoxWall(room, 'free', spec)` returns the same
{ wx, wz, nx, nz, yaw } record off the object's own plane, so the scan,
the press-in, `_hqGoTo` (lands 2.4 m in front, facing AWAY — you climb
OUT of the wardrobe) and `_hqCamInDoorway` need nothing; `_hqWayBuilders
[kind](U, { free, cat, door, room })` → `{ g, motion, ow, oh, plateY }`
in the door's local frame (+Z into the room), `_hqBuildWay` places it and
pushes a door record (`way`, no lamp — `_hqLampApply` guards `lens`) with
`motion = { mode: 'way', tick(k) }`, driven by `_hqTickDoors` when the
walker stands at it; the press-in fires at 0.55 like a swinging leaf.
map.js: the prompt reads `DOOR_HQ.ways[kind].verb` (`_hqWayCat`), the room
change plays the kind's `sfx`. audio.js: `wayCreak` / `wayWell` recipes
(quiet; the buzz stays muted). **Adding a kind = a `DOOR_HQ.ways` row + a
builder in `_hqWayBuilders` + a link row** — hq-world.test.js diffs the
catalogue against the builders, runs every builder on a stub scene, and
checks both ends, the plates, the sounds and the production landings. The
other eight kinds in the plan's table (mirror · pool · painting ·
fireplace · phonebox · screen · train · closet) are not built. Viewer-local
(RULE #2). Unseen live (RULE #1c): the objects themselves.

## PHASE 8 STAGE 2 — TWO MORE FLOORS: 2 · THE WORKS + 4 · THE LABS (HQ plan §8.6) — 2026-09-15 rev 14, local delivery
Eighteen hand-authored box rooms in `DOOR_HQ.rooms` (data.js, the block
right before THE HAUNTED HOUSE COMPLEX), two new stops on the car
(`DOOR_HQ.elevator.stops`: `4` above 3, `2` between 3 and M — seven; the
car panel proc lights whatever the stops list). `hqStage2Rooms()` lists
them by floor. **2 · THE WORKS** (`works`): Room 1000 `warehouse` (belts
`conveyor` / `conveyor_z` with leaves riding them, `robot_arm`s opening and
shutting one door for ever, `door_stack`s), Room −1 `incinerator`
(`door_furnace`; THE MANIFEST panel = the register's SEALED sites), Room Y
`autopsy` (`autopsy_table` — the parts tagged; `hqDoorParts`), Room ½
`doorgarden` (`planter` + `door_vine` + `grow_lamp`), Room 24/7 `control`
(`monitor_stack` ×3; THE FEEDS panel = `hqSecurityFeeds(curRoom)` — one
row per numbered room, LIVE for yours), Room ? `lostfound` (`lost_shelf`;
THE CLAIMS BOOK = `hqClaimsBook(profile)`), `stairwell`, `tunnel`
(`track_bed` / `platform_edge` / `train_car` / `tube_map` (= `DOOR_HQ.
routes`) / `departures_board`), Room 1893 `carnival` (`bigtop`,
`ferris_wheel`, `carousel`, `fortune_tent`, `high_striker`, `ticket_booth`,
`popcorn_cart`, `festoon`). **4 · THE LABS** (`labs`): Room REM `dreamlab`
(`eeg_rack`, `dream_screen`; THE DREAM LOG = the last roster via
`_ewLoadLastParty`), Room 0dB `tank` (`iso_tank`), Room * `mandela`, Room
9 `upsidedown`, Room 4B `closet4b` (+ `supply` behind the blast door),
Room II `disposal` (`lone_gun`, `garbage_chute`). **RULES THAT CAME WITH
IT**: (1) **a box door may carry `y`** (metres) — it stands at that height
(three-renderer.js `_hqDoorFloorY`; the build, `_hqGoTo`'s landing spot
and the doorway camera blocker read it) — put a platform of blockers
under it (THE STAIRWELL: `stair_landing` at y 5.75, the `landing` door at
y 6; the walker descends three flights of `stair_step` / `stair_step_x`
blockers stacked by `y`, 0.25 m a tread, and DOWN at the bottom lands on
`stairwell@landing` — THE LOOP). For that: a blocker's base is the prop's
own `y` (`y: y0 + (p.y || 0)` at both `_hqPlaceProps` sites) and the step
rule skips a raised blocker only when it is above the floor AND above the
walker (`b.y > y + 1.2 && b.y > curY + 1.2`) — never "fix" that back.
(2) **`flip: true`** on a prop hangs it from the ceiling upside down (a
ceiling prop stands on the floor upside down): `rotation.z = π`, a wall
prop's `mount` measured down from the ceiling, NO blocker (Room 9). (3)
**ROOM DIALOGUE = `say` on an `npcSpots` row** (a line or a list): whoever
stands there — a race-hinted native or the roster draw — says THAT before
any roster line (three-renderer.js `sayOf` → `_hqSpawnCharacter` `line`;
map.js `_hqNpcPanelHtml` reads `t.line` first). The bathroom's spot is
the conspiracy theorist at the sink now; Room X has a watcher, the
cubicle floor a politician. **`clone: true`** on a spot spawns the
walker's OWN vessel (Room II: THE OTHER ONE). Every `say` is Claude's
DRAFT (A15). (4) **a variant with `when: { each: true }`** is rolled on
EVERY entry — data.js `hqVariantRollEach(roomId, profile, n, last)` (the
sheet + every `each` variant, seeded by variantSeed + day + n, never
twice the same in a row), applied by map.js `_hqEnter` on every entry
(`_hqEachN` / `_hqEachLast`, `window._hqMandelaLast` = what you
remember — THE FRAME panel); the visit roll (`hqVariantRoll` /
`hqRollRoomVariants`) skips `each` variants and rooms that have only
them. (5) **Supply Closet 4B's gate is on THE BLAST DOOR** (`leaf_vault`,
`minClearance: 6`), never on the vestibule; EVACUATION is a panel whose
button is a room move to the foyer (`data-room="foyer" data-at="street"
data-evac`) — never a second home for `_hqExitToMenu` (C-27). (6) THE
PARK RULE in every room (a `railing_1m` + a `riser_*` or the stair's own
treads — the test insists). Fourteen by-id panels (`line`, `manifest`,
`parts`, `bed`, `feeds`, `claims`, `departures`, `booth`, `log`, `lid`,
`frame`, `note`, `evac`, `chute`) in map.js `_hqCounterPanelHtml`; 37
procs in `Object.assign(_hqProcBuilders, {…})` "PHASE 8 STAGE 2" (with
`_hqMiniDoor`, the small leaf they share); the garage grew a `tunnel`
door (e, z −7). Numbers are REC (the user rules). No rank leaf on any of
it (doorhq.test.js). `npm test` runs `hq-stage2.test.js`. NOT BUILT:
tapes for the new rooms (the sheet is fixed at 100), a train that arrives
(the `train` way), cast on the new floors, sounds. UNSEEN LIVE (RULE
#1c): all of it — the treads under the walker and the boom on the
landing first, the belts' pace, the flipped office, the Mandela swap.

## THE SEAMS, THE SECOND BATCH (HQ plan 9.3 `way` ×6) — 2026-09-15 rev 22, local delivery
Six more `DOOR_HQ.ways` kinds (data.js) with builders in three-renderer.js
`_hqWayBuilders` and sounds in audio.js: `mirror` (`wayMirror`) · `pool`
(`waySplash`) · `painting` (`wayCanvas`) · `fireplace` (`wayFloo`) ·
`screen` (`wayStatic`) · `closet` (reuses `wayCreak`). Seven `links` rows
on `seams`: `mirror_lookingglass` (the Barbershop's east wall ⇄ **a FREE
end on the Looking-Glass's north strip** — its 18 m room has no north lane,
so it is the first free `way` on a site room; hq-world.test.js's landing
and lane rules skip `wall: 'free'` there, and every built site is a
station now), `natatorium_dutchman` (both ends free: the plunge pool beside
the lap pool ⇄ the bilge in the hold), `lodge_olympus`, `bureau_vatican`
(**the link carries `gate: { minClearance: 5, requiresKeys: 24 }` — the
Bureau's own — so the Vatican is no way round the Gatekeeper's door**),
`northpole_haunted` (the hall's EAST wall — the north wall is the gallery's
slab), `observatorium_singularity`, `nuketown_haunted`. RULES that came
with it: a prop the seam displaces MOVES (never deleted — the test checks);
a builder may use only the stub scene's geometry kinds (Box · Cylinder ·
Ring · Circle · Plane · Torus · Sphere) and its tick must move a
position / rotation / scale (the stub's JSON diff ignores materials);
`hqDoorNo` reads a room numbered on its own DOOR (the Bureau) by scanning
for an entry that carries a `roomNo` — never through `hqRoomNo` (it
recursed). NOT BUILT: `phonebox` (A14), `tent`, Room 8's weir ⇄ Atlantis
(no fourth north lane). Unseen live (RULE #1c): every object.

## THE HQ VISUAL PASS — the measured front, the tabletop seat, the kit tile, the vehicle turn (2026-09-16, local delivery)
The user's look at the building: backwards desks, props floating off desks,
trays floating off the counter, the subway sideways, the cars half-size on
their maps. Every one was a placer CONVENTION nobody measured. **THE KIT
TILE** (three-renderer.js `_hzKitTs` / `_hzKitTile()`): `_hzMiscKit` /
`_hzDoorKitGLB` / `_hzVehicleProc` / the beacon size in TILES and read the
CURRENT build's tile — `_hqBuildSetting` sets it round the near builder
(try / finally; 127.75 in a site room, `CONFIG.tileSize` on the board).
Never read `CONFIG.tileSize` in a helper a room can call: every vehicle,
utility box, rover and palm in a site room was 45 % of its size. **THE
VEHICLE TURN**: `_VEHICLE_KIT` rows wear `yaw: Math.PI / 2` (Meshy lays a
long model along X, front −X — every measured piece: the cannon, the
rowboat, the wreck, the crane, the skateboard) and the catalogue `car_*`
rows `turn: 90` (the placer applies `turn`, degrees, to the INSTANCE);
unmeasured — a nose that lands backward is `-π/2` / `turn: -90`, one
field. **THE FRONT OFF THE MESH** (`_hqAutoFrontYaw(inst, mode)`, catalogue
`front: 'back' | 'open'`): a GLB seat's facing is MEASURED when it lands
(backrest = the centroid of the band above 62 % of the height, the front
is the other way; a cubicle's opening = the emptiest side band between
desk and partition height) and the instance is turned so that front is
local +Z, the placer's contract — every chair / couch row and
`round_cubicle` carry it; a new seat / booth GLB = set `front`, never guess
`rot`. **THE TABLETOP SEAT** (`_hqSeatTabletops` / `_hqSeatLater`,
`_hq.tabletops`): a raised small prop (`y` ≥ 0.25, `foot` ≤ 0.35, not
block / rect / wall / ceiling) is seated on the surface a ray finds within
±0.3 m of its authored height once the furniture has landed (procs at
once, each GLB as it arrives, debounced) — type the surface you MEAN, the
mesh decides where; `EW_HQ_DEBUG` logs the rows with nothing under them.
**THE ROOMS**: Room 86's counter is the `serving_line` proc (3 m: hot
wells, sneeze guard, THE TRAY SLIDE at 0.85 m — trays at z = wall + 0.95),
Room 4C's `exec_desk` is centred, a FLOOR prop, drawers to the sitter,
modesty panel to the room, the visitors' chairs face the Director; Room
?'s clerk sits BEHIND her desk; the cubicle floor's `face` names the way
each mouth points and the shift sits at the mouth. Offline screenshots:
`node playtest_hq_offline.js <room> '<views>' [--nogltf]` (repo tooling —
the CDN is blocked from the sandbox; see PLAYTEST_NOTES "THE VISUAL
PASS"). `npm test` runs `hq-visual-pass.test.js`. UNSEEN LIVE (RULE #1c):
the real chairs' measured fronts, the cubicle's opening, every car's nose,
the train arriving nose first, the seat pass on the span-fitted tables.

## THE MAP — the directory as a subway map (2026-09-16, local delivery)
The Building Directory (the hall's kiosk, the pause menu's DIRECTORY, `Q`)
is a MAP: every room of the building and every site of the world is a
NODE, every door / lift / seam an EDGE, drawn as subway lines over the
impossible architecture, and it only shows what the officer has WALKED.
**THE LEDGER** (data.js, the block before THE COMPLEXES): `hqRoomSee
(profile, roomId)` is the ONE write — map.js `_hqEnter` calls
`_hqRecordRoomSeen(roomId)` on EVERY room entry (typeof-guarded; a first
sighting toasts ON THE MAP) — into both records, `door.hq.rooms.seen` and
the SYNCED blob `progress.hq.rooms.seen` (`mergeProgressBlobs` carries it,
the EARLIER day wins, `ACH_MERGE_CAPS.rooms` 512; `hqDoorSyncFold` folds
the local record in on every read — **ship data.js to Render too**);
`hqRoomsSeenRecord(profile)` is the union read. **THE GRAPH**
`hqMapGraph()` = every room reachable from the foyer along the DIRECTED
doors (the stage-1 `bay_*` rooms nobody can walk into are off the map) +
the car ⇄ its stops; edges deduped per pair, kind door / lift / secret /
way / link (a seam wears its route's colour), `gate` kept. **THE LAYOUT**
`hqMapLayout()` (cached per rooms object) is DETERMINISTIC and
collision-free — never a random number, never a force pass: the hall at
the origin, `ring_g` / `ring_m` drawn as RINGS round it, the hall's doors'
rooms at their door's `deg` (deg 0 at twelve, clockwise — the star chart's
rule; radius by level), the sites at their threshold's angle on the ring
(`HQ_MAP_L.siteR` per ring), the elevator a SHAFT at `shaftX` with a band
per stop (`floorDy`), H-Wing under the lowest stop, everything else walked
level-by-level from EVERY seed into the first FREE cell (band mode steps
left, polar mode steps outward; a same-site `links` row — the cave's
mouth — is a domestic door for the walk). Tune `HQ_MAP_L`, not the code.
**THE MODEL** `hqMapModel(profile, curRoom, { all, seen })` = nodes with
a state — `here` / `seen` (numbered: `hqMapRoomNo`, a part wears none) /
`q` (a question mark: an unseen room behind a NON-secret door of a seen
room; a link's far end too) — the rest are off the sheet; edges `known` /
`q` (never between two question marks; a secret door only once both rooms
are seen), `charted` off `hqLinksSeenRecord`; the BOX that fits the drawn
nodes. **THE PANEL** (map.js "THE MAP" block, before `_hqWorldHtml`):
`_hqMapHtml` draws the SVG (`.hq-map-svg`, `viewBox` = the fit box ×
`HQ_MAP_U` 100 px per unit; the hall a double circle, a site a diamond, a
part a small dot, a ring a dashed circle, the shaft a thick gold line with
a stub per stop, a seam a curve bowing away from the hall in its route
colour, a way dashed, an unwalked seam dotted, a `?` node dotted; the
number inside a numbered node, a label under an un-numbered / the here /
the picked one) + the bar (N OF M PLACES · Q IN QUESTION · seams walked,
+ / − / FIT) + the legend + THE CARD (`_hqMapCardHtml`: the picked node —
number · label · where (`pos.where`) · FIRST SEEN · doors charted · GO;
a `?` offers GO ANYWAY (C row G, GO stays); the here-card carries THIS
ROOM's WALK rows); then `<details>` THE ROOM REGISTER (reached places
only) and THE LINES (`html += _hqWorldHtml();` — hq-world.test.js pins
the literal). **THE REVEAL** `_hqMapAfterRender(body)` (called by
`_hqOpenPanel` after the innerHTML lands) diffs the model against what the
map LAST DREW — `door.hq.map = { n: { id: 'n' | 'q' }, e: { key: 1 }, box }`
(viewer-local, never synced: a memory of a drawing, not a discovery;
`_hqMap.mem` without a profile) — and animates the difference with CSS
classes delayed by `--d`: a `?` that became a number FLIPS (`.flip`: the ?
spins out, the number spins in, the dot's dashes solidify), a new room
POPS, a new `?` fades in (`.qin`), a new leg DRAWS itself (`.draw`,
`--len` = its length; dashed legs fade), and the frame ZOOMS OUT from the
last box to the new fit (`_hqMapTweenView`, `HQ_MAP_ZOOM_MS`); the first
open pops with no zoom; a re-render inside one open (a node picked, a
zoom button) finds no difference. `prefers-reduced-motion` kills it.
Wheel zooms about the cursor, a drag pans (a drag never picks), double
click / FIT refits; a discovery drops the officer's own view. Dev:
`window.EW_HQ_MAP_ALL` draws everything; `window._hqMapDev()`. Nothing
on `state`, nothing relayed (RULE #2). `npm test` runs `hq-map.test.js`
(the ledger, the graph, the layout's guarantees, the model's rules, the
panel headless, THE REVEAL through a fake DOM). UNSEEN LIVE (RULE #1c):
the whole look — the ring circles' weight, the label sizes at the fit
zoom, the flip's timing, the zoom-out's ease, the pan under the panel's
scroll (the stage is `touch-action: none`; the card scrolls).

## THE DIRECTORY GUARD — every room and map is on the map, or the test says so (2026-09-16)
The user's rule: "the map / room directory always gets flagged for update
with any rooms / maps we add". The directory (THE MAP, the register, the
world tab) is GENERATED from the doors — nothing is drawn by hand — so the
guard is a TEST: hq-map.test.js **THE DIRECTORY GUARD** fails, naming the
room, when any `DOOR_HQ.rooms` entry is not reachable from the foyer along
doors (`hqMapGraph`), when the layout cannot place a node, when a built
site / complex part / numbered threshold is off the map, or when the
register / world tab name a room the map cannot reach. Only `bay_*`
(stage-1 rooms) may be off the walk. ADDING A ROOM = give it a door from a
room that is on the map (or a `links` row); ADDING A
SITE = the 7.10 checklist (the threshold puts it on the map). No manual
directory edit exists to forget.

## THE FLOOR PLANS + THE ROOM LOOKS + THE VIDEO SETTINGS EVERYWHERE (HQ plan 9.3 stage 5) — 2026-09-17, local delivery
The user: "use room and hallway generation algorithms like cellular automata or
random room placing … I can see the square edge of the landscape, supposed to
be fog … the entire area is outlined in wood planks … see what can be done with
the graphics settings on a per map basis … I need the video settings in the
pause menu, not just during battles". **THE FLOOR PLAN**: a terrain room may
carry `terrain.gen = { kind: 'cave' | 'rooms', seed, … }` (data.js
`_hqTGenerate`, the block before `hqTerrainRooms`; the numbers in
`HQ_TERRAIN_GEN`): a MASK over the field says where the walker may go and
everything outside it is SOLID — rock to `wallH` (3.2 m) in a cave (the crag
everywhere, the cliff sheet to its top), a 1.7 m THICKET bank with the forest
on it in the woods. `cave` = cellular automata on a `cell` (1.4 m) lattice
(fill / born 5 / keep 4 / iters 3; a pinned OPEN neighbour is left out of the
count or it eats every rock beside it), rounded by two majority passes;
`rooms` = `n` elliptical CLEARINGS at seeded spots joined by a Prim tree +
`loops` extra edges of WINDING corridors, every authored `path` a corridor
too, the door pads rooms. Every authored thing is FORCED OPEN with a margin
(pads + their lanes, plateau tops + lip, ramps / decks, pools + half their
bank, streams, walls / rails, trees, props, natives, counters, the spawn, the
`findSpots` pins; relief — hills / dips / ridges — is NOT forced unless the row
says `open: true`; `gen.open` / `gen.solid` are hand rows). **THE GUARANTEE**:
the walker's own reach (`_hqTReachGrid`, hqTerrainFeet on the authored heights
restricted to the mask) is run from the first door; for every door it misses a
corridor is CARVED along the walker's shortest path over the UNRESTRICTED
field (`corridorW` 2.6 m); then every open pocket the walker cannot reach (and
no feature needs) is filled back in, and a solid island under `minIsland` m²
is opened (a bump is not a wall). The mask becomes a signed distance
(`info.maskD`, m; `hqTerrainMaskAt(info, x, z)` bilinear, +∞ without a plan)
and the rise is added to `info.H` over `edge` m — steeper than the walker
climbs, so the plan is a wall by the height rule alone and nothing new is read
by the renderer's walker. `freeFor` (trees / scatter) refuses the solid;
`info.thicket` = the trees on the woods' solid (`spacing` 2.1 m, the wall of
the woods first, `maxTrees` 280), planted by three-renderer.js
`_hqBuildTerrain` as blockers (`thicket: true`, never `tree: true` — the stub
test counts trees). Thirteen rooms carry a plan (the storm drain is a culvert).
`hqTerrainDump` / `node check-terrain.js` draw the solid as `#` and print the
open share and the corridors carved. **THE FOG PAST A FIELD**: `sky.fog.
density` (per METRE; the woods 0.03) → `_hqEnter`'s `scene.fog` (it was a
thin 0.00005 / unit — the square edge showed); a closed chamber's own
`shell.fog = { color, density }` (the cave's warm dark); the open field's
flat apron + skirt + the paving KERB (the "wood planks") are gone under a
terrain room — `_hqBuildOuterGround` runs the field's own material out
`HQ_OUTER_M` (54 m) past the shell, matched to the field's edge, rolling,
swelling into low rises and falling away under the fog; the treeline stands
on it (`_hqTerrainGround` → `_hq.outer.yAt`). **THE LOOKS**: data.js
`HQ_ROOM_LOOKS` (declared ABOVE `EW_MAP_META` — a const in its dead zone
throws at load) = a GRADE per place `{ name, retro: { enabled, preset,
pixelSize, ditherStrength, levels, tintAmount, grain }, cin: { vignette,
vigAmount, vigSize }, nightMood, bloom, exposure?, dof? }`: `shell.look` on a
room (the woods DREAMY, the cave AMBER, the drain / the Haunted House GREEN,
the Backrooms FADED, Hell amber), `env.look` on a map row (five maps + their
Δs). three-post.js **`ThreePost.setSceneLook(look | null)`** lays it OVER the
player's settings — `_lkRetro()` / `_lkCin()` / `_lkNum(key, base)` are the
reads at every consumer (retro uniforms + pass gate, cinematic uniforms +
gates, night mood, exposure, bloom, DoF) and the overlay never writes
localStorage; the getters the panels read keep answering the PREFERENCE.
three-renderer.js `_sceneLookOf` (null when localStorage `ew_scene_looks ===
'off'` / `window.EW_NO_SCENE_LOOKS`), `_applyEnvLook` (from
`_updateEnvironment`, keyed on the row; `activate()` resets the key),
`_hqEnter` wears the room's / `_hqLeave` drops it / `_menuEnter` is bare,
`ThreeRenderer.refreshSceneLook()`. **THE VIDEO SETTINGS EVERYWHERE**: ui.js
`window._buildVideoSettingsHTML(refreshJs, { battle, perf, extra, bare,
noFullscreen })` is the ONE sheet (Graphics · CRT · Retro · Particles + the
MAP LOOKS toggle `window._setSceneLooks`); `_buildPauseVideo` = it with
`battle: true`; map.js `_renderMainMenuSettings` renders it (`bare`) — and so
the HQ pause menu's SETTINGS has it. The hosts pass their own literal
`_buildVitalsLookHTML` / `_buildHudThemeHTML` / `_buildWorldModeHTML` /
`_buildPerfSettingsHTML` rows (older tests read those literals). `npm test`
runs `hq-floor-plan.test.js`. UNSEEN LIVE (RULE #1c): the plans' look (the
cave's rock masses, the thicket banks with the trees on them), the outer
ground's swell against the treeline, the fog's density (`sky.fog.density` is
the edit), each look's strength (the table is the edit), the settings sheet's
length in the HQ pause overlay.

## THE MAPS / ROOMS CLEANUP — Nuketown retired · Antarctica on the lunar route · CAMELOT KINGDOM · THE RANCH · THE HUBS · THE PLATE READS THE ROOM THROUGH THE DOOR — 2026-09-18, local delivery
**NUKETOWN IS GONE** (every runtime file: data.js builders / Δ / meta / site file / threshold 1945 / Bay 1 seat / built /
near / shells / flavour / three links / challenge pools; three-renderer.js `_NR_BUILDERS.nuketown`; map.js; server.js
`MAP_POOL` ×2; audio.js) — its tape is THE SCARECROWS on the ranch (the hundred kept); delta-maps expects 38. **ANTARCTICA
IS ON THE LUNAR ROUTE**: `links.antarctica_derelict` docked on the Spaceship's collar (a third course on the nav console).
**CAMELOT KINGDOM** = `routes.kingdom`: `links.northpole_camelot` (the North Pole n x −0.2 ⇄ THE OUTER WARD e z 24 — the
approach OUTSIDE the moat; a ward door inside the moat is unreachable, the solver says so); `camelot_lodge` is deleted (the
ley line is the stones alone). **THE RANCH** (`routes.ranch`; `DOOR_HQ.hubs.ranch`): `site_prebuilt_skinwalker_fields` ·
THE RANCH · THE CORN FIELDS (data.js, the block before H-WING; `hqRanchShell` / `HQ_RANCH_LANDMARKS` / `hqRingPts` beside
the woods shell; `HQ_ROOM_LOOKS.ranch`) — a `rooms` plan whose SOLID IS THE STANDING CORN, three crop circles as `path`
rings, the mesa + its ramp, THE BUTTE (the hard tape, pinned), the fence walls; `siteRooms.entry.prebuilt_skinwalker` →
the fields (the stable door lands you in the corn). Gates: `ranch_haunted` (the dead tree, off the pasture), `ranch_lodge`
(off Camelot's hall), `ranch_grove` (Bohemian Grove keeps its owl's gate to the redwoods = THE INTERCHANGE to the woods),
`well_skinwalker` (free in the farmyard). **HELD**: `ranch_graveyard` / `ranch_western` name sites that do not exist —
`hqLinkLive` holds them at both ends; build THE GRAVEYARD / THE WESTERN MAP (the 7.10 checklist) and the gates appear.
THE WOODS keep their seven parts (the pasture's two gates are the ranch's now). **THE HUBS**: `DOOR_HQ.hubs` `{ label,
room = the anchor, sites | facility, color }` (hq · cavern · woods · ranch · divine · city · dumb · kingdom);
`hqHubOf(roomId)` the ONE read; `hqMapGraph` / `hqMapModel` carry `hub` / `hubOf` / `hubLabel` / `hubColor` (never on a
`?`); map.js draws the anchor big in its ink with the hub's name always on, the members with a halo (`--hub` on the `<g>`;
CSS "THE HUBS" in the map block). Adding a hub = one row. **THE PLATE READS THE ROOM THROUGH THE DOOR** (the user: "it'll
say where that door eventually leads me to but not what's actually directly through the door"): data.js `hqDoorThrough
(door)` / `hqDoorPlateLabel(door)` / `hqReplateDoors()` — run once at load after the entries + the links; every door's
`label` = the label of the room its action lands in (the entry part of a bypassed board, the lobby behind a suite door;
`_own` keeps the authored plate; `plate: 'own'` opts out; a BAY door keeps its segment; a SECRET door its DRAUGHT);
`hqLinkDoors` labels a link door with the far ROOM's own label (CAMELOT · THE OUTER WARD). Never author a door label that
names the far destination again — name the room, put the rest in `sub`. `npm test` runs `hq-ranch.test.js`. Ship data.js to
Render too (the finds ledger). Unseen live (RULE #1c): the corn banks, the circles, the butte, the hub rings, the re-plated
hall.

## THE ROUND GARAGE — Room P1 as a drum, three decks in one room, the helix, the hidden stair (2026-09-20, local delivery) — SUPERSEDED 2026-09-26 by THE PARKING GARAGE (end of file): one deck, no helix, no H-Wing stair
The user: "make the parking garage bigger and better — a skating playground; a ROUND parking garage since it is part of DOOR's
facility; multiple floors in one room; the H-Wing door needs to be hidden way better." data.js `rooms.garage` is a TERRAIN
room now (the facility's first; still `kind: 'box'`, `roomNo` P1, the same door ids): a 48 × 48 × 12.4 box whose `halls` plan
opens ONE circle (`gen.open` r 22.4 — the traced plan wall in `urban:ConcreteStriped2c` IS the round wall, the box's corners
solid) and an AUTHORED HALL per door vestibule (`gen.halls`: elevator · tunnel · dock · rampdown · the dog-leg `alcove`).
RULE: in a `halls` plan every door pad is a Prim node — give each pad its own hall (its wall end = the pad's node, a
zero-length corridor) or the tree carves service corridors along the box walls from pad to pad (as bare `open` rows the
garage got one straight from THE RAMP DOWN's vestibule to the hidden stair's). THREE DECKS, every one signed P1 (the panel
has no P2; the lore keeps it): LOWER = the 8.5 m annulus (THE LOOP: the half-pipe, two `ramp` kickers, THE FUN BOX plateau,
the kerb-ledge `wall`, a `rail`, the painted `path` lane, three cars), UPPER 3.9 = a 16-chord BRIDGE RING over the whole
annulus (`hqRingBridges`; rails both edges; two cars at `y: 3.9`; THE DOCK OFFICE `stair_landing` at `y: 6.9` up a box
`climbs` ladder whose **`y0: 3.9` is set by hand** — `_hqClimbCompileBox`'s free query reads the ground, never a bridge),
TOP 7.8 = THE CORE (`plateau` r 9.9) + its parapet ring (`hqRingWalls`, a 60 m grind) + an 8-chord ring over the south
half STACKED over the upper ring + THE RAMP OUT (`garage_ramp` at `y: 7.8`). THE HELIX = **`hqHelixRamp`** (data.js beside
`hqRingPts`; `hqRingBridges` / `hqRingWalls` too): n straight `ramp` rows on an arc, every joint's outer notch covered by an
`ext` overlap, an optional parapet `wall` per segment from a given angle — 195° → 345° up to the north landing, 15° → 165°
up to the south one, ONE turn 0 → 7.8 (13 %). RULES the solver taught: a spiral on one height field cannot pass over itself
(one turn is the whole climb; every deck above the ground is a bridge ring); a landing's inner edge sits a metre INSIDE the
tier it joins (two edge blends meeting made a 4.5 m pocket → a rescue ramp); a bridge never lies over ground higher than
its top less a climb (`hqTerrainBridgeFor` would seat the walker on it). **THE HIDDEN STAIR**: `p2` is `secret: true`
(`leaf: null`, label A DRAUGHT — a wall slab, no lamp, no plate) at the end of the dog-leg alcove hall on the south-west of
the loop, the shelving across its mouth, a breaker panel at the dead end; the lobby's stair door is a plain door as before;
`hqHWingEntries` still reads `garage/p2`. A halls room hangs every wall prop FREE (`x / z / face / mount`) — the lesson
plaque stands on the drum wall at the ring's edge. `HQ_ROOM_LOOKS.garage`. Tests: hq-floors pins 45 secret doors (the
woods' clearing ⇄ ritual pair the old pin missed is in the string), hq-climb reads a prop at a ring's height as on the
ring, hq-terrain 78 / hq-floor-plan 69. `node check-terrain.js garage` before any retune: every door from every door,
nothing traps. Ship data.js to R2 AND Render. PRE-EXISTING at HEAD, not touched: hq-dumb's dream-lab exit count,
hq-stage2's ROOM DIALOGUE scan. UNSEEN LIVE (RULE #1c): the drum's facets, the parapets stepping with the ramp, the rails
at the chord joints, the stacked rings from below, the alcove's read, the light at 12.4 m.

## THE THREE ROOMS — THE THIRTEENTH FLOOR · THE NURSERY · THE SHOWROOM (the user: "weird, dark, trippy, eerie, nightmare-inducing; surprise me with three new rooms scattered throughout the map") — 2026-09-21, local delivery
Three prefab box rooms (family B), one per part of the world. **THE THIRTEENTH FLOOR** (data.js
`rooms.thirteenth`, no `roomNo` — a floor is not a room and this is not a floor): behind the
CRAWLSPACE's SECOND DRAUGHT (its east wall, z 2.6 — a `secret` pair, hq-floors counts 47 now); a
lobby with nothing on it under `HQ_ROOM_LOOKS.backrooms` and its own haze — three clocks, chairs
facing the walls, nameplates with no doors under them, THE DIRECTORY (counter `thirteen`, a by-id
panel: twelve suites, eleven VACANT, the twelfth is the officer's callsign + number, EXPECTED —
the `directory_board` proc reads `hqIntakeCard` at build like NOW SERVING), and in the corner with
its back to the room a `clone: true` spot (YOU). Two `each` variants (the Mandela rule, rolled on
every entry): `turned` (the chairs face the middle; the other one stands there facing the lift)
and `vacant` (nobody; a `floor_stain` where it stood). Its LIFT is a `proc: 'elevator'` door
into `car@panel` wearing `floors: ['13']` (map.js's door panel then prints "There is no 13.") —
the car has no stop here, so nothing ever comes back up this way. **THE NURSERY**
(`site_prebuilt_haunted_nursery`, the Haunted House's FIFTH part): the fifth door on the landing
(`upstairs` n x 2.6, `leaf_white_wood`, the door the lines call 237); five cots, a `crib_mobile`
(ceil, a ticker — no draught turns it), a `rocking_chair` (block, a ticker — it rocks harder when
you stand near it, nobody in it), a `music_box` on the table (the dancer STOPS when you come
close), THE TAG (counter `tag`: your number, BORN today's canon date at 03:33, EXPECTED the day
you first punched in, WEIGHT the same as you), a `nun` on a `stay: true` spot beside the chair.
hq-complex.test.js's PARTS has five. **THE SHOWROOM** (`site_prebuilt_downtown_showroom`, off
the TOWER LOBBY's south wall x 1.0, `leaf_glass`, `HQ_ROOM_LOOKS.mall`): EVERYTHING MUST GO —
six `clone: true` spots in a row facing the door (the sixth in the corner half-turned; every one
carries `race: 'homosapien'` — hq-urban insists a spot names a race, a clone ignores it), a
`price_tag` proc beside each (`text` on the row: SOLD · RESERVED · RETURNED), two `sale_banner`s
(`text`), THE RECEIPT (counter `receipt`: `hqPartyShifts` itemised at `CAMPAIGN_RACE_PRICES`,
the total), the floor manager (a `politician`, `stay`) at the till. hq-urban's `parts` list has
`showroom` after `lobby`; hq-city / hq-underworld count Downtown's complex as 11. **THE TAPES**:
the Strip's second (THE CHAPEL) is THE FIFTH BEDROOM in the nursery, the streets' second (RUSH
HOUR) is FLOOR MODEL in the showroom (the hundred stays a hundred; every part one). Six procs in
three-renderer.js "THE THREE ROOMS" (after the astral block; `_hqProcProp(name, p)` hands the
text procs their row). Three panels in map.js `_hqCounterPanelHtml` (before THE LID). Every line
is Claude's DRAFT (A15). Both parts wear a Δ board (`_MF_AREA_DELTA_BUILDERS` — the Δ-per-part rule; the
forge's spawn lane is rows 0–1 / 6–7 at x 2..5 and a +2 block never stands within a tile of it). Viewer-local
(RULE #2). `npm test` runs `hq-three-rooms.test.js`.
UNSEEN LIVE (RULE #1c): the clone standing in the corner (the Player rig facing a wall), the
chair's runners, the mobile's shapes at 2.7 m, the dancer, the directory's legibility, the
lift's plate on the floor between, the tags beside six copies of the officer.

## THE PARKING GARAGE — Room P1 rebuilt round, open and skateable; the H-Wing stair removed (2026-09-26, local delivery)
mondo: "way more open space … supposed to be round but it's all jagged and I get stuck between the floor pieces …
round like central egress … the ramp isn't even big enough to drive a car on … no door to H-wing (the garage is
easily accessible and H-wing needs to be hard to find) … better maps to skate on." The room is now BUILT, not
generated (`terrain` has no `gen`, noise 0, `stalactites: false`): 56×56 box, h 10.2, ambient 0.9, 10 ceiling lights.
- **THE DRUM**: one `hqRingWalls` ring r 27.8, n 96, every chord a mitred `quad` (`hqRingQuad`) so the wall draws
  as one smooth cylinder, `tier: true` (merged draw), `rail: false`. Three gaps (N dock, E elevator + tunnel, W the
  motor-pool ramp door) end on SIX JAMBS placed at the chord boundaries (the ring's skip ranges are midpoint-based,
  so a jamb at the nominal angle left a pocket — that pocket was a trap).
- **THE RAMP**: ONE `spiral` (r 17.9 → 28.0, 130° → 230°, 0 → 4.2 m, `edge: 0.01`) — a 10 m band, two cars
  abreast. Its inner parapet is 36 wall rows at r 17.5 with `slopeTop` (the renderer's `_hqPrismInto` draws a
  sloped mitred prism — no stair-steps) and a sloped `rail: [y0, y1]` to grind. An end wall at 230.76°.
- **THE DECK**: an arc `bridge` r 18 → 27.5 (drawn to 27.8 with `drawR1`), 230° → 490°, y 4.2, `rails: 'inner'`.
  **r1 stays INSIDE the drum**: a bridge overrides walls in `hqTerrainFeet`, so a deck that reached r 28.3 let the
  walker stroll over the drum into the box corners (traps). The three gaps get their own small decks (deck_n /
  deck_e / deck_w, r 27.2 → 29.2) clear of the jamb capsules. Eight columns at r 18.6 under it.
- **THE PLAZA**: nothing parked inside r 20 — the five cars (parked_car, ambulance, cop on the ground; suv, cadillac
  on the deck) park TANGENTIALLY at r 25.9. Centre: the island (a 0.45 m mitred ring ledge, r 3.4); two KICKERS
  (`ramp` rows with `kicker: true`, x ±11.6 → ±9.0 aimed at the island — three-renderer.js `_hqBuildKicker` draws a
  plywood wedge + steel coping instead of a mound); two quarter pipes at z ±14 facing in; a manual pad with a
  `rail: 'front'` ledge; a handrail. Paint (`marks`): lane dashes at r 22.4 on the ground and the deck, bay lines,
  P1 / UP text, the island ring.
- **THE DOCK OFFICE** landing (18, −17, y 7.2) on the deck with the ladder (y0 4.2 → y1 7.45) and the plaque.
- **H-WING**: the garage's `p2` door and hwing_lobby's `stair` are GONE; `DOOR_HQ.hwing.entries` is only
  deadend/hwing (the draught in the room at the end). Secret doors 47 → 46 (hq-floors pin). The booth panel copy
  (map.js) reads TWO DECKS, ONE RAMP.
- Tests: `stadium-garage.test.js` (shape + walker proof); hq-climb (one deck), hq-skate (kickers in the plaza; the
  traced-wall check now reads the motor pool's plan), hwing, hq-dumb, hq-floors updated. check-terrain: every door
  reached, nothing traps. Screenshots: the playtest probe needs WAIT ≥ 30 s for the garage (GLB 404 retries in the
  sandbox), else the shot shows Central Egress.

## QUICK FIXES 2026-09-29 (mondo: grass blades, room names, door names)
- **No grass blades.** The land's GPU blade field (`_hqFloraGrass*`, data.js `HQ_LAND_RULES.flora.grass`, `hqLandGrassField`) is
  deleted, and the board's cosmetic tufts are off (`GRASS.enabled: false`; `_buildGrassTuft3D` returns null, so placed
  `grass_tuft` objects draw nothing too). "The texture is enough": the ground's sheet is the grass.
- **No floating room name.** The box and bay shells no longer hang a `hq-plate-bay` CSS2D plate (`_hq.roomPlate` is gone); the HUD's
  top-left names the room. data.js `shell.plate` rows are now unread.
- **Door names on the door.** A door's plate (its room's name once stood in, else '?') sits on the door's face at eye level:
  `HQ_PLATE_EYE` (1.45 m, the text stands on it), capped at the opening − 0.3 m. Same for ways (min of the builder's plateY and
  the eye) and standing thresholds. Trail posts now use `_hqPlateHtml` too, so an unvisited place reads '?' there as well.

## THE FLOORS (ZONES_PLAN Z2, 2026-09-30) — every floor a staged zone, the subway at its real size
- Six zones added to data.js `HQ_WORLD.zones` and `HQ_STAGE_RULES.zones`: works (2), annex (3), labs (4), executive (PH),
  recwing + execwing (M). Door joins only (`kind: 'door'`, `door` / `bDoor`), like medwing/basement. Full list of joined and
  still-a-door rooms + why: ZONES_PLAN.md §12, 2026-09-30.
- The frames were SOLVED, not hand-placed: for each join a → b, b's quarter turn is the one that puts its door wall facing a's
  (ground side via `_hqWorldSideOnGround`), then b's centre = a's door on the ground + 0.2 m (`HQ_WORLD_RULES.wallM`) out
  − b's door turned into the ground. A pair whose room would overlap one already placed stays a door (or its OWN door slides
  along its wall, ≥ 1.8 m from the wall's other doors, till it clears). `hqWorldValidate()` must return ok (load it with
  load-data.js + `vm.runInContext('hqWorldValidate()', sandbox)`: consts are not sandbox properties).
- The rotunda (`central_egress`, kind `rotunda`) can never be a part: the stage needs `kind: 'box'` and quarter turns; its
  doors are on degrees. Wings are the unit on M.
- Floors stack on the building's ground by `y` (2 at 8, 3 at 16, 4 at 24, PH 34); the M wings sit at x ∓60 beside the medwing.
  Only the validator reads absolute frames; the stage reads `hqStageRel` (relative).
- The subway: `_hqWayBuilders.train` sets `_hzKitTs = 1.75 * U` round `_hzVehicle` (like the taxi). `_VEHICLE_KIT`
  subway_front m 9.84 / w 2.9 / h 3.7, subway_cart m 10.33 / w 3.0 / h 3.7 (the GLBs measured: long along X, 3.7 m rail to
  roof). The `train_car` proc and catalogue row are deleted; a car standing in a room is the `subway_cart` catalogue row
  (`h: 3.7, turn: 90`, length along the row's z).

## THE CROWD CAP + THE CLEAR ARRIVAL + THE HUSH (2026-10-01, token 20261001-crowd-01-cors)
mondo: "way less people inside DOOR HQ ... reception ... 6 or 7 people ... one NPC per model and use the men in black as
back up employees ... for all areas ... cut it in half ... always npcs right when I enter a new room/area and it blocks my
screen ... the E to talk option ruins the new location animation."
- data.js `HQ_CROWD_RULES` + `hqRoomCrowdCap(roomId, planned)`: a room's budget = floor(planned × 0.5) (planned = agents +
  npcSpots + hqRoomPopulation n), ≤ floor(m² / 20), clamped 1..4 (6 on a city / underworld street). Reception 5 → 2,
  cafeteria 8 → 4, the hall 14 → 4. The story cast (hqCastInRoom) never counts and is never cut.
- three-renderer.js `_hqCrowdLedger` (one per `_hqSpawnPopulation` call, passed to `_hqSpawnRounds` as `opts._crowd`):
  taken in order spot natives → roster draw → agents → online operatives → extras → travellers. A race stands ONCE per
  room; men in black (the backup employees) and a swarm group's race may repeat. `EW_HQ_NO_CROWD_CAP` turns it off.
- ONE PER MODEL: data.js `hqRosterHomeOf(race, day)` gives each roster race ONE home room a day among
  `hqRosterHomeRooms()` (no site, no street, not the car / quiet rooms). A roster race appears only there; a facility
  extra whose race lives elsewhere becomes a man in black.
- THE CLEAR ARRIVAL `_hqClearArrival()`: after the spawn (deferred a tick), after a door arrival (`_hqGoTo` with
  faceAway — the directory's in-room GO keeps its people) and after a stage part's people spawn on a crossing: anyone
  (not the cast) within 2.8 m, in the 6 m × 2.6 m corridor ahead, or under the 4.2 m boom behind is gone — a roamer
  steps out and returns 5-12 s later by a door ≥ 6 m from the officer (`_hqDoorsAwayFromPlayer`), anyone else is
  hidden for the visit (`ch.cleared`). Streamed extras and travellers no longer come in by the officer's door.
  `EW_HQ_NO_CLEAR` turns it off; distances in `HQ_CROWD_RULES.clear`.
- THE HUSH: `hq.hush(ms)` / `hq.hushed()`; no npc / agent / cast prompt (and no ATTACK line) under the load card, for
  `hushMs` 1800 after it fades, and while the arrival card plays (its length + 300 ms). Doors and counters still answer.

## THE ROUND JOIN — the foyer ⇄ the main hall with no card (2026-10-24)
mondo: "lets get rid of the loading screen between the foyer and the main hall, it needs a different door or figure out a
way to actually animate/rotate the revolving doors to make them not need a loading screen."
- data.js `HQ_STAGE_RULES.round` = `[{ a: 'central_egress', door: 'foyer', b: 'foyer', bDoor: 'egress' }]`: a level-0
  door of the ROUND hall + a box room's wall door are one doorway on one stage. The foyer is in no HQ_WORLD zone; the stage
  readers answer for it directly: `hqStageRoundJoin(id)`, `hqStageRoundGeom(j)` (the box stands `wallM` 0.2 m behind the
  drum at the door's angle, its door facing the hall's centre — `rel.rot` is a FRACTION of a quarter turn, −1/6 for 195°;
  `hqStageToRoom` / `hqStageFromRoom` take any angle through `_hqStageCS`), `hqStageRoundNeighbours` (the hall's span is
  `side: 'round'`), `hqStageWhereRound` (from the hall: past the drum and 1 m inside the box). `hqStageNeighbours`,
  `hqStageRel` and `hqStageDoorJoin` (`round: true`, `keep` = the hall's side) answer a round-join room first.
- three-renderer.js: `_hqStageArm` arms the hall too (`st.round`); the stage steps build the round hall as a neighbour
  (`_hqBuildShell`, `_hqRoundRoomLamps`, its people) when you stand in the foyer. `_hqDrumCuts` / `_hqDrumBand` cut the
  lower drum at the doorway; the hall door gets the join's sleeve and back plate. `_hqStageRoundAt` / `_hqStageRoundSurface`
  / `_hqStageRoundCam` answer the floor, air and boom past the drum (only at floor level — the mezzanine and gallery over
  the doorway are the hall's own). `_hqRoundDoorTick`: the hall's revolving leaf (`_INTRO_DOOR_MOTION` 'spin') stands in
  the middle of the doorway and turns one way while the walker is within swingM, settling on the next quarter turn; the
  foyer's own leaf hides while the hall is beside it. The swap keeps the hall's people, re-rigs the key (`_hqLightArm`) and
  eases the hemisphere / key / fill, colours too (`_hqIndoorLightVals`, `_HQ_HALL_LIGHT`).
- THE CARD HOLDS: a round-join room builds its neighbour UNDER its load card and `_hqGateTick` waits for it
  (`_hqStageRoundBeside`, capped by HQ_GATE_CAP_MS) — the arrival in the foyer is one longer load, the walk to the hall none.
- Off: `window.EW_HQ_NO_STAGE = true` (re-enter) — the revolving door is a press-E door with a card again.

## MAP LOOKS OFF = THE CLEAN PICTURE (2026-10-24)
mondo: "if i have map looks unchecked then why do i always have to change the settings for it to not have the map looks? i
want it to remember". The box WAS remembered (localStorage `ew_scene_looks`) and DID refuse every map / room look; what he
still saw was the shipped PS1 grade (Dreamy tint, dither, 2x pixelate, grain, vignette, CRT), which is nearly the
building's own look. three-post.js `_LOOK_CLEAN`: with Map Looks off, `setSceneLook(null)` (and the boot) lays a clean look
that turns those six settings OFF wherever the player never set them — it yields exactly like a map look (`_retroOwned`,
new `_cinOwned` / localStorage `ew_cin_owned` for CRT / vignette / their sliders). `getSceneLook()` answers null for it;
`getWornRetroState()` / `getWornCinematicState()` = what is on screen, and ui.js `_buildVideoSettingsHTML` shows those
while Map Looks is off so every box reads the way the picture looks. Room fog / night mood are not part of it.
Proof shots: /mnt/project-files/map-looks/. Decision card asked mondo to pick between this (recommended), the shipped grade
off for everyone, or a screenshot of something else.

## MAP LOOKS OFF = MY SETTINGS IN EVERY AREA (2026-10-24, follow-up)
mondo: "i have the fog settings a certain way like on haunted green, but going to any new area with different colored fog it
takes away my green, even though i have map looks checked off" · "when i ... go somewhere new and the night mood is not the way i
had it". With Map Looks off (three-post.js `_looksOffNow`, re-read on every setSceneLook):
- FOG COLOUR = the mood preset's `fogColor` (`ThreePost.getPlayerFogHex`, null while Map Looks is on). A fight on a room: `render()`
  sets `_scene.fog.color` every frame (the room fog + the hour's tint write theirs every tick). The building: `_hqFogHold` lays it on
  the scene fog (so the height fog too), the dome band (`_envUni.uFogColor`) and the painted sky's far fog (`uPaintSilFog`) for the
  draw and `_hqFogBack` restores them, so the crossings' blends keep easing from the room's real numbers.
- NIGHT MOOD: `_roomNight` = night × Night Mood × 0.85 (the classic board's rule) in rooms, zones and fights on rooms; no lift.
- BLOOM: `_bloomSteady(F)` = the player's strength, threshold (BLOOM_USER_THRESHOLD) and spread everywhere (no 0.42 room floor, no
  look bar, no hour preset).
- FOG DENSITY stays the slider × the area's base (absolute numbers mean nothing across a 3 m room and a 12-square board).
Proof: /mnt/project-files/map-looks/fog_heaven_before_after.jpg, fog_hell_before_after.jpg (Haunted Green, Map Looks off).

## GRID FIT — THE BUILDING ROOMS' COVERS ON THEIR SQUARES (2026-10-26)
mondo: "Can we redesign the maps with the square grid in mind? ... it should still be a size and placement that makes it best for
square grid gameplay." Group 7 of /mnt/project-files/grid-fit/GROUPS_AND_BRIEF.md (the 85 box rooms).
- Scope = the props the box battle turns into COVER (data.js hqFieldBoxInfo `covers`: foot > 0, standing, a rect or a foot ≥ footMin),
  220 pieces. The other ~900 "floor props" in the audit's box list are tabletop pieces, mats, stains and small scenery the cell
  ignores; they only moved when they sit on / beside a moved cover.
- Placement: per axis the piece spans n = round(drawn width / 1.75) squares; it sits inside those n squares, centred, or flush to the
  wall it stood against (the box lattice puts a wall within 0.3 m of a square line). Pieces stacked on each other or sharing an edge
  (riser tiers, slot-machine banks) move as one. A low step (top < 0.5 m, a battle floor) is fitted by its drawn rect only.
- Companions move by the same delta: anything inside the footprint (tabletop items), chairs / stools / coffee tables within 0.8 m,
  and npcSpots / agents / onlineSpots / counters within 0.8 m. Flipped (ceiling) props never follow. Checked: no spawn, NPC or door
  mouth ends up inside a moved piece.
- By hand: the chapel (pews ±2.625 = a two-square aisle, altar on the middle line covering the two middle squares, dais one row in
  front), the showroom stage behind the models, the control room's two tables, the Mandela room's step. Left alone: the stairwell's
  tread flights (one prop per 0.3 m tread; per-tread snapping breaks the flight).
- THE TURNED RECT in the cover rule: a quarter-turned rect prop now covers the squares it is drawn on (the renderer's blocker already
  turned it). It changes the hospital beds, door stacks, metro benches, pod beds, iso tanks, the subway ticket booth, the
  carnival's side tiers and the cabin's stern step (every rect prop at face 90 / 270).
- Result (feet rule, covers that block exactly the squares their size calls for): 95 → 164 of 186 (the rest: 17 stairwell treads, the
  4 inner slot machines of two 4-machine banks, the chapel altar on the middle line). Tools: /mnt/project-files/grid-fit/group7/.

## THE DOUBLE DOOR (2026-11-12) — the foyer's revolving door is a pair of swing doors
mondo: "want to get rid of the revolving door, just make it a normal swing door or double door or something."
- data.js catalogue `leaf_lobby_glass_double` = the authored pack leaf `DOOR WITH LARGE WINDOW.glb` (the one the reception
  wears) with `double: true`: TWO leaves, one hinged on each jamb, meeting in the middle. The hall's door `foyer` (195°) and the
  foyer's door `egress` wear it. `leaf_revolving` stays in the catalogue (Bay 5 · DIPLOMATIC still wears it).
- three-renderer.js `_hqBuildDoors`: a `double` swing leaf gets `motion.pivot2` (the right leaf, the same model turned half
  round so the handles meet; a turn, not a mirror). `_hqDoorMotionStep` swings `pivot2` the other way.
- THE ROUND JOIN (`_hqRoundDoorTick`): a kept leaf with no spin but a `motion` opens for the walker within swingM, like any
  joined door (the revolving leaf only span). No load card, as before.
- `glass` in the key matters: HQ_CULL_SEE keeps the room beyond drawn behind a see-through leaf. Without it the portal rule
  hid the hall behind the shut door, and the kept leaf (it belongs to the hall's part) with it: an empty black doorway.
- The lines that named the revolving door (the two door descs, the doorman's line, the draft lesson three) say double doors.
- Probe: `ThreeRenderer.hq.dev.hqDoors()` = the door records of the room stood in + the rooms beside it.
- Headless proof: playtest_city.js closed the browser seconds after entering (every CDN response fulfilled at once). Serving
  the routed responses ONE AT A TIME (a promise chain + 15 ms) fixed it; also `require('/opt/node-tools/node_modules/playwright')`.

## ONE DOORWAY, ONE LIGHT — the foyer ⇄ the main hall read at one level (2026-11-12)
mondo: "the foyer is too bright and then stepping into the lobby is dark by comparison".
- Cause: the hemisphere / key / fill are the SCENE's. Standing in the foyer, the hall beyond the open doorway wore the foyer's
  box rig (hemisphere 0.44 against the hall's own 0.78) and read dark; the foyer's white plaster sat 3 m from two saucer
  pendants (0.8 each), the shell fluorescent, the desk + lava lamps and the camera's Key Light (the hall has none) and blew out.
- three-renderer.js `_hqJoinedHall(room)`: a box room in `HQ_STAGE_RULES.round` wears the HALL's rig (`_hqIndoorLightVals`,
  `_hqEnter`'s box branch, `_hqLightArm` kind 'hall') — the hall reads the same from both sides, nothing eases at the crossing.
  `HQ_LIGHT_RULES.joinRig: false` = each room its own rig again.
- `shell.lampK` (0..1, default 1, `_hqLampK`): a room's share of its own lamps (shell fluorescents, desk-lamp pools, every prop
  light). The foyer: `lampK: 0.5, keyLamp: 0.3`. Any room may use it.
- Proof (node renderer on WebGL 2, post on): /mnt/project-files/foyer-lobby-light/.

## THE LIT ROOMS — the Key Light by how bright a room already is (2026-11-12)
mondo, after the foyer: "whatever was making the foyer too bright, pretty much all the other rooms inside door hq have the same
issue, like the cafeteria, my office".
- Cause: the camera's Key Light (HQ_LIGHT_RULES.keyLamp, a point light a metre from the eye, made for DARK rooms) at full strength
  in rooms their own lamps already light. Turning it to 0.3 took the cafeteria's frame mean 134 → 117, the office 125 → 101.
- three-renderer.js `_hqKeyLitK(room)` (read by `_hqKeyRoomK` when the room has no `shell.keyLamp`): share = ramp from 1 at
  `from` to `min` at `to` over (mood light × the mean luminance of wallColor and floorColor; `wall` for one the room does not name). data.js
  `HQ_LIGHT_RULES.keyLampLit = { on, from: 0.45, to: 0.75, min: 0.3, wall: 0.8 }`. DOOR HQ box rooms only (no site, terrain, cave);
  the walk only (a fight keeps the whole light unless the room names `shell.keyLamp`). Dark rooms (IT, the server room, the dungeon,
  the corridors, the boiler) keep 1. A room that reads wrong: give it its own `shell.keyLamp`.
- `window.EW_HQ_NO_LIT_KEY = true` = every room the whole Key Light again (live; the proof's "before").
- Proof: /mnt/project-files/foyer-lobby-light/rooms/.

## THE OPEN-AIR ROOM INDOORS (2026-11-12, mondo walking from the pool into Room 1618: "The garden is dark") — three-renderer.js `_hqStageAirCross`
- Three OPEN rooms (a sky of their own) stand on the stage of an INDOOR zone (HQ_WORLD zone.sky null): `garden` (annex),
  `pool` (executive), `site_prebuilt_derelict_deck` (derelict). The stage was written for zones all outdoors or all indoors.
- The fault: a visit that began in a closed room (always, for the garden: it has no door of its own from outside) had no sky
  record, so the crossing built no dome and no lamp masts: the lawn stood under a black void, and by the clock's night it had
  no lamp but the moon's key. (`_hqClockArm` did snap the hemisphere + key to the hour, so by day the ground itself was lit; a
  clock-LOCKED open room would have kept the light of the room you left.) A fast walker never saw it (a part not attached yet
  is a plain load, `_hqStageLoad`, which builds the sky). The way back never undid it: the pool wore the garden's daylight
  (0.78 + 0.6, blown white) or its night until the visit ended.
- The fix: `_hqStageSkyUp` builds the sky once a visit, when an open neighbour is built beside you (`_hqStageBuildTick`) or at the
  crossing; `_hqOpenRoomLamps` = the lamp masts (entry and neighbour step); `_hqStageAirCross` (in `_hqStageSwap`, before the
  shadow arm) turns the key to the new room's rig, sets the hemisphere's ground half + the fill, and hands `_hqStageBlendStart` a
  snapshot of what is lit now (`st.airA`), blended to the open room's hour (`_hqStageSkyVals`) or the closed room's entry light
  (`_hqIndoorLightVals`). `H.sky.air` = the open room the sky belongs to: the dome is drawn in it and in the rooms joined to it
  (`_hqStageAirShow`), wearing its hour (`_hqStageAirEnv`). A closed ⇄ closed door join blends as before whether a sky is up or not.
- `_hqClockArm` during that blend sets only the sun's direction (the blend owns the strength). The rim light and the post's
  night read 0 in an enclosed room even with a sky up.

## THE SEEN UNDERSIDE (2026-11-15, mondo: "the 3rd floor/2nd deck's floor does not show ... it only shows when i am walking in it")
- Seen (cloud browser, WebGPU, from the mezzanine by the gallery's flight, looking up): the gallery's slab was nothing at all;
  its rail, a floor lamp and a plant stood in the air against the dome.
- Cause: three-renderer.js `_hqSectorMesh(..., down)` made an underside by `g.scale(1, -1, 1)` on a flat sheet. Every point
  lies in the mirror's own plane, so only the normals turned; the triangles still faced UP and were culled from below (the top
  faces up too, so from under a slab neither sheet drew). Six sheets in the hall: the mezzanine's underside, the gallery's two,
  its soffit lip, both stair landings. Not the batch, the portals, the room-box AO or the memory passes.
- Fix: the mirror also turns each triangle. Applies to every round room's deck and landing (the only caller of `down`).
- Audit used (read-only, in the page): for every FrontSide mesh compare the triangle's own facing with its normals; after the
  fix the hall has none that disagree.

## THE EIGHT DOORS — the Main Hall's ground floor and the Ring, redesigned (2026-11-18, the door audit thread)
The Main Hall's ground floor went from twelve doors to eight, one every 45 degrees; four rooms and a stair to the subway stand on the Ring
(was the Containment Ring); the two flights to the mezzanine are shorter; the mezzanine's bay doors and its ring are closed. The full list, the
door angles, how a door is put on the Ring (`onRing` on its Main Hall row) and what moved with the doors: `docs/notes/world-layout.md`
"THE DOOR AUDIT", paragraph THE EIGHT DOORS, BUILT. Before moving or adding a Main Hall door: the eight stand at 0, 45, 90 ... 315 and
mondo wants them equally spaced; a new room's door goes on the Ring.

## YOUR OFFICE ON THE HALL'S STAGE — more than one room round the Main Hall (2026-11-18)
mondo: "can you make my office in door hq not be behind a loading screen? its literally a tiny office, it should fit in the same room".
- THE ROUND JOIN took ONE box room (the foyer). It now takes a row for each ground-floor door of the hall: data.js
  `HQ_STAGE_RULES.round` has a second row, `{ a: 'central_egress', door: 'office', b: 'office', bDoor: 'egress' }`.
- data.js: `hqStageRoundJoins(roomId, otherId)` = every row of a room (a hall: one for each joined door; a box room: one).
  `hqStageRoundJoin(roomId, otherId)` is its first. `hqStageRel`, `hqStageRoundNeighbours` (the hall returns every joined room) and
  `hqStageDoorJoin` (the row of THAT door) read it. The renderer needed no change: it already walked `st.nbs` by `nb.round`.
- In the hall, the foyer AND the office stand beside it (the load card waits for both). In the office only the hall stands beside
  it; the hall's foyer door is a plain door until you step into the hall, then the foyer builds.
- map.js `_hqStageCrossed` now files the quest's room event on a crossing (it was only filed by a room load). A stage that ends in
  the room on a SCENE (the first quest's last step, scene F in the office) loads the room the old way that one time, so its cast
  and camera are set; that is the one card left on this door.
- Adding another ground-floor room: one row, if its box does not overlap a neighbour's (`hqStageNeighbours('central_egress')`
  prints each `rect`). RECEPTION (8 x 6, 90°) IS JOINED too (same day, mondo: "okay do reception next"): the third row; seen on
  screen, hall -> Reception -> hall on foot, no card. The Training Room (63 x 63, 180°) and the Woods stair (30 x 44, 315°) do not:
  they would stand through the foyer and the office. Upper-floor doors (IT, Observatory, Executive wing) are not joined: the join
  reads level 0 only.
- Still a load card inside DOOR HQ (11-18): hall ⇄ Training, Woods stair, the Ring, the three upper-floor rooms, the
  lift; the Ring ⇄ cafeteria, barbershop, medical wing, records wing, tunnel (the Ring is a `bay` room, not staged); cafeteria ⇄
  kitchen, IT ⇄ server room, Observatory ⇄ records, stairwell ⇄ works / tunnel, dock ⇄ garage, services ⇄ Training.
- Seen on screen (probe, llvmpipe): hall -> office -> hall on foot, no card either way.

## THE DOORWAY CHECK + THE DESK TALK (2026-11-26, DOOR HQ 2.0 wave 1, thread 5)
mondo 11-26: "I am always walking through a door and then someone is standing right there in the entrance blocking me from moving";
"the table is placed too close in front of the door so when I walk in I'm just automatically stuck"; "Rhonda's desk is too wide/thick
and it's hard to target her with the mouse to talk to her". Plan of record: https://claude.ai/artifact/69S69c6y5uBALhoQmiYsCY (thread 5).
- **THE RULE:** every door keeps ONE BATTLE SQUARE clear on each side: 3.5 m x 3.5 m, centred on the opening, from the wall into the
  room. Nothing that stops a body stands in it: no prop with a footprint or a mesh collider, no kiosk, no flight, no agent, no native
  post, no story character's post, and no walker stop. A door's far side is the far room's own door, so checking every room checks both.
- **`node find-doorways.js [room id…]`** (repo root, data.js through load-data.js, ~1 s for all 89 DOOR HQ rooms; exit 1 on any row).
  It copies three-renderer.js's own rules: the prop blocker (`cat.foot` / `cat.rect` x the row's scale, wall props pushed in by
  their depth) and THE REAL COLLISION (`_hqMcWants`: a floor model with no footprint still collides; sized from its span, marked
  `size est.`; anything 0.35 m tall or less is walked over). Rows: PROP, COUNTER (the hall's directory kiosk only; every other
  counter is a plate in the air), STAIR, AGENT, POST, CAST, ROUTE. `lane` = in the line straight in through the opening (its width
  plus a body each side), `edge` = in the square beside it. `--lane-only`, `--no-route`, `--json`, `--square <m>`.
- **ROUTE is the renderer's, not the rooms':** THE ROUNDS (three-renderer.js `_hqRoundsStops` / `_hqRoundsDoorLanding`) make every
  door's landing a STOP, 1.7 m in on a straight wall and 2.2 m in on the round hall, and a walker WAITS there 2-7 s
  (`HQ_ROUNDS_DEFAULT.pauseMs`). That is the "someone standing right there" every time. The fix is one change in the renderer (walk a
  door stop through without the pause, or stand it 3.5 m+ in), which clears the row in every room at once. Not done here: the
  frame-drop thread holds three-renderer.js (11-26). Run `--no-route` until it lands.
- **First run (11-26, today's building):** 89 rooms, 1 clear. Without ROUTE: 17 clear, 327 rows (PROP 238, POST 45, AGENT 40, CAST 4);
  in the lane only: 216 rows in 65 rooms. The worst lanes: the Fourth Floor (labs) 13, Bay 3 11, the Second and Third Floors 10 each,
  the Dream Lab 9, Medical 6, the Interrogation Room 5 (the steel table, two chairs and the Interviewer 2.6 m in front of the door, as
  mondo said). No room was moved here: the old rooms are rebuilt in waves 2-4, and each rebuilt room must read 0 rows before its PR.
- **THE DESK TALK (map.js `_hqAcrossDesk`, data.js DOOR_CAST spot `across: true`):** the renderer's prompt is the NEAREST thing in
  reach (`_hqFindTarget`), and in front of Rhonda's desk that is always the DISPATCH plate (radius 2.4 m, 4.85 m in front of her) or
  Kit's chair; Rhonda sits 3.9 m away in the well. A cast post with `across: true` now wins over a counter, a seat, a find or nothing
  while you stand within its `reach` (Rhonda 5.0 m) and the camera aims within 40 degrees of her (HQ_DESK_TALK); a door, a vehicle or
  another person still wins, and looking away gives the plate back. map.js wraps the renderer's onPrompt / onInteract and re-reads the
  prompt 5 times a second while such a post is in the room. Online: HQ only, no relay needed.

## THE CLEAR DOORWAY (2026-11-26, DOOR HQ 2.0 wave 1, the walkers)
The ROUTE fix the doorway check asked for, in three-renderer.js (one rule, every room, DOOR HQ and the zones alike; bisect
`window.EW_HQ_OLD_DOORWAYS`). The door squares (`_hqDoorSquares`: 3.5 m x 3.5 m on the room side of every built door, both sides of a
free-standing one) are read once per room from the door records and bucketed in an 8 m grid, so a look-up never walks every door (RULE #1e).
- **Nobody stops in a square:** a door stop that is an EXIT is walked through (the walker is gone at the landing, as before); a door that
  leads nowhere is a stop just past its square; a counter's front, a spot, the spawn, a route point and a free cell inside a square are
  pushed just past it (`_hqOutOfDoorway`: straight in first, then beside it, only onto floor) or dropped; an arrival in a square (a door that
  locked on the way) walks straight on; a walker back in by a door walks straight on (was a 0.6-1.5 s stand in the doorway); "nowhere to go"
  steps out of a square before it waits.
- **Paths go round:** THE NAV's A* costs a door square's cells x3.5 unless the walk starts or ends in that square (`_hqNavDoorMask`, built
  once per finished lattice).
- **Never blocking:** a walker inside a square (crossing it on its way out) has its body folded (`_hqDoorwayFold`, its blocker found once per
  walker), so the officer walks through it, never into it.
- **Placed people:** `_hqSpawnCharacter` stands any non-player placed in a square (an agent, a native, an operative, a story character)
  just past it, onto floor within 0.5 m of its height. A posed / seated body (`pose`) stays with its chair: those are room work.
- **Probe:** `ThreeRenderer.hq.doorways()` = the squares + who stands in one now.
- **find-doorways.js** copies the person move and drops ROUTE (`--old-route` shows the old rows, `--as-placed` the data's places,
  `--people-only`). Today's building: people / walker rows in 72 rooms before, 28 after; every one left is a posed or seated agent /
  cast member, or a post in a room with no floor past the square (closets, the 4 m bays). Rooms failing at all: 85 before, 70 after; the
  rest are PROP rows (236), the rebuilt rooms' work in waves 2-4.

## DOOR HQ 2.0, WAVE 1: THE CLEAN-OUT AND ONE NAME (2026-11-26)
mondo's DOOR HQ 2.0 list (11-26; plan doc https://claude.ai/artifact/69S69c6y5uBALhoQmiYsCY, thread 1 "Clean-out and names"), done in
today's building before any rebuild:
- ONE NAME: data.js `hqOneNameApply()` (end of data.js) drops `sub` from every door and counter of a DOOR HQ room (ZONE_LOOKS doorhq),
  so plates, prompts, panels and the map read one name. map.js: the corner line inside HQ is the room's name alone (`_hqStripSub` ''),
  the map's this-room rows / register rows / search results / card header carry no second name or "where" alias, the load card's
  attribution is "D.O.O.R. Headquarters" (never the room's old sub). The elevator stops carry no sub. Bisect: `window.EW_HQ_OLD_NAMES`.
- THE NAMES: the Main Hall is THE LOBBY everywhere a door, a stop or the map names it (the plan's name; its upper level is the Lobby
  too, no name). The Padded Room is THE HOLD. (The room ids stay: `central_egress`, `padded`.) Story lines that say "main hall" are
  story text and were not touched.
- CUT (DOOR_HQ.cut.doors.central_egress): the Quartermaster (the Shop + Party Builder stay on the main menu), Arcane Engineering
  (the Map Editor stays on the main menu), Reception (`DOOR_HQ.retired.reception = 'central_egress'`; its stage join row is gone).
  The ID card (`idcard`, `_mountReactProfile`) and the intake sheet (`intake`, overlay `intake`, the laminator prop) are counters
  at Rhonda's desk, deg 157 / 127.
- KIT: her folding chair in front of Rhonda is gone; after the first quest's desk stage she STANDS off the desk's end (DOOR_CAST kit
  spot 2, deg 216 r 7.4), out of the line from the front door to Rhonda.
- NO WALKERS: every DOOR HQ room is `noWalkers` (hqRoomCrowdCap 0): no men in black, no Spy clerk, no roster walkers, no travellers,
  no online operatives. The story cast (DOOR_CAST / hqCastInRoom) is not capped. Bisect: `window.EW_HQ_OLD_WALKERS`.
- DEV TOOLS OUT: IT's Library (Spell Library), Bench (Balance Lab), Racks (AI Training Lab) and the Interrogation Room's table
  (the CPU training transcript) are gone. All four are on the main menu, Settings > Developer (the transcript button is new:
  map.js `_mmShowTranscript`, the same sheet `_hqTranscriptHtml` drew).

## THE SEAT HEIGHT (2026-11-26, DOOR HQ 2.0 wave 1, mondo: "the character kinda floats in the air on top of the chair")
- WHY IT FLOATED: `_hqSit` stood the walker's FEET on the seat height (`y = floor + cat.seat`), then the library sit clip
  (`Sitting_Idle_Loop`, pinXZ) dropped the hips onto its own invisible 0.40 m chair: the body sat a whole seat height (0.4-0.6 m)
  over every chair, feet in the air. Seated cast members stood on the floor and sat on the clip's 0.40 m chair whatever was under them.
- THE ROWS: every catalogue row with `seat` now holds the MEASURED top of its cushion and `seatZ` (metres forward of the prop's
  centre where the hips go, +Z = the seat's front), from the models themselves (a ray grid over each seat as `hq.propPreview` builds
  it, 2026-11-26). Several old guesses were off: curved_couch 0.30 (was 0.42), curved_office_couch 0.58, locker_bench 0.55,
  tulip_chair 0.32, egg_chair 0.54, molded_chair 0.40, catholic_pew 0.97 (the model is scaled tall), church_pew 0.79,
  royal_throne 0.62, royal_bed 0.82. A new seat model: measure it the same way (`seat`, `seatZ`), never guess.
- THE PIN (three-renderer.js `_hqSeatPin`): the sitter's feet stay on the seat's floor; after the mixer each frame the body (the
  model in its group, `_ew_hqBaseY` + `_ew_seatOff`) moves so the two THIGH bones lie `HQ_SEAT_LIFT` (0.085 m x height / 1.75)
  over the seat top (a rig without thigh bones: the hips, `HQ_SEAT_LIFT_HIPS`), AND across so the thighs' top is on the seat's
  spot: the sit clip leaves the hips ~0.28 m behind the body's root even with pinXZ (measured), so sitters had their backs through
  chair backs and the curved sofa's back. One bone pair a sitter a frame, no scene walk.
  The walker sits at the seat's `sx, sz` (H.seats). A seated cast member / native (`pose: 'hqSit'`/`'hqSitTalk'`) finds the
  nearest seat within 0.8 m on its floor ONCE (`_hqSeatFind`), moves onto its spot and is pinned to it; with no seat near it is
  left as before.
- LIMITS: one chair clip for every seat. A seat lower than 0.40 m puts the feet slightly into the floor (the 0.30 m couch: ~1 cm
  after the pin), a high one lets the feet hang (beds, throne, the locker bench), as in life.
- THE LOUNGER lies (catalogue `lie: true`): the walker lies flat on it with the residents' bed clip (`HQ_RES_SLEEP`, now on the
  walker's rig as `hqSleep`), feet to its foot; the chair sit had the legs through the deck.
- The seat's heading is read off its whole turn (`Euler YXZ` of the quaternion), not `rotation.y` (same answer today; safe for a
  flipped prop).
- Proof: the 16 seat kinds in DOOR HQ + Rhonda, `/mnt/project-files/sitting-fix/`.

## DOOR HQ 2.0, THE FLOOR PLANS (2026-11-26, thread 2)
The layout of the redesigned building is `docs/plans/door-hq-2/FLOOR_PLANS.md` + five pictures in `docs/plans/door-hq-2/plans/` (mondo OK'd
all five 11-25; he cut the Dream Lab from DOOR HQ: the way to the Astral Realm is the D.U.M.B.'s). Read it before building or moving any
DOOR HQ room: it says where each room sits, what it touches, and the rules every room thread keeps.

## DOOR HQ 2.0, MEDICAL (2026-11-26, wave 2)
mondo 11-26: "Improved medical facility, look more like a hospital, think Pokémon center". Built from FLOOR_PLANS.md (lobby level, east
of Rhonda: "counter, then beds") and LOOK_BOOK.md "Medical". Room id `medical` (kept: its counters, the wake-after-a-loss room, map.js's
Challenge button and HQ_PARTY_RULES.restCounter all read it).
- **The room:** 21 x 17.5 m (6 x 5 squares), 7 m ceiling; white `#F4F6F5`, mint dado `#9FD8C8`, coral cross `#D9473F`; linoleum, clean drywall and the cream ceiling (the look book's plaster and fibre tiles read grey and grimy on screen),
  mood `#F2FAFF` ambient 0.7, seven lights. South = the open front onto the Lobby
  (door row `lobby`: `open: { w: 14, h: 4.5 }`, no leaf; the Lobby thread's `open` opening + THE ROUND JOIN row
  `{ a: 'central_egress', door: 'medical', b: 'medical', bDoor: 'lobby' }` join it with no card). Middle: the nurse's counter
  (a `nurse_counter` proc, 7.2 m, mint front, coral stripe), THE HEALING MACHINE behind it (no nurse stands there: every DOOR HQ room is `noWalkers` since wave 1, so a room's `agents` never show; a nurse needs a story character, mondo's call), the cross on the back wall over
  everything. North: the ward behind a glass wall (five `glass_partition` bays; the open bay at the west end is the way in), four
  `hospital_bed`s, screens, drips, a trace, the stretcher, the x-ray. West: sinks, supplies, potions in a cabinet, the cooler. East: the
  STAFF ONLY door, the vending machine (potions through hqVendingApply), the wheelchairs.
- **Counters:** `cot` = the HEALING MACHINE (verb HEAL; map.js's rest panel: the party back to full, free), `chart` (your record, on the
  first bed), `desk` = CHALLENGE (`_goToCampaign`). One name each, no subs.
- **Four procs drawn in code** (three-renderer.js, after `pod_bed`; catalogue rows beside `eeg_rack`): `heal_machine` (a white console,
  a tilted tray of six slots with a small door in each; the slots light one by one, then all six flash, a 5.2 s loop on six
  materials + a little screen; the look book's missing prop 1), `glass_partition` (one 3.5 m bay of glass in a steel frame, a frosted
  band at eye height; a blocker), `nurse_counter` (the counter, a blocker), `med_cross` (the lit coral cross on a white disc, a wall prop).
- **The old wing, until the Works rebuild:** Medical's STAFF ONLY door (east wall) -> `medwing` `egress`. The wing's north door `ward`
  is now THE HOLD's (`padded` stands behind it in the medwing stage zone, at x -2.2 z -6.0, no card); the Interrogation Room stays on
  the wing's east door. `medical` left the medwing zone (a card between them). When the Works rebuild moves the Hold and the
  Interrogation Room down, take out the staff door and retire `medwing`.
- `node find-doorways.js medical`: clear.

## DOOR HQ 2.0, WAVE 2: THE LOBBY SHELL, THE OPEN FRONTS, THE FOYER, THE RING (2026-11-26)
The bare shell of the redesigned Lobby (`central_egress`), built from `docs/plans/door-hq-2/plans/1_lobby_level_plan.png` and the
upper-level plan, so the room threads can join to it. A clean sheet: the old hall's props, agents, bay doors and gallery are gone.
- **The room:** 49 m across (`radius: 24.5`), the gallery (the upper level, no name) a 7 m slab over the floor's outer band at
  5.25 m (`mezz: { inner: 17.5, outer: 24.5 }`), 14 m to the dome. THE FLOOR GOES ON UNDER THE GALLERY: three-renderer.js
  `_hqSurface` stands a walker below (curY under half the slab's height, or none given) on the floor there, and one up on the
  slab (`underGal`); before, a slab inside the drum was always the slab. No third ring (`ring3`) any more.
- **THE MAIN LINE runs north:** the Foyer at 180, Rhonda, the Training Room at 0. The gallery's doors: the Observatory (0), the
  Bureau of Continuity (125, the `execwing` door), the lift (330). Spawn deg 180 r 14 facing the desk.
- **THE FLUE** (`shell.flue: { r, tex, band }`): the column in the middle, floor to dome, marble with brass bands; solid to the
  walker and the boom. The Cube hangs off it (`cube.deg / cube.r`: 180, 10 m, over the main line).
- **THE SLIM DESK** (`desk.arc: [a0, a1]`): a 0.85 m curved counter over 130-230 degrees, open behind; Rhonda's chair (and her
  DOOR_CAST post, r 3.1) in the well between it and the flue. Scene E's shots that stood in the old well were moved.
- **THE TWIN STAIRS** (`free: true` on a stair row): flights in the void along the gallery's edge, from either side of the Foyer
  (166 -> 132, 194 -> 228), 30 steps; a `free` flight's mass is its own width, the floor past its outer side is walkable.
- **THE OPEN FRONT** (data.js `hqDoorOpening`, three-renderer.js `_hqBuildDoors` `openF` + `_hqOpenFrontFill`): a door row
  `open: { w, h }` is a doorless opening that size: no leaf, frame, lamp or plate. The drum is cut to it (`_hqDrumCuts` now uses
  the chord's angle) even before it is joined (a dark opening, press to enter); once a round join row names it
  (`HQ_STAGE_RULES.round`), the curve between the drum and the room's flat front is filled (floor, soffit, side walls) and
  `_hqStageRoundAt` lets the walker in from the drum's own arc. The room's side writes the same size on its `lobby` door.
  Built: the Door Store (35, 14 m), Medical (100, 14 m, joined in this PR), the Cafeteria (270, 17.5 m); the room threads add
  their own join rows.
- **THE FOYER** stays the 11-15 box (scene A's lift and logo wall), its double doors now on the main line at 180, dressed from the
  look book (podium, luggage cart, umbrella stand, two plants, two lamps); no inspector, no doorman, no clipBeside.
- **THE RING** (`ring_g`, bayShell.corridor): the staff corridor round the whole level, r 45.5-52.5 (7 m), a closed loop
  (`arc[0]: [0, 360]`), 4.5 m ceiling, the look book's carpet, plaster, panelling and brass. Two doors from the Lobby (62, 300).
  On its outer wall (`onRing`): IT 35, the Stair to the Woods 118, Your Office 140, Records 162, the Barbershop 215, the Subway
  350 (until the Garage). YOUR OFFICE IS BEHIND A CARD AGAIN (Lobby -> Ring -> Office) until the joins thread (plan threads 6/7)
  joins the Ring; its old hall join row is gone.
- `node find-doorways.js central_egress foyer ring_g`: 0 rows.
## DOOR HQ 2.0, THE CAFETERIA + THE KITCHEN (2026-11-26, wave 2)
mondo: "Bigger cafeteria". Built from FLOOR_PLANS.md picture 1 and LOOK_BOOK.md "Cafeteria" / "Kitchen". Room id `cafeteria` (kept), label
CAFETERIA, no sub, no room number.
- **The box:** 35 x 24.5 m (10 x 7 squares), 7 m high, on the Lobby's west side (the hall's door at deg 270). Its south wall's middle 17.5 m
  is the Lobby opening: door row `{ id: 'lobby', wall: 's', x: 0, open: { w: 17.5, h: 4.5 } }`, no leaf. The Lobby thread adds `open`
  (hqDoorOpening) and the hall's row; the join row `{ a: 'central_egress', door: 'cafeteria', b: 'cafeteria', bDoor: 'lobby' }` in
  HQ_STAGE_RULES.round lands when the Lobby shell is on main. Until then the hall's old `cafeteria` row (the Ring door) leads in at `lobby`.
- **The Kitchen is in the same room:** a 21 x 7 m strip behind the canteen (z −12.25 … −5.25, x ±10.5), walled by THE ROOM WALL
  (`room_wall`, a new proc, three-renderer.js; any box room can use it): a partition built in metres from its row (`len`, `wallH`, `t`,
  `dadoH`, `front` / `back` sheets, `holes` = openings, `sill` = a steel shelf through a hatch). It has no catalogue footprint: THE REAL
  COLLISION reads its slabs, so a doorway in it is walked through and a hatch is a wall to the waist. With `floor: '<sheet>'` it lays a
  1.5 cm floor patch instead (the kitchen's linoleum on the canteen's checkerboard). The front wall has a 12 m serving hatch (sill
  1.05 m) over the serving line and a 2.1 x 2.9 m staff doorway at its east end; a 4 cm lining tiles the room's north wall inside.
- **Retired:** the basement `kitchen` and `coldroom` (DOOR_HQ.retired -> `cafeteria`; out of HQ_WORLD basement's parts and joins;
  services' `kitchen` door and corridor_b's secret `coldroom` door cut). The Cold Room is folded into the Kitchen's west end. The old
  room's MOBIUS STRIP CLUB night variant is gone with it (one name a room).
- **Dressing:** four rows of four `psx_dinner_table_1` on the hero line with `cafeteria_chair` / `molded_chair` both sides (a few signed
  out), saucer pendants over them; booths down both side walls (two `psx_sofa_3` over a `psx_dinner_table_1`, the look book's stand-in
  until a diner booth model exists) under `false_window`s and sputnik lamps; the serving line (four `serving_line`), the till
  (`reception_wedge`), a big `wall_clock` over the hatch; the coffee corner in the east nook; the Kitchen's ranges, hoods, deck oven,
  sinks, shelving, fridges, two `steam_table`s at the pass and the prep island.
- **Decals:** a prop row may say `decal: false` to refuse its key's mark (three-renderer.js _hqBuildDecals): the kitchen's steel tables
  carried the Autopsy Room's blood (HQ_DECAL_RULES.byKey).
- **Kept clear:** the opening's lane (z > 8.75 across x ±9.1) and 3.5 m both sides of the kitchen doorway. `node find-doorways.js
  cafeteria`: 0 rows.


## DOOR HQ 2.0, WAVE 2: THE DOOR STORE (2026-11-26)
mondo: "The Hatch/The Dispensary/Shop needs to be renamed to Door Store and only door store and no subtitles. Needs to be a physical
store/shop that sells door. No buying races in story mode. No need for the party builder to be there either. Potions should be sold from
the vending machines". Plan: `docs/plans/door-hq-2/FLOOR_PLANS.md` (lobby level, north-east of Rhonda), `LOOK_BOOK.md` "Door Store".
- THE ROOM: data.js `DOOR_HQ.rooms.doorstore` (label DOOR STORE, nothing else), a box 21 x 17.5 m, 7 m high, charcoal walls, oak floor.
  Its front is OPEN onto the Lobby: the `lobby` row `{ wall: 's', x: 0, open: { w: 14, h: 4.5 } }` (no leaf) meets the Lobby's
  `doorstore` row through HQ_STAGE_RULES.round (`{ a: 'central_egress', door: 'doorstore', b: 'doorstore', bDoor: 'lobby' }`, no card).
  The `open` opening is the Lobby thread's (hqDoorOpening); the join row is inert until the Lobby's door is on main.
- THE STOCK: catalogue `store_door` (proc, three-renderer.js `_hqProcBuilders.store_door`): a plinth in the tier's colour, the teal
  D.O.O.R. frame, the leaf shut in it (T1 `leaf_wooden`, T2 `leaf_security`, T3 `leaf_vault`), jamb lamps (a pair a tier; the Tuned Door
  the six type colours), a halo, its own light, and a tag reading ITEM_RULES name + shopPrice LIVE. A row's `item` = a capture door;
  `leaf` with no item = a display door (the window display, the futuristic one). Face 180 = the front toward the Lobby (+z).
- THE TILL: counter `till` (overlay `pharmacy`, `shelf: 'doors'`). ONE shop panel, two shelves: data.js `HQ_DISPENSARY.shelves`
  (`doors` = hqBagCategoryOf 'doors', `potions` = the rest), `hqShopStock(shelf)`; map.js `_hqPharmacyHtml(shelf, title)` heads the panel
  with the counter's own name and the wallet, no subtitle, no blurb. HQ_DISPENSARY.room/counter = doorstore/till.
- THE VENDING MACHINES: data.js `hqVendingApply()` (end of data.js, after hqOneNameApply) makes EVERY `vending_machine` prop in a DOOR HQ
  room a VENDING MACHINE counter on the `potions` shelf (round room: its deg, 1 m in; box room: 1 m in from its wall, or its x, z).
  A room thread only places the machine. Bisect: `window.EW_HQ_NO_VENDING`.
- RETIRED: `DOOR_HQ.retired.dispensary = 'doorstore'`; the Medical Wing's `dispensary` door is cut (`DOOR_HQ.cut.doors.medwing`); the
  medwing stage zone no longer holds it. The Quartermaster (races, party builder) was cut in wave 1; nothing in story sells races.
- OTTO RUNS THE TILL (mondo 11-26: "Otto can be at the door store"): DOOR_CAST.otto's one spot is behind the till (x 0, z -7.7, hqArms); his old upper-level door posts are gone. The till is a low `exec_desk` (the booking desk's screens hid him). Probes: playtest_city.js sets EW_DISABLE_CAST, so pass `--pre=window.EW_DISABLE_CAST=false` to see the cast.
- THE PAWN SHOP LAYOUT (mondo 11-26: "the doors against the back wall behind a long counter, they are in front of the counter and otto so he
  is completely hidden. Think more pawn shop or ammo store"): all seven doors on plinths along the north wall (z -7.9, every 2.8 m, the vault
  in the middle), one long plain counter (proc `shop_counter`, 9.6 m, walnut + brass; mondo: "Just a normal counter", not glass cases) at z -4.6, Otto between them (z -6.0), the till counter in front
  (z -3.4). The shop floor south of the counter is open.
## DOOR HQ 2.0, WAVE 2: THE TRAINING ROOM (2026-11-26)
- One definition still: data.js `rooms.training_hall` (the look + the `prebuilt_training` board's room); `rooms.training` (the walk's
  room, Room 64) is built from it after the table. The 8 x 8 pad, its keys, its level and HQ_ARENA_RULES.own.prebuilt_training are
  unchanged (no rebake), so the lessons' tiles and the quest fight's seats stand.
- 63 x 63 m, 14 m to an open truss (`urban:MetalTruss1a`), concrete panels to 3.5 m, aluminium above. Grand doors on the south wall
  (`leaf_wired_double`, the Lobby's main line comes in here: the Lobby's `training` door, deg 0, `at: 'egress'`), a teal lane from them
  to the pad, white seams, a teal frame. The scoreboard stands at the north wall on the main line, four DOOR banners (`zone_banner`
  flag `door`) either side, the clock over it. High-bay lamps hang in a RING two squares off the pad (a lamp over the pad showed as a
  dark dot on the squares from the battle camera); the real lights hang over the pad.
- Kept: the east operators' deck (its stair now starts at x 7, two squares east of the scoreboard), the Range Console desk on the west
  wall, the orientation corner exactly where the cutscene `orientation_tv` is shot (TV cart -5.25, 29.4; desks z 26; Locke -6.35, 29.3),
  the coffee, Knox's and Ringer's DOOR_CAST spots. New: the sparring corner north-west (bags, wing chun dummy, racks), the locker row
  and benches east of the doors, round windows high on the north and west walls.
- Out: the psychic test chamber's tanks, brain racks, orbs, corner pylons (3.5 m tall a square off the pad), the screen wall, the
  subject chairs, the radiation sign, the floor slogan, every door blurb, the two nameless agents (`rooms.training.agents` = []).
- mondo's 11-12 call stands over the look book: NO SEATS round the pad (he had the bleachers taken out), so the look book's
  `bleacher_stand` rows were not built.
- Checked: `node find-doorways.js training training_hall` clear; walk + battle board probes (playtest_city.js, playtest_maps.js).
- **Joined (same day):** the Lobby shell landed (PR #2605) with the hall's `cafeteria` row at deg 270 (`open` 17.5 x 4.5); the round-join row
  `{ a: 'central_egress', door: 'cafeteria', b: 'cafeteria', bDoor: 'lobby' }` is in HQ_STAGE_RULES.round. Seen on screen from the Lobby floor.
- **CHEF (same day, mondo: "Chef in the kitchen/cafteria"):** DOOR_CAST `chef` (the chef race's model, `race: 'chef'`, name CHEF, no title):
  half the visits at the Kitchen's ranges, half at the head of the serving line. Out of every doorway square.
## DOOR HQ 2.0, WAVE 3: THE RING'S ROOMS + THE RING AS A HUB (2026-11-26)
Built from `docs/plans/door-hq-2/plans/1_lobby_level_plan.png` and LOOK_BOOK.md. Eleven rooms stand behind the Ring's outer wall, each behind
one door, each JOINED to the Ring with no load card.
- **THE RING AS A HUB:** THE ROUND JOIN took only the round hall (`radius`). data.js `hqRoundHubR(room)` now answers for a CLOSED ring corridor
  too (kind `bay`, `shell.full`: its `rOut`), so `HQ_STAGE_RULES.round` rows `{ a: 'ring_g', door: <ring door id>, b: <room>, bDoor: 'egress' }`
  stand a box room behind the ring's outer wall at that door's angle, turned to face the ring's centre. Only an outer-wall door joins (not a cap,
  not `side: 'in'`). three-renderer.js: `_hqRingHub` / `_hqHubR`; `_hqBuildBayShell` cuts the outer wall at each joined doorway (`_hqDrumCuts`,
  `_hqDrumBand`); the bay's floor, air and boom read `_hqStageRoundSurface` / `_hqStageRoundCam` past its wall; the crossing uses
  `hqStageWhereRound(rOut)`; a stage neighbour that is a bay is built with `_hqBuildBayShell` and lit with `_hqBayRoomLamps`. The ring and its
  rooms wear the hall's one rig (`_HQ_HALL_LIGHT`, ONE DOORWAY, ONE LIGHT), so nothing changes at a doorway. In the ring every joined room stands
  beside it; in a room only the ring does.
- **The rooms and their doors on the Ring** (central_egress `onRing` rows, clockwise from the Training Room's line; the angles keep the boxes clear
  of each other, checked by projecting each box through hqStageRoundGeom): IT 28 (17.5 x 14), Lost and Found 52 (14 x 14), Locker Room 74
  (14 x 17.5), Bathroom 95 (10.5 x 14), Stair to the Woods 118 (kept, 30 x 44), Your Office 141 (14 x 10.5, see below), Records 162 (17.5 x 21,
  5.25 m), Clock Room 187 (14 x 14, 5.25 m), Barbershop 211 (14 x 10.5), Lecture Hall 250 (21 x 21, 7 m, three tiers), Cubicle Floor 290
  (28 x 21). 4.5 m ceilings unless named. Each box room's door is `egress` on its south wall (the office's stays on its west wall). The H-Wing
  door (about 228) and the Garage/Subway door (350) are other threads'.
- **Kept counters:** Records' reading desk (`_goToCodex`); the Clock Room's FORM 365, punch clock, Code Red; the Barbershop's chair and mirror;
  the Lecture Hall's board. **Out:** IT's sysadmin/intern and its stair to the Server Room, the card catalogue's community maps (the map editor
  is on the main menu), every room's agents and npc/online spots (DOOR HQ holds story characters only), every subtitle.
- **Retired:** the Records Wing (`DOOR_HQ.retired.recwing = 'ring_g'`, its HQ_WORLD zone and stage zone gone). Cut (DOOR_HQ.cut.doors): the old
  third floor's doors to the Lecture Hall, Cubicle Floor, Bathroom and Locker Room; the old second floor's Lost and Found door; the Server
  Room's IT door; the pool's locker door; the crawlspace's stall. `lostfound`, `locker`, `classroom` left the works / annex HQ_WORLD zones.
- hqRingMoveDoors no longer writes `sub: 'BACK TO THE RING'` on a moved room's door (one name). Sedaniel's ring spot moved 20 degrees off the
  Cubicle Floor's door.
- `node find-doorways.js` on the eleven rooms + `ring_g`: all clear.
- **YOUR OFFICE, REBUILT BIGGER** (mondo 11-26 chose "Rebuild it bigger"): 14 x 10.5 x 4.5, the janitor's whole storeroom. The old closet's
  corner (desk, sink, breaker panel, cot, rug, the door on the west wall) moved WHOLE by x -4.2, z -2.95 to the room's north-west corner, and
  scene F (STORY_CUTSCENES.orientation_office: every `cam`, every `place` / `walk`) moved by the same offset, so every approved frame shows
  the same things. The rest is his: shelving on the north + east walls and back to back mid-room, the mop corner on the south wall. Broom,
  mop, shelving, fridge, Locke's stage post ("Waiting in your office.", 4 m in) and the janitor's post left the doorway. A later move of the
  corner = move the scene by the same offset.

## DOOR HQ 2.0, WAVE 3: THE WORKS, MIDDLE (the labs + the holding block) (2026-11-26)
Built from `docs/plans/door-hq-2/plans/4_works_middle_bottom.png` (left) and LOOK_BOOK.md "The Works, middle". A clean sheet of the old
fourth floor, the old medical wing's back rooms and the basement's server room. One stage, no card between the rooms.
- **THE GANTRY** (room id `labs` kept: the lift's floor 4 and H-Wing's two doors read it; label THE GANTRY, the lift stop too): a 38.5 m
  square hall (11 x 11 squares), 10.5 m to an open truss, round THE FLUE (catalogue `flue`, a new proc in three-renderer.js: the
  Incinerator's chimney as riveted steel, r 2.2 like the Lobby's, floor to ceiling, a ring of grating round its foot lit orange from the
  furnace below; foot 2.3, a blocker, its own light). Every wall = corner square, a 14 m room, a 3.5 m centre square, a 14 m room,
  corner square. North: the Cells, FREIGHT RAMP (x 0, a door: `{ room: 'factory', at: 'ramp' }`, the factory thread's), the Tank, and
  in the corners H-Wing's two plain doors (`mandela`, `upsidedown`, doors until the H-Wing thread moves them). East: Clone Disposal, the
  lift, ROOM X. South: the Server Room, THE STAIR (x 0, down to the `incinerator` room's `works` door, which now leads back up here),
  Supply Closet 4B. West: the Interrogation Room, the Hold.
- **HQ_WORLD zone `labs`** (y −30): every room's Gantry door is on its own SOUTH wall; north rooms rot 0, east rot 3, south rot 2, west
  rot 1; each stands HQ_WORLD_RULES.wallM behind the Gantry's wall. Supply Closet 4B's blast door into `supply` is joined as before.
  NOT on the stage: ROOM X (`orb`, sealed: its vault door wants L5, a joined door would swing open), the stair, the ramp, the lift, H-Wing.
  `hqWorldValidate()` reads clean (outside the plot dungeons' own rows).
- **The rooms** (one name each, no sub, no agents, no npcSpots except Clone Disposal's `clone`, which is YOU):
  the Tank 14 x 14 x 6 (the iso tank under one bulb, two cryo tubes), Clone Disposal 14 x 14 x 6 (the chute, the table, the gun, a
  body on a stretcher, your clone at the table), Room X 14 x 14 x 7 (the Object in a ring of rail; the dungeon's portcullis and the
  garden's L5 gate are doors on its back wall), the Server Room 14 x 14 x 6 (eight racks; its stair to IT is gone, IT has one door;
  its back door to Service Corridor B stays a door), Supply Closet 4B + the supply closet 10.5 x 10.5 x 4.5 each, the Interrogation
  Room 14 x 17.5 x 4.5, the Hold 14 x 17.5 x 4.5 (was 3.6 x 3.6), THE CELLS (new) 14 x 24.5 x 4.5.
- **THE INTERROGATION ROOM** (mondo: no CPU training, no table at the door, the mirror is a window): the door opens into the
  observation booth; 5.25 m in, a `room_wall` across the room with a 7.2 x 1.4 m WINDOW of dark glass and a doorway at its east end; the
  steel table stands in the middle of the room behind it, ~9.6 m from that doorway, under one swinging bulb. ROOM WALL GLASS
  (three-renderer.js `room_wall`): a hole may say `glass: <colour>` (or `true`): a see-through pane fills it, and its slab shuts the
  hole to the walker. Any room can use it.
- **THE CELLS**: a booking strip inside the door (height board, mugshot wall), then five cells a side down a 3.5 m aisle (`room_wall`
  between them, `psx_bars_metal_1` on the aisle: its catalogue row now has `rect: { hw: 1.25, hd: 0.06 }, block: true`, was a 1.25 m
  circle), a chain bunk in each, toilets, chains; a clear square at the far wall, where the link `cells_dungeon` (moved here from the
  old Dungeon's south wall) goes down to the Sewers' seventh cell.
- **Retired / cut:** `DOOR_HQ.retired.dreamlab = 'labs'` (no Dream Lab in DOOR HQ; link `rem_astral` cut), `retired.medwing =
  'medical'` and Medical's STAFF ONLY door cut (`cut.doors.medical`). Zones: `medwing` holds only the retired wing; `server` left the
  basement, `orb` and `dungeon` the annex (their doors there are doors).
- Moved with the rooms: the Interrogation Room's blood decal (under the table), the supply closet's stash (the left shelf's end).
- `node find-doorways.js labs cells tank disposal orb server closet4b supply interrogation padded`: all clear.
## DOOR HQ 2.0, WAVE 3: THE GARAGE, THE LIFT, THE SUBWAY (2026-11-26)
Built from the left side of `docs/plans/door-hq-2/plans/3_garage_works_top.png` and LOOK_BOOK.md "Garage". A clean sheet: the old drum's
plaza, quarter pipes, dock office, booth, attendant, lines and subtitles are gone. Room ids kept (`garage`, `tunnel`): the elevator's G
stop, the taxi and train links and the climb lesson all read them.
- **THE GARAGE** (`rooms.garage`, label GARAGE): a 49 m drum (r 24.5, 9 m to the roof) in a 52.5 m box. Angles clockwise from north.
  THE LIFT in the middle: a 7 x 7 m core, floor to roof, the elevator doors on its south face (door `elevator`, `wall: 'free'`, proc
  elevator, wide), a grind kerb round it (r 6, open at the doors), a yellow ring and the lane's dashed ring (r 12.25) painted round it.
  THE RAMP climbs the west side (spiral 290 -> 350 degrees, r 18-24.7, 0 -> 3.5 m, a pipe guard rail on its inner edge) to THE DECK over
  the north (bridge 350 -> 65, inner rail, open 6-14 where THE LADDER lands: HQ_WALK_LESSONS.climb, the plaque on the column at 355).
  At the deck's end the street gate: the `garage_ramp` up to daylight, the boom gate down, a ticket machine, the exit sign. Bays round
  the drum (yellow lines, 7.5 degrees each), ten cars on the ground and two on the deck, cones, barrels, tyres, a vending machine
  (potions, hqVendingApply) by the Subway opening, fluorescents in two rings (two flicker).
- **THE DOORS:** east (90) `works` = the Loading Dock's roller door (`leaf_wired_double`, wide, a closed `roller_shutter` either side,
  the cage lamp over it) in a 10.5 m alcove; it points at the old `dock` (`at: 'garage'`, the dock's door now lands `at: 'works'`)
  until the Works' factory room lands, then `{ room: 'factory', at: 'garage' }` (the factory thread switches it). South (180)
  `subway` = an `open` 7 x 4.2 m opening onto the platform. West (270) `ring` = the stair up to the Ring (the Ring's `subway` row
  at 350 now reads GARAGE and lands `at: 'ring'`). The taxi (`links.garage_taxi` a) stands in the south-west bays (x -12.73,
  z 18.19, face 35). The old secret `tunnel` hatch is gone (the platform is walked into now). H-Wing's plain door (the plan's
  north-west) is the H-Wing thread's.
- **THE SUBWAY** (`rooms.tunnel`, label SUBWAY): 14 x 35 m, 5.25 m up, the Metro pack, the track down the west side (`track_bed`
  x -5.6, `platform_edge` x -4.0; the train's free end `links.tunnel_downtown` a at x -4.3 z 6), columns scaled 1.3 to the roof,
  benches facing the track, the machines on the east wall. Doors: `garage` (north, `open` 7 x 4.2 at x 3.5), `stairwell` (south),
  the storm drain to the Woods (`links.woods_sewer`, east, secret) and the climb down to the Sewers (`links.tunnels_works`, west)
  unchanged. Its `ring` door is gone (the Ring leads to the Garage).
- **ONE STAGE:** `HQ_WORLD.zones.garage` (parts garage + tunnel, y -9, under the Lobby; HQ_STAGE_RULES.zones) with ONE door join
  `{ a: 'garage', b: 'tunnel', door: 'subway', bDoor: 'garage' }`: you walk from the car park down to the train, no card. A factory
  join can be added to the same zone (the Garage box's east wall is x 26.25 in the zone frame, z -300).
- Checked: `node find-doorways.js garage tunnel` 0 rows; `node find-softlocks.js garage` 0 traps (3 slots, harmless gaps under
  the deck); `hqWorldValidate()` no new errors.
## DOOR HQ 2.0, WAVE 3: THE DIVISION OFFICES ON THE GALLERY (2026-11-26)
mondo: "Offices for each division and their leader (Spirit realm, extraterrestrial, cryptid, etc)". Built from
`docs/plans/door-hq-2/plans/2_lobby_upper_level_penthouse.png` and LOOK_BOOK.md "The Lobby's upper level". mondo 11-26: Ringer leads
Spirit Realm, Glass leads Extraterrestrial (Forrest leads Cryptid).
- **THE GALLERY JOIN** (data.js `hqStageRoundJoins` / `hqStageRoundGeom` / `hqStageWhereRound`, three-renderer.js `_hqStageRoundLvl`,
  `_hqStageRoundAt`, `_hqStageRoundSurface`, `_hqStageRoundCam`, `_hqStageCross`): a round join row may name a LEVEL-1 door of the hall
  (the gallery). Its box stands on the gallery's floor (`rel.y` = the hall's `wallH`, `back.y` = minus it), its front `G.R` = `mezz.outer`.
  The walker on the gallery reads only the gallery's rooms, the walker on the floor only the floor's (a gallery room stands over a
  floor room in plan: the Cryptid office is over Medical). The upper drum is cut for a level-1 `open` door (`_hqDrumCuts(room, 1)`,
  the cut's `top` is absolute) and `_hqOpenFrontFill` takes the level's floor and wall radius. Walked in from the gallery with no card
  (probe 11-26: gallery -> CRYPTID DIVISION, `where` says cryptid).
- **THE LOBBY'S GALLERY IS 7.1 m HIGH** (was 5.25): `central_egress.shell.wallH` 7.1, so a gallery room's floor stands over the 7 m
  front rooms (Medical, Door Store, Cafeteria) with no overlap. The dome is 15.85 m, the Cube at 11.4 m, the twin stairs 38 steps.
- **THE FIVE ROOMS** (box rooms, front = the `lobby` row on wall `s`, `open: { w, h: 4.9 }`, joined by HQ_STAGE_RULES.round):
  OBSERVATORY (`observatorium`, 0 deg, 17.5 x 17.5 x 7 m, its counters chart / projector / shelf and the Singularity screen kept),
  CRYPTID DIVISION (`cryptid`, 72, 17.5 x 14, the hunting lodge, Forrest), BUREAU OF CONTINUITY (`continuity`, 140, 14 x 14, the motto
  plaque + canon notices counters; the `bureau_vatican` painting moved to its north wall x -2.6 and keeps its own gate), SPIRIT REALM
  DIVISION (`spirit`, 220, the seance parlour, Ringer), EXTRATERRESTRIAL DIVISION (`extraterrestrial`, 288, space age, Glass).
- **THE GLASS FRONT** (catalogue `office_glass` / `office_glass_door`, proc `office_glass`): 3.5 m bays floor to 4.9 m; the door bay has
  no pane under its 3 m transom and the brass plate over it reads the row's `text` (room name, leader). `frame` = the mullions' colour.
- **`walk: [t0, t1]`** on a box door row = the bay you walk in by; find-doorways.js checks that bay's clear square only (the panes
  beside it are the front). `node find-doorways.js central_egress cryptid spirit extraterrestrial continuity observatorium`: clear.
- **DOOR_CAST:** Forrest -> `cryptid` (his old gallery post is gone), Glass -> `extraterrestrial` (only), Ringer -> `spirit` 0.8 /
  the Training Room 0.2. From the Lobby floor the glass fronts and plates read; a leader is seen from the gallery (7 m up, the floor's
  eye line only reaches the offices' upper walls).
- **RETIRED:** `execwing` (THE EXECUTIVE SUITE) -> `continuity`, `trophycase` (Room 111) -> `central_egress`: THE TROPHY CASE is a
  cabinet on the Lobby's wall at 238 deg (`trophy_case` prop + counter `trophies` -> `_mountReactTrophies`). The `execwing` HQ_WORLD
  zone and its stage entry are gone. The Bureau's old GATEKEEPER + 24 Keys gate on its door is gone with the door (the front is
  open glass); the painting to the Vatican keeps its gate.

## DOOR HQ 2.0, WAVE 3: THE WORKS' FACTORY (2026-11-26)
mondo 11-26: "DOOR Works needs to be fleshed out more ... should be more dungeon like in terms of layout and navigating". Built from
`docs/plans/door-hq-2/plans/3_garage_works_top.png` (the right-hand drum) and LOOK_BOOK.md "The Works, top". Room id `factory`, label
THE WORKS, one box room 77 x 77 m, 8.75 m to a truss ceiling, WRITTEN BY `docs/plans/door-hq-2/factory.js` (edit the tool, then
`node docs/plans/door-hq-2/factory.js --write`; it replaces the block between the FACTORY markers in data.js).
- **The shape:** the drum (r 38.5, touching the box's four walls) round the Incinerator's flue (r 4.5, the `works_flue` proc), the rooms
  as wedges between straight `room_wall`s. Two new procs (three-renderer.js, after `room_wall`, catalogue rows beside it): `arc_wall`
  (a curved partition in a box room: `r`, `a0`/`a1` in compass degrees, `holes` by angle with a lintel; collided by its own bands;
  keep a row under ~60 degrees) and `works_flue` (riveted steel, soot bands, `mouths` = the Chute's lit opening + the trough).
- **ONE WAY THROUGH** (compass degrees, metres from the flue): the roller door (box door `garage`, west wall, open 7 x 5.2 m) >
  LOADING DOCK (252-292, out to in) > the freight opening by the flue > WAREHOUSE (292-40: two long racks at r 18.5 and r 26, open at
  alternate ends, so you weave out) > THE LINE (40-105: in at the drum, two belts at 62 and 82 degrees to the Chute, the hero shot
  between them) > a door by the Chute > DOOR GARDEN (105-150, in to out) > AUTOPSY ROOM (150-182) > the ramp bay (172-188, 7 m deep)
  > FREIGHT RAMP (box door `ramp`, south wall, open 7 x 5.2 m, to `labs` at `factory`). Off the service corridor (r 35-38.5,
  188-252, a dead end at the Dock's wall): CONTROL ROOM, BOILER ROOM, LAUNDRY. Their wedges stop at r 14 (the narrow points are shut).
- **Changed from the picture:** the inner service ring and the corridor behind the Warehouse, the Line and the Garden are not built:
  a ring corridor joins every room to every other and there would be no one way through. The rooms run to the flue and the drum
  there; the corridor stands where the back rooms open off it.
- **Counters (one name each, by-id panels in map.js):** `line` THE LINE (by the Chute), `bed` THE BEDS, `parts` THE PARTS, `feeds` THE FEEDS.
- **Retired into `factory`:** `works`, `warehouse`, `autopsy`, `doorgarden`, `control` (the old second floor), `dock`, `laundry`,
  `boiler` (the basement's). The SECOND FLOOR zone is gone from HQ_WORLD; the basement zone lost the three parts and their joins
  (doors cut: `services.laundry`, `corridor_a.boiler`). The car's stop 2 is THE WORKS, landing at the roller door. The Incinerator
  stays its own room, down the labs' stair (the labs thread). The Garage's roller door is its door `works` -> `factory` at `garage`.
- Lights: 15 shell lamps in sodium (`mood.light 0xffb070`, ambient 0.42), high-bay lamps under the truss, a `light_glow` at the Chute,
  the grow lamps' purple. `node find-doorways.js factory`: clear.
- **The join (merge with the Garage):** the factory is a part of HQ_WORLD.zones.garage at (64.95, -300, y -9), its west roller door `garage` (leaf_wired_double, wide) joined to the Garage's east `works`, no card. The ramp to the labs is still a card (the labs zone is 21 m lower). Proc fields: `arc_wall` reads `arcR` + `sheet`/`sheetColor` (never `r` / `wall`: a box room places a row with a string `wall` ON that box wall), `works_flue` reads `flueR` / `flueH`.

## DOOR HQ 2.0, WAVE 4: THE LEVEL JOIN, THE LOBBY LEVEL AS ONE PIECE (2026-11-26)
mondo: "Ideally you can redesign it to be more connected and way less loading screens". The Lobby, the Ring, every room round them and
the Training Room are one stage now: you walk from the Foyer to the Training Room, into any office, shop or Ring room and back with no card.
- **THE RING MOVED OUT TWO SQUARES** (`bayShell.corridor.rings[0]` r 52.5-59.5, was 45.5-52.5): the Cafeteria's back corners stood at r 52.2,
  inside the old Ring. The Ring's rooms stand behind its outer wall by angle (hqStageRoundGeom), so they moved out with it; no box overlaps
  another or the Ring (checked by projecting every box).
- **THE LEVEL JOIN** (data.js `HQ_STAGE_RULES.concentric: [{ a: 'central_egress', b: 'ring_g' }]`, `hqStageConc`): two round hubs that share
  a centre stand on one stage at the same frame. Each open door of the Lobby whose action leads to the Ring, paired with the Ring's open
  inner-wall door leading back, is a PASSAGE: 7 x 4 m, the Ring's carpet, plaster, panelling and strips (three-renderer.js `_hqConcFill`, a
  lamp half-way, `_hqBayRoomLamps`), its inner wall cut (`_hqDrumCutsIn`). Three passages: NORTH (0, the main line, Lobby door `north` with
  `ringIn: 'egress_main'`), EAST (67.5, `bay_celestial`, was 62) and WEST (315, `bay_terrestrial`, was 300); all three were leaves before.
  The crossing (`hqStageWhereConc`): into the Ring 1 m past its inner wall, into the Lobby 1 m inside its drum. Feet, air and boom in a
  passage: `_hqPassJSurface` / `_hqPassJAir` / `_hqPassJCam` (both hubs answer for them with or without the stage; past the far end they ask
  the other hub). Four vending machines moved off the passage mouths (347, 13, 80, 327).
- **THE PASSAGE JOIN** (`len` on a `HQ_STAGE_RULES.round` row): the box stands `len` m further out and the hub's open door's fill
  (`_hqOpenFrontFill`, now on a Ring's outer wall too) is a corridor with strips. THE TRAINING ROOM: the Ring's door `training` (0, an
  `onRing` row of the Lobby), `len` 10.5, the Training Room's south door an open front 7 x 4 (was the grand double doors). Its way back
  lands on the Ring (hqRingMoveDoors).
- **WHAT YOU SEE ONE HOP ON** (`beside` + `portal` rows): from the Ring the Lobby and its open-fronted rooms (Medical, Door Store,
  Cafeteria, the five gallery rooms), from the Lobby the Ring and the Training Room, from a Ring room or the Training Room the Lobby. A
  portal room is drawn only while a doorway to it is on screen (THE PORTALS now run in a DOOR HQ hub too: a Ring room behind its shut door
  is not drawn). The load card waits for these rooms too (`wait`), so the walk itself never shows one building.
- **KEPT BUILT:** on a joined level the stage keeps up to `HQ_STAGE_RULES.levelKeep` (26) rooms built when you walk away (detached, not
  drawn), so the way back attaches them with no rebuild.
- **STILL A CARD (11-26), and why:** the lift (a ride between floors, the car is its own room); the Ring's stair down to the Garage (the
  Garage is 9 m under the Lobby in another frame; it needs a stair passage that drops, THE PASSAGE JOIN with a fall, not built); the Works'
  freight ramp to the Gantry and the Gantry's stair to the Incinerator (two HQ_WORLD zones 21 m apart; same missing piece); the Foyer's
  street door; H-Wing's plain doors (the impossible-doors thread's); the Training Room's service stair and the Condemned Crossing (a
  dungeon). Off: `window.EW_HQ_NO_STAGE` (every passage is a dark opening you press, a card to the Ring).

## DOOR HQ 2.0, WAVE 4: THE WORKS, BOTTOM (the Incinerator + the ritual rooms) (2026-11-26)
Built from the right side of `docs/plans/door-hq-2/plans/4_works_middle_bottom.png` and LOOK_BOOK.md "The Works, bottom". A clean sheet of
the old 8 x 8 m Incinerator and the third floor's small Ritual and Sacrifice Rooms. One stage, no card between the five rooms.
- **HQ_WORLD zone `incinerator`** (y -60, under the Gantry; HQ_STAGE_RULES.zones): THE INCINERATOR is the hub; one room a side, each one's
  door to it on its OWN south wall (the labs' turns: north rot 0, west rot 1, south rot 2, east rot 3), HQ_WORLD_RULES.wallM apart.
  The Gantry's `stair` door now leads to `downstair` at `labs` (a card: the Gantry is its own zone 30 m higher). The old `works` door
  of the Incinerator is gone.
- **THE STAIR** (`downstair`, 14 x 28 x 14 m, new): you land on a 5.25 m deep landing 7 m up (terrain plateau; the door `labs` carries
  `y: 7`) and walk down ONE built stone flight 7 m wide (terrain ramp `stairs`, `built`, cheek walls; a pipe rail either side on the
  landing's front edge) toward the Incinerator, seen through the 7 m opening at its foot (door `incinerator`, `open` 7 x 7).
- **THE INCINERATOR** (`incinerator`, 31.5 m box, 24.5 m high): THE DRUM (hqRingWalls r 14, floor to ceiling, old brick blackened, open
  at the four doors, jamb walls out to the box wall); THE PIT (a terrain `plateau` r 8.5 `sink` -10.5); THE PARAPET round it
  (hqRingWalls r 8.85, **1.35 m**, `glass: true` so the fire shows from the catwalk (a solid parapet read as a black wall), a pipe handrail outside it; the walker jumps 1.3 m, a 1.1 m wall was jumped into the pit); the floor round it is grating
  (the catwalk). Doors: `stair` (n, open 7 x 7), `ritual` (w), `sacrifice` (e), `antechamber` (s, open 3.5 x 5).
  **`terrain.noRescue: true`** (new, data.js hqTerrainCompile): a room with no plan always got THE RETURN GUARANTEE's rescue ramps out
  of a pit; for a pit walled all round they carved ramps up through the catwalk (dips 1.5-8 m deep at r 9-14). The flag skips them;
  `node find-softlocks.js incinerator` reads 0 traps with it.
- **THE FURNACE** (catalogue + proc `incinerator_furnace`, three-renderer.js, beside `flue`): the row stands at `y: 1` with `lift: 1`
  (a terrain room's prop over a sunk pit lands at max(ground, y); `lift` takes the drawing back to the floor). It draws the pit's iron
  rim and hot lip, the blackened brick shaft, the fire bed (an orange floor, a white-hot heart, 14 flame sprites, a column of nine big flames up the pit whose top ones lick over the parapet, a point light down in the pit), two girders across,
  THE FLUE hung from the ceiling to 9 m (r 3.2, soot bands, a flared mouth with a hot rim), a point of daylight up inside it with a
  faint shaft, four door leaves (`_hqWorksLeaf`) falling out of the mouth into the fire on a 6.5 s cycle, embers rising. One ticker,
  no scene walk. Its catalogue light is the room's key light (`lights: []`, `keyLamp: 0`). Params: `pitR`, `pitD`, `roomH`, `flueR`, `flueBot`.
- **THE RITUAL ROOM** (`ritual`, 28 x 17.5 x 7, west): obsidian floor, the circle + candle ring in the middle, the altar against the far
  wall between two hooded figures and two candelabra, four braziers, catacomb walls, robes on racks in the west bay, the cauldron and the
  bones in the east. Counter `order` kept. Its old doors to the Dungeon and the Sacrifice Room are gone (the Dungeon's `ritual` door is
  in `DOOR_HQ.cut.doors.dungeon`).
- **THE SACRIFICE ROOM** (`sacrifice`, 21 x 14 x 7, east): the slab, drain, chains, three hooks, the iron maiden, the bier, the stocks,
  the stapler table; counter `altar` kept; the ladder `hatch` up to the crawlspace stays (the crawlspace's only way in).
- **ANTECHAMBER** (`antechamber`, 14 x 14 x 7, south, new): pews down both side walls, a brazier, two hooded figures, the robes; straight
  across from the opening the plain white door `hwing` into H-Wing (`{ room: 'hwing_floor', at: 'works_bottom' }`; the H-Wing thread's
  end lands at `antechamber` / `hwing`).
- No agents, no npcSpots (story characters only in DOOR HQ). One name each, no subtitles. Lines kept from the old rooms; nothing new written.
- Checked: `node find-doorways.js incinerator downstair ritual sacrifice antechamber labs` all clear; `node find-softlocks.js incinerator
  downstair` 0; `hqWorldValidate()` the same 255 rows as main (none name these rooms).
## DOOR HQ 2.0, WAVE 4: H-WING (2026-11-26)
Built from `docs/plans/door-hq-2/plans/5_h_wing.png` and LOOK_BOOK.md "H-Wing". A clean sheet: the old H (legs, crossbar, typing pool, hum
room, six offices), the H-Wing lobby and its lift stop are gone. WRITTEN BY `docs/plans/door-hq-2/hwing.js` (edit the tool, then
`node docs/plans/door-hq-2/hwing.js --write`; it replaces the block between the `<H-WING>` markers in data.js).
- **THE HALLS** (`hwing_floor`, label H-WING, 112 x 77 m, 3.5 m ceiling of fibre tiles): a plan room (`terrain.gen` look `walls`): three
  long halls (north, middle, bottom) and the cross halls, all 7 m wide, carve a solid mass of yellow wallpaper into blocks, as the
  picture draws them. Inside three blocks, rooms that are more of the same: THE CUBICLES (desert block, in from the west hall), THE
  BREAK ROOM (pines block, from the east hall), THE TYPING POOL (pool block, from the bottom hall). South of the bottom hall, THE BACK
  HALLS (3.5 m): a turn, a dead end with a dead vending machine, an office nobody uses and the `loop` door (south wall), which comes
  out at the Ring's door, inside, facing in. An even grid of `fluorescent` with every sixth a `flicker_tube`, 17 point lights at the
  crossings, mood `#F1EBC0` ambient 0.65. Plan grid in the tool = metres from the top-left; the room frame is centred (x - 56, z - 38.5).
- **ONE PLAIN DOOR FROM EVERY LEVEL** (`leaf_white_wood`, label H-WING, no plate), the shortcut network. H-Wing's end / the level's end:
  `ring` (north wall) / `ring_g` `hwing` (a central_egress `onRing` row, deg 228, between the Barbershop and the Lecture Hall);
  `upper` (north) / central_egress `hwing_upper` (level 1, deg 180: the gallery's back wall over the Foyer); `garage` (north) / garage
  `hwing` (free door in the drum wall at deg 280, between the Ring stair and the ramp's foot; the plan's north-west is under the ramp);
  `works_top` (north) / factory `hwing` (free door, deg 228, in the service corridor between the Boiler Room's and the Laundry's doors;
  in factory.js); `works_middle` (west) / labs `hwing` (the Gantry's north-west corner, where the Mandela door stood; the Upside-Down
  door is gone); `works_bottom` (east) / the Incinerator (lands at its `works` door until the Incinerator thread's Antechamber is on main; that thread re-points it to antechamber `hwing`). Nothing is joined: every one is a card (the impossible-doors thread may make them portals).
- **THE ROOMS ON THE BLOCKS** (free doors against a block's face; `face` = the way into the hall): the six uncanny rooms keep their
  dressing and their room ids: the Mandela Room (`mandela`, its `labs` door now leads to H-Wing), the Upside-Down Room (`upsidedown`,
  same), Home (`hwing_home`), the Thirteenth Floor (`thirteenth`, its `crawl` panel is a plain door now), the Swimming Pool
  (`natatorium`, its `garden` door), the Garden (`garden`, its `annex` door; its pool door is gone, its L5 gate to Room X stays).
  GROWN (mondo: no room that small): the Mandela Room and the Upside-Down Room 7 x 6 -> 14 x 12, Home 4 x 7 -> 8 x 14 (every x / z in
  them doubled, heights kept), the pool 18 -> 21 m wide (its deck clears the door). All six are `noWalkers`, no npc spots (the Thirteenth
  Floor keeps its clone: it is you).
- **THE VIGNETTES** (`hwing_desert` DESERT AT DUSK, `hwing_pines` SNOWY PINES, `hwing_corn` CORN FIELD, `hwing_moon` THE MOON): 28 x 38.5 m
  OPEN rooms (`edge: 'open'`: nothing stands at the bound, the ground runs out) under their own sky: the desert = the opening's road at
  sunset (`sky.hold` 18.85, the one road across, saguaros, a pair of power poles), the pines = a snowy night (`lock` 22, a ring of snow
  pines + pines inside, falling snow), the corn = the Ranch's night (`hqRanchShell`), rows of `corn_row` either side of a path, the
  moon = deep space with the Earth hung over the horizon and a flag. Each has door `hall` (south edge, where you arrive: the door you
  came in by stands alone behind you) and door `lone` (north edge, across the room): `lone` comes out at H-Wing's `<name>_out` door
  on ANOTHER face of the same block (the desert's on the middle hall, the moon's on the east hall, the corn's further down the bottom hall).
- **RETIRED / CUT:** `DOOR_HQ.retired.hwing_lobby = 'hwing_floor'` (no H stop on the lift); HQ_WORLD.zones.hwing = the halls only, no
  joins; the annex zone lost the Garden and the pool; `DOOR_HQ.cut.doors`: annex `garden`, crawlspace `thirteen`, deadend `hwing`.
  HQ_ROOM_HOLES' old `hwing_floor` row dropped. `DOOR_HQ.hwing.rooms` / `.entries` list the new rooms and the six level doors.
- Checked: `node find-doorways.js` on the halls, the vignettes, the six rooms, garage, factory, labs, central_egress, ring_g: clear
  (the Antechamber's door is the Incinerator thread's, checked there). `node find-softlocks.js` on the five new rooms: 0.

## DOOR HQ 2.0, WAVE 4: THE PENTHOUSE (2026-11-26)
Built from the right side of `docs/plans/door-hq-2/plans/2_lobby_upper_level_penthouse.png` and LOOK_BOOK.md "Penthouse". A clean sheet:
the old executive lobby (the assistant, the guard, the floor panel), Room 4C and Room 8 are gone. Room id kept: `executive` (the car's
PH stop lands at its `elevator` door and keeps its gate, minClearance 4 + 12 Keys: locked until late). Label PENTHOUSE, nothing else.
- **ONE LONG ROOM**, 31.5 x 63 m, 7 m high, reached only by the lift (its one door, north wall at x -5.25). The north half (z -31.5 .. 3.5)
  is roofed: the lounge (two Chesterfields under a chandelier, a wingback, the Greek couch, the bust, the piano in the north-east corner),
  and THE CORNER OFFICE, a glass box on the east side (x 5.25 .. 15.75, z -24.5 .. -7; five `office_glass` bays, the door bay in the middle
  with CORNER OFFICE over it, `room_wall` sides 4.9 m): the desk with its back to THE WINDOW (`false_window` at h 4, on the room's east
  wall, the building's outside, which a round building with no outside should not have). The "impossible doors" thread may make it a portal.
  The south half is under the night sky: THE INFINITY POOL (24.5 x 10.5 m, lit from below), its weir ON the room's south line, and past it
  nothing: no wall, no ground, only the sky under the edge. Loungers, two umbrellas, palms in planters, globe lamps.
- **Three shell fields (three-renderer.js, box shell; any box room):** `canopy: [{ x0, x1, z0, z1 }]` = a ceiling over part of an OPEN
  room (a sky of its own); `sides: { n|s|e|w: 'open' | 'low' | 'walls' }` = one side's own edge (the pool's south side is `open`);
  `apron: false` = no ground strip or skirt round an open room (nothing below the edge). The walker stops at the room's bound.
- **`infinity_pool` reads its row:** `poolW`, `poolD` (metres; the catalogue row's `rect` must match: `penthouse_pool` = 24.5 x 10.5),
  `fall` (how far the water drops past the weir), `glow` (the basin lit from below). Old rows unchanged (6 x 3.6).
- **RETIRED:** `corner` and `pool` -> `executive` (DOOR_HQ.retired); the PH zone in HQ_WORLD and its HQ_STAGE_RULES entry are gone (one
  room, nothing to join). `links.weir_bermuda` end a stands beside the weir now (x -14, z 27).
- `node find-doorways.js executive`: clear.

## DOOR HQ 2.0, WAVE 4: THE IMPOSSIBLE DOORS (2026-11-26)
mondo: "wonder if you could make some doors work like the portal gun to allow this (disorienting architecture or non Euclidean
geometry)"; H-Wing: "open a door and it leads to an outside room with a lone door standing across the other side, walk to it and open it
and I'm back in h-wing"; "way less loading screens". A door of one room and a door of a room that stands anywhere are ONE doorway: no
card, no load, and the two rooms never have to fit next to each other.
- **The rows** (data.js `HQ_STAGE_RULES.impossible`, each thread adds its own): `{ a, door, b, bDoor }` = THE DARK DOORWAY (the opening
  is black; you walk into it, the camera follows you into the dark, and you are in `b`). `see: true` = THE SEE-THROUGH DOOR (you see `b`
  through the open frame before you step in, the walker who went through is seen in it). `look: true` = a window onto `b`, never walked
  through. `window: { wall, x | z, y, w, h }` in place of `door` = a picture on a box room's wall with nothing cut (a prop or painted
  window's glass; always `look`); `below: <m>` stands `b` lower than the doorway (a window looking down onto it). Either end may be a
  box room's wall door, a box room's FREE-STANDING door (`wall: 'free'`, `x`, `z`, `face` = the heading its front faces: the lone door
  in a vignette; it works from its front only, from behind it is a door in a field) or a door of a round hub (the Ring, the Lobby, its
  gallery); never two hubs. Any room may have any number. `HQ_STAGE_RULES.impDropM` / `impScale` / `impSeeM` / `impDepthM` tune it.
- **How it works** (data.js `hqStageImpJoins` / `hqImpDoorFrame` / `hqStageImpGeom` / `hqStageImpNeighbours` / `hqStageImpDoorJoin`;
  three-renderer.js THE IMPOSSIBLE DOORS, `_hqImp*`): THE STAGE builds `b` as a neighbour of `a` (its builders, gate, warm-up, lamps,
  people), placed for the walk as if it stood right behind the door (THE DOOR JOIN's geometry: `b`'s door `wallM` past `a`'s, its way
  out pointing back in) but DRAWN `impDropM` (3,000 m) under it, so it never shows through a wall and its lamps never light the wrong
  room (the lamp budget and the LOD levels read it where it is walked). The doorway is cut, lined and swung like a joined door's. Once
  the walker's middle passes the doorway's plane inside its frame, the floor, air and boom past the plane are `b`'s; when the camera
  passes it too (or the walker is 4.5 m in, or in first person) the stage swaps: you stand in `b`. The doorway is a box from the plane
  into the far side: black, or (`see`) the far room drawn from the camera moved by the drop into a render target (the mirrors' rule:
  each pixel reads what the eye sees there; everything on this side of the plane clipped off), only while it is on screen, within
  `impSeeM`, and from the front. The far room is drawn by this room's light until you cross (then THE BLEND eases to its own).
- **The rows today:** THE WORKS STAIR (`labs.stair` -> `downstair.labs`, dark: the Gantry's stair door opens onto the Stair's landing,
  7 m up, with no card, and the Stair is staged with the Incinerator, so the Gantry to the pit is one walk) and ALL FOURTEEN of H-Wing's
  free-standing plain doors, see-through: the four vignettes (`desert`/`desert_out`, `pines`/`pines_out`, `moon`/`moon_out`,
  `corn`/`corn_out` -> each vignette's `hall` / `lone`) and the six uncanny rooms (`mandela`, `upsidedown`, `home`, `thirteenth`,
  `pool`, `garden`). Walked in the probe: H-Wing -> the Desert at Dusk -> its lone door -> back in H-Wing at `desert_out`, then the
  Gantry -> the Stair, no card either time.
- **Two doors to one room** (a vignette's hall door and lone door): data.js gives the room ONE neighbour with an `alts` row per doorway;
  the renderer (`_hqImpAlts`) stands the part behind the doorway nearest the walker (2 m of hysteresis, never while you are in one; the
  move happens 3,000 m under the floor). The other doorway is dark until you come nearer to it.
- **THE BUILD REACH** (`impBuildM` 30, `impKeepM` 60): a room behind impossible doors is built only while you are within 30 m of one of
  its doorways, and taken down once you are 60 m from all of them (H-Wing has ten such rooms; it never holds them all). Until it stands
  its doorway is black and walking in is the plain door (the card).
- **THE THRESHOLD:** through the far wall's thickness and a body past it the floor is the doorway's own (asked alone, the far room reads
  its own wall there and the walker stalled on the plane).
- **THE CORNER OFFICE WINDOW** (11-26, mondo: "probably the city"): the Penthouse's `false_window` (east wall, z -15.75) looks down from
  34 m onto `penthouse_city`, a room that is only ever SEEN (168 m square, open, no doors, no people): a boulevard of the city's own pack
  shop blocks (`ebd_buildings_bld_00`..`09`, the ones Disaster City wears), lamps, palms, traffic. In DAYLIGHT while the Penthouse stays in
  its night. The row: `{ a: 'executive', window: { wall, z, y, w, h, inset }, b, at: { x, z, y, face }, look: true, day: {...} }`.
  New row fields: `at` = a point of b to look from in place of `bDoor` (face = the heading back toward a); `inset` = how far into the room
  the window's picture stands (in front of the wall trim, behind the blinds); `day: { sky, fog, hemi, ground, hemiI, key, keyI, fogK }` =
  the far room drawn by day: for the pass this room's sky light and key light wear the day's colours (no light is added: a light added
  changes every program), the clear is the sky colour, the night sky is hidden, the fog thinned by `fogK`. A `false_window` prop on the
  window's spot hides its painted view while the real one shows (`g._ew_fwPaint`, `_hq.falseWins`). Every see-through pass also moves the
  height fog's floor down with the far room (it read the drop as deep under the floor: a grey haze).
- **Not yet:** the far room's sky in a see-through door is the first open-air room's (another vignette's doorway shows no sky until you are
  in its hall).
- Off: `window.EW_HQ_NO_IMPOSSIBLE = true` (re-enter). Console: `ThreeRenderer.hq.impossible()` -> `{ id, in, crossed, recs: [{ id, door,
  see, look, on, shown, drawn, d }] }`. RULE #2: viewer-local, nothing on `state`, nothing relayed. RULE #1e: the frame reads only this
  room's doorways.

## DOOR HQ 2.0: RHONDA AT A REAL DESK (2026-11-26)
mondo: "rhonda's desk needs to be an actual desk like there is space underneath the counter to place her legs under, like scoot her in
because she just seems so far away when i try to talk to her, she should fit comfortable up against the desk and have her arms on the
counter top if you can".
- THE KNEE SPACE: the Lobby's `desk` row takes `knee: <slab m>` (three-renderer.js `_hqBuildDesk`, the `arc` branch): the top is a 5 cm
  marble slab with a wood underside and a short apron, the front panel stays (its inside face wood), NO back panel to the floor, so the
  sitter's legs go under it. Without `knee` a desk builds as before. The walk is unchanged (the counter's band is still solid to walk).
- THE HEIGHT: 1.05 -> 0.80 m (a desk, not a standing counter); the five things on it (`crt_terminal`, `desk_lamp`, `papers_b`,
  `coffee_mug`, `laminator`) moved down with it (`y: 0.8`).
- SCOOTED IN: her chair (`office_chair`) and DOOR_CAST.rhonda's spot r 3.1 -> 3.98 (the counter's inside edge is 4.0): hips at the
  edge, knees under the slab at r 4.3, her front about 0.1 m off the edge. Measured with the probe's bone read-out.
- HER ARMS ON THE TOP: a new cast pose `hqSitDesk` (sprites.js _CAST_POSES: UAL1 Driving_Loop at ts 0.35: seated, forearms out level,
  elbows at the edge, hands 5 cm over the top) + THE DESK HANDS (three-renderer.js `_hqDeskHands`): after the mixer each forearm is
  turned 75 degrees on its length so the palms lie flat (the clip holds them palms-in round a wheel). Console: `EW_DESK_TWIST = 0`
  shows the raw clip. The seat pin (`_hqSeatPin`) treats `hqSitDesk` like `hqSit`.
- Scene E's shots (RHONDA LETS HER STAY) were left as they were: she is 0.9 m nearer the camera, so E4's medium is a little closer.
- Checked: `node find-doorways.js central_egress` clear; probe pictures (playtest_city.js with `--pre=window.EW_DISABLE_CAST=false`).
- UNDER HER HANDS (11-26, mondo: "put a keyboard or folders or stack of papers in front of her"): `manila_folders` at deg 180 r 4.27 (right under
  her hands), `papers_b` by her right hand (187.5, r 4.32), `clipboard_flat` by her left (173, r 4.3). No loose keyboard prop exists (the CRT has its own).

### THE NEAREST FIRST (2026-11-26, fix after the level join)
mondo: "Having trouble walking and skating into the training room, like there is an invisible wall". The stage built its parts in list
order, one a frame, and the Training Room is last on the Ring's list of 21. If you walked or skated from the Lobby, you reached its doorway
before it was built, and a part that isn't built yet is a wall. three-renderer.js `_hqStageBuildOrder` now builds and attaches parts
nearest the walker first. It sorts the stage's own neighbour list by the walker's distance to each part's rectangle, again every
500 ms, and never walks the scene (RULE 1e).
## THE SIXTIES REFIT (2026-11-26, mondo: no red damask; "vintage 1960s office retro campy scifi, like 2001 a space odyssey spaceship meets the headquarters in the TV show Danger 5")
Six new sheets drawn in code by `bake-hq60.py` (repo root; `python3 -I bake-hq60.py <out>` then `node sync-zip.js --put <file> Assets/world/hq/textures/<file>`),
worn by DOOR_HQ.textures keys `panel60` (white moulded panels), `teak60` (teak slats), `light60` (lit ceiling grid; self-lit through
three-renderer.js `_EMISSIVE_TERRAIN.light60`), `orange60` (tangerine), `orbit60` (the Ring's circles carpet), `groovy60` (the Spirit Realm's op-art paper).
Worn by: the Lobby (walls both levels, dado, trim, dome, flue, floor rings + spokes, Rhonda's desk front), the Ring (bayShell), the Foyer,
the Spirit Realm office, the Penthouse's wood walls, and every HQ room that named `urban:WoodPanelling1a` (that sheet was never on R2: those
dados drew untextured). PASS 2 (11-26, mondo on the new Training Room: "did this not get the 1960s retro campy scifi pass"): the Training Room (`training_hall`: panel60 walls, teak dado, tangerine trim, light60 ceiling; the pit's oxblood barriers stay, they are his reference photos), the Extraterrestrial office (panel60, tangerine dado, light60), Your Office (teak dado, tangerine trim, no oxblood).
The Works and H-Wing keep their own looks. Which room wears which: LOOK_BOOK.md section 0 "THE SIXTIES REFIT".

## THE TRAINING ROOM, TIGHT (2026-11-26, the redo)
mondo: "too spacious and big, there is no function to the form ... The 8x8 board and the little classroom with the tv are the most
important parts ... take out the scoreboard ... the door training room reference photos". The photos: `door_reference_images/ChatGPT Image
Sep 3, 2026 at 02_08_16 AM (1).png` and `(5).png` (the pit fenced by low oxblood barriers, lit seams, machinery in the corners, windows high).
- data.js `rooms.training_hall`: 42 x 49 m (12 x 14 squares), 10.5 m high, stone over an oxblood dado. THE PIT = the 8 x 8 board at
  x -14..14, z -17.5..10.5 (its middle at z -3.5); oxblood barriers (terrain `wall` rows, 1.05 m) 0.9 m off its edge, a 3.5 m gap with a
  hazard stripe in the middle of each side; a two-square walkway. SOUTH (4 squares): the open front from the Ring at x 0, THE CLASSROOM west
  of it (desks z 19, the TV cart -5.25, 22.4, the chalkboard), lockers / coffee / break table east. WEST: the Range Console at z -3.5.
  NORTH: pumps + generators in the corners, gauge boards, two clocks, the service stair (w, z -21) and the Condemned Crossing (e, z -21).
- Out: the scoreboard, the banners, the east deck and its stair, the racks and consoles, the sparring corner, every hung lamp (the board's
  camera drew a hung lamp standing on the walkway: light is the shell's own `lights`).
- HQ_ARENA_RULES.own.prebuilt_training: ox / oz 2 (re-cut by `node bake-arenas.js --own prebuilt_training`; base kept `training_floor`).
- Moved with it: STORY_CUTSCENES.orientation_tv (every place, cam, props `near` and the screen: z -7), DOOR_CAST Locke (-6.35, 22.3),
  Knox (19.6, 3.5, the east walkway's folding chairs), Ringer (18.2, -8.75); `rooms.training` counter / sparring spots / spawn (0, 21).
- Checked: find-doorways.js + find-softlocks.js clear; probes: the room, the cutscene's first shots, the Ring's north passage (joined, no
  card), the battle board.
- **THE HEAL BOX (11-26, mondo: "All it needs to say is 'Heal your party?' with a yes or no button" + "use the dialogue box at the bottom
  of the screen not a big ass panel"):** the `cot` / `healzone` counters (the healing machine, every hub's healing zone) open THE DIALOGUE
  BOX, not the centre panel: the counter's name, "Heal your party?", YES (`data-party-rest`) / NO. No party list, no notes. map.js
  `_hqHealDlg(t)` picks it in `_hqCounterPanelHtml` and makes `_hqOpenPanel` treat it as a person's box; keys 1 / 2 answer too.

### H-WING IS LOCKED BUT ONE DOOR (2026-11-26, mondo: "it is supposed to be end game stuff")
Every DOOR HQ door into H-Wing carries `locked: true` (data.js `doorSiteState` reads it as `sealed`: no swing, no walk-in; map.js
`_hqOpenPanel` shows only "Locked." in THE DIALOGUE BOX): the Ring, the Lobby's upper gallery, the Garage, the Works top (factory.js
writes it) and the Gantry. The one way in is the Antechamber's door at the Works' bottom, by the Incinerator. H-Wing's own doors back
out stay open (leaving by one is a shortcut, not a way in). Any door row can take `locked: true`.

### NO INVISIBLE WALL + THE BOARD CROSSES (2026-11-26, second fix)
mondo: "Still getting invisible walls, was riding into the lobby and it blocked me and the characters werent animated ... then they finally
started animating and it let me go through." The nearest-first build order (above) wasn't the whole story. There were two causes:
- **The board never crossed.** `_hqStageCross` returned at once while you were on the board, everywhere except the plot dungeons. A rider
  rolled on in the old room's frame into the next room's own wall at the doorway. The people stood still because only the current room's
  people animate. Now a rider crosses like a walker; only a grind waits, because its rail belongs to the old part. `_hqStageSwap` also
  moves the ride's heights (lastY, airY0, launchY, airApex) by the step between the frames.
- **An unbuilt room was a wall.** `_hqStageRoundSurface` and the level join's passages (`_hqPassJSurface` / `_hqPassJAir`) treated a
  neighbour that wasn't on the stage yet as a wall. It is now a flat floor at its own height, so the walker goes through the doorway and
  the crossing loads that room the old way (`_hqStageLoad`). It is rare now that the nearest part builds first, and never a wall.
- A probe hook, `window.EW_HQ_STAGE_HOLD = ['<room id>']`, keeps those parts from being built, so a probe can walk at a room that isn't
  there yet.
Checked in the browser (probe-fast, llvmpipe):
- With the Training Room held back, walking from the Ring reached it and it loaded.
- With the Lobby held back, riding the board from the Ring reached it and it loaded.
- Riding the board Lobby → Ring and Ring → Lobby crossed with no card. Walking Ring → Lobby crossed too. ERRORS [].

### THE WAY OUT OF THE TRAINING ROOM (2026-11-26, third fix)
mondo: "Still an invisible wall when i try to walk out the training room into the hallway". The 10.5 m corridor between the Training Room's
south wall and the Ring's drum lay outside the Ring's square (`rect`) as seen from the Training Room. Past the span's 1.5 m pad the point
belonged to no part, so the box's own wall check stopped the walker about 1 m out of the door, whether or not the Ring was loaded.
data.js `hqStageRoundNeighbours` now stretches the hub's square to the box's wall on the side of a `len` join, so the corridor is the
Ring's (its own `_hqPassJ*` passage) and the crossing into it happens there. `_hqStageSurface` also reads a round hub that isn't drawn yet as
its floor (the crossing then loads it).
Reproduced first in the browser: with the Ring held back, the walker stopped at z 25.6 for 120 s. After the fix, with the Ring held back
the walker crossed at z 25.4 and the Ring loaded; with the Ring loaded it crossed at z 25.3 into the corridor with no card.

## THE LANDING AT THE FEET (2026-11-28, mondo: "in the door hq lobby, when jumping on the 2nd deck, i fall straight through the floor ... on foot and on skateboard")
- ROOT: every airborne landing (the walker's jump / fall, the board's air, `_hqRideAirLeft`, the door gun's `_hqPortalSurf`) asked the floor as
  a FREE query (`_hqSurface(x, z, null)`). Every layered reader answers a free query with its LOWEST layer: DOOR HQ 2.0 hung the Lobby's deck
  over a floor (`underGal`, mezz.inner well inside the drum), so the free answer under the deck became the floor 7.1 m down, and
  `_hqBlockerFloor` (which had the box gallery and the terrain bridges patched in one by one) knew nothing of the deck. Same hole: the third
  ring (no room has one now), the round join's gallery rooms.
- FIX (three-renderer.js, before `_hqSurface`): `_hqLandY(x, z, feetY)` asks AT THE FEET (`_hqLandMode` turns the step rule off, the
  body's height picks the layer), kept when at or under the feet and above the free answer; else the free answer. Used by all four
  landings + `_hqStuckFree` (a stuck body is freed onto its own floor first, never the one under it). Off: `window.EW_HQ_LAND_FREE`.
- RULE for new multi-floor shapes: a layer reader picks its layer from `curY`; never add another layer to `_hqBlockerFloor` by hand.
- PROOF (real SPACE / W through the walker's keys, llvmpipe probe): Lobby deck r 21, old code foot 7.1 -> 0 and board 7.1 -> 0, new code
  lands 7.1 both ways. Sweep with the new code (terrain rooms land through `hqTerrainBridgeBelow`, they never had the hole): Bayside
  Mall deck 5.25 (foot + board), Superhero Tower floor 10.5, Camelot palace 7.0 (foot), the city Highway deck 17.5 (foot; board coming down).
  Probe: the cloud renderer is 0.3-2 fps in the castle, so a held key needs 600 ms+ and an air window of 70 s.

## THE DEEP HALLS + THE THRESHOLD, JANUS'S ROOM (2026-12-01)
mondo: "a boss fight room with dramatic architecture and ominous atmosphere for Janus ... deep into H-Wing ... floating staircases and
doors and gates and be very cosmic and ethereal. And as long as the floor follows the battle grid, the architecture surrounding it can be
curved and more realistic"; of three looks (plan + concepts: project files `janus-boss-room/`, page https://claude.ai/artifact/YL6VrRXSdikwpMcLApwmzS)
he picked "option 1, but no saturn in the sky" (read as: no planet AND no Cube in the sky; the eye shows stars). All four rooms are WRITTEN
BY `docs/plans/door-hq-2/hwing.js` (edit the tool, `--write`), inside the H-WING markers.
- **THE WAY:** the Works' bottom (Incinerator, Antechamber, its white door) into H-Wing, the back halls' west end turns south to the door
  `deep` (south wall, label THE DEEP HALLS) -> `hwing_deep` THE DEEP HALLS (a plan room 49 x 35, one 3.5 m hall that turns and turns + a
  dead-end branch, the tubes ten metres apart, every third failing, ambient 0.4) -> `hwing_deeper` (label THE DEEP HALLS: 10.5 x 49, 10.5 m
  high, wallpaper only from 4.2 m up with marble under it, a landing 3.5 m up at the door and a marble flight down, a doorway 3.5 x 7 at the
  far end) -> `hwing_lasthall` THE LAST HALL (an open void room: a marble walkway 7 x 56 at y 7, ten pieces of the yellow wall standing along
  it as `room_wall`s, wallpaper on the walk's side and marble behind, candles, the lone door at the north end) -> `hwing_threshold`.
  Every join is an impossible door (HQ_STAGE_RULES.impossible, 4 rows): see-through, except the tall doorway into the Last Hall (a DARK
  doorway: you walk into the dark and the ceiling is gone). No load card anywhere on the way.
- **THE THRESHOLD** (`hwing_threshold`, hqAstralShell 168 x 168, look `HQ_ROOM_LOOKS.threshold`, bloom 0): THE FLOOR = a float plateau
  42 x 42 at y 7 (12 x 12 fight squares, mondo 12-01; was 10 x 10, centred on the room, so the grid is the floor), `floor_seams` (gold strips on every square's edge),
  THE LANDING you arrive on (7 x 7 at y 14, z -38.5, the door `hall` at its north edge) and a 7 m flight down to the floor's north edge.
  Off the grid: `threshold_dais` (a round stone dais 2.5 m under the floor, r 27, a rock cone under it), twelve `jt_bronze_gate` on it at
  r 25.2 (compass 15 + 30k: none in the flight's way), candles at their feet (six lit), fourteen `jt_float_landing` with a `lone_door` each
  (some ajar, a cold glow behind) at 5-52 m up and 36-68 m out, twelve `jt_float_stair` between them, `threshold_dome` (r 82, squashed
  0.52, sixteen bronze ribs, the eye open at 11 degrees) springing 30 m over the floor. Five point lights over the floor, mood 0xa8b8ff.
- **JANUS** waits on the floor: npcSpots `{ race: 'janus', boss: true, stay: true }` at (0, 8.75), facing the stair (the Demiurge's
  pattern in the Cube). NOT story-gated yet (Ch14): he stands there on any save. Locke's fight (the board: Locke before Janus) is NOT
  placed: mondo was asked where.
- **New pieces:** three Meshy props (`world/props/meshy/threshold/`, catalogue group `Meshy props · the Threshold`, + their KTX2 copies);
  four procs (three-renderer.js THE THRESHOLD: `lone_door` = the catalogue's leaf_white_wood + leaf_frame_only files, `ajar` degrees;
  `threshold_dome`; `threshold_dais`; `floor_seams`). The lone doors on the landings are out of reach (scenery, not doors).
- Checked: `node find-doorways.js` and `node find-softlocks.js` on the five rooms: clear / 0.

### THE THRESHOLD IS A PVP MAP (2026-12-01, mondo: "can you make it a PvP map too")
- `hwing_threshold.battle = { on, pvp: true, label: 'The Threshold', S: 12, sq: 3.5, x: 0, z: 0 }` (written by hwing.js): the 12 x 12 floor is the board,
  the arenas' own house (4v4 spawn rows, centred nexus, the Cubes). Map id `custom_hwing_threshold`.
- data.js THE CUSTOM BATTLE MAPS learned `battle.pvp` on a GAME room (not his `w_` rooms): hqBattleMapBuild writes the meta row with
  `custom: false, pvp: true`, so hqArenaPvpPool deals it online / Quick Play; the shipped boards are laid at load (a `hqBattleMapsSync()`
  after the window export) so the server's headless boot read has it. map.js lists it without the CUSTOM tag. server.js MAP_POOL fallback row added.
- Probe: playtest_maps.js custom_hwing_threshold (VS CPU TDM, 4v4, no errors).

## THE DOOR HQ POLISH — added 2026-12-25 (mondo's pick: "Sign 2 + Flag 1, build it all")
Area queue #15 (AREA_REBUILD_BRIEF.md section 6). DOOR HQ is handmade: no room or door moved, nothing he made was taken out except what he named
(the Lobby's hanging Cube: "i actually dont want the cube at all") and code stand-ins that came back as real props. Rows marked `THE POLISH` in data.js.
- **The sixties walls in the back rooms** (they still wore one yellow drywall and an unlit black ceiling): `wall 'panel60'` or `'teak60'`, `dado 'teak60'`,
  `ceiling 'light60'` + `ceilTile 1.75`, `trim 'orange60'`, terrazzo / a tinted `carpet` floor. IT (glass machine room, help desk island), Lost + Found
  (shelves to the ceiling, claims counter), Lockers (double row down the middle), Bathroom (screens), Lecture Hall (stage, twice the seats, book corners),
  Cubicles (sofa circle), Barbershop. Your Office: only its racks' loads; scene F's desk corner (x under -1) is untouched.
- **Lobby**: four round lounges, `mushroom_column` under the gallery, the lit map (`lobby_world_map`) over the tape machines. In the rotunda a prop's `r` is its
  POLAR radius: `curved_sofa` / `shag_rug` take their own size from `arcR`,
  `tulip_table` from `topR` (it read the polar 12.6 m as its own top: drawn small, solid across the whole hall; the walk check caught it).
- **Clock Room / Records / Foyer / the Gantry**: the hourglass in its ring of seats; aisles of full shelves; the waiting circle (the healing ring at
  -4.4, 2.2 stays clear); four glass laboratories, 3 x 3 squares, their outer face just inside the doors' clear squares (15.75 m).
- **The Foyer sign** = teak slats at five depths in a chrome frame, his lockup cut out 8 cm thick (`door_logo_wall`); **the flag** = cream cloth, three sixties
  bands (`HQ_FLAG_ART.door`). A `zone_flag_hall` row wants `face: 180` or the logo shows mirrored. mondo: no black or flat dark background behind the logo.
- **The Ring**: `hqRingRoom` dresses every stretch of outer wall between two doors (pictures, chairs + table, lamps, plants), `ring_wall_lamp` by each door and down the
  inner wall. Its carpet lies 12 mm up: the Stair to the Woods' floor runs in under the wall and showed through.
- **Renderer**: `_hqRingMesh` = a ring of floor whose sheet runs round it at its real size (the gallery, the inlaid bands, the Ring's lines were smeared by planar UVs);
  a round flight's `side: '<sheet>'`; `room_wall` ends wear the wall's own sheets; `metal_shelving` `bare: true` = an empty rack for rows of real things;
  `square_cubicle` `color`; `chalkboard` is never instanced (three boards drew one slate).
- **Two Meshy models** (`Assets/world/props/meshy/doorhq/`): `ring_wall_lamp` (the globe lit by its own emissive map), `lobby_world_map` (drawn from the public-domain Natural
  Earth coastlines, then image-to-3d; emissive at half). Originals + scripts: project files `door-hq-polish/meshy/`.
- **A flat piece on a round wall** (a GLB with `wall: true` in the rotunda or a bay) now stands off by the curve's depth: the map's two ends were inside the wall.
- **Checked by a flood of the walker's own feet** (`hq.dev.why(x, z, y).all` in half-metre steps from the landing spot): every door of the Lobby, the Ring, the
  Gantry, the Garage and the back rooms is reached. From inside the Lobby the Ring behind the Foyer (158 to 224 degrees) has no floor yet: it is laid once you stand in the Ring (old, not this pass).
- **ONE DRAW A MATERIAL** (`_hqJoinParts(g)`): a builder's boxes joined into one mesh a material; used by `room_wall` (a panel's repeat is baked into its uv) and
  `curved_sofa`. The Gantry: 2,029 drawn pieces to 769 (612 before the four laboratories). Use it in any new many-box builder.
- **Cost, cloud WebGPU, before to now** (graphics memory the renderer counts, the same first room): Lobby 1,182 to 1,245 MB; 1,769 to about 1,900 pieces with the rooms beside it.

## THE STRANGE ROOMS (2026-12-28, the weakest visuals audit, batch 3)

mondo 12-27: "another visual pass ... Identify the weakest/simplest props or buildings or areas in the game and improve them ... any screenshot
in the game should look like something that would be in an adult swim commercial or some lofi futurefunk playlist". The 32 rooms under and behind
DOOR HQ (Works, Garage, Gantry, Hold, Cells, Interrogation, Ritual, Sacrifice, Antechamber, both stairs, Incinerator, Server Room, Room X, Tank, Clone
Disposal, 4B + its closet, Subway, service corridors, Dungeon, thirteenth floor, pool, crawlspace, bathroom, Mandela, Upside-Down) were near black or
bare. Every room now has ONE thing you remember, one coloured light, furniture in groups on rugs, something on the big walls, one odd detail.

- **Data only.** All of it is data.js rows, the last block of each room's `props` marked `THE STRANGE ROOMS`, plus a `mood` (light + ambient) and in
  Services / the Annex the sixties sheets (panel60, teak60, light60). Nothing removed or moved; doors, posts, counters, story spots as they were. No new model.
- **The heroes:** Hold = the eye on its stalk; Cells = the moon in the empty cell (each of the other nine is one small life with its own lamp);
  Ritual = rose window + organ; Sacrifice = the moon over the altar; Antechamber = the great bell; Annex = the orrery; thirteenth = the hourglass
  among thirteen clocks; pool = the moon over the water; closet behind 4B = one toilet roll on a column; Subway = a spacesuit waiting for the train.
- **The lamps:** `lamp_light` rows (a light with no body) beside the lamp or thing that would throw it, each with its own `light: { color, intensity,
  dist, y }`. On WebGPU (THE LAMP GRID) all of them burn. On WebGL a room lights only ten prop lights, ceiling lamps first, so the Works, Garage
  and Gantry look plain there: judge those in `EW_PROBE_GL=firefox`.
- **Lessons.** `mlt_large_monitor_*` and `mlt_wall_display_*` draw as blank white boards: use `monitor_stack` / `dream_screen`. In a terrain room a wall
  piece set on the drum wall itself seats on TOP of the wall (24 m up): keep it 0.8 m inside and give it `noSeat: true`. `string_lights` brings a wooden
  post. A row `noBlock` still counts for THE DOORWAY CHECK while its mesh collider is on: add `mesh: false`.

## THE TOP FLOORS + H-WING, THE VISUAL PASS — added 2026-12-28 (mondo 12-27: "any screenshot in the game should look like something that would be in an adult swim commercial or some lofi futurefunk playlist")
Weakest visuals, batch 4 (`/mnt/project-files/weakest-visuals-20261227/BRIEF.md`). Penthouse, its city, Lecture Hall, Cubicles, Garden, Holo Sim, Temple and every H-Wing
room but the Threshold (his PvP board, left alone). No room, door, post, quest spot or board square moved. Rule used everywhere: one hero object a room, one coloured mood, each light at something that stands there.
- **Seven Meshy models** (`Assets/world/props/meshy/doorhq/`): `sun_relief`, `aquarium_column`, `chair_heap`, `motel_arrow_sign` (blank face, no words), `tv_statue`, `sleeping_head`, `planet_mobile`. Originals + prep: project files `door-hq-top-hwing/`.
- **Floors by a `room_wall` row with `floor:`** laid 15 mm up (a patch of another floor, `orbit60`, `groovy60`, `urban:CarpetPattern1d`...). Always `noBlock: true, mesh: false`, or find-doorways counts it as a thing in the door.
- **A coloured light** = a `light_glow` row with its own `light: { color, intensity, dist, y }`. 2 to 5 is plenty on WebGPU; 8+ blows out to white.
- **THE LAMPS IN PROBES**: on WebGL the game draws rooms with a flat fill and NO lamps unless `?lamps=on` (and then 10 at most). A coloured room judged on the cloud's WebGL picture looks unlit.
  Judge light with a WebGPU probe (`?ew_gpu=webgpu`, about 50 s a room), which is what mondo sees.
- **H-Wing is WRITTEN by `node docs/plans/door-hq-2/hwing.js --write`** (Home is by hand in data.js): change the tool, not the rows. It now keeps the PvP rooms that stand after its block; before 12-28 a rerun deleted them.
- `sky.hold: 19.3` holds dusk (Desert, Garden). `string_lights` has its own posts: give it no `y`. A prop wider than a runner's gap is moved by `offSand` / `offRooms` / `offSpots` in the tool.
- The car pack's saloons (`car_pack_1..5`, `car_cadillac`) wear body paint on their tyres and a tyre picture on a wing: the Desert has the burnt wreck `car_pack_6`. The pack's own sheets were not touched.
- **Cost, cloud WebGPU, before to now** (textures held / pieces drawn from the same spot): Penthouse 181 to 226 / 44 to 24; H-Wing halls 179 to 226; Cubicles 178 to 188; Garden 181 to 193;
  Lecture Hall 175 to 187; Holo Sim 151 to 174; Temple 158 to 173; Desert 143 to 161; Moon 142 to 164; Deep Halls 146 to 165; Home 155 to 179. Pictures: project files `door-hq-top-hwing/before_now_*.jpg`.
- Found on the way, fixed for every room: rendering-loading-perf.md "THE FIRST COPY LOST".

## THE DRESSING — added 2026-12-28 (weakest visuals, batch 2; mondo: "any screenshot in the game should look like something that would be in an adult swim commercial or some lofi futurefunk playlist")
Sixteen DOOR HQ rooms dressed over THE POLISH: one hero, one light mood, furniture in close groups, something on every big wall, one odd detail.
Rows are marked `THE DRESSING (2026-12-28)` at the end of each room's props; the rooms, doors, counters and story posts did not move.
- **THE ROOM'S COLOURED LAMPS** (three-renderer.js `_hqBoxRoomLamps`): a `shell.lights` row may name `color`, `i` (strength), `dist` and `y`
  (metres over the floor: the lamp, fire or sign it stands for; a row with `y` draws no ceiling strip). A bare row is the fluorescent it was.
  The mood is made by these plus darker wall / floor / ceiling tints; hall-joined rooms keep the hall's one rig.
- **LOOK AT THEM ON THE NODE RENDERER.** The classic WebGL renderer lights no lamps at all in a walk (THE LAMPS OFF: one flat fill), so a classic
  probe shows every room without its mood. Use `?ew_gpu=webgl2` (fast on llvmpipe) or `webgpu`.
- **The heroes** (Meshy, `Assets/world/props/meshy/doorhq/`): `hq_timeline_loom` (Bureau), `hq_giant_keyhole` (Door Store), six wall murals
  `hq_mural_contact | cryptid | spirit | medic | diner | dojo`. A mural's picture was laid straight on the flattened relief, so its lines are clean.
- **Room by room:** Bureau = CRT green, the loom behind ropes; Cryptid = a lodge by firelight, the foot in a roped piece of forest, a canoe hung over the
  map; Spirit = violet and pink, the moon's phases over the table, a lit tent, cushions round the pipe; Extraterrestrial = orange ring of seats
  under a saucer; Medical = blush and mint, jellyfish over the seats; Door Store = the keyhole in pink light, doors hung to the ceiling; Cafeteria = the cosmic
  breakfast over the hatch, tree seats, a games corner; Observatory = planets low over the couches; Barbershop = coral and mint; Lockers = sea-green
  showers; Records = green lamps between the stacks; IT = blue racks, a wall of screens; Lost and Found = umbrellas under the ceiling; Clock Room = midnight and brass;
  Your Office = one warm lamp in the store half (it stays the closet; the desk corner, a scene's set, was not touched).
- **The Training Room** (`training_hall`): only the margins. The pit, its marks and gaps are the same; the barriers wear riveted red plate (`urban:MetalPanelPainted2b`).
  Nothing hangs from its ceiling (the board's camera would show it). The old unlinked `training_pit`'s barriers got the same plate (`_hqBuildTrainingPit`).
- An `ocean_*` prop indoors needs `hover: 0`, or it floats 2.4 m over its `y` (through the ceiling). `floating_orb` brings its own dark base: not for hanging.
